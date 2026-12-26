import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import * as exercises from './exercises';
import * as solutions from './solutions';

function check(answer: typeof solutions): void {
  it('bài 1: bộ đếm có giới hạn', () => {
    const counter = answer.createCounter(0, 2);
    counter.decrease();
    expect(counter.count()).toBe(0);
    for (let i = 0; i < 5; i++) counter.increase();
    expect(counter.count()).toBe(2);
  });

  it('bài 2: tóm tắt giỏ hàng', () => {
    const items = signal<{ price: number; quantity: number }[]>([]);
    const summary = answer.cartSummary(items);
    expect(summary.isEmpty()).toBe(true);
    items.set([
      { price: 100, quantity: 2 },
      { price: 50, quantity: 1 },
    ]);
    expect(summary.total()).toBe(250);
    expect(summary.isEmpty()).toBe(false);
  });

  it('bài 3: đổi pageSize thì về trang 1', () => {
    const pageSize = signal(10);
    const pager = answer.createPager(pageSize);
    pager.goTo(4);
    expect(pager.page()).toBe(4);
    pageSize.set(20);
    expect(pager.page()).toBe(1);
  });

  it('bài 4: chỉ ghi log khi query đổi', () => {
    const query = signal('a');
    const user = signal('An');
    const lines: string[] = [];
    TestBed.runInInjectionContext(() =>
      answer.logSearches(query, user, (line) => lines.push(line)),
    );
    TestBed.tick();
    user.set('Bình');
    TestBed.tick();
    expect(lines).toEqual(['An: a']);
    query.set('b');
    TestBed.tick();
    expect(lines).toEqual(['An: a', 'Bình: b']);
  });

  it('bài 5: kho việc cần làm', () => {
    const store = answer.createTodoStore();
    store.add('Học signal');
    store.add('Học computed');
    store.toggle(0);
    expect(store.todos().map((todo) => todo.done)).toEqual([true, false]);
    expect(store.remaining()).toBe(1);
    expect('set' in store.todos).toBe(false);
  });
}

describe('Đáp án mẫu', () => check(solutions));

// Làm xong thì xoá `.skip` để chấm bài của bạn.
describe.skip('Bài làm của bạn', () => check(exercises));
