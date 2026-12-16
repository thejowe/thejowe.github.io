import {
  CanvasTexture,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
  MathUtils,
} from 'three';

const palettes = [
  ['#ffd8b0', '#fb799b', '#a51354'],
  ['#d3fbef', '#46e8b3', '#006f6d'],
  ['#d0e4ff', '#759dff', '#292bbc'],
  ['#fbf8bc', '#dbff42', '#437133'],
  ['#f8ddff', '#c693ff', '#5a21a5'],
  ['#ffcc93', '#ff6935', '#ae1d04'],
  ['#edfffa', '#81e8fd', '#2058b0'],
];

function poster(article: HTMLElement, portrait: boolean) {
  const slug = article.dataset.slug!;
  let seed = 0;
  for (const letter of slug) seed = (Math.imul(31, seed) + letter.charCodeAt(0)) >>> 0;
  const [paper, color, shadow] = palettes[seed % palettes.length];
  const canvas = document.createElement('canvas');
  const width = (canvas.width = portrait ? 960 : 1792);
  const height = (canvas.height = portrait ? 1440 : 1024);
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  const background = context.createLinearGradient(0, 0, width * 0.88, height);
  background.addColorStop(0, paper);
  background.addColorStop(0.65, color);
  background.addColorStop(1, paper);
  context.fillStyle = background;
  context.fillRect(0, 0, width, height);

  const turn = Math.PI * 2;
  const lobes = 2 + (seed % 3);
  const phase = (seed % 13) * 0.3;
  const ribs = Array.from({ length: 180 }, (_, index) => {
    const angle = (index / 180) * turn;
    const wave = angle * lobes + phase;
    const depth = Math.sin(wave);
    const orbit = 1 + 0.48 * Math.cos(wave);
    return {
      left: width * (portrait ? 0.51 : 0.66) + Math.cos(angle) * orbit * width * (portrait ? 0.28 : 0.21),
      top: height * (portrait ? 0.565 : 0.59) + Math.sin(angle) * orbit * height * (portrait ? 0.173 : 0.16),
      radius: (portrait ? 110 : 122) * (1 + depth * 0.24),
      depth,
    };
  });
  for (const { left, top, radius } of ribs.sort((first, second) => first.depth - second.depth)) {
    const rib = context.createRadialGradient(left - radius * 0.34, top - radius * 0.45, 0, left, top, radius);
    rib.addColorStop(0, '#fff');
    rib.addColorStop(0.24, paper);
    rib.addColorStop(0.45, color);
    rib.addColorStop(0.73, shadow);
    rib.addColorStop(0.89, '#17141f');
    rib.addColorStop(0.97, shadow);
    rib.addColorStop(1, paper);
    context.fillStyle = rib;
    context.beginPath();
    context.arc(left, top, radius, 0, turn);
    context.fill();
  }

  const margin = portrait ? 58 : 78;
  context.fillStyle = '#14141a';
  context.textBaseline = 'top';
  context.font = `bold ${portrait ? 128 : 178}px Arial, sans-serif`;
  context.letterSpacing = portrait ? '-7px' : '-10px';
  context.fillText(article.querySelector('h2')!.textContent, margin - 8, margin - 12, width - margin * 2);
  context.font = 'bold 28px monospace';
  context.letterSpacing = '1px';
  context.fillText(article.querySelector('.year')?.textContent ?? '', margin, margin + (portrait ? 136 : 182));
  context.fillText(article.querySelector('.stack')!.textContent.toUpperCase(), margin, height - margin - 20, width - margin * 2);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

export function createScene(canvas: HTMLCanvasElement, articles: HTMLElement[]) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  const scene = new Scene();
  const camera = new PerspectiveCamera(42, 1, 0.1, 60);
  const helix = new Group();
  scene.add(helix);
  const step = 0.86;
  const arc = 0.8;
  const panels = articles.map(() => {
    const panel = new Mesh(new PlaneGeometry(), new MeshBasicMaterial({ side: DoubleSide }));
    helix.add(panel);
    return panel;
  });
  let portrait: boolean;
  let radius: number;
  let height: number;

  function resize() {
    const aspect = window.innerWidth / window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    if (portrait === (aspect < 0.85)) return;
    portrait = aspect < 0.85;
    radius = portrait ? 2.4 : 4;
    height = portrait ? 2.88 : 1.83;
    const geometry = new PlaneGeometry(1, height, 64);
    const positions = geometry.attributes.position;
    for (let vertex = 0; vertex < positions.count; vertex++) {
      const angle = positions.getX(vertex) * arc;
      positions.setX(vertex, radius * Math.sin(angle));
      positions.setZ(vertex, radius * (Math.cos(angle) - 1));
    }
    panels[0].geometry.dispose();
    panels.forEach((panel, index) => {
      panel.geometry = geometry;
      panel.material.map?.dispose();
      panel.material.map = poster(articles[index], portrait);
      panel.material.needsUpdate = true;
    });
  }

  function draw(progress: number) {
    if (document.hidden) return;
    const approach = MathUtils.smoothstep(progress, 0, 0.88);
    const intro = 1 - approach;
    const position = Math.max(0, progress - 1);
    const front = Math.floor(position) + MathUtils.smoothstep(position % 1, 0.12, 0.88);
    const transit = Math.sin((front % 1) * Math.PI);
    const rise = height * (0.54 - 0.38 * intro);
    const start = Math.min(2.15, (panels.length - 1) * step / 2);
    helix.rotation.set(0.86 * intro, -start * intro - front * step, 0.14 * intro, 'ZXY');
    helix.position.y = front * rise;
    helix.scale.x = 1 + (portrait ? 0 : 0.35) * intro;
    panels.forEach((panel, index) => {
      const angle = index * step;
      panel.rotation.set(-0.49 * intro, angle, 0, 'YXZ');
      panel.position.set(radius * Math.sin(angle), ((panels.length - 1) * 0.5 * intro - index) * rise, radius * Math.cos(angle));
    });
    const focus = Math.max(height / (portrait ? 0.72 : 0.53), (radius * 1.06) / camera.aspect);
    const distance = Math.max(radius * 3.6, radius * (portrait ? 3.75 : 4.7) / camera.aspect);
    camera.position.z = MathUtils.lerp(distance, radius + focus * (1 + 0.48 * transit), approach);
    renderer.render(scene, camera);
  }

  function dispose() {
    panels[0].geometry.dispose();
    panels.forEach(({ material }) => {
      material.map?.dispose();
      material.dispose();
    });
    renderer.dispose();
  }

  return { resize, draw, dispose };
}
