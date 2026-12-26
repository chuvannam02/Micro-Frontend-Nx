import type { NativeFederationResult } from '@angular-architects/native-federation-v4';
import { Routes } from '@angular/router';
import { RemoteUnavailable } from './remote-unavailable';

export const appRoutes = (nf: NativeFederationResult): Routes => {
  const remote = (name: string) => () =>
    nf
      .loadRemoteModule<{ appRoutes: Routes }>(name, './Routes')
      .then((m) => m.appRoutes)
      .catch((err): Routes => {
        console.error(`Không tải được remote "${name}"`, err);
        return [{ path: '**', component: RemoteUnavailable }];
      });

  return [
    { path: '', pathMatch: 'full', redirectTo: 'products' },
    { path: 'products', loadChildren: remote('products') },
    { path: 'cart', loadChildren: remote('cart') },
    { path: 'orders', loadChildren: remote('orders') },
  ];
};
