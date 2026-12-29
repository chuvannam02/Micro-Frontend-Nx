import { TestBed } from '@angular/core/testing';
import { Routes, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { must } from '../../testing/page';
import { LabPage } from '../lab';
import { CHAT } from './brief';
import { FakeServer, provideFakeServer } from './fake-server';
import { ChatSocket, ClientCommand, OPEN_SOCKET, ServerEvent } from './types';

/** Đủ lâu để server trả lời xong, nhưng nhân viên chưa kịp nhắn. */
const SOON = 900;

describe('Server giả của lab chat', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({ providers: [provideFakeServer()] });
  });
  afterEach(() => vi.useRealTimers());

  /** Mở một kết nối thẳng tới server giả và ghi lại mọi thứ nhận được. */
  function connect() {
    const socket = TestBed.inject(OPEN_SOCKET)();
    const received: (ServerEvent | { type: 'open' | 'close' })[] = [];
    socket.onopen = () => received.push({ type: 'open' });
    socket.onclose = () => received.push({ type: 'close' });
    socket.onmessage = (event) => received.push(JSON.parse(event.data));
    vi.advanceTimersByTime(SOON);
    return {
      socket,
      send: (command: ClientCommand) => socket.send(JSON.stringify(command)),
      /** Lấy ra những gì đã nhận từ lần gọi trước. */
      take: () => received.splice(0),
    };
  }

  /** Mở kết nối và xin lịch sử, như trang chat làm. */
  function join() {
    const client = connect();
    client.send({ type: 'load', afterId: 0 });
    vi.advanceTimersByTime(SOON);
    const [, history] = client.take();
    const messages = history.type === 'history' ? history.messages : [];
    return { ...client, messages };
  }

  const types = (events: { type: string }[]) => events.map(({ type }) => type);

  it('trả lời load bằng các tin sau id đó, theo thứ tự', () => {
    const { send, take, messages } = join();
    const ids = messages.map(({ id }) => id);
    expect(ids.length).toBeGreaterThan(2);
    expect(ids).toEqual([...ids].sort((a, b) => a - b));
    send({ type: 'load', afterId: ids[1] });
    vi.advanceTimersByTime(SOON);
    expect(take()).toEqual([{ type: 'history', messages: messages.slice(2) }]);
  });

  it('xác nhận tin của khách, rồi nhân viên nhập một lúc và trả lời', () => {
    const { send, take, messages } = join();
    send({ type: 'send', clientId: 'a', text: 'Xin chào' });
    vi.advanceTimersByTime(SOON);
    const id = must(messages.at(-1)).id + 1;
    const time = expect.any(Number);
    expect(take()).toEqual([
      { type: 'ack', clientId: 'a', id, time },
      {
        type: 'message',
        message: { id, clientId: 'a', author: 'me', text: 'Xin chào', time },
      },
    ]);

    vi.advanceTimersByTime(10_000);
    const reply = take();
    // Tin của nhân viên tới hai lần, để bài làm phải tự bỏ tin trùng.
    expect(types(reply)).toEqual(['typing', 'typing', 'message', 'message']);
    expect(reply[2]).toEqual(reply[3]);
    expect(reply[2]).toMatchObject({ message: { author: 'support' } });
  });

  it('tin gửi lại với cùng clientId chỉ được lưu một lần', () => {
    const { send, take, messages } = join();
    const server = TestBed.inject(FakeServer);
    server.silent.set(true);
    send({ type: 'send', clientId: 'a', text: 'Xin chào' });
    vi.advanceTimersByTime(SOON);
    expect(take(), 'chế độ không xác nhận').toEqual([]);

    server.silent.set(false);
    send({ type: 'send', clientId: 'a', text: 'Xin chào' });
    vi.advanceTimersByTime(SOON);
    expect(types(take())).toEqual(['ack']);
    expect(join().messages).toHaveLength(messages.length + 1);
  });

  it('ngắt kết nối, và từ chối kết nối mới', () => {
    const { send, take } = join();
    const server = TestBed.inject(FakeServer);
    server.supportSays();
    server.cut();
    vi.advanceTimersByTime(SOON);
    expect(types(take()), 'tin trên đường đi bị mất').toEqual(['close']);
    send({ type: 'load', afterId: 0 });
    vi.advanceTimersByTime(SOON);
    expect(take(), 'gửi qua kết nối đã đóng').toEqual([]);

    server.refusing.set(true);
    expect(types(connect().take())).toEqual(['close']);
    server.refusing.set(false);
    expect(types(connect().take())).toEqual(['open']);
  });

  it('nạp tin cũ thì gửi lại cả cuộc trò chuyện', () => {
    const { take, messages } = join();
    TestBed.inject(FakeServer).addOldMessages();
    vi.advanceTimersByTime(SOON);
    const [event] = take();
    const all = event.type === 'history' ? event.messages : [];
    expect(all).toHaveLength(messages.length + 200);
    expect(all.slice(200)).toEqual(messages);
    expect(new Set(all.map(({ id }) => id)).size).toBe(all.length);
  });

  it('cư xử như WebSocket, nên thay bằng WebSocket thật được', () => {
    expectTypeOf<WebSocket>().toExtend<ChatSocket>();
    const socket = TestBed.inject(OPEN_SOCKET)();
    expect(() => socket.send('{}'), 'chưa mở xong').toThrow(DOMException);
  });

  it('bản mẫu và bài làm của bạn có hai cuộc trò chuyện riêng', async () => {
    vi.useRealTimers();
    const childrenOf = (page: LabPage): (() => Promise<Routes>) => {
      if (typeof page === 'function') throw new Error('Thiếu route riêng');
      return page.routes;
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'solution', loadChildren: childrenOf(CHAT.solution) },
          { path: 'my-work', loadChildren: childrenOf(CHAT.myWork) },
        ]),
      ],
    });
    const harness = await RouterTestingHarness.create();
    const serverAt = async (url: string) => {
      await harness.navigateByUrl(url);
      return must(harness.routeDebugElement).injector.get(FakeServer);
    };
    const first = await serverAt('/solution');
    expect(await serverAt('/my-work')).not.toBe(first);
    expect(await serverAt('/solution'), 'quay lại thì còn nguyên').toBe(first);
  });
});
