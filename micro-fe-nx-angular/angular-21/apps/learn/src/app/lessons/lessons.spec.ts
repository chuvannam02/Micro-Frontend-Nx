import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { Type } from '@angular/core';
import {
  ComponentFixture,
  DeferBlockState,
  TestBed,
} from '@angular/core/testing';
import { SignalLesson } from './01-signal';
import { ComputedLesson } from './02-computed';
import { EffectLesson, STORAGE_KEY } from './03-effect';
import { LinkedSignalLesson } from './04-linked-signal';
import { ComponentIoLesson } from './05-component-io';
import { ControlFlowLesson } from './06-control-flow';
import { RxjsLesson } from './07-rxjs';
import { ResourceLesson } from './08-resource';
import { ZonelessLesson } from './09-zoneless';
import { SignalFormsLesson } from './10-signal-forms';

/** Báo lỗi rõ ràng nếu không tìm thấy, thay vì dùng dấu `!`. */
function must<T>(value: T | null | undefined): T {
  if (value == null) throw new Error('Không tìm thấy phần tử');
  return value;
}

/** Các thao tác giống người dùng: đọc chữ, bấm nút, gõ vào ô. */
class Page {
  constructor(readonly fixture: ComponentFixture<unknown>) {}
  get root(): HTMLElement {
    return this.fixture.nativeElement;
  }
  text(id: string): string {
    const element = this.root.querySelector(`[data-testid=${id}]`);
    return (must(element).textContent ?? '').trim();
  }
  async click(label: string): Promise<void> {
    const buttons = [...this.root.querySelectorAll('button')];
    must(buttons.find((b) => b.textContent?.includes(label))).click();
    await this.fixture.whenStable();
  }
  async type(index: number, value: string): Promise<void> {
    const box = this.root.querySelectorAll('input')[index];
    box.value = value;
    box.dispatchEvent(new Event('input'));
    await this.fixture.whenStable();
  }
}

async function open(component: Type<unknown>): Promise<Page> {
  const fixture = TestBed.createComponent(component);
  await fixture.whenStable();
  return new Page(fixture);
}

