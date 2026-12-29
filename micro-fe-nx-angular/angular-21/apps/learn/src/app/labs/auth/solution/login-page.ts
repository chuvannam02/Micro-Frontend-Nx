import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from '@angular/core';
import {
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { DemoAccounts } from '../demo-accounts';
import { AuthStore } from './auth-store';
import { landingPage } from './guards';

@Component({
  selector: 'app-login-page',
  imports: [DemoAccounts, ReactiveFormsModule],
  template: `
    <h3>Đăng nhập</h3>
    <form [formGroup]="form" (ngSubmit)="logIn()">
      <label>
        Email
        <input type="email" formControlName="email" autocomplete="username" />
      </label>
      <label>
        Mật khẩu
        <input
          type="password"
          formControlName="password"
          autocomplete="current-password"
        />
      </label>
      @if (message()) {
        <p class="error" role="alert">{{ message() }}</p>
      }
      <button type="submit" [disabled]="waiting()">Đăng nhập</button>
    </form>
    <app-demo-accounts (pick)="form.setValue($event)" />
  `,
  styles: `
    form {
      max-width: 320px;
    }

    input {
      box-sizing: border-box;
      display: block;
      margin-right: 0;
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginPage {
  private readonly store = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', Validators.required],
    password: ['', Validators.required],
  });
  protected readonly message = signal('');
  protected readonly waiting = signal(false);

  protected logIn(): void {
    if (this.form.invalid) {
      this.message.set('Hãy nhập email và mật khẩu.');
      return;
    }
    this.message.set('');
    this.waiting.set(true);
    this.store
      .login(this.form.getRawValue())
      .pipe(finalize(() => this.waiting.set(false)))
      .subscribe({
        next: () =>
          this.router.navigateByUrl(
            landingPage(this.route.snapshot, this.router),
          ),
        error: ({ status }: HttpErrorResponse) =>
          this.message.set(
            status === 401
              ? 'Email hoặc mật khẩu không đúng.'
              : 'Không đăng nhập được. Hãy thử lại sau.',
          ),
      });
  }
}
