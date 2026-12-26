import { Component } from '@angular/core';

/** Khung chỉ dùng khi chạy remote độc lập. Shell chỉ tải RemoteEntryModule. */
@Component({
  selector: 'shop-root',
  template: '<router-outlet></router-outlet>',
})
export class AppComponent {}
