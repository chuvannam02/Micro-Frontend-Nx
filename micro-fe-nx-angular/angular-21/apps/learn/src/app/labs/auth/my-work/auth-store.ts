import { Injectable, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { AuthStoreContract, User } from '../types';

/**
 * Class này được khai báo trong `providers` của `routes.ts`. Đừng đổi thành
 * `providedIn: 'root'`: khi đó `HttpClient` nó nhận được không đi qua server giả.
 */
@Injectable()
export class AuthStore implements AuthStoreContract {
  readonly user = signal<User | null>(null);
  readonly isLoggedIn = signal(false);

  login(): Observable<unknown> {
    throw new Error('Chặng 1 chưa làm');
  }

  logout(): Observable<unknown> {
    throw new Error('Chặng 1 chưa làm');
  }

  refresh(): Observable<unknown> {
    throw new Error('Chặng 3 chưa làm');
  }

  restore(): Observable<unknown> {
    throw new Error('Chặng 4 chưa làm');
  }
}
