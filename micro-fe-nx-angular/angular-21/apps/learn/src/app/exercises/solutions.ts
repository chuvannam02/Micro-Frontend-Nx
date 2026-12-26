/** Đáp án mẫu. Hãy tự làm trong exercises.ts trước khi xem. */
import {
  computed,
  effect,
  linkedSignal,
  signal,
  untracked,
} from '@angular/core';
import {
  CartSummary,
  CreateCounter,
  CreatePager,
  CreateTodoStore,
  LogSearches,
} from './types';

export const createCounter: CreateCounter = (min, max) => {
  const count = signal(min);
  return {
    count: count.asReadonly(),
    increase: () => count.update((value) => Math.min(value + 1, max)),
    decrease: () => count.update((value) => Math.max(value - 1, min)),
  };
};

export const cartSummary: CartSummary = (items) => ({
  total: computed(() =>
    items().reduce((sum, item) => sum + item.price * item.quantity, 0),
  ),
  isEmpty: computed(() => items().length === 0),
});

export const createPager: CreatePager = (pageSize) => {
  const page = linkedSignal({ source: pageSize, computation: () => 1 });
  return { page: page.asReadonly(), goTo: (value) => page.set(value) };
};

export const logSearches: LogSearches = (query, user, log) => {
  effect(() => {
    const text = query();
    log(`${untracked(user)}: ${text}`);
  });
};

export const createTodoStore: CreateTodoStore = () => {
  const todos = signal<{ title: string; done: boolean }[]>([]);
  return {
    todos: todos.asReadonly(),
    remaining: computed(() => todos().filter((todo) => !todo.done).length),
    add: (title) => todos.update((list) => [...list, { title, done: false }]),
    toggle: (index) =>
      todos.update((list) =>
        list.map((todo, i) =>
          i === index ? { ...todo, done: !todo.done } : todo,
        ),
      ),
  };
};
