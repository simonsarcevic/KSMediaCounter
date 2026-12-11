import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ContactRequest, ContactService } from './contact.service';

const request: ContactRequest = {
  name: 'Max Mustermann',
  email: 'max@example.com',
  company: '',
  message: 'Hallo, ich habe eine Frage.',
  discount: true,
  privacy: true,
  website: '',
};

describe('ContactService', () => {
  let service: ContactService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ContactService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('sendet die Anfrage per POST an /api/contact', async () => {
    const result = service.send(request);
    const call = http.expectOne('/api/contact');
    expect(call.request.method).toBe('POST');
    expect(call.request.body).toEqual(request);
    call.flush({ ok: true });
    await expect(result).resolves.toBeUndefined();
  });

  it('reicht die Fehlermeldung des Servers weiter', async () => {
    const result = service.send(request);
    http
      .expectOne('/api/contact')
      .flush({ message: 'Zu viele Anfragen.' }, { status: 429, statusText: 'Too Many Requests' });
    await expect(result).rejects.toThrow('Zu viele Anfragen.');
  });

  it('nutzt eine Standardmeldung, wenn der Server keine liefert', async () => {
    const result = service.send(request);
    http.expectOne('/api/contact').flush('Fehler', { status: 500, statusText: 'Server Error' });
    await expect(result).rejects.toThrow('Die Nachricht konnte nicht gesendet werden.');
  });
});
