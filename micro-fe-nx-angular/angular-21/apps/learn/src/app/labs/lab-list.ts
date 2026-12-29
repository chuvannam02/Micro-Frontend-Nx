import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LabProgress } from './lab-progress';
import { LABS } from './labs';

/** Trang `/labs`: chọn lab. */
@Component({
  selector: 'app-lab-list',
  imports: [RouterLink],
  template: `
    <h2>Lab nâng cao</h2>
    <p class="goal">
      Mỗi lab là một tính năng hay gặp trong dự án thật, chia thành nhiều chặng.
      Chặng nào cũng có test để tự chấm.
    </p>
    <ul>
      @for (lab of labs; track lab.path) {
        <li>
          <h3>
            <a [routerLink]="lab.path">{{ lab.title }}</a>
          </h3>
          <p>{{ lab.goal }}</p>
          <p class="goal">
            Đã xong {{ progress.count(lab) }}/{{ lab.stages.length }} chặng
          </p>
        </li>
      }
    </ul>
  `,
  styles: `
    ul {
      list-style: none;
      padding: 0;
    }

    li {
      border-top: 1px solid var(--line);
      padding: 16px 0;
    }

    h3,
    p {
      margin: 0 0 4px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LabList {
  protected readonly labs = LABS;
  protected readonly progress = inject(LabProgress);
}
