import type { NativeFederationResult } from '@angular-architects/native-federation-v4';
import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { appRoutes } from './app.routes';

export const appConfig = (nf: NativeFederationResult): ApplicationConfig => ({
  providers: [
    provideBrowserGlobalErrorListeners(),
    // withComponentInputBinding: remote nhận tham số URL qua input(), ví dụ Reviews.id
    provideRouter(appRoutes(nf), withComponentInputBinding()),
  ],
});
