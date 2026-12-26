import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { HeavyPanel } from './heavy-panel';

type Status = 'new' | 'shipping' | 'done';

@Component({
  selector: 'app-control-flow-lesson',
  // Không cần CommonModule: @if, @for, @switch có sẵn trong template.
  imports: [HeavyPanel],
  template: `
    <h3>&#64;for và &#64;empty</h3>
    <ul>
      <!-- track là bắt buộc: Angular cần biết phần tử nào là phần tử nào -->
      @for (order of orders(); track order.id; let i = $index) {
        <!-- @let đặt tên cho một giá trị ngay trong template -->
        @let isBig = order.total >= 1000;
        <li>
          {{ i + 1 }}. Đơn {{ order.id }}
          @if (isBig) {
            <strong>(đơn lớn)</strong>
          } @else {
            <span>(đơn thường)</span>
          }
          @switch (order.status) {
            @case ('new') {
              mới tạo
            }
            @case ('shipping') {
              đang giao
            }
            @default {
              hoàn tất
            }
          }
        </li>
      } @empty {
        <li>Chưa có đơn hàng.</li>
      }
    </ul>
    <button type="button" (click)="orders.set([])">Xoá hết</button>

    <h3>&#64;defer</h3>
    @defer (on interaction) {
      <app-heavy-panel />
    } @placeholder {
      <button type="button">Bấm để tải phần nặng</button>
    } @error {
      <p class="error">Không tải được, hãy thử tải lại trang.</p>
    }
    <p>
      Mở tab Network rồi bấm: file JavaScript của phần này mới được tải. App này
      tắt HMR (project.json), vì khi HMR bật, Angular tải sẵn mọi khối
      &#64;defer.
    </p>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ControlFlowLesson {
  protected readonly orders = signal<
    { id: string; total: number; status: Status }[]
  >([
    { id: 'A1', total: 1500, status: 'shipping' },
    { id: 'A2', total: 200, status: 'new' },
  ]);
}
