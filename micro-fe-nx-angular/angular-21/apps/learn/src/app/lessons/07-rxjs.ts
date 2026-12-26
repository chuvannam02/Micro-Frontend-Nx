import {
  ChangeDetectionStrategy,
  Component,
  Injectable,
  inject,
  signal,
} from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import {
  Observable,
  debounceTime,
  delay,
  distinctUntilChanged,
  of,
  switchMap,
} from 'rxjs';

const NAMES = ['Bàn phím', 'Bàn di chuột', 'Chuột', 'Tai nghe'];

/** Giả làm API tìm kiếm, trả lời sau 200 ms. */
@Injectable({ providedIn: 'root' })
export class SearchApi {
  search(query: string): Observable<string[]> {
    const text = query.trim().toLowerCase();
    return of(NAMES.filter((name) => name.toLowerCase().includes(text))).pipe(
      delay(200),
    );
  }
}

@Component({
  selector: 'app-rxjs-lesson',
  template: `
    <label>
      Tìm sản phẩm
      <input #text [value]="query()" (input)="query.set(text.value)" />
    </label>
    <ul>
      @for (name of results(); track name) {
        <li>{{ name }}</li>
      } @empty {
        <li>Không có kết quả.</li>
      }
    </ul>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RxjsLesson {
  private readonly api = inject(SearchApi);

  protected readonly query = signal('');

  // signal giữ trạng thái, RxJS lo thời gian:
  // signal -> Observable -> chờ gõ xong, bỏ kết quả cũ -> signal
  protected readonly results = toSignal(
    toObservable(this.query).pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap((query) => this.api.search(query)),
    ),
    // Observable chưa có giá trị ngay, nên cần giá trị đầu.
    { initialValue: [] as string[] },
  );
  // Không cần unsubscribe: toSignal tự huỷ khi component bị huỷ.
}
