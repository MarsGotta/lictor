# La web de Lictor

La página de [lictor.dev](https://lictor.dev): una sola landing estática hecha con
[Astro](https://astro.build) y los componentes web de [Kimen](https://kimen.dev). GitHub Pages la
publica desde este directorio con el workflow `.github/workflows/web.yml`.

No forma parte del paquete de Python: `uv build` solo empaqueta `src/lictor`, y nada de aquí
entra en los controles de `lictor check`.

## Trabajar en ella

Necesitas Node 22.23.4 o superior (Astro lo exige).

```bash
cd site
npm ci
npm run dev       # http://localhost:4321, con recarga en caliente
npm run build     # astro check y astro build, como el CI; deja la web en site/dist/
npm run preview   # sirve site/dist/ tal como quedará publicada
```

La versión que muestra la página sale de `pyproject.toml` al construir (`astro.config.mjs`), así
que no hay que tocarla al publicar una versión de Lictor.

## Pruebas

Son de extremo a extremo, con [Playwright](https://playwright.dev), contra la web construida
(`astro preview` sobre `dist/`): prueban lo mismo que se publica. El CI las ejecuta en cada pull
request, antes de publicar.

```bash
npm run build                 # las pruebas usan dist/
npx playwright install chromium   # solo la primera vez
npm test
```

| Fichero                       | Qué comprueba                                                                                                                                                                                                                                                                                                                          |
| :---------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tests/smoke.spec.ts`         | Carga sin errores ni peticiones a terceros; los componentes de Kimen se registran; la versión es la de `pyproject.toml`; metadatos, favicon, `og.png` y `CNAME`; los enlaces de la navegación llevan a su sección y los externos se abren aparte con `noopener`; las pestañas cambian de panel; el botón copia la orden de instalación |
| `tests/accessibility.spec.ts` | axe con WCAG 2.2 AA, en claro y oscuro, en escritorio y móvil; el enlace para saltar al contenido; en móvil, las figuras que se desplazan se alcanzan y se mueven con el teclado, y en escritorio no añaden paradas vacías                                                                                                             |
| `tests/responsive.spec.ts`    | Ningún desbordamiento horizontal de 320 a 1920 px; el menú plegado de móvil lleva a cada sección                                                                                                                                                                                                                                       |
| `tests/motion.spec.ts`        | Con «reducir movimiento» no se anima nada; sin esa preferencia, las líneas se animan y se pausan al salir de la pantalla                                                                                                                                                                                                               |
| `tests/visual.spec.ts`        | Regresión visual de la página entera: escritorio en claro y en oscuro, y móvil                                                                                                                                                                                                                                                         |

### La regresión visual

Las capturas de referencia (`tests/__screenshots__/`) son de Linux, hechas en el contenedor de
Playwright, el mismo en que corre el CI: en macOS o Windows el render cambia, así que allí esas
pruebas se saltan. La versión de Lictor se tapa en las capturas, para que publicar una versión no
cuente como un cambio de diseño.

Cuando un cambio de diseño es intencionado, se rehacen con Docker:

```bash
npm run test:visual:update
```

Revisa las capturas nuevas antes del commit: son lo que el CI dará por bueno a partir de entonces.

## Cómo está hecha

| Ruta                                | Qué contiene                                                                    |
| :---------------------------------- | :------------------------------------------------------------------------------ |
| `src/pages/index.astro`             | La landing, montada con una sección por componente                              |
| `src/components/`                   | Cabecera, las siete secciones, el pie y el símbolo de Lictor (`LogoMark.astro`) |
| `src/layouts/Base.astro`            | El documento: metadatos, hojas de Kimen, fuentes, tema y scripts                |
| `src/styles/kimen-theme-planta.css` | **Planta**, el tema de Kimen de la web                                          |
| `src/styles/landing.css`            | La maquetación y las animaciones de la página                                   |
| `src/scripts/kimen.ts`              | Registra solo los componentes de Kimen que se usan                              |
| `src/scripts/loops.ts`              | Pausa las animaciones en bucle que no están en pantalla                         |
| `public/`                           | `CNAME` del dominio, favicon e imagen para redes sociales (`og.png`)            |

### Kimen y el tema Planta

La página usa diez componentes de Kimen: `ki-top-nav`, `ki-button`, `ki-copy-button`,
`ki-code-block`, `ki-tabs`, `ki-tab`, `ki-tab-panel`, `ki-table`, `ki-badge` y `ki-scroller`. Cada
uno carga su hoja de tokens (`@kimen/tokens/css/ki-<etiqueta>`) sobre el núcleo
(`@kimen/tokens/css/core`).

`ki-scroller` envuelve las dos figuras anchas (la línea de montaje y las puertas): en pantallas
estrechas se desplazan en horizontal, y el componente les da nombre de región y las añade al orden
del teclado solo mientras desbordan.

El tema Planta se activa con `data-ki-theme="planta"` en `<html>` y reasigna los tokens de Kimen:
neutros gris verdoso, el amarillo de señalización como color de marca, radios pequeños y Barlow
Condensed para los titulares. Resuelve claro y oscuro con `light-dark()`, y la página sigue la
preferencia del sistema.

Las tres fuentes (Instrument Sans, Barlow Condensed y JetBrains Mono) se sirven desde la propia
web: la página no hace ninguna petición a terceros.

### Animaciones

Las líneas de montaje del hero, de «Cómo funciona», de las puertas y de la rama son SVG animados
con CSS. Solo se mueven con `prefers-reduced-motion: no-preference`, y `loops.ts` las pausa
cuando salen de la pantalla.

### La imagen para redes sociales

`public/og.png` es una captura de 1200 × 630 de la cabecera de la página, en claro. Muestra la
versión del momento en que se hizo: conviene rehacerla cuando cambie lo que se ve arriba. Con
`npm run build && npm run preview` en marcha, en otra terminal, con Chrome o Chromium (aquí, la
ruta de macOS):

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars \
  --blink-settings=preferredColorScheme=1 --window-size=1200,630 --virtual-time-budget=1500 \
  --screenshot=public/og.png http://localhost:4321/
```

`preferredColorScheme=1` la fuerza en claro. Se hace sobre `preview` y no sobre `dev`, que añade
la barra de herramientas de Astro.

## Publicación en GitHub Pages

`web.yml` construye la web en cada pull request que toca `site/`, y la publica en cada push a
`master` que toca `site/`, `pyproject.toml` o el propio workflow. También se puede lanzar a mano
desde la pestaña Actions.

Para que funcione, hace falta una vez:

1. **Activar Pages con GitHub Actions.** En _Settings → Pages → Build and deployment_, elegir
   _Source: GitHub Actions_.
2. **Configurar el DNS de `lictor.dev`** en el proveedor del dominio:
   - Registros `A` del dominio raíz a `185.199.108.153`, `185.199.109.153`, `185.199.110.153` y
     `185.199.111.153`.
   - Registros `AAAA` a `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153` y
     `2606:50c0:8003::153`.
   - Un `CNAME` de `www` a `jmorenobl.github.io`, para que `www.lictor.dev` redirija al dominio
     raíz.
3. **Poner el dominio en Pages.** En _Settings → Pages → Custom domain_, escribir `lictor.dev`
   y, cuando GitHub compruebe el DNS, marcar _Enforce HTTPS_. Con un workflow, el fichero
   `public/CNAME` no basta: el dominio se fija en esa pantalla.
4. **Verificar el dominio** (recomendado), en _Settings → Pages_ de la cuenta, para que nadie más
   pueda usar `lictor.dev` en otro repositorio de GitHub.
