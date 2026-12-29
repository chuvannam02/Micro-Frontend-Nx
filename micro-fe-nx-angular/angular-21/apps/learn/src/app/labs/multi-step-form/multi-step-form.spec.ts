import { TestBed } from '@angular/core/testing';
import { Subject, firstValueFrom } from 'rxjs';
import { Page, open } from '../../testing/page';
import { BookingApi, BookingResult } from './booking-api';
import * as myWork from './my-work';
import * as solution from './solution';
import {
  Booking,
  MAX_PASSENGERS,
  MESSAGES,
  MultiStepFormWork,
  PLACES,
  TODAY,
} from './types';

const STEPS = ['Chuyến đi', 'Hành khách', 'Liên hệ', 'Xem lại'];

/** Đơn đúng mà các test điền vào form. Hôm nay trong test là 10/03/2026. */
const BOOKING: Booking = {
  trip: {
    from: 'Hà Nội',
    to: 'Đà Nẵng',
    departDate: '2026-03-15',
    roundTrip: false,
    returnDate: '',
  },
  passengers: [{ name: 'Nguyễn Văn An', ticket: 'adult' }],
  contact: { email: 'an@example.com', phone: '0912345678' },
};

/** Bấm nút, rồi chờ cả phần chạy bất đồng bộ sau cú bấm. */
async function press(page: Page, label: string): Promise<void> {
  await page.click(label);
  await new Promise((resolve) => setTimeout(resolve));
  await page.fixture.whenStable();
}

async function fillTrip(page: Page): Promise<void> {
  await page.fill('Điểm đi', BOOKING.trip.from);
  await page.fill('Điểm đến', BOOKING.trip.to);
  await page.fill('Ngày đi', BOOKING.trip.departDate);
}

const fillPassenger = (page: Page): Promise<void> =>
  page.fill('Họ tên', BOOKING.passengers[0].name);

async function fillContact(page: Page): Promise<void> {
  await page.fill('Email', BOOKING.contact.email);
  await page.fill('Số điện thoại', BOOKING.contact.phone);
}

/** Đi từ bước đầu tới `step` bằng nút `Tiếp tục`, điền đúng mọi ô trên đường. */
async function walkTo(page: Page, step: string): Promise<void> {
  const fills = [fillTrip, fillPassenger, fillContact];
  for (const fill of fills.slice(0, STEPS.indexOf(step))) {
    await fill(page);
    await press(page, 'Tiếp tục');
  }
  expect(currentStep(page)).toBe(step);
}

/** Bước có `aria-current="step"`. Nhiều bước cùng có thì kể ra hết. */
const currentStep = (page: Page): string =>
  [...page.root.querySelectorAll('[aria-current="step"]')]
    .map((item) => STEPS.find((step) => item.textContent?.includes(step)))
    .join(', ');

/** Các bước không bị khoá trong danh sách bước. */
const openSteps = (page: Page): string[] =>
  STEPS.filter((step) => !page.button(step).disabled);

/** Lỗi của một ô, tìm bằng `aria-describedby`. */
function errorOf(page: Page, label: string): string {
  const ids = page.field(label).getAttribute('aria-describedby') ?? '';
  return ids
    .split(' ')
    .map((id) => document.getElementById(id)?.textContent ?? '')
    .join(' ')
    .trim();
}

function expectError(page: Page, label: string, message: string): void {
  expect(errorOf(page, label), `lỗi của ô "${label}"`).toContain(message);
}

function expectNoError(page: Page, ...labels: string[]): void {
  for (const label of labels)
    expect(errorOf(page, label), `lỗi của ô "${label}"`).toBe('');
}

const hasField = (page: Page, label: string): boolean =>
  [...page.root.querySelectorAll('label')].some((item) =>
    item.textContent?.trim().startsWith(label),
  );

/** Phần của hành khách thứ `index`, tính từ 0. */
const passenger = (page: Page, index: number): Page =>
  page.within('[data-testid="passenger"]', index);

const names = (page: Page): string[] =>
  [...page.root.querySelectorAll('[data-testid="passenger"]')].map(
    (_, index) => passenger(page, index).field('Họ tên').value,
  );

/** Tổng tiền, chỉ lấy các chữ số. */
const total = (page: Page): number =>
  Number(page.text('total').replace(/\D/g, ''));

