import { Pipe, PipeTransform } from '@angular/core';

/** Chặng 1. Đổi số byte thành chữ dễ đọc. Chưa có template nào dùng. */
@Pipe({ name: 'fileSize' })
export class FileSizePipe implements PipeTransform {
  transform(): string {
    throw new Error('Chặng 1 chưa làm');
  }
}
