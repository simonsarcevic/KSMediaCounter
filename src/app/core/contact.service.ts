import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface ContactRequest {
  name: string;
  email: string;
  company: string;
  message: string;
  discount: boolean;
  privacy: boolean;
  /** Honeypot: muss leer bleiben, wird nur von Bots ausgefüllt. */
  website: string;
}

const FALLBACK_ERROR = 'Die Nachricht konnte nicht gesendet werden.';

@Injectable({ providedIn: 'root' })
export class ContactService {
  private readonly http = inject(HttpClient);

  /** Sendet die Anfrage an /api/contact; wirft einen Error mit nutzerfreundlicher Meldung. */
  async send(request: ContactRequest): Promise<void> {
    try {
      const result = await firstValueFrom(
        this.http.post<{ ok?: boolean; message?: string }>('/api/contact', request),
      );
      if (result?.ok !== true) throw new Error(result?.message || FALLBACK_ERROR);
    } catch (error) {
      if (error instanceof HttpErrorResponse) {
        const message = (error.error as { message?: string } | null)?.message;
        throw new Error(message || FALLBACK_ERROR);
      }
      throw error;
    }
  }
}
