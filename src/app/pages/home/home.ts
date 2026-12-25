import { UpperCasePipe } from '@angular/common';
import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  effect,
  inject,
  signal,
} from '@angular/core';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CarHero3d } from '../../components/car-hero-3d/car-hero-3d';
import { Footer } from '../../components/footer/footer';
import { AppStateService } from '../../services/app-state.service';
import { LenisService } from '../../services/lenis.service';
import { initScrollFx } from './scroll-fx';

gsap.registerPlugin(ScrollTrigger);

interface PerfMetric {
  label: string;
  value: number;
  suffix: string;
  unit: string;
  bar: number;
}

interface EngineeringHotspot {
  id: string;
  x: number;
  y: number;
  title: string;
  subtitle: string;
  description: string;
  statLabel: string;
  statValue: string;
}

interface InteriorItem {
  id: string;
  label: string;
  title: string;
  description: string;
  material: string;
}

interface PaintOption {
  name: string;
  hex: string;
}

interface WheelOption {
  id: string;
  name: string;
  description: string;
}

interface ModelCard {
  code: string;
  name: string;
  tagline: string;
  hp: string;
  accel: string;
  topSpeed: string;
  drivetrain: string;
  badge: string;
  paint: string;
  wheel: string;
  angle: number;
}

interface TimelineItem {
  year: string;
  title: string;
  desc: string;
}

interface ValueCard {
  index: string;
  title: string;
  desc: string;
}

