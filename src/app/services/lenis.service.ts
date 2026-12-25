import { Injectable, NgZone, OnDestroy } from '@angular/core';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Lenis smooth scrolling integrated with GSAP ScrollTrigger.
 */
@Injectable({ providedIn: 'root' })
export class LenisService implements OnDestroy {
  private lenis: Lenis | null = null;
  private rafId: number | null = null;
  private initialized = false;

  constructor(private readonly ngZone: NgZone) {}

  init(): void {
    if (this.initialized || typeof window === 'undefined') {
      return;
    }

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      this.initialized = true;
      return;
    }

    this.ngZone.runOutsideAngular(() => {
      this.lenis = new Lenis({
        duration: 1.15,
        easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        orientation: 'vertical',
        gestureOrientation: 'vertical',
        smoothWheel: true,
        wheelMultiplier: 1,
        touchMultiplier: 1.4,
      });

      this.lenis.on('scroll', () => {
        ScrollTrigger.update();
      });

      const tick = (time: number) => {
        this.lenis?.raf(time);
        this.rafId = requestAnimationFrame(tick);
      };

      this.rafId = requestAnimationFrame(tick);
      this.initialized = true;
    });
  }

  scrollTo(target: string | number | HTMLElement, offset = -80): void {
    if (this.lenis) {
      this.lenis.scrollTo(target, { offset, duration: 1.2 });
    } else if (typeof target === 'string') {
      document.querySelector(target)?.scrollIntoView({ behavior: 'smooth' });
    }
  }

  stop(): void {
    this.lenis?.stop();
  }

  start(): void {
    this.lenis?.start();
  }

  ngOnDestroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.lenis?.destroy();
    this.lenis = null;
    this.initialized = false;
  }
}