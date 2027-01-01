# Portada de thejowe

La portada abre con la cámara dentro de una cinta de proyectos. Las capturas alternas de Cofounder y CoStriver recorren la cara interior de un cilindro abierto. El centro permite reconocer cada web y los extremos se ensanchan hasta salir del encuadre. El fondo es gris claro.

## Contenido

La selección editorial vive en `src/pages/index.astro`. El mismo HTML proporciona las imágenes de la escena, los enlaces y la lista estática. Cofounder figura primero, con el rol «Diseño y desarrollo» y el año 2026. CoStriver figura segundo, con el rol «Web» y sin fecha. «Ver proyecto» abre el sitio correspondiente en otra pestaña.

Las dos imágenes de `public/img/spiral/` proceden de Playwright a 1440 × 900 sobre builds locales de las webs. CoStriver se capturó con SwiftShader después de cargar su dispositivo 3D. Se conserva la resolución nativa en WebP, con calidad 82.

## Escena y recorrido

`spiral-scene.ts` dibuja un único cilindro con un leve desnivel y cuatro tramos de textura. Un pase de composición aplica distorsión de barril, desenfoque radial y desplazamiento de los canales de color según la distancia al centro horizontal. La cámara ajusta su campo de visión y las proporciones del anillo en vertical.

«thejowe» y el símbolo © tienen geometría extruida y biselada. El material de vidrio transmite la imagen de la cinta y refleja un entorno de estudio. `wordmark.typeface.json` contiene los glifos utilizados de Instrument Sans y su licencia OFL. En el centro se superpone el texto de identidad en HTML.

El primer desplazamiento retira la marca, acerca la cámara a Cofounder y revela los controles de las esquinas. El segundo gira la cinta un cuarto de vuelta hacia CoStriver. ScrollTrigger ajusta la posición al soltar. Las cuatro flechas, Av Pág, Re Pág y el índice permiten cambiar de parada. En móvil se muestra un contador. El reloj usa la zona Europe/Madrid.

## Páginas interiores

Sobre mí, Contacto, Proyectos, las fichas y la 404 comparten con la portada la cabecera de `Base.astro`, el papel gris, la tinta y el marcador amarillo. Los estilos comunes viven en `src/styles/global.css`; los exclusivos de la portada, en `src/styles/spiral.css`. Los corchetes de la navegación señalan la sección abierta. Sobre la navegación, el rótulo de cristal enlaza a la portada; `public/img/thejowe-cristal.webp` es un fotograma con transparencia de `spiral-scene.ts` y hay que regenerarlo si cambia el cristal. Sobre mí repite la cinta de capturas con perspectiva CSS, sin WebGL.

## Accesibilidad y carga

La portada conserva el enlace de salto y un único encabezado principal. Cada ficha estática incluye su captura, título, descripción y enlace. Con movimiento reducido, JavaScript desactivado o WebGL 2 indisponible se puede recorrer esta lista. La escena también vuelve a la lista al perder el contexto gráfico.

Three.js se importa en tiempo ocioso tras comprobar WebGL. El render está ligado a cambios de progreso o tamaño, se suspende con la página oculta y limita el DPR a 2. La tinta `#1a1a1a` alcanza 13,89:1 sobre el gris `#e3e6e9` y 13,58:1 sobre el amarillo `#f5e663`.

## Evidencia visual

Las ocho capturas de `tests/artifacts/local/espiral2/` muestran la introducción, Cofounder, el giro intermedio y CoStriver a 1440 × 900 y 375 × 812. Proceden del build estático servido en el puerto 4397. Las nueve referencias de `tests/artifacts/local/ref/` documentan la introducción en escritorio. La composición posterior al primer desplazamiento se contrastó con la descripción de la interacción.
