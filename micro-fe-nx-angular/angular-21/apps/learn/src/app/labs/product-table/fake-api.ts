import {
  HttpErrorResponse,
  HttpInterceptorFn,
  HttpResponse,
} from '@angular/common/http';
import { Injectable, inject, signal, untracked } from '@angular/core';
import { map, timer } from 'rxjs';
import { PAGE_SIZE, Product, ProductPage, Sort } from './types';

const LOG_SIZE = 5;

/** Tên và giá (nghìn đồng). */
const CATALOG: [string, number][] = [
  ['Bàn phím cơ', 890],
  ['Bàn phím không dây', 450],
  ['Bàn phím số', 220],
  ['Chuột không dây', 320],
  ['Chuột có dây', 150],
  ['Chuột công thái học', 690],
  ['Bàn di chuột', 90],
  ['Tai nghe chụp tai', 1250],
  ['Tai nghe nhét tai', 290],
  ['Tai nghe không dây', 990],
  ['Loa để bàn', 560],
  ['Loa di động', 780],
  ['Màn hình 24 inch', 2990],
  ['Màn hình 27 inch', 4590],
  ['Giá đỡ màn hình', 350],
  ['Giá đỡ laptop', 270],
  ['Đế tản nhiệt', 310],
  ['Đèn bàn', 240],
  ['Đèn màn hình', 650],
  ['Webcam', 720],
  ['Micro thu âm', 1150],
  ['Cáp HDMI', 120],
  ['Cáp mạng', 60],
  ['Cáp sạc USB-C', 110],
  ['Củ sạc nhanh', 340],
  ['Sạc dự phòng', 520],
  ['Ổ cắm điện', 180],
  ['Ổ cứng SSD', 1390],
  ['Ổ cứng di động', 1690],
  ['USB 64 GB', 140],
  ['Thẻ nhớ 128 GB', 260],
  ['Bộ chia cổng USB', 230],
  ['Bộ phát Wi-Fi', 870],
  ['Máy in', 2650],
  ['Giấy in A4', 75],
  ['Ghế văn phòng', 1990],
  ['Bàn làm việc', 2390],
  ['Kệ sách', 680],
  ['Balo laptop', 590],
  ['Túi chống sốc', 160],
];

const COMPARE: Record<Sort, (a: Product, b: Product) => number> = {
  name: (a, b) => a.name.localeCompare(b.name, 'vi'),
  price: (a, b) => a.price - b.price,
  '-price': (a, b) => b.price - a.price,
};

/** Bỏ dấu và chữ hoa. Chữ đ phải đổi riêng vì NFD không tách được. */
const plain = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replaceAll('đ', 'd')
    .trim();

/** Dữ liệu và công tắc của server giả. Tải lại trình duyệt thì về như cũ. */
@Injectable({ providedIn: 'root' })
export class FakeProductServer {
  /** Bật thì mọi request tới `/api/products` nhận lỗi 500. */
  readonly failing = signal(false);
  /** Các request gần nhất, mới nhất đứng đầu. */
  readonly log = signal<readonly string[]>([]);

  private readonly products: Product[] = CATALOG.map(
    ([name, price], index) => ({
      id: index + 1,
      name,
      price: price * 1000,
      favorite: index % 9 === 3,
    }),
  );

  record(line: string): void {
    this.log.update((lines) => [line, ...lines].slice(0, LOG_SIZE));
  }

  list(query: URLSearchParams): ProductPage {
    const text = plain(query.get('q') ?? '');
    const start = (Number(query.get('page') ?? 1) - 1) * PAGE_SIZE;
    const found = this.products
      .filter((product) => plain(product.name).includes(text))
      .sort(COMPARE[query.get('sort') as Sort] ?? COMPARE.name);
    return {
      items: found.slice(start, start + PAGE_SIZE),
      total: found.length,
    };
  }

  save(id: number, { favorite }: Pick<Product, 'favorite'>): Product | null {
    const product = this.products.find((item) => item.id === id);
    if (!product) return null;
    product.favorite = favorite;
    return product;
  }
}

/** Thời gian trả lời (ms). Đủ chậm để bạn kịp bấm tiếp khi đang chờ. */
function delayOf(isSave: boolean, q: string | null): number {
  if (isSave) return 1500;
  // Tìm một chữ cái thì lâu hơn, để câu trả lời cũ có thể về sau câu mới.
  return q?.length === 1 ? 2000 : 700;
}

/**
 * Đóng vai server cho `GET /api/products?q=&sort=&page=` và
 * `PATCH /api/products/:id`. Request khác được cho đi tiếp.
 */
export const fakeProductApi: HttpInterceptorFn = (request, next) => {
  const { method, body, urlWithParams } = request;
  const { pathname, searchParams } = new URL(urlWithParams, 'http://localhost');
  const id = Number(/^\/api\/products\/(\d+)$/.exec(pathname)?.[1]);
  const isList = method === 'GET' && pathname === '/api/products';
  const isSave = method === 'PATCH' && id > 0;
  if (!isList && !isSave) return next(request);

  const server = inject(FakeProductServer);
  const failing = untracked(server.failing);
  const query = [...searchParams].map((pair) => pair.join('=')).join('&');
  server.record(
    isList
      ? `GET ${pathname}?${query}`
      : `PATCH ${pathname} ${JSON.stringify(body)}`,
  );

  // Danh sách được chụp lúc nhận request, còn PATCH có hiệu lực lúc trả lời.
  // Vì vậy một danh sách về sau lần lưu vẫn có thể mang giá trị cũ.
  const page = isList && structuredClone(server.list(searchParams));
  return timer(delayOf(isSave, searchParams.get('q'))).pipe(
    map(() => {
      if (failing)
        throw new HttpErrorResponse({ status: 500, url: urlWithParams });
      return new HttpResponse({
        status: 200,
        body: page || structuredClone(server.save(id, body as Product)),
      });
    }),
  );
};
