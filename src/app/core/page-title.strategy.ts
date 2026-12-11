import { Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { SITE } from '../site.config';

/** Setzt pro Route den Seitentitel und die Meta-Beschreibung (`data.description`). */
@Injectable({ providedIn: 'root' })
export class PageTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    this.title.setTitle(this.buildTitle(snapshot) ?? SITE.defaultTitle);

    let route = snapshot.root;
    while (route.firstChild) route = route.firstChild;
    const description =
      (route.data['description'] as string | undefined) ?? SITE.defaultDescription;
    this.meta.updateTag({ name: 'description', content: description });
  }
}
