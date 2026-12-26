/**
 * Chạy thật các đoạn code trong câu hỏi của bài 11 và 12, để đáp án
 * không sai lệch khi nâng cấp Angular.
 */
import {
  HTTP_INTERCEPTORS,
  HttpClient,
  HttpHandler,
  HttpInterceptor,
  HttpInterceptorFn,
  HttpRequest,
  HttpResponse,
  provideHttpClient,
  withInterceptors,
  withInterceptorsFromDi,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import {
  Component,
  EnvironmentProviders,
  Injectable,
  InjectionToken,
  OnInit,
  Provider,
  inject,
  signal,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  CanActivateFn,
  NavigationCancel,
  Router,
  provideRouter,
} from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { injectSeconds } from '../lessons/11-inject';
import { answerOf } from '../testing/answers';

const inContext = <T>(run: () => T) => TestBed.runInInjectionContext(run);

describe('Đáp án bài 11 khớp với Angular thật', () => {
  afterEach(() => vi.useRealTimers());

  it('inject: chạy được khi đang tạo đối tượng, không chạy được ở ngOnInit', () => {
    @Injectable({ providedIn: 'root' })
    class Api {}
    const TOKEN = new InjectionToken('TOKEN', { factory: () => inject(Api) });
    @Injectable({ providedIn: 'root' })
    class InConstructor {
      readonly api: Api;
      constructor() {
        this.api = inject(Api);
      }
    }
    @Component({ template: '' })
    class InField {
      readonly found = [inject(Api), inject(TOKEN), inject(InConstructor).api];
    }
    const { found } = TestBed.createComponent(InField).componentInstance;
    expect(new Set(found).size).toBe(1);

    @Component({ template: '' })
    class InOnInit implements OnInit {
      ngOnInit(): void {
        inject(Api);
      }
    }
    expect(() => TestBed.createComponent(InOnInit).detectChanges()).toThrow(
      /NG0203/,
    );
    expect(answerOf('inject', 'ở chỗ nào')).toContain('`ngOnInit`');
  });

  it('inject: không dùng được sau await', async () => {
    const done: string[] = [];
    @Injectable({ providedIn: 'root' })
    class Session {
      readonly id = async () => 7;
    }
    @Injectable({ providedIn: 'root' })
    class UserApi {
      readonly get = (id: number) => id;
    }
    async function loadUser(): Promise<number> {
      const id = await inject(Session).id();
      done.push('A');
      const user = inject(UserApi).get(id);
      done.push('B');
      return user;
    }
    @Component({ template: '' })
    class Profile {
      readonly user = loadUser();
    }
    const { user } = TestBed.createComponent(Profile).componentInstance;
    await expect(user).rejects.toThrow(/NG0203.*UserApi/);
    expect(done).toEqual(['A']);
    expect(answerOf('inject', 'loadUser')).toBe('Chỉ dòng B');
  });

  it('inject: thiếu provider thì optional cho null, không optional thì lỗi', () => {
    const LOGGER = new InjectionToken<string>('LOGGER');
    const found = inContext(() => inject(LOGGER, { optional: true }));
    expect(answerOf('inject', 'optional: true')).toBe(`\`${found}\``);
    expect(() => inContext(() => inject(LOGGER))).toThrow(/NG0201/);
  });

  it('inject: provider gần nhất thắng, factory đứng cuối', () => {
    const PAGE_SIZE = new InjectionToken('PAGE_SIZE', { factory: () => 20 });
    @Component({ selector: 'app-table', template: '{{ size }}' })
    class OrderTable {
      readonly size = inject(PAGE_SIZE);
    }
    @Component({
      imports: [OrderTable],
      providers: [{ provide: PAGE_SIZE, useValue: 10 }],
      template: '<app-table />',
    })
    class SidePanel {}
    const show = (component: typeof OrderTable | typeof SidePanel) => {
      const fixture = TestBed.createComponent(component);
      fixture.detectChanges();
      return fixture.nativeElement.textContent;
    };
    expect(show(OrderTable)).toBe('20');

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [{ provide: PAGE_SIZE, useValue: 50 }],
    });
    expect(show(OrderTable)).toBe('50');
    expect(answerOf('inject', 'Ba nơi')).toBe(`\`${show(SidePanel)}\``);
  });

  it('inject: DestroyRef trong service ở root sống cùng app', () => {
    vi.useFakeTimers();
    @Injectable({ providedIn: 'root' })
    class Uptime {
      readonly seconds = injectSeconds();
    }
    @Component({ template: '' })
    class Badge {
      readonly uptime = inject(Uptime);
    }
    const fixture = TestBed.createComponent(Badge);
    const { seconds } = fixture.componentInstance.uptime;
    fixture.destroy();
    vi.advanceTimersByTime(2000);
    expect(seconds()).toBe(2);

    TestBed.resetTestingModule(); // huỷ cả app
    vi.advanceTimersByTime(2000);
    expect(seconds()).toBe(2);
    expect(answerOf('inject', 'injectSeconds')).toContain('cả app');
  });

  it('inject: class con gọi super() là đủ', () => {
    @Injectable({ providedIn: 'root' })
    class Api {}
    @Injectable({ providedIn: 'root' })
    class Log {}
    class BasePage {
      readonly api = inject(Api);
      readonly log = inject(Log);
    }
    @Component({ template: '' })
    class OrderPage extends BasePage {
      readonly title: string;
      constructor() {
        super();
        this.title = 'Đơn hàng';
      }
    }
    const page = TestBed.createComponent(OrderPage).componentInstance;
    expect(page.api).toBe(TestBed.inject(Api));
    expect(page.log).toBe(TestBed.inject(Log));
    expect(answerOf('inject', '`super`')).toBe('`super()`');
  });
});

