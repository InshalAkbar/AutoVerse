import { Component, inject } from '@angular/core';
import { LenisService } from '../../services/lenis.service';

@Component({
  selector: 'app-footer',
  imports: [],
  templateUrl: './footer.html',
  styleUrl: './footer.scss',
})
export class Footer {
  private readonly lenis = inject(LenisService);

  readonly year = new Date().getFullYear();

  scrollTop(): void {
    this.lenis.scrollTo(0, 0);
  }

  scrollTo(target: string): void {
    this.lenis.scrollTo(target, -80);
  }
}