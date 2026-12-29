import {
  HttpBackend,
  HttpClient,
  HttpErrorResponse,
  HttpInterceptorFn,
  HttpRequest,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {
  HttpTestingController,
  TestRequest,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  Router,
  provideRouter,
  withComponentInputBinding,
} from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { firstValueFrom } from 'rxjs';
import { Page, must } from '../../testing/page';
import {
  AUTH_SERVER,
  FakeServer,
  fakeAuthServer,
  provideFakeServer,
} from './fake-server';
import * as myWork from './my-work';
import * as solution from './solution';
import {
  AuthWork,
  DEMO_ACCOUNTS,
  LoginResponse,
  Order,
  Role,
  User,
} from './types';

/** Test gắn trang ở một địa chỉ lạ, nên địa chỉ viết cứng trong code sẽ lộ ra. */
const MOUNT = '/khu-vuc/bat-ky';

const LOGIN = 'POST /api/auth/login';
const LOGOUT = 'POST /api/auth/logout';
const REFRESH = 'POST /api/auth/refresh';
const GET_ORDERS = 'GET /api/orders';
const GET_USERS = 'GET /api/users';

const person = (name: string, role: Role): User => ({
  email: `${role}@test.example`,
  name,
  role,
});
const ADMIN = person('Người Quản Trị', 'admin');
const STAFF = person('Người Bán Hàng', 'staff');
const ORDERS: Order[] = [{ id: 7, customer: 'Khách của test', total: 90_000 }];

const answerTo = (user: User, accessToken: string): LoginResponse => ({
  accessToken,
  user,
});
const nameOf = ({ method, url }: HttpRequest<unknown>) => `${method} ${url}`;

/** Đưa mọi request tới HttpTestingController thay vì server giả. */
const testServer: HttpInterceptorFn = (request) =>
  inject(HttpBackend, { skipSelf: true }).handle(request);

function check(work: AuthWork, stagesDone: number): void {
  let harness: RouterTestingHarness;
  let page: Page;

  beforeEach(async () => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClientTesting(),
        { provide: AUTH_SERVER, useValue: testServer },
        provideRouter(
          [{ path: MOUNT.slice(1), loadChildren: () => work.routes }],
          withComponentInputBinding(),
        ),
      ],
    });
    harness = await RouterTestingHarness.create();
    page = new Page(harness.fixture);
  });

  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
    sessionStorage.clear();
  });

  const path = () => TestBed.inject(Router).url.replace(MOUNT, '');
  const menu = () => page.within('nav');
  const links = () =>
    [...menu().root.querySelectorAll('a')].map((link) =>
      link.textContent?.trim(),
    );
  const alert = () =>
    page.root.querySelector('[role="alert"]')?.textContent?.trim() ?? '';
  const injector = () =>
    must(harness.routeDebugElement, 'trang nào đang mở').injector;
  const store = () => injector().get(work.AuthStore);
  const http = () => injector().get(HttpClient);

  /** Đếm request đang chờ trả lời, không lấy chúng ra. */
  function waiting(name: string): number {
    let count = 0;
    TestBed.inject(HttpTestingController).match((request) => {
      if (nameOf(request) === name) count++;
      return false;
    });
    return count;
  }

  /** Lấy ra các request đang chờ trả lời. */
  function take(...names: string[]): TestRequest[] {
    return TestBed.inject(HttpTestingController)
      .match((request) => names.includes(nameOf(request)))
      .filter((request) => !request.cancelled);
  }

  function answer(
    request: TestRequest,
    status: number,
    body: object | null = null,
  ): void {
    request.flush(body, { status, statusText: `Mã ${status}` });
  }

  /** Chờ app chạy xong, hoặc tới lúc nó phải đợi test trả lời việc làm mới. */
  async function settle(): Promise<void> {
    const busy = () => !harness.fixture.isStable() && !waiting(REFRESH);
    for (let i = 0; i < 3 || (i < 1000 && busy()); i++) {
      await vi.advanceTimersByTimeAsync(1);
    }
  }

  /** Trả lời request đang chờ. Không có hoặc có nhiều hơn một đều là lỗi. */
  async function reply(
    name: string,
    status: number,
    body: object | null = null,
  ): Promise<HttpRequest<unknown>> {
    const requests = take(name);
    expect(requests.length, `số request ${name} đang chờ trả lời`).toBe(1);
    answer(requests[0], status, body);
    await settle();
    return requests[0].request;
  }

  /** Mở một địa chỉ. Dừng lại nếu app phải đợi server. */
  async function go(url: string): Promise<void> {
    harness.navigateByUrl(MOUNT + url);
    await settle();
  }

  /** Mở một địa chỉ khi không có phiên cũ. Chưa làm chặng 4 thì app không hỏi. */
  async function visit(url: string): Promise<void> {
    await go(url);
    if (waiting(REFRESH)) await reply(REFRESH, 401);
  }

  async function click(label: string): Promise<void> {
    page.button(label).click();
    await settle();
  }

  async function submit(email: string, password: string): Promise<void> {
    // Không await: fill() chờ app vẽ lại, mà đồng hồ giả chỉ chạy trong settle().
    page.fill('Email', email);
    page.fill('Mật khẩu', password);
    await click('Đăng nhập');
  }

  async function logIn(
    user: User,
    token: string,
  ): Promise<HttpRequest<unknown>> {
    await submit(user.email, 'mat-khau');
    const request = await reply(LOGIN, 200, answerTo(user, token));
    // Hỏi lại phiên lúc này nghĩa là trang login đã mở ra mà không hỏi trước.
    expect(waiting(REFRESH), `số request ${REFRESH} sau khi đăng nhập`).toBe(0);
    return request;
  }

  describe.skipIf(stagesDone < 1)('Chặng 1: đăng nhập và đăng xuất', () => {
    beforeEach(() => visit('/login'));

    it('đăng nhập đúng thì mở orders, menu hiện tên và nút Đăng xuất', async () => {
      expect(store().isLoggedIn()).toBe(false);
      expect(store().user()).toBeNull();

      const { body } = await logIn(STAFF, 'token-1');
      expect(body).toEqual({ email: STAFF.email, password: 'mat-khau' });
      expect(path()).toBe('/orders');
      expect(menu().content).toContain(STAFF.name);
      expect(menu().content).toContain('Đăng xuất');
      expect(store().user()).toEqual(STAFF);
      expect(store().isLoggedIn()).toBe(true);
    });

    it('sai mật khẩu thì báo lỗi chung chung, thử lại đúng thì vào được', async () => {
      await submit(STAFF.email, 'mat-khau-sai');
      await reply(LOGIN, 401);
      expect(alert()).toBe('Email hoặc mật khẩu không đúng.');
      expect(store().isLoggedIn()).toBe(false);

      await logIn(STAFF, 'token-1');
      expect(path()).toBe('/orders');
    });

    it('server hỏng thì không đổ lỗi cho mật khẩu', async () => {
      await submit(STAFF.email, 'mat-khau');
      await reply(LOGIN, 500);
      expect(alert()).toBe('Không đăng nhập được. Hãy thử lại sau.');
    });

    it.each([
      ['', ''],
      [STAFF.email, ''],
      ['', 'mat-khau'],
    ])('còn ô trống ("%s", "%s") thì không gửi', async (email, password) => {
      await submit(email, password);
      expect(waiting(LOGIN)).toBe(0);
      expect(alert()).toBe('Hãy nhập email và mật khẩu.');
    });

    it('nút Đăng nhập bị khoá trong lúc chờ server', async () => {
      await submit(STAFF.email, 'mat-khau');
      expect(page.button('Đăng nhập').disabled).toBe(true);
      await reply(LOGIN, 401);
      expect(page.button('Đăng nhập').disabled).toBe(false);
    });

    it('bấm Điền thì hai ô nhận tài khoản mẫu', async () => {
      await click(`Điền ${DEMO_ACCOUNTS[1].email}`);
      expect(page.field('Email').value).toBe(DEMO_ACCOUNTS[1].email);
      expect(page.field('Mật khẩu').value).toBe(DEMO_ACCOUNTS[1].password);
    });

    it('nơi khác không sửa được user và isLoggedIn', () => {
      expect('set' in store().user).toBe(false);
      expect('set' in store().isLoggedIn).toBe(false);
    });

    it('Đăng xuất thì server kết thúc phiên, tên biến mất và về login', async () => {
      await logIn(STAFF, 'token-1');
      await click('Đăng xuất');
      await reply(LOGOUT, 204);
      expect(path()).toMatch(/^\/login\b/);
      expect(store().isLoggedIn()).toBe(false);
      expect(menu().content).not.toContain(STAFF.name);
      expect(menu().content).not.toContain('Đăng xuất');
    });
  });

  describe.skipIf(stagesDone < 2)('Chặng 2: chặn trang cần đăng nhập', () => {
    it.each(['/orders', '/users', '/orders?trang=2'])(
      'chưa đăng nhập mà mở %s thì tới login, đăng nhập xong thì vào đúng đó',
      async (wanted) => {
        await visit(wanted);
        expect(path()).toMatch(/^\/login\b/);
        await logIn(ADMIN, 'token-1');
        expect(path()).toBe(wanted);
      },
    );

    it('đã đăng nhập mà mở login thì tới orders', async () => {
      await visit('/login');
      await logIn(STAFF, 'token-1');
      await go('/login');
      expect(path()).toBe('/orders');
    });

    it.each([
      'https://trang-la.example/orders',
      '//trang-la.example/orders',
      '/\\trang-la.example/orders',
    ])('returnUrl là %s thì bị bỏ qua', async (outside) => {
      await visit(`/login?returnUrl=${encodeURIComponent(outside)}`);
      await logIn(STAFF, 'token-1');
      expect(path()).toBe('/orders');
    });
  });

  /** Đăng nhập, rồi chờ trang orders tải xong. */
  async function openOrders(user: User): Promise<HttpRequest<unknown>> {
    await visit('/login');
    await logIn(user, 'token-1');
    return reply(GET_ORDERS, 200, ORDERS);
  }
  const tokenIn = ({ headers }: HttpRequest<unknown>) =>
    headers.get('Authorization');

  describe.skipIf(stagesDone < 3)('Chặng 3: token', () => {
    it('request tới /api/ mang token, trang orders có dữ liệu', async () => {
      const request = await openOrders(STAFF);
      expect(tokenIn(request)).toBe('Bearer token-1');
      expect(page.content).toContain(ORDERS[0].customer);
    });

    it.each([
      'https://doi-tac.example/api/orders',
      '//doi-tac.example/api/orders',
    ])('không gửi token tới %s', async (url) => {
      await openOrders(STAFF);
      http().get(url).subscribe();
      expect(tokenIn(await reply(`GET ${url}`, 200, []))).toBeNull();
    });

    it('token không nằm trong chỗ lưu nào của trình duyệt', async () => {
      await openOrders(STAFF);
      const saved = [{ ...localStorage }, { ...sessionStorage }];
      expect(JSON.stringify(saved) + document.cookie).not.toContain('token-1');
    });

    it('token hết hạn thì làm mới rồi gửi lại, người dùng không thấy lỗi', async () => {
      await openOrders(STAFF);
      await click('Tải lại');
      await reply(GET_ORDERS, 401);
      expect(alert()).toBe('');
      await reply(REFRESH, 200, answerTo(STAFF, 'token-2'));
      const again = await reply(GET_ORDERS, 200, ORDERS);
      expect(tokenIn(again)).toBe('Bearer token-2');
      expect(path()).toBe('/orders');
      expect(alert()).toBe('');
      expect(page.content).toContain(ORDERS[0].customer);
    });

    it('nhiều request cùng bị 401 thì chỉ làm mới một lần, rồi gửi lại tất cả', async () => {
      await openOrders(ADMIN);
      const results = ['orders', 'users', 'orders'].map((name) =>
        firstValueFrom(http().get(`/api/${name}`)),
      );
      take(GET_ORDERS, GET_USERS).forEach((request) => answer(request, 401));
      await settle();
      await reply(REFRESH, 200, answerTo(ADMIN, 'token-2'));

      const again = take(GET_ORDERS, GET_USERS);
      expect(again.map(({ request }) => tokenIn(request))).toEqual(
        Array(3).fill('Bearer token-2'),
      );
      again.forEach((request) => answer(request, 200, []));
      expect(await Promise.all(results)).toEqual([[], [], []]);
    });

    it('token mới lại hết hạn thì làm mới thêm lần nữa', async () => {
      await openOrders(STAFF);
      for (const token of ['token-2', 'token-3']) {
        await click('Tải lại');
        await reply(GET_ORDERS, 401);
        await reply(REFRESH, 200, answerTo(STAFF, token));
        const again = await reply(GET_ORDERS, 200, ORDERS);
        expect(tokenIn(again)).toBe(`Bearer ${token}`);
      }
    });

    it('gửi lại mà vẫn 401 thì lỗi tới trang, không làm mới mãi', async () => {
      await openOrders(STAFF);
      await click('Tải lại');
      await reply(GET_ORDERS, 401);
      await reply(REFRESH, 200, answerTo(STAFF, 'token-2'));
      await reply(GET_ORDERS, 401);
      expect(waiting(REFRESH)).toBe(0);
      expect(alert()).toContain('401');
    });

    it.each([403, 500])(
      'lỗi %i tới thẳng trang, không làm mới token',
      async (status) => {
        await openOrders(STAFF);
        await click('Tải lại');
        await reply(GET_ORDERS, status);
        expect(waiting(REFRESH)).toBe(0);
        expect(alert()).toContain(String(status));
        expect(store().isLoggedIn()).toBe(true);
      },
    );

    it.each([401, 500])(
      'làm mới bị lỗi %i thì về login, đăng nhập lại thì về trang đang xem',
      async (status) => {
        await openOrders(STAFF);
        await go('/orders?trang=2');
        await click('Tải lại');
        await reply(GET_ORDERS, 401);
        await reply(REFRESH, status);
        expect(waiting(REFRESH)).toBe(0);
        expect(path()).toMatch(/^\/login\b/);
        expect(store().isLoggedIn()).toBe(false);
        expect(menu().content).not.toContain(STAFF.name);

        await logIn(STAFF, 'token-2');
        expect(path()).toBe('/orders?trang=2');
      },
    );

    it('đăng nhập sai không kéo theo việc làm mới token', async () => {
      await visit('/login');
      await submit(STAFF.email, 'mat-khau-sai');
      await reply(LOGIN, 401);
      expect(waiting(REFRESH)).toBe(0);
    });
  });

  describe.skipIf(stagesDone < 4)('Chặng 4: tải lại trang', () => {
    it.each(['/orders?trang=2', '/forbidden'])(
      'còn phiên thì tải lại %s vẫn ở đó, trong lúc chờ không thấy form',
      async (url) => {
        await go(url);
        expect(page.root.querySelector('form')).toBeNull();
        await reply(REFRESH, 200, answerTo(STAFF, 'token-1'));
        expect(waiting(REFRESH)).toBe(0);
        expect(path()).toBe(url);
        expect(menu().content).toContain(STAFF.name);
      },
    );

    it('token vừa xin lại được dùng ngay', async () => {
      await go('/orders');
      await reply(REFRESH, 200, answerTo(STAFF, 'token-1'));
      const request = await reply(GET_ORDERS, 200, ORDERS);
      expect(tokenIn(request)).toBe('Bearer token-1');
    });

    it('còn phiên mà mở login thì tới orders, không thấy form', async () => {
      await go('/login');
      expect(page.root.querySelector('form')).toBeNull();
      await reply(REFRESH, 200, answerTo(STAFF, 'token-1'));
      expect(path()).toBe('/orders');
    });

    it.each([401, 500])(
      'refresh trả %i thì tới login, không báo lỗi, chỉ hỏi server một lần',
      async (status) => {
        await go('/orders');
        await reply(REFRESH, status);
        expect(waiting(REFRESH)).toBe(0);
        expect(path()).toMatch(/^\/login\b/);
        expect(alert()).toBe('');

        await go('/users');
        expect(waiting(REFRESH)).toBe(0);
        expect(path()).toMatch(/^\/login\b/);
      },
    );
  });

  describe.skipIf(stagesDone < 5)('Chặng 5: vai trò', () => {
    /** Tải lại trang khi server vẫn còn phiên của người này. */
    async function reload(url: string, user: User): Promise<void> {
      await go(url);
      await reply(REFRESH, 200, answerTo(user, 'token-1'));
    }

    it('nhân viên mở users thì tới forbidden', async () => {
      await reload('/users', STAFF);
      expect(path()).toBe('/forbidden');
    });

    it('admin tải lại trang users thì vẫn ở đó', async () => {
      await reload('/users', ADMIN);
      expect(path()).toBe('/users');
    });

    it('quyền đã bị rút mà app chưa biết thì server vẫn từ chối', async () => {
      await reload('/users', ADMIN);
      await reply(GET_USERS, 403);
      expect(alert()).toContain('403');
      expect(waiting(REFRESH)).toBe(0);
    });

    it('nhân viên không có link Người dùng trên menu', async () => {
      await reload('/orders', STAFF);
      expect(links()).toEqual(['Đơn hàng']);
    });

    it.each<[Role, Role, string[]]>([
      ['staff', 'admin', ['Đơn hàng', 'Người dùng']],
      ['admin', 'staff', ['Đơn hàng']],
      ['admin', 'admin', ['Đơn hàng', 'Người dùng']],
    ])(
      'làm mới token, vai trò từ %s thành %s thì menu đúng ngay',
      async (before, after, expected) => {
        await reload('/orders', person('Người Đổi Vai', before));
        await reply(GET_ORDERS, 200, ORDERS);
        await click('Tải lại');
        await reply(GET_ORDERS, 401);
        const user = person('Người Đổi Vai', after);
        await reply(REFRESH, 200, answerTo(user, 'token-2'));
        expect(links()).toEqual(expected);
      },
    );
  });
}

