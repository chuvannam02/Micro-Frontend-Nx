import {
  HttpClient,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Observable, firstValueFrom } from 'rxjs';
import { FakeProductServer, fakeProductApi } from './fake-api';
import { PAGE_SIZE, Product, ProductPage } from './types';

describe('Server giả của lab danh sách', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([fakeProductApi])),
        provideHttpClientTesting(),
      ],
    });
  });
  afterEach(() => vi.useRealTimers());

  const http = () => TestBed.inject(HttpClient);
  const list = (query: string) =>
    http().get<ProductPage>(`/api/products?${query}`);
  const save = (id: number, favorite: boolean) =>
    http().patch<Product>(`/api/products/${id}`, { favorite });

  async function answer<T>(request: Observable<T>): Promise<T> {
    const result = firstValueFrom(request);
    // Gắn sẵn để lỗi không bị coi là chưa ai xử lý trong lúc đồng hồ chạy.
    result.catch(() => undefined);
    await vi.advanceTimersByTimeAsync(3000);
    return result;
  }
  const names = ({ items }: ProductPage) => items.map((item) => item.name);

  it('chia trang, quá trang cuối thì rỗng nhưng vẫn có total', async () => {
    const first = await answer(list('q=&sort=name&page=1'));
    const last = await answer(list('q=&sort=name&page=5'));
    const beyond = await answer(list('q=&sort=name&page=6'));
    expect(first.items).toHaveLength(PAGE_SIZE);
    expect(last.items).toHaveLength(PAGE_SIZE);
    expect(names(last)).not.toEqual(names(first));
    expect(beyond).toEqual({ items: [], total: 40 });
  });

  it('tìm không phân biệt chữ hoa và dấu tiếng Việt', async () => {
    const plain = await answer(list('q=BAN PHIM&sort=price&page=1'));
    expect(names(plain)).toEqual([
      'Bàn phím số',
      'Bàn phím không dây',
      'Bàn phím cơ',
    ]);
    const accented = await answer(list('q=đèn&sort=-price&page=1'));
    expect(names(accented)).toEqual(['Đèn màn hình', 'Đèn bàn']);
    expect(await answer(list('q=den&sort=-price&page=1'))).toEqual(accented);
  });

  it('danh sách hỏi trước khi lưu xong thì còn giá trị cũ', async () => {
    const favorite = async (page: Promise<ProductPage>) =>
      (await page).items.find((item) => item.name === 'Kệ sách')?.favorite;
    const [shelf] = (await answer(list('q=kệ&sort=name&page=1'))).items;
    expect(shelf.favorite).toBe(false);

    const saved = firstValueFrom(save(shelf.id, true));
    await vi.advanceTimersByTimeAsync(1000);
    const early = firstValueFrom(list('q=kệ&sort=name&page=1'));
    await vi.advanceTimersByTimeAsync(3000);
    expect(await saved).toEqual({ ...shelf, favorite: true });
    expect(await favorite(early)).toBe(false);
    expect(await favorite(answer(list('q=kệ&sort=name&page=1')))).toBe(true);
  });

  it('bật lỗi thì tải và lưu đều bị từ chối, dữ liệu không đổi', async () => {
    const server = TestBed.inject(FakeProductServer);
    server.failing.set(true);
    await expect(answer(list('page=1'))).rejects.toMatchObject({ status: 500 });
    await expect(answer(save(1, true))).rejects.toMatchObject({ status: 500 });
    server.failing.set(false);
    const { items } = await answer(list('q=bàn phím cơ'));
    expect(items).toMatchObject([{ id: 1, favorite: false }]);
  });

  it('ghi lại các request gần nhất, mới nhất đứng đầu', async () => {
    await answer(list('q=bàn&sort=name&page=1'));
    await answer(save(3, true));
    expect(TestBed.inject(FakeProductServer).log()).toEqual([
      'PATCH /api/products/3 {"favorite":true}',
      'GET /api/products?q=bàn&sort=name&page=1',
    ]);
  });

  it('request khác được cho đi tiếp', async () => {
    const other = firstValueFrom(http().get('/api/orders'));
    TestBed.inject(HttpTestingController).expectOne('/api/orders').flush([1]);
    expect(await other).toEqual([1]);
    expect(TestBed.inject(FakeProductServer).log()).toEqual([]);
  });
});
