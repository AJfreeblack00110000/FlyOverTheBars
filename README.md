# Fly Over The Bars

Sitio web para un blog mexicano de calistenia con guias, rutinas, equipo recomendado, galeria y panel de administracion basico.

## Ejecutar

```bash
npm start
```

Abre `http://localhost:4173`.

## Paginas publicas

- `index.html`: inicio.
- `blog.html`: listado de guias.
- `post.html?slug=...`: detalle de cada guia.
- `equipo.html`: listado de equipo recomendado.
- `producto.html?slug=...`: detalle de cada producto.
- `rutinas.html`: listado de rutinas.
- `rutina.html?slug=...`: detalle de cada rutina.
- `galeria.html`: comunidad e imagenes.

## Administracion

- `admin.html`: panel para editar contenido sin modificar codigo.
- Usuario: `ajsc`
- Contrasena: `@Jsc2026`

Con `npm start`, los cambios se guardan en `data/content.json` y se publican en `assets/js/generated-content.js`.
Si abres los HTML directo sin servidor, el panel usa LocalStorage como modo local.

## Estructura

- `assets/css/styles.css`: estilos globales.
- `assets/js/default-content.js`: contenido inicial del sitio.
- `assets/js/generated-content.js`: contenido publicado desde el admin.
- `assets/js/storage.js`: lectura y guardado del contenido.
- `assets/js/main.js`: render del inicio.
- `assets/js/pages.js`: render de paginas internas.
- `assets/js/admin.js`: login y editor de contenido.
- `assets/hero-bars.png`: imagen principal.
- `server.js`: servidor local sin dependencias para publicar contenido y manejar autenticacion basica.
