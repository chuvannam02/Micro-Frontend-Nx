import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { RouterModule } from '@angular/router';
import { loadRemoteModule } from '@nrwl/angular/mfe';
import { AppComponent } from './app.component';
import { RemoteUnavailableModule } from './remote-unavailable.module';

const remote = (name: string) => () =>
  loadRemoteModule(name, './Module')
    .then((m) => m.RemoteEntryModule)
    .catch((err) => {
      console.error(`Không tải được remote "${name}"`, err);
      return RemoteUnavailableModule;
    });

@NgModule({
  declarations: [AppComponent],
  imports: [
    BrowserModule,
    RouterModule.forRoot([
      { path: '', pathMatch: 'full', redirectTo: 'products' },
      { path: 'products', loadChildren: remote('products') },
      { path: 'cart', loadChildren: remote('cart') },
      { path: 'orders', loadChildren: remote('orders') },
    ]),
  ],
  bootstrap: [AppComponent],
})
export class AppModule {}
