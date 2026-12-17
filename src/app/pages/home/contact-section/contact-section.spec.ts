import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ContactService } from '../../../core/contact.service';
import { ContactSection } from './contact-section';

describe('ContactSection', () => {
  let fixture: ComponentFixture<ContactSection>;
  let element: HTMLElement;
  const send = vi.fn();

  const setValue = (name: string, value: string | boolean) => {
    const input = element.querySelector<HTMLInputElement>(`[formcontrolname="${name}"]`)!;
    if (typeof value === 'boolean') {
      input.checked = value;
      input.dispatchEvent(new Event('change'));
    } else {
      input.value = value;
      input.dispatchEvent(new Event('input'));
    }
  };

  const submit = async () => {
    element.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await fixture.whenStable();
    fixture.detectChanges();
  };

  beforeEach(async () => {
    send.mockReset();
    await TestBed.configureTestingModule({
      imports: [ContactSection],
      providers: [provideRouter([]), { provide: ContactService, useValue: { send } }],
    }).compileComponents();

    fixture = TestBed.createComponent(ContactSection);
    element = fixture.nativeElement;
    fixture.detectChanges();
  });

  it('sendet nichts und zeigt Fehler, solange Pflichtfelder fehlen', async () => {
    await submit();
    expect(send).not.toHaveBeenCalled();
    expect(element.querySelector('.form-status')?.textContent).toContain('Pflichtfelder');
    expect(element.querySelectorAll('.field-error').length).toBe(4);
  });

  it('lehnt eine ungültige E-Mail-Adresse ab', async () => {
    setValue('name', 'Max');
    setValue('email', 'keine-mail');
    setValue('message', 'Eine ausreichend lange Nachricht.');
    setValue('privacy', true);
    await submit();
    expect(send).not.toHaveBeenCalled();
  });

  it('sendet ein gültiges Formular und setzt es danach zurück', async () => {
    send.mockResolvedValue(undefined);
    setValue('name', 'Max Mustermann');
    setValue('email', 'max@example.com');
    setValue('message', 'Eine ausreichend lange Nachricht.');
    setValue('privacy', true);
    await submit();

    expect(send).toHaveBeenCalledOnce();
    expect(send.mock.calls[0][0]).toMatchObject({
      name: 'Max Mustermann',
      privacy: true,
      discount: true,
    });
    expect(element.querySelector('.form-status')?.textContent).toContain('Vielen Dank');
    expect(element.querySelector<HTMLInputElement>('[formcontrolname="name"]')!.value).toBe('');
  });

  it('zeigt die Fehlermeldung des Servers an', async () => {
    send.mockRejectedValue(new Error('Zu viele Anfragen.'));
    setValue('name', 'Max Mustermann');
    setValue('email', 'max@example.com');
    setValue('message', 'Eine ausreichend lange Nachricht.');
    setValue('privacy', true);
    await submit();

    const status = element.querySelector('.form-status')!;
    expect(status.textContent).toContain('Zu viele Anfragen.');
    expect(status.classList).toContain('error');
  });
});
