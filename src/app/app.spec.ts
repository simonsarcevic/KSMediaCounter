import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes), provideHttpClient()],
    }).compileComponents();
  });

  it('zeigt auf der Startseite Countdown und Kontaktformular', async () => {
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/');
    await fixture.whenStable();
    const html: HTMLElement = fixture.nativeElement;

    expect(html.querySelector('h1')?.textContent).toContain('Countdown');
    expect(html.querySelector('app-countdown')).not.toBeNull();
    expect(html.querySelector('form')).not.toBeNull();
    expect(html.querySelector('app-site-footer')).not.toBeNull();
  });

  it('lädt Datenschutz und Impressum über eigene Routen', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/datenschutz');
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain('Datenschutz');

    await router.navigateByUrl('/impressum');
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain('Impressum');
  });
});