@Component({
  selector: 'app-home',
  imports: [CarHero3d, Footer, UpperCasePipe],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home implements AfterViewInit, OnDestroy {
  @ViewChild('heroSection') heroSection!: ElementRef<HTMLElement>;
  @ViewChild('rootSection') rootSection!: ElementRef<HTMLElement>;

  private readonly appState = inject(AppStateService);
  private readonly lenis = inject(LenisService);
  private heroTimeline: gsap.core.Timeline | null = null;
  private scrollTriggers: ScrollTrigger[] = [];
  private heroPlayed = false;
  private fxCtx: gsap.Context | null = null;

  // ---- Performance ----
  readonly perfMetrics: PerfMetric[] = [
    { label: 'MAX POWER', value: 1020, suffix: 'HP', unit: 'Hybrid V8 + E-Axle', bar: 92 },
    { label: 'TOP SPEED', value: 350, suffix: 'KM/H', unit: 'Aero-limited', bar: 88 },
    { label: '0–100 KM/H', value: 2.1, suffix: 'S', unit: 'Launch control', bar: 95 },
    { label: 'PEAK TORQUE', value: 1480, suffix: 'NM', unit: '3x Axial Flux Motors', bar: 97 },
  ];
  readonly displayedValues = signal<number[]>([0, 0, 0, 0]);

  // ---- Engineering Hotspots ----
  readonly hotspots: EngineeringHotspot[] = [
    {
      id: 'engine',
      x: 52,
      y: 44,
      title: '4.0L TWIN-TURBO HYBRID V8',
      subtitle: 'MID-MOUNTED POWERTRAIN',
      description:
        'Flat-plane crank V8 paired with three axial-flux electric motors for instant torque vectoring.',
      statLabel: 'COMBINED OUTPUT',
      statValue: '1,020 HP',
    },
    {
      id: 'aero',
      x: 78,
      y: 56,
      title: 'ACTIVE AERODYNAMICS',
      subtitle: 'VENTURI UNDERBODY + DRS WING',
      description:
        'Carbon active rear wing and front dive planes adjust 60 times per second for 1,150 kg downforce.',
      statLabel: 'MAX DOWNFORCE',
      statValue: '1,150 KG',
    },
    {
      id: 'wheels',
      x: 26,
      y: 70,
      title: 'FORGED MAGNESIUM WHEELS',
      subtitle: '21" CENTER-LOCK AERO DISC',
      description:
        'Unsprung mass reduced by 18%. Carbon-ceramic discs sit behind directional turbine spokes.',
      statLabel: 'WHEEL WEIGHT',
      statValue: '8.4 KG',
    },
    {
      id: 'monocoque',
      x: 44,
      y: 34,
      title: 'CARBON-FIBER MONOCOQUE',
      subtitle: 'T800 PRE-PREG CELL',
      description:
        'Torsional rigidity of 42,000 Nm/deg. Dry weight kept to 1,290 kg with integrated crash structures.',
      statLabel: 'DRY WEIGHT',
      statValue: '1,290 KG',
    },
  ];
  readonly activeHotspot = signal<EngineeringHotspot>(this.hotspots[0]);

  // ---- Interior ----
  readonly interiorItems: InteriorItem[] = [
    {
      id: 'cockpit',
      label: '01 / COCKPIT',
      title: 'DRIVER-CENTRIC COCKPIT',
      description:
        'Yoke-style forged carbon steering wheel with tactile crimson shift paddles and 1:1 telemetry pod.',
      material: 'FORGED CARBON + ALCANTARA',
    },
    {
      id: 'seats',
      label: '02 / SEATS',
      title: 'CARBON SHELL BUCKET SEATS',
      description:
        'Machined aluminum frame with memory foam padding and crimson contrast stitching.',
      material: 'NAPPA LEATHER + CARBON SHELL',
    },
    {
      id: 'dashboard',
      label: '03 / TELEMETRY',
      title: 'CURVED OLED INSTRUMENT CLUSTER',
      description:
        '10.25" curved OLED display with track telemetry, g-force meter and night-vision HUD.',
      material: 'ANTI-GLARE SAPPHIRE GLASS',
    },
    {
      id: 'materials',
      label: '04 / MATERIALS',
      title: 'TITANIUM & ALCANTARA FINISH',
      description:
        'Anodized crimson drive-mode dial, laser-etched titanium speaker grilles, starlight ambient optics.',
      material: 'ANODIZED TITANIUM + MICROSUEDE',
    },
  ];
  readonly activeInterior = signal<InteriorItem>(this.interiorItems[0]);

  // ---- Customizer ----
  readonly paintOptions: PaintOption[] = [
    { name: 'OBSIDIAN BLACK', hex: '#090909' },
    { name: 'CRIMSON VELOCITY', hex: '#B5122A' },
    { name: 'GRAPHITE METALLIC', hex: '#242424' },
    { name: 'WARM SILVER', hex: '#D5D0CA' },
    { name: 'ARCTIC WHITE', hex: '#F4F4F6' },
  ];
  readonly wheelOptions: WheelOption[] = [
    { id: 'crimson', name: 'CRIMSON FORGED', description: '21" Center-Lock Track' },
    { id: 'graphite', name: 'GRAPHITE AERO', description: '21" Turbine Carbon' },
    { id: 'silver', name: 'WARM SILVER', description: '21" Heritage Polished' },
  ];
  readonly interiorThemes: string[] = ['CRIMSON ALCANTARA', 'OBSIDIAN NAPPA', 'SILVER TECH'];
  readonly exteriorPacks: string[] = ['CARBON AERO PACK', 'CRIMSON CALIPERS', 'GLOSS BLACK TRIM'];

  readonly selectedPaint = signal<PaintOption>(this.paintOptions[1]);
  readonly selectedWheel = signal<WheelOption>(this.wheelOptions[0]);
  readonly selectedInteriorTheme = signal<string>(this.interiorThemes[0]);
  readonly selectedExteriorPack = signal<string>(this.exteriorPacks[0]);
  readonly configSaved = signal(false);

  // ---- Models ----
  readonly models: ModelCard[] = [
    {
      code: 'AV-01',
      name: 'CRIMSON VORTEX',
      tagline: 'Track-focused hybrid hypercar sculpted in Crimson Velocity.',
      hp: '1,020 HP',
      accel: '2.1 S',
      topSpeed: '350 KM/H',
      drivetrain: 'AWD HYBRID V8',
      badge: 'FLAGSHIP',
      paint: '#B5122A',
      wheel: 'graphite',
      angle: -0.6,
    },
    {
      code: 'AV-X',
      name: 'APEX PHANTOM',
      tagline: 'Ultralight carbon monocoque built for maximum downforce.',
      hp: '1,180 HP',
      accel: '1.9 S',
      topSpeed: '365 KM/H',
      drivetrain: 'AWD QUAD-MOTOR + V8',
      badge: 'LIMITED 25 UNITS',
      paint: '#D5D0CA',
      wheel: 'crimson',
      angle: 0.4,
    },
    {
      code: 'AV-GT',
      name: 'VELOCITY S',
      tagline: 'Grand touring aerodynamic silhouette with daily precision.',
      hp: '860 HP',
      accel: '2.5 S',
      topSpeed: '330 KM/H',
      drivetrain: 'AWD PERFORMANCE HYBRID',
      badge: 'GRAND TOURER',
      paint: '#34343a',
      wheel: 'silver',
      angle: 2.2,
    },
  ];

  // ---- About Us ----
  readonly timeline: TimelineItem[] = [
    { year: '2018', title: 'FOUNDATION', desc: 'AUTOVERSE founded in Stuttgart by Marcus Veloce and three former F1 engineers.' },
    { year: '2020', title: 'AV-01 PROTOTYPE', desc: 'First concept unveiled at Geneva. 900 HP hybrid powertrain, 1,180 kg dry weight.' },
    { year: '2023', title: 'WORLD RECORD', desc: 'Nürburgring production lap record in 6:23.4 with the AV-X prototype.' },
    { year: '2026', title: 'CRIMSON VELOCITY', desc: 'Flagship production series launched with 25 cars per year allocation.' },
  ];

  readonly aboutStats = [
    { value: '47', label: 'ENGINEERS' },
    { value: '3', label: 'WORLD RECORDS' },
    { value: '25', label: 'CARS / YEAR' },
    { value: '12', label: 'COUNTRIES' },
  ];

  readonly values: ValueCard[] = [
    {
      index: '01',
      title: 'OBSESSIVE ENGINEERING',
      desc: 'Every component is prototyped, tested and refined beyond motorsport standards.',
    },
    {
      index: '02',
      title: 'TIMELESS AESTHETICS',
      desc: 'Design that stays iconic for decades — not seasons.',
    },
    {
      index: '03',
      title: 'RACING HERITAGE',
      desc: 'F1-derived hybrid powertrain technology transferred to the road.',
    },
    {
      index: '04',
      title: 'BESPOKE OWNERSHIP',
      desc: 'Every AUTOVERSE is configured with its owner in a private studio session.',
    },
  ];

  // ---- Contact Us ----
  readonly contactName = signal('');
  readonly contactEmail = signal('');
  readonly contactPhone = signal('');
  readonly contactInterest = signal('AV-01 CRIMSON VORTEX');
  readonly contactMessage = signal('');
  readonly contactSubmitted = signal(false);

  constructor() {
    effect(() => {
      if (this.appState.isLoaded() && this.heroSection && !this.heroPlayed) {
        this.playHeroIntro();
      }
    });
  }

  ngAfterViewInit(): void {
    if (this.appState.isLoaded()) {
      this.playHeroIntro();
    }
    setTimeout(() => this.initScrollAnimations(), 120);
  }

  private playHeroIntro(): void {
    if (this.heroPlayed) return;
    this.heroPlayed = true;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const root = this.heroSection.nativeElement;

    if (prefersReduced) {
      gsap.set(root.querySelectorAll('[data-hero-reveal]'), { opacity: 1, y: 0 });
      return;
    }

    this.heroTimeline = gsap.timeline({ defaults: { ease: 'power4.out' } });

    this.heroTimeline
      .fromTo(
        root.querySelectorAll('.av-hero__eyebrow'),
        { opacity: 0, y: 24 },
        { opacity: 1, y: 0, duration: 0.7 }
      )
      .fromTo(
        root.querySelectorAll('.av-hero__line-inner'),
        { yPercent: 115 },
        { yPercent: 0, duration: 1.05, stagger: 0.12 },
        '-=0.4'
      )
      .fromTo(
        root.querySelectorAll('[data-hero-reveal]'),
        { opacity: 0, y: 28 },
        { opacity: 1, y: 0, duration: 0.8, stagger: 0.1 },
        '-=0.65'
      )
      .fromTo(
        root.querySelector('.av-hero__stage'),
        { opacity: 0, scale: 1.08 },
        { opacity: 1, scale: 1, duration: 1.2 },
        0.1
      );
  }

  private initScrollAnimations(): void {
    if (typeof window === 'undefined') return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const host = this.rootSection?.nativeElement;
    if (!host) return;

    this.fxCtx = initScrollFx(host, this.heroSection.nativeElement);

    host.querySelectorAll<HTMLElement>('[data-reveal]:not([data-fx])').forEach((el) => {
      const anim = gsap.fromTo(
        el,
        { opacity: 0, y: 48 },
        {
          opacity: 1,
          y: 0,
          duration: 0.9,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 88%',
            toggleActions: 'play none none none',
          },
        }
      );
      if (anim.scrollTrigger) this.scrollTriggers.push(anim.scrollTrigger);
    });

    const counterTrigger = ScrollTrigger.create({
      trigger: '#performance',
      start: 'top 72%',
      once: true,
      onEnter: () => this.animateCounters(),
    });
    this.scrollTriggers.push(counterTrigger);
  }

  private animateCounters(): void {
    const targets = this.perfMetrics.map((m) => m.value);
    const decimals = this.perfMetrics.map((m) => (m.value % 1 !== 0 ? 1 : 0));
    const state = { progress: 0 };

    gsap.to(state, {
      progress: 1,
      duration: 1.8,
      ease: 'power3.out',
      onUpdate: () => {
        const next = targets.map((target, idx) => {
          const raw = target * state.progress;
          return decimals[idx] ? Number(raw.toFixed(1)) : Math.round(raw);
        });
        this.displayedValues.set(next);
      },
    });
  }

  selectHotspot(item: EngineeringHotspot): void {
    this.activeHotspot.set(item);
  }

  selectInterior(item: InteriorItem): void {
    this.activeInterior.set(item);
  }

  selectPaint(option: PaintOption): void {
    this.selectedPaint.set(option);
    this.configSaved.set(false);
  }

  selectWheel(option: WheelOption): void {
    this.selectedWheel.set(option);
    this.configSaved.set(false);
  }

  selectInteriorTheme(theme: string): void {
    this.selectedInteriorTheme.set(theme);
    this.configSaved.set(false);
  }

  selectExteriorPack(pack: string): void {
    this.selectedExteriorPack.set(pack);
    this.configSaved.set(false);
  }

  saveConfiguration(): void {
    this.configSaved.set(true);
  }

  submitContact(event: Event): void {
    event.preventDefault();
    this.contactSubmitted.set(true);
    setTimeout(() => this.contactSubmitted.set(false), 4000);
  }

  scrollTo(target: string): void {
    this.lenis.scrollTo(target, -72);
  }

  scrollToDiscover(): void {
    this.lenis.scrollTo('#discover', -60);
  }

  ngOnDestroy(): void {
    this.heroTimeline?.kill();
    this.fxCtx?.revert();
    this.scrollTriggers.forEach((st) => st.kill());
    this.scrollTriggers = [];
  }
}