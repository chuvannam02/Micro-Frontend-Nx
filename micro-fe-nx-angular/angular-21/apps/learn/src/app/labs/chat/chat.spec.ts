import { TestBed } from '@angular/core/testing';
import { Page, must, open } from '../../testing/page';
import { provideFakeServer } from './fake-server';
import * as myWork from './my-work';
import * as solution from './solution';
import {
  ACK_TIMEOUT,
  ChatMessage,
  ChatSocket,
  ChatWork,
  ClientCommand,
  MAX_RETRY_DELAY,
  NEAR_END,
  OPEN_SOCKET,
  ServerEvent,
  TYPING_TIMEOUT,
} from './types';

/** Socket do test cầm: test quyết định lúc nào mở, lúc nào đứt, server gửi gì. */
class TestSocket implements ChatSocket {
  onopen: ChatSocket['onopen'] = null;
  onmessage: ChatSocket['onmessage'] = null;
  onclose: ChatSocket['onclose'] = null;

  state: 'connecting' | 'open' | 'closed' = 'connecting';
  readonly commands: ClientCommand[] = [];

  /** Các lệnh `send` đã đi qua kết nối này. */
  get sends() {
    return this.commands.filter((command) => command.type === 'send');
  }

  get sentTexts(): string[] {
    return this.sends.map((command) => command.text);
  }

  send(data: string): void {
    if (this.state === 'connecting') {
      throw new DOMException('Kết nối chưa mở xong.', 'InvalidStateError');
    }
    if (this.state === 'open') this.commands.push(JSON.parse(data));
  }

  close(): void {
    this.state = 'closed';
  }

  open(): void {
    this.state = 'open';
    this.onopen?.(new Event('open'));
  }

  receive(event: ServerEvent): void {
    const data = JSON.stringify(event);
    this.onmessage?.(new MessageEvent('message', { data }));
  }

  /** Phát `close`: kết nối bị đứt, hoặc trình duyệt báo đã đóng xong. */
  drop(): void {
    this.state = 'closed';
    this.onclose?.(new CloseEvent('close'));
  }
}

/** Mọi kết nối mà bài làm đã mở, theo thứ tự. */
const sockets: TestSocket[] = [];

function openTestSocket(): TestSocket {
  const socket = new TestSocket();
  sockets.push(socket);
  return socket;
}

const at = (minute: number) => new Date(2026, 4, 20, 9, minute).getTime();
const support = (id: number, text: string): ChatMessage => ({
  id,
  clientId: `s-${id}`,
  author: 'support',
  text,
  time: at(id),
});
const mine = (id: number, text: string, clientId = `m-${id}`): ChatMessage => ({
  id,
  clientId,
  author: 'me',
  text,
  time: at(id),
});

const HELLO = support(1, 'Chào bạn');
const QUESTION = mine(2, 'Đơn tới đâu rồi?');
const ANSWER = support(3, 'Đang giao');
/** Mười tin, dài hơn phần nhìn thấy của danh sách. */
const LONG = Array.from({ length: 10 }, (_, i) => support(i + 11, `Tin ${i}`));

const ROW = 50;
const VIEW = 200;

/**
 * jsdom không có kích thước. Ở đây mỗi tin cao 50px, danh sách cao 200px, và
 * `scrollTop` bị chặn ở hai đầu rồi phát `scroll`, giống trong trình duyệt.
 */
function installLayout(): void {
  const tops = new WeakMap<Element, number>();
  const isList = (element: Element) =>
    element.getAttribute('data-testid') === 'messages';
  const contentHeight = (element: Element) =>
    element.querySelectorAll('[data-testid="message"]').length * ROW;
  const maxTop = (element: Element) =>
    Math.max(0, element.scrollHeight - element.clientHeight);

  Object.defineProperties(Element.prototype, {
    clientHeight: {
      configurable: true,
      get(this: Element) {
        return isList(this) ? VIEW : 0;
      },
    },
    scrollHeight: {
      configurable: true,
      get(this: Element) {
        return isList(this) ? Math.max(VIEW, contentHeight(this)) : 0;
      },
    },
    scrollTop: {
      configurable: true,
      get(this: Element) {
        return Math.min(tops.get(this) ?? 0, maxTop(this));
      },
      set(this: Element, value: number) {
        const top = Math.max(0, Math.min(value, maxTop(this)));
        if (top === this.scrollTop) return;
        tops.set(this, top);
        queueMicrotask(() => this.dispatchEvent(new Event('scroll')));
      },
    },
  });
}

