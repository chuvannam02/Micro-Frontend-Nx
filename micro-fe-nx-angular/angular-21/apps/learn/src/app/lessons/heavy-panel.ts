import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Giả làm phần nặng (biểu đồ, trình soạn thảo). Chỉ được tải khi cần. */
@Component({
  selector: 'app-heavy-panel',
  template: `<p data-testid="heavy">Phần nặng đã được tải.</p>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeavyPanel {}
