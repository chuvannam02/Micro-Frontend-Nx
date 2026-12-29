import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Component chính: giữ form, danh sách bước và các nút. */
@Component({
  selector: 'app-multi-step-form',
  template: `
    <p>
      Bắt đầu ở file
      <code>
        apps/learn/src/app/labs/multi-step-form/my-work/multi-step-form.ts
      </code>
    </p>
  `,
  styles: `
    code {
      overflow-wrap: anywhere;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MultiStepForm {}
