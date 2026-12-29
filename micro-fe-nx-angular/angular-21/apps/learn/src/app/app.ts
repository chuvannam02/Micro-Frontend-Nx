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
import { ExperimentalNote } from './study/experimental-note';
import { Progress } from './study/progress';
import { Study } from './study/study';

@Component({
  selector: 'app-root',
  imports: [
    ExperimentalNote,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    Study,
  ],
  template: `
    <nav aria-label="Danh sách bài học">
      <h1>Học Angular 21</h1>
      <p>Đã xong {{ doneCount() }}/{{ lessons.length }} bài</p>
      <ol>
        @for (lesson of lessons; track lesson.path) {
          <li>
            <a
              [routerLink]="lesson.path"
              routerLinkActive="active"
              ariaCurrentWhenActive="page"
              >{{ lesson.title }}
              @if (progress.isDone(lesson.path)) {
                <span aria-label="đã xong" role="img">✓</span>
              }
            </a>
          </li>
        }
      </ol>
      <a
        routerLink="/labs"
        routerLinkActive="active"
        ariaCurrentWhenActive="page"
        >Lab nâng cao</a
      >
    </nav>
    <main>
      @if (current(); as lesson) {
        <h2>{{ lesson.title }}</h2>
        <p class="goal">{{ lesson.goal }}</p>
        @if (lesson.experimental) {
          <app-experimental-note />
        }
      }
      <router-outlet />
      @if (current(); as lesson) {
        <app-study [path]="lesson.path" />
      }
    </main>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly lessons = LESSONS;
  protected readonly progress = inject(Progress);
  protected readonly doneCount = computed(
    () => LESSONS.filter((lesson) => this.progress.isDone(lesson.path)).length,
  );

  private readonly url = toSignal(
    inject(Router).events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects.slice(1)),
    ),
  );
  protected readonly current = computed(() => {
    // Bài có thể có trang con, nên chỉ so đoạn đầu của URL.
    const [path] = (this.url() ?? '').split(/[/?#]/);
    return LESSONS.find((lesson) => lesson.path === path);
  });
}
