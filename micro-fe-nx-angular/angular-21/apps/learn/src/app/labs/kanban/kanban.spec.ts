/**
 * jsdom chưa có getAnimations(), và thiếu hàm này thì Angular bỏ qua
 * animate.enter, animate.leave. Script dưới đây chạy trước khi Angular được tải.
 * @vitest-environment jsdom
 * @vitest-environment-options { "html": "<!doctype html><script>Element.prototype.getAnimations = () => []</script>" }
 */
import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Page, must, open } from '../../testing/page';
import * as myWork from './my-work';
import * as solution from './solution';
import { BoardStoreContract, COLUMNS, ColumnId, SAMPLE_CARDS } from './types';

interface Work {
  Board: Type<unknown>;
  BoardStore: Type<BoardStoreContract>;
  STORAGE_KEY: string;
}

/** Tên các thẻ mẫu: ba thẻ ở `todo`, hai thẻ ở `doing`, một thẻ ở `done`. */
const [cancel, images, email, fee, price, payment] = SAMPLE_CARDS.map(
  (card) => card.title,
);
const originals = structuredClone(SAMPLE_CARDS);

/** Gửi một sự kiện như trình duyệt. Trả về true nếu có nơi gọi preventDefault(). */
function fire(target: EventTarget, type: string, extra: object = {}): boolean {
  const event = new Event(type, { bubbles: true, cancelable: true });
  return !target.dispatchEvent(Object.assign(event, extra));
}

/** Đọc và thao tác trên bảng, tìm mọi thứ theo quy ước trong đề bài. */
class BoardPage {
  /** Phần tử đang nằm dưới con trỏ trong lúc kéo. */
  private pointer: Element | null = null;

  constructor(readonly page: Page) {}

  column(id: ColumnId): Page {
    return this.page.within(`[data-testid="column-${id}"]`);
  }

  /** Tên các thẻ đang thấy trong một cột, từ trên xuống. */
  titles(id: ColumnId): string[] {
    return this.titlesIn(this.column(id).root);
  }

  titlesIn(root: Element): string[] {
    const titles = root.querySelectorAll('[data-testid="card-title"]');
    return [...titles].map((title) => (title.textContent ?? '').trim());
  }

  card(title: string): Page {
    const cards = this.page.root.querySelectorAll<HTMLElement>(
      '[data-testid="card"]',
    );
    const found = [...cards].find((card) => this.titlesIn(card)[0] === title);
    return new Page(this.page.fixture, must(found, `thẻ "${title}"`));
  }

  async add(title: string): Promise<void> {
    await this.page.fill('Thẻ mới', title);
    await this.page.click('Thêm thẻ');
  }

  /** Các phần tử đang được tô sáng trong lúc kéo. */
  get lit(): Element[] {
    return [...this.page.root.querySelectorAll('.drop-here')];
  }

  // Bốn hàm dưới đây gửi sự kiện theo đúng thứ tự của trình duyệt.

  /** Bắt đầu kéo một thẻ. Lúc này con trỏ nằm trên chính thẻ đó. */
  async grab(title: string): Promise<Element> {
    const source = this.card(title).root;
    fire(source, 'dragstart');
    await this.hover(source);
    return source;
  }

  /** Đưa con trỏ tới một phần tử. Trả về true nếu thả được ở đó. */
  async hover(target: Element): Promise<boolean> {
    const previous = this.pointer;
    this.pointer = target;
    if (previous !== target) {
      fire(target, 'dragenter', { relatedTarget: previous });
      if (previous) fire(previous, 'dragleave', { relatedTarget: target });
    }
    const accepted = fire(target, 'dragover');
    await this.page.fixture.whenStable();
    return accepted;
  }

  /** Thả ở chỗ con trỏ. Trả về true nếu có nơi gọi preventDefault(). */
  async drop(): Promise<boolean> {
    const prevented = fire(must(this.pointer), 'drop');
    this.pointer = null;
    await this.page.fixture.whenStable();
    return prevented;
  }

  /** Kết thúc lần kéo. Chưa thả ở đâu thì là bỏ dở, như khi nhấn phím Esc. */
  async end(source: Element): Promise<void> {
    if (this.pointer) fire(this.pointer, 'dragleave');
    this.pointer = null;
    // Thẻ đã bị gỡ khỏi trang thì sự kiện này không tới được bảng nữa.
    fire(source, 'dragend');
    await this.page.fixture.whenStable();
  }

