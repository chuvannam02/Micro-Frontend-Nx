import { HttpClient, HttpEventType } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  EMPTY,
  Observable,
  Subject,
  catchError,
  filter,
  mergeMap,
  takeUntil,
  tap,
} from 'rxjs';
import {
  MAX_PARALLEL,
  RefusedFile,
  UPLOAD_URL,
  UploadItem,
  UploadStoreContract,
} from '../types';
import { reasonToRefuse } from './reason-to-refuse';

@Injectable()
export class UploadStore implements UploadStoreContract {
  private readonly http = inject(HttpClient);

  private readonly _items = signal<readonly UploadItem[]>([]);
  private readonly _refused = signal<readonly RefusedFile[]>([]);
  private lastId = 0;

  readonly items = this._items.asReadonly();
  readonly refused = this._refused.asReadonly();
  readonly busy = computed(() =>
    this._items().some(
      ({ status }) => status === 'uploading' || status === 'waiting',
    ),
  );
  readonly total = computed(() => ({
    sent: this._items().reduce((sum, item) => sum + item.sent, 0),
    size: this._items().reduce((sum, item) => sum + item.file.size, 0),
  }));

  /** Các file cần gửi, theo thứ tự xếp hàng. */
  private readonly queue = new Subject<UploadItem>();
  /** `id` của file vừa bị huỷ hoặc bị xoá. */
  private readonly stopped = new Subject<number>();

  constructor() {
    this.queue
      .pipe(
        // Mỗi lúc chỉ chạy MAX_PARALLEL request, phần còn lại mergeMap giữ trong hàng.
        mergeMap((item) => this.send(item), MAX_PARALLEL),
        // Rời trang thì dừng mọi request đang chạy và bỏ cả hàng đợi.
        takeUntilDestroyed(),
      )
      .subscribe();
  }

  add(files: readonly File[]): void {
    const refused: RefusedFile[] = [];
    for (const file of files) {
      const reason = reasonToRefuse(file, this._items());
      if (reason) {
        refused.push({ name: file.name, reason });
      } else {
        const id = ++this.lastId;
        const item: UploadItem = { id, file, status: 'new', sent: 0 };
        this._items.update((items) => [...items, item]);
      }
    }
    this._refused.set(refused);
  }

  remove(id: number): void {
    this._items.update((items) => items.filter((item) => item.id !== id));
    this.stopped.next(id);
  }

  start(): void {
    for (const { id, status } of this._items()) {
      if (status === 'new') this.enqueue(id);
    }
  }

  cancel(id: number): void {
    this.patch(id, { status: 'cancelled', sent: 0 });
    this.stopped.next(id);
  }

  retry(id: number): void {
    this.enqueue(id);
  }

  private enqueue(id: number): void {
    this.patch(id, { status: 'waiting', sent: 0 });
    const item = this._items().find((item) => item.id === id);
    if (item) this.queue.next(item);
  }

  private send(item: UploadItem): Observable<unknown> {
    // Danh sách không còn đúng đối tượng này nữa: trong lúc chờ, file đã bị huỷ,
    // bị xoá, hoặc bị huỷ rồi xếp hàng lại ở lượt khác.
    if (!this._items().includes(item)) return EMPTY;

    const { id, file } = item;
    const body = new FormData();
    body.append('file', file);
    this.patch(id, { status: 'uploading' });

    return this.http
      .post(UPLOAD_URL, body, { reportProgress: true, observe: 'events' })
      .pipe(
        tap((event) => {
          if (event.type === HttpEventType.UploadProgress && event.total) {
            // `total` tính cả phần khung của FormData, nên đổi về số byte của file.
            const sent = Math.round((event.loaded / event.total) * file.size);
            this.patch(id, { sent });
          } else if (event.type === HttpEventType.Response) {
            this.patch(id, { status: 'done', sent: file.size });
          }
        }),
        // Bắt lỗi ngay ở request này. Để lọt ra ngoài thì cả hàng đợi dừng theo.
        catchError(() => {
          this.patch(id, { status: 'error', sent: 0 });
          return EMPTY;
        }),
        takeUntil(this.stopped.pipe(filter((stoppedId) => stoppedId === id))),
      );
  }

  private patch(id: number, change: Partial<UploadItem>): void {
    this._items.update((items) =>
      items.map((item) => (item.id === id ? { ...item, ...change } : item)),
    );
  }
}
