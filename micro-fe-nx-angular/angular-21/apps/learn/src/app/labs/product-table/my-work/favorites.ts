import { Injectable, Signal, signal } from '@angular/core';
import { FavoriteStore } from '../types';

/** Chặng 5. Chưa có nơi nào dùng class này. */
@Injectable()
export class Favorites implements FavoriteStore {
  readonly notSaved: Signal<readonly string[]> = signal([]);

  isFavorite(): boolean {
    throw new Error('Chặng 5 chưa làm');
  }

  toggle(): void {
    throw new Error('Chặng 5 chưa làm');
  }
}
