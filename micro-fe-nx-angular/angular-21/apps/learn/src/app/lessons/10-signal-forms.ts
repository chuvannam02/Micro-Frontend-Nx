import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  FormField,
  FormRoot,
  email,
  form,
  minLength,
  required,
  validate,
} from '@angular/forms/signals';

@Component({
  selector: 'app-signal-forms-lesson',
  imports: [FormField, FormRoot],
  template: `
    <form [formRoot]="register">
      <label>
        Email
        <input type="email" [formField]="register.email" />
      </label>
      @if (register.email().touched()) {
        @for (error of register.email().errors(); track error.kind) {
          <p class="error">{{ error.message }}</p>
        }
      }

      <label>
        Mật khẩu
        <input type="password" [formField]="register.password" />
      </label>
      @if (register.password().touched()) {
        @for (error of register.password().errors(); track error.kind) {
          <p class="error">{{ error.message }}</p>
        }
      }

      <label>
        Nhập lại mật khẩu
        <input type="password" [formField]="register.confirm" />
      </label>
      @if (register.confirm().touched()) {
        @for (error of register.confirm().errors(); track error.kind) {
          <p class="error">{{ error.message }}</p>
        }
      }

      <button type="submit" [disabled]="register().submitting()">
        Đăng ký
      </button>
    </form>
    <p data-testid="result">{{ result() }}</p>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SignalFormsLesson {
  protected readonly result = signal('Chưa gửi');

  // Dữ liệu của form nằm trong một signal bình thường.
  protected readonly account = signal({ email: '', password: '', confirm: '' });

  protected readonly register = form(
    this.account,
    (path) => {
      required(path.email, { message: 'Hãy nhập email.' });
      email(path.email, { message: 'Email chưa đúng.' });
      // minLength bỏ qua ô trống, nên vẫn cần required.
      required(path.password, { message: 'Hãy nhập mật khẩu.' });
      minLength(path.password, 8, { message: 'Mật khẩu cần ít nhất 8 ký tự.' });
      // Kiểm tra chéo giữa hai ô.
      validate(path.confirm, ({ value, valueOf }) =>
        value() === valueOf(path.password)
          ? undefined
          : { kind: 'mismatch', message: 'Hai mật khẩu chưa khớp.' },
      );
    },
    {
      submission: {
        // Chỉ chạy khi form hợp lệ. Nếu chưa, mọi ô được đánh dấu touched để hiện lỗi.
        action: async () => {
          this.result.set(`Đã đăng ký ${this.account().email}`);
          return undefined; // hoặc trả về lỗi từ server
        },
      },
    },
  );
}
