import { InjectionToken, Signal, Type } from '@angular/core';

export type Author = 'me' | 'support';

/** Một tin nhắn đã lưu trên server. */
export interface ChatMessage {
  /** Server đặt. Tin lưu sau có `id` lớn hơn. */
  id: number;
  /** Người gửi tự đặt, mỗi tin một mã riêng, có trước khi server biết tới tin. */
  clientId: string;
  author: Author;
  text: string;
  /** Mili giây, giống `Date.now()`. */
  time: number;
}

/** Những gì server gửi xuống. */
export type ServerEvent =
  /** Các tin đã lưu: câu trả lời cho `load`, hoặc tin cũ được nạp thêm. */
  | { type: 'history'; messages: ChatMessage[] }
  /** Một tin vừa được lưu, của nhân viên hoặc của chính bạn. Có thể tới hai lần. */
  | { type: 'message'; message: ChatMessage }
  /** Server đã lưu tin của bạn có `clientId` này. */
  | { type: 'ack'; clientId: string; id: number; time: number }
  /** Nhân viên đang nhập. Lặp lại vài giây một lần, không có sự kiện báo dừng. */
  | { type: 'typing' };

/** Những gì trình duyệt gửi lên. */
export type ClientCommand =
  /** Xin các tin có `id` lớn hơn `afterId`. Sau lệnh này server mới gửi tin mới. */
  | { type: 'load'; afterId: number }
  /** Gửi một tin. Gửi lại với `clientId` cũ thì server không lưu thêm tin nào. */
  | { type: 'send'; clientId: string; text: string };

/**
 * Phần của `WebSocket` mà lab này dùng, nên `new WebSocket(url)` cũng gán vào
 * đây được. Kết nối hỏng thì `WebSocket` luôn phát `close`, nghe `onclose` là đủ.
 */
export interface ChatSocket {
  onopen: ((event: Event) => void) | null;
  onmessage: ((event: MessageEvent<string>) => void) | null;
  onclose: ((event: CloseEvent) => void) | null;
  /** Ném lỗi nếu kết nối chưa mở xong. Đã đóng thì bỏ dữ liệu mà không báo gì. */
  send(data: string): void;
  close(): void;
}

/**
 * Hàm mở một kết nối mới. Khi có server thật, chỉ cần đổi provider:
 * `{ provide: OPEN_SOCKET, useValue: () => new WebSocket('wss://...') }`
 */
export const OPEN_SOCKET = new InjectionToken<() => ChatSocket>('OPEN_SOCKET');

/** Chờ `ack` bao lâu thì coi là chưa gửi được (ms). */
export const ACK_TIMEOUT = 5_000;
/** Bao lâu không có `typing` mới thì coi là nhân viên đã ngừng nhập (ms). */
export const TYPING_TIMEOUT = 3_000;
/** Chờ lâu nhất giữa hai lần kết nối lại (ms). */
export const MAX_RETRY_DELAY = 30_000;
/** Cách cuối danh sách tới chừng này vẫn tính là đang ở cuối (px). */
export const NEAR_END = 40;

export type SendStatus = 'sending' | 'sent' | 'failed';

/** Một dòng trên màn hình: tin server đã lưu, hoặc tin của bạn còn đang chờ. */
export interface ChatLine {
  clientId: string;
  author: Author;
  text: string;
  time: number;
  status: SendStatus;
}

/** `connecting` chỉ dùng cho lần đầu. Mất kết nối thì là `lost` tới khi nối lại được. */
export type ConnectionStatus = 'connecting' | 'open' | 'lost';

/** Kho dữ liệu của khung chat. Giao diện chỉ đọc các signal và gọi các hàm này. */
export interface ChatStoreContract {
  /** Chặng 1. Các dòng theo đúng thứ tự trên màn hình. */
  readonly lines: Signal<readonly ChatLine[]>;
  /** Chặng 3. Người dùng có đang thấy tin mới nhất không. */
  readonly following: Signal<boolean>;
  /** Chặng 3. Số tin của nhân viên tới từ lúc `following` thành `false`. */
  readonly unread: Signal<number>;
  /** Chặng 4. */
  readonly connection: Signal<ConnectionStatus>;
  /** Chặng 5. */
  readonly supportTyping: Signal<boolean>;

  /** Chặng 1. */
  send(text: string): void;
  /** Chặng 2. */
  resend(clientId: string): void;
  /** Chặng 3. Giao diện báo người dùng có đang thấy tin mới nhất không. */
  follow(on: boolean): void;
}

/** Những gì `solution/index.ts` và `my-work/index.ts` phải export. */
export interface ChatWork {
  /** Cả trang của lab: khung "Server giả" và khung chat. */
  Chat: Type<unknown>;
}
