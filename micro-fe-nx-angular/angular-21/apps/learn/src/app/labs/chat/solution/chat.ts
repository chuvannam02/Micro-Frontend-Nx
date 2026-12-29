import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from '@angular/core';
import { ServerPanel } from '../server-panel';
import { ConnectionStatus } from '../types';
import { ChatStore } from './chat.store';
import { Composer } from './composer';
import { Connection } from './connection';
import { MessageList } from './message-list';

/** Khung chat, mở ra hoặc thu nhỏ được. */
@Component({
  selector: 'app-chat',
  imports: [Composer, MessageList, ServerPanel],
  providers: [ChatStore, Connection],
  template: `
    <app-server-panel />

    <section [class.open]="open()" aria-label="Chat với nhân viên">
      <header>
        @if (open()) {
          <h3>Hỗ trợ khách hàng</h3>
        }
        <!-- Vẫn là một nút khi mở và khi thu nhỏ, nên bấm xong focus còn nguyên. -->
        <button type="button" (click)="toggle()">
          @if (open()) {
            Thu nhỏ
          } @else {
            Mở chat
            @if (store.unread(); as unread) {
              <strong>({{ unread }} tin chưa đọc)</strong>
            }
          }
        </button>
      </header>
      @if (open()) {
        <!-- Hai dòng role="status" luôn có chỗ, nên đổi chữ không đẩy danh sách. -->
        <p role="status" [class.lost]="store.connection() === 'lost'">
          {{ connectionText[store.connection()] }}
        </p>
        <app-message-list />
        <p role="status">
          {{ store.supportTyping() ? 'Nhân viên đang nhập' : '' }}
        </p>
        <app-composer [(draft)]="draft" (send)="store.send($event)" />
      }
    </section>
  `,
  styles: `
    section.open {
      border: 1px solid var(--line);
      border-radius: 12px;
      display: flex;
      flex-direction: column;
      height: min(560px, 90svh);
      max-width: 440px;
    }

    header {
      align-items: center;
      display: flex;
      justify-content: space-between;
      padding: 8px 12px 4px;
    }

    h3,
    header button {
      margin: 0;
    }

    [role='status'] {
      box-sizing: border-box;
      color: var(--muted);
      font-size: 0.85rem;
      line-height: 1.5;
      margin: 0;
      min-height: calc(1.5em + 4px);
      padding: 2px 12px;
    }

    .lost {
      background: var(--warn);
      color: inherit;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Chat {
  protected readonly store = inject(ChatStore);
  protected readonly open = signal(true);
  /** Nằm ở đây vì ô soạn tin bị huỷ khi thu nhỏ. */
  protected readonly draft = signal('');
  protected readonly connectionText: Record<ConnectionStatus, string> = {
    connecting: 'Đang kết nối',
    open: 'Đã kết nối',
    lost: 'Mất kết nối, đang thử kết nối lại',
  };

  protected toggle(): void {
    this.open.update((open) => !open);
    this.store.follow(this.open());
  }
}
