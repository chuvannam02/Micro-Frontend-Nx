import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
} from '@angular/core';
import { CONTENT } from './content';
import { Progress } from './progress';
import { QuizItem, drawQuiz } from './quiz';
import { RichText } from './rich-text';

/** Checklist và trắc nghiệm của một bài. */
@Component({
  selector: 'app-study',
  imports: [RichText],
  template: `
    <section aria-labelledby="checklist-title">
      <h3 id="checklist-title">
        Checklist ({{ ticked() }}/{{ checklist().length }})
      </h3>
      <ul class="checklist">
        @for (item of checklist(); track $index) {
          <li>
            <label>
              <input
                type="checkbox"
                [checked]="progress.isTicked(path(), item)"
                (change)="progress.toggle(path(), item)"
              />
              <span><app-rich-text [text]="item" /></span>
            </label>
          </li>
        }
      </ul>
    </section>

    <section aria-labelledby="quiz-title">
      <h3 id="quiz-title">Trắc nghiệm</h3>
      @for (item of quiz(); track item.question.ask; let i = $index) {
        @let choice = picked()[i];
        <fieldset data-testid="question">
          <legend>
            {{ i + 1 }}. <app-rich-text [text]="item.question.ask" />
          </legend>
          @if (item.question.code) {
            <pre><code>{{ item.question.code }}</code></pre>
          }
          @for (option of item.options; track option) {
            <button
              type="button"
              class="option"
              [disabled]="choice !== undefined"
              [class.right]="choice && option === item.question.answer"
              [class.wrong]="
                option === choice && option !== item.question.answer
              "
              (click)="pick(i, option)"
            >
              <app-rich-text [text]="option" />
              @if (choice && option === item.question.answer) {
                <strong>(đáp án đúng)</strong>
              } @else if (option === choice) {
                <strong>(bạn chọn)</strong>
              }
            </button>
          }
          <div role="status">
            @if (choice) {
              <p>
                <strong>{{
                  choice === item.question.answer ? 'Đúng.' : 'Chưa đúng.'
                }}</strong>
                <app-rich-text [text]="item.question.why" />
              </p>
            }
          </div>
        </fieldset>
      }
      @if (finished()) {
        <p data-testid="score">Kết quả: {{ score() }}/{{ quiz().length }}</p>
        <button type="button" (click)="retry()">Làm lại với câu khác</button>
      }
      @if (progress.isDone(path())) {
        <p class="done">Bạn đã hoàn thành bài này.</p>
      } @else if (progress.hasPassed(path())) {
        <p>Trắc nghiệm đã đạt. Đánh dấu hết checklist để hoàn thành bài.</p>
      }
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Study {
  readonly path = input.required<string>();

  protected readonly progress = inject(Progress);

  protected readonly checklist = computed(() => CONTENT[this.path()].checklist);
  protected readonly ticked = computed(
    () =>
      this.checklist().filter((item) =>
        this.progress.isTicked(this.path(), item),
      ).length,
  );

  // Đổi bài thì rút câu mới. Đổi bộ câu thì xoá các lựa chọn cũ.
  protected readonly quiz = linkedSignal<string, QuizItem[]>({
    source: this.path,
    computation: (path) => drawQuiz(CONTENT[path].questions),
  });
  protected readonly picked = linkedSignal<
    QuizItem[],
    Record<number, string | undefined>
  >({ source: this.quiz, computation: () => ({}) });

  protected readonly score = computed(
    () =>
      this.quiz().filter(
        (item, index) => this.picked()[index] === item.question.answer,
      ).length,
  );
  protected readonly finished = computed(() =>
    this.quiz().every((_, index) => this.picked()[index] !== undefined),
  );

  protected pick(index: number, option: string): void {
    this.picked.update((picked) => ({ ...picked, [index]: option }));
    if (this.score() === this.quiz().length) {
      this.progress.markPassed(this.path());
    }
  }

  protected retry(): void {
    this.quiz.update((last) => drawQuiz(CONTENT[this.path()].questions, last));
  }
}
