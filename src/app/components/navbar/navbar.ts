import { Component, HostListener, inject, signal } from '@angular/core';
import { LenisService } from '../../services/lenis.service';

interface NavLink {
  label: string;
  target: string;
}

@Component({
  selector: 'app-navbar',
  imports: [],
  templateUrl: './navbar.html',
  styleUrl: './navbar.scss',
})
export class Navbar {
  private readonly lenis = inject(LenisService);

  readonly links: NavLink[] = [
    { label: 'Discover', target: '#discover' },
    { label: 'Models', target: '#models' },
    { label: 'Technology', target: '#technology' },
    { label: 'About', target: '#about' },
    { label: 'Contact', target: '#contact' },
  ];

  readonly scrolled = signal(false);
  readonly menuOpen = signal(false);
  readonly hidden = signal(false);
  private lastY = 0;

  @HostListener('window:scroll')
  onScroll(): void {
    const y = window.scrollY;
    this.scrolled.set(y > 40);
    this.hidden.set(y > this.lastY && y > 480 && !this.menuOpen());
    this.lastY = y;
  }

  toggleMenu(): void {
    this.menuOpen.update((v) => !v);
  }

  navigate(target: string): void {
    this.menuOpen.set(false);
    this.lenis.scrollTo(target, target === '#hero' ? 0 : -72);
  }
}
