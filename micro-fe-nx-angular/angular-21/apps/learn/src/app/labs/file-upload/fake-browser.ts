/**
 * Đóng vai trình duyệt trong test: chọn file và kéo thả file. jsdom không làm
 * được hai việc này. File này có sẵn, bạn không cần sửa.
 */

/** Tạo file chỉ khai dung lượng, không chiếm bộ nhớ thật. */
export function makeFile(
  name: string,
  size: number,
  type: string,
  lastModified = 1,
): File {
  const file = new File([], name, { type, lastModified });
  return Object.defineProperty(file, 'size', { value: size });
}

class FakeFileList extends Array<File> {
  item(index: number): File | null {
    return this[index] ?? null;
  }
}

const isSameFile = (a: File, b?: File): boolean =>
  a.name === b?.name && a.size === b.size && a.lastModified === b.lastModified;

/** Chọn file trong hộp thoại của ô này. */
export function chooseFiles(field: Element, files: File[]): void {
  if (!(field instanceof HTMLInputElement) || field.type !== 'file')
    throw new Error('Ô chọn file phải là <input type="file">');
  if (files.length > 1 && !field.multiple)
    throw new Error('Ô chọn file chỉ cho chọn một file');

  // Safari, và Chrome trước bản 150, chỉ phát `cancel` khi ô đang giữ đúng các file này.
  const held = [...(field.files ?? [])];
  if (
    held.length === files.length &&
    held.every((file, index) => isSameFile(file, files[index]))
  ) {
    field.dispatchEvent(new Event('cancel', { bubbles: true }));
    return;
  }

  const list = new FakeFileList(...files);
  Object.defineProperties(field, {
    files: { configurable: true, value: list },
    value: {
      configurable: true,
      get: () => (list.length ? `C:\\fakepath\\${list[0].name}` : ''),
      // Chỉ gán được chuỗi rỗng. Chrome làm rỗng chính danh sách cũ, nên ở đây cũng vậy.
      set: (value: string) => {
        if (!value) list.length = 0;
      },
    },
  });
  field.dispatchEvent(new Event('input', { bubbles: true }));
  field.dispatchEvent(new Event('change', { bubbles: true }));
}

/** Phần tử có `pointer-events: none` thì con trỏ đi xuyên qua, tới phần tử chứa nó. */
const hit = (element: Element): Element =>
  element.parentElement && getComputedStyle(element).pointerEvents === 'none'
    ? hit(element.parentElement)
    : element;

/** Kéo file từ ngoài vào trang. Thứ tự sự kiện giống Chrome. */
export class FileDrag {
  private target?: Element;

  constructor(private readonly files: File[]) {}

  /** Đưa con trỏ tới một phần tử. */
  moveTo(element: Element): void {
    const from = this.target;
    const to = hit(element);
    if (from === to) return;
    this.target = to;
    this.fire('dragenter', to, from);
    if (from) this.fire('dragleave', from, to);
  }

  /** Giữ yên con trỏ: trình duyệt phát `dragover` đều đặn. */
  hold(): void {
    if (this.target) this.fire('dragover', this.target);
  }

  /** Thả file. Trả về `true` nếu trình duyệt rời trang để mở file đó. */
  drop(): boolean {
    if (!this.target) return true;
    const over = this.fire('dragover', this.target);
    const allowed = over.dataTransfer.dropEffect !== 'none';
    // Không ai chặn `dragover` thì trang không nhận được `drop`.
    if (!over.defaultPrevented || !allowed) {
      this.fire('dragleave', this.target);
      return !over.defaultPrevented;
    }
    return !this.fire('drop', this.target).defaultPrevented;
  }

  private fire(type: string, target: Element, relatedTarget?: Element) {
    // Trước khi thả, trang chỉ biết có file chứ chưa đọc được file nào.
    const dropped = type === 'drop';
    const dataTransfer = {
      dropEffect: 'copy',
      files: new FakeFileList(...(dropped ? this.files : [])),
      items: this.files.map((file) => ({
        kind: 'file',
        type: file.type,
        getAsFile: () => (dropped ? file : null),
      })),
      types: ['Files'],
    };
    const init = {
      bubbles: true,
      cancelable: type !== 'dragleave',
      relatedTarget,
    };
    const event = Object.assign(new MouseEvent(type, init), { dataTransfer });
    target.dispatchEvent(event);
    return event;
  }
}
