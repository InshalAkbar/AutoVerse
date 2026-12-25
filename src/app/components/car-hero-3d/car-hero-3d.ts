import {
  AfterViewInit,
  Component,
  ElementRef,
  Input,
  NgZone,
  OnChanges,
  OnDestroy,
  SimpleChanges,
  ViewChild,
  inject,
} from '@angular/core';
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/** GLB ek hi baar load hota hai; har instance apni clone leta hai. */
let gltfPromise: Promise<GLTF> | null = null;
function loadCarGltf(): Promise<GLTF> {
  if (!gltfPromise) {
    const draco = new DRACOLoader();
    draco.setDecoderPath('draco/gltf/');
    const gltfLoader = new GLTFLoader();
    gltfLoader.setDRACOLoader(draco);
    gltfPromise = gltfLoader.loadAsync('models/car.glb');
  }
  return gltfPromise;
}

const RIM_COLORS: Record<string, string> = {
  crimson: '#b5122a',
  graphite: '#2a2a2e',
  silver: '#d5d0ca',
};

/**
 * Three.js 3D Hypercar Hero / Customizer Scene.
 * - Loads /models/car.glb if available.
 * - Otherwise renders a clearly marked procedural hypercar placeholder.
 * - Supports live body/wheel/accent customization via @Input bindings.
 * - Rotates smoothly with scroll and pointer movement.
 */
@Component({
  selector: 'app-car-hero-3d',
  imports: [],
  templateUrl: './car-hero-3d.html',
  styleUrl: './car-hero-3d.scss',
})
export class CarHero3d implements AfterViewInit, OnChanges, OnDestroy {
  @ViewChild('canvasHost', { static: true }) canvasHost!: ElementRef<HTMLDivElement>;

  /** Live customizer inputs */
  @Input() bodyColor = '#151518';
  @Input() accentColor = '#b5122a';
  @Input() wheelStyle = 'crimson';
  @Input() scrollRotate = false;
  /** Chhota card-preview mode: auto-rotate, off-screen pe pause */
  @Input() compact = false;
  @Input() startAngle = -0.6;

  private readonly zone = inject(NgZone);
  private renderer?: THREE.WebGLRenderer;
  private scene?: THREE.Scene;
  private camera?: THREE.PerspectiveCamera;
  private carGroup?: THREE.Group;
  private bodyMaterial?: THREE.MeshPhysicalMaterial;
  private accentMaterial?: THREE.MeshStandardMaterial;
  private rimMaterial?: THREE.MeshStandardMaterial;

  private frameId: number | null = null;
  private resizeHandler?: () => void;
  private pointerMoveHandler?: (e: PointerEvent) => void;
  private scrollHandler?: () => void;

  private pointerTarget = { x: 0, y: 0 };
  private pointerCurrent = { x: 0, y: 0 };
  private scrollRotation = 0;
  private clock = new THREE.Clock();
  private disposables: Array<{ dispose: () => void }> = [];
  private gltfRoot: THREE.Object3D | null = null;
  private glbBody?: THREE.MeshPhysicalMaterial;
  private glbRims: THREE.MeshStandardMaterial[] = [];
  private visible = true;
  private observer?: IntersectionObserver;

