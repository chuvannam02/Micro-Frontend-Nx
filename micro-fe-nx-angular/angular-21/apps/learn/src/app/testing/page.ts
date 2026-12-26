import { Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

/** Báo lỗi rõ ràng nếu không tìm thấy, thay vì dùng dấu `!`. */
export function must<T>(value: T | null | undefined, what = 'phần tử'): T {
  if (value == null) throw new Error(`Không tìm thấy ${what}`);
  return value;
}

/** Các thao tác giống người dùng: đọc chữ, bấm nút, gõ vào ô. */
export class Page {
  constructor(
    readonly fixture: ComponentFixture<unknown>,
    readonly root: HTMLElement = fixture.nativeElement,
  ) {}

  /** Thu hẹp về một phần của trang. */
  within(selector: string, index = 0): Page {
    const found = this.root.querySelectorAll<HTMLElement>(selector)[index];
    return new Page(this.fixture, must(found, `${selector} thứ ${index + 1}`));
  }

  /** Toàn bộ chữ trên trang, đã gộp khoảng trắng. */
  get content(): string {
    return (this.root.textContent ?? '').replace(/\s+/g, ' ').trim();
  }

  text(id: string): string {
    const element = this.root.querySelector(`[data-testid="${id}"]`);
    return (must(element, `data-testid="${id}"`).textContent ?? '').trim();
  }

  /** Tìm nút theo chữ trên nút hoặc theo aria-label. */
  button(label: string): HTMLButtonElement {
    const buttons = [...this.root.querySelectorAll('button')];
    const found = buttons.find((button) =>
      [button.textContent, button.getAttribute('aria-label')].some((text) =>
        text?.includes(label),
      ),
    );
    return must(found, `nút "${label}"`);
  }

  async click(label: string): Promise<void> {
    this.button(label).click();
    await this.fixture.whenStable();
  }

  /** Tìm ô nhập theo chữ ở đầu nhãn `<label>`. */
  field(label: string): Field {
    const labels = [...this.root.querySelectorAll('label')];
    const found = labels.find((item) =>
      item.textContent?.trim().startsWith(label),
    );
    return must(found?.control as Field | null | undefined, `ô "${label}"`);
  }

  /** Nhập giá trị vào ô, hoặc chọn một mục trong danh sách `<select>`. */
  async fill(label: string, value: string): Promise<void> {
    const field = this.field(label);
    field.value = value;
    field.dispatchEvent(new Event('input', { bubbles: true }));
    field.dispatchEvent(new Event('change', { bubbles: true }));
    await this.fixture.whenStable();
  }

  /** Đánh dấu hoặc bỏ dấu một ô checkbox. */
  async check(label: string, on = true): Promise<void> {
    const box = this.field(label) as HTMLInputElement;
    if (box.checked !== on) box.click();
    await this.fixture.whenStable();
  }

  /** Rời khỏi ô, để ô được tính là đã chạm vào. */
  async leave(label: string): Promise<void> {
    this.field(label).dispatchEvent(new Event('blur'));
    await this.fixture.whenStable();
  }

  async type(index: number, value: string): Promise<void> {
    const box = this.root.querySelectorAll('input')[index];
    box.value = value;
    box.dispatchEvent(new Event('input'));
    await this.fixture.whenStable();
  }
}

export async function open(component: Type<unknown>): Promise<Page> {
  const fixture = TestBed.createComponent(component);
  await fixture.whenStable();
  return new Page(fixture);
}
