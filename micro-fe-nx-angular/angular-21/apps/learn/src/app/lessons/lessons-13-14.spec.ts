/**
 * jsdom không có `getAnimations`, và Angular chỉ kiểm tra hàm này một lần, lúc được
 * nạp. Dòng dưới thêm nó vào trang trước đó. Thiếu dòng này thì animation luôn tắt.
 * @vitest-environment-options { "html": "<!doctype html><script>Element.prototype.getAnimations = () => []</script>" }
 */
import { TestBed } from '@angular/core/testing';
import { Page, must, open } from '../testing/page';
import { AfterRenderEffectLesson } from './13-after-render-effect';
import { AnimateLesson } from './14-animate';

describe('Bài học', () => {
  afterEach(() => vi.restoreAllMocks());

  it('13. effect đếm trước khi vẽ, afterRenderEffect đếm và cuộn sau khi vẽ', async () => {
    // jsdom không tính bố cục, nên coi mỗi tin cao 20px.
    vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockImplementation(
      function (this: Element) {
        return this.children.length * 20;
      },
    );
    const page = await open(AfterRenderEffectLesson);
    const list = must(page.root.querySelector('ul'));
    const counts = () => ['effect', 'after-render'].map((id) => page.text(id));
    expect(counts()).toEqual(['0', '4']);
    expect(list.scrollTop).toBe(80);

    await page.click('Thêm tin nhắn');
    expect(counts()).toEqual(['4', '5']);
    expect(list.scrollTop).toBe(100);
  });

  it('13. đổi signal khác thì afterRenderEffect không chạy lại', async () => {
    const page = await open(AfterRenderEffectLesson);
    const list = must(page.root.querySelector('ul'));
    await page.click('Thêm tin nhắn');
    expect(page.text('runs')).toBe('2');

    list.scrollTop = 7; // người dùng cuộn lên đọc tin cũ
    await page.fill('Bản nháp', 'abc');
    expect(page.content).toContain('Đã gõ 3 ký tự');
    expect(page.text('runs')).toBe('2');
    expect(list.scrollTop).toBe(7);
  });

  describe('14. animate.enter và animate.leave', () => {
    const wait = (ms: number) =>
      new Promise((resolve) => setTimeout(resolve, ms));
    const counts = (page: Page) => [page.text('data'), page.text('dom')];
    const notice = (page: Page, id: number) =>
      must(page.button(`Đóng thông báo ${id}`).closest('li'));
    const animationName = (element: Element) =>
      getComputedStyle(element).animation.split(' ')[0];

    beforeEach(() => {
      TestBed.configureTestingModule({ animationsEnabled: true });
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

    it('đóng thông báo: dữ liệu giảm ngay, thẻ ở lại tới khi animation xong', async () => {
      const page = await open(AnimateLesson);
      // jsdom không hiểu prefers-reduced-motion, nên đổi thành điều kiện luôn đúng.
      for (const style of document.querySelectorAll('style'))
        style.textContent = style.textContent.replace(
          '(prefers-reduced-motion: no-preference)',
          'screen',
        );
      await page.click('Thêm thông báo');
      expect(notice(page, 4).className).toBe('entering');
      expect(counts(page)).toEqual(['4', '4']);

      const closed = notice(page, 2);
      await page.click('Đóng thông báo 2');
      await wait(100);
      expect(counts(page)).toEqual(['3', '4']);

      // Trình duyệt báo animation đã chạy xong.
      const end = { animationName: animationName(closed) };
      closed.dispatchEvent(Object.assign(new Event('animationend'), end));
      await vi.waitFor(() => expect(counts(page)).toEqual(['3', '3']));
    });

    it('máy bật giảm chuyển động: thẻ được gỡ ngay', async () => {
      // jsdom bỏ qua khối no-preference, giống trình duyệt trên máy đó.
      const page = await open(AnimateLesson);
      await page.click('Đóng thông báo 2');
      // waitFor chờ tối đa 1 giây, ngắn hơn animation 2 giây.
      await vi.waitFor(() => expect(counts(page)).toEqual(['2', '2']));
    });
  });
});
