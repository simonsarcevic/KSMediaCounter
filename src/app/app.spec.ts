import { TestBed } from '@angular/core/testing';
import { NgForm } from '@angular/forms';
import { App } from './app';
import { appConfig } from './app.config';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: appConfig.providers,
    }).compileComponents();
  });

  it('renders the countdown landing page', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain('Sichtbar werden.');
    expect(fixture.nativeElement.querySelectorAll('.hero-line').length).toBe(3);
    expect(fixture.nativeElement.querySelector('.countdown')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.pre-cta-copy')?.textContent).toContain('wo willst du sichtbarer werden?');
    expect(fixture.nativeElement.querySelectorAll('[data-reveal].is-visible').length).toBeGreaterThan(0);
  });

  it('renders the dedicated privacy page', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    fixture.componentInstance.isPrivacyPage.set(true);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.privacy-page h1')?.textContent).toContain('Datenschutz');
    expect(fixture.nativeElement.textContent).toContain('Kontaktformular');
    expect(fixture.nativeElement.textContent).toContain('Resend');
    expect(fixture.nativeElement.querySelector('.privacy-page address')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('footer')?.hasAttribute('data-reveal')).toBe(false);
  });

  it('renders the dedicated imprint page', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    fixture.componentInstance.isImprintPage.set(true);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.imprint-page h1')?.textContent).toContain('Impressum');
    expect(fixture.nativeElement.textContent).toContain('§ 5 DDG');
    expect(fixture.nativeElement.querySelector('.imprint-page address')).toBeTruthy();
  });

  it('explains why an invalid contact form was not submitted', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.componentInstance.submitState()).toBe('error');
    expect(fixture.componentInstance.submitMessage()).toContain('Pflichtfelder');
    expect(fixture.nativeElement.querySelectorAll('.field-error').length).toBe(4);
  });

  it('sends a valid contact request and confirms success', async () => {
    const fixture = TestBed.createComponent(App);
    const resetForm = vi.fn();
    const form = {
      invalid: false,
      value: {
        name: 'Testperson',
        email: 'test@example.com',
        company: '',
        message: 'Das ist eine ausreichend lange Testnachricht.',
        website: '',
        discount: true,
        privacy: true,
      },
      resetForm,
      control: { markAllAsTouched: vi.fn() },
    } as unknown as NgForm;
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    await fixture.componentInstance.submitContact(form, document.createElement('form'));
    fixture.detectChanges();

    expect(fetchSpy).toHaveBeenCalledWith('/api/contact', expect.objectContaining({ method: 'POST' }));
    expect(fixture.componentInstance.submitState()).toBe('success');
    expect(fixture.nativeElement.querySelector('.success-mark')).toBeTruthy();
    expect(resetForm).toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it('does not report success when the endpoint returns non-JSON content', async () => {
    const fixture = TestBed.createComponent(App);
    const form = {
      invalid: false,
      value: {
        name: 'Testperson',
        email: 'test@example.com',
        message: 'Das ist eine ausreichend lange Testnachricht.',
        privacy: true,
      },
      resetForm: vi.fn(),
      control: { markAllAsTouched: vi.fn() },
    } as unknown as NgForm;
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('<?php echo "not executed"; ?>', {
        status: 200,
        headers: { 'Content-Type': 'text/plain' },
      }),
    );

    await fixture.componentInstance.submitContact(form, document.createElement('form'));

    expect(fixture.componentInstance.submitState()).toBe('error');
    expect(fixture.componentInstance.submitMessage()).toContain('nicht gesendet');
    fetchSpy.mockRestore();
  });
});
