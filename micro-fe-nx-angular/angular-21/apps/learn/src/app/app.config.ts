import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { appRoutes } from './app.routes';
import { demoInterceptors } from './lessons/12-interceptors';

// Angular 21 mặc định là zoneless nên không cần khai báo gì thêm (xem bài 9).
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withInterceptors(demoInterceptors)),
    provideRouter(appRoutes, withComponentInputBinding()),
  ],
};
