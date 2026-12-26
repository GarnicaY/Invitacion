# Invitación romántica interactiva 💌

Página web estática (HTML5, CSS3 y JavaScript puro, sin frameworks) con una invitación para una cita: el botón «No» esquiva el cursor y los toques, y al pulsar «¡SÍ! ❤️» se lanza una celebración de corazones y confeti con los detalles de la cita.

## Archivos

- `index.html` — Estructura de las tres pantallas (invitación, confirmación y detalles de la cita).
- `styles.css` — Diseño responsive, paleta rosada, animaciones y tarjetas.
- `script.js` — Lógica del botón «No», cambio de pantallas y confeti.

## Probar en local

Abre `index.html` directamente en cualquier navegador (no requiere servidor ni dependencias).

## Personalizar la cita

En `index.html`, busca la sección **PANTALLA 3: DETALLES DE LA CITA** y reemplaza los textos entre corchetes:

- `[Lugar de la cita]`
- `[Fecha de la cita]`
- `[Hora de la cita]`
- `[Actividad que realizaremos]`

También puedes cambiar la frase romántica final (`<p class="quote">`).

## Publicar en GitHub Pages

1. Sube este repositorio a GitHub (rama `main`).
2. En GitHub entra a **Settings → Pages**.
3. En **Build and deployment**, elige **Deploy from a branch**.
4. Selecciona la rama `main` y la carpeta `/ (root)`, y pulsa **Save**.
5. En unos minutos la página estará disponible en `https://<tu-usuario>.github.io/<nombre-del-repositorio>/`.