describe('Bài học', () => {
  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
  });

  it('1. push không báo cho computed, mảng mới thì có', async () => {
    const page = await open(SignalLesson);
    await page.click('sai cách');
    expect(page.root.querySelectorAll('li').length).toBe(2);
    expect(page.text('total')).toBe('1');
    await page.click('đúng cách');
    expect(page.text('total')).toBe('3');
  });

  it('2. computed tự cập nhật và không tính lại khi đọc nhiều lần', async () => {
    const page = await open(ComputedLesson);
    await page.click('Thêm 1 món');
    await page.click('Khách VIP');
    expect(page.text('total')).toBe('180,000');
    await page.click('Đọc total');
    expect(page.text('message')).toBe('Đọc 100 lần, tính lại 0 lần.');
  });

  it('3. effect lưu nháp, không chạy lại vì signal đọc bằng untracked', async () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(EffectLesson);
    const page = new Page(fixture);
    fixture.detectChanges();
    const type = (index: number, value: string) => {
      const box = page.root.querySelectorAll('input')[index];
      box.value = value;
      box.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      vi.advanceTimersByTime(600);
      fixture.detectChanges();
    };
    type(0, 'Xin chào');
    expect(localStorage.getItem(STORAGE_KEY)).toBe('Xin chào');
    type(1, 'Bình');
    expect(page.text('status')).toBe('An đã lưu: "Xin chào"');
  });

  it('4. linkedSignal đặt lại ghi chú và giới hạn số lượng', async () => {
    const page = await open(LinkedSignalLesson);
    await page.type(0, 'Gói quà');
    for (let i = 0; i < 4; i++) await page.click('+1');
    expect(page.text('quantity')).toBe('5');
    await page.click('Chuột');
    expect(page.text('quantity')).toBe('3');
    expect(must(page.root.querySelector('input')).value).toBe('');
  });

  it('5. model hai chiều, output và transform', async () => {
    const page = await open(ComponentIoLesson);
    expect(page.root.querySelectorAll('[aria-pressed]').length).toBe(3);
    await page.click('2');
    expect(page.text('parent')).toBe('2');
    await page.click('Gửi');
    expect(page.text('sent')).toBe('Đã gửi 2 điểm');
    await page.click('Cha đặt lại');
    expect(page.root.textContent).toContain('Chất lượng: 0/3');
  });

  it('6. @empty và @defer', async () => {
    const page = await open(ControlFlowLesson);
    expect(page.root.textContent).toContain('đơn lớn');
    await page.click('Xoá hết');
    expect(page.root.textContent).toContain('Chưa có đơn hàng.');
    expect(page.root.querySelector('[data-testid=heavy]')).toBeNull();
    const [block] = await page.fixture.getDeferBlocks();
    await block.render(DeferBlockState.Complete);
    expect(page.text('heavy')).toBe('Phần nặng đã được tải.');
  });

  it('7. tìm kiếm có debounce', async () => {
    const page = await open(RxjsLesson);
    await page.type(0, 'tai');
    await vi.waitFor(
      () => {
        page.fixture.detectChanges();
        expect(
          [...page.root.querySelectorAll('li')].map((li) =>
            li.textContent?.trim(),
          ),
        ).toEqual(['Tai nghe']);
      },
      { timeout: 2000 },
    );
  });

  it('8. httpResource tải lại khi signal đổi và báo lỗi', async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(ResourceLesson);
    const page = new Page(fixture);
    fixture.detectChanges();
    expect(page.text('status')).toContain('loading');
    http.expectOne('api-demo/ban-phim.json').flush([{ id: 1, name: 'Phím' }]);
    await fixture.whenStable();
    expect(must(page.root.querySelector('li')).textContent).toBe('Phím');

    page.root.querySelectorAll('button')[2].click();
    fixture.detectChanges();
    http
      .expectOne('api-demo/khong-co.json')
      .flush('', { status: 404, statusText: 'Not Found' });
    await fixture.whenStable();
    expect(page.root.textContent).toContain('Không tải được dữ liệu.');
  });

  it('9. biến thường không làm màn hình đổi, signal thì có', async () => {
    const page = await open(ZonelessLesson);
    const wait = () => new Promise((resolve) => setTimeout(resolve, 600));
    const buttons = page.root.querySelectorAll('button');
    buttons[0].click();
    await wait();
    await page.fixture.whenStable();
    expect(page.text('plain')).toBe('0');
    buttons[1].click();
    await wait();
    await page.fixture.whenStable();
    expect(page.text('reactive')).toBe('1');
    expect(page.text('plain')).toBe('1');
  });

  it('10. Signal Forms chặn dữ liệu sai rồi cho gửi khi đúng', async () => {
    const page = await open(SignalFormsLesson);
    const submit = async () => {
      must(page.root.querySelector('form')).dispatchEvent(
        new Event('submit', { cancelable: true }),
      );
      await page.fixture.whenStable();
    };
    await page.type(0, 'an@example.com');
    await submit();
    expect(page.root.textContent).toContain('Hãy nhập mật khẩu.');
    expect(page.text('result')).toBe('Chưa gửi');

    await page.type(0, '');
    await page.type(1, '123');
    await submit();
    for (const message of [
      'Hãy nhập email.',
      'Mật khẩu cần ít nhất 8 ký tự.',
      'Hai mật khẩu chưa khớp.',
    ])
      expect(page.root.textContent).toContain(message);
    expect(page.text('result')).toBe('Chưa gửi');

    await page.type(0, 'an@example.com');
    await page.type(1, '12345678');
    await page.type(2, '12345678');
    await submit();
    expect(page.text('result')).toBe('Đã đăng ký an@example.com');
  });
});
