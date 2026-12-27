import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { ACESFilmicToneMapping, CanvasTexture, DirectionalLight, HemisphereLight, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, WebGLRenderer } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/** Soft contact shadow. The car never moves, so a painted one is enough. */
function groundShadow() {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 256;
  const g = canvas.getContext('2d')!;
  g.filter = 'blur(20px)';
  g.fillStyle = 'rgba(0,0,0,.85)';
  g.fillRect(62, 62, 388, 132);
  const map = new CanvasTexture(canvas);
  const mesh = new Mesh(new PlaneGeometry(5.7, 2.85), new MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = .004;
  return mesh;
}

export async function mountViewer(canvas: HTMLCanvasElement, signal: AbortSignal) {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!context) throw Error('WebGL unavailable');
  const bytes = await (await fetch('/car.glb', { signal })).arrayBuffer();
  const { scene: car } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes, '');
  const releaseModel = () => car.traverse(object => {
    if (object instanceof Mesh) {
      object.geometry.dispose();
      for (const material of [object.material].flat()) material.dispose();
    }
  });
  if (signal.aborted) { releaseModel(); return; }
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = .9;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const scene = new Scene();
  const camera = new PerspectiveCamera(24, 1, .1, 50);
  const room = new RoomEnvironment();
  const generator = new PMREMGenerator(renderer);
  const env = generator.fromScene(room, .04);
  scene.environment = env.texture;
  scene.environmentIntensity = .75;
  room.dispose();
  generator.dispose();
  const key = new DirectionalLight(0xfffaff, 1.65);
  key.position.set(-4, 6, 3);
  const rim = new DirectionalLight(0xffffff, 1.1);
  rim.position.set(5, 3.5, -5);
  const shadow = groundShadow();
  scene.add(car, shadow, key, rim, new HemisphereLight(0xffffff, 0x55524c, .35));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let yaw = -.74, pitch = .16, distance = 8, frame = 0;
  let angle = reduced.matches ? yaw : yaw - .38, elevation = pitch;
  let last = performance.now();
  function draw(now: number) {
    frame = 0;
    const factor = reduced.matches ? 1 : 1 - Math.exp(-Math.min(50, now - last) / 78);
    last = now;
    angle += (yaw - angle) * factor;
    elevation += (pitch - elevation) * factor;
    // Fit the near bumper as the user lifts the camera or turns the car end-on.
    distance = Math.max(6.6, 5.52 + 8.6 * elevation, 13.4 / camera.aspect);
    const radius = distance * Math.cos(elevation);
    camera.position.set(radius * Math.sin(angle), .64 + distance * Math.sin(elevation), radius * Math.cos(angle));
    camera.lookAt(0, .64, 0);
    renderer.render(scene, camera);
    if (Math.abs(yaw - angle) + Math.abs(pitch - elevation) > .0005) invalidate();
  }
  function invalidate() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function reset() { yaw = -.74; pitch = .16; invalidate(); }
  function rotate(x: number, y: number) {
    yaw -= x;
    pitch = Math.max(.035, Math.min(.86, pitch + y));
    invalidate();
  }
  const observer = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    invalidate();
  });
  observer.observe(canvas);
  let pointer = -1, x = 0, y = 0;
  canvas.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    pointer = e.pointerId;
    canvas.setPointerCapture(pointer);
    x = e.clientX; y = e.clientY;
  }, { signal });
  canvas.addEventListener('pointermove', e => {
    if (pointer !== e.pointerId) return;
    rotate((e.clientX - x) * 5 / canvas.clientWidth, (e.clientY - y) * .007);
    x = e.clientX; y = e.clientY;
  }, { signal });
  canvas.addEventListener('lostpointercapture', () => { pointer = -1; }, { signal });
  canvas.addEventListener('keydown', e => {
    switch (e.key) {
      case 'ArrowLeft': rotate(-.3, 0); break;
      case 'ArrowRight': rotate(.3, 0); break;
      case 'ArrowUp': rotate(0, .12); break;
      case 'ArrowDown': rotate(0, -.12); break;
      case 'Home': reset(); break;
      default: return;
    }
    e.preventDefault();
  }, { signal });
  canvas.addEventListener('webglcontextrestored', invalidate, { signal });
  signal.addEventListener('abort', () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
    releaseModel();
    env.dispose();
    shadow.material.map?.dispose();
    shadow.material.dispose();
    shadow.geometry.dispose();
    renderer.dispose();
  }, { once: true });
  return reset;
}
