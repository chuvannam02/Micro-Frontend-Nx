import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LESSONS } from '../lessons';
import { CONTENT, Question } from './content';
import { PROGRESS_KEY, Progress } from './progress';
import { QUIZ_SIZE, drawQuiz } from './quiz';
import { Study } from './study';

const POOL = CONTENT['signal'].questions;

describe('Nội dung', () => {
  it('bài nào cũng có checklist và đủ câu cho hai lượt khác nhau', () => {
    expect(Object.keys(CONTENT)).toEqual(LESSONS.map((lesson) => lesson.path));
    for (const { checklist, questions } of Object.values(CONTENT)) {
      expect(checklist.length).toBeGreaterThanOrEqual(3);
      expect(questions.length).toBeGreaterThanOrEqual(QUIZ_SIZE * 2);
    }
  });

  it('bốn đáp án của mỗi câu đều khác nhau', () => {
    for (const { questions } of Object.values(CONTENT))
      for (const { ask, answer, wrong } of questions)
        expect(new Set([answer, ...wrong]).size, ask).toBe(4);
  });

  it('không đoán được đáp án nhờ độ dài', () => {
    const all = Object.values(CONTENT).flatMap((lesson) => lesson.questions);
    const longest = all.filter(({ answer, wrong }) =>
      wrong.every((option) => option.length < answer.length),
    );
    expect(longest.length / all.length).toBeLessThan(0.4);
  });
});

describe('Rút câu hỏi', () => {
  it('làm lại thì ra toàn câu khác', () => {
    const first = drawQuiz(POOL);
    const second = drawQuiz(POOL, first);
    const asked = [...first, ...second].map((item) => item.question);
    expect(new Set(asked).size).toBe(QUIZ_SIZE * 2);
  });

  it('đáp án đúng xuất hiện ở cả bốn vị trí', () => {
    const positions = new Set<number>();
    for (let i = 0; i < 200; i++)
      for (const { question, options } of drawQuiz(POOL)) {
        expect(options).toHaveLength(4);
        positions.add(options.indexOf(question.answer));
      }
    expect([...positions].sort()).toEqual([0, 1, 2, 3]);
  });
});

describe('Làm bài', () => {
  let fixture: ComponentFixture<Study>;
  let root: HTMLElement;

  beforeEach(async () => {
    localStorage.clear();
    fixture = TestBed.createComponent(Study);
    fixture.componentRef.setInput('path', 'signal');
    root = fixture.nativeElement;
    await fixture.whenStable();
  });
  afterEach(() => localStorage.clear());

  const plain = (text: string | null) => (text ?? '').replace(/[`\s]/g, '');
  const cards = () => [...root.querySelectorAll('fieldset')];
  const find = (card: Element): Question => {
    const legend = plain(card.querySelector('legend')?.textContent ?? '');
    const found = Object.values(CONTENT)
      .flatMap((lesson) => lesson.questions)
      .find(({ ask }) => legend.endsWith(plain(ask)));
    if (!found) throw new Error(`Không nhận ra câu: ${legend}`);
    return found;
  };
  const choose = async (card: Element, option: string) => {
    [...card.querySelectorAll('button')]
      .find((button) => plain(button.textContent) === plain(option))
      ?.click();
    await fixture.whenStable();
  };
  const clickText = async (text: string) => {
    [...root.querySelectorAll('button')]
      .find((button) => button.textContent?.includes(text))
      ?.click();
    await fixture.whenStable();
  };

  it('chọn sai: chỉ ra đáp án đúng, giải thích, không cho chọn lại', async () => {
    const [card] = cards();
    const question = find(card);
    await choose(card, question.wrong[0]);
    expect(card.textContent).toContain('Chưa đúng.');
    expect(plain(card.textContent)).toContain(plain(question.why));
    expect(plain(card.querySelector('.right')?.textContent ?? '')).toBe(
      plain(question.answer) + '(đápánđúng)',
    );
    expect(card.querySelectorAll('button:enabled').length).toBe(0);
  });

  it('có câu sai thì chưa đạt, làm lại đúng hết thì hoàn thành', async () => {
    const first = cards().map(find);
    await choose(cards()[0], first[0].wrong[0]);
    await choose(cards()[1], first[1].answer);
    await choose(cards()[2], first[2].answer);
    expect(root.textContent).toContain('Kết quả: 2/3');
    const progress = TestBed.inject(Progress);
    expect(progress.hasPassed('signal')).toBe(false);

    await clickText('Làm lại');
    const second = cards().map(find);
    expect(second.some((question) => first.includes(question))).toBe(false);
    for (const card of cards()) await choose(card, find(card).answer);
    expect(root.textContent).toContain('Kết quả: 3/3');
    expect(progress.isDone('signal')).toBe(false);

    for (const box of root.querySelectorAll('input')) box.click();
    await fixture.whenStable();
    expect(progress.isDone('signal')).toBe(true);
    expect(root.textContent).toContain('Bạn đã hoàn thành bài này.');
    expect(localStorage.getItem(PROGRESS_KEY)).toContain('"passed":["signal"]');
  });

  it('chuyển bài thì đổi câu hỏi và xoá lựa chọn cũ', async () => {
    await choose(cards()[0], find(cards()[0]).answer);
    fixture.componentRef.setInput('path', 'effect');
    await fixture.whenStable();
    for (const card of cards()) {
      expect(CONTENT['effect'].questions).toContain(find(card));
      expect(card.querySelectorAll('button:enabled').length).toBe(4);
    }
  });

  it('tiến độ lưu bị hỏng thì vẫn mở được', () => {
    localStorage.setItem(PROGRESS_KEY, 'không phải JSON');
    TestBed.resetTestingModule();
    expect(TestBed.inject(Progress).isDone('signal')).toBe(false);
  });
});
