# TODO — visual

La dirección está fijada en [DISENO-ESPIRAL.md](../DISENO-ESPIRAL.md).

- [x] 2026-12-16 · Portada espiral.
- [x] 2026-12-25 · Captura de Cofounder a 1440 × 900 en la portada.
- [x] 2026-12-31 · Capturas de SecondThought y Cofounder renovadas a 1440 × 900 desde las webs publicadas.
- [x] 2026-12-31 · Sobre mí, Contacto, Proyectos, fichas y 404 con el diseño de la portada. Retirado el diseño anterior: componentes, fuentes, estilos y selector de tema.
- [x] 2026-12-31 · Rótulo pequeño y centrado sobre negro, iluminación de izquierda a derecha y transición a la espiral de 0,95 s. El primer fotograma de `thejowe.webp` procede de la escena a 680 × 200 con `draw(0, 0, 680)`. Retirado el año decorativo que tapaba la cabecera.
- [x] 2026-12-31 · Bordes suavizados en pantallas de baja densidad compatibles. En GPU lentas, el rótulo se dibuja a tamaño final y crece desde una escala reducida.
- Revisión del zoom · Si dos fotogramas seguidos tardan más de 100 ms, se anima la captura. Entre 50 y 100 ms por fotograma, la animación 3D puede perder fluidez. El umbral incluye la espera de la GPU y la copia del lienzo.
