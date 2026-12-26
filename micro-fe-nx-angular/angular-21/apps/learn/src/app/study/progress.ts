import { Injectable, effect, signal } from '@angular/core';
import { CONTENT } from './content';

export const PROGRESS_KEY = 'learn.progress';

interface State {
  /** Các mục checklist đã đánh dấu, dạng "bài/nội dung mục". */
  ticked: string[];
  /** Các bài đã trả lời đúng hết một lượt trắc nghiệm. */
  passed: string[];
}

function load(): State {
  try {
    const saved = JSON.parse(localStorage.getItem(PROGRESS_KEY) ?? '{}');
    return { ticked: saved.ticked ?? [], passed: saved.passed ?? [] };
  } catch {
    return { ticked: [], passed: [] }; // dữ liệu hỏng thì học lại từ đầu
  }
}

/** Tiến độ học, lưu trên trình duyệt này. */
@Injectable({ providedIn: 'root' })
export class Progress {
  private readonly state = signal(load());

  constructor() {
    effect(() =>
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(this.state())),
    );
  }

  isTicked(path: string, item: string): boolean {
    return this.state().ticked.includes(`${path}/${item}`);
  }

  toggle(path: string, item: string): void {
    const key = `${path}/${item}`;
    this.state.update((state) => ({
      ...state,
      ticked: state.ticked.includes(key)
        ? state.ticked.filter((other) => other !== key)
        : [...state.ticked, key],
    }));
  }

  hasPassed(path: string): boolean {
    return this.state().passed.includes(path);
  }

  markPassed(path: string): void {
    if (this.hasPassed(path)) return;
    this.state.update((state) => ({
      ...state,
      passed: [...state.passed, path],
    }));
  }

  /** Xong bài: đánh dấu hết checklist và đúng hết một lượt trắc nghiệm. */
  isDone(path: string): boolean {
    return (
      this.hasPassed(path) &&
      CONTENT[path].checklist.every((item) => this.isTicked(path, item))
    );
  }
}
