import {
  HttpBackend,
  HttpClient,
  HttpErrorResponse,
  HttpEvent,
  HttpEventType,
  HttpRequest,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {
  HttpTestingController,
  TestRequest,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { Component, Injectable, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Page, must } from '../../testing/page';
import { FileDrag, chooseFiles, makeFile } from './fake-browser';
import { UploadServer, fakeUploadServer } from './fake-server';
import * as myWork from './my-work';
import * as solution from './solution';
import {
  CONFIRM,
  FileUploadWork,
  MAX_SIZE,
  REASONS,
  UPLOAD_URL,
} from './types';

const MB = 1024 * 1024;
const png = (name: string, size = MB) => makeFile(name, size, 'image/png');
const pdf = (name: string, size = MB) =>
  makeFile(name, size, 'application/pdf');

const a = png('a.png');
const b = pdf('b.pdf');
const c = png('c.png');
const d = pdf('d.pdf');

/** Thay server giả: giao request cho HttpTestingController, để test tự trả lời. */
@Injectable()
class TestServer extends UploadServer {
  private readonly backend = inject(HttpBackend);
  /** Số request đã tới server này. */
  received = 0;

  override receive(request: HttpRequest<unknown>) {
    this.received++;
    return this.backend.handle(request);
  }
}

@Component({ selector: 'app-other-page', template: 'Trang khác' })
class OtherPage {}

/** Địa chỉ của lab và của một trang khác trong app. */
const pages = (work: FileUploadWork) =>
  provideRouter([
    { path: 'lab', loadChildren: () => work.routes },
    { path: 'other', component: OtherPage },
  ]);

/** Phím Tab có dừng ở phần tử này không. */
function isReachable(element: HTMLElement): boolean {
  if (element.tabIndex < 0) return false;
  if (getComputedStyle(element).visibility !== 'visible') return false;
  for (let part: Element | null = element; part; part = part.parentElement)
    if (getComputedStyle(part).display === 'none') return false;
  return true;
}

function check(work: FileUploadWork, stagesDone: number): void {
  const confirm = vi.fn<(message: string) => boolean>();
  let page: Page;
  /** Mọi request đã gửi, kể cả đã xong. */
  let requests: TestRequest[];
  let createdUrls: string[];
  let revokedUrls: string[];

  beforeEach(async () => {
    requests = [];
    createdUrls = [];
    revokedUrls = [];
    vi.spyOn(URL, 'createObjectURL').mockImplementation(() => {
      const url = `blob:test/${createdUrls.length + 1}`;
      createdUrls.push(url);
      return url;
    });
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation((url) => {
      revokedUrls.push(url);
    });

    TestBed.configureTestingModule({
      providers: [
        provideHttpClientTesting(),
        { provide: UploadServer, useClass: TestServer },
        { provide: CONFIRM, useValue: confirm.mockReset() },
        pages(work),
      ],
    });
    const harness = await RouterTestingHarness.create('/lab');
    page = new Page(harness.fixture);
  });

  afterEach(() => vi.restoreAllMocks());

  // Người dùng

  const settle = () => page.fixture.whenStable();
  const zone = () =>
    must(
      page.root.querySelector('[data-testid="drop-zone"]'),
      'data-testid="drop-zone"',
    );

  async function choose(...files: File[]): Promise<void> {
    chooseFiles(page.field('Chọn file'), files);
    await settle();
  }

  async function drop(...files: File[]): Promise<void> {
    const drag = new FileDrag(files);
    drag.moveTo(zone());
    expect(drag.drop(), 'trình duyệt rời trang để mở file').toBe(false);
    await settle();
  }

  async function upload(...files: File[]): Promise<void> {
    await choose(...files);
    await page.click('Tải lên');
  }

  const press = (label: string, file: File) =>
    page.click(`${label} ${file.name}`);

  // Những gì thấy trên trang

  const rows = () => [
    ...page.root.querySelectorAll<HTMLElement>('[data-testid="file"]'),
  ];
  const row = (file: File) =>
    new Page(
      page.fixture,
      must(
        rows().find((item) => item.textContent?.includes(file.name)),
        `${file.name} trong danh sách`,
      ),
    );
  const status = (file: File) => row(file).text('status');
  const preview = (file: File) =>
    row(file).root.querySelector('img[data-testid="preview"]');

  function expectList(...files: File[]): void {
    files.forEach(row);
    expect(rows().length, 'số file trong danh sách').toBe(files.length);
  }

  const refused = () =>
    [...page.root.querySelectorAll('[role="alert"]')]
      .map((item) => item.textContent)
      .join(' ')
      .replace(/\s+/g, ' ');

  /** Thanh tiến độ đang ở đâu, từ 0 tới 1. */
  function bar(label: string): number {
    const bars = [...page.root.querySelectorAll('progress')];
    const found = bars.find(
      (item) => item.getAttribute('aria-label') === label,
    );
    return must(found, `<progress> có aria-label="${label}"`).position;
  }
  const progress = (file: File) => bar(`Tiến độ ${file.name}`);

  // Server

  const nameIn = ({ request }: TestRequest): string => {
    const body: unknown = request.body;
    const file = body instanceof FormData ? body.get('file') : null;
    if (file instanceof File) return file.name;
    throw new Error('Body phải là FormData có file ở field "file"');
  };

  /** Các request chưa xong và chưa bị huỷ. */
  function open(): TestRequest[] {
    const http = TestBed.inject(HttpTestingController);
    requests.push(...http.match(UPLOAD_URL));
    return requests.filter((request) => !request.cancelled);
  }

  const receiving = () => open().map(nameIn).sort();
  const requestOf = (file: File) =>
    must(
      open().find((request) => nameIn(request) === file.name),
      `request đang gửi ${file.name}`,
    );

  /** Server nhận được một phần của file, từ 0 tới 1. */
  async function receive(file: File, part: number): Promise<void> {
    const request = requestOf(file);
    // `FormData` thêm vài dòng quanh file.
    const total = file.size + 200;
    const loaded = Math.round(total * part);
    // Giống HttpClient thật: không xin thì không báo.
    if (request.request.reportProgress)
      request.event({ type: HttpEventType.UploadProgress, loaded, total });
    await settle();
  }

  async function finish(file: File): Promise<void> {
    await receive(file, 1);
    requestOf(file).flush({ id: file.name });
    await settle();
  }

  async function refuse(file: File): Promise<void> {
    const statusText = 'Service Unavailable';
    requestOf(file).flush(null, { status: 503, statusText });
    await settle();
  }

  describe.skipIf(stagesDone < 1)('Chặng 1: chọn file', () => {
    it('ô chọn file nhận nhiều file, và phím Tab tới được', async () => {
      const field = page.field('Chọn file');
      expect(isReachable(field), 'phím Tab tới được ô chọn file').toBe(true);
      await choose(a, b);
      expectList(a, b);
    });

    it('thả file vào vùng thả thì file vào danh sách', async () => {
      await choose(a);
      await drop(b, c);
      expectList(a, b, c);
    });

    it('vùng thả có chữ "Thả ra để thêm" suốt lúc file ở trên nó', async () => {
      const isOver = () => zone().textContent?.includes('Thả ra để thêm');
      expect(isOver()).toBe(false);

      const drag = new FileDrag([a]);
      drag.moveTo(zone());
      drag.hold();
      await settle();
      expect(isOver()).toBe(true);

      for (const part of [...zone().querySelectorAll('*'), zone()]) {
        drag.moveTo(part);
        await settle();
        const where = `khi con trỏ sang <${part.localName}>`;
        expect(isOver(), where).toBe(true);
      }

      drag.moveTo(document.body);
      await settle();
      expect(isOver(), 'sau khi ra khỏi vùng').toBe(false);

      drag.moveTo(zone());
      drag.hold();
      await settle();
      drag.drop();
      await settle();
      expect(isOver(), 'sau khi thả').toBe(false);
    });

    it.each([
      [200 * 1024, '200 KB'],
      [1.5 * MB, '1,5 MB'],
      [2 * MB, '2 MB'],
    ])('file %i byte thì ghi %s', async (size, text) => {
      const file = png('a.png', size);
      await choose(file);
      expect(row(file).content).toContain(text);
    });

    it.each([
      ['chọn', choose],
      ['thả', drop],
    ])(
      '%s file không hợp lệ thì báo lý do, file hợp lệ vẫn được thêm',
      async (_, add) => {
        const full = pdf('vua-du.pdf', MAX_SIZE);
        await choose(a);
        await add(
          makeFile('phim.mp4', MB, 'video/mp4'),
          b,
          pdf('qua-nang.pdf', MAX_SIZE + 1),
          png('a.png'),
          full,
        );
        expectList(a, b, full);
        expect(refused()).toContain(`phim.mp4: ${REASONS.type}`);
        expect(refused()).toContain(`qua-nang.pdf: ${REASONS.size}`);
        expect(refused()).toContain(`a.png: ${REASONS.duplicate}`);
      },
    );

    it('lần thêm sau thì thông báo của lần trước mất đi', async () => {
      await choose(makeFile('phim.mp4', MB, 'video/mp4'));
      expect(refused()).toContain('phim.mp4');
      await choose(a);
      expect(refused()).not.toContain('phim.mp4');
    });

    it('chỉ trùng tên thì vẫn thêm được', async () => {
      await choose(a);
      await choose(png(a.name, a.size + 1));
      await choose(makeFile(a.name, a.size, a.type, a.lastModified + 1));
      expect(rows().length).toBe(3);
    });

    it('xoá một file, rồi chọn lại đúng file đó', async () => {
      await choose(a, b);
      await press('Xoá', a);
      expectList(b);

      await choose(c);
      await press('Xoá', c);
      await choose(png(c.name));
      expectList(b, c);
    });

    it('thả file ra ngoài vùng thả thì trang vẫn ở yên', async () => {
      const drag = new FileDrag([a]);
      drag.moveTo(document.body);
      expect(drag.drop(), 'trình duyệt rời trang để mở file').toBe(false);
      await settle();
      expectList();
    });
  });

  describe.skipIf(stagesDone < 2)('Chặng 2: tải lên kèm tiến độ', () => {
    it('bấm Tải lên thì mỗi file là một request, chưa bấm thì chưa gửi', async () => {
      await choose(a, b);
      expect(receiving()).toEqual([]);
      expect([a, b].map(status)).toEqual(['Chưa tải', 'Chưa tải']);

      await page.click('Tải lên');
      expect(receiving()).toEqual(['a.png', 'b.pdf']);
      expect(open().map(({ request }) => request.method)).toEqual([
        'POST',
        'POST',
      ]);
      expect([a, b].map(status)).toEqual(['Đang tải', 'Đang tải']);
      const { received } = TestBed.inject(UploadServer) as TestServer;
      expect(received, 'số request tới server giả, xem mục Quy ước').toBe(2);
    });

    it('thanh tiến độ theo phần đã gửi, đủ 100% vẫn ghi Đang tải', async () => {
      await upload(a, b);
      expect(requestOf(a).request.reportProgress).toBe(true);
      const before = progress(b);
      await receive(a, 0.25);
      expect(progress(a)).toBeCloseTo(0.25, 2);
      await receive(a, 1);
      expect(progress(a)).toBeCloseTo(1, 2);
      expect(progress(b)).toBe(before);
      expect(status(a)).toBe('Đang tải');

      await finish(a);
      expect(status(a)).toBe('Xong');
      expect(status(b)).toBe('Đang tải');
    });

    it('server từ chối thì ghi Lỗi', async () => {
      await upload(a);
      await refuse(a);
      expect(status(a)).toBe('Lỗi');
    });

    it('mất mạng thì ghi Lỗi', async () => {
      await upload(a);
      requestOf(a).error(new ProgressEvent('error'));
      await settle();
      expect(status(a)).toBe('Lỗi');
    });

    it('bấm Tải lên lần nữa thì chỉ gửi file mới', async () => {
      await upload(a);
      await finish(a);
      await upload(b);
      expect(receiving()).toEqual(['b.pdf']);
      await upload(c);
      expect(receiving()).toEqual(['b.pdf', 'c.png']);
      expect(requests.length, 'tổng số request').toBe(3);
      expect(status(a)).toBe('Xong');
    });
  });

  describe.skipIf(stagesDone < 3)('Chặng 3: huỷ, tải lại, xoá', () => {
    /** Các nút bấm được trên dòng của file. */
    const buttons = (file: File) =>
      ['Huỷ', 'Tải lại'].filter((label) =>
        [...row(file).root.querySelectorAll('button')].some(
          (button) =>
            !button.disabled &&
            [button.textContent, button.getAttribute('aria-label')].some(
              (text) => text?.includes(label),
            ),
        ),
      );

    it('huỷ một file thì request của nó dừng, file khác vẫn tải tiếp', async () => {
      await upload(a, b);
      await receive(a, 0.5);
      const request = requestOf(a);
      await press('Huỷ', a);
      expect(request.cancelled, 'request của a.png đã dừng').toBe(true);
      expect(status(a)).toBe('Đã huỷ');
      expect(receiving()).toEqual(['b.pdf']);

      await finish(b);
      expect([a, b].map(status)).toEqual(['Đã huỷ', 'Xong']);
    });

    it.each([
      ['Lỗi', () => refuse(a)],
      ['Đã huỷ', () => press('Huỷ', a)],
    ])('file %s thì tải lại được từ đầu', async (label, stop) => {
      await upload(a);
      await receive(a, 0.5);
      await stop();
      expect(status(a)).toBe(label);

      await press('Tải lại', a);
      expect(receiving()).toEqual(['a.png']);
      expect(requests.length, 'tổng số request').toBe(2);
      expect(status(a)).toBe('Đang tải');
      expect(progress(a)).toBe(0);
      await finish(a);
      expect(status(a)).toBe('Xong');
    });

    it('nút Huỷ và Tải lại chỉ có khi dùng được', async () => {
      await choose(a);
      expect(buttons(a), 'Chưa tải').toEqual([]);
      await page.click('Tải lên');
      expect(buttons(a), 'Đang tải').toEqual(['Huỷ']);
      await refuse(a);
      expect(buttons(a), 'Lỗi').toEqual(['Tải lại']);
      await press('Tải lại', a);
      await press('Huỷ', a);
      expect(buttons(a), 'Đã huỷ').toEqual(['Tải lại']);
      await press('Tải lại', a);
      await finish(a);
      expect(buttons(a), 'Xong').toEqual([]);
    });

    it('một file lỗi thì các file khác vẫn tải xong', async () => {
      await upload(a, b);
      await refuse(a);
      expect(receiving()).toEqual(['b.pdf']);
      await upload(c);
      await finish(b);
      await finish(c);
      expect([a, b, c].map(status)).toEqual(['Lỗi', 'Xong', 'Xong']);
    });

    it('xoá file đang tải thì request của nó dừng', async () => {
      await upload(a, b);
      const request = requestOf(a);
      await press('Xoá', a);
      expect(request.cancelled, 'request của a.png đã dừng').toBe(true);
      expect(receiving()).toEqual(['b.pdf']);
      expectList(b);
    });
  });

  describe.skipIf(stagesDone < 4)('Chặng 4: hàng đợi', () => {
    it('gửi 2 file đầu tiên, các file sau ghi Đang chờ', async () => {
      await upload(a, b, c, d);
      expect(receiving()).toEqual(['a.png', 'b.pdf']);
      expect([a, b, c, d].map(status)).toEqual([
        'Đang tải',
        'Đang tải',
        'Đang chờ',
        'Đang chờ',
      ]);
    });

    it.each([
      ['xong', () => finish(a)],
      ['lỗi', () => refuse(a)],
      ['bị huỷ', () => press('Huỷ', a)],
      ['bị xoá', () => press('Xoá', a)],
    ])('một file %s thì file chờ lâu nhất tự bắt đầu', async (_, stop) => {
      await upload(a, b, c, d);
      await stop();
      expect(receiving()).toEqual(['b.pdf', 'c.png']);
      expect([c, d].map(status)).toEqual(['Đang tải', 'Đang chờ']);
    });

    it('file thêm sau và file tải lại thì xếp vào cuối hàng', async () => {
      await upload(a, b, c);
      await refuse(a);
      await upload(d);
      await press('Tải lại', a);
      expect(receiving()).toEqual(['b.pdf', 'c.png']);
      expect([d, a].map(status)).toEqual(['Đang chờ', 'Đang chờ']);
      await finish(b);
      expect(receiving()).toEqual(['c.png', 'd.pdf']);
      await finish(c);
      expect(receiving()).toEqual(['a.png', 'd.pdf']);
    });

    it('file bị huỷ hoặc bị xoá trong lúc chờ thì không được gửi', async () => {
      await upload(a, b, c, d);
      await press('Huỷ', c);
      await press('Xoá', d);
      expect(status(c)).toBe('Đã huỷ');
      await finish(a);
      await finish(b);
      expect(receiving()).toEqual([]);
      expect(requests.length, 'tổng số request').toBe(2);
    });

    it('huỷ lúc đang chờ rồi tải lại thì xuống cuối hàng, chỉ gửi một lần', async () => {
      await upload(a, b, c, d);
      await press('Huỷ', c);
      await press('Tải lại', c);
      expect(status(c)).toBe('Đang chờ');
      await finish(a);
      expect(receiving()).toEqual(['b.pdf', 'd.pdf']);
      await finish(b);
      expect(receiving()).toEqual(['c.png', 'd.pdf']);
      await finish(c);
      await finish(d);
      expect(receiving()).toEqual([]);
      expect(requests.length, 'tổng số request').toBe(4);
    });

    it.each([
      ['lỗi', refuse],
      ['đã huỷ', (file: File) => press('Huỷ', file)],
    ])('tổng tiến độ tính theo byte, file %s tính là 0', async (_, stop) => {
      const big = pdf('4-mb.pdf', 4 * MB);
      await upload(big, a);
      await receive(big, 0.5);
      await finish(a);
      expect(bar('Tổng tiến độ')).toBeCloseTo(3 / 5, 2);
      await choose(b);
      expect(bar('Tổng tiến độ')).toBeCloseTo(3 / 6, 2);
      await stop(big);
      expect(bar('Tổng tiến độ')).toBeCloseTo(1 / 6, 2);
    });
  });

  describe.skipIf(stagesDone < 5)('Chặng 5: ảnh nhỏ và rời trang', () => {
    const url = () => TestBed.inject(Router).url;
    async function leave(): Promise<void> {
      await TestBed.inject(Router).navigateByUrl('/other');
      await settle();
    }
    /** Đóng tab. Trả về `true` nếu trình duyệt sẽ hỏi trước. */
    const closeTab = () =>
      !window.dispatchEvent(new Event('beforeunload', { cancelable: true }));

    it('file ảnh có ảnh nhỏ, file PDF thì không', async () => {
      await choose(a, b);
      expect(createdUrls).toContain(preview(a)?.getAttribute('src'));
      expect(preview(b)).toBeNull();
    });

    it('mỗi ảnh chỉ tạo URL một lần, dù tiến độ đổi nhiều lần', async () => {
      await upload(a);
      await receive(a, 0.25);
      await receive(a, 0.5);
      await finish(a);
      expect(createdUrls.length).toBe(1);
      expect(revokedUrls, 'ảnh vẫn đang hiện').toEqual([]);
    });

    it('xoá file thì thu hồi URL của nó, rời trang thì thu hồi hết', async () => {
      await choose(a, c);
      const shown = preview(c)?.getAttribute('src');
      await press('Xoá', a);
      expect(revokedUrls.length).toBeGreaterThan(0);
      expect(revokedUrls).not.toContain(shown);
      await leave();
      expect(new Set(revokedUrls)).toEqual(new Set(createdUrls));
    });

    it('đang tải mà rời trang thì hỏi, trả lời không thì ở lại và tải tiếp', async () => {
      confirm.mockReturnValue(false);
      await upload(a);
      await leave();
      expect(confirm).toHaveBeenCalledOnce();
      expect(url()).toBe('/lab');
      await finish(a);
      expect(status(a)).toBe('Xong');
    });

    it('đồng ý rời trang thì mọi request dừng, file đang chờ không được gửi', async () => {
      confirm.mockReturnValue(true);
      await upload(a, b, c);
      await leave();
      expect(url()).toBe('/other');
      expect(receiving()).toEqual([]);
      expect(requests.length, 'tổng số request').toBe(2);
      expect(closeTab(), 'hỏi khi đóng tab ở trang khác').toBe(false);
    });

    it('không có file nào đang tải thì rời trang không bị hỏi', async () => {
      await upload(a);
      await finish(a);
      await choose(b);
      await leave();
      expect(confirm).not.toHaveBeenCalled();
      expect(url()).toBe('/other');
    });

    it('đóng tab thì trình duyệt chỉ hỏi khi đang có file tải', async () => {
      await choose(a);
      expect(closeTab(), 'Chưa tải').toBe(false);
      await page.click('Tải lên');
      expect(closeTab(), 'Đang tải').toBe(true);
      await finish(a);
      expect(closeTab(), 'Xong').toBe(false);
    });
  });
}

describe('Bản mẫu', () => check(solution, 5));
describe('Bài làm của bạn', () => check(myWork, myWork.STAGES_DONE));

describe('Server giả', () => {
  let server: UploadServer;

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([fakeUploadServer])),
        provideHttpClientTesting(),
        pages(solution),
        { provide: CONFIRM, useValue: () => true },
      ],
    });
    server = TestBed.inject(UploadServer);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  /** Gửi một file và ghi lại mọi thứ server trả về. */
  function send(file: File, field = 'file') {
    const body = new FormData();
    body.append(field, file);
    const events: HttpEvent<unknown>[] = [];
    const errors: HttpErrorResponse[] = [];
    const subscription = TestBed.inject(HttpClient)
      .post(UPLOAD_URL, body, { reportProgress: true, observe: 'events' })
      .subscribe({
        next: (event) => events.push(event),
        error: (error) => errors.push(error),
      });
    const isDone = () =>
      events.some(({ type }) => type === HttpEventType.Response);
    return { events, errors, isDone, cancel: () => subscription.unsubscribe() };
  }

  it('báo tiến độ tăng dần tới đủ rồi mới trả lời, file nặng thì lâu hơn', () => {
    const small = send(png('nho.png', 100 * 1024));
    const big = send(pdf('lon.pdf', 5 * MB));
    vi.advanceTimersByTime(3000);
    expect([small.isDone(), big.isDone()]).toEqual([true, false]);
    vi.advanceTimersByTime(7000);
    expect(big.isDone()).toBe(true);

    const loaded = big.events.flatMap((event) =>
      event.type === HttpEventType.UploadProgress ? [event.loaded] : [],
    );
    expect(loaded.length).toBeGreaterThan(10);
    expect(loaded).toEqual([...loaded].sort((x, y) => x - y));
    expect(loaded.at(-1)).toBeGreaterThan(5 * MB);
    expect(big.events.at(-1)).toMatchObject({ body: { id: 'file-2' } });
  });

  it('request bị huỷ thì server biết ngay và ngừng nhận', () => {
    const first = send(a);
    const second = send(b);
    vi.advanceTimersByTime(500);
    expect(server.receiving()).toBe(2);
    first.cancel();
    expect(server.receiving()).toBe(1);
    second.cancel();
    expect(server.receiving()).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('bật từ chối thì file gửi sau bị lỗi, file đang nhận dở vẫn xong', () => {
    const before = send(a);
    vi.advanceTimersByTime(500);
    server.refusing.set(true);
    const after = send(b);
    vi.advanceTimersByTime(5000);
    expect(before.isDone()).toBe(true);
    expect(after.errors.map(({ status }) => status)).toEqual([503]);
    expect(server.receiving()).toBe(0);
  });

  it('không có file ở field "file" thì trả lỗi 400', () => {
    const { errors } = send(a, 'files');
    vi.advanceTimersByTime(5000);
    expect(errors.map(({ status }) => status)).toEqual([400]);
  });

  it('request khác được cho đi tiếp', () => {
    TestBed.inject(HttpClient).get('/api/orders').subscribe();
    TestBed.inject(HttpTestingController).expectOne('/api/orders');
  });

  it('bản mẫu gửi tới server này: nhận 2 file một lúc, rời trang thì còn 0', async () => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test');
    vi.spyOn(URL, 'revokeObjectURL').mockReturnValue();
    const harness = await RouterTestingHarness.create('/lab');
    const page = new Page(harness.fixture);
    chooseFiles(page.field('Chọn file'), [a, b, c]);
    await vi.advanceTimersByTimeAsync(100);
    page.button('Tải lên').click();
    await vi.advanceTimersByTimeAsync(500);
    expect(page.text('receiving')).toBe('2');
    await TestBed.inject(Router).navigateByUrl('/other');
    expect(server.receiving()).toBe(0);
  });
});
