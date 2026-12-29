import { Injectable, signal } from '@angular/core';
import { RefusedFile, UploadItem, UploadStoreContract } from '../types';

/** Chưa có `providers` nào khai báo class này. Xem mục Quy ước của đề bài. */
@Injectable()
export class UploadStore implements UploadStoreContract {
  readonly items = signal<readonly UploadItem[]>([]);
  readonly refused = signal<readonly RefusedFile[]>([]);
  readonly busy = signal(false);
  readonly total = signal({ sent: 0, size: 0 });

  add(): void {
    throw new Error('Chặng 1 chưa làm');
  }

  remove(): void {
    throw new Error('Chặng 1 chưa làm');
  }

  start(): void {
    throw new Error('Chặng 2 chưa làm');
  }

  cancel(): void {
    throw new Error('Chặng 3 chưa làm');
  }

  retry(): void {
    throw new Error('Chặng 3 chưa làm');
  }
}
