import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  inject,
  viewChild,
} from '@angular/core';
import { NEAR_END, SendStatus } from '../types';
import { ChatStore } from './chat.store';

/** Danh sách tin, và việc giữ cho nó đứng đúng chỗ khi có tin mới. */
@Component({
  selector: 'app-message-list',
  imports: [DatePipe],
  template: `
    <div
      #scroller
      class="scroller"
      role="log"
      aria-label="Tin nhắn"
      tabindex="0"
      data-testid="messages"
      (scroll)="onScroll()"
    >
      <ol>
        <!-- clientId có từ lúc gửi và không đổi, nên dòng cũ không bị tạo lại. -->
        @for (line of store.lines(); track line.clientId) {
          <li data-testid="message" [class.mine]="line.author === 'me'">
            <span class="info">
              {{ line.author === 'me' ? 'Bạn' : 'Nhân viên' }}
              <time>{{ line.time | date: 'HH:mm' }}</time>
            </span>
            <p>{{ line.text }}</p>
            @if (line.author === 'me') {
              <span class="info" [class.error]="line.status === 'failed'">
                {{ statusText[line.status] }}
              </span>
              @if (line.status === 'failed') {
                <button type="button" (click)="resend(line.clientId)">
                  Gửi lại
                </button>
              }
            }
          </li>
        }
      </ol>
    </div>
    @if (store.unread(); as unread) {
      <button type="button" class="new" (click)="goToEnd()">
        {{ unread }} tin mới
      </button>
    }
  `,
  styles: `
    :host {
      display: flex;
      flex: 1;
      min-height: 0;
      position: relative;
    }

    .scroller {
      flex: 1;
      overflow-y: auto;
      overscroll-behavior: contain;
      padding: 8px 12px;
    }

    ol {
      display: flex;
      flex-direction: column;
      gap: 12px;
      list-style: none;
      margin: 0;
      padding: 0;
    }

    li {
      align-self: flex-start;
      max-width: 85%;
    }

    .mine {
      align-self: flex-end;
      text-align: right;
    }

    p {
      background: light-dark(#eceef1, #2f323a);
      border-radius: 12px;
      margin: 2px 0;
      overflow-wrap: anywhere;
      padding: 6px 12px;
      text-align: left;
      white-space: pre-wrap;
    }

    .mine p {
      background: light-dark(#dbe7fd, #26406e);
    }

    .info {
      font-size: 0.8rem;
    }

    .info:not(.error) {
      color: var(--muted);
    }

    .new {
      bottom: 8px;
      left: 50%;
      margin: 0;
      position: absolute;
      transform: translateX(-50%);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MessageList {
  protected readonly store = inject(ChatStore);
  protected readonly statusText: Record<SendStatus, string> = {
    sending: 'Đang gửi',
    sent: 'Đã gửi',
    failed: 'Chưa gửi được',
  };

  private readonly scroller =
    viewChild.required<ElementRef<HTMLElement>>('scroller');

  constructor() {
    afterRenderEffect({
      // Tin mới đã nằm trong DOM, nên chiều cao đo được có tính cả tin đó.
      earlyRead: () => {
        this.store.lines();
        return this.store.following()
          ? this.scroller().nativeElement.scrollHeight
          : null;
      },
      write: (height) => {
        const end = height();
        if (end !== null) this.scroller().nativeElement.scrollTop = end;
      },
    });
  }

  /**
   * Nhớ sẵn người dùng có đang ở cuối không. Chờ tới khi có tin mới rồi mới đo
   * thì muộn: lúc đó tin mới đã đẩy cuối danh sách xuống dưới.
   */
  protected onScroll(): void {
    const { scrollHeight, scrollTop, clientHeight } =
      this.scroller().nativeElement;
    this.store.follow(scrollHeight - scrollTop - clientHeight <= NEAR_END);
  }

  protected goToEnd(): void {
    this.store.follow(true);
    this.focusList();
  }

  protected resend(clientId: string): void {
    this.store.resend(clientId);
    this.focusList();
  }

  /** Nút vừa bấm sắp biến mất. Đưa focus về danh sách để nó không bị mất theo. */
  private focusList(): void {
    this.scroller().nativeElement.focus({ preventScroll: true });
  }
}
