import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
} from '@angular/core';
import { RichText } from '../study/rich-text';
import { Lab } from './lab';
import { LabProgress } from './lab-progress';

/** Tab "Đề bài": cách làm, quy ước và yêu cầu của từng chặng. */
@Component({
  selector: 'app-lab-brief',
  imports: [RichText],
  template: `
    <h3>Cách làm</h3>
    <ol>
      <li>Mở tab "Bản mẫu" và dùng thử, để biết lab này phải làm ra cái gì.</li>
      <li>
        Mở thư mục <code>apps/learn/src/app/labs/{{ lab().path }}</code> và đọc
        <code>types.ts</code>. File này đã có sẵn, bạn không cần sửa.
      </li>
      <li>
        Viết code vào thư mục <code>my-work</code>, từng chặng một. Kết quả hiện
        ở tab "Bài làm của bạn".
      </li>
      <li>
        Xong chặng nào thì sửa <code>STAGES_DONE</code> trong
        <code>my-work/index.ts</code> thành số của chặng đó, rồi chấm:
        <pre><code>npx nx test learn --testFile={{ lab().path }}</code></pre>
      </li>
      <li>So với thư mục <code>solution</code> sau khi đã tự làm.</li>
    </ol>

    <h3>Kiến thức cần dùng</h3>
    <ul>
      @for (item of lab().uses; track item) {
        <li><app-rich-text [text]="item" /></li>
      }
    </ul>

    <h3>Quy ước</h3>
    <ul>
      @for (item of lab().rules; track item) {
        <li><app-rich-text [text]="item" /></li>
      }
    </ul>

    @for (stage of lab().stages; track stage.title) {
      <section>
        <h3>Chặng {{ $index + 1 }}: {{ stage.title }}</h3>
        <ul>
          @for (item of stage.todo; track item) {
            <li><app-rich-text [text]="item" /></li>
          }
        </ul>
        <details>
          <summary>Gợi ý</summary>
          <ul>
            @for (item of stage.hints; track item) {
              <li><app-rich-text [text]="item" /></li>
            }
          </ul>
        </details>
        <label>
          <input
            type="checkbox"
            [checked]="progress.isDone(lab(), stage)"
            (change)="progress.toggle(lab(), stage)"
          />
          Đã xong chặng {{ $index + 1 }}
        </label>
      </section>
    }
  `,
  styles: `
    section {
      border-top: 1px solid var(--line);
      margin-top: 24px;
    }

    li {
      margin-bottom: 4px;
    }

    summary {
      cursor: pointer;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LabBrief {
  /** Lấy từ `data` của route cha. */
  readonly lab = input.required<Lab>();

  protected readonly progress = inject(LabProgress);
}
