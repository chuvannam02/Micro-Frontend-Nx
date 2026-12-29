import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { FavoriteStore, Product } from '../types';

interface Change {
  name: string;
  /** undefined thì nút theo giá trị của danh sách. */
  favorite: boolean | undefined;
  state: 'saving' | 'saved' | 'refused';
}

/**
 * Giữ riêng các lần bấm và ưu tiên chúng hơn danh sách tải về.
 * Lưu xong vẫn giữ lại, vì một danh sách về sau có thể mang giá trị cũ.
 * Đổi lại, thay đổi của người khác chỉ hiện ra khi mở lại trang.
 */
@Injectable()
export class Favorites implements FavoriteStore {
  private readonly http = inject(HttpClient);
  private readonly changes = signal<ReadonlyMap<number, Change>>(new Map());

  readonly notSaved = computed(() =>
    [...this.changes().values()]
      .filter((change) => change.state === 'refused')
      .map((change) => change.name),
  );

  isFavorite(product: Product): boolean {
    return this.changes().get(product.id)?.favorite ?? product.favorite;
  }

  toggle(product: Product): void {
    const last = this.changes().get(product.id);
    if (last?.state === 'saving') return;
    const favorite = !this.isFavorite(product);
    this.record(product, favorite, 'saving');
    // Không huỷ khi rời trang: nút đã đổi thì lần lưu phải tới được server.
    this.http.patch(`/api/products/${product.id}`, { favorite }).subscribe({
      next: () => this.record(product, favorite, 'saved'),
      error: () => this.record(product, last?.favorite, 'refused'),
    });
  }

  private record(
    { id, name }: Product,
    favorite: boolean | undefined,
    state: Change['state'],
  ): void {
    this.changes.update((changes) =>
      new Map(changes).set(id, { name, favorite, state }),
    );
  }
}
