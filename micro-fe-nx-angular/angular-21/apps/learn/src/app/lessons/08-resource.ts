import { httpResource } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';

interface Product {
  id: number;
  name: string;
}

@Component({
  selector: 'app-resource-lesson',
  template: `
    <button type="button" (click)="category.set('ban-phim')">Bàn phím</button>
    <button type="button" (click)="category.set('chuot')">Chuột</button>
    <button type="button" (click)="category.set('khong-co')">
      Danh mục bị lỗi
    </button>
    <button type="button" (click)="products.reload()">Tải lại</button>

    <p data-testid="status">Trạng thái: {{ products.status() }}</p>

    <!-- Kiểm tra lỗi trước: đọc value() khi đang lỗi sẽ ném ra lỗi đó -->
    @if (products.error()) {
      <p class="error">Không tải được dữ liệu.</p>
    } @else if (products.hasValue()) {
      <ul>
        @for (product of products.value(); track product.id) {
          <li>{{ product.name }}</li>
        }
      </ul>
    } @else {
      <p>Đang tải...</p>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResourceLesson {
  protected readonly category = signal('ban-phim');

  // category đổi thì tự gọi lại, request cũ còn dang dở sẽ bị huỷ.
  // Chỉ dùng để ĐỌC dữ liệu. Thêm, sửa, xoá thì gọi HttpClient trực tiếp.
  protected readonly products = httpResource<Product[]>(
    () => `api-demo/${this.category()}.json`,
  );
}
