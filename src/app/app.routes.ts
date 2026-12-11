import { Routes } from '@angular/router';
import { Home } from './pages/home/home';
import { SITE } from './site.config';

export const routes: Routes = [
  {
    path: '',
    title: SITE.defaultTitle,
    component: Home,
  },
  {
    path: 'datenschutz',
    title: `Datenschutz | ${SITE.name}`,
    data: {
      description:
        'Datenschutzerklärung von KS Media Consulting mit Informationen zum Kontaktformular, Hosting und E-Mail-Versand.',
    },
    loadComponent: () => import('./pages/privacy/privacy').then((m) => m.Privacy),
  },
  {
    path: 'impressum',
    title: `Impressum | ${SITE.name}`,
    data: { description: 'Impressum und Anbieterkennzeichnung von KS Media Consulting.' },
    loadComponent: () => import('./pages/imprint/imprint').then((m) => m.Imprint),
  },
  { path: '**', redirectTo: '' },
];
