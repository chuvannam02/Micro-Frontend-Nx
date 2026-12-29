import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';
import { Contact } from '../types';
import { FieldError } from './field-error';

@Component({
  selector: 'app-contact-step',
  imports: [FieldError, FormField],
  template: `
    <label>
      Email
      <input
        type="email"
        autocomplete="email"
        [formField]="contact().email"
        aria-describedby="email-error"
      />
    </label>
    <app-field-error id="email-error" [field]="contact().email" />

    <label>
      Số điện thoại
      <input
        type="tel"
        autocomplete="tel"
        [formField]="contact().phone"
        aria-describedby="phone-error"
      />
    </label>
    <app-field-error id="phone-error" [field]="contact().phone" />
  `,
  styles: `
    input {
      display: block;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContactStep {
  readonly contact = input.required<FieldTree<Contact>>();
}
