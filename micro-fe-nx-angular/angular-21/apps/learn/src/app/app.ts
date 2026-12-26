import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { filter, map } from 'rxjs';
import { LESSONS } from './lessons';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <nav aria-label="Danh sách bài học">
      <h1>Học Angular 21</h1>
      <ol>
        @for (lesson of lessons; track lesson.path) {
          <li>
            <a
              [routerLink]="lesson.path"
              routerLinkActive="active"
              ariaCurrentWhenActive="page"
              >{{ lesson.title }}</a
            >
          </li>
        }
      </ol>
    </nav>
    <main>
      @if (current(); as lesson) {
        <h2>{{ lesson.title }}</h2>
        <p class="goal">{{ lesson.goal }}</p>
        @if (lesson.experimental) {
          <p class="warning">
            API thử nghiệm ở Angular 21, có thể thay đổi. Chưa nên dùng cho phần
            quan trọng của dự án thật.
          </p>
        }
      }
      <router-outlet />
    </main>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly lessons = LESSONS;

  private readonly url = toSignal(
    inject(Router).events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects.slice(1)),
    ),
  );
  protected readonly current = computed(() =>
    LESSONS.find((lesson) => lesson.path === this.url()),
  );
}
