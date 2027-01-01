# TODO maestro — Portfolio web

## 2026-12-31 · Portadas de SecondThought y Cofounder

- [x] Actualizadas las [dos imágenes](todo/visual.md) con las webs publicadas.

## 2026-12-31 · Páginas interiores con el diseño de la portada

- [x] Sobre mí, Contacto, Proyectos, fichas y 404 usan el diseño de [DISENO-ESPIRAL.md](DISENO-ESPIRAL.md). Retirados el pixel art, sus fuentes y el selector de tema.

## 2026-12-31 · Entrada de la portada

- [x] El zoom mantiene la resolución de la portada desde el primer fotograma.
- [x] El [rótulo de cristal](todo/visual.md) se ilumina mientras carga la espiral y crece hasta su posición inicial. La [lista accesible](todo/calidad.md) sigue disponible si falla la carga o se prefiere reducir el movimiento.

## 2026-12-31 · SecondThought en el portfolio

- [x] Añadido SecondThought a la espiral y a [Proyectos](todo/proyectos.md); CoStriver figura con el rol de CTO y la ubicación pasa a Lleida. Suite de Playwright y capturas a 1120 × 700 y 375 × 812.

## 2026-12-25 · Portada de Cofounder

- [x] Actualizadas la imagen de [Cofounder](todo/visual.md) en la espiral y la [demo del proyecto](todo/proyectos.md) con la portada de [getcofounder.app](https://getcofounder.app/).

## ▶ Al retomar (2026-11-07): plan creado, código sin empezar

**Estado:** solo existe el plan (`docs/plan/`), los agentes (`.claude/agents/`) y la skill `pilar`. Directorio sin `git init`, sin scaffold, sin repo remoto. Nada publicado.

**Siguiente paso:** lanzar `arquitecto` (bloquea al resto). En paralelo, el usuario puede responder las decisiones abiertas D1-D8 de `PLAN.md` (las que más bloquean: D3 nombre/posicionamiento y D4 repos privados).

**Datos reales:** usuario GitHub `thejowe`, 13 repos (8 públicos, 5 privados). Ver `CONCEPTO.md`.

---

## Tablero por bloque

Marca aquí el resumen; el detalle vive en `docs/plan/todo/<bloque>.md`.

| Bloque | Estado | Casillas | Detalle |
|---|---|---|---|
| arquitecto | hecho salvo `codex review` (sin commit) | 11/12 | [todo/arquitecto.md](todo/arquitecto.md) |
| contenido | bloqueado (D3, D4) | 0/9 | [todo/contenido.md](todo/contenido.md) |
| proyectos | espera a arquitecto | 0/9 | [todo/proyectos.md](todo/proyectos.md) |
| visual | espera a arquitecto (D2) | 0/13 | [todo/visual.md](todo/visual.md) |
| calidad | arranca con scaffold | 0/14 | [todo/calidad.md](todo/calidad.md) |
| publicacion | último; confirmar cada acción | 0/9 | [todo/publicacion.md](todo/publicacion.md) |

## Registro de cambios

- 2026-12-16 — Portada clara con cinta continua de Cofounder y CoStriver, marca de cristal y ocho capturas de escritorio y móvil en `espiral2/`.

- 2026-12-16 — Portada [Espiral de proyectos](DISENO-ESPIRAL.md): hélice 3D con datos reales, navegación por teclado, lista accesible y pruebas E2E.

- 2026-11-07 — arquitecto: scaffold Astro 7 + layout + rutas shell + contratos `Project`/`site` congelados; build y check en verde. Pendiente `codex review` y commit.
- 2026-11-07 — Plan inicial creado (Claude): CONCEPTO, PLAN, TODO por bloque, 6 agentes + `comprobador`, skill `pilar` del proyecto.
