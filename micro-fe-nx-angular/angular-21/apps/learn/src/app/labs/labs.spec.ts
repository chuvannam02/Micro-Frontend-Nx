import { TestBed } from '@angular/core/testing';
import { RouterTestingHarness } from '@angular/router/testing';
import { appConfig } from '../app.config';
import { must } from '../testing/page';
import { LABS } from './labs';

async function visit(url: string): Promise<HTMLElement> {
  TestBed.configureTestingModule({ providers: appConfig.providers });
  const harness = await RouterTestingHarness.create(url);
  return must(harness.routeNativeElement);
}

describe('Khung lab', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('lab nào cũng có 5 chặng, mỗi chặng có yêu cầu và gợi ý', () => {
    expect(new Set(LABS.map((lab) => lab.path)).size).toBe(LABS.length);
    for (const lab of LABS) {
      const titles = lab.stages.map((stage) => stage.title);
      expect(new Set(titles).size, lab.title).toBe(5);
      for (const { title, todo, hints } of lab.stages) {
        expect(todo.length, title).toBeGreaterThan(0);
        expect(hints.length, title).toBeGreaterThan(0);
      }
    }
  });

  it('đánh dấu xong một chặng thì trang danh sách đếm theo, tải lại vẫn nhớ', async () => {
    const [lab] = LABS;
    const brief = await visit(`/labs/${lab.path}`);
    must(brief.querySelector('input')).click();
    TestBed.tick();

    TestBed.resetTestingModule();
    const list = await visit('/labs');
    expect(list.querySelectorAll('li').length).toBe(LABS.length);
    expect(must(list.querySelector('li')).textContent).toContain(
      'Đã xong 1/5 chặng',
    );
  });

  it.each(LABS)('$title: mở được cả ba tab', async (lab) => {
    const errors = vi.spyOn(console, 'error');
    for (const tab of ['', '/solution', '/my-work']) {
      const page = await visit(`/labs/${lab.path}${tab}`);
      expect(page.querySelector('h2')?.textContent).toBe(lab.title);
      const current = page.querySelectorAll('[aria-current="page"]');
      expect(current[0]?.getAttribute('href')).toBe(`/labs/${lab.path}${tab}`);
      TestBed.resetTestingModule();
    }
    expect(errors).not.toHaveBeenCalled();
  });
});
