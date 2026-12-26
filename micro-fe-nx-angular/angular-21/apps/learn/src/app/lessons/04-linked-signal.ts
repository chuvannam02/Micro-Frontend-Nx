import {
  ChangeDetectionStrategy,
  Component,
  linkedSignal,
  signal,
} from '@angular/core';

interface Product {
  name: string;
  stock: number;
}

const PRODUCTS: Product[] = [
  { name: 'Bàn phím', stock: 10 },
  { name: 'Chuột', stock: 3 },
];

@Component({
  selector: 'app-linked-signal-lesson',
  template: `
    @for (item of products; track item.name) {
      <button type="button" (click)="product.set(item)">
        {{ item.name }} (còn {{ item.stock }})
      </button>
    }
    <p>Đang chọn: {{ product().name }}</p>

    <label>
      Ghi chú (tự xoá khi đổi sản phẩm)
      <input #text [value]="note()" (input)="note.set(text.value)" />
    </label>

    <p>
      Số lượng: <strong data-testid="quantity">{{ quantity() }}</strong>
    </p>
    <button type="button" (click)="quantity.set(quantity() + 1)">+1</button>
    <p>
      Tăng bàn phím lên 5 rồi chọn chuột: số lượng tự giảm còn 3, vì kho chỉ có
      3.
    </p>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LinkedSignalLesson {
  protected readonly products = PRODUCTS;
  protected readonly product = signal(PRODUCTS[0]);

  // Dạng ngắn: đổi product thì note về rỗng. Người dùng vẫn sửa được note.
  protected readonly note = linkedSignal(() => {
    this.product();
    return '';
  });

  // Dạng đầy đủ: dùng được giá trị trước đó.
  protected readonly quantity = linkedSignal<Product, number>({
    source: this.product,
    computation: (product, previous) =>
      Math.min(previous?.value ?? 1, product.stock),
  });
}
