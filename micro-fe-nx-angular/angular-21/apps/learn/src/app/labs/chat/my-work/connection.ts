import { Injectable } from '@angular/core';

/** Kết nối tới server. Dùng từ chặng 1. */
@Injectable()
export class Connection {
  send(): void {
    throw new Error('Chặng 1 chưa làm');
  }
}
