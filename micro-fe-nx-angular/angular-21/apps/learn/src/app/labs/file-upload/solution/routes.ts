import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { inject } from '@angular/core';
import { CanDeactivateFn, Routes } from '@angular/router';
import { fakeUploadServer } from '../fake-server';
import { CONFIRM } from '../types';
import { UploadPage } from './upload-page';

const askBeforeLeaving: CanDeactivateFn<UploadPage> = ({ store }) =>
  !store.busy() ||
  inject(CONFIRM)('Các file đang tải sẽ bị dừng. Bạn vẫn muốn rời trang?');

export const routes: Routes = [
  {
    path: '',
    component: UploadPage,
    canDeactivate: [askBeforeLeaving],
    // Trang này có HttpClient riêng, để request đi tới server giả.
    providers: [provideHttpClient(withInterceptors([fakeUploadServer]))],
  },
];
