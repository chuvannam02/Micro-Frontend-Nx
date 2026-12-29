import { Injectable, Signal, computed } from '@angular/core';
import { BoardStoreContract, Column } from '../types';

@Injectable({ providedIn: 'root' })
export class BoardStore implements BoardStoreContract {
  readonly columns: Signal<Column[]> = computed(() => {
    throw new Error('Chặng 1 chưa làm');
  });
  readonly canUndo: Signal<boolean> = computed(() => {
    throw new Error('Chặng 5 chưa làm');
  });
  readonly canRedo: Signal<boolean> = computed(() => {
    throw new Error('Chặng 5 chưa làm');
  });

  add(): boolean {
    throw new Error('Chặng 1 chưa làm');
  }

  remove(): void {
    throw new Error('Chặng 1 chưa làm');
  }

  move(): boolean {
    throw new Error('Chặng 1 chưa làm');
  }

  undo(): void {
    throw new Error('Chặng 5 chưa làm');
  }

  redo(): void {
    throw new Error('Chặng 5 chưa làm');
  }
}
