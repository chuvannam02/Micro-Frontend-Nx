import { Injectable, inject, signal } from '@angular/core';
import { Observable, retry, timer } from 'rxjs';
import {
  ChatSocket,
  ClientCommand,
  ConnectionStatus,
  MAX_RETRY_DELAY,
  OPEN_SOCKET,
  ServerEvent,
} from '../types';

/** Giữ kết nối tới server. Mất kết nối thì tự nối lại, mỗi lần chờ lâu hơn. */
@Injectable()
export class Connection {
  private readonly openSocket = inject(OPEN_SOCKET);
  private readonly _status = signal<ConnectionStatus>('connecting');
  /** Chỉ có giá trị khi kết nối đang mở. */
  private socket: ChatSocket | null = null;

  readonly status = this._status.asReadonly();

  /**
   * Mọi sự kiện của server, cộng thêm `open` mỗi lần nối được. Subscribe thì mở
   * kết nối. Unsubscribe thì đóng, và dừng cả việc chờ nối lại.
   */
  readonly events = new Observable<ServerEvent | { type: 'open' }>(
    (subscriber) => {
      const socket = this.openSocket();
      socket.onopen = () => {
        this.socket = socket;
        this._status.set('open');
        subscriber.next({ type: 'open' });
      };
      socket.onmessage = (event) => subscriber.next(JSON.parse(event.data));
      socket.onclose = () => {
        this._status.set('lost');
        subscriber.error(new Error('Mất kết nối'));
      };
      return () => {
        this.socket = null;
        socket.onclose = null;
        socket.close();
      };
    },
  ).pipe(
    retry({
      // 1, 2, 4, 8... giây. Nối được thì lần sau đếm lại từ 1.
      delay: (_error, attempt) =>
        timer(Math.min(1_000 * 2 ** (attempt - 1), MAX_RETRY_DELAY)),
      resetOnSuccess: true,
    }),
  );

  /** Chưa có kết nối thì bỏ qua. Store gửi lại các tin còn chờ khi có `open`. */
  send(command: ClientCommand): void {
    this.socket?.send(JSON.stringify(command));
  }
}
