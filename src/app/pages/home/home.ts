import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ContactSection } from './contact-section/contact-section';
import { Hero } from './hero/hero';
import { Offer } from './offer/offer';

@Component({
  selector: 'app-home',
  imports: [Hero, Offer, ContactSection],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main id="top">
      <app-hero />
      <app-offer />
      <app-contact-section />
    </main>
  `,
})
export class Home {}
