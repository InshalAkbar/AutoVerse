import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  inject,
} from '@angular/core';
import { gsap } from 'gsap';
import { AppStateService } from '../../services/app-state.service';

@Component({
  selector: 'app-loader',
  imports: [],
  templateUrl: './loader.html',
  styleUrl: './loader.scss',
})
export class Loader implements AfterViewInit, OnDestroy {
  @ViewChild('loaderRoot') loaderRoot!: ElementRef<HTMLElement>;
  @ViewChild('counter') counter!: ElementRef<HTMLElement>;
  @ViewChild('bar') bar!: ElementRef<HTMLElement>;
  @ViewChild('brand') brand!: ElementRef<HTMLElement>;

  /** Brand letters rendered inside the loader template */
  readonly letters: readonly string[] = ['A', 'U', 'T', 'O', 'V', 'E', 'R', 'S', 'E'];

  private readonly appState = inject(AppStateService);
  private tl: gsap.core.Timeline | null = null;
  private finished = false;

  ngAfterViewInit(): void {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      this.completeLoader();
      return;
    }

    const counterObj = { value: 0 };

    this.tl = gsap.timeline({
      onComplete: () => this.completeLoader(),
    });

    this.tl
      .fromTo(
        this.brand.nativeElement.querySelectorAll('.av-loader-letter'),
        { yPercent: 110, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 0.75,
          stagger: 0.05,
          ease: 'power4.out',
        }
      )
      .to(
        counterObj,
        {
          value: 100,
          duration: 1.15,
          ease: 'power2.inOut',
          onUpdate: () => {
            const val = Math.round(counterObj.value);
            this.appState.loaderProgress.set(val);
            if (this.counter?.nativeElement) {
              this.counter.nativeElement.textContent = String(val).padStart(3, '0');
            }
          },
        },
        '<'
      )
      .fromTo(
        this.bar.nativeElement,
        { scaleX: 0 },
        { scaleX: 1, duration: 1.15, ease: 'power2.inOut' },
        '<'
      )
      .to(
        this.loaderRoot.nativeElement,
        {
          yPercent: -100,
          duration: 0.85,
          ease: 'power4.inOut',
        },
        '+=0.15'
      );
  }

  private completeLoader(): void {
    if (this.finished) return;
    this.finished = true;
    this.appState.isLoaded.set(true);
    if (this.loaderRoot?.nativeElement) {
      this.loaderRoot.nativeElement.style.display = 'none';
    }
  }

  ngOnDestroy(): void {
    this.tl?.kill();
  }
}