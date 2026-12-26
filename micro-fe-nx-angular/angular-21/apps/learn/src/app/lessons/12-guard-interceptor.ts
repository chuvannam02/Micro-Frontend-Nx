import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  ActivatedRoute,
  CanActivateFn,
  Router,
  RouterLink,
  RouterOutlet,
  Routes,
} from '@angular/router';
import { RequestLog, Session } from './12-interceptors';

/** Địa chỉ của bài này, theo `path` trong lessons.ts. */
const LESSON_URL = '/guard-interceptor';

/** Trả về true thì cho vào. Trả về UrlTree thì router chuyển sang trang đó. */
export const authGuard: CanActivateFn = (route, state) => {
  if (inject(Session).token()) return true;
  return inject(Router).createUrlTree([LESSON_URL, 'login'], {
    // Ghi lại nơi người dùng định tới, để đăng nhập xong thì đưa tới đó.
    queryParams: { returnUrl: state.url },
  });
};

@Component({
  selector: 'app-login-page',
  template: `
    <h4>Trang đăng nhập</h4>
    <p>
      Đăng nhập xong bạn sẽ tới
      <code data-testid="return-url">{{ returnUrl() }}</code>
    </p>
    <button type="button" (click)="logIn()">Đăng nhập</button>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginPage {
  private readonly session = inject(Session);
  private readonly router = inject(Router);

  // Không đọc snapshot một lần ở đây: khi chỉ có query param đổi, router
  // dùng lại component này, nên giá trị đọc lúc đầu sẽ cũ.
  private readonly query = toSignal(inject(ActivatedRoute).queryParamMap, {
    requireSync: true,
  });
  protected readonly returnUrl = computed(
    () => this.query().get('returnUrl') ?? LESSON_URL,
  );

  protected logIn(): void {
    this.session.logIn();
    this.router.navigateByUrl(this.returnUrl());
  }
}

@Component({
  selector: 'app-reports-page',
  template: `
    <h4>Trang báo cáo</h4>
    <p>Bạn thấy trang này vì guard đã cho vào.</p>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReportsPage {}

export const routes: Routes = [
  { path: 'login', component: LoginPage },
  { path: 'reports', component: ReportsPage, canActivate: [authGuard] },
];

@Component({
  selector: 'app-guard-interceptor-lesson',
  imports: [RouterLink, RouterOutlet],
  template: `
    <h3>Guard</h3>
    <p>
      Bạn {{ session.token() ? 'đã đăng nhập' : 'chưa đăng nhập' }}. Trang báo
      cáo chỉ dành cho người đã đăng nhập.
    </p>
    <ul>
      <li><a routerLink="reports">Mở trang báo cáo</a></li>
      <li><a routerLink="login">Mở trang đăng nhập</a></li>
    </ul>
    <button type="button" (click)="logOut()">Đăng xuất</button>
    <section class="outlet" aria-label="Trang con">
      <router-outlet />
    </section>

    <h3>Interceptor</h3>
    <button type="button" (click)="call('api-demo/ban-phim.json')">
      Gọi file có thật
    </button>
    <button type="button" (click)="call('api-demo/khong-co.json')">
      Gọi file không có
    </button>
    <p role="status" data-testid="result">{{ result() }}</p>

    <h4>Các request đã được ghi lại</h4>
    <ol data-testid="log">
      @for (line of log.lines(); track $index) {
        <li>
          {{ line.method }} {{ line.url }}: {{ line.status }},
          {{ line.hasToken ? 'có token' : 'không có token' }}
        </li>
      } @empty {
        <li>Chưa có request nào.</li>
      }
    </ol>
    <p>
      Interceptor chạy cho mọi request của app. Mở bài 8 rồi quay lại, bạn sẽ
      thấy cả request của bài đó.
    </p>

    <h3>Ở Angular 13</h3>
    <ul>
      <li>
        Guard là một class có <code>CanActivate</code>. Giờ là một hàm kiểu
        <code>CanActivateFn</code>.
      </li>
      <li>
        Interceptor là một class có <code>HttpInterceptor</code>, đăng ký bằng
        <code>HTTP_INTERCEPTORS</code> với <code>multi: true</code>. Giờ là một
        hàm, đưa vào <code>withInterceptors()</code> trong
        <code>app.config.ts</code>.
      </li>
    </ul>
  `,
  styles: `
    .outlet {
      border: 1px solid var(--line);
      border-radius: 6px;
      margin: 8px 0;
      min-height: 48px;
      padding: 0 16px;
    }

    li {
      overflow-wrap: anywhere;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GuardInterceptorLesson {
  protected readonly session = inject(Session);
  protected readonly log = inject(RequestLog);
  private readonly router = inject(Router);
  private readonly http = inject(HttpClient);

  protected readonly result = signal('Chưa gọi.');

  protected logOut(): void {
    this.session.logOut();
    // Guard chỉ chạy khi chuyển trang. Thiếu dòng này thì người dùng đã
    // đăng xuất vẫn ở lại trang báo cáo.
    this.router.navigate([LESSON_URL, 'login']);
  }

  // Ở đây không có gì về token hay ghi log: interceptor làm hai việc đó.
  protected call(url: string): void {
    this.http.get<unknown[]>(url).subscribe({
      next: (products) =>
        this.result.set(`Nơi gọi nhận được ${products.length} sản phẩm.`),
      error: (error: HttpErrorResponse) =>
        this.result.set(`Nơi gọi nhận được lỗi ${error.status}.`),
    });
  }
}
