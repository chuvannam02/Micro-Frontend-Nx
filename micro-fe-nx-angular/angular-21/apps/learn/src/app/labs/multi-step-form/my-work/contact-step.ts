import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FieldTree } from '@angular/forms/signals';
import { Contact } from '../types';

/** Chặng 2: bước Liên hệ. */
@Component({
  selector: 'app-contact-step',
  template: `<p>Bước Liên hệ chưa làm.</p>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContactStep {
  readonly contact = input.required<FieldTree<Contact>>();
}