  ngAfterViewInit(): void {
    this.zone.runOutsideAngular(() => this.initScene());
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['bodyColor'] && this.bodyMaterial) {
      this.bodyMaterial.color.set(this.bodyColor);
    }
    if (changes['accentColor'] && this.accentMaterial) {
      this.accentMaterial.color.set(this.accentColor);
      this.accentMaterial.emissive.set(this.accentColor);
    }
    if (changes['wheelStyle'] && this.rimMaterial) {
      const map: Record<string, string> = {
        crimson: '#b5122a',
        graphite: '#242424',
        silver: '#d5d0ca',
      };
      this.rimMaterial.color.set(map[this.wheelStyle] ?? '#b5122a');
    }
    if (this.glbBody && changes['bodyColor']) {
      this.glbBody.color.set(this.bodyColor);
    }
    if (this.glbRims.length && changes['wheelStyle']) {
      this.glbRims.forEach((m) => m.color.set(RIM_COLORS[this.wheelStyle] ?? '#b5122a'));
    }
  }

  private initScene(): void {
    const host = this.canvasHost.nativeElement;
    const width = host.clientWidth || window.innerWidth;
    const height = host.clientHeight || window.innerHeight;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x050505, 0.04);

    this.camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    this.camera.position.set(5.4, 2.05, 6.4);
    this.camera.lookAt(0, 0.55, 0);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;

    host.appendChild(this.renderer.domElement);

    // Realistic reflections: studio environment map
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = envTex;
    this.scene.environmentIntensity = 0.9;
    this.disposables.push(envTex, pmrem);

    if (this.compact) {
      this.camera.position.set(4.6, 1.5, 5.4);
      this.camera.fov = 34;
      this.camera.updateProjectionMatrix();
      this.observer = new IntersectionObserver(([e]) => (this.visible = e.isIntersecting), {
        rootMargin: '120px',
      });
      this.observer.observe(host);
    }

    this.addLights();
    this.buildGround();

    this.carGroup = new THREE.Group();
    this.carGroup.position.y = 0.02;
    this.scene.add(this.carGroup);

    loadCarGltf()
      .then((gltf) => this.mountGltf(gltf))
      .catch(() => {
        if (this.carGroup) this.buildProceduralHypercar(this.carGroup);
      });

    this.pointerMoveHandler = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      this.pointerTarget.x = nx;
      this.pointerTarget.y = ny;
    };
    window.addEventListener('pointermove', this.pointerMoveHandler, { passive: true });

    this.scrollHandler = () => {
      if (!this.scrollRotate) return;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight || 1;
      const progress = Math.min(1, Math.max(0, window.scrollY / max));
      this.scrollRotation = progress * Math.PI * 2;
    };
    window.addEventListener('scroll', this.scrollHandler, { passive: true });

    this.resizeHandler = () => {
      if (!this.renderer || !this.camera) return;
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };
    window.addEventListener('resize', this.resizeHandler);

    this.animate();
  }

  private mountGltf(gltf: GLTF): void {
    if (!this.carGroup) return;
    const car = gltf.scene.clone(true);

    // Har instance ke apne materials (ek card ka paint doosre ko na badle)
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(this.bodyColor),
      metalness: 1.0,
      roughness: 0.42,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
    });
    const rimMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(RIM_COLORS[this.wheelStyle] ?? '#b5122a'),
      metalness: 1.0,
      roughness: 0.4,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x000000,
      metalness: 0.9,
      roughness: 0.05,
      transparent: true,
      opacity: 0.55,
    });
    this.glbBody = bodyMat;
    this.glbRims = [rimMat];
    this.disposables.push(bodyMat, rimMat, glassMat);

    car.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const name = (mesh.name || '').toLowerCase();
      const matName = ((mesh.material as THREE.Material)?.name || '').toLowerCase();
      if (name === 'body' || matName === 'body_color') mesh.material = bodyMat;
      else if (name.startsWith('rim_')) mesh.material = rimMat;
      else if (name === 'glass') mesh.material = glassMat;
    });

    // Model ka front -Z par hai; scene ka front +X hai
    car.rotation.y = -Math.PI / 2;
    const box = new THREE.Box3().setFromObject(car);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const scale = 4.6 / (Math.max(size.x, size.y, size.z) || 1);
    car.scale.setScalar(scale);
    car.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

    this.gltfRoot = car;
    this.carGroup.clear();
    this.carGroup.add(car);
  }

  private addLights(): void {
    if (!this.scene) return;

    this.scene.add(new THREE.AmbientLight(0xffffff, 0.12));

    const keyLight = new THREE.SpotLight(0xffffff, 85, 32, Math.PI / 5, 0.5, 1.5);
    keyLight.position.set(4, 7, 4);
    this.scene.add(keyLight);

    const crimsonRim = new THREE.SpotLight(0xe01634, 150, 30, Math.PI / 4, 0.6, 1.4);
    crimsonRim.position.set(-5.5, 3.2, -4.2);
    this.scene.add(crimsonRim);

    const crimsonUnder = new THREE.PointLight(0xb5122a, 30, 12, 1.6);
    crimsonUnder.position.set(0, 0.4, 0);
    this.scene.add(crimsonUnder);

    const fill = new THREE.DirectionalLight(0xd5d0ca, 1.3);
    fill.position.set(3, 4, -5);
    this.scene.add(fill);
  }

  private buildGround(): void {
    if (!this.scene) return;

    const floorGeo = new THREE.CircleGeometry(15, 64);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x090909,
      metalness: 0.85,
      roughness: 0.38,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0.01;
    this.scene.add(floor);
    this.disposables.push(floorGeo, floorMat);

    const ringGeo = new THREE.RingGeometry(3.8, 3.86, 96);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xb5122a,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.65,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.02;
    this.scene.add(ring);
    this.disposables.push(ringGeo, ringMat);

    const ring2Geo = new THREE.RingGeometry(5.6, 5.63, 96);
    const ring2Mat = new THREE.MeshBasicMaterial({
      color: 0xd5d0ca,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.14,
    });
    const ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
    ring2.rotation.x = -Math.PI / 2;
    ring2.position.y = 0.02;
    this.scene.add(ring2);
    this.disposables.push(ring2Geo, ring2Mat);
  }

  private buildProceduralHypercar(group: THREE.Group): void {
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(this.bodyColor),
      metalness: 0.92,
      roughness: 0.2,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x1c1c20,
      metalness: 0.85,
      roughness: 0.35,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(this.accentColor),
      emissive: new THREE.Color(this.accentColor),
      emissiveIntensity: 2.2,
      roughness: 0.3,
    });
    const headlightMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffffff,
      emissiveIntensity: 2.6,
    });
    const tireMat = new THREE.MeshStandardMaterial({
      color: 0x0c0c0d,
      roughness: 0.88,
      metalness: 0.1,
    });

    this.bodyMaterial = bodyMat;
    this.accentMaterial = accentMat;

    const rimColorMap: Record<string, string> = {
      crimson: '#b5122a',
      graphite: '#242424',
      silver: '#d5d0ca',
    };
    const rimMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(rimColorMap[this.wheelStyle] ?? '#b5122a'),
      metalness: 0.9,
      roughness: 0.25,
    });
    this.rimMaterial = rimMat;

    this.disposables.push(bodyMat, trimMat, accentMat, headlightMat, tireMat, rimMat);

    // Sculpted aerodynamic wedge body
    const shape = new THREE.Shape();
    shape.moveTo(-2.25, 0.16);
    shape.lineTo(-2.32, 0.56);
    shape.lineTo(-1.85, 0.78);
    shape.lineTo(-0.7, 1.16);
    shape.lineTo(-0.15, 1.12);
    shape.lineTo(1.05, 0.74);
    shape.lineTo(2.3, 0.42);
    shape.lineTo(2.45, 0.18);
    shape.lineTo(2.1, 0.12);
    shape.lineTo(-2.0, 0.12);
    shape.closePath();

    const extrudeSettings: THREE.ExtrudeGeometryOptions = {
      depth: 1.48,
      bevelEnabled: true,
      bevelThickness: 0.14,
      bevelSize: 0.14,
      bevelSegments: 4,
      curveSegments: 12,
    };
    const bodyGeo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    bodyGeo.translate(0, 0, -0.74);
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    group.add(bodyMesh);
    this.disposables.push(bodyGeo);

    // Cockpit canopy
    const canopyGeo = new THREE.BoxGeometry(1.55, 0.34, 1.15);
    const canopyMat = new THREE.MeshPhysicalMaterial({
      color: 0x090909,
      metalness: 0.9,
      roughness: 0.08,
      transmission: 0.25,
    });
    const canopy = new THREE.Mesh(canopyGeo, canopyMat);
    canopy.position.set(-0.32, 0.96, 0);
    group.add(canopy);
    this.disposables.push(canopyGeo, canopyMat);

    // Front splitter & rear wing
    const splitterGeo = new THREE.BoxGeometry(0.65, 0.05, 1.78);
    const splitter = new THREE.Mesh(splitterGeo, trimMat);
    splitter.position.set(2.18, 0.11, 0);
    group.add(splitter);
    this.disposables.push(splitterGeo);

    const wingGeo = new THREE.BoxGeometry(0.55, 0.05, 1.72);
    const wing = new THREE.Mesh(wingGeo, trimMat);
    wing.position.set(-2.05, 1.02, 0);
    wing.rotation.z = 0.08;
    group.add(wing);

    const strutGeo = new THREE.BoxGeometry(0.08, 0.36, 0.08);
    [-0.58, 0.58].forEach((z) => {
      const strut = new THREE.Mesh(strutGeo, trimMat);
      strut.position.set(-1.98, 0.84, z);
      group.add(strut);
    });
    this.disposables.push(wingGeo, strutGeo);

    // Crimson / Accent strips
    const sideStripGeo = new THREE.BoxGeometry(3.2, 0.04, 0.03);
    [-0.88, 0.88].forEach((z) => {
      const strip = new THREE.Mesh(sideStripGeo, accentMat);
      strip.position.set(0.05, 0.3, z);
      group.add(strip);
    });
    this.disposables.push(sideStripGeo);

    // Rear taillight bar
    const tailGeo = new THREE.BoxGeometry(0.05, 0.07, 1.56);
    const tail = new THREE.Mesh(tailGeo, accentMat);
    tail.position.set(-2.32, 0.58, 0);
    group.add(tail);
    this.disposables.push(tailGeo);

    // Headlights
    const headGeo = new THREE.BoxGeometry(0.06, 0.06, 0.36);
    [-0.52, 0.52].forEach((z) => {
      const head = new THREE.Mesh(headGeo, headlightMat);
      head.position.set(2.28, 0.45, z);
      group.add(head);
    });
    this.disposables.push(headGeo);

    // Wheels
    const wheelGeo = new THREE.CylinderGeometry(0.39, 0.39, 0.28, 28);
    const rimGeo = new THREE.TorusGeometry(0.24, 0.04, 12, 28);
    const wheelPositions: Array<[number, number]> = [
      [1.42, 0.86],
      [1.42, -0.86],
      [-1.42, 0.86],
      [-1.42, -0.86],
    ];

    wheelPositions.forEach(([x, z]) => {
      const wheel = new THREE.Mesh(wheelGeo, tireMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(x, 0.38, z);
      group.add(wheel);

      const rim = new THREE.Mesh(rimGeo, rimMat);
      rim.position.set(x, 0.38, z + Math.sign(z) * 0.16);
      group.add(rim);
    });
    this.disposables.push(wheelGeo, rimGeo);
  }

  private animate = (): void => {
    if (!this.renderer || !this.scene || !this.camera || !this.carGroup) return;

    this.frameId = requestAnimationFrame(this.animate);
    if (!this.visible) return;
    const elapsed = this.clock.getElapsedTime();

    this.pointerCurrent.x += (this.pointerTarget.x - this.pointerCurrent.x) * 0.06;
    this.pointerCurrent.y += (this.pointerTarget.y - this.pointerCurrent.y) * 0.06;

    if (this.compact) {
      this.carGroup.rotation.y = this.startAngle + elapsed * 0.35;
      this.renderer.render(this.scene, this.camera);
      return;
    }

    const baseRotY = this.scrollRotate
      ? -0.35 + this.scrollRotation
      : -0.35 + this.pointerCurrent.x * 0.45 + Math.sin(elapsed * 0.35) * 0.12;

    this.carGroup.rotation.y = baseRotY;
    this.carGroup.rotation.x = this.pointerCurrent.y * 0.08;

    if (!this.scrollRotate) {
      this.camera.position.x = 5.4 + this.pointerCurrent.x * 0.35;
      this.camera.position.y = 2.05 - this.pointerCurrent.y * 0.22;
      this.camera.lookAt(0, 0.55, 0);
    }

    this.renderer.render(this.scene, this.camera);
  };

  ngOnDestroy(): void {
    if (this.frameId !== null) cancelAnimationFrame(this.frameId);
    if (this.resizeHandler) window.removeEventListener('resize', this.resizeHandler);
    if (this.pointerMoveHandler) window.removeEventListener('pointermove', this.pointerMoveHandler);
    if (this.scrollHandler) window.removeEventListener('scroll', this.scrollHandler);

    this.observer?.disconnect();
    this.disposables.forEach((d) => d.dispose());
    this.disposables = [];
    this.renderer?.dispose();
  }
}