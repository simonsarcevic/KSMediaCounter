import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ContactService } from '../../../core/contact.service';
import { RevealDirective } from '../../../shared/reveal.directive';

type SubmitState = 'idle' | 'success' | 'error';

@Component({
  selector: 'app-contact-section',
  imports: [ReactiveFormsModule, RouterLink, RevealDirective],
  templateUrl: './contact-section.html',
  styleUrl: './contact-section.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContactSection {
  private readonly contact = inject(ContactService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    company: [''],
    message: ['', [Validators.required, Validators.minLength(10)]],
    website: [''], // Honeypot – für Besucher unsichtbar
    discount: [true],
    privacy: [false, Validators.requiredTrue],
  });

  protected readonly submitting = signal(false);
  protected readonly state = signal<SubmitState>('idle');
  protected readonly message = signal('');

  /** True, wenn ein Feld ungültig ist und der Besucher es schon angefasst hat. */
  protected showError(field: 'name' | 'email' | 'message' | 'privacy'): boolean {
    const control = this.form.controls[field];
    return control.invalid && control.touched;
  }

  protected async submit(): Promise<void> {
    if (this.submitting()) return;

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.state.set('error');
      this.message.set('Bitte prüfe die markierten Pflichtfelder.');
      queueMicrotask(() =>
        this.host.nativeElement
          .querySelector<HTMLElement>('input.ng-invalid, textarea.ng-invalid')
          ?.focus(),
      );
      return;
    }

    this.submitting.set(true);
    this.state.set('idle');
    this.message.set('');

    try {
      await this.contact.send(this.form.getRawValue());
      this.state.set('success');
      this.message.set('Vielen Dank! Wir melden uns persönlich bei dir.');
      this.form.reset();
    } catch (error) {
      this.state.set('error');
      this.message.set(
        error instanceof Error
          ? error.message
          : 'Etwas ist schiefgegangen. Bitte versuche es erneut.',
      );
    } finally {
      this.submitting.set(false);
    }
  }
}
