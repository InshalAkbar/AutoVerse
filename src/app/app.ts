import { AfterViewInit, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Loader } from './components/loader/loader';
import { CustomCursor } from './components/custom-cursor/custom-cursor';
import { Navbar } from './components/navbar/navbar';
import { LenisService } from './services/lenis.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Loader, CustomCursor, Navbar],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements AfterViewInit {
  private readonly lenis = inject(LenisService);

  ngAfterViewInit(): void {
    this.lenis.init();
  }
}