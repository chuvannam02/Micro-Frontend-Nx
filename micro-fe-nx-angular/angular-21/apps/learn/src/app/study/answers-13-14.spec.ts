/**
 * Chạy thật các đoạn code trong câu hỏi bài 13 và 14.
 *
 * jsdom không có `getAnimations`, và Angular chỉ kiểm tra hàm này một lần, lúc được
 * nạp. Dòng dưới thêm nó vào trang trước đó. Thiếu dòng này thì animation luôn tắt.
 * @vitest-environment-options { "html": "<!doctype html><script>Element.prototype.getAnimations = () => []</script>" }
 */
import {
  AfterViewInit,
  AnimationCallbackEvent,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  MAX_ANIMATION_TIMEOUT,
  afterEveryRender,
  afterRenderEffect,
  effect,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { TestBed, TestModuleMetadata } from '@angular/core/testing';
import { answerOf, question } from '../testing/answers';
import { must } from '../testing/page';

describe('Đáp án khớp với Angular thật', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('afterRenderEffect: effect cuộn theo chiều cao cũ', async () => {
    // jsdom không tính bố cục, nên coi mỗi tin cao 20px.
    vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockImplementation(
      function (this: Element) {
        return this.children.length * 20;
      },
    );
    let run: (callback: () => void) => unknown = effect;
    @Component({
      template: `<ul #list>
        @for (id of messages(); track id) {
          <li>{{ id }}</li>
        }
      </ul>`,
      changeDetection: ChangeDetectionStrategy.OnPush,
    })
    class Chat {
      readonly messages = signal([1, 2, 3, 4]);
      readonly list = viewChild.required<ElementRef<HTMLElement>>('list');
      constructor() {
        run(() => {
          this.messages();
          const list = this.list().nativeElement;
          list.scrollTop = list.scrollHeight;
        });
      }
    }
    const scrolledTo = async () => {
      const fixture = TestBed.createComponent(Chat);
      await fixture.whenStable();
      fixture.componentInstance.messages.update((list) => [...list, 5]);
      await fixture.whenStable();
      return fixture.componentInstance.list().nativeElement.scrollTop / 20;
    };
    expect(answerOf('after-render-effect', 'tin thứ 5')).toBe(
      `Tới tin thứ ${await scrolledTo()}`,
    );
    run = afterRenderEffect;
    expect(await scrolledTo()).toBe(5);
  });

  it('afterRenderEffect: thứ tự khi component vừa được tạo', async () => {
    const log: string[] = [];
    @Component({ template: '' })
    class Order implements AfterViewInit {
      constructor() {
        afterRenderEffect(() => void log.push('`afterRenderEffect`'));
        effect(() => void log.push('`effect`'));
      }
      ngAfterViewInit(): void {
        log.push('`ngAfterViewInit`');
      }
    }
    await TestBed.createComponent(Order).whenStable();
    expect(answerOf('after-render-effect', 'thứ tự nào')).toBe(log.join(', '));
  });

  it('afterRenderEffect: chỉ chạy lại khi signal đã đọc thay đổi', async () => {
    const log: string[] = [];
    @Component({
      template: `{{ messages() }} {{ draft() }} {{ rendered() }}`,
      changeDetection: ChangeDetectionStrategy.OnPush,
    })
    class Chat {
      readonly messages = signal(0);
      readonly draft = signal(0);
      constructor() {
        afterRenderEffect(() => void log.push(`callback ${this.messages()}`));
        afterRenderEffect(() => void log.push('không đọc signal'));
        afterEveryRender(() => void log.push('sau mỗi lần vẽ'));
      }
      rendered(): string {
        log.push('template');
        return '';
      }
    }
    const count = (text: string) => log.filter((line) => line === text).length;
    const fixture = TestBed.createComponent(Chat);
    await fixture.whenStable();
    for (let i = 1; i <= 10; i++) {
      fixture.componentInstance.draft.set(i);
      await fixture.whenStable();
    }
    expect(count('template')).toBe(11);
    expect(count('sau mỗi lần vẽ')).toBe(11);
    expect(count('callback 0')).toBe(1);
    expect(answerOf('after-render-effect', 'không đọc signal nào')).toBe(
      `${count('không đọc signal')} lần`,
    );

    fixture.componentInstance.messages.set(1);
    await fixture.whenStable();
    expect(count('callback 1')).toBe(1);
  });

  it('afterRenderEffect: write được bỏ qua khi earlyRead trả về giá trị cũ', async () => {
    const log: string[] = [];
    @Component({ template: `<ul #list></ul>` })
    class Chat {
      readonly messages = signal(0);
      readonly list = viewChild.required<ElementRef<HTMLElement>>('list');
      constructor() {
        afterRenderEffect({
          earlyRead: () => {
            this.messages();
            log.push('`earlyRead`');
            return this.list().nativeElement.scrollHeight;
          },
          write: (height) => void log.push('`write`', String(height())),
        });
      }
    }
    const fixture = TestBed.createComponent(Chat);
    await fixture.whenStable();
    expect(log).toEqual(['`earlyRead`', '`write`', '0']);
    log.length = 0;
    fixture.componentInstance.messages.set(1);
    await fixture.whenStable();
    expect(answerOf('after-render-effect', 'bằng lần trước')).toBe(
      `Chỉ ${log.join(' và ')}`,
    );
  });

  it('afterRenderEffect: chạy từng bước cho cả app', async () => {
    const log: string[] = [];
    @Component({ selector: 'app-child', template: '' })
    class Child {
      readonly name = input('');
      constructor() {
        afterRenderEffect({
          write: () => void log.push(`\`write\` ${this.name()}`),
          read: () => void log.push(`\`read\` ${this.name()}`),
        });
      }
    }
    @Component({
      imports: [Child],
      template: `<app-child name="A" /><app-child name="B" />`,
    })
    class Parent {}
    await TestBed.createComponent(Parent).whenStable();
    expect(answerOf('after-render-effect', 'A và B')).toBe(log.join(', '));
  });

  describe('animate', () => {
    @Component({
      template: '',
      styles: `
        .fade-in,
        .fade-out,
        .slide-out {
          animation: fade 2s;
        }
        @keyframes fade {
          to {
            opacity: 0;
          }
        }
      `,
      changeDetection: ChangeDetectionStrategy.OnPush,
    })
    class Host {
      readonly items = signal([1, 2, 3]);
      readonly open = signal(true);
      onLeave(event: AnimationCallbackEvent): void {
        event.target.animate([{ opacity: 0 }], 500);
      }
    }

    const animationName = (element: Element) =>
      getComputedStyle(element).animation.split(' ')[0];

    beforeEach(() => {
      vi.useFakeTimers();
      // jsdom không chạy animation, nên đọc CSS của thẻ rồi trả lời thay.
      vi.spyOn(Element.prototype, 'getAnimations').mockImplementation(function (
        this: Element,
      ) {
        const name = animationName(this);
        const effect = { getTiming: () => ({ duration: 2000 }) };
        const running = name ? [{ animationName: name, effect }] : [];
        return running as unknown as Animation[];
      });
    });

    /** Vẽ một đoạn template. `change` đổi signal rồi vẽ lại ngay. */
    function render(
      template: string,
      config: TestModuleMetadata = { animationsEnabled: true },
    ) {
      TestBed.configureTestingModule(config);
      TestBed.overrideTemplate(Host, template);
      const fixture = TestBed.createComponent(Host);
      fixture.detectChanges();
      const root: HTMLElement = fixture.nativeElement;
      const change = (run: (host: Host) => void) => {
        run(fixture.componentInstance);
        fixture.detectChanges();
      };
      return { host: fixture.componentInstance, root, change };
    }

    it('dữ liệu đổi ngay, thẻ ở lại tới khi animation xong', async () => {
      const { host, root, change } = render(`@for (id of items(); track id) {
        <li animate.leave="fade-out">{{ id }}</li>
      }`);
      const inDom = () => root.querySelectorAll('li').length;
      change(() => host.items.set([1, 3]));
      await vi.advanceTimersByTimeAsync(1000);
      expect(answerOf('animate', '1 giây sau')).toBe(
        `Signal có ${host.items().length} phần tử, DOM có ${inDom()} thẻ \`<li>\``,
      );
      await vi.advanceTimersByTimeAsync(1100);
      expect(inDom()).toBe(2);
    });

    it('class không có animation: thẻ bị gỡ ngay, không báo lỗi', async () => {
      const complaints = [
        vi.spyOn(console, 'error'),
        vi.spyOn(console, 'warn'),
      ];
      const { root, change } = render(
        `@if (open()) {<p animate.leave="fade-ot">Nội dung</p>}`,
      );
      change((host) => host.open.set(false));
      await vi.advanceTimersByTimeAsync(50);
      expect(root.querySelector('p')).toBeNull();
      for (const spy of complaints) expect(spy).not.toHaveBeenCalled();
    });

    it('animate.leave chỉ chạy trên thẻ mà Angular gỡ trực tiếp', async () => {
      const template = must(question('animate', 'hộp thoại').code);
      const inner = render(template);
      expect(inner.root.querySelectorAll('div')).toHaveLength(2);
      inner.change((host) => host.open.set(false));
      expect(inner.root.querySelectorAll('div')).toHaveLength(0);

      TestBed.resetTestingModule();
      const outer = render(
        template
          .replace(' animate.leave="slide-out"', '')
          .replace('"backdrop"', '"backdrop" animate.leave="slide-out"'),
      );
      outer.change((host) => host.open.set(false));
      await vi.advanceTimersByTimeAsync(1000);
      expect(outer.root.querySelectorAll('div')).toHaveLength(2);
      await vi.advanceTimersByTimeAsync(1100);
      expect(outer.root.querySelectorAll('div')).toHaveLength(0);
    });

    it('dạng hàm: chờ animationComplete, tối đa MAX_ANIMATION_TIMEOUT', async () => {
      const { root, change } = render(`@if (open()) {
        <li (animate.leave)="onLeave($event)">Quên gọi</li>
        <p (animate.leave)="$event.animationComplete()">Có gọi</p>
      }`);
      const forgotten = must(root.querySelector('li'));
      const called = must(root.querySelector('p'));
      forgotten.animate = vi.fn(); // jsdom không có hàm này
      change((host) => host.open.set(false));
      await vi.advanceTimersByTimeAsync(0);
      expect(called.isConnected).toBe(false);

      let ms = 0;
      for (; forgotten.isConnected && ms < 10_000; ms += 100)
        await vi.advanceTimersByTimeAsync(100);
      expect(forgotten.animate).toHaveBeenCalledOnce();
      expect(answerOf('animate', 'animationComplete')).toBe(
        `Sau ${ms / 1000} giây`,
      );
      expect(TestBed.inject(MAX_ANIMATION_TIMEOUT)).toBe(ms);
    });

    it('animate.enter gỡ class ngay khi animation xong', async () => {
      vi.stubGlobal('AnimationEvent', Event); // jsdom không có lớp này
      const { root } = render(`<p animate.enter="fade-in">Nội dung</p>`);
      const element = must(root.querySelector('p'));
      await vi.advanceTimersByTimeAsync(1000);
      expect(element.className).toBe('fade-in');
      for (const type of ['animationstart', 'animationend'])
        element.dispatchEvent(
          Object.assign(new Event(type), {
            animationName: animationName(element),
          }),
        );
      expect(element.className).toBe('');
    });

    it('TestBed tắt sẵn animation, bật lên thì thẻ mới ở lại', () => {
      const leftAfterClose = (config: TestModuleMetadata) => {
        TestBed.resetTestingModule();
        const { root, change } = render(
          `@if (open()) {<p animate.leave="fade-out">Nội dung</p>}`,
          config,
        );
        change((host) => host.open.set(false));
        return root.querySelectorAll('p').length;
      };
      expect(leftAfterClose({})).toBe(0);
      expect(leftAfterClose({ animationsEnabled: true })).toBe(1);
    });
  });
});