/** Đọc và thao tác trên khung chat, tìm mọi thứ theo quy ước trong đề bài. */
class ChatPage {
  constructor(readonly page: Page) {}

  /** Kết nối mới nhất mà bài làm đã mở. */
  get socket(): TestSocket {
    return must(sockets.at(-1), 'kết nối nào');
  }

  get list(): HTMLElement {
    const list = this.page.root.querySelector<HTMLElement>(
      '[data-testid="messages"]',
    );
    return must(list, 'data-testid="messages"');
  }

  get rows(): HTMLElement[] {
    return [
      ...this.list.querySelectorAll<HTMLElement>('[data-testid="message"]'),
    ];
  }

  /** Phần tử của tin có nội dung này. */
  element(text: string): HTMLElement {
    const found = this.rows.find((row) => row.textContent?.includes(text));
    return must(found, `tin "${text}"`);
  }

  /** Toàn bộ chữ của tin đó: người gửi, giờ, nội dung, trạng thái. */
  row(text: string): string {
    return this.element(text).textContent ?? '';
  }

  /** Các tin đang hiện, từ trên xuống, đúng bằng danh sách này. */
  expectRows(...texts: string[]): void {
    expect(this.rows.map((row) => row.textContent)).toEqual(
      texts.map((text) => expect.stringContaining(text)),
    );
  }

  get isAtEnd(): boolean {
    const { scrollTop, scrollHeight, clientHeight } = this.list;
    return scrollTop === scrollHeight - clientHeight;
  }

  /** Chữ của mọi dòng `role="status"`. */
  get status(): string {
    const lines = this.page.root.querySelectorAll('[role="status"]');
    return [...lines].map((line) => line.textContent).join(' ');
  }

  get draft(): string {
    return this.page.field('Tin nhắn').value;
  }

  hasButton(label: string): boolean {
    return [...this.page.root.querySelectorAll('button')].some((button) =>
      [button.textContent, button.getAttribute('aria-label')].some((text) =>
        text?.includes(label),
      ),
    );
  }

  /** Chờ Angular vẽ xong, và mọi việc được hẹn chạy ngay sau đó đã chạy. */
  async settle(): Promise<void> {
    for (let i = 0; i < 3; i++) {
      vi.advanceTimersByTime(0);
      await new Promise((resolve) => setImmediate(resolve));
      await this.page.fixture.whenStable();
    }
  }

  /** Cho đồng hồ chạy. */
  async wait(ms: number): Promise<void> {
    vi.advanceTimersByTime(ms);
    await this.settle();
  }

  /** Kết nối đang chờ mở được, rồi server trả về lịch sử. */
  async connect(history: ChatMessage[] = []): Promise<void> {
    this.socket.open();
    await this.receive({ type: 'history', messages: history });
  }

  /** Kết nối bị đứt, hoặc lần thử này không nối được. */
  async cut(): Promise<void> {
    this.socket.drop();
    await this.settle();
  }

  async receive(event: ServerEvent): Promise<void> {
    this.socket.receive(event);
    await this.settle();
  }

  async message(message: ChatMessage): Promise<void> {
    await this.receive({ type: 'message', message });
  }

  async ack(clientId: string, id: number): Promise<void> {
    await this.receive({ type: 'ack', clientId, id, time: at(id) });
  }

  async click(label: string): Promise<void> {
    await this.page.click(label);
    await this.settle();
  }

  async type(text: string): Promise<void> {
    await this.page.fill('Tin nhắn', text);
    await this.settle();
  }

  /** Nhấn Enter trong ô nhập. Trả về true nếu trình duyệt được chèn dòng mới. */
  async enter(init: KeyboardEventInit = {}): Promise<boolean> {
    const event = new KeyboardEvent('keydown', {
      key: 'Enter',
      code: 'Enter',
      bubbles: true,
      cancelable: true,
      ...init,
    });
    const inserted = this.page.field('Tin nhắn').dispatchEvent(event);
    await this.settle();
    return inserted;
  }

