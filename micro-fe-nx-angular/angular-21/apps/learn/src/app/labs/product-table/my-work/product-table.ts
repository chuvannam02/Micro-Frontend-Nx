import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ServerPanel } from '../server-panel';

@Component({
  selector: 'app-product-table',
  imports: [ServerPanel],
  template: `
    <p>
      Chưa có gì ở đây. Làm chặng 1 trong
      <code>my-work/product-table.ts</code>.
    </p>

    <app-server-panel />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductTable {}