describe('Đáp án bài 12 khớp với Angular thật', () => {
  /** Mở /reports, là trang được guard này bảo vệ. */
  async function openReports(guard: CanActivateFn) {
    @Component({ template: 'báo cáo' })
    class Reports {}
    @Component({ template: 'đăng nhập' })
    class Login {}
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'reports', component: Reports, canActivate: [guard] },
          { path: 'login', component: Login },
        ]),
      ],
    });
    const router = TestBed.inject(Router);
    const cancelled: string[] = [];
    router.events.subscribe((event) => {
      if (event instanceof NavigationCancel) cancelled.push(event.url);
    });
    const harness = await RouterTestingHarness.create('/reports');
    const text = () => harness.routeNativeElement?.textContent;
    return { harness, router, cancelled, text };
  }

  /** Dựng một app có HttpClient, trả về hàm gửi một request. */
  function setUpHttp(...providers: (Provider | EnvironmentProviders)[]) {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [...providers, provideHttpClientTesting()],
    });
    const http = TestBed.inject(HttpClient);
    const server = TestBed.inject(HttpTestingController);
    return () => {
      const received: unknown[] = [];
      http
        .get('/api/users', { headers: { 'X-From': 'test' } })
        .subscribe((body) => received.push(body));
      const sent = server.match('/api/users');
      return { received, sent: sent.map(({ request }) => request.headers) };
    };
  }

  it('guard: trả về UrlTree thì huỷ lần chuyển trang và mở trang mới', async () => {
    const { router, cancelled, text } = await openReports(() =>
      inject(Router).createUrlTree(['/login']),
    );
    expect(cancelled).toEqual(['/reports']);
    expect(text()).toBe('đăng nhập');
    expect(answerOf('guard-interceptor', 'createUrlTree')).toContain(
      `mở \`${router.url}\``,
    );
  });

  it('guard: không chạy lại khi signal nó đọc đổi', async () => {
    const token = signal<string | undefined>('abc');
    let runs = 0;
    const { harness, router, text } = await openReports(() => {
      runs++;
      return token() ? true : inject(Router).createUrlTree(['/login']);
    });
    token.set(undefined);
    await harness.fixture.whenStable();
    expect(runs).toBe(1);
    expect(router.url).toBe('/reports');
    expect(text()).toBe('báo cáo');
    expect(answerOf('guard-interceptor', 'Token bị xoá')).toContain('vẫn ở');
  });

  it('interceptor: chạy theo thứ tự trong mảng', () => {
    const seen: boolean[] = [];
    const logRequest: HttpInterceptorFn = (req, next) => {
      seen.push(req.headers.has('Authorization'));
      return next(req);
    };
    const addToken: HttpInterceptorFn = (req, next) =>
      next(req.clone({ setHeaders: { Authorization: 'Bearer abc' } }));

    const send = setUpHttp(
      provideHttpClient(withInterceptors([logRequest, addToken])),
    );
    for (const { sent } of [send(), send()])
      expect(sent[0].get('Authorization')).toBe('Bearer abc');
    expect(seen).toEqual([false, false]);
    expect(answerOf('guard-interceptor', '`logRequest` in ra')).toBe(
      '`false` cả hai lần',
    );

    setUpHttp(provideHttpClient(withInterceptors([addToken, logRequest])))();
    expect(seen).toEqual([false, false, true]);
  });

  it('interceptor: headers.set trả về bản mới, request cũ không đổi', () => {
    const addToken: HttpInterceptorFn = (req, next) => {
      req.headers.set('Authorization', 'Bearer abc');
      return next(req);
    };
    const { sent } = setUpHttp(
      provideHttpClient(withInterceptors([addToken])),
    )();
    expect(sent.map((headers) => headers.keys())).toEqual([['X-From']]);
    expect(answerOf('guard-interceptor', 'server nhận được gì')).toBe(
      'Request không có `Authorization`',
    );
  });

  it('interceptor: không gọi next thì không có request nào được gửi', () => {
    const fakeApi: HttpInterceptorFn = () =>
      of(new HttpResponse({ body: ['An'] }));
    const { received, sent } = setUpHttp(
      provideHttpClient(withInterceptors([fakeApi])),
    )();
    expect(sent).toEqual([]);
    expect(received).toEqual([['An']]);
    expect(answerOf('guard-interceptor', 'không gọi `next`')).toContain(
      `\`${JSON.stringify(received[0])}\`, và không có request`,
    );
  });

  it('interceptor: class cũ chỉ chạy khi có withInterceptorsFromDi', () => {
    let runs = 0;
    @Injectable()
    class TokenInterceptor implements HttpInterceptor {
      intercept(req: HttpRequest<unknown>, next: HttpHandler) {
        runs++;
        return next.handle(req);
      }
    }
    const legacy = {
      provide: HTTP_INTERCEPTORS,
      useClass: TokenInterceptor,
      multi: true,
    };
    setUpHttp(provideHttpClient(), legacy)();
    expect(runs).toBe(0);
    setUpHttp(provideHttpClient(withInterceptorsFromDi()), legacy)();
    expect(runs).toBe(1);
    expect(answerOf('guard-interceptor', 'class interceptor cũ')).toContain(
      'withInterceptorsFromDi',
    );
  });
});
