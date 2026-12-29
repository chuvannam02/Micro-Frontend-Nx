import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { Routes } from '@angular/router';
import { fakeUploadServer } from '../fake-server';
import { UploadPage } from './upload-page';

export const routes: Routes = [
  {
    path: '',
    component: UploadPage,
    // Trang này có HttpClient riêng, để request đi tới server giả.
    providers: [provideHttpClient(withInterceptors([fakeUploadServer]))],
  },
];
