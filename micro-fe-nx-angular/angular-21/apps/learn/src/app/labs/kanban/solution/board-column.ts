import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  viewChildren,
} from '@angular/core';
import { Column } from '../types';
import { BoardCard, CardMove } from './board-card';
import { DragDrop } from './drag-drop';

/** Một cột: tiêu đề, số đếm và các thẻ đang thấy. */
@Component({
  selector: 'app-board-column',
  imports: [BoardCard],
  template: `
    <section
      [attr.data-testid]="'column-' + column().id"
      [class.drop-here]="drag.isTarget(column().id)"
      (dragover)="drag.over($event, column().id)"
      (dragleave)="drag.leave($event)"
      (drop)="drag.drop($event)"
    >
      <h3>{{ column().title }} ({{ count() }})</h3>
      <ul>
        @for (card of visible(); track card.id) {
          <li
            data-testid="card"
            draggable="true"
            [class.drop-here]="drag.isTarget(column().id, card.id)"
            [animate.enter]="changed().includes(card.id) ? 'enter' : ''"
            [animate.leave]="changed().includes(card.id) ? 'leave' : ''"
            (dragstart)="drag.start($event, card)"
            (dragover)="drag.over($event, column().id, card.id)"
            (dragend)="drag.end()"
          >
            <app-board-card
              [card]="card"
              [siblings]="visible()"
              (moved)="moved.emit($event)"
              (removed)="removed.emit(card.id)"
            />
          </li>
        }
      </ul>
    </section>
  `,
  styles: `
    :host {
      display: grid;
    }

    /* Chừa chỗ trống bên dưới, để cột dài vẫn có chỗ thả xuống cuối. */
    section {
      background: light-dark(#f4f5f7, #24262b);
      border-radius: 8px;
      padding: 8px 8px 32px;
    }

    h3 {
      font-size: 1rem;
      margin: 0 4px 4px;
    }

    /* Đường viền là vạch chỉ chỗ thả: trên một thẻ, hoặc dưới thẻ cuối. */
    ul {
      border-bottom: 3px solid transparent;
      list-style: none;
      margin: 0;
      padding: 0;
    }

    li {
      border-top: 3px solid transparent;
      cursor: grab;
      padding: 3px 0;
    }

    li.drop-here,
    section.drop-here ul {
      border-color: var(--accent);
    }

    .enter {
      animation: fade 200ms;
    }

    .leave {
      animation: fade 200ms reverse forwards;
    }

    @keyframes fade {
      from {
        opacity: 0;
      }
    }

    /* Đặt animation trong @media thì bản production mất hiệu ứng, xem bài 14. */
    @media (prefers-reduced-motion: reduce) {
      .enter,
      .leave {
        animation: none;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BoardColumn {
  readonly column = input.required<Column>();
  readonly query = input.required<string>();
  /** Các thẻ vừa thêm hoặc vừa xoá. Chỉ chúng mới chạy hiệu ứng. */
  readonly changed = input.required<string[]>();
  readonly moved = output<CardMove>();
  readonly removed = output<string>();

  protected readonly drag = inject(DragDrop);
  private readonly cards = viewChildren(BoardCard);

  protected readonly visible = computed(() => {
    const query = this.query().trim().toLowerCase();
    return this.column().cards.filter((card) =>
      card.title.toLowerCase().includes(query),
    );
  });
  protected readonly count = computed(() => {
    const { cards, limit } = this.column();
    return limit ? `${cards.length}/${limit}` : `${cards.length}`;
  });

  /** Đưa focus về nút vừa bấm của một thẻ, nếu thẻ đó nằm trong cột này. */
  focusCard({ id, button }: CardMove): void {
    this.cards()
      .find((view) => view.card().id === id)
      ?.focus(button);
  }
}