describe('Bản mẫu', () => check(solution, 5));
describe('Bài làm của bạn', () => check(myWork, myWork.STAGES_DONE));

describe('Server giả', () => {
  const [ADMIN_LOGIN, STAFF_LOGIN] = DEMO_ACCOUNTS;
  const OUTSIDE = 'https://doi-tac.example/api/orders';
  let server: FakeServer;

  /** Tải lại trang: server được tạo lại và đọc phiên đã lưu. */
  function reload(): void {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([fakeAuthServer])),
        provideHttpClientTesting(),
        provideFakeServer('test.auth'),
      ],
    });
    server = TestBed.inject(FakeServer);
  }

  beforeEach(() => {
    vi.useFakeTimers();
    reload();
  });

  afterEach(() => {
    vi.useRealTimers();
    sessionStorage.clear();
  });

  /** Gửi một request, nhận mã trả lời và nội dung. */
  async function send(name: string, token = '', body: unknown = null) {
    const [method, url] = name.split(' ');
    const headers = { Authorization: `Bearer ${token}` };
    let result: { status: number; body?: unknown } = { status: 0 };
    TestBed.inject(HttpClient)
      .request(method, url, { body, headers, observe: 'response' })
      .subscribe({
        next: (response) => (result = response),
        error: (error: HttpErrorResponse) => (result = error),
      });
    await vi.advanceTimersByTimeAsync(1000);
    return result;
  }

  const status = async (name: string, token?: string) =>
    (await send(name, token)).status;

  async function session(name: string, body?: unknown): Promise<LoginResponse> {
    const answer = await send(name, '', body);
    expect(answer.status).toBe(200);
    return answer.body as LoginResponse;
  }

  it('đăng nhập sai thì 401, đúng thì trả token và người dùng', async () => {
    const wrong = { ...STAFF_LOGIN, password: 'sai' };
    expect((await send(LOGIN, '', wrong)).status).toBe(401);
    const { user } = await session(LOGIN, STAFF_LOGIN);
    expect(user.name).toBe(STAFF_LOGIN.name);
    expect(user).not.toHaveProperty('password');
  });

  it('orders cần token còn hạn, token sống một phút', async () => {
    const { accessToken } = await session(LOGIN, STAFF_LOGIN);
    expect(await status(GET_ORDERS)).toBe(401);
    expect(await status(GET_ORDERS, accessToken)).toBe(200);
    vi.advanceTimersByTime(60_000);
    expect(await status(GET_ORDERS, accessToken)).toBe(401);
  });

  it('users chỉ dành cho admin', async () => {
    const staff = await session(LOGIN, STAFF_LOGIN);
    expect(await status(GET_USERS, staff.accessToken)).toBe(403);
    const admin = await session(LOGIN, ADMIN_LOGIN);
    expect(await status(GET_USERS, admin.accessToken)).toBe(200);
  });

  it('refresh cấp token mới, kể cả sau khi tải lại trang', async () => {
    expect(await status(REFRESH)).toBe(401);
    await session(LOGIN, STAFF_LOGIN);
    reload();
    const { accessToken, user } = await session(REFRESH);
    expect(user.email).toBe(STAFF_LOGIN.email);
    expect(await status(GET_ORDERS, accessToken)).toBe(200);
  });

  it.each([
    ['logout', () => send(LOGOUT)],
    ['nút Kết thúc phiên', () => server.endSession()],
  ])('%s thì cả token lẫn phiên đều hết dùng', async (_, end) => {
    const { accessToken } = await session(LOGIN, STAFF_LOGIN);
    await end();
    expect(await status(GET_ORDERS, accessToken)).toBe(401);
    expect(await status(REFRESH)).toBe(401);
  });

  it('đổi vai trò thì server áp dụng ngay, app biết ở lần refresh sau', async () => {
    const { accessToken, user } = await session(LOGIN, STAFF_LOGIN);
    expect(user.role).toBe('staff');
    server.setStaffIsAdmin(true);
    expect(await status(GET_USERS, accessToken)).toBe(200);
    expect((await session(REFRESH)).user.role).toBe('admin');
  });

  it('request của bên khác được cho đi tiếp, nhật ký ghi có token hay không', async () => {
    await send(`GET ${OUTSIDE}`, 'token-1');
    TestBed.inject(HttpTestingController).expectOne(OUTSIDE);
    expect(server.log()).toEqual([
      `GET ${OUTSIDE}: gửi cho bên khác, có kèm token`,
    ]);
  });

  it('bản mẫu và bài làm không dùng chung phiên', () => {
    expect(solution.SESSION_KEY).not.toBe(myWork.SESSION_KEY);
  });

  it('các nút trong khung cho thấy đúng những gì đề bài mô tả', async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideRouter(solution.routes)],
    });
    const harness = await RouterTestingHarness.create();
    const page = new Page(harness.fixture);
    const wait = () => vi.advanceTimersByTimeAsync(2000);
    const click = async (label: string) => {
      page.button(label).click();
      await wait();
    };
    const log = () =>
      [...page.within('fieldset').root.querySelectorAll('li')].map((line) =>
        line.textContent?.trim(),
      );

    harness.navigateByUrl('/login');
    await wait();
    await click(`Điền ${STAFF_LOGIN.email}`);
    await click('Đăng nhập');
    expect(page.content).toContain('Công ty Bình Minh');
    expect(log()).toEqual([
      `${REFRESH}: 401`,
      `${LOGIN}: 200`,
      `${GET_ORDERS}: 200`,
    ]);

    page.button('Làm token hết hạn').click();
    await click('Gửi 3 request cùng lúc');
    expect(log().slice(-8)).toEqual([
      'Access token đã hết hạn',
      ...Array(3).fill(`${GET_ORDERS}: 401`),
      `${REFRESH}: 200`,
      ...Array(3).fill(`${GET_ORDERS}: 200`),
    ]);

    page.check('Cho nhân viên làm admin');
    page.button('Làm token hết hạn').click();
    expect(page.within('nav').content).not.toContain('Người dùng');
    await click('Tải lại');
    expect(page.within('nav').content).toContain('Người dùng');

    page.check('Trả lời lỗi 500 cho mọi request');
    await click('Tải lại');
    expect(page.content).toContain('Không tải được dữ liệu (lỗi 500).');
    page.check('Trả lời lỗi 500 cho mọi request', false);

    page.button('Kết thúc phiên').click();
    await click('Tải lại');
    expect(page.content).toContain('Mật khẩu');
  });
});
