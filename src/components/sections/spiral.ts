import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { createScene } from './spiral-scene';

type SpiralScene = ReturnType<typeof createScene>;

export function startSpiral() {
  const html = document.documentElement;
  const root = document.querySelector<HTMLElement>('.spiral')!;
  const articles = Array.from(root.querySelectorAll('article'));
  const count = articles.length;
  const motion = '(prefers-reduced-motion: no-preference)';
  if (!count) {
    html.classList.remove('spiral-loading');
    return;
  }
  if (!matchMedia(motion).matches) html.classList.remove('spiral-loading');
  else if (!html.classList.contains('spiral-loading')) return;
  const canvas = root.querySelector('canvas')!;
  const list = root.querySelector<HTMLOListElement>('.project-index')!;
  const buttons = Array.from(list.querySelectorAll('button'));
  const next = root.querySelector<HTMLButtonElement>('.advance')!;
  const caption = root.querySelector<HTMLElement>('.intro-caption')!;
  gsap.registerPlugin(ScrollTrigger);
  gsap.matchMedia().add(motion, () => {
    const events = new AbortController();
    const { signal } = events;
    let scene: SpiralScene | undefined;
    let timeline: gsap.core.Timeline | undefined;
    let entrance: gsap.core.Animation | undefined;
    let illumination: Animation | undefined;
    const state = { progress: 0 };
    let active = -1;
    function update() {
      const progress = state.progress;
      root.classList.toggle('intro', progress < 0.45);
      caption.hidden = progress >= 0.45;
      caption.style.opacity = String(Math.max(0, 1 - progress / 0.45));
      const stop = Math.round(progress);
      if (stop !== active) {
        active = stop;
        next.hidden = active !== 0;
        articles.forEach((article, index) => {
          article.hidden = active !== index + 1;
        });
      }
      buttons.forEach((button, index) => {
        if (index + 1 === stop) button.setAttribute('aria-current', 'true');
        else button.removeAttribute('aria-current');
      });
      scene?.draw(progress);
    }

    function resize() {
      scene?.resize();
      update();
    }

    function jump(stop: number) {
      const trigger = timeline!.scrollTrigger!;
      const target = gsap.utils.clamp(0, count, stop);
      window.scrollTo({ top: (trigger.end * target) / count, behavior: 'smooth' });
    }

    function reset() {
      if (signal.aborted) return;
      events.abort();
      illumination?.cancel();
      entrance?.kill();
      html.classList.remove('spiral-loading');
      timeline?.scrollTrigger?.kill();
      timeline?.kill();
      scene?.dispose();
      root.classList.remove('interactive', 'intro');
      root.style.removeProperty('height');
      caption.hidden = true;
      canvas.hidden = list.hidden = next.hidden = true;
      articles.forEach((article) => (article.hidden = false));
    }

    async function playEntrance(scene: SpiralScene) {
      const loader = root.querySelector<HTMLElement>('.spiral-loader')!;
      const sweep = loader.querySelector<HTMLElement>('.sweep')!;
      const opening = { reveal: 0 };
      let width = loader.offsetWidth;
      let still: HTMLCanvasElement | undefined;
      const cancelled = () => signal.aborted || !html.classList.contains('spiral-loading');
      const draw = () => scene.draw(0, opening.reveal, width);
      function resizeOpening() {
        if (!loader.hidden) width = loader.offsetWidth;
        scene.resize();
        if (still) {
          scene.captureWordmark(still);
          scene.draw(0);
        } else draw();
      }
      window.addEventListener('resize', resizeOpening, { signal });
      const start = performance.now();
      resizeOpening();
      await scene.waitForFrame(signal);
      if (cancelled()) return reset();

      // Distingue la compilación inicial de una GPU que tarda en dibujar cada fotograma.
      if (performance.now() - start > 100) {
        const frameStart = performance.now();
        still = scene.captureWordmark();
        await scene.waitForFrame(signal);
        if (cancelled()) return reset();
        if (performance.now() - frameStart > 100) {
          scene.draw(0);
          await scene.waitForFrame(signal);
          if (cancelled()) return reset();
        } else {
          still = undefined;
          draw();
        }
      }

      // Completa el barrido desde donde esté, también con la escena en caché.
      const elapsed = Number(sweep.getAnimations()[0]?.currentTime ?? 0);
      illumination = sweep.animate(
        [{ transform: getComputedStyle(sweep).transform }, { transform: 'translateX(0)' }],
        { duration: Math.max(320, 1300 - elapsed), easing: 'ease-in-out', fill: 'forwards' },
      );
      await illumination.finished;
      if (cancelled()) return reset();
      if (still) {
        loader.hidden = true;
        canvas.before(still);
        const scale = scene.wordmarkCoverage(width) / scene.wordmarkCoverage();
        // El cambio de luz empieza cuando las dos siluetas ya coinciden.
        entrance = gsap
          .timeline()
          .from(still, { scale, duration: 0.68, ease: 'power2.inOut' })
          .from(canvas, {
            opacity: 0,
            duration: 0.27,
            ease: 'power1.inOut',
            clearProps: 'opacity',
          });
        signal.addEventListener(
          'abort',
          () => {
            still?.remove();
            canvas.style.removeProperty('opacity');
          },
          { once: true },
        );
      } else {
        entrance = gsap.to(opening, {
          reveal: 1,
          duration: 0.95,
          ease: 'power2.inOut',
          onUpdate: draw,
        });
      }
      canvas.hidden = false;
      await entrance;
      still?.remove();
      still = undefined;
      entrance = undefined;
      window.removeEventListener('resize', resizeOpening);
      html.classList.remove('spiral-loading');
    }

    async function init() {
      const loading = html.classList.contains('spiral-loading');
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return reset();
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      const images = articles.map((article) => article.querySelector('img')!);
      const [{ createScene }] = await Promise.all([
        import('./spiral-scene'),
        ...images.map((image) => image.decode()),
      ]);
      if (signal.aborted || (loading && !html.classList.contains('spiral-loading'))) return;
      canvas.addEventListener('webglcontextlost', reset, { signal });
      scene = createScene(canvas, images);
      if (loading) await playEntrance(scene);
      if (signal.aborted) return;
      root.classList.add('interactive');
      root.style.height = `${(count + 1) * 100}vh`;
      canvas.hidden = list.hidden = false;
      if (!loading) scene.resize();
      update();
      timeline = gsap
        .timeline({
          scrollTrigger: {
            trigger: root,
            start: 0,
            end: 'max',
            scrub: 0.28,
            snap: {
              snapTo: 1 / count,
              inertia: false,
              delay: 0.2,
              duration: { min: 0.18, max: 0.48 },
              ease: 'power2.inOut',
            },
          },
        })
        .to(state, { progress: count, duration: count, ease: 'none', onUpdate: update });
      ScrollTrigger.refresh();
      buttons.forEach((button, index) =>
        button.addEventListener('click', () => jump(index + 1), { signal }),
      );
      next.addEventListener('click', () => jump(1), { signal });
      // Clic en la cinta: abre la web del proyecto activo (en la intro, entra al primero).
      canvas.addEventListener(
        'click',
        () => {
          if (active < 1) jump(1);
          else articles[active - 1]?.querySelector('a')?.click();
        },
        { signal },
      );
      window.addEventListener(
        'keydown',
        (event) => {
          if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
          const down =
            event.key === 'ArrowDown' || event.key === 'ArrowRight' || event.key === 'PageDown';
          if (
            !down &&
            event.key !== 'ArrowUp' &&
            event.key !== 'ArrowLeft' &&
            event.key !== 'PageUp'
          )
            return;
          event.preventDefault();
          jump(Math.round(state.progress) + (down ? 1 : -1));
        },
        { signal },
      );
      window.addEventListener('resize', resize, { signal });
      document.addEventListener('visibilitychange', update, { signal });
    }

    init().catch(reset);
    return reset;
  });
}