function check(work: MultiStepFormWork, stagesDone: number): void {
  const book = vi.fn<BookingApi['book']>();

  /** Mở trang như vừa tải lại: bộ nhớ trống, chỉ còn `localStorage`. */
  async function load(): Promise<Page> {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        { provide: TODAY, useValue: '2026-03-10' },
        { provide: BookingApi, useValue: { book } },
      ],
    });
    return open(work.MultiStepForm);
  }

  /** Chờ tới khi bản nháp trong `localStorage` có đoạn chữ này. */
  const waitForDraft = (text: string): Promise<void> =>
    vi.waitFor(
      () => expect(localStorage.getItem(work.DRAFT_KEY) ?? '').toContain(text),
      { timeout: 2000 },
    );

  /** Đi hết các bước rồi bấm `Đặt vé`. */
  async function send(page: Page): Promise<void> {
    await walkTo(page, 'Xem lại');
    await press(page, 'Đặt vé');
  }

  beforeEach(() => {
    localStorage.clear();
    book.mockReset();
    book.mockResolvedValue({ ok: true, code: 'VX123456' });
  });
  afterEach(() => localStorage.clear());

  describe.skipIf(stagesDone < 1)('Chặng 1: một form, bước đầu tiên', () => {
    it('mở ra có đủ bốn ô, chưa ô nào hiện lỗi', async () => {
      const page = await load();
      for (const label of ['Điểm đi', 'Điểm đến']) {
        const options = [...page.field(label).querySelectorAll('option')];
        const values = options.map((option) => option.value);
        expect(values, label).toEqual(expect.arrayContaining([...PLACES]));
      }
      expect(page.field('Ngày đi').type).toBe('date');
      expect(page.field('Khứ hồi').type).toBe('checkbox');
      expectNoError(page, 'Điểm đi', 'Điểm đến', 'Ngày đi', 'Khứ hồi');
    });

    it('rời khỏi một ô trống thì chỉ ô đó báo lỗi', async () => {
      const page = await load();
      await page.leave('Điểm đi');
      expectError(page, 'Điểm đi', MESSAGES.fromRequired);
      expectNoError(page, 'Điểm đến', 'Ngày đi');
    });

    it('bấm Tiếp tục khi còn trống thì ba ô bắt buộc cùng báo lỗi', async () => {
      const page = await load();
      await press(page, 'Tiếp tục');
      expectError(page, 'Điểm đi', MESSAGES.fromRequired);
      expectError(page, 'Điểm đến', MESSAGES.toRequired);
      expectError(page, 'Ngày đi', MESSAGES.departRequired);
      expectNoError(page, 'Khứ hồi');
    });

    it('Điểm đến phải khác Điểm đi, hai ô cùng trống thì không tính', async () => {
      const page = await load();
      await page.leave('Điểm đến');
      expect(errorOf(page, 'Điểm đến')).not.toContain(MESSAGES.samePlace);

      await page.fill('Điểm đi', 'Huế');
      await page.fill('Điểm đến', 'Huế');
      expectError(page, 'Điểm đến', MESSAGES.samePlace);

      await page.fill('Điểm đi', 'Vinh');
      expectNoError(page, 'Điểm đến');
    });

    it('Ngày đi không được trước hôm nay, đúng hôm nay thì được', async () => {
      const page = await load();
      await page.fill('Ngày đi', '2026-03-09');
      await page.leave('Ngày đi');
      expectError(page, 'Ngày đi', MESSAGES.departInPast);
      await page.fill('Ngày đi', '2026-03-10');
      expectNoError(page, 'Ngày đi');
    });

    it('chưa rời khỏi ô thì chưa báo lỗi', async () => {
      const page = await load();
      await page.fill('Ngày đi', '2026-03-09');
      expectNoError(page, 'Ngày đi');
    });
  });

  describe.skipIf(stagesDone < 2)('Chặng 2: đi qua bốn bước', () => {
    it('Tiếp tục chỉ sang bước sau khi bước đang mở đã đúng', async () => {
      const page = await load();
      await press(page, 'Tiếp tục');
      expect(currentStep(page)).toBe('Chuyến đi');
      expectError(page, 'Điểm đi', MESSAGES.fromRequired);

      await walkTo(page, 'Hành khách');
      await press(page, 'Tiếp tục');
      expect(currentStep(page)).toBe('Hành khách');
      expectError(page, 'Họ tên', MESSAGES.nameRequired);

      await fillPassenger(page);
      await press(page, 'Tiếp tục');
      expect(currentStep(page)).toBe('Liên hệ');
      await press(page, 'Tiếp tục');
      expect(currentStep(page)).toBe('Liên hệ');
      expectError(page, 'Email', MESSAGES.emailRequired);
      expectError(page, 'Số điện thoại', MESSAGES.phoneRequired);

      await fillContact(page);
      await press(page, 'Tiếp tục');
      expect(currentStep(page)).toBe('Xem lại');
    });

    it('vừa sang bước mới thì bước đó chưa hiện lỗi', async () => {
      const page = await load();
      await walkTo(page, 'Hành khách');
      expect(page.field('Loại vé').value).toBe('adult');
      expectNoError(page, 'Họ tên', 'Loại vé');
      await fillPassenger(page);
      await press(page, 'Tiếp tục');
      expectNoError(page, 'Email', 'Số điện thoại');
    });

    it('Email và Số điện thoại phải đúng dạng', async () => {
      const page = await load();
      await walkTo(page, 'Liên hệ');
      await page.fill('Email', 'an.example.com');
      await page.leave('Email');
      expectError(page, 'Email', MESSAGES.emailFormat);
      await page.leave('Số điện thoại');
      for (const phone of ['091234567', '09123456789', '1912345678']) {
        await page.fill('Số điện thoại', phone);
        expectError(page, 'Số điện thoại', MESSAGES.phoneFormat);
      }
      await fillContact(page);
      expectNoError(page, 'Email', 'Số điện thoại');
    });

    it('Quay lại không làm mất dữ liệu của bước nào', async () => {
      const page = await load();
      await walkTo(page, 'Liên hệ');
      await page.fill('Email', BOOKING.contact.email);
      await press(page, 'Quay lại');
      expect(currentStep(page)).toBe('Hành khách');
      expect(page.field('Họ tên').value).toBe(BOOKING.passengers[0].name);
      await press(page, 'Quay lại');
      expect(currentStep(page)).toBe('Chuyến đi');
      expect(page.field('Điểm đi').value).toBe(BOOKING.trip.from);
      expect(page.field('Điểm đến').value).toBe(BOOKING.trip.to);
      expect(page.field('Ngày đi').value).toBe(BOOKING.trip.departDate);

      await press(page, 'Tiếp tục');
      await press(page, 'Tiếp tục');
      expect(page.field('Email').value).toBe(BOOKING.contact.email);
    });

    it('chỉ nút của bước đang mở có aria-current="step"', async () => {
      const page = await load();
      expect(currentStep(page)).toBe('Chuyến đi');
      await walkTo(page, 'Liên hệ');
      expect(currentStep(page)).toBe('Liên hệ');
      await press(page, 'Quay lại');
      expect(currentStep(page)).toBe('Hành khách');
    });

    it('mở thẳng được bước nào mà mọi bước trước nó đã đúng', async () => {
      const page = await load();
      expect(openSteps(page)).toEqual(['Chuyến đi']);
      await fillTrip(page);
      expect(openSteps(page)).toEqual(['Chuyến đi', 'Hành khách']);
      await press(page, 'Hành khách');
      expect(currentStep(page)).toBe('Hành khách');
    });

    it('xoá một ô bắt buộc thì các bước sau khoá ngay, điền lại thì mở ngay', async () => {
      const page = await load();
      await walkTo(page, 'Xem lại');
      expect(openSteps(page)).toEqual(STEPS);
      await press(page, 'Chuyến đi');
      expect(currentStep(page)).toBe('Chuyến đi');
      await page.fill('Ngày đi', '');
      expect(openSteps(page)).toEqual(['Chuyến đi']);
      await page.fill('Ngày đi', BOOKING.trip.departDate);
      expect(openSteps(page)).toEqual(STEPS);
      await press(page, 'Xem lại');
      expect(currentStep(page)).toBe('Xem lại');
    });

    it('Xem lại hiện đủ những gì đã nhập', async () => {
      const page = await load();
      await walkTo(page, 'Xem lại');
      for (const text of [
        BOOKING.trip.from,
        BOOKING.trip.to,
        '15/03/2026',
        BOOKING.passengers[0].name,
        BOOKING.contact.email,
        BOOKING.contact.phone,
      ])
        expect(page.content).toContain(text);
    });
  });

  describe.skipIf(stagesDone < 3)('Chặng 3: các ô phụ thuộc nhau', () => {
    it('ô Ngày về chỉ có khi đánh dấu Khứ hồi', async () => {
      const page = await load();
      expect(hasField(page, 'Ngày về')).toBe(false);
      await page.check('Khứ hồi');
      expect(page.field('Ngày về').type).toBe('date');
      await page.check('Khứ hồi', false);
      expect(hasField(page, 'Ngày về')).toBe(false);
    });

    it('Ngày về bắt buộc và không được trước Ngày đi', async () => {
      const page = await load();
      await fillTrip(page);
      await page.check('Khứ hồi');
      await press(page, 'Tiếp tục');
      expect(currentStep(page)).toBe('Chuyến đi');
      expectError(page, 'Ngày về', MESSAGES.returnRequired);

      await page.fill('Ngày về', '2026-03-14');
      expectError(page, 'Ngày về', MESSAGES.returnTooEarly);
      await page.fill('Ngày đi', '2026-03-14');
      expectNoError(page, 'Ngày về');
      await press(page, 'Tiếp tục');
      expect(currentStep(page)).toBe('Hành khách');
    });

    it('bỏ dấu Khứ hồi thì Ngày về đang sai không chặn form nữa', async () => {
      const page = await load();
      await fillTrip(page);
      await page.check('Khứ hồi');
      await page.fill('Ngày về', '2026-03-01');
      await page.check('Khứ hồi', false);
      await press(page, 'Tiếp tục');
      expect(currentStep(page)).toBe('Hành khách');
    });

    it('Xem lại chỉ hiện ngày về khi đang là khứ hồi', async () => {
      const page = await load();
      await page.check('Khứ hồi');
      await page.fill('Ngày về', '2026-03-18');
      await walkTo(page, 'Xem lại');
      expect(page.content).toContain('18/03/2026');
      await press(page, 'Chuyến đi');
      await page.check('Khứ hồi', false);
      await press(page, 'Xem lại');
      expect(page.content).not.toContain('18/03/2026');
    });

    it('thêm được tới 5 người, xoá được tới khi còn một', async () => {
      const page = await load();
      await walkTo(page, 'Hành khách');
      for (let count = 1; count < MAX_PASSENGERS; count++) {
        expect(names(page).length).toBe(count);
        expect(page.button('Thêm hành khách').disabled).toBe(false);
        await press(page, 'Thêm hành khách');
      }
      expect(names(page).length).toBe(MAX_PASSENGERS);
      expect(page.button('Thêm hành khách').disabled).toBe(true);

      for (let count = MAX_PASSENGERS; count > 1; count--) {
        expect(page.button('Xoá hành khách 1').disabled).toBe(false);
        await press(page, 'Xoá hành khách 1');
      }
      expect(names(page).length).toBe(1);
      expect(page.button('Xoá hành khách 1').disabled).toBe(true);
    });

    it('mỗi người có ô riêng, xoá ai thì chỉ người đó mất', async () => {
      const page = await load();
      await walkTo(page, 'Hành khách');
      await press(page, 'Thêm hành khách');
      await press(page, 'Thêm hành khách');
      for (const [index, name] of ['An', 'Bình', 'Chi'].entries())
        await passenger(page, index).fill('Họ tên', name);
      expect(names(page)).toEqual(['An', 'Bình', 'Chi']);
      await press(page, 'Xoá hành khách 2');
      expect(names(page)).toEqual(['An', 'Chi']);
    });

    it('ai cũng phải có Họ tên, lỗi hiện ở đúng người còn thiếu', async () => {
      const page = await load();
      await walkTo(page, 'Hành khách');
      await press(page, 'Thêm hành khách');
      await passenger(page, 0).fill('Họ tên', 'An');
      await press(page, 'Tiếp tục');
      expect(currentStep(page)).toBe('Hành khách');
      expectNoError(passenger(page, 0), 'Họ tên');
      expectError(passenger(page, 1), 'Họ tên', MESSAGES.nameRequired);
    });

    it('Xem lại hiện họ tên của mọi hành khách', async () => {
      const page = await load();
      await walkTo(page, 'Hành khách');
      await press(page, 'Thêm hành khách');
      await passenger(page, 0).fill('Họ tên', 'Trần Văn Bình');
      await passenger(page, 1).fill('Họ tên', 'Lê Thị Chi');
      await press(page, 'Tiếp tục');
      await fillContact(page);
      await press(page, 'Tiếp tục');
      expect(currentStep(page)).toBe('Xem lại');
      expect(page.content).toContain('Trần Văn Bình');
      expect(page.content).toContain('Lê Thị Chi');
    });

    it('phải có một người lớn, lỗi này không nằm ở ô của ai', async () => {
      const page = await load();
      await walkTo(page, 'Hành khách');
      await fillPassenger(page);
      await page.fill('Loại vé', 'child');
      await press(page, 'Tiếp tục');
      expect(currentStep(page)).toBe('Hành khách');
      expect(page.content).toContain(MESSAGES.noAdult);
      expectNoError(page, 'Họ tên', 'Loại vé');

      await press(page, 'Thêm hành khách');
      await passenger(page, 1).fill('Họ tên', 'Bình');
      expect(page.content).not.toContain(MESSAGES.noAdult);
      await press(page, 'Tiếp tục');
      expect(currentStep(page)).toBe('Liên hệ');
    });

    it('tổng tiền tự đổi theo khứ hồi, số người và loại vé', async () => {
      const page = await load();
      expect(total(page)).toBe(350_000);
      await page.check('Khứ hồi');
      expect(total(page)).toBe(700_000);
      await page.check('Khứ hồi', false);

      await walkTo(page, 'Hành khách');
      await press(page, 'Thêm hành khách');
      expect(total(page)).toBe(700_000);
      await passenger(page, 1).fill('Loại vé', 'child');
      expect(total(page)).toBe(600_000);
      await press(page, 'Xoá hành khách 2');
      expect(total(page)).toBe(350_000);

      await fillPassenger(page);
      await press(page, 'Tiếp tục');
      expect(total(page)).toBe(350_000);
      await fillContact(page);
      await press(page, 'Tiếp tục');
      expect(total(page)).toBe(350_000);
    });
  });

  describe.skipIf(stagesDone < 4)('Chặng 4: bản nháp', () => {
    it('tải lại trang thì mọi ô đã nhập vẫn còn', async () => {
      let page = await load();
      await page.check('Khứ hồi');
      await page.fill('Ngày về', '2026-03-18');
      await walkTo(page, 'Hành khách');
      await press(page, 'Thêm hành khách');
      await passenger(page, 0).fill('Họ tên', 'An');
      await passenger(page, 1).fill('Họ tên', 'Bình');
      await passenger(page, 1).fill('Loại vé', 'child');
      await press(page, 'Tiếp tục');
      await page.fill('Email', 'an@');
      await waitForDraft('an@');

      page = await load();
      await press(page, 'Chuyến đi');
      expect(page.field('Điểm đi').value).toBe(BOOKING.trip.from);
      expect(page.field('Điểm đến').value).toBe(BOOKING.trip.to);
      expect(page.field('Ngày đi').value).toBe(BOOKING.trip.departDate);
      expect(page.field('Khứ hồi')).toHaveProperty('checked', true);
      expect(page.field('Ngày về').value).toBe('2026-03-18');
      await press(page, 'Hành khách');
      expect(names(page)).toEqual(['An', 'Bình']);
      expect(passenger(page, 1).field('Loại vé').value).toBe('child');
      await press(page, 'Liên hệ');
      expect(page.field('Email').value).toBe('an@');
    });

    const { trip, passengers, contact } = BOOKING;
    it.each([
      ['không phải JSON', '{"trip":{"from":"Hà'],
      ['là JSON nhưng không phải đơn đặt vé', 'null'],
      ['thiếu cả một bước', JSON.stringify({ trip, contact })],
      [
        'thiếu một ô',
        JSON.stringify({ trip, passengers, contact: { email: 'an@b.vn' } }),
      ],
      ['có trường khác kiểu', JSON.stringify({ trip, passengers: 2, contact })],
      [
        'có nơi không còn trong PLACES',
        JSON.stringify({
          trip: { ...trip, from: 'Sa Pa' },
          passengers,
          contact,
        }),
      ],
      [
        'có loại vé không còn trong PRICES',
        JSON.stringify({
          trip,
          passengers: [{ name: 'An', ticket: 'vip' }],
          contact,
        }),
      ],
    ])('bỏ qua bản nháp %s', async (_, draft) => {
      localStorage.setItem(work.DRAFT_KEY, draft);
      const page = await load();
      expect(page.field('Điểm đi').value).toBe('');
      expect(openSteps(page)).toEqual(['Chuyến đi']);
      await walkTo(page, 'Xem lại');
      expect(total(page)).toBe(350_000);
    });
  });

  describe.skipIf(stagesDone < 5)('Chặng 5: gửi đơn', () => {
    it('gửi cả đơn đúng một lần, khoá các nút trong lúc chờ', async () => {
      const answer = new Subject<BookingResult>();
      book.mockReturnValue(firstValueFrom(answer));
      const page = await load();
      await send(page);
      expect(book).toHaveBeenCalledTimes(1);
      const [sent] = book.mock.calls[0];
      expect(JSON.parse(JSON.stringify(sent))).toEqual(BOOKING);
      expect(page.button('Đặt vé').disabled).toBe(true);
      expect(page.button('Quay lại').disabled).toBe(true);
      expect(openSteps(page)).toEqual([]);

      answer.next({ ok: true, code: 'VX000001' });
      await vi.waitFor(() => expect(page.text('code')).toContain('VX000001'));
    });

    const refusals = [
      {
        field: 'trip.departDate',
        label: 'Ngày đi',
        step: 'Chuyến đi',
        typing: ['', '2026-04-01'],
      },
      {
        field: 'contact.email',
        label: 'Email',
        step: 'Liên hệ',
        typing: ['an', 'an@example.vn'],
      },
    ] as const;

    it.each(refusals)(
      'server từ chối $label: mở bước có ô đó, hiện lời nhắn, focus sẵn vào ô',
      async ({ field, label, step }) => {
        book.mockResolvedValue({ ok: false, field, message: 'Hết chỗ rồi.' });
        const page = await load();
        await send(page);
        await vi.waitFor(() => {
          expect(currentStep(page)).toBe(step);
          expectError(page, label, 'Hết chỗ rồi.');
          const focused = document.activeElement === page.field(label);
          expect(focused, `ô "${label}" được focus`).toBe(true);
        });
      },
    );

    it.each(refusals)(
      'gõ lại $label thì lời nhắn của server mất, form không tự nhảy bước',
      async ({ field, label, step, typing }) => {
        book.mockResolvedValue({ ok: false, field, message: 'Hết chỗ rồi.' });
        const page = await load();
        await send(page);
        await vi.waitFor(() => expect(currentStep(page)).toBe(step));
        for (const value of typing) {
          await page.fill(label, value);
          expect(currentStep(page)).toBe(step);
          expect(errorOf(page, label)).not.toContain('Hết chỗ rồi.');
        }
        expectNoError(page, label);
      },
    );

    it('sửa xong thì gửi lại được', async () => {
      book.mockResolvedValueOnce({
        ok: false,
        field: 'trip.departDate',
        message: 'Hết chỗ rồi.',
      });
      const page = await load();
      await send(page);
      await vi.waitFor(() => expect(currentStep(page)).toBe('Chuyến đi'));
      await page.fill('Ngày đi', '2026-04-01');
      await press(page, 'Xem lại');
      await press(page, 'Đặt vé');
      await vi.waitFor(() => expect(page.text('code')).toContain('VX123456'));
      expect(book).toHaveBeenCalledTimes(2);
      expect(book.mock.calls[1][0].trip.departDate).toBe('2026-04-01');
    });

    it('Đặt vé khác mở lại form trống, chưa hiện lỗi', async () => {
      const page = await load();
      await send(page);
      await vi.waitFor(() => expect(page.text('code')).toContain('VX123456'));
      expect(() => page.button('Quay lại')).toThrow();

      await press(page, 'Đặt vé khác');
      expect(currentStep(page)).toBe('Chuyến đi');
      expect(page.field('Điểm đi').value).toBe('');
      expect(page.field('Ngày đi').value).toBe('');
      expectNoError(page, 'Điểm đi', 'Điểm đến', 'Ngày đi');
      await fillTrip(page);
      await press(page, 'Tiếp tục');
      expect(names(page)).toEqual(['']);
      expectNoError(page, 'Họ tên');
    });

    it('đặt xong thì bản nháp cũng hết', async () => {
      let page = await load();
      await walkTo(page, 'Xem lại');
      await waitForDraft(BOOKING.contact.phone);
      await press(page, 'Đặt vé');
      await vi.waitFor(() => expect(page.text('code')).toContain('VX123456'));

      page = await load();
      expect(page.field('Điểm đi').value).toBe('');
      expect(openSteps(page)).toEqual(['Chuyến đi']);
      const stored = localStorage.getItem(work.DRAFT_KEY) ?? '';
      expect(stored).not.toContain(BOOKING.contact.email);
    });
  });
}

describe('Bản mẫu', () => check(solution, 5));
describe('Bài làm của bạn', () => check(myWork, myWork.STAGES_DONE));
