import { Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  Subject,
  debounceTime,
  groupBy,
  map,
  mergeMap,
  of,
  startWith,
  switchMap,
  timer,
} from 'rxjs';
import {
  ACK_TIMEOUT,
  ChatLine,
  ChatMessage,
  ChatStoreContract,
  ServerEvent,
  TYPING_TIMEOUT,
} from '../types';
import { Connection } from './connection';

/** Không có `providedIn: 'root'`: store phải mất cùng component thì kết nối mới đóng. */
@Injectable()
export class ChatStore implements ChatStoreContract {
  private readonly server = inject(Connection);

  /** Tin server đã lưu, xếp theo `id`. */
  private readonly saved = signal<readonly ChatMessage[]>([]);
  /** Tin của bạn mà server chưa xác nhận. */
  private readonly outbox = signal<readonly ChatLine[]>([]);
  private readonly lastId = computed(() => this.saved().at(-1)?.id ?? 0);
  /** `id` cuối cùng đã thấy. `null` khi đang ở cuối danh sách, tức là thấy hết. */
  private readonly seenUpTo = signal<number | null>(null);

  private readonly sent = new Subject<string>();
  private readonly typing = new Subject<boolean>();

  readonly lines = computed<readonly ChatLine[]>(() => [
    ...this.saved().map((message) => ({ ...message, status: 'sent' as const })),
    ...this.outbox(),
  ]);
  readonly connection = this.server.status;
  readonly following = computed(() => this.seenUpTo() === null);
  readonly unread = computed(() => {
    const seen = this.seenUpTo() ?? Infinity;
    return this.saved().filter(
      (message) => message.author === 'support' && message.id > seen,
    ).length;
  });
  readonly supportTyping = toSignal(
    this.typing.pipe(
      // Có dấu hiệu mới thì switchMap bỏ lần chờ cũ và đếm lại.
      switchMap((typing) =>
        typing
          ? timer(TYPING_TIMEOUT).pipe(
              map(() => false),
              startWith(true),
            )
          : of(false),
      ),
    ),
    { initialValue: false },
  );

  constructor() {
    this.server.events
      .pipe(takeUntilDestroyed())
      .subscribe((event) => this.receive(event));

    // Mỗi tin một đồng hồ riêng. Gửi lại tin nào thì đồng hồ của tin đó đếm lại.
    this.sent
      .pipe(
        groupBy((clientId) => clientId),
        mergeMap((attempts) => attempts.pipe(debounceTime(ACK_TIMEOUT))),
        takeUntilDestroyed(),
      )
      .subscribe((clientId) => this.mark(clientId, 'failed'));
  }

  send(text: string): void {
    const line: ChatLine = {
      clientId: crypto.randomUUID(), // chỉ có ở https và localhost
      author: 'me',
      text,
      time: Date.now(),
      status: 'sending',
    };
    this.outbox.update((outbox) => [...outbox, line]);
    this.deliver(line);
    this.follow(true);
  }

  resend(clientId: string): void {
    const line = this.outbox().find((item) => item.clientId === clientId);
    if (!line) return;
    this.mark(clientId, 'sending');
    this.deliver(line);
  }

  follow(on: boolean): void {
    // Đã rời cuối danh sách từ trước thì giữ mốc cũ.
    this.seenUpTo.update((seen) => (on ? null : (seen ?? this.lastId())));
  }

  private receive(event: ServerEvent | { type: 'open' }): void {
    switch (event.type) {
      case 'open':
        // `load` đi trước, để các tin bị lỡ tới trước `ack` của tin gửi lại.
        this.server.send({ type: 'load', afterId: this.lastId() });
        this.outbox()
          .filter((line) => line.status === 'sending')
          .forEach((line) => this.deliver(line));
        break;
      case 'history':
        this.save(event.messages);
        break;
      case 'message':
        this.save([event.message]);
        if (event.message.author === 'support') this.typing.next(false);
        break;
      case 'ack': {
        const { clientId, id, time } = event;
        const line = this.outbox().find((item) => item.clientId === clientId);
        if (line) {
          this.save([{ id, clientId, author: 'me', text: line.text, time }]);
        }
        break;
      }
      case 'typing':
        this.typing.next(true);
        break;
    }
  }

  /** Gộp theo `clientId`, nên một tin tới nhiều lần vẫn là một dòng. */
  private save(messages: readonly ChatMessage[]): void {
    const byClientId = new Map(
      [...this.saved(), ...messages].map((item) => [item.clientId, item]),
    );
    this.saved.set([...byClientId.values()].sort((a, b) => a.id - b.id));
    this.outbox.update((outbox) =>
      outbox.filter((line) => !byClientId.has(line.clientId)),
    );
  }

  /** Gửi một tin trong `outbox` và bắt đầu chờ `ack`. */
  private deliver({ clientId, text }: ChatLine): void {
    this.server.send({ type: 'send', clientId, text });
    this.sent.next(clientId);
  }

  private mark(clientId: string, status: ChatLine['status']): void {
    this.outbox.update((outbox) =>
      outbox.map((line) =>
        line.clientId === clientId ? { ...line, status } : line,
      ),
    );
  }
}
