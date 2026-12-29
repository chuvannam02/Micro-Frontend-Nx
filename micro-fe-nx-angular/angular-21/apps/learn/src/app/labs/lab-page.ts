import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ExperimentalNote } from '../study/experimental-note';
import { Lab } from './lab';

/** Khung của một lab: tên, mục tiêu và ba tab. */
@Component({
  selector: 'app-lab-page',
  imports: [ExperimentalNote, RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <a routerLink="/labs">Tất cả lab</a>
    <h2>{{ lab().title }}</h2>
    <p class="goal">{{ lab().goal }}</p>
    @if (lab().experimental) {
      <app-experimental-note />
    }
    <nav aria-label="Các phần của lab">
      @for (tab of tabs; track tab.path) {
        <a
          [routerLink]="tab.path"
          routerLinkActive="active"
          [routerLinkActiveOptions]="{ exact: tab.path === '.' }"
          ariaCurrentWhenActive="page"
          >{{ tab.title }}</a
        >
      }
    </nav>
    <router-outlet />
  `,
  styles: `
    nav {
      border-bottom: 1px solid var(--line);
      display: flex;
      flex-wrap: wrap;
      gap: 4px 20px;
      margin: 16px 0;
    }

    nav a {
      color: inherit;
      padding: 6px 0;
      text-decoration: none;
    }

    nav a:hover {
      text-decoration: underline;
    }

    nav a.active {
      border-bottom: 2px solid var(--accent);
      color: var(--accent);
      font-weight: 600;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LabPage {
  /** Lấy từ `data` của route. */
  readonly lab = input.required<Lab>();

  protected readonly tabs = [
    { path: '.', title: 'Đề bài' },
    { path: 'solution', title: 'Bản mẫu' },
    { path: 'my-work', title: 'Bài làm của bạn' },
  ];
}
