import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { createScene } from './spiral-scene';

function showClock() {
  const clock = document.querySelector<HTMLTimeElement>('.utilities time')!;
  const format = new Intl.DateTimeFormat('es-ES', {
    timeZone: 'Europe/Madrid',
    hour: '2-digit',
    minute: '2-digit',
  });
  function tick() {
    clock.dateTime = format.format(new Date());
    clock.textContent = `(BCN) ${clock.dateTime}`;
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
  const brand = document.querySelector<HTMLElement>('.identity h1')!;
  const word = brand.querySelector('a')!;
  gsap.registerPlugin(ScrollTrigger);
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    const events = new AbortController();
    const { signal } = events;
    let scene: ReturnType<typeof createScene> | undefined;
    let timeline: gsap.core.Timeline | undefined;
    const state = { progress: 0 };
    let active = -1;
    let scale = 1;
    let left = 0;
    let top = 0;

    function update() {
      const progress = state.progress;
      const intro = 1 - gsap.parseEase('power2.out')(Math.min(progress / 0.8, 1));
      word.style.transform = `translate(${left * intro}px, ${top * intro}px) scale(${1 + (scale - 1) * intro})`;
      const stop = Math.round(progress);
      const current = Math.abs(progress - stop) < 0.14 ? stop : -1;
      if (current !== active) {
        active = current;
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
      const slot = brand.getBoundingClientRect();
      scale = Math.min((innerWidth * (innerWidth < 700 ? 0.86 : 0.56)) / slot.width, (innerHeight * 0.25) / slot.height);
      left = (innerWidth - slot.width * scale) / 2 - slot.left;
      top = (innerHeight - slot.height * scale) / 2 - slot.top;
      scene?.resize();
      update();
    }

    function jump(stop: number) {
      const trigger = timeline!.scrollTrigger!;
      const target = gsap.utils.clamp(0, count, stop);
      window.scrollTo({ top: (trigger.end * target) / count, behavior: 'smooth' });
    }

    function reset() {
      events.abort();
      timeline?.scrollTrigger?.kill();
      timeline?.kill();
      scene?.dispose();
      root.classList.remove('interactive');
      root.style.removeProperty('height');
      word.style.removeProperty('transform');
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
      scene = createScene(canvas, articles);
      root.classList.add('interactive');
      root.style.height = `${(count + 1) * 100}vh`;
      canvas.hidden = list.hidden = false;
      resize();
      timeline = gsap.timeline({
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
      }).to(state, { progress: count, duration: count, ease: 'none', onUpdate: update });
      ScrollTrigger.refresh();
      buttons.forEach((button, index) => button.addEventListener('click', () => jump(index + 1), { signal }));
      next.addEventListener('click', () => jump(1), { signal });
      window.addEventListener('keydown', (event) => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        const down = event.key === 'ArrowDown' || event.key === 'PageDown';
        if (!down && event.key !== 'ArrowUp' && event.key !== 'PageUp') return;
        event.preventDefault();
        jump(Math.round(state.progress) + (down ? 1 : -1));
      }, { signal });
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
