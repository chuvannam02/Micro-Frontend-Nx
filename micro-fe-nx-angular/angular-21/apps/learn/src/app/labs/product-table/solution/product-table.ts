import { httpResource } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ServerPanel } from '../server-panel';
import { PAGE_SIZE, ProductPage, SORT_OPTIONS, Sort } from '../types';
import { Favorites } from './favorites';

const DEFAULT_SORT: Sort = 'name';
const TYPING_PAUSE = 300;

const toText = (value: unknown): string => String(value ?? '');

const toSort = (value: unknown): Sort =>
  SORT_OPTIONS.find((option) => option.value === value)?.value ?? DEFAULT_SORT;

const toPage = (value: unknown): number => {
  const page = Number(value);
  return Number.isSafeInteger(page) && page > 0 ? page : 1;
};

@Component({
  selector: 'app-product-table',
  imports: [ServerPanel],
  providers: [Favorites],
  template: `
    <div class="tools">
      <label>
        Tìm sản phẩm
        <input #box type="search" [value]="text()" (input)="type(box.value)" />
      </label>
      <label>
        Sắp xếp
        <!-- [value] của select chạy trước khi có option, nên chọn ở từng option. -->
        <select #sorting (change)="go({ sort: sorting.value })">
          @for (option of sortOptions; track option.value) {
            <option [value]="option.value" [selected]="option.value === sort()">
              {{ option.label }}
            </option>
          }
        </select>
      </label>
    </div>

    @if (favorites.notSaved().length) {
      <p class="error" role="alert">
        Chưa lưu được {{ favorites.notSaved().join(', ') }}. Hãy bấm lại nút yêu
        thích.
      </p>
    }

    @if (products.status() === 'error') {
      <div class="error" role="alert">
        <p>Không tải được danh sách sản phẩm.</p>
        <button type="button" (click)="products.reload()">Thử lại</button>
      </div>
    } @else if (rows().length) {
      <table [attr.aria-busy]="products.isLoading()">
        <thead>
          <tr>
            <th scope="col">Tên</th>
            <th scope="col" class="price">Giá</th>
            <th scope="col">Yêu thích</th>
          </tr>
        </thead>
        <tbody>
          @for (product of rows(); track product.id) {
            <tr data-testid="product">
              <td>{{ product.name }}</td>
              <td class="price">
                {{ product.price.toLocaleString('vi-VN') }} đ
              </td>
              <td>
                <button
                  type="button"
                  class="star"
                  [attr.aria-label]="'Yêu thích ' + product.name"
                  [attr.aria-pressed]="favorites.isFavorite(product)"
                  (click)="favorites.toggle(product)"
                >
                  {{ favorites.isFavorite(product) ? '★' : '☆' }}
                </button>
              </td>
            </tr>
          }
        </tbody>
      </table>
    } @else if (products.isLoading()) {
      <p>Đang tải...</p>
    } @else {
      <p>Không có sản phẩm nào.</p>
      @if (page() > pages()) {
        <button type="button" (click)="go({ page: 1 })">Về trang 1</button>
      }
    }

    <div class="pager" role="group" aria-label="Chuyển trang">
      <button
        type="button"
        [disabled]="page() === 1"
        (click)="go({ page: page() - 1 })"
      >
        Trang trước
      </button>
      <span role="status">
        Trang {{ page() }}{{ pages() ? '/' + pages() : '' }}
      </span>
      <button
        type="button"
        [disabled]="pages() > 0 && page() >= pages()"
        (click)="go({ page: page() + 1 })"
      >
        Trang sau
      </button>
    </div>

    <app-server-panel />
  `,
  styles: `
    .tools,
    .pager {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: 0 16px;
    }

    .tools label {
      flex: 1 1 200px;
    }

    .tools input,
    .tools select {
      box-sizing: border-box;
      display: block;
      margin-right: 0;
      width: 100%;
    }

    table {
      border-collapse: collapse;
      width: 100%;
    }

    table[aria-busy='true'] {
      opacity: 0.6;
    }

    th,
    td {
      border-bottom: 1px solid var(--line);
      padding: 2px 8px 2px 0;
      text-align: left;
    }

    .price {
      padding-right: 24px;
      text-align: right;
      white-space: nowrap;
    }

    .star {
      background: none;
      border: 0;
      color: inherit;
      cursor: pointer;
      font-size: 1.3rem;
      line-height: 1;
      margin: 0;
    }

    .star[aria-pressed='true'] {
      color: light-dark(#9a6700, #fdd663);
    }

    .pager {
      margin-top: 12px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductTable {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly favorites = inject(Favorites);
  protected readonly sortOptions = SORT_OPTIONS;

  // Router gán undefined cho input khi URL thiếu tham số,
  // nên giá trị mặc định phải nằm trong transform.
  readonly q = input('', { transform: toText });
  readonly sort = input(DEFAULT_SORT, { transform: toSort });
  readonly page = input(1, { transform: toPage });

  protected readonly products = httpResource<ProductPage>(() => ({
    url: '/api/products',
    params: { q: this.q(), sort: this.sort(), page: this.page() },
  }));

  // URL đổi thì value() về undefined ngay, nên giữ danh sách gần nhất ở đây.
  // Phải hỏi hasValue() trước, vì đọc value() khi đang lỗi sẽ ném ra lỗi.
  private readonly list = linkedSignal<
    ProductPage | undefined,
    ProductPage | undefined
  >({
    source: () =>
      this.products.hasValue() ? this.products.value() : undefined,
    computation: (loaded, previous) => loaded ?? previous?.value,
  });
  protected readonly rows = computed(() => this.list()?.items ?? []);
  /** Tổng số trang, là 0 khi chưa tải được lần nào. */
  protected readonly pages = computed(() => {
    const list = this.list();
    return list ? Math.max(1, Math.ceil(list.total / PAGE_SIZE)) : 0;
  });

  // Ô tìm đổi theo URL. Riêng khi URL nhận đúng chữ mà ô vừa gửi thì giữ ô,
  // vì trong lúc Router chạy người dùng có thể đã gõ thêm.
  private readonly draft = linkedSignal<
    string,
    { text: string; sent?: string }
  >({
    source: this.q,
    computation: (q, previous) => ({
      text: q === previous?.value.sent ? previous.value.text : q,
    }),
  });
  protected readonly text = computed(() => this.draft().text);

  constructor() {
    // Gõ tiếp, URL đổi từ bên ngoài hoặc rời trang đều bỏ lần chờ đang có.
    effect((onCleanup) => {
      const text = this.text();
      const timer = setTimeout(() => this.search(text), TYPING_PAUSE);
      onCleanup(() => clearTimeout(timer));
    });
  }

  protected type(text: string): void {
    this.draft.update((draft) => ({ ...draft, text }));
  }

  /** Đổi một phần của URL. Không nói tới trang thì về trang 1. */
  protected go(
    change: { q?: string; sort?: string; page?: number },
    replaceUrl = false,
  ): void {
    const next = { q: this.q(), sort: this.sort(), page: 1, ...change };
    this.router.navigate([], {
      relativeTo: this.route,
      queryParamsHandling: 'merge',
      // Giá trị null thì Router bỏ tham số khỏi URL.
      queryParams: {
        q: next.q || null,
        sort: next.sort === DEFAULT_SORT ? null : next.sort,
        page: next.page === 1 ? null : next.page,
      },
      replaceUrl,
    });
  }

  private search(text: string): void {
    if (text === this.q()) return;
    this.draft.set({ text, sent: text });
    this.go({ q: text }, true);
  }
}
