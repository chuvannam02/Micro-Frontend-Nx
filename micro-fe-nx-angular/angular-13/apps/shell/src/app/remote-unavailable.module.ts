import { Component, NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'shop-remote-unavailable',
  template: '<p>Chức năng này tạm thời không khả dụng. Hãy tải lại trang.</p>',
})
export class RemoteUnavailableComponent {}

@NgModule({
  declarations: [RemoteUnavailableComponent],
  imports: [
    RouterModule.forChild([
      { path: '**', component: RemoteUnavailableComponent },
    ]),
  ],
})
export class RemoteUnavailableModule {}
