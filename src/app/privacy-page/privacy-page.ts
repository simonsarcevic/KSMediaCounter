import {ChangeDetectionStrategy, Component} from '@angular/core';

@Component({
  selector: 'app-privacy-page',
  templateUrl: './privacy-page.html',
  styleUrl: './privacy-page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrivacyPageComponent {}
