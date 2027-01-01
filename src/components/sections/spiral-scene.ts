import {
  BackSide,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HalfFloatType,
  PMREMGenerator,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PerspectiveCamera,
  RepeatWrapping,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import typeface from './wordmark.typeface.json';

export function createScene(canvas: HTMLCanvasElement, images: HTMLImageElement[]) {
  // Cuatro paneles de un cuarto de vuelta; el del medio se repite para cerrar la cinta.
  // shortcut: solo tres proyectos, repartir los paneles de otra forma al añadir un cuarto.
  const panels = [images[0], images[1], images[2], images[1]];
  const atlas = document.createElement('canvas');
  atlas.width = panels.length * 1440;
  atlas.height = 900;
  const ctx = atlas.getContext('2d')!;
  panels.forEach((img, i) => ctx.drawImage(img, 1440 * i, 0, 1440, 900));
  const map = new CanvasTexture(atlas);
  map.colorSpace = SRGBColorSpace;
  map.wrapS = RepeatWrapping;
  map.repeat.x = -1;
  map.offset.x = 0.625;
  const geometry = new CylinderGeometry(4, 4, 3.93, 192, 1, true);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    // The shallow rise returns to its starting height at the rear seam.
    position.setY(i, position.getY(i) + (0.55 * position.getX(i)) / 4);
  }
  const band = new Mesh(geometry, new MeshBasicMaterial({ map, side: BackSide }));
  const renderer = new WebGLRenderer({ canvas });
  renderer.transmissionResolutionScale = 0.6;
  const scene = new Scene();
  const paper = new Color('#e3e6e9');
  const background = paper.clone();
  scene.background = background;
  const camera = new PerspectiveCamera(98, 1, 0.05, 40);
  const ring = new Group();
  ring.add(band);
  scene.add(ring, camera);
  const room = new RoomEnvironment();
  const generator = new PMREMGenerator(renderer);
  const reflection = generator.fromScene(room, 0.035);
  scene.environment = reflection.texture;
  generator.dispose();
  room.dispose();
  const font = new FontLoader().parse(typeface);
  const glass = new MeshPhysicalMaterial({
    transmission: 1,
    roughness: 0.05,
    thickness: 0.28,
    ior: 1.5,
    iridescence: 0.45,
    clearcoat: 1,
    dispersion: 0.06,
    envMapIntensity: 2.8,
  });
  const letters = new Group();
  function text(value: string, size: number) {
    return new Mesh(
      new TextGeometry(value, {
        font,
        size,
        depth: size * 0.19,
        bevelEnabled: true,
        bevelSize: size * 0.019,
        bevelThickness: size * 0.035,
        bevelSegments: 3,
        curveSegments: 8,
      }),
      glass,
    );
  }
  const name = text('thejowe', 1);
  name.geometry.center();
  name.geometry.computeBoundingBox();
  const width = name.geometry.boundingBox!.max.x * 2;
  const copyright = text('©', 0.23);
  copyright.position.set(width / 2 + 0.06, 0.19, 0);
  letters.add(name, copyright);
  camera.add(letters);
  for (const [x, y, power] of [
    [-2, 4, 4],
    [3, -1, 2],
  ]) {
    const light = new DirectionalLight(0xffffff, power);
    light.position.set(x, y, 4);
    scene.add(light);
  }

  const composer = new EffectComposer(
    renderer,
    new WebGLRenderTarget(1, 1, { type: HalfFloatType }),
  );
  // Suaviza la geometría antes de la lente. La salida solo dibuja un plano.
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const samples = gl.getInternalformatParameter(
    gl.RENDERBUFFER,
    gl.RGBA16F,
    gl.SAMPLES,
  ) as Int32Array | null;
  const msaa = samples?.find((n) => n <= 4) ?? 0;
  composer.addPass(new RenderPass(scene, camera));
  const lens = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, reveal: { value: 1 }, tint: { value: 1 } },
    vertexShader: `varying vec2 uv0;
      void main(){ uv0=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform sampler2D tDiffuse;
      uniform float reveal;
      uniform float tint;
      varying vec2 uv0;
      void main(){
        vec2 d=uv0-.5;
        float edge=smoothstep(.22,.51,abs(d.x))*reveal;
        vec2 uv=.5+d*mix(1.,.98+.09*dot(d,d),reveal);
        if(edge==0.){
          gl_FragColor=texture2D(tDiffuse,uv);
          return;
        }
        vec2 smear=d*edge*edge*.17;
        vec3 sum=vec3(0.);
        for(int i=0;i<11;i++){
          vec2 tap=uv+smear*(float(i)/10.-.5);
          tap.y+=sin(float(i)*2.4)*edge*edge*.009;
          sum+=vec3(texture2D(tDiffuse,tap+smear*.42).r,
                    texture2D(tDiffuse,tap).g,texture2D(tDiffuse,tap-smear*.36).b);
        }
        vec3 color=sum/11.;
        color=mix(color,vec3(.69,.73,.77),edge*.06*tint);
        gl_FragColor=vec4(color,1.);
      }`,
  });
  const output = new OutputPass();
  composer.addPass(lens);
  composer.addPass(output);

  function resize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(innerWidth, innerHeight, false);
    composer.readBuffer.samples =
      devicePixelRatio < 1.5 && canvas.width * canvas.height <= 2560 * 1440 ? msaa : 0;
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
  }

  // Espera al primer fotograma de la GPU sin bloquear el barrido de luz del navegador.
  async function waitForFrame(signal: AbortSignal) {
    const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!fence) return;
    gl.flush();
    while (!signal.aborted && gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) {
      await new Promise(requestAnimationFrame);
    }
    gl.deleteSync(fence);
  }

  function wordmarkCoverage(loaderWidth = 0) {
    if (loaderWidth) return (0.84 * loaderWidth) / innerWidth;
    return camera.aspect < 0.8 ? 0.77 : 0.42;
  }

  function draw(progress: number, reveal = 1, loaderWidth = 0) {
    if (document.hidden) return;
    const approach = MathUtils.smoothstep(progress, 0, 1);
    const spin = MathUtils.smoothstep(progress, 1, 2) + MathUtils.smoothstep(progress, 2, 3);
    const mobile = camera.aspect < 0.8;
    camera.fov = MathUtils.lerp(mobile ? 86 : 116, mobile ? 72 : 80, approach);
    // El primer encuadre reproduce el rótulo de carga a su tamaño real en pantalla.
    if (loaderWidth && reveal < 1) {
      const startFov = 2 * Math.atan((0.7 * innerHeight) / loaderWidth);
      camera.fov = MathUtils.lerp(MathUtils.radToDeg(startFov), camera.fov, reveal);
    }
    const light = reveal * reveal;
    background.copy(paper).multiplyScalar(light);
    band.material.color.setScalar(light);
    scene.environmentRotation.set(0.56 * (1 - reveal), -1.7 * (1 - reveal), -0.1 * (1 - reveal));
    glass.envMapIntensity = MathUtils.lerp(12, 2.8, reveal);
    glass.metalness = 0.6 * (1 - reveal);
    // Sin ancho inicial, la marca y la portada comparten exactamente la misma proyección.
    lens.uniforms.reveal.value = loaderWidth ? reveal : 1;
    lens.uniforms.tint.value = loaderWidth ? 1 : reveal;
    camera.position.z = MathUtils.lerp(3.83, mobile ? 1.1 : -0.5, approach);
    camera.updateProjectionMatrix();
    ring.scale.x = mobile ? MathUtils.lerp(0.27, 0.53, approach) : 1;
    ring.position.y = (mobile ? 0.25 : 0.9) * (1 - approach);
    band.scale.y = MathUtils.lerp(mobile ? 1.05 : 1.6, 1, approach);
    band.rotation.set(
      0,
      -0.8 * (1 - approach) + (spin * Math.PI) / 2,
      0.07 * (1 - approach),
      'ZXY',
    );
    letters.visible = approach < 0.98;
    letters.position.set(0, approach * 0.85, -1.8);
    const frameWidth = 3.6 * Math.tan(MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
    const coverage = MathUtils.lerp(wordmarkCoverage(loaderWidth), wordmarkCoverage(), reveal);
    letters.scale.setScalar(((frameWidth * coverage) / width) * (1 - approach));
    composer.render();
  }

  function captureWordmark(still = document.createElement('canvas')) {
    still.width = canvas.width;
    still.height = canvas.height;
    still.setAttribute('aria-hidden', 'true');
    draw(0, 0);
    still.getContext('2d')!.drawImage(canvas, 0, 0);
    return still;
  }

  function dispose() {
    geometry.dispose();
    band.material.dispose();
    map.dispose();
    name.geometry.dispose();
    copyright.geometry.dispose();
    glass.dispose();
    reflection.dispose();
    lens.dispose();
    output.dispose();
    composer.dispose();
    renderer.dispose();
  }
  return { resize, draw, waitForFrame, captureWordmark, wordmarkCoverage, dispose };
}
