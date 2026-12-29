import {
  HttpErrorResponse,
  HttpEvent,
  HttpInterceptorFn,
  HttpRequest,
  HttpResponse,
} from '@angular/common/http';
import {
  InjectionToken,
  Provider,
  computed,
  inject,
  signal,
} from '@angular/core';
import { Observable, map, timer } from 'rxjs';
import {
  Credentials,
  DEMO_ACCOUNTS,
  LoginResponse,
  Order,
  User,
} from './types';

const DELAY = 400;
/** Access token sống một phút. Server thật thường để từ 5 tới 15 phút. */
const TOKEN_LIFE = 60_000;
const LOG_SIZE = 10;

const ORDERS: readonly Order[] = [
  { id: 1, customer: 'Công ty Bình Minh', total: 12_500_000 },
  { id: 2, customer: 'Cửa hàng Lan Anh', total: 3_200_000 },
  { id: 3, customer: 'Nhà sách Tri Thức', total: 7_850_000 },
];

/** Phần server còn nhớ sau khi trình duyệt tải lại trang. */
interface Saved {
  /** Đóng vai cookie HttpOnly: email của phiên đang mở. */
  email: string | null;
  staffIsAdmin: boolean;
}

/** Đóng vai server. File này có sẵn, bạn không cần sửa. */
export class FakeServer {
  /** Việc vừa xảy ra trên server, mới nhất ở cuối. */
  readonly log = signal<readonly string[]>([]);
  readonly staffIsAdmin = computed(() => this.saved().staffIsAdmin);
  /** Đang bật thì request nào cũng nhận lỗi 500. */
  readonly broken = signal(false);

  private readonly saved = signal<Saved>({ email: null, staffIsAdmin: false });
  /** Mỗi lần chỉ có một token dùng được, là token cấp sau cùng. */
  private token = { value: '', expiresAt: 0 };
  private issued = 0;

  constructor(private readonly key: string) {
    const saved = sessionStorage.getItem(key);
    if (saved) this.saved.set(JSON.parse(saved));
  }

  expireToken(): void {
    this.token.expiresAt = 0;
    this.write('Access token đã hết hạn');
  }

  endSession(): void {
    this.close();
    this.write('Phiên đã kết thúc');
  }

  setStaffIsAdmin(staffIsAdmin: boolean): void {
    this.save({ staffIsAdmin });
    this.write(
      staffIsAdmin ? 'Nhân viên đã thành admin' : 'Nhân viên hết quyền admin',
    );
  }

  handle(req: HttpRequest<unknown>): Observable<HttpEvent<unknown>> {
    return timer(DELAY).pipe(
      map(() => {
        const [status, body] = this.answer(req);
        this.write(`${req.method} ${req.url}: ${status}`);
        if (status >= 400) {
          throw new HttpErrorResponse({ status, url: req.url });
        }
        return new HttpResponse({ status, body, url: req.url });
      }),
    );
  }

  /** Request tới nơi khác không vào server này, chỉ được ghi lại cho bạn xem. */
  noteOutside(req: HttpRequest<unknown>): void {
    const token = req.headers.has('Authorization') ? 'có kèm' : 'không kèm';
    this.write(`${req.method} ${req.url}: gửi cho bên khác, ${token} token`);
  }

  private answer(req: HttpRequest<unknown>): [status: number, body?: unknown] {
    if (this.broken()) return [500];
    const users = this.users();
    const me = users.find((user) => user.email === this.saved().email);
    const allowed =
      req.headers.get('Authorization') === `Bearer ${this.token.value}` &&
      Date.now() < this.token.expiresAt;

    switch (`${req.method} ${req.url}`) {
      case 'POST /api/auth/login': {
        const { email, password } = req.body as Credentials;
        const account = DEMO_ACCOUNTS.find(
          (item) => item.email === email && item.password === password,
        );
        const user = users.find((item) => item.email === account?.email);
        if (!user) return [401];
        this.save({ email });
        return [200, this.issue(user)];
      }
      case 'POST /api/auth/refresh':
        return me ? [200, this.issue(me)] : [401];
      case 'POST /api/auth/logout':
        this.close();
        return [204];
      case 'GET /api/orders':
        return allowed ? [200, ORDERS] : [401];
      case 'GET /api/users':
        if (!allowed) return [401];
        return me?.role === 'admin' ? [200, users] : [403];
      default:
        return [404];
    }
  }

  private users(): User[] {
    return DEMO_ACCOUNTS.map(({ email, name, role }) => ({
      email,
      name,
      role: this.staffIsAdmin() ? 'admin' : role,
    }));
  }

  private issue(user: User): LoginResponse {
    this.issued++;
    this.token = {
      value: `token-gia-${this.issued}`,
      expiresAt: Date.now() + TOKEN_LIFE,
    };
    return { accessToken: this.token.value, user };
  }

  private close(): void {
    this.token.expiresAt = 0;
    this.save({ email: null });
  }

  private save(change: Partial<Saved>): void {
    this.saved.update((saved) => ({ ...saved, ...change }));
    sessionStorage.setItem(this.key, JSON.stringify(this.saved()));
  }

  private write(line: string): void {
    this.log.update((lines) => [...lines, line].slice(-LOG_SIZE));
  }
}

/** Mỗi bản, mẫu và bài làm, có một server riêng nhớ phiên dưới một khoá riêng. */
export const provideFakeServer = (key: string): Provider => ({
  provide: FakeServer,
  useFactory: () => new FakeServer(key),
});

/** Trả lời mọi địa chỉ bắt đầu bằng `/api/`. Request khác được cho đi tiếp. */
export const fakeAuthServer: HttpInterceptorFn = (req, next) => {
  const server = inject(FakeServer);
  if (req.url.startsWith('/api/')) return server.handle(req);
  server.noteOutside(req);
  return next(req);
};

/** Server mà app gọi tới. Test ghi đè token này để tự trả lời request. */
export const AUTH_SERVER = new InjectionToken<HttpInterceptorFn>(
  'AUTH_SERVER',
  { factory: () => fakeAuthServer },
);

/** Interceptor đứng cuối, giao request cho server ở trên thay vì gửi ra mạng. */
export const authServer: HttpInterceptorFn = (req, next) =>
  inject(AUTH_SERVER)(req, next);
