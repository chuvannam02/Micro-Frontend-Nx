import {
  Directive,
  TemplateRef,
  ViewContainerRef,
  computed,
  effect,
  inject,
  input,
} from '@angular/core';
import { Role } from '../types';
import { AuthStore } from './auth-store';

/** `*appHasRole="'admin'"`: chỉ hiện khi người dùng có vai trò này. */
@Directive({ selector: '[appHasRole]' })
export class HasRole {
  readonly appHasRole = input.required<Role>();

  private readonly store = inject(AuthStore);
  private readonly container = inject(ViewContainerRef);
  private readonly template = inject(TemplateRef);

  // Mỗi lần làm mới token có một `user` mới, dù vai trò vẫn vậy. Nhờ computed,
  // effect chỉ chạy lại khi câu trả lời đổi, nên không tạo phần tử hai lần.
  private readonly visible = computed(
    () => this.store.user()?.role === this.appHasRole(),
  );

  constructor() {
    effect(() => {
      if (this.visible()) this.container.createEmbeddedView(this.template);
      else this.container.clear();
    });
  }
}
