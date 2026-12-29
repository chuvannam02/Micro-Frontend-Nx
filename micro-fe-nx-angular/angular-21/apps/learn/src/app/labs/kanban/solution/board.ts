import {
  ChangeDetectionStrategy,
  Component,
  Injector,
  afterNextRender,
  inject,
  linkedSignal,
  signal,
  viewChildren,
} from '@angular/core';
import { Column } from '../types';
import { CardMove } from './board-card';
import { BoardColumn } from './board-column';
import { BoardStore } from './board.store';
import { DragDrop } from './drag-drop';

@Component({
  selector: 'app-board',
  imports: [BoardColumn],
  providers: [DragDrop],
  template: `
    <form (submit)="add($event, title)">
      <label>Thẻ mới <input #title autocomplete="off" /></label>
      <button type="submit">Thêm thẻ</button>
    </form>
    <label>
      Lọc thẻ
      <input
        #filter
        type="search"
        [value]="query()"
        (input)="query.set(filter.value)"
      />
    </label>
    <button type="button" [disabled]="!store.canUndo()" (click)="store.undo()">
      Hoàn tác
    </button>
    <button type="button" [disabled]="!store.canRedo()" (click)="store.redo()">
      Làm lại
    </button>

    @if (full(); as column) {
      <p class="error" role="alert">
        Cột {{ column.title }} đã đủ {{ column.limit }} thẻ.
      </p>
    }

    <div class="columns">
      @for (column of store.columns(); track column.id) {
        <app-board-column
          [column]="column"
          [query]="query()"
          [changed]="changed()"
          (moved)="move($event)"
          (removed)="store.remove($event)"
        />
      }
    </div>
  `,
  styles: `
    form {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
    }

    .columns {
      display: grid;
      gap: 12px;
      grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
      margin-top: 12px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Board {
  protected readonly store = inject(BoardStore);
  private readonly injector = inject(Injector);
  private readonly columns = viewChildren(BoardColumn);

  protected readonly query = signal('');

  /** Cột vừa từ chối một thẻ. Bảng đổi thì lời báo hết đúng nên tự mất. */
  protected readonly full = linkedSignal<Column | undefined>(() => {
    this.store.columns();
    return undefined;
  });

  /** Các thẻ vừa thêm hoặc vừa xoá. Thẻ chỉ đổi chỗ thì không có ở đây. */
  protected readonly changed = linkedSignal<string[], string[]>({
    source: () => {
      this.query(); // lọc cũng là một lần vẽ mới, khi đó không thẻ nào đổi
      return this.store
        .columns()
        .flatMap((column) => column.cards.map((card) => card.id));
    },
    computation: (now, previous) => {
      const before = previous?.source ?? now;
      return [...now, ...before].filter(
        (id) => !now.includes(id) || !before.includes(id),
      );
    },
  });

  protected add(event: Event, box: HTMLInputElement): void {
    event.preventDefault();
    if (this.store.add(box.value)) box.value = '';
  }

  protected move(move: CardMove): void {
    const { id, column, beforeId } = move;
    if (!this.store.hasRoom(id, column)) {
      this.full.set(this.store.columns().find((item) => item.id === column));
    } else if (this.store.move(id, column, beforeId)) {
      // Thẻ sang cột khác là một phần tử mới, nên đợi vẽ xong mới focus được.
      afterNextRender(
        () => this.columns().forEach((view) => view.focusCard(move)),
        { injector: this.injector },
      );
    }
  }
}