  /** Kéo một thẻ rồi thả ở `target`. Nơi không nhận dragover thì không có drop. */
  async drag(title: string, target: Element): Promise<void> {
    const source = await this.grab(title);
    if (await this.hover(target)) await this.drop();
    await this.end(source);
  }
}

function check(work: Work, stagesDone: number): void {
  const openBoard = async () => new BoardPage(await open(work.Board));

  beforeEach(() => localStorage.clear());
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    // Code sửa thẳng vào thẻ cũng làm hỏng thẻ mẫu của các test sau.
    SAMPLE_CARDS.forEach((card, i) => Object.assign(card, originals[i]));
  });

  describe.skipIf(stagesDone < 1)('Chặng 1: store của bảng', () => {
    let store: BoardStoreContract;
    beforeEach(() => {
      store = TestBed.inject(work.BoardStore);
    });

    const column = (id: ColumnId) =>
      must(store.columns().find((item) => item.id === id)).cards;
    const ids = (id: ColumnId) => column(id).map((card) => card.id);

    it('có đủ các cột theo thứ tự và các thẻ mẫu', () => {
      expect(store.columns().map(({ id, title }) => ({ id, title }))).toEqual(
        COLUMNS.map(({ id, title }) => ({ id, title })),
      );
      expect(ids('todo')).toEqual(['c1', 'c2', 'c3']);
      expect(ids('doing')).toEqual(['c4', 'c5']);
      expect(ids('done')).toEqual(['c6']);
    });

    it('add cắt khoảng trắng và thêm vào cuối cột todo', () => {
      expect(store.add('  Viết hướng dẫn  ')).toBe(true);
      expect(column('todo').map((card) => card.title)).toEqual([
        cancel,
        images,
        email,
        'Viết hướng dẫn',
      ]);
    });

    it('add từ chối tên trống', () => {
      expect(store.add('')).toBe(false);
      expect(store.add('   ')).toBe(false);
      expect(ids('todo')).toEqual(['c1', 'c2', 'c3']);
    });

    it('thẻ mới có id chưa thẻ nào dùng', () => {
      store.add('Một');
      store.remove('c1');
      store.add('Hai');
      store.add('Ba');
      const all = store.columns().flatMap((item) => item.cards);
      expect(new Set(all.map((card) => card.id)).size).toBe(8);
    });

    it('remove xoá đúng một thẻ', () => {
      store.remove('c2');
      expect(ids('todo')).toEqual(['c1', 'c3']);
      expect(ids('doing')).toEqual(['c4', 'c5']);
    });

    it('move đổi thứ tự trong một cột', () => {
      expect(store.move('c3', 'todo', 'c1')).toBe(true);
      expect(ids('todo')).toEqual(['c3', 'c1', 'c2']);
      expect(store.move('c3', 'todo', 'c2')).toBe(true);
      expect(ids('todo')).toEqual(['c1', 'c3', 'c2']);
      expect(store.move('c1', 'todo')).toBe(true);
      expect(ids('todo')).toEqual(['c3', 'c2', 'c1']);
      expect(ids('doing')).toEqual(['c4', 'c5']);
    });

    it('move sang cột khác, đúng chỗ được yêu cầu', () => {
      expect(store.move('c1', 'doing', 'c5')).toBe(true);
      expect(ids('todo')).toEqual(['c2', 'c3']);
      expect(ids('doing')).toEqual(['c4', 'c1', 'c5']);
      expect(store.move('c4', 'done')).toBe(true);
      expect(ids('doing')).toEqual(['c1', 'c5']);
      expect(ids('done')).toEqual(['c6', 'c4']);
      expect(store.move('c6', 'todo', 'c2')).toBe(true);
      expect(ids('todo')).toEqual(['c6', 'c2', 'c3']);
    });

    it('beforeId không nằm trong cột thì xuống cuối cột', () => {
      expect(store.move('c1', 'done', 'c2')).toBe(true);
      expect(ids('done')).toEqual(['c6', 'c1']);
      expect(ids('todo')).toEqual(['c2', 'c3']);
    });

    it('không có gì đổi thì trả về false và không báo cho ai', () => {
      const before = store.columns();
      expect(store.move('không có', 'todo'), 'id không có').toBe(false);
      expect(store.move('c1', 'todo', 'c1'), 'trước chính nó').toBe(false);
      expect(store.move('c1', 'todo', 'c2'), 'đã đứng trước c2').toBe(false);
      expect(store.move('c3', 'todo'), 'đã ở cuối todo').toBe(false);
      expect(store.move('c5', 'doing'), 'đã ở cuối doing').toBe(false);
      store.remove('không có');
      store.add(' ');
      expect(store.columns(), 'columns() bị tính lại').toBe(before);
    });

    it('không sửa dữ liệu đã đọc từ trước', () => {
      const before = store.columns();
      const copy = structuredClone(before);
      store.move('c1', 'todo');
      store.move('c2', 'done', 'c6');
      store.add('Viết hướng dẫn');
      store.remove('c4');
      expect(before).toEqual(copy);
    });

    it('bên ngoài không ghi được vào columns', () => {
      expect('set' in store.columns).toBe(false);
    });
  });

  describe.skipIf(stagesDone < 2)('Chặng 2: hiện, thêm, xoá, lọc', () => {
    it('hiện các cột với thẻ và số thẻ', async () => {
      const board = await openBoard();
      expect(board.titles('todo')).toEqual([cancel, images, email]);
      expect(board.titles('doing')).toEqual([fee, price]);
      expect(board.titles('done')).toEqual([payment]);
      expect(board.column('todo').content).toContain('Cần làm (3)');
      expect(board.column('doing').content).toContain('Đang làm (2');
      expect(board.column('done').content).toContain('Xong (1)');
    });

    it('bấm Thêm thẻ thì có thẻ mới và ô nhập trống lại', async () => {
      const board = await openBoard();
      await board.add('  Viết hướng dẫn ');
      expect(board.titles('todo')).toEqual([
        cancel,
        images,
        email,
        'Viết hướng dẫn',
      ]);
      expect(board.column('todo').content).toContain('Cần làm (4)');
      expect(board.page.field('Thẻ mới').value).toBe('');
    });

    it('nhấn Enter trong ô nhập cũng thêm được', async () => {
      const board = await openBoard();
      await board.page.fill('Thẻ mới', 'Viết hướng dẫn');
      // Trong trình duyệt, Enter gửi <form> chứa ô nhập.
      const { form } = board.page.field('Thẻ mới');
      must(form, '<form> quanh ô "Thẻ mới"').requestSubmit();
      await board.page.fixture.whenStable();
      expect(board.titles('todo')).toContain('Viết hướng dẫn');
    });

    it('tên toàn khoảng trắng thì không thêm', async () => {
      const board = await openBoard();
      await board.add('   ');
      expect(board.titles('todo')).toHaveLength(3);
    });

    it('nút Xoá bỏ đúng thẻ đó và giảm số đếm', async () => {
      const board = await openBoard();
      await board.card(images).click('Xoá');
      expect(board.titles('todo')).toEqual([cancel, email]);
      expect(board.column('todo').content).toContain('Cần làm (2)');
    });

    it('lọc không phân biệt hoa thường, bỏ lọc thì hiện lại đủ', async () => {
      const board = await openBoard();
      await board.page.fill('Lọc thẻ', 'ĐƠN');
      expect(board.titles('todo')).toEqual([cancel, email]);
      expect(board.titles('doing')).toEqual([fee]);
      expect(board.titles('done')).toEqual([]);
      await board.page.fill('Lọc thẻ', '');
      expect(board.titles('todo')).toEqual([cancel, images, email]);
      expect(board.titles('done')).toEqual([payment]);
    });

    it('lọc không làm đổi số đếm', async () => {
      const board = await openBoard();
      await board.page.fill('Lọc thẻ', 'đơn');
      expect(board.column('todo').content).toContain('Cần làm (3)');
      expect(board.column('done').content).toContain('Xong (1)');
    });
  });

  describe.skipIf(stagesDone < 3)('Chặng 3: chuyển thẻ', () => {
    it('nút sang cột bên cạnh đưa thẻ xuống cuối cột đó', async () => {
      const board = await openBoard();
      await board.card(cancel).click('Sang cột sau');
      expect(board.titles('todo')).toEqual([images, email]);
      expect(board.titles('doing')).toEqual([fee, price, cancel]);
      await board.card(fee).click('Sang cột trước');
      expect(board.titles('todo')).toEqual([images, email, fee]);
    });

    it('nút Lên, Xuống đổi chỗ với thẻ kế bên', async () => {
      const board = await openBoard();
      await board.card(images).click('Lên');
      expect(board.titles('todo')).toEqual([images, cancel, email]);
      await board.card(images).click('Xuống');
      expect(board.titles('todo')).toEqual([cancel, images, email]);
      await board.card(images).click('Xuống');
      expect(board.titles('todo')).toEqual([cancel, email, images]);
    });

    it('nút không còn chỗ để đi thì bị khoá', async () => {
      const board = await openBoard();
      const locked = (title: string) =>
        ['Sang cột trước', 'Sang cột sau', 'Lên', 'Xuống'].filter(
          (label) => board.card(title).button(label).disabled,
        );
      expect(locked(cancel)).toEqual(['Sang cột trước', 'Lên']);
      expect(locked(images)).toEqual(['Sang cột trước']);
      expect(locked(price)).toEqual(['Xuống']);
      expect(locked(payment)).toEqual(['Sang cột sau', 'Lên', 'Xuống']);
    });

    it('bấm nút chuyển xong, focus vẫn ở trong thẻ đó', async () => {
      const board = await openBoard();
      for (const label of [
        'Lên',
        'Xuống',
        'Xuống',
        'Sang cột sau',
        'Sang cột sau',
        'Sang cột trước',
      ]) {
        board.card(images).button(label).focus();
        await board.card(images).click(label);
        const active = document.activeElement;
        expect(board.card(images).root.contains(active), label).toBe(true);
        expect(active?.matches(':disabled'), label).toBe(false);
      }
    });

    it('thả lên một thẻ thì nằm ngay trước thẻ đó', async () => {
      const board = await openBoard();
      expect(board.card(price).root.draggable).toBe(true);
      await board.drag(price, board.card(images).root);
      expect(board.titles('todo')).toEqual([cancel, price, images, email]);
      expect(board.titles('doing')).toEqual([fee]);
      await board.drag(cancel, board.card(email).root);
      expect(board.titles('todo')).toEqual([price, images, cancel, email]);
    });

    it('thả vào chỗ khác của cột thì xuống cuối cột', async () => {
      const board = await openBoard();
      await board.drag(cancel, board.column('done').root);
      expect(board.titles('todo')).toEqual([images, email]);
      expect(board.titles('done')).toEqual([payment, cancel]);
      await board.drag(images, board.column('todo').root);
      expect(board.titles('todo')).toEqual([email, images]);
    });

    it('thả thẻ lên chính nó thì không có gì đổi', async () => {
      const board = await openBoard();
      await board.drag(cancel, board.card(cancel).root);
      expect(board.titles('todo')).toEqual([cancel, images, email]);
    });

    it('chỉ tô sáng đúng chỗ thẻ sẽ nằm', async () => {
      const board = await openBoard();
      await board.grab(cancel);
      await board.hover(board.card(price).root);
      expect(board.lit).toEqual([board.card(price).root]);
      await board.hover(board.column('done').root);
      expect(board.lit).toEqual([board.column('done').root]);
    });

    it('ra ngoài, thả xong hoặc bỏ dở thì không còn chỗ nào sáng', async () => {
      const board = await openBoard();
      const target = board.card(price).root;
      const source = await board.grab(cancel);
      await board.hover(target);
      await board.hover(document.body);
      expect(board.lit, 'ra ngoài').toEqual([]);

      await board.hover(target);
      await board.end(source);
      expect(board.lit, 'bỏ dở').toEqual([]);
      expect(await board.hover(target), 'sau khi bỏ dở').toBe(false);

      // Thẻ sang cột khác nên phần tử cũ bị gỡ, trình duyệt không gửi dragend.
      await board.grab(cancel);
      await board.hover(target);
      expect(await board.drop(), 'drop gọi preventDefault()').toBe(true);
      expect(board.titles('doing')).toEqual([fee, cancel, price]);
      expect(board.lit, 'thả xong').toEqual([]);
      expect(await board.hover(target), 'sau khi thả').toBe(false);
    });

    it('không nhận thứ không phải thẻ', async () => {
      const board = await openBoard();
      const targets = [board.card(price).root, board.column('done').root];
      for (const target of targets) {
        expect(await board.hover(target), 'một file').toBe(false);
        expect(board.lit).toEqual([]);
      }
      // Kéo chữ bôi đen: dragstart bắt đầu từ chữ, không phải từ thẻ.
      const title = board
        .card(cancel)
        .root.querySelector('[data-testid="card-title"]');
      fire(must(must(title).firstChild), 'dragstart');
      for (const target of targets) {
        expect(await board.hover(target), 'chữ trong thẻ').toBe(false);
        expect(board.lit).toEqual([]);
      }
    });

    it('đặt dữ liệu và kiểu kéo cho trình duyệt', async () => {
      const board = await openBoard();
      const dataTransfer = { setData: vi.fn(), effectAllowed: 'uninitialized' };
      fire(board.card(cancel).root, 'dragstart', { dataTransfer });
      expect(dataTransfer.setData).toHaveBeenCalled();
      expect(dataTransfer.effectAllowed).toBe('move');
    });

    it('đang lọc thì Lên, Xuống tính theo các thẻ đang thấy', async () => {
      const board = await openBoard();
      await board.page.fill('Lọc thẻ', 'đơn');
      expect(board.card(cancel).button('Lên').disabled).toBe(true);
      await board.card(email).click('Lên');
      expect(board.titles('todo')).toEqual([email, cancel]);
      await board.card(email).click('Xuống');
      expect(board.titles('todo')).toEqual([cancel, email]);
      expect(board.card(email).button('Xuống').disabled).toBe(true);
    });

    it('đang lọc mà kéo thả, bỏ lọc ra thẻ vẫn đúng chỗ', async () => {
      const board = await openBoard();
      await board.page.fill('Lọc thẻ', 'đơn');
      await board.drag(fee, board.card(email).root);
      await board.drag(cancel, board.column('doing').root);
      await board.page.fill('Lọc thẻ', '');
      expect(board.titles('todo')).toEqual([images, fee, email]);
      expect(board.titles('doing')).toEqual([price, cancel]);
    });
  });

  describe.skipIf(stagesDone < 4)('Chặng 4: giới hạn số thẻ', () => {
    /** Mở bảng rồi chuyển thêm một thẻ, để cột Đang làm có đủ 3 thẻ. */
    const openFull = async () => {
      const board = await openBoard();
      await board.card(email).click('Sang cột sau');
      return board;
    };
    const alert = (board: BoardPage) =>
      board.page.root.querySelector('[role="alert"]')?.textContent?.trim() ??
      '';

    it('số đếm ghi cả giới hạn', async () => {
      const board = await openBoard();
      expect(board.column('doing').content).toContain('Đang làm (2/3)');
      expect(board.column('todo').content).toContain('Cần làm (3)');
      await board.card(email).click('Sang cột sau');
      expect(board.column('doing').content).toContain('Đang làm (3/3)');
    });

    it('store không nhận thêm thẻ vào cột đã đủ', () => {
      const store = TestBed.inject(work.BoardStore);
      expect(store.move('c3', 'doing')).toBe(true);
      const before = store.columns();
      expect(store.move('c1', 'doing')).toBe(false);
      expect(store.move('c1', 'doing', 'c4')).toBe(false);
      expect(store.columns()).toBe(before);
    });

    it('bấm nút chuyển vào cột đã đủ thì báo lỗi, thẻ ở yên', async () => {
      const board = await openFull();
      expect(alert(board)).toBe('');
      await board.card(cancel).click('Sang cột sau');
      expect(board.titles('todo')).toEqual([cancel, images]);
      expect(board.titles('doing')).toEqual([fee, price, email]);
      expect(alert(board)).toContain('Đang làm');
      expect(alert(board)).toContain('3');
    });

    it('lời báo mất đi khi bảng thay đổi', async () => {
      const board = await openFull();
      await board.card(cancel).click('Sang cột sau');
      await board.card(fee).click('Sang cột sau');
      expect(alert(board)).toBe('');
    });

    it('cột đã đủ không nhận thẻ kéo từ cột khác', async () => {
      const board = await openFull();
      await board.grab(cancel);
      expect(await board.hover(board.card(fee).root)).toBe(false);
      expect(await board.hover(board.column('doing').root)).toBe(false);
      expect(board.lit).toEqual([]);
      expect(await board.hover(board.column('done').root)).toBe(true);
    });

    it('trong cột đã đủ vẫn đổi được thứ tự', async () => {
      const board = await openFull();
      await board.card(email).click('Lên');
      expect(board.titles('doing')).toEqual([fee, email, price]);
      await board.drag(price, board.card(fee).root);
      expect(board.titles('doing')).toEqual([price, fee, email]);
      await board.drag(price, board.column('doing').root);
      expect(board.titles('doing')).toEqual([fee, email, price]);
    });
  });

  describe.skipIf(stagesDone < 5)('Chặng 5: hoàn tác, lưu, hiệu ứng', () => {
    const all = (board: BoardPage) => COLUMNS.map(({ id }) => board.titles(id));
    const sample = [[cancel, images, email], [fee, price], [payment]];

    /** Tải lại trang: mất hết những gì trong bộ nhớ, chỉ còn localStorage. */
    const reload = () => {
      TestBed.resetTestingModule();
      return openBoard();
    };

    it('hoàn tác và làm lại từng bước', async () => {
      const board = await openBoard();
      const states = [all(board)];
      await board.add('Viết hướng dẫn');
      states.push(all(board));
      await board.card(images).click('Xoá');
      states.push(all(board));
      await board.card(cancel).click('Sang cột sau');
      states.push(all(board));

      for (const state of [...states].reverse().slice(1)) {
        await board.page.click('Hoàn tác');
        expect(all(board)).toEqual(state);
      }
      for (const state of states.slice(1)) {
        await board.page.click('Làm lại');
        expect(all(board)).toEqual(state);
      }
    });

    it('nút bị khoá khi không có gì để hoàn tác hay làm lại', async () => {
      const board = await openBoard();
      const locked = () =>
        ['Hoàn tác', 'Làm lại'].map(
          (label) => board.page.button(label).disabled,
        );
      expect(locked()).toEqual([true, true]);
      await board.card(images).click('Xoá');
      expect(locked()).toEqual([false, true]);
      await board.page.click('Hoàn tác');
      expect(locked()).toEqual([true, false]);
    });

    it('hành động mới xoá những gì có thể làm lại', async () => {
      const board = await openBoard();
      await board.card(images).click('Xoá');
      await board.page.click('Hoàn tác');
      await board.add('Viết hướng dẫn');
      expect(board.page.button('Làm lại').disabled).toBe(true);
      await board.page.click('Hoàn tác');
      expect(all(board)).toEqual(sample);
    });

    it('hành động không đổi gì thì không phải là một bước', async () => {
      const board = await openBoard();
      await board.add('   ');
      await board.drag(cancel, board.card(cancel).root);
      await board.drag(email, board.column('todo').root);
      expect(board.page.button('Hoàn tác').disabled).toBe(true);
      await board.card(email).click('Sang cột sau');
      await board.card(cancel).click('Sang cột sau'); // cột đã đủ
      await board.page.click('Hoàn tác');
      expect(all(board)).toEqual(sample);
      expect(board.page.button('Hoàn tác').disabled).toBe(true);
    });

    it('tải lại trang thì bảng còn nguyên', async () => {
      const board = await openBoard();
      await board.add('Viết hướng dẫn');
      await board.card(images).click('Sang cột sau');
      await board.card(email).click('Lên');
      const before = all(board);
      const saved = localStorage.getItem(work.STORAGE_KEY) ?? 'chưa lưu gì';
      expect(saved).toContain('Viết hướng dẫn');
      expect(all(await reload())).toEqual(before);
    });

    it('xoá hết thẻ rồi tải lại thì bảng vẫn trống', async () => {
      const board = await openBoard();
      for (const { title } of SAMPLE_CARDS)
        await board.card(title).click('Xoá');
      expect(all(await reload())).toEqual([[], [], []]);
    });

    it('sau khi tải lại, thẻ mới vẫn có id riêng', async () => {
      const board = await openBoard();
      await board.add('Một');
      const again = await reload();
      await again.add('Hai');
      const cards = TestBed.inject(work.BoardStore)
        .columns()
        .flatMap((column) => column.cards);
      expect(new Set(cards.map((card) => card.id)).size).toBe(8);
    });

    it.each([
      ['không phải JSON', 'hỏng'],
      ['không phải danh sách', '{"cards":[]}'],
      ['danh sách không chứa thẻ', '[null]'],
      ['thẻ thiếu tên', '[{"id":"c1","column":"todo"}]'],
      ['cột đã bỏ', '[{"id":"c1","title":"Cũ","column":"review"}]'],
    ])('dữ liệu đã lưu: %s thì dùng lại thẻ mẫu', async (_, saved) => {
      localStorage.setItem(work.STORAGE_KEY, saved);
      expect(all(await openBoard())).toEqual(sample);
    });

    describe('hiệu ứng', () => {
      // Dài đến mức không tự kết thúc trong lúc test chạy.
      const animation = {
        animationName: 'thử',
        effect: { getTiming: () => ({ duration: 60_000 }) },
      };
      const frame = () =>
        new Promise((resolve) => requestAnimationFrame(resolve));

      /**
       * Mở bảng có bật hiệu ứng. Angular chỉ gọi getAnimations() trên những
       * phần tử nó đang chạy hiệu ứng, nên `animated` chính là các phần tử đó.
       */
      const openAnimated = async () => {
        const spy = vi
          .spyOn(Element.prototype, 'getAnimations')
          .mockReturnValue([animation as unknown as Animation]);
        TestBed.configureTestingModule({ animationsEnabled: true });
        const board = await openBoard();
        const animated = () => spy.mock.contexts as Element[];

        /** Chờ vẽ xong, rồi chờ Angular bắt đầu hiệu ứng ở khung hình kế tiếp. */
        const settle = async () => {
          await board.page.fixture.whenStable();
          await frame();
          await frame();
        };
        /** Cho hiệu ứng đang chạy trên một thẻ kết thúc. */
        const finish = async (card: Element) => {
          const running = animated().find((element) => element.contains(card));
          const { animationName } = animation;
          fire(must(running, 'hiệu ứng trên thẻ'), 'animationend', {
            animationName,
          });
          await settle();
          spy.mockClear();
        };

        await settle();
        spy.mockClear();
        return { board, animated, settle, finish };
      };

      it('thẻ mới hiện dần', async () => {
        const { board, animated, settle } = await openAnimated();
        await board.add('Viết hướng dẫn');
        await settle();
        const card = board.card('Viết hướng dẫn').root;
        expect(animated().some((element) => element.contains(card))).toBe(true);
      });

      it('thẻ bị xoá mờ dần rồi mới biến mất', async () => {
        const { board, settle, finish } = await openAnimated();
        const card = board.card(images);
        await card.click('Xoá');
        await settle();
        expect(card.root.isConnected, 'còn trên trang').toBe(true);
        await finish(card.root);
        expect(card.root.isConnected, 'hết hiệu ứng').toBe(false);
      });

      /** Mở bảng rồi thêm một thẻ, và đợi thẻ đó hiện dần xong. */
      const openAfterAdd = async () => {
        const { board, animated, settle, finish } = await openAnimated();
        await board.add('Viết hướng dẫn');
        await settle();
        await finish(board.card('Viết hướng dẫn').root);

        const expectStill = async (what: string) => {
          await settle();
          const titles = board.titlesIn(board.page.root);
          expect(titles, what).toHaveLength(new Set(titles).size);
          expect(animated(), what).toEqual([]);
        };
        return { board, expectStill };
      };

      it('thẻ đổi chỗ thì không chạy hiệu ứng, không hiện ở hai nơi', async () => {
        const { board, expectStill } = await openAfterAdd();
        for (const label of [
          'Lên',
          'Xuống',
          'Sang cột sau',
          'Sang cột trước',
        ]) {
          await board.card('Viết hướng dẫn').click(label);
          await expectStill(label);
        }
        await board.drag(fee, board.card(cancel).root);
        await expectStill('kéo thả');
      });

      it('thẻ ẩn hiện do lọc thì không chạy hiệu ứng', async () => {
        const { board, expectStill } = await openAfterAdd();
        await board.page.fill('Lọc thẻ', 'đơn');
        await expectStill('lọc');
        await board.page.fill('Lọc thẻ', '');
        await expectStill('bỏ lọc');
      });

      it('CSS có xét prefers-reduced-motion', async () => {
        await openBoard();
        const styles = [...document.querySelectorAll('style')];
        expect(styles.map((style) => style.textContent).join('\n')).toContain(
          'prefers-reduced-motion',
        );
      });
    });
  });
}

describe('Bản mẫu', () => check(solution, 5));
describe('Bài làm của bạn', () => check(myWork, myWork.STAGES_DONE));
