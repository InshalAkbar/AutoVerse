import {
  AfterViewInit,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  ViewChild,
  inject,
} from '@angular/core';
import { gsap } from 'gsap';

@Component({
  selector: 'app-custom-cursor',
  imports: [],
  templateUrl: './custom-cursor.html',
  styleUrl: './custom-cursor.scss',
})
export class CustomCursor implements AfterViewInit, OnDestroy {
  @ViewChild('dot') dot!: ElementRef<HTMLElement>;
  @ViewChild('ring') ring!: ElementRef<HTMLElement>;

  private readonly zone = inject(NgZone);
  private moveHandler?: (e: MouseEvent) => void;
  private leaveHandler?: () => void;
  private enterHandler?: () => void;
  private overHandler?: (e: Event) => void;

  ngAfterViewInit(): void {
    const isFinePointer = window.matchMedia('(pointer: fine)').matches;
    if (!isFinePointer) return;

    this.zone.runOutsideAngular(() => {
      const dotX = gsap.quickTo(this.dot.nativeElement, 'x', { duration: 0.08, ease: 'power2.out' });
      const dotY = gsap.quickTo(this.dot.nativeElement, 'y', { duration: 0.08, ease: 'power2.out' });
      const ringX = gsap.quickTo(this.ring.nativeElement, 'x', { duration: 0.35, ease: 'power3.out' });
      const ringY = gsap.quickTo(this.ring.nativeElement, 'y', { duration: 0.35, ease: 'power3.out' });

      this.moveHandler = (e: MouseEvent) => {
        dotX(e.clientX);
        dotY(e.clientY);
        ringX(e.clientX);
        ringY(e.clientY);
      };

      this.leaveHandler = () => {
        gsap.to([this.dot.nativeElement, this.ring.nativeElement], { opacity: 0, duration: 0.2 });
      };

      this.enterHandler = () => {
        gsap.to([this.dot.nativeElement, this.ring.nativeElement], { opacity: 1, duration: 0.2 });
      };

      this.overHandler = (e: Event) => {
        const target = e.target as HTMLElement | null;
        const interactive = target?.closest('a, button, [data-cursor="hover"]');
        gsap.to(this.ring.nativeElement, {
          scale: interactive ? 1.75 : 1,
          borderColor: interactive ? '#E01634' : 'rgba(213,208,202,0.55)',
          duration: 0.25,
          ease: 'power2.out',
        });
      };

      window.addEventListener('mousemove', this.moveHandler, { passive: true });
      window.addEventListener('mouseleave', this.leaveHandler);
      window.addEventListener('mouseenter', this.enterHandler);
      window.addEventListener('mouseover', this.overHandler, { passive: true });
    });
  }

  ngOnDestroy(): void {
    if (this.moveHandler) window.removeEventListener('mousemove', this.moveHandler);
    if (this.leaveHandler) window.removeEventListener('mouseleave', this.leaveHandler);
    if (this.enterHandler) window.removeEventListener('mouseenter', this.enterHandler);
    if (this.overHandler) window.removeEventListener('mouseover', this.overHandler);
  }
}