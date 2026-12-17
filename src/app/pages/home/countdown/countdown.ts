import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { pad, timeLeft } from '../../../core/countdown';
import { SITE } from '../../../site.config';

@Component({
  selector: 'app-countdown',
  templateUrl: './countdown.html',
  styleUrl: './countdown.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Countdown {
  protected readonly site = SITE;
  protected readonly pad = pad;
  protected readonly remaining = signal(timeLeft(SITE.launchDate));
  private readonly seconds = viewChild<ElementRef<HTMLElement>>('seconds');

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const timer = setInterval(() => this.tick(), 1000);
      destroyRef.onDestroy(() => clearInterval(timer));
    });
  }

  private tick(): void {
    this.remaining.set(timeLeft(SITE.launchDate));
    this.animateSeconds();
  }

  private animateSeconds(): void {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    this.seconds()?.nativeElement.animate?.(
      [
        { opacity: 0.5, transform: 'translateY(-5px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ],
      { duration: 360, easing: 'cubic-bezier(.22, 1, .36, 1)' },
    );
  }
}
