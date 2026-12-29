import { Directive, input } from '@angular/core';
import { Role } from '../types';

/** Chặng 5. Dùng dạng `*appHasRole="'admin'"`. Chưa có template nào dùng. */
@Directive({ selector: '[appHasRole]' })
export class HasRole {
  readonly appHasRole = input.required<Role>();
}
