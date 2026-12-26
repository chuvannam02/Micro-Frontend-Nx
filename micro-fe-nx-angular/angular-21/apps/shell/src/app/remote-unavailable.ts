import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-remote-unavailable',
  template: '<p>Chức năng này tạm thời không khả dụng. Hãy tải lại trang.</p>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RemoteUnavailable {}
