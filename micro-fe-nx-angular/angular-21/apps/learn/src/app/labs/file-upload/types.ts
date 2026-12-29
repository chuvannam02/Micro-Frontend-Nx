import { InjectionToken, Signal } from '@angular/core';
import { Routes } from '@angular/router';

/** Gửi từng file tới đây bằng `POST`. Body là `FormData`, file ở field `file`. */
export const UPLOAD_URL = '/api/files';

/** Các loại file được nhận, viết như trong `File.type`. */
export const ACCEPTED_TYPES: readonly string[] = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
];

/** Mỗi file nặng nhất 5 MB. */
export const MAX_SIZE = 5 * 1024 * 1024;

/** Số file được gửi cùng lúc, dùng từ chặng 4. */
export const MAX_PARALLEL = 2;

/** Lý do một file bị từ chối. */
export const REASONS = {
  type: 'không phải JPEG, PNG, WebP hoặc PDF',
  size: 'nặng hơn 5 MB',
  duplicate: 'đã có trong danh sách',
};

/** Một file bị từ chối. */
export interface RefusedFile {
  readonly name: string;
  /** Một câu trong `REASONS`. */
  readonly reason: string;
}

export type UploadStatus =
  | 'new'
  | 'uploading'
  | 'done'
  | 'error'
  | 'cancelled'
  | 'waiting';

/** Chữ hiện cho người dùng ở từng trạng thái. */
export const STATUS_LABEL: Record<UploadStatus, string> = {
  /** Đã chọn, nhưng chưa bấm `Tải lên`. */
  new: 'Chưa tải',
  uploading: 'Đang tải',
  done: 'Xong',
  error: 'Lỗi',
  /** Chặng 3. */
  cancelled: 'Đã huỷ',
  /** Chặng 4. Đã bấm `Tải lên`, đang xếp hàng tới lượt. */
  waiting: 'Đang chờ',
};

/** Một file trong danh sách. */
export interface UploadItem {
  readonly id: number;
  readonly file: File;
  readonly status: UploadStatus;
  /** Số byte của file đã gửi, từ 0 tới `file.size`. */
  readonly sent: number;
}

/** Nơi duy nhất giữ danh sách file và gửi request. */
export interface UploadStoreContract {
  /** Các file trong danh sách, theo thứ tự thêm vào. */
  readonly items: Signal<readonly UploadItem[]>;
  /** Các file bị từ chối ở lần thêm gần nhất. */
  readonly refused: Signal<readonly RefusedFile[]>;
  /** Có file đang tải hoặc đang xếp hàng hay không. */
  readonly busy: Signal<boolean>;
  /** Chặng 4. Tổng của mọi file trong danh sách, tính bằng byte. */
  readonly total: Signal<{ sent: number; size: number }>;

  /** Chặng 1. Thêm các file hợp lệ, ghi lại các file bị từ chối. */
  add(files: readonly File[]): void;
  /** Chặng 1. Bỏ một file khỏi danh sách. */
  remove(id: number): void;
  /** Chặng 2. Gửi mọi file `Chưa tải`. */
  start(): void;
  /** Chặng 3. Dừng gửi một file. */
  cancel(id: number): void;
  /** Chặng 3. Gửi lại một file `Lỗi` hoặc `Đã huỷ`. */
  retry(id: number): void;
}

/** Hỏi người dùng một câu có hoặc không. Test thay token này để tự trả lời. */
export const CONFIRM = new InjectionToken<(message: string) => boolean>(
  'CONFIRM',
  { factory: () => (message) => window.confirm(message) },
);

/** Những gì `solution/index.ts` và `my-work/index.ts` phải export. */
export interface FileUploadWork {
  routes: Routes;
}
