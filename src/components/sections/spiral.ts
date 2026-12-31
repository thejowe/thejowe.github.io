import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { createScene } from './spiral-scene';

function showClock() {
  const clock = document.querySelector<HTMLTimeElement>('.utilities time')!;
  const format = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Europe/Madrid',
    hour: '2-digit',
    minute: '2-digit',
  });
  function tick() {
    clock.dateTime = new Date().toISOString();
    clock.textContent = `(Lleida) ${format.format(new Date())}`;
  }
  tick();
  clock.hidden = false;
  window.setInterval(tick, 10000);
}

export function startSpiral() {
  showClock();
  const root = document.querySelector<HTMLElement>('.spiral')!;
  const articles = Array.from(root.querySelectorAll('article'));
  const count = articles.length;
  if (!count) return;
  const canvas = root.querySelector('canvas')!;
  const list = root.querySelector<HTMLOListElement>('.project-index')!;
  const buttons = Array.from(list.querySelectorAll('button'));
  const next = root.querySelector<HTMLButtonElement>('.advance')!;
  const caption = root.querySelector<HTMLElement>('.intro-caption')!;
  gsap.registerPlugin(ScrollTrigger);
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    const events = new AbortController();
    const { signal } = events;
    let scene: ReturnType<typeof createScene> | undefined;
    let timeline: gsap.core.Timeline | undefined;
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
      timeline?.scrollTrigger?.kill();
      timeline?.kill();
      scene?.dispose();
      root.classList.remove('interactive', 'intro');
      root.style.removeProperty('height');
      caption.hidden = true;
      canvas.hidden = list.hidden = next.hidden = true;
      articles.forEach((article) => (article.hidden = false));
    }

    async function init() {
      if (signal.aborted) return;
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return;
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      const { createScene } = await import('./spiral-scene');
      if (signal.aborted) return;
      const images = articles.map((article) => article.querySelector('img')!);
      await Promise.all(images.map((image) => image.decode()));
      if (signal.aborted) return;
      scene = createScene(canvas, images);
      root.classList.add('interactive');
      root.style.height = `${(count + 1) * 100}vh`;
      canvas.hidden = list.hidden = false;
      resize();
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
      canvas.addEventListener('webglcontextlost', reset, { signal });
      window.addEventListener('resize', resize, { signal });
      document.addEventListener('visibilitychange', update, { signal });
    }

    function schedule() {
      const load = () => init().catch(reset);
      if ('requestIdleCallback' in window) window.requestIdleCallback(load, { timeout: 800 });
      else setTimeout(load, 0);
    }
    if (document.readyState === 'complete') schedule();
    else window.addEventListener('load', schedule, { once: true, signal });
    return reset;
  });
}
