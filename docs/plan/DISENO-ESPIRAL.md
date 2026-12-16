# Portada: espiral de proyectos

La portada presenta el trabajo de thejowe en una hélice de carteles. El gesto de desplazarse acerca una portada y después gira el conjunto para leer la siguiente. La referencia de josesentis.com se limita a ese gesto; las composiciones, los textos y los datos son propios. Sustituye al prototipo CSS 3D de seis tarjetas de ejemplo.

## Contenido y navegación

`src/pages/index.astro` genera primero los destacados de `getFeatured()` en orden editorial. Después añade `otherRepos` de la instantánea pública de GitHub, excluyendo los nombres y slugs ya destacados y las exclusiones del catálogo. La consulta se hace en build; sin conexión se usa la caché disponible y, sin repositorios, quedan los destacados. No se repiten ni se inventan elementos para completar una vuelta. Cada destacado enlaza a su ficha y cada repositorio a GitHub; en estos últimos el año corresponde al último push y la pila a los lenguajes disponibles.

`Base` en modo `bare` conserva el documento, metadatos, datos estructurados, salto al contenido y `main`. La cabecera propia contiene el único `h1`, la descripción de `site`, navegación, reloj de Barcelona, selector de tema y «Hablemos». El índice numerado permite saltar a cada parada. En móvil se compacta la cabecera y el contador sustituye al índice.

## Recorrido

`spiral.ts` usa una sola línea de tiempo de GSAP con ScrollTrigger. Si hay N elementos, el progreso es la fracción de scroll multiplicada por N. La página mide N + 1 pantallas; la parada 0 es el inicio y las paradas 1 a N son proyectos.

- De 0 a 0,8 la marca centrada vuelve al hueco de la cabecera. La cámara se acerca y la hélice se endereza hasta 0,88.
- Entre dos paradas, el primer y último 12 % mantienen la vista frontal. En el tramo intermedio se interpola el giro y la altura; la cámara se aleja hasta la mitad y vuelve a acercarse. La ficha HTML aparece a menos de 0,14 de cada parada de proyecto.
- Al soltar el scroll se ajusta a una parada entera. Flechas verticales, Av Pág y Re Pág avanzan o retroceden una parada. El índice marca el proyecto más cercano.

## Escena y alternativas

`spiral-scene.ts` curva una `PlaneGeometry` de 64 segmentos sobre un arco de 0,8 radianes. Entre paneles hay 0,86 radianes y, en lectura, un desnivel del 54 % de su altura. El radio pasa de 4 a 2,4 en vertical. Cada `CanvasTexture` combina el título, año y tecnologías con un dibujo de anillos y degradados cuya paleta depende del slug.

La lista vertical HTML funciona sin JavaScript. Con movimiento permitido, `gsap.matchMedia` habilita la mejora después de la carga y en tiempo ocioso. Se prueba WebGL 2 en un lienzo temporal antes de importar Three.js. Sin soporte, con movimiento reducido o si se pierde el contexto se conserva la lista. El lienzo es decorativo, limita el DPR a 2 y solo se redibuja con cambios y la pestaña visible.

`src/styles/spiral.css` usa tipografía monoespaciada para los controles. Contraste de luminancia relativa: noche `#f0f1f3` sobre `#16171a` **15,86:1**; claro `#151619` sobre `#e3e6e9` **14,44:1**; tinta `#151619` sobre amarillo `#f5e663` **14,11:1**. La información del cartel también se ofrece en texto HTML.

## Comprobación local

`tests/e2e/intro.spec.ts` cubre la navegación de la espiral y las alternativas sin animación. Las capturas locales de `dist` servido en el puerto 4395 se guardan en `tests/artifacts/local/espiral/`: inicio, primera portada, giro y última portada a 1440 × 900 y 375 × 812.
