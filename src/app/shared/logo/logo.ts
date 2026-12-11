import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Querformat-Logo. Breite über --logo-width steuerbar (Standard 160px). */
@Component({
  selector: 'app-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<img src="logo-quer.svg" alt="KS Media Consulting" />`,
  styles: `
    :host {
      display: block;
      width: var(--logo-width, 160px);
    }

    img {
      display: block;
      width: 100%;
      height: auto;
    }
  `,
})
export class Logo {}
