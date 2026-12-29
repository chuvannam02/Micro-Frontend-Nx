import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  output,
  viewChildren,
} from '@angular/core';
import { COLUMNS, Card, ColumnId } from '../types';

/** Người dùng bấm một nút chuyển thẻ. */
export interface CardMove {
  id: string;
  column: ColumnId;
  beforeId?: string;
  /** Nút thứ mấy, để trả focus về đúng nút đó. */
  button: number;
}

interface MoveButton {
  icon: string;
  label: string;
  /** Không có nghĩa là không còn chỗ để đi. */
  column?: ColumnId;
  beforeId?: string;
}

/** Một thẻ và các nút của nó. */
@Component({
  selector: 'app-board-card',
  template: `
    <div class="title">
      <span data-testid="card-title">{{ card().title }}</span>
      <button
        type="button"
        [attr.aria-label]="'Xoá ' + card().title"
        (click)="removed.emit()"
      >
        ✕
      </button>
    </div>
    @for (move of moves(); track move.label) {
      <button
        #button
        type="button"
        [attr.aria-label]="move.label + ': ' + card().title"
        [disabled]="!move.column"
        (click)="go(move, $index)"
      >
        {{ move.icon }}
      </button>
    }
  `,
  styles: `
    :host {
      background: light-dark(#fff, #33363d);
      border: 1px solid var(--line);
      border-radius: 6px;
      display: block;
      padding: 8px;
    }

    .title {
      align-items: start;
      display: flex;
      gap: 8px;
      margin-bottom: 8px;
      overflow-wrap: anywhere;
    }

    .title button {
      margin-left: auto;
    }

    button {
      margin: 0 4px 0 0;
      padding: 0 8px;
    }
  `,
  // Để focus được vào cả thẻ khi nút vừa bấm bị khoá.
  host: { tabindex: '-1' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BoardCard {
  readonly card = input.required<Card>();
  /** Các thẻ đang thấy trong cột, gồm cả thẻ này. */
  readonly siblings = input.required<Card[]>();
  readonly moved = output<CardMove>();
  readonly removed = output<void>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly buttons =
    viewChildren<ElementRef<HTMLButtonElement>>('button');

  protected readonly moves = computed<MoveButton[]>(() => {
    const { id, column } = this.card();
    const siblings = this.siblings();
    const row = siblings.findIndex((card) => card.id === id);
    const place = COLUMNS.findIndex((item) => item.id === column);
    return [
      {
        icon: '←',
        label: 'Sang cột trước',
        column: COLUMNS[place - 1]?.id,
      },
      {
        icon: '→',
        label: 'Sang cột sau',
        column: COLUMNS[place + 1]?.id,
      },
      {
        icon: '↑',
        label: 'Lên',
        column: row > 0 ? column : undefined,
        beforeId: siblings[row - 1]?.id,
      },
      {
        icon: '↓',
        label: 'Xuống',
        column: row < siblings.length - 1 ? column : undefined,
        beforeId: siblings[row + 2]?.id,
      },
    ];
  });

  /** Nút có thể đã bị khoá ở chỗ mới, khi đó focus vào cả thẻ. */
  focus(index: number): void {
    const button = this.buttons()[index].nativeElement;
    (button.disabled ? this.host.nativeElement : button).focus();
  }

  protected go({ column, beforeId }: MoveButton, button: number): void {
    if (!column) return;
    this.moved.emit({ id: this.card().id, column, beforeId, button });
  }
}
