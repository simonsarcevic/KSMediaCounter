import {AfterViewInit, Component, inject, OnDestroy, OnInit, signal} from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import {NGXLogger} from 'ngx-logger';
import {PrivacyPageComponent} from './privacy-page/privacy-page';
import {ImprintPageComponent} from './imprint-page/imprint-page';

type Countdown = { days: number; hours: number; minutes: number; seconds: number };

@Component({
  imports: [FormsModule, PrivacyPageComponent, ImprintPageComponent],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App implements OnInit, AfterViewInit, OnDestroy {
  readonly countdown = signal<Countdown>({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  readonly darkMode = signal(false);
  readonly isPrivacyPage = signal(false);
  readonly isImprintPage = signal(false);
  readonly submitting = signal(false);
  readonly submitState = signal<'idle' | 'success' | 'error'>('idle');
  readonly submitMessage = signal('');
  private readonly targetDate = new Date('2027-01-01T00:00:00+01:00').getTime();
  private timer?: ReturnType<typeof setInterval>;
  private revealObserver?: IntersectionObserver;
  private readonly logger = inject(NGXLogger);

  ngOnInit(): void {
    this.initializePage();
    this.initializeTheme();
    this.updateCountdown();
    this.timer = setInterval(() => this.updateCountdown(), 1000);
  }

  private initializePage(): void {
    if (typeof window === 'undefined') return;
    const path = window.location.pathname.replace(/\/+$/, '') || '/';
    const isPrivacyPage = path === '/datenschutz';
    const isImprintPage = path === '/impressum';
    this.isPrivacyPage.set(isPrivacyPage);
    this.isImprintPage.set(isImprintPage);

    if (isPrivacyPage) {
      document.title = 'Datenschutz | KS Media Consulting';
      document
        .querySelector<HTMLMetaElement>('meta[name="description"]')
        ?.setAttribute('content', 'Datenschutzerklärung von KS Media Consulting mit Informationen zum Kontaktformular, Hosting und E-Mail-Versand.');
    } else if (isImprintPage) {
      document.title = 'Impressum | KS Media Consulting';
      document
        .querySelector<HTMLMetaElement>('meta[name="description"]')
        ?.setAttribute('content', 'Impressum und Anbieterkennzeichnung von KS Media Consulting.');
    }
  }

  ngAfterViewInit(): void {
    this.initializeScrollReveals();
  }

  ngOnDestroy(): void {
    if (this.timer) clearInterval(this.timer);
    this.revealObserver?.disconnect();
  }

  private updateCountdown(): void {
    const distance = Math.max(0, this.targetDate - Date.now());
    this.countdown.set({
      days: Math.floor(distance / 86_400_000),
      hours: Math.floor((distance / 3_600_000) % 24),
      minutes: Math.floor((distance / 60_000) % 60),
      seconds: Math.floor((distance / 1000) % 60),
    });
    this.animateCountdownTick();
  }

  private initializeScrollReveals(): void {
    if (typeof window === 'undefined') return;
    const elements = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    if (reducedMotion || typeof IntersectionObserver === 'undefined') {
      elements.forEach((element) => element.classList.add('is-visible'));
      return;
    }

    this.revealObserver = new IntersectionObserver((entries, observer) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.14, rootMargin: '0px 0px -8% 0px' });

    elements.forEach((element) => this.revealObserver?.observe(element));
  }

  private animateCountdownTick(): void {
    if (typeof window === 'undefined' || (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)) return;
    const seconds = document.querySelector<HTMLElement>('.time-unit.seconds strong');
    if (!seconds || typeof seconds.animate !== 'function') return;
    seconds.animate([
      { opacity: 0.5, transform: 'translateY(-5px)' },
      { opacity: 1, transform: 'translateY(0)' },
    ], { duration: 360, easing: 'cubic-bezier(.22, 1, .36, 1)' });
  }

  pad(value: number): string {
    return value.toString().padStart(2, '0');
  }

  toggleTheme(): void {
    const enabled = !this.darkMode();
    this.darkMode.set(enabled);
    document.documentElement.style.colorScheme = enabled ? 'dark' : 'light';
    this.updateBrowserChrome(enabled);
    try {
      localStorage.setItem('ks-theme', enabled ? 'dark' : 'light');
    } catch {
      this.logger.error('Could not save theme preference to local storage.');
    }
  }

  private initializeTheme(): void {
    if (typeof window === 'undefined') return;
    let savedTheme: string | null = null;
    try {
      savedTheme = localStorage.getItem('ks-theme');
    } catch {
      this.logger.error('Could not load theme preference from local storage.');
    }
    const enabled = savedTheme ? savedTheme === 'dark' : (window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false);
    this.darkMode.set(enabled);
    document.documentElement.style.colorScheme = enabled ? 'dark' : 'light';
    this.updateBrowserChrome(enabled);
  }

  private updateBrowserChrome(dark: boolean): void {
    const color = dark ? '#20221f' : '#f6f1e7';
    document.documentElement.style.backgroundColor = color;
    document.body.style.backgroundColor = color;
    document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute('content', color);
  }

  async submitContact(form: NgForm, formElement: HTMLFormElement): Promise<void> {
    if (form.invalid || this.submitting()) {
      form.control.markAllAsTouched();
      if (form.invalid) {
        this.submitState.set('error');
        this.submitMessage.set('Bitte prüfe die markierten Pflichtfelder.');
        queueMicrotask(() => formElement.querySelector<HTMLElement>(':invalid')?.focus());
      }
      return;
    }

    this.submitting.set(true);
    this.submitState.set('idle');
    this.submitMessage.set('');

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form.value),
      });
      const contentType = response.headers.get('content-type') ?? '';
      const result = contentType.includes('application/json')
        ? await response.json().catch(() => null) as { ok?: boolean; message?: string } | null
        : null;
      if (!response.ok || result?.ok !== true) {
        throw new Error(result?.message || 'Die Nachricht konnte nicht gesendet werden.');
      }

      this.submitState.set('success');
      this.submitMessage.set('Vielen Dank! Wir melden uns persönlich bei dir.');
      form.resetForm({ discount: true, privacy: false, website: '' });
    } catch (error) {
      this.submitState.set('error');
      this.submitMessage.set(error instanceof Error ? error.message : 'Etwas ist schiefgegangen. Bitte versuche es erneut.');
    } finally {
      this.submitting.set(false);
    }
  }
}
