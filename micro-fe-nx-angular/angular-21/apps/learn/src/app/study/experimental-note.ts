import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-experimental-note',
  template: `
    <p class="warning">
      API thử nghiệm ở Angular 21, có thể thay đổi. Chưa nên dùng cho phần quan
      trọng của dự án thật.
    </p>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExperimentalNote {}
