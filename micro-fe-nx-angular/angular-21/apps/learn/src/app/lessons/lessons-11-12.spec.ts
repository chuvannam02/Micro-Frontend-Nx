import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Page, must, open } from '../testing/page';
import { ResourceLesson } from './08-resource';
import { InjectLesson } from './11-inject';
import { RequestLog, Session, demoInterceptors } from './12-interceptors';

const HTTP_PROVIDERS = [
  provideHttpClient(withInterceptors(demoInterceptors)),
  provideHttpClientTesting(),
];

/** Mở bài 12 với cách gắn route và interceptor giống trong app. */
async function openLesson12(path = '') {
  TestBed.configureTestingModule({
    providers: [
      ...HTTP_PROVIDERS,
      provideRouter([
        {
          path: 'guard-interceptor',
          loadComponent: () =>
            import('./12-guard-interceptor').then(
              (m) => m.GuardInterceptorLesson,
            ),
          loadChildren: () =>
            import('./12-guard-interceptor').then((m) => m.routes),
        },
      ]),
    ],
  });
  const harness = await RouterTestingHarness.create(
    `/guard-interceptor${path}`,
  );
  const page = new Page(harness.fixture);
  const http = TestBed.inject(HttpTestingController);
  return {
    page,
    url: () => TestBed.inject(Router).url,
    follow: async (label: string) => {
      const links = [...page.root.querySelectorAll('a')];
      must(
        links.find((link) => link.textContent?.includes(label)),
        `link "${label}"`,
      ).click();
      await page.fixture.whenStable();
    },
    /** Bấm nút gọi API, trả lời request, rồi trả về header đã gửi. */
    call: async (label: string, status: number) => {
      page.button(label).click();
      const request = http.expectOne(() => true);
      if (status === 200) request.flush([{ id: 1 }, { id: 2 }]);
      else request.flush('', { status, statusText: 'Error' });
      await page.fixture.whenStable();
      return request.request.headers;
    },
    lines: () =>
      [...page.root.querySelectorAll('[data-testid=log] li')].map((line) =>
        line.textContent?.replace(/\s+/g, ' ').trim(),
      ),
  };
}

describe('Bài học', () => {
  afterEach(() => vi.useRealTimers());

  it('11. ẩn component thì timer của injectSeconds dừng hẳn', () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(InjectLesson);
    const page = new Page(fixture);
    const wait = (ms: number) => {
      fixture.detectChanges();
      vi.advanceTimersByTime(ms);
      fixture.detectChanges();
    };
    wait(3000);
    expect(page.text('seconds')).toBe('3');
    expect(page.text('timers')).toBe('1');

    page.button('Ẩn đồng hồ').click();
    wait(100);
    expect(page.root.querySelector('app-clock')).toBeNull();
    expect(page.text('timers')).toBe('0');
    expect(vi.getTimerCount()).toBe(0);

    page.button('Hiện đồng hồ').click();
    wait(1000);
    expect(page.text('seconds')).toBe('1');
    expect(page.text('timers')).toBe('1');
  });

  it('11. providers của component thắng factory của InjectionToken', async () => {
    const page = await open(InjectLesson);
    const tables = [...page.root.querySelectorAll('app-order-table')];
    expect(tables.map((table) => table.textContent?.trim())).toEqual([
      '20 dòng mỗi trang',
      '5 dòng mỗi trang',
    ]);
    expect(page.within('app-side-panel').content).toContain('5 dòng');
  });

  it('11. inject() trong hàm click báo NG0203, service lấy sẵn thì chạy', async () => {
    const page = await open(InjectLesson);
    await page.click('Gọi inject() khi bấm');
    expect(page.text('wrong')).toContain('NG0203');
    expect(page.text('right')).toBe('');
    await page.click('Dùng service lấy sẵn');
    expect(page.text('right')).toBe('Có 1 timer đang chạy.');
  });

  it('12. guard chuyển sang login, đăng nhập xong thì tới đúng trang đã chọn', async () => {
    const { page, url, follow } = await openLesson12();
    await follow('Mở trang báo cáo');
    expect(url()).toBe(
      '/guard-interceptor/login?returnUrl=%2Fguard-interceptor%2Freports',
    );
    expect(page.root.querySelector('app-reports-page')).toBeNull();

    await page.within('app-login-page').click('Đăng nhập');
    expect(url()).toBe('/guard-interceptor/reports');
    expect(page.content).toContain('Trang báo cáo');

    await page.click('Đăng xuất');
    expect(url()).toBe('/guard-interceptor/login');
    expect(page.root.querySelector('app-reports-page')).toBeNull();
  });

  it('12. mở thẳng trang báo cáo bằng URL cũng bị guard chặn', async () => {
    const { url } = await openLesson12('/reports');
    expect(url()).toContain('/guard-interceptor/login?returnUrl=');
  });

  it('12. trang login đang mở vẫn nhận được returnUrl mới', async () => {
    const { page, url, follow } = await openLesson12('/login');
    expect(page.text('return-url')).toBe('/guard-interceptor');
    // Router giữ nguyên component login, chỉ đổi query param.
    await follow('Mở trang báo cáo');
    expect(page.text('return-url')).toBe('/guard-interceptor/reports');
    await page.within('app-login-page').click('Đăng nhập');
    expect(url()).toBe('/guard-interceptor/reports');
  });

  it('12. gắn token khi đã đăng nhập, và ghi lại mọi request', async () => {
    const { page, call, lines } = await openLesson12('/login');
    expect((await call('Gọi file có thật', 200)).has('Authorization')).toBe(
      false,
    );
    expect(page.text('result')).toBe('Nơi gọi nhận được 2 sản phẩm.');

    await page.within('app-login-page').click('Đăng nhập');
    expect((await call('Gọi file có thật', 200)).get('Authorization')).toBe(
      `Bearer ${TestBed.inject(Session).token()}`,
    );
    expect(lines()).toEqual([
      'GET api-demo/ban-phim.json: 200, không có token',
      'GET api-demo/ban-phim.json: 200, có token',
    ]);
  });

  it('12. interceptor ghi lại lỗi nhưng nơi gọi vẫn nhận được lỗi', async () => {
    const { page, call, lines } = await openLesson12();
    expect(lines()).toEqual(['Chưa có request nào.']);
    await call('Gọi file không có', 404);
    expect(lines()).toEqual([
      'GET api-demo/khong-co.json: 404, không có token',
    ]);
    expect(page.text('result')).toBe('Nơi gọi nhận được lỗi 404.');
  });

  it('12. bài 8 chạy như cũ khi có interceptor, và không tải lại khi đăng nhập', async () => {
    TestBed.configureTestingModule({ providers: HTTP_PROVIDERS });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(ResourceLesson);
    const page = new Page(fixture);
    fixture.detectChanges();
    http.expectOne('api-demo/ban-phim.json').flush([{ id: 1, name: 'Phím' }]);
    await fixture.whenStable();
    expect(must(page.root.querySelector('li')).textContent).toBe('Phím');

    TestBed.inject(Session).logIn();
    await fixture.whenStable();
    http.expectNone(() => true);

    page.button('Danh mục bị lỗi').click();
    fixture.detectChanges();
    http
      .expectOne('api-demo/khong-co.json')
      .flush('', { status: 404, statusText: 'Not Found' });
    await fixture.whenStable();
    expect(page.root.textContent).toContain('Không tải được dữ liệu.');
    expect(
      TestBed.inject(RequestLog)
        .lines()
        .map(({ status, hasToken }) => [status, hasToken]),
    ).toEqual([
      [200, false],
      [404, true],
    ]);
  });
});
