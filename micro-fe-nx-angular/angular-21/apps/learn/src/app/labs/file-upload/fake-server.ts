import {
  HttpErrorResponse,
  HttpEvent,
  HttpEventType,
  HttpInterceptorFn,
  HttpRequest,
  HttpResponse,
} from '@angular/common/http';
import { Injectable, inject, signal, untracked } from '@angular/core';
import {
  Observable,
  concat,
  defer,
  filter,
  finalize,
  interval,
  map,
  of,
  take,
  timer,
} from 'rxjs';
import { UPLOAD_URL } from './types';

/** Khoảng cách giữa hai lần báo tiến độ. */
const TICK = 100;

/** Nhận một file mất 2 giây, cộng thêm 1 giây cho mỗi MB. */
const duration = (size: number) => 2000 + (size / 1024 / 1024) * 1000;

/** `FormData` thêm vài dòng quanh file, nên request luôn nặng hơn file một chút. */
const FORM_EXTRA = 200;

/** Đóng vai server nhận file. File này có sẵn, bạn không cần sửa. */
@Injectable({ providedIn: 'root' })
export class UploadServer {
  private readonly count = signal(0);
  /** Số file đang nhận ngay lúc này. */
  readonly receiving = this.count.asReadonly();
  /** Đang bật thì file gửi tới sẽ bị từ chối. File đang nhận dở không bị ảnh hưởng. */
  readonly refusing = signal(false);
  private lastId = 0;

  receive(request: HttpRequest<unknown>): Observable<HttpEvent<unknown>> {
    const { body, reportProgress, url } = request;
    const file = body instanceof FormData ? body.get('file') : null;
    const size = file instanceof File ? file.size : 0;
    const total = size + FORM_EXTRA;
    const steps = Math.ceil(duration(size) / TICK);
    const status = !(file instanceof File)
      ? 400
      : untracked(this.refusing)
        ? 503
        : 201;

    const progress = interval(TICK).pipe(
      // Từ chối thì không cần nhận hết file.
      take(status === 201 ? steps : 8),
      filter(() => reportProgress),
      map((step): HttpEvent<unknown> => {
        const loaded = Math.round((total * (step + 1)) / steps);
        return { type: HttpEventType.UploadProgress, loaded, total };
      }),
    );
    const answer = timer(TICK * 3).pipe(
      map(() => {
        if (status !== 201) throw new HttpErrorResponse({ status, url });
        const id = `file-${++this.lastId}`;
        return new HttpResponse({ status, url, body: { id } });
      }),
    );

    return defer(() => {
      this.count.update((count) => count + 1);
      return concat(
        of({ type: HttpEventType.Sent } as const),
        progress,
        answer,
      );
    }).pipe(
      // Chạy khi trả lời xong, khi từ chối, và cả khi request bị huỷ giữa chừng.
      finalize(() => this.count.update((count) => count - 1)),
    );
  }
}

/** Giao `POST /api/files` cho server giả. Request khác được cho đi tiếp. */
export const fakeUploadServer: HttpInterceptorFn = (request, next) =>
  request.method === 'POST' && request.url === UPLOAD_URL
    ? inject(UploadServer).receive(request)
    : next(request);
