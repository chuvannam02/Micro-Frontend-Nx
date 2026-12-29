import { Pipe, PipeTransform } from '@angular/core';

const MB_FORMAT = new Intl.NumberFormat('vi', { maximumFractionDigits: 1 });

/** Đổi số byte thành chữ dễ đọc: `200 KB`, `1,5 MB`. */
@Pipe({ name: 'fileSize' })
export class FileSizePipe implements PipeTransform {
  transform(bytes: number): string {
    // Làm tròn lên, để file vài byte không thành 0 KB.
    const kb = Math.ceil(bytes / 1024);
    return kb < 1024 ? `${kb} KB` : `${MB_FORMAT.format(kb / 1024)} MB`;
  }
}