  /** Gõ một tin rồi nhấn Enter. Trả về `clientId` nếu tin đã được gửi đi. */
  async say(text: string): Promise<string> {
    await this.type(text);
    await this.enter();
    return this.socket.sends.at(-1)?.clientId ?? '';
  }

  /** Người dùng cuộn danh sách tới một chỗ. */
  async scrollTo(top: number): Promise<void> {
    this.list.scrollTop = top;
    await this.settle();
  }

  /** Sang trang khác. Sau đó trình duyệt mới báo là kết nối đã đóng xong. */
  async leave(): Promise<void> {
    this.page.fixture.destroy();
    await this.settle();
    this.socket.drop();
  }
}

function check(work: ChatWork, stagesDone: number): void {
  beforeEach(() => {
    sockets.length = 0;
    // Bài làm hẹn giờ bằng đồng hồ giả. Angular vẽ lại bằng requestAnimationFrame,
    // vẫn chạy thật, nên màn hình đổi được cả khi đồng hồ giả đứng yên.
    vi.useFakeTimers({
      toFake: [
        'setTimeout',
        'clearTimeout',
        'setInterval',
        'clearInterval',
        'Date',
      ],
    });
    vi.stubGlobal('requestAnimationFrame', (run: () => void) =>
      setImmediate(run),
    );
    TestBed.configureTestingModule({
      providers: [
        provideFakeServer(),
        { provide: OPEN_SOCKET, useValue: openTestSocket },
      ],
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  /** Mở trang, chưa có kết nối. */
  async function visit(): Promise<ChatPage> {
    return new ChatPage(await open(work.Chat));
  }

  /** Mở trang và kết nối xong, server trả về lịch sử này. */
  async function start(...history: ChatMessage[]): Promise<ChatPage> {
    const chat = await visit();
    await chat.connect(history);
    return chat;
  }

  describe.skipIf(stagesDone < 1)('Chặng 1: nhận và gửi tin', () => {
    it('kết nối mở xong thì xin lịch sử từ đầu', async () => {
      const chat = await visit();
      expect(sockets).toHaveLength(1);
      chat.socket.open();
      await chat.settle();
      expect(chat.socket.commands).toEqual([{ type: 'load', afterId: 0 }]);
    });

    it('tin hiện theo id tăng dần, kể cả khi tin cũ tới sau', async () => {
      const chat = await start(HELLO, QUESTION);
      chat.expectRows(HELLO.text, QUESTION.text);
      await chat.message(support(9, 'Mới nhất'));
      await chat.receive({
        type: 'history',
        messages: [ANSWER, mine(4, 'Cảm ơn')],
      });
      chat.expectRows(
        HELLO.text,
        QUESTION.text,
        ANSWER.text,
        'Cảm ơn',
        'Mới nhất',
      );
    });

    it('mỗi tin ghi người gửi, nội dung và giờ', async () => {
      const chat = await start(HELLO, QUESTION);
      expect(chat.row(HELLO.text)).toContain('Nhân viên');
      expect(chat.row(HELLO.text)).toContain('09:01');
      expect(chat.row(QUESTION.text)).toContain('Bạn');
      expect(chat.row(QUESTION.text)).not.toContain('Nhân viên');
      expect(chat.row(QUESTION.text)).toContain('09:02');
    });

    it('một tin chỉ hiện một lần, dù server gửi nhiều lần', async () => {
      const chat = await start(HELLO, QUESTION);
      await chat.message(ANSWER);
      await chat.message(ANSWER);
      await chat.receive({
        type: 'history',
        messages: [HELLO, QUESTION, ANSWER],
      });
      chat.expectRows(HELLO.text, QUESTION.text, ANSWER.text);
    });

    it('Enter gửi tin rồi làm trống ô nhập', async () => {
      const chat = await start();
      await chat.type('Xin chào');
      expect(await chat.enter(), 'trình duyệt vẫn chèn dòng mới').toBe(false);
      expect(chat.socket.sends).toEqual([
        { type: 'send', clientId: expect.any(String), text: 'Xin chào' },
      ]);
      expect(chat.draft).toBe('');
    });

    it('nút Gửi cũng gửi tin rồi làm trống ô nhập', async () => {
      const chat = await start();
      await chat.type('Xin chào');
      await chat.click('Gửi');
      expect(chat.socket.sentTexts).toEqual(['Xin chào']);
      expect(chat.draft).toBe('');
    });

    it('mỗi tin gửi đi có clientId riêng', async () => {
      const chat = await start();
      const ids = [await chat.say('Xin chào'), await chat.say('Xin chào')];
      expect(ids.every((id) => id.length > 0)).toBe(true);
      expect(new Set(ids).size).toBe(2);
    });

    it('server gửi tin của bạn về thì tin hiện lên', async () => {
      const chat = await start(HELLO);
      const clientId = await chat.say('Xin chào');
      await chat.message(mine(2, 'Xin chào', clientId));
      chat.expectRows(HELLO.text, 'Xin chào');
    });

    it('Shift+Enter xuống dòng, và tin gửi đi đủ các dòng', async () => {
      const chat = await start();
      await chat.type('Dòng một');
      expect(await chat.enter({ shiftKey: true }), 'bị chặn').toBe(true);
      expect(chat.socket.sends).toEqual([]);
      await chat.say('Dòng một\nDòng hai');
      expect(chat.socket.sentTexts).toEqual(['Dòng một\nDòng hai']);
    });

    it('ô trống hoặc chỉ có khoảng trắng thì không gửi', async () => {
      const chat = await start();
      for (const text of ['', '   ', '\n']) {
        await chat.say(text);
        await chat.click('Gửi');
      }
      expect(chat.socket.sends).toEqual([]);
      expect(chat.rows).toHaveLength(0);
    });

    it('Enter lúc bộ gõ đang ghép chữ thì chưa gửi', async () => {
      const chat = await start();
      await chat.type('Xin cha');
      await chat.enter({ isComposing: true });
      expect(chat.socket.sends).toEqual([]);
      expect(chat.draft).toBe('Xin cha');
    });

    it('rời trang thì đóng kết nối', async () => {
      const chat = await start(HELLO);
      expect(chat.socket.state).toBe('open');
      chat.page.fixture.destroy();
      expect(sockets.map((socket) => socket.state)).toEqual(['closed']);
    });
  });

  describe.skipIf(stagesDone < 2)('Chặng 2: hiện tin ngay khi gửi', () => {
    it('tin hiện ngay ở cuối với chữ Đang gửi', async () => {
      const chat = await start(HELLO);
      await chat.say('Xin chào');
      chat.expectRows(HELLO.text, 'Xin chào');
      expect(chat.row('Xin chào')).toContain('Đang gửi');
    });

    it('có ack thì đổi thành Đã gửi, và giữ nguyên như vậy', async () => {
      const chat = await start(HELLO);
      const clientId = await chat.say('Xin chào');
      await chat.ack(clientId, 2);
      chat.expectRows(HELLO.text, 'Xin chào');
      expect(chat.row('Xin chào')).toContain('Đã gửi');
      expect(chat.row('Xin chào')).not.toContain('Đang gửi');
      await chat.wait(ACK_TIMEOUT * 2);
      expect(chat.row('Xin chào')).toContain('Đã gửi');
    });

    it('tin của bạn có sẵn trong lịch sử cũng là Đã gửi', async () => {
      const chat = await start(HELLO, QUESTION);
      expect(chat.row(QUESTION.text)).toContain('Đã gửi');
    });

    it.each(['ack trước', 'message trước'])(
      '%s thì vẫn là một dòng, và là Đã gửi',
      async (order) => {
        const chat = await start(HELLO);
        const clientId = await chat.say('Xin chào');
        const steps = [
          () => chat.ack(clientId, 2),
          () => chat.message(mine(2, 'Xin chào', clientId)),
        ];
        if (order === 'message trước') steps.reverse();
        for (const step of steps) {
          await step();
          chat.expectRows(HELLO.text, 'Xin chào');
          expect(chat.row('Xin chào')).toContain('Đã gửi');
        }
      },
    );

    it('hết giờ mà chưa có ack thì hiện Chưa gửi được và nút Gửi lại', async () => {
      const chat = await start();
      await chat.say('Xin chào');
      await chat.wait(ACK_TIMEOUT - 1);
      expect(chat.row('Xin chào')).toContain('Đang gửi');
      expect(chat.hasButton('Gửi lại')).toBe(false);
      await chat.wait(1);
      expect(chat.row('Xin chào')).toContain('Chưa gửi được');
      expect(chat.row('Xin chào')).not.toContain('Đang gửi');
      expect(chat.hasButton('Gửi lại')).toBe(true);
    });

    it('mỗi tin chờ riêng, không ảnh hưởng nhau', async () => {
      const chat = await start();
      await chat.say('Tin một');
      await chat.wait(ACK_TIMEOUT - 1_000);
      const second = await chat.say('Tin hai');
      await chat.say('Tin ba');
      await chat.ack(second, 1);
      await chat.wait(1_000);
      expect(chat.rows).toHaveLength(3);
      expect(chat.row('Tin một')).toContain('Chưa gửi được');
      expect(chat.row('Tin hai')).toContain('Đã gửi');
      expect(chat.row('Tin ba')).toContain('Đang gửi');
    });

    it('Gửi lại dùng clientId cũ và đếm giờ lại từ đầu', async () => {
      const chat = await start();
      const clientId = await chat.say('Xin chào');
      await chat.wait(ACK_TIMEOUT);
      await chat.click('Gửi lại');
      const command = { type: 'send', clientId, text: 'Xin chào' };
      expect(chat.socket.sends).toEqual([command, command]);
      chat.expectRows('Xin chào');
      expect(chat.row('Xin chào')).toContain('Đang gửi');
      expect(chat.hasButton('Gửi lại')).toBe(false);

      await chat.wait(ACK_TIMEOUT - 1);
      expect(chat.row('Xin chào')).toContain('Đang gửi');
      await chat.wait(1);
      expect(chat.row('Xin chào')).toContain('Chưa gửi được');

      await chat.click('Gửi lại');
      await chat.ack(clientId, 1);
      chat.expectRows('Xin chào');
      expect(chat.row('Xin chào')).toContain('Đã gửi');
    });

    it('ack tới muộn vẫn đổi tin thành Đã gửi', async () => {
      const chat = await start();
      const clientId = await chat.say('Xin chào');
      await chat.wait(ACK_TIMEOUT);
      await chat.ack(clientId, 1);
      chat.expectRows('Xin chào');
      expect(chat.row('Xin chào')).toContain('Đã gửi');
      expect(chat.hasButton('Gửi lại')).toBe(false);
    });
  });

  describe.skipIf(stagesDone < 3)('Chặng 3: cuộn đúng chỗ', () => {
    it('vào trang thì thấy tin mới nhất', async () => {
      const chat = await start(...LONG);
      expect(chat.list.scrollTop).toBe(LONG.length * ROW - VIEW);
    });

    it('đang ở cuối thì danh sách cuộn theo tin mới', async () => {
      const chat = await start(...LONG);
      for (const id of [31, 32, 33]) {
        await chat.message(support(id, `Tin mới ${id}`));
        expect(chat.isAtEnd, `sau tin ${id}`).toBe(true);
      }
      expect(chat.hasButton('tin mới')).toBe(false);
    });

    it('cách cuối chưa quá NEAR_END vẫn tính là ở cuối', async () => {
      const chat = await start(...LONG);
      await chat.scrollTo(chat.list.scrollTop - (NEAR_END - 1));
      await chat.message(support(31, 'Tin nữa'));
      expect(chat.isAtEnd).toBe(true);
      await chat.scrollTo(chat.list.scrollTop - (NEAR_END + 1));
      const top = chat.list.scrollTop;
      await chat.message(support(32, 'Tin nữa'));
      expect(chat.list.scrollTop).toBe(top);
    });

    it('đang đọc tin cũ thì danh sách đứng yên và nút đếm tin mới', async () => {
      const chat = await start(...LONG);
      await chat.scrollTo(100);
      expect(chat.hasButton('tin mới')).toBe(false);
      await chat.message(support(31, 'Một'));
      expect(chat.list.scrollTop).toBe(100);
      expect(chat.hasButton('1 tin mới')).toBe(true);
      await chat.message(support(32, 'Hai'));
      await chat.message(support(32, 'Hai'));
      expect(chat.list.scrollTop).toBe(100);
      expect(chat.hasButton('2 tin mới')).toBe(true);
    });

    it('bấm nút thì tới cuối và nút biến mất, lần sau đếm lại từ đầu', async () => {
      const chat = await start(...LONG);
      await chat.scrollTo(100);
      await chat.message(support(31, 'Một'));
      await chat.message(support(32, 'Hai'));
      await chat.click('2 tin mới');
      expect(chat.isAtEnd).toBe(true);
      expect(chat.hasButton('tin mới')).toBe(false);

      await chat.scrollTo(100);
      await chat.message(support(33, 'Ba'));
      expect(chat.hasButton('1 tin mới')).toBe(true);
    });

    it('tự cuộn xuống cuối thì nút cũng biến mất', async () => {
      const chat = await start(...LONG);
      await chat.scrollTo(0);
      await chat.message(support(31, 'Một'));
      await chat.scrollTo(150);
      expect(chat.hasButton('1 tin mới')).toBe(true);
      await chat.scrollTo(chat.list.scrollHeight);
      expect(chat.hasButton('tin mới')).toBe(false);
    });

    it('tin cũ được nạp thêm không tính là tin mới', async () => {
      const chat = await start(...LONG);
      await chat.scrollTo(100);
      await chat.receive({ type: 'history', messages: [HELLO, ANSWER] });
      expect(chat.rows).toHaveLength(LONG.length + 2);
      expect(chat.hasButton('tin mới')).toBe(false);
    });

    it('gửi tin thì luôn về cuối', async () => {
      const chat = await start(...LONG);
      await chat.scrollTo(0);
      await chat.message(support(31, 'Một'));
      await chat.say('Xin chào');
      expect(chat.isAtEnd).toBe(true);
      expect(chat.hasButton('tin mới')).toBe(false);
    });
  });

  describe.skipIf(stagesDone < 4)('Chặng 4: tự kết nối lại', () => {
    it('báo mất kết nối cho tới khi kết nối lại được', async () => {
      const chat = await start(HELLO);
      expect(chat.status).not.toContain('Mất kết nối');
      await chat.cut();
      expect(chat.status).toContain('Mất kết nối');
      await chat.wait(1_000);
      expect(chat.status, 'đang thử lại').toContain('Mất kết nối');
      await chat.cut();
      expect(chat.status, 'thử lại không được').toContain('Mất kết nối');
      await chat.wait(2_000);
      await chat.connect();
      expect(chat.status).not.toContain('Mất kết nối');
      chat.expectRows(HELLO.text);
    });

    it('chờ 1, 2, 4, 8, 16 giây rồi mỗi lần 30 giây', async () => {
      const chat = await start();
      const waits = [1_000, 2_000, 4_000, 8_000, 16_000];
      for (const ms of [...waits, MAX_RETRY_DELAY, MAX_RETRY_DELAY]) {
        const before = sockets.length;
        await chat.cut();
        await chat.wait(ms - 1);
        expect(sockets.length, `quá sớm, phải chờ ${ms} ms`).toBe(before);
        await chat.wait(1);
        expect(sockets.length, `đã chờ ${ms} ms`).toBe(before + 1);
      }
    });

    it('lần kết nối đầu tiên không được thì cũng thử lại', async () => {
      const chat = await visit();
      await chat.cut();
      await chat.wait(1_000);
      expect(sockets).toHaveLength(2);
      await chat.connect([HELLO]);
      expect(chat.socket.commands).toEqual([{ type: 'load', afterId: 0 }]);
      chat.expectRows(HELLO.text);
    });

    it('nối lại được thì lần sau lại chờ từ 1 giây', async () => {
      const chat = await start();
      for (const ms of [1_000, 2_000, 4_000]) {
        await chat.cut();
        await chat.wait(ms);
      }
      expect(sockets).toHaveLength(4);
      await chat.connect();
      await chat.cut();
      await chat.wait(1_000);
      expect(sockets).toHaveLength(5);
    });

    it('nối lại thì xin các tin bị lỡ, tính từ id lớn nhất đã nhận', async () => {
      const chat = await start(HELLO);
      await chat.message(support(5, 'Tin năm'));
      await chat.receive({ type: 'history', messages: [QUESTION, ANSWER] });
      await chat.cut();
      await chat.wait(1_000);
      await chat.connect([support(6, 'Tin sáu'), support(7, 'Tin bảy')]);
      expect(chat.socket.commands).toEqual([{ type: 'load', afterId: 5 }]);
      chat.expectRows(
        HELLO.text,
        QUESTION.text,
        ANSWER.text,
        'Tin năm',
        'Tin sáu',
        'Tin bảy',
      );
    });

    it('tin còn Đang gửi được gửi lại đúng thứ tự, với clientId cũ', async () => {
      const chat = await start();
      const ids = [await chat.say('Tin một'), await chat.say('Tin hai')];
      await chat.cut();
      await chat.wait(1_000);
      await chat.connect();
      expect(chat.socket.sends).toEqual([
        { type: 'send', clientId: ids[0], text: 'Tin một' },
        { type: 'send', clientId: ids[1], text: 'Tin hai' },
      ]);
      await chat.ack(ids[0], 1);
      await chat.ack(ids[1], 2);
      chat.expectRows('Tin một', 'Tin hai');
      expect(chat.row('Tin một')).toContain('Đã gửi');
      expect(chat.row('Tin hai')).toContain('Đã gửi');
    });

    it('server đã lưu mà ack bị mất thì tin vẫn là một dòng', async () => {
      const chat = await start(HELLO);
      const clientId = await chat.say('Xin chào');
      await chat.cut();
      await chat.wait(1_000);
      await chat.connect([mine(2, 'Xin chào', clientId), ANSWER]);
      chat.expectRows(HELLO.text, 'Xin chào', ANSWER.text);
      expect(chat.row('Xin chào')).toContain('Đã gửi');
    });

    it('tin đã Chưa gửi được thì chờ bấm Gửi lại', async () => {
      const chat = await start();
      const clientId = await chat.say('Xin chào');
      await chat.cut();
      await chat.wait(ACK_TIMEOUT);
      expect(chat.row('Xin chào')).toContain('Chưa gửi được');
      await chat.connect();
      expect(chat.socket.sends).toEqual([]);
      await chat.click('Gửi lại');
      expect(chat.socket.sends).toEqual([
        { type: 'send', clientId, text: 'Xin chào' },
      ]);
    });

    it('tin gửi lúc chưa có kết nối được gửi đi khi có kết nối', async () => {
      const errors = vi.spyOn(console, 'error');
      const chat = await visit();
      await chat.say('Trước khi nối');
      expect(chat.row('Trước khi nối')).toContain('Đang gửi');
      await chat.connect();
      expect(chat.socket.sentTexts).toEqual(['Trước khi nối']);

      await chat.ack(chat.socket.sends[0].clientId, 1);
      await chat.cut();
      await chat.say('Lúc mất mạng');
      expect(chat.row('Lúc mất mạng')).toContain('Đang gửi');
      await chat.wait(1_000);
      await chat.connect();
      expect(chat.socket.sentTexts).toEqual(['Lúc mất mạng']);
      expect(errors, 'lỗi trong Console').not.toHaveBeenCalled();
    });

    it('gửi lại qua kết nối mới thì 5 giây được đếm lại từ đầu', async () => {
      const chat = await start();
      await chat.say('Xin chào');
      await chat.cut();
      await chat.wait(1_000);
      await chat.connect();
      await chat.wait(ACK_TIMEOUT - 1);
      expect(chat.row('Xin chào')).toContain('Đang gửi');
      await chat.wait(1);
      expect(chat.row('Xin chào')).toContain('Chưa gửi được');
    });

    it('tin gửi lúc mất kết nối lâu thì thành Chưa gửi được', async () => {
      const chat = await start();
      await chat.cut();
      await chat.say('Xin chào');
      await chat.wait(ACK_TIMEOUT - 1);
      expect(chat.row('Xin chào')).toContain('Đang gửi');
      await chat.wait(1);
      expect(chat.row('Xin chào')).toContain('Chưa gửi được');
      await chat.connect();
      expect(chat.socket.sends).toEqual([]);
    });

    it('rời trang thì không mở thêm kết nối và không còn hẹn giờ nào', async () => {
      const chat = await start();
      await chat.say('Xin chào');
      await chat.leave();
      expect(vi.getTimerCount()).toBe(0);
      vi.advanceTimersByTime(MAX_RETRY_DELAY * 2);
      expect(sockets).toHaveLength(1);
    });

    it('rời trang lúc đang chờ kết nối lại thì cũng vậy', async () => {
      const chat = await start();
      await chat.cut();
      await chat.leave();
      expect(vi.getTimerCount()).toBe(0);
      vi.advanceTimersByTime(MAX_RETRY_DELAY * 2);
      expect(sockets).toHaveLength(1);
    });
  });

  describe.skipIf(stagesDone < 5)(
    'Chặng 5: thu nhỏ, tin chưa đọc và đang nhập',
    () => {
      const TYPING = 'Nhân viên đang nhập';

      it('thu nhỏ thì chỉ còn nút Mở chat, kết nối vẫn giữ', async () => {
        const chat = await start(HELLO);
        await chat.click('Thu nhỏ');
        expect(() => chat.list).toThrow();
        expect(() => chat.draft).toThrow();
        expect(chat.hasButton('Thu nhỏ')).toBe(false);
        expect(chat.hasButton('Mở chat')).toBe(true);
        expect(chat.hasButton('chưa đọc')).toBe(false);
        expect(sockets.map((socket) => socket.state)).toEqual(['open']);
      });

      it('lúc thu nhỏ, nút đếm tin nhân viên gửi, kể cả lúc mất mạng', async () => {
        const chat = await start(HELLO);
        await chat.click('Thu nhỏ');
        await chat.message(ANSWER);
        await chat.message(ANSWER);
        expect(chat.hasButton('1 tin chưa đọc')).toBe(true);
        await chat.message(mine(4, 'Gửi từ máy khác'));
        await chat.cut();
        await chat.wait(1_000);
        await chat.connect([support(5, 'Tin năm'), support(6, 'Tin sáu')]);
        expect(chat.hasButton('3 tin chưa đọc')).toBe(true);
      });

      it('mở lại thì thấy tin mới nhất và tính là đã đọc', async () => {
        const chat = await start(...LONG);
        await chat.scrollTo(0);
        await chat.click('Thu nhỏ');
        await chat.message(support(31, 'Một'));
        await chat.click('Mở chat');
        expect(chat.isAtEnd).toBe(true);
        expect(chat.hasButton('tin mới')).toBe(false);
        await chat.click('Thu nhỏ');
        expect(chat.hasButton('chưa đọc')).toBe(false);
      });

      it('chữ đang soạn vẫn còn sau khi thu nhỏ rồi mở lại', async () => {
        const chat = await start();
        await chat.type('Đang viết dở');
        await chat.click('Thu nhỏ');
        await chat.click('Mở chat');
        expect(chat.draft).toBe('Đang viết dở');
      });

      it('chữ đang nhập mất sau 3 giây không có dấu hiệu mới', async () => {
        const chat = await start();
        expect(chat.page.content).not.toContain(TYPING);
        await chat.receive({ type: 'typing' });
        expect(chat.page.content).toContain(TYPING);
        await chat.wait(TYPING_TIMEOUT - 1);
        await chat.receive({ type: 'typing' });
        await chat.wait(TYPING_TIMEOUT - 1);
        expect(chat.page.content).toContain(TYPING);
        await chat.wait(1);
        expect(chat.page.content).not.toContain(TYPING);
      });

      it('tin của nhân viên tới thì chữ đang nhập mất ngay', async () => {
        const chat = await start();
        await chat.receive({ type: 'typing' });
        await chat.message(HELLO);
        chat.expectRows(HELLO.text);
        expect(chat.page.content).not.toContain(TYPING);
      });

      it('danh sách có role="log", và tin đang có không bị tạo lại', async () => {
        const chat = await start(HELLO, QUESTION);
        expect(chat.list.getAttribute('role')).toBe('log');
        const clientId = await chat.say('Xin chào');
        const texts = [HELLO.text, QUESTION.text, 'Xin chào'];
        const before = texts.map((text) => chat.element(text));
        const expectKept = (when: string) =>
          texts.forEach((text, i) =>
            expect(chat.element(text) === before[i], `${text}, ${when}`).toBe(
              true,
            ),
          );

        await chat.message(ANSWER);
        expectKept('sau khi có tin mới');
        await chat.ack(clientId, 4);
        expectKept('sau khi có ack');
      });
    },
  );
}

beforeAll(installLayout);
describe('Bản mẫu', () => check(solution, 5));
describe('Bài làm của bạn', () => check(myWork, myWork.STAGES_DONE));
