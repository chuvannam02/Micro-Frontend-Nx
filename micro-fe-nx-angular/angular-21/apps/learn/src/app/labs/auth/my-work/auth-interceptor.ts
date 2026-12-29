import { HttpInterceptorFn } from '@angular/common/http';

/** Chặng 3. Đã khai báo trong `routes.ts`, hiện cho mọi request đi qua như cũ. */
export const authInterceptor: HttpInterceptorFn = (req, next) => next(req);
