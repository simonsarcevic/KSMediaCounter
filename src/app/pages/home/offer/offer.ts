import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RevealDirective } from '../../../shared/reveal.directive';
import { SITE } from '../../../site.config';

@Component({
  selector: 'app-offer',
  imports: [RouterLink, RevealDirective],
  templateUrl: './offer.html',
  styleUrl: './offer.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Offer {
  protected readonly discount = SITE.discountPercent;

  protected readonly benefits = [
    'Persönlicher Ansprechpartner von Anfang an',
    '20 % auf das erste Projekt',
    'Keine Verpflichtung, kein Newsletter-Dauerfeuer',
  ];
}
