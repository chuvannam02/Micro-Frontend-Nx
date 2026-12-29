import { Location } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  TestRequest,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  Router,
  provideRouter,
  withComponentInputBinding,
} from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Page, must } from '../../testing/page';
import * as myWork from './my-work';
import * as solution from './solution';
import { Product, ProductTableWork } from './types';

const LIST = '/labs/product-table/my-work';
const OTHER = '/trang-khac';

const product = (id: number, name: string, favorite = false): Product => ({
  id,
  name,
  price: id * 11_000,
  favorite,
});
const [RAINCOAT, PENCIL, CUP, UMBRELLA, RULER] = [
  product(1, 'Áo mưa'),
  product(2, 'Bút chì'),
  product(3, 'Cốc sứ', true),
  product(4, 'Dù gấp'),
  product(5, 'Ê ke'),
];
const ALL = [RAINCOAT, PENCIL, CUP, UMBRELLA, RULER];

@Component({
  selector: 'app-other-page',
  template: 'Trang khác',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class OtherPage {}

const parse = (url: string) => new URL(url, 'http://localhost');
const params = (url: string) => Object.fromEntries(parse(url).searchParams);
const squash = (text: string | null) =>
  (text ?? '').replace(/\s+/g, ' ').trim();

function check(work: ProductTableWork, stagesDone: number): void {
  let harness: RouterTestingHarness;
  let page: Page;

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter(
          [
            { path: LIST.slice(1), component: work.ProductTable },
            { path: OTHER.slice(1), component: OtherPage },
          ],
          withComponentInputBinding(),
        ),
      ],
    });
    // Ứng dụng thật tự bật việc này. Thiếu nó thì nút Back không tới được Router.
    TestBed.inject(Router).setUpLocationChangeListener();
  });

  afterEach(() => vi.useRealTimers());

  /** Cho đồng hồ chạy rồi vẽ lại. Không chờ API trả lời. */
  async function wait(ms: number): Promise<void> {
    await vi.advanceTimersByTimeAsync(ms);
    TestBed.tick();
  }

  /** Chờ Router và các signal chạy xong. */
  async function settle(): Promise<void> {
    for (let i = 0; i < 3; i++) await wait(1);
  }

  /** Mở trang, giống như gõ địa chỉ vào trình duyệt. */
  async function open(query: string): Promise<void> {
    harness = await RouterTestingHarness.create(LIST + query);
    page = new Page(harness.fixture, must(harness.routeNativeElement));
    await settle();
  }

  /** Bấm một liên kết nằm ngoài component. */
  async function follow(url: string): Promise<void> {
    await harness.navigateByUrl(url);
    await settle();
  }

  async function back(): Promise<void> {
    TestBed.inject(Location).back();
    await settle();
  }

  const path = () => TestBed.inject(Location).path();
  const address = () => params(path());

  async function click(label: string): Promise<void> {
    page.button(label).click();
    await settle();
  }

  const sortBox = () => page.field('Sắp xếp') as HTMLSelectElement;
  const sorting = () => squash(sortBox().selectedOptions[0].textContent);

  async function sortBy(label: string): Promise<void> {
    const options = [...sortBox().options];
    const option = options.find((item) => squash(item.textContent) === label);
    sortBox().value = must(option, `mục "${label}"`).value;
    for (const type of ['input', 'change'])
      sortBox().dispatchEvent(new Event(type, { bubbles: true }));
    await settle();
  }

  const searchBox = () => page.field('Tìm sản phẩm');

  function type(text: string): void {
    searchBox().focus();
    searchBox().value = text;
    searchBox().dispatchEvent(new Event('input', { bubbles: true }));
    TestBed.tick();
  }

  /** Gõ rồi chờ đủ lâu để URL đổi. */
  async function search(text: string): Promise<void> {
    type(text);
    await wait(300);
    await settle();
  }

  /** Lấy ra request đang chờ. Không có hoặc có nhiều hơn một đều là lỗi. */
  function asked(method: string, pathname: string): TestRequest {
    const requests = TestBed.inject(HttpTestingController)
      .match(
        (request) =>
          request.method === method &&
          parse(request.urlWithParams).pathname === pathname,
      )
      .filter((request) => !request.cancelled);
    expect(requests.length, `số request ${method} ${pathname} đang chờ`).toBe(
      1,
    );
    return requests[0];
  }

  const askedList = () => asked('GET', '/api/products');
  const queryOf = ({ request }: TestRequest) => params(request.urlWithParams);

  async function reply(
    request: TestRequest,
    items: Product[],
    total = 40,
  ): Promise<void> {
    // Bản sao, giống server thật: sửa vào dòng nhận được không lan sang test khác.
    request.flush(structuredClone({ items, total }));
    await settle();
  }

  async function refuse(request: TestRequest): Promise<void> {
    request.flush('', { status: 500, statusText: 'Server Error' });
    await settle();
  }

  const rows = () =>
    [...page.root.querySelectorAll('[data-testid="product"]')].map((row) =>
      squash(row.textContent),
    );
  const names = () =>
    rows().map((row) => ALL.find(({ name }) => row.includes(name))?.name);
  const busy = () =>
    must(page.root.querySelector('table'), '<table>').ariaBusy === 'true';
  const alerts = () =>
    [...page.root.querySelectorAll('[role="alert"]')]
      .map((element) => squash(element.textContent))
      .join(' ')
      .trim();

  describe.skipIf(stagesDone < 1)('Chặng 1: URL quyết định danh sách', () => {
    it('mở một địa chỉ thì tải đúng trang của địa chỉ đó', async () => {
      await open('?q=bút&sort=-price&page=2');
      expect(queryOf(askedList())).toEqual({
        q: 'bút',
        sort: '-price',
        page: '2',
      });
    });

    it.each([
      { what: 'thiếu cả ba tham số', query: '' },
      { what: 'page không phải số', query: '?page=abc' },
      { what: 'page âm', query: '?page=-2' },
      { what: 'page bằng 0', query: '?page=0' },
      { what: 'page có phần lẻ', query: '?page=1.5' },
      { what: 'sort không có trong SORT_OPTIONS', query: '?sort=xyz' },
    ])('$what thì dùng giá trị mặc định', async ({ query }) => {
      await open(query);
      expect(queryOf(askedList())).toEqual({ q: '', sort: 'name', page: '1' });
    });

    it('tham số biến mất khỏi URL thì về lại mặc định', async () => {
      await open('?q=bút&sort=price&page=3');
      await reply(askedList(), [RULER]);
      await follow(LIST);
      expect(queryOf(askedList())).toEqual({ q: '', sort: 'name', page: '1' });
      expect(sorting()).toBe('Tên A đến Z');
    });

    it('Trang sau và Trang trước đổi page trên URL rồi tải trang đó', async () => {
      await open('?q=bút&sort=price');
      await reply(askedList(), [RAINCOAT]);
      await click('Trang sau');
      expect(address()).toEqual({ q: 'bút', sort: 'price', page: '2' });
      const second = askedList();
      expect(queryOf(second)).toEqual({ q: 'bút', sort: 'price', page: '2' });
      await reply(second, [PENCIL]);

      await click('Trang trước');
      expect(address()).toEqual({ q: 'bút', sort: 'price' });
      expect(queryOf(askedList())).toEqual({
        q: 'bút',
        sort: 'price',
        page: '1',
      });
    });

    it('đổi cách sắp xếp thì về trang 1 và giữ q', async () => {
      await open('?q=bút&page=3');
      await reply(askedList(), [RAINCOAT]);
      await sortBy('Giá cao đến thấp');
      expect(address()).toEqual({ q: 'bút', sort: '-price' });
      const sorted = askedList();
      expect(queryOf(sorted)).toEqual({ q: 'bút', sort: '-price', page: '1' });
      await reply(sorted, [PENCIL]);

      await sortBy('Tên A đến Z');
      expect(address()).toEqual({ q: 'bút' });
    });

    it('ô Sắp xếp hiện đúng cách sắp xếp trên URL ngay khi mở', async () => {
      await open('?sort=-price');
      expect(sorting()).toBe('Giá cao đến thấp');
    });

    it('nút Back đưa về danh sách trước đó', async () => {
      await open('');
      await reply(askedList(), [RAINCOAT]);
      await click('Trang sau');
      await reply(askedList(), [PENCIL]);
      await sortBy('Giá thấp đến cao');
      await reply(askedList(), [CUP]);

      await back();
      expect(address()).toEqual({ page: '2' });
      expect(sorting()).toBe('Tên A đến Z');
      const second = askedList();
      expect(queryOf(second)).toEqual({ q: '', sort: 'name', page: '2' });
      await reply(second, [PENCIL]);

      await back();
      expect(queryOf(askedList())).toEqual({ q: '', sort: 'name', page: '1' });
    });
  });

  describe.skipIf(stagesDone < 2)('Chặng 2: đang tải, trang rỗng', () => {
    it('hiện tên, giá của từng sản phẩm và Trang 2/5', async () => {
      await open('?page=2');
      await reply(askedList(), [CUP, UMBRELLA], 40);
      expect(names()).toEqual(['Cốc sứ', 'Dù gấp']);
      const digits = rows().map((row) => row.replace(/\D/g, ''));
      expect(digits[0]).toContain('33000');
      expect(digits[1]).toContain('44000');
      expect(page.content).toContain('Trang 2/5');
    });

    it('khoá nút chuyển trang ở trang đầu và trang cuối', async () => {
      await open('');
      await reply(askedList(), [RAINCOAT], 17);
      expect(page.content).toContain('Trang 1/3');
      expect(page.button('Trang trước').disabled).toBe(true);
      expect(page.button('Trang sau').disabled).toBe(false);

      await follow(`${LIST}?page=3`);
      await reply(askedList(), [PENCIL], 17);
      expect(page.button('Trang trước').disabled).toBe(false);
      expect(page.button('Trang sau').disabled).toBe(true);
    });

    it('lần tải đầu tiên hiện dòng đang tải, chưa nói là không có gì', async () => {
      await open('');
      expect(page.content).toContain('Đang tải...');
      expect(page.content).not.toContain('Không có sản phẩm nào.');
      await reply(askedList(), [RAINCOAT]);
      expect(page.content).not.toContain('Đang tải...');
    });

    it('chờ trang mới thì giữ các dòng cũ và đánh dấu bảng đang bận', async () => {
      await open('');
      await reply(askedList(), [RAINCOAT, PENCIL]);
      expect(busy()).toBe(false);

      await click('Trang sau');
      expect(names()).toEqual(['Áo mưa', 'Bút chì']);
      expect(busy()).toBe(true);
      await reply(askedList(), [CUP]);
      expect(names()).toEqual(['Cốc sứ']);
      expect(busy()).toBe(false);

      await sortBy('Giá cao đến thấp');
      expect(names()).toEqual(['Cốc sứ']);
      expect(busy()).toBe(true);
      await reply(askedList(), [RULER]);
      expect(names()).toEqual(['Ê ke']);
    });

    it('không có kết quả thì nói rõ', async () => {
      await open('');
      await reply(askedList(), [RAINCOAT]);
      await follow(`${LIST}?q=zzz`);
      await reply(askedList(), [], 0);
      expect(page.content).toContain('Không có sản phẩm nào.');
      expect(rows()).toEqual([]);
      expect(page.content).not.toContain('Về trang 1');

      await follow(`${LIST}?q=zzz&page=3`);
      await reply(askedList(), [], 0);
      await click('Về trang 1');
      expect(address()).toEqual({ q: 'zzz' });
    });

    it('số trang vượt quá trang cuối thì có nút về trang 1', async () => {
      await open('?q=bút&sort=price&page=9');
      await reply(askedList(), [], 40);
      expect(page.content).toContain('Không có sản phẩm nào.');
      await click('Về trang 1');
      expect(address()).toEqual({ q: 'bút', sort: 'price' });
      expect(queryOf(askedList())).toEqual({
        q: 'bút',
        sort: 'price',
        page: '1',
      });
    });
  });

  describe.skipIf(stagesDone < 3)('Chặng 3: tìm kiếm khi đang gõ', () => {
    it('chữ hiện ngay, URL đổi sau khi ngừng gõ 300 ms và về trang 1', async () => {
      await open('?sort=price&page=3');
      await reply(askedList(), [RAINCOAT]);
      type('b');
      await wait(200);
      type('bút');
      expect(searchBox().value).toBe('bút');
      await wait(299);
      expect(address()).toEqual({ sort: 'price', page: '3' });

      await wait(50);
      await settle();
      expect(address()).toEqual({ q: 'bút', sort: 'price' });
      const found = askedList();
      expect(queryOf(found)).toEqual({ q: 'bút', sort: 'price', page: '1' });
      await reply(found, [PENCIL], 1);
      expect(names()).toEqual(['Bút chì']);
      expect(searchBox().value).toBe('bút');
    });

    it('xoá hết chữ thì URL không còn q', async () => {
      await open('?q=bút&sort=price');
      await reply(askedList(), [PENCIL], 1);
      await search('');
      expect(address()).toEqual({ sort: 'price' });
      expect(queryOf(askedList())).toEqual({ q: '', sort: 'price', page: '1' });
    });

    it('không gõ gì thì URL giữ nguyên', async () => {
      await open('?q=bút&page=3');
      await reply(askedList(), [PENCIL]);
      await wait(1000);
      await settle();
      expect(address()).toEqual({ q: 'bút', page: '3' });

      await follow(`${LIST}?q=dù&page=2`);
      await reply(askedList(), [UMBRELLA]);
      await wait(1000);
      await settle();
      expect(address()).toEqual({ q: 'dù', page: '2' });
    });

    it('gõ rồi xoá về chữ đang có trên URL thì URL giữ nguyên', async () => {
      await open('?q=bút&page=3');
      await reply(askedList(), [PENCIL]);
      type('bút c');
      await wait(100);
      type('bút');
      await wait(1000);
      await settle();
      expect(address()).toEqual({ q: 'bút', page: '3' });
    });

    it('mỗi lần tìm thay mục lịch sử hiện tại, không thêm mục mới', async () => {
      await open('?sort=price');
      await reply(askedList(), [RAINCOAT]);
      await click('Trang sau');
      await reply(askedList(), [PENCIL]);
      for (const text of ['b', 'bú', 'bút']) {
        await search(text);
        await reply(askedList(), [PENCIL], 1);
      }
      expect(address()).toEqual({ q: 'bút', sort: 'price' });

      await back();
      expect(address()).toEqual({ sort: 'price' });
      expect(searchBox().value).toBe('');
    });

    it('kết quả cũ về muộn không đè lên kết quả mới', async () => {
      await open('');
      await reply(askedList(), [RAINCOAT]);
      await search('b');
      const older = askedList();
      await search('bút');
      await reply(askedList(), [PENCIL], 1);
      if (!older.cancelled) await reply(older, [CUP, UMBRELLA], 2);
      expect(names()).toEqual(['Bút chì']);
    });

    it('URL đổi từ bên ngoài thì ô tìm đổi theo', async () => {
      await open('?q=cốc');
      await reply(askedList(), [CUP], 1);
      expect(searchBox().value).toBe('cốc');
      await search('bút');
      await reply(askedList(), [PENCIL], 1);

      await follow(`${LIST}?q=dù`);
      await reply(askedList(), [UMBRELLA], 1);
      expect(searchBox().value).toBe('dù');

      await back();
      expect(address()).toEqual({ q: 'bút' });
      expect(searchBox().value).toBe('bút');
    });

    it('bấm Back khi chưa hết 300 ms thì bỏ chữ đang chờ', async () => {
      await open('');
      await reply(askedList(), [RAINCOAT]);
      await follow(`${LIST}?q=dù`);
      await reply(askedList(), [UMBRELLA], 1);
      type('dù gấp');
      await wait(100);
      await back();
      expect(searchBox().value).toBe('');
      await wait(1000);
      await settle();
      expect(address()).toEqual({});
      expect(searchBox().value).toBe('');
    });

    it('URL đuổi kịp sau không xoá chữ vừa gõ thêm', async () => {
      await open('');
      await reply(askedList(), [RAINCOAT]);
      type('bú');
      // Không await: Router mới bắt đầu đổi URL thì người dùng đã gõ tiếp.
      vi.advanceTimersByTime(300);
      type('bút');
      await settle();
      expect(searchBox().value).toBe('bút');

      await wait(300);
      await settle();
      expect(searchBox().value).toBe('bút');
      expect(address()).toEqual({ q: 'bút' });
    });

    it('sang trang khác khi chưa hết 300 ms thì không bị kéo về', async () => {
      await open('');
      await reply(askedList(), [RAINCOAT]);
      type('bút');
      await wait(100);
      await follow(OTHER);
      await wait(1000);
      await settle();
      expect(path()).toBe(OTHER);
    });
  });

  describe.skipIf(stagesDone < 4)('Chặng 4: khi server lỗi', () => {
    it('hiện thông báo, Thử lại gửi đúng request vừa lỗi', async () => {
      await open('?q=bút&page=2');
      await refuse(askedList());
      expect(alerts()).not.toBe('');

      await click('Thử lại');
      const again = askedList();
      expect(queryOf(again)).toEqual({ q: 'bút', sort: 'name', page: '2' });
      await refuse(again);
      expect(alerts()).not.toBe('');

      await click('Thử lại');
      await reply(askedList(), [PENCIL]);
      expect(names()).toEqual(['Bút chì']);
      expect(alerts()).toBe('');
      expect(page.content).not.toContain('Thử lại');
    });

    it('chuyển trang khi đang lỗi thì tải trang mới', async () => {
      await open('');
      await reply(askedList(), [RAINCOAT]);
      await click('Trang sau');
      await refuse(askedList());
      expect(alerts()).not.toBe('');

      await click('Trang sau');
      const third = askedList();
      expect(queryOf(third)).toEqual({ q: '', sort: 'name', page: '3' });
      await refuse(third);

      await click('Trang trước');
      const second = askedList();
      expect(queryOf(second)).toEqual({ q: '', sort: 'name', page: '2' });
      await reply(second, [CUP]);
      expect(names()).toEqual(['Cốc sứ']);
      expect(alerts()).toBe('');
    });

    it('lần tải đầu tiên lỗi thì Trang sau vẫn mở', async () => {
      await open('');
      await refuse(askedList());
      await click('Trang sau');
      expect(queryOf(askedList())).toEqual({ q: '', sort: 'name', page: '2' });
    });

    it('sắp xếp hoặc tìm khi đang lỗi thì tải lại', async () => {
      await open('');
      await refuse(askedList());
      await sortBy('Giá thấp đến cao');
      const sorted = askedList();
      expect(queryOf(sorted)).toEqual({ q: '', sort: 'price', page: '1' });
      await refuse(sorted);

      await search('bút');
      const found = askedList();
      expect(queryOf(found)).toEqual({ q: 'bút', sort: 'price', page: '1' });
      await reply(found, [PENCIL], 1);
      expect(names()).toEqual(['Bút chì']);
      expect(alerts()).toBe('');
    });
  });

  describe.skipIf(stagesDone < 5)('Chặng 5: yêu thích', () => {
    const star = (name: string) => page.button(`Yêu thích ${name}`);
    const isOn = (name: string) => star(name).ariaPressed;
    const askedSave = ({ id }: Product) =>
      asked('PATCH', `/api/products/${id}`);

    async function accept(
      request: TestRequest,
      saved: Product,
      favorite: boolean,
    ): Promise<void> {
      request.flush({ ...saved, favorite });
      await settle();
    }

    beforeEach(async () => {
      await open('');
      await reply(askedList(), [RAINCOAT, PENCIL, CUP]);
    });

    it('nút đổi ngay, gửi PATCH, lưu xong vẫn giữ', async () => {
      expect(isOn('Bút chì')).toBe('false');
      expect(isOn('Cốc sứ')).toBe('true');

      await click('Yêu thích Bút chì');
      expect(isOn('Bút chì')).toBe('true');
      const on = askedSave(PENCIL);
      expect(on.request.body).toEqual({ favorite: true });
      await accept(on, PENCIL, true);
      expect(isOn('Bút chì')).toBe('true');

      await click('Yêu thích Cốc sứ');
      expect(isOn('Cốc sứ')).toBe('false');
      const off = askedSave(CUP);
      expect(off.request.body).toEqual({ favorite: false });
      await accept(off, CUP, false);
      expect(isOn('Cốc sứ')).toBe('false');
      expect(isOn('Bút chì')).toBe('true');
    });

    it('server từ chối thì nút trở về và có thông báo tên sản phẩm', async () => {
      await click('Yêu thích Bút chì');
      await refuse(askedSave(PENCIL));
      expect(isOn('Bút chì')).toBe('false');
      expect(alerts()).toContain('Chưa lưu được');
      expect(alerts()).toContain('Bút chì');
      expect(alerts()).not.toContain('Áo mưa');
    });

    it('thông báo có đủ tên, lưu lại được thì bỏ tên đó', async () => {
      for (const item of [PENCIL, RAINCOAT]) {
        await click(`Yêu thích ${item.name}`);
        await refuse(askedSave(item));
      }
      expect(alerts()).toContain('Bút chì');
      expect(alerts()).toContain('Áo mưa');

      await click('Yêu thích Bút chì');
      await accept(askedSave(PENCIL), PENCIL, true);
      expect(alerts()).not.toContain('Bút chì');
      expect(alerts()).toContain('Áo mưa');
    });

    it('từ chối lần bấm thứ hai thì về giá trị đã lưu trước đó', async () => {
      await click('Yêu thích Bút chì');
      await accept(askedSave(PENCIL), PENCIL, true);
      await click('Yêu thích Bút chì');
      expect(isOn('Bút chì')).toBe('false');
      await refuse(askedSave(PENCIL));
      expect(isOn('Bút chì')).toBe('true');
    });

    it('bấm lại khi đang lưu thì không gửi gì, sản phẩm khác vẫn bấm được', async () => {
      await click('Yêu thích Bút chì');
      await click('Yêu thích Bút chì');
      expect(isOn('Bút chì')).toBe('true');
      const save = askedSave(PENCIL);

      await click('Yêu thích Áo mưa');
      expect(isOn('Áo mưa')).toBe('true');
      await accept(askedSave(RAINCOAT), RAINCOAT, true);
      await accept(save, PENCIL, true);

      await click('Yêu thích Bút chì');
      expect(askedSave(PENCIL).request.body).toEqual({ favorite: false });
    });

    it('danh sách về sau nhưng cũ hơn lần lưu không làm nút đổi ngược', async () => {
      await click('Yêu thích Bút chì');
      const save = askedSave(PENCIL);
      await click('Trang sau');
      await reply(askedList(), [UMBRELLA]);
      await click('Trang trước');
      const stale = askedList();
      await accept(save, PENCIL, true);
      // Lưu xong thì huỷ request cũ và tải lại cũng là một cách đúng.
      if (stale.cancelled) {
        const saved = { ...PENCIL, favorite: true };
        await reply(askedList(), [RAINCOAT, saved, CUP]);
      } else {
        await reply(stale, [RAINCOAT, PENCIL, CUP]);
      }
      expect(isOn('Bút chì')).toBe('true');
    });

    it('sang trang khác khi đang lưu thì vẫn lưu tiếp và vẫn báo lỗi', async () => {
      await click('Yêu thích Bút chì');
      const save = askedSave(PENCIL);
      await click('Trang sau');
      await reply(askedList(), [UMBRELLA]);
      expect(save.cancelled).toBe(false);
      await refuse(save);
      expect(alerts()).toContain('Chưa lưu được');
      expect(alerts()).toContain('Bút chì');
    });
  });
}

describe('Bản mẫu', () => check(solution, 5));
describe('Bài làm của bạn', () => check(myWork, myWork.STAGES_DONE));
