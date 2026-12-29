import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import {
  FieldTree,
  FormRoot,
  TreeValidationResult,
  form,
} from '@angular/forms/signals';
import { BookingApi } from '../booking-api';
import { emptyBooking } from '../types';
import { bookingRules } from './booking-rules';
import { ContactStep } from './contact-step';
import { clearDraft, loadDraft, saveDraft } from './draft';
import { PassengersStep } from './passengers-step';
import { totalPrice } from './price';
import { ReviewStep } from './review-step';
import { TripStep } from './trip-step';

interface Step {
  title: string;
  /** Phần của form phải đúng hết thì mới sang được bước sau. */
  part: FieldTree<unknown>;
}

@Component({
  selector: 'app-multi-step-form',
  imports: [ContactStep, FormRoot, PassengersStep, ReviewStep, TripStep],
  template: `
    @if (code(); as code) {
      <p role="status">
        Đặt vé thành công. Mã đặt vé của bạn là
        <strong data-testid="code">{{ code }}</strong>
      </p>
      <button type="button" (click)="startOver()">Đặt vé khác</button>
    } @else {
      @let current = steps[step()];
      @let sending = booking().submitting();
      <ol aria-label="Các bước">
        @for (item of steps; track item.title) {
          <li>
            <button
              type="button"
              [attr.aria-current]="item === current ? 'step' : null"
              [disabled]="sending || $index > furthestStep()"
              (click)="step.set($index)"
            >
              {{ $index + 1 }}. {{ item.title }}
            </button>
          </li>
        }
      </ol>

      <form [formRoot]="current.part">
        <h3>{{ current.title }}</h3>
        @switch (step()) {
          @case (0) {
            <app-trip-step [trip]="booking.trip" />
          }
          @case (1) {
            <app-passengers-step [passengers]="booking.passengers" />
          }
          @case (2) {
            <app-contact-step [contact]="booking.contact" />
          }
          @default {
            <app-review-step [booking]="booking().value()" />
          }
        }

        <p>
          Tổng tiền: <strong data-testid="total">{{ total() }} đ</strong>
        </p>
        @if (step() > 0) {
          <button
            type="button"
            [disabled]="sending"
            (click)="step.set(step() - 1)"
          >
            Quay lại
          </button>
        }
        @if (step() < lastStep) {
          <button type="submit">Tiếp tục</button>
        } @else {
          <button type="submit" [disabled]="sending">Đặt vé</button>
        }
      </form>
    }
  `,
  styles: `
    ol {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      list-style: none;
      margin: 0;
      padding: 0;
    }

    li button {
      background: none;
      border: 1px solid var(--line);
      border-radius: 6px;
      color: inherit;
      margin: 0;
    }

    li button:disabled {
      opacity: 0.6;
    }

    li [aria-current] {
      border-color: var(--accent);
      color: var(--accent);
      font-weight: 600;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MultiStepForm {
  private readonly api = inject(BookingApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);

  private readonly model = signal(loadDraft());
  protected readonly booking = form(this.model, bookingRules, {
    submission: { action: () => this.finishStep() },
  });

  protected readonly steps: readonly Step[] = [
    { title: 'Chuyến đi', part: this.booking.trip },
    { title: 'Hành khách', part: this.booking.passengers },
    { title: 'Liên hệ', part: this.booking.contact },
    { title: 'Xem lại', part: this.booking },
  ];
  protected readonly lastStep = this.steps.length - 1;
  protected readonly step = signal(0);

  /** Bước xa nhất mở được: bước đầu tiên còn sai, hoặc bước cuối. */
  protected readonly furthestStep = computed(() => {
    const wrong = this.steps.findIndex(({ part }) => part().invalid());
    return wrong === -1 ? this.lastStep : wrong;
  });

  protected readonly total = computed(() =>
    totalPrice(this.model()).toLocaleString('vi-VN'),
  );

  /** Mã đặt vé. Chỉ có sau khi server nhận đơn. */
  protected readonly code = signal<string | undefined>(undefined);

  /** Tên ô mà server dùng, ứng với ô trong form và bước có ô đó. */
  private readonly serverFields = {
    'trip.departDate': { field: this.booking.trip.departDate, step: 0 },
    'contact.email': { field: this.booking.contact.email, step: 2 },
  };

  constructor() {
    effect(() => saveDraft(this.model()));
  }

  protected startOver(): void {
    this.booking().reset(emptyBooking());
    this.step.set(0);
    this.code.set(undefined);
  }

  /**
   * Chạy khi gửi `<form>` mà bước đang mở đã đúng hết. Các bước khác không
   * được xét, vì `[formRoot]` chỉ gắn với phần form của bước đang mở.
   */
  private async finishStep(): Promise<TreeValidationResult> {
    if (this.step() === this.lastStep) return this.send();
    this.step.update((step) => step + 1);
    return undefined;
  }

  private async send(): Promise<TreeValidationResult> {
    const result = await this.api.book(this.model());
    if (result.ok) {
      clearDraft();
      this.code.set(result.code);
      return undefined;
    }
    // Người dùng đã rời trang trong lúc chờ thì không còn gì để vẽ.
    if (this.destroyRef.destroyed) return undefined;

    const { field, step } = this.serverFields[result.field];
    this.step.set(step);
    // Ô này chỉ có trên trang sau khi Angular vẽ xong bước vừa mở.
    afterNextRender(() => field().focusBoundControl(), {
      injector: this.injector,
    });
    return { kind: 'server', message: result.message, fieldTree: field };
  }
}
