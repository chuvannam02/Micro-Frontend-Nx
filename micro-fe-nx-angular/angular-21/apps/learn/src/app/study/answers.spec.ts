/**
 * Chạy thật các đoạn code trong câu hỏi, để đáp án không sai lệch
 * khi nâng cấp Angular.
 */
import { httpResource, provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import {
  Component,
  OnInit,
  computed,
  effect,
  linkedSignal,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { TestBed } from '@angular/core/testing';
import { form, minLength } from '@angular/forms/signals';
import { NEVER, Subject, debounceTime } from 'rxjs';
import { CONTENT } from './content';

/** Lấy đáp án đúng của câu có chứa đoạn chữ này. */
function answerOf(path: string, ask: string): string {
  const found = CONTENT[path].questions.filter((q) => q.ask.includes(ask));
  expect(found, ask).toHaveLength(1);
  return found[0].answer;
}

const inContext = <T>(run: () => T) => TestBed.runInInjectionContext(run);

describe('Đáp án khớp với Angular thật', () => {
  it('signal: update rồi set', () => {
    const n = signal(1);
    n.update((v) => v + 1);
    n.set(n() * 10);
    expect(answerOf('signal', '`n()` bằng')).toBe(`\`${n()}\``);
  });

  it('signal: trả lại mảng cũ hoặc đặt lại giá trị cũ thì không báo', () => {
    const list = signal(['a']);
    let runs = 0;
    const size = computed(() => {
      runs++;
      return list().length;
    });
    size();
    list.update((l) => {
      l.push('b');
      return l;
    });
    expect([size(), runs]).toEqual([1, 1]);

    const a = signal(5);
    let effects = 0;
    inContext(() => effect(() => (a(), effects++)));
    TestBed.tick();
    a.set(5);
    TestBed.tick();
    expect(effects).toBe(1);
  });

  it('computed: tính theo nguồn, lười, theo dõi động', () => {
    const a = signal(2);
    let runs = 0;
    const b = computed(() => {
      runs++;
      return a() * 3;
    });
    expect(runs).toBe(0);
    a.set(4);
    expect(answerOf('computed', '`b()` bằng')).toBe(`\`${b()}\``);

    const vip = signal(false);
    const price = signal(100);
    const rate = signal(0.9);
    let totals = 0;
    const total = computed(() => {
      totals++;
      return vip() ? price() * rate() : price();
    });
    total();
    rate.set(0.5);
    total();
    expect(totals).toBe(1);
  });

  it('effect: nhiều lần set gom thành một lần chạy', () => {
    const a = signal(0);
    const log: number[] = [];
    inContext(() => effect(() => void log.push(a())));
    TestBed.tick();
    a.set(1);
    a.set(2);
    a.set(3);
    TestBed.tick();
    expect(log).toEqual([0, 3]);
  });

  it('effect: cần injection context', () => {
    expect(() => effect(() => undefined)).toThrow(/NG0203/);

    @Component({ template: '' })
    class InOnInit implements OnInit {
      ngOnInit(): void {
        effect(() => undefined);
      }
    }
    expect(() => TestBed.createComponent(InOnInit).detectChanges()).toThrow(
      /NG0203/,
    );
  });

  it('linkedSignal: đặt lại khi nguồn đổi, giữ nguyên khi nguồn không đổi', () => {
    const size = signal(10);
    const page = linkedSignal({ source: size, computation: () => 1 });
    page.set(4);
    size.set(10);
    expect(answerOf('linked-signal', 'vẫn là 10')).toBe(`\`${page()}\``);
    size.set(20);
    expect(answerOf('linked-signal', 'Sau đoạn code')).toBe(`\`${page()}\``);
  });

  it('rxjs: undefined khi chưa phát, debounce chỉ giữ giá trị cuối', () => {
    const empty = inContext(() => toSignal(NEVER));
    expect(answerOf('rxjs', 'Không truyền `initialValue`')).toBe(
      `\`${empty()}\``,
    );

    vi.useFakeTimers();
    const typed = new Subject<string>();
    const calls: string[] = [];
    typed.pipe(debounceTime(300)).subscribe((text) => calls.push(text));
    for (const text of ['a', 'ab', 'abc']) {
      typed.next(text);
      vi.advanceTimersByTime(100);
    }
    vi.advanceTimersByTime(300);
    vi.useRealTimers();
    expect(calls).toEqual(['abc']);
  });

  it('httpResource: URL undefined thì idle, đang lỗi thì value() ném lỗi', async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const http = TestBed.inject(HttpTestingController);
    const id = signal<number | undefined>(undefined);
    const user = inContext(() =>
      httpResource(() => (id() ? `/api/users/${id()}` : undefined)),
    );
    TestBed.tick();
    http.expectNone(() => true);
    expect(answerOf('resource', 'trả về `undefined`')).toContain(
      `\`${user.status()}\``,
    );

    id.set(1);
    TestBed.tick();
    http
      .expectOne('/api/users/1')
      .flush('', { status: 500, statusText: 'Error' });
    await vi.waitFor(() => expect(user.status()).toBe('error'));
    expect(() => user.value()).toThrow();
  });

  it('zoneless: click trong template cập nhật được biến thường', async () => {
    @Component({
      template: `<button (click)="plain = plain + 1">{{ plain }}</button>`,
    })
    class Clicker {
      plain = 0;
    }
    const fixture = TestBed.createComponent(Clicker);
    await fixture.whenStable();
    const button = fixture.nativeElement.querySelector('button');
    button.click();
    await fixture.whenStable();
    expect(button.textContent).toBe('1');
  });

  it('Signal Forms: minLength bỏ qua ô trống', () => {
    const account = signal({ password: '' });
    const fields = inContext(() =>
      form(account, (path) => minLength(path.password, 8)),
    );
    expect(fields.password().errors()).toEqual([]);
    account.set({ password: '123' });
    expect(fields.password().errors()).toHaveLength(1);
  });
});
