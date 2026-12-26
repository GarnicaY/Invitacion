/* ==========================================================================
   INVITACIÓN ROMÁNTICA — Lógica interactiva (JavaScript puro)
   - El botón "No" esquiva el cursor y los toques sin salirse de la pantalla.
   - El botón "Sí" permanece siempre fijo y disponible.
   - Al aceptar se lanzan corazones y confeti y se muestran las pantallas.
   ========================================================================== */
(function () {
  'use strict';

  /* ---------- 1. Referencias al DOM ---------- */
  const inviteScreen = document.getElementById('inviteScreen');
  const successScreen = document.getElementById('successScreen');
  const dateScreen = document.getElementById('dateScreen');

  const yesBtn = document.getElementById('yesBtn');
  const noBtn = document.getElementById('noBtn');
  const viewDateBtn = document.getElementById('viewDateBtn');
  const backBtn = document.getElementById('backBtn');
  const celebrationLayer = document.getElementById('celebrationLayer');

  /* ---------- 2. Estado del botón "No" ---------- */
  const EDGE_MARGIN = 12;     // margen mínimo respecto a los bordes de la pantalla
  const YES_CLEARANCE = 28;   // distancia de seguridad alrededor del botón "Sí"
  const POINTER_BUFFER = 16;  // esquiva antes de que el cursor llegue a tocarlo

  const state = {
    isFloating: false, // true una vez que el botón "No" pasa a position: fixed
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    lastDodgeAt: 0
  };

  let celebrationTimer = null;

  /* ---------- 3. Utilidades ---------- */
  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function randomBetween(min, max) {
    return min + Math.random() * (max - min);
  }

  /** Límites seguros dentro del viewport visible (incluye móviles con scrollbar). */
  function getSafeBounds() {
    const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
    const viewportHeight = document.documentElement.clientHeight || window.innerHeight;

    return {
      viewportWidth,
      viewportHeight,
      minX: EDGE_MARGIN,
      maxX: Math.max(EDGE_MARGIN, viewportWidth - state.width - EDGE_MARGIN),
      minY: EDGE_MARGIN,
      maxY: Math.max(EDGE_MARGIN, viewportHeight - state.height - EDGE_MARGIN)
    };
  }

  /**
   * Distancia entre dos rectángulos:
   * > 0 si están separados, <= 0 si se superponen.
   */
  function rectClearance(a, b) {
    const dx = Math.max(b.left - a.right, a.left - b.right);
    const dy = Math.max(b.top - a.bottom, a.top - b.bottom);

    if (dx > 0 || dy > 0) {
      return Math.hypot(Math.max(dx, 0), Math.max(dy, 0));
    }

    return -Math.min(
      Math.min(a.right - b.left, b.right - a.left),
      Math.min(a.bottom - b.top, b.bottom - a.top)
    );
  }

  /** Zona prohibida alrededor del botón "Sí" para que nunca quede tapado. */
  function getYesZone() {
    const r = yesBtn.getBoundingClientRect();
    return {
      left: r.left - YES_CLEARANCE,
      top: r.top - YES_CLEARANCE,
      right: r.right + YES_CLEARANCE,
      bottom: r.bottom + YES_CLEARANCE
    };
  }

  /* ---------- 4. Promoción y movimiento del botón "No" ---------- */

  /**
   * En el primer intento, el botón sale de su hueco (el marcador invisible
   * conserva el espacio) y pasa a position: fixed sobre toda la pantalla.
   */
  function promoteNoButton() {
    const rect = noBtn.getBoundingClientRect();

    state.width = rect.width;
    state.height = rect.height;
    state.x = rect.left;
    state.y = rect.top;

    noBtn.style.width = state.width + 'px';
    noBtn.style.height = state.height + 'px';
    noBtn.classList.add('is-roaming');
    document.body.appendChild(noBtn);

    state.isFloating = true;
    // Colocar en su posición actual sin animación (evita un salto desde 0,0)
    applyPosition(false);
  }

  /** Aplica la posición usando transform acelerado por GPU. */
  function applyPosition(animate) {
    if (animate === false) {
      const previous = noBtn.style.transition;
      noBtn.style.transition = 'none';
      noBtn.style.transform = 'translate3d(' + state.x + 'px, ' + state.y + 'px, 0)';
      void noBtn.offsetWidth;
      noBtn.style.transition = previous;
      return;
    }

    noBtn.style.transform = 'translate3d(' + state.x + 'px, ' + state.y + 'px, 0)';
  }

  /** Elige un destino aleatorio, dentro de la pantalla y lejos del botón "Sí". */
  function chooseTarget() {
    const bounds = getSafeBounds();
    const yesZone = getYesZone();
    const minTravel = Math.min(
      140,
      Math.max(70, Math.min(bounds.viewportWidth, bounds.viewportHeight) * 0.22)
    );

    let best = null;
    let bestScore = -Infinity;

    for (let i = 0; i < 45; i++) {
      const x = Math.round(randomBetween(bounds.minX, bounds.maxX));
      const y = Math.round(randomBetween(bounds.minY, bounds.maxY));
      const candidate = {
        left: x,
        top: y,
        right: x + state.width,
        bottom: y + state.height
      };

      const distance = Math.hypot(x - state.x, y - state.y);
      const clearance = rectClearance(candidate, yesZone);
      const score = (clearance > 0 ? 1000 : 0) +
                    Math.min(distance, minTravel * 2) +
                    Math.min(clearance, 80);

      if (score > bestScore) {
        bestScore = score;
        best = { x: x, y: y };
      }

      // Suficientemente lejos del lugar actual y sin rozar el botón "Sí"
      if (clearance > 0 && distance >= minTravel) {
        return { x: x, y: y };
      }
    }

    return best;
  }

  /**
   * Mueve el botón "No" a otra posición.
   * @param {boolean} force - true para eventos directos (hover/toque/click).
   */
  function dodge(force) {
    const now = performance.now();
    const cooldown = force ? 120 : 220;
    if (now - state.lastDodgeAt < cooldown) return;

    if (!state.isFloating) promoteNoButton();

    const target = chooseTarget();
    state.x = clamp(target.x, getSafeBounds().minX, getSafeBounds().maxX);
    state.y = clamp(target.y, getSafeBounds().minY, getSafeBounds().maxY);
    state.lastDodgeAt = now;

    applyPosition(true);
  }

  /** Al cambiar el tamaño de pantalla, reajusta tamaño y posición sin salirse. */
  function syncAfterResize() {
    if (!state.isFloating) return;

    noBtn.style.width = '';
    noBtn.style.height = '';
    const rect = noBtn.getBoundingClientRect();
    state.width = rect.width;
    state.height = rect.height;

    const bounds = getSafeBounds();
    state.x = clamp(state.x, bounds.minX, bounds.maxX);
    state.y = clamp(state.y, bounds.minY, bounds.maxY);
    applyPosition(false);
  }

  /* ---------- 5. Eventos del botón "No" (escritorio + móvil) ---------- */

  // Escritorio: al acercar o entrar el cursor, el botón se escapa
  noBtn.addEventListener('pointerenter', function (event) {
    if (event.pointerType !== 'touch') dodge(true);
  });

  // Respaldo para navegadores sin Pointer Events
  noBtn.addEventListener('mouseenter', function () {
    dodge(true);
  });

  // Móvil: se mueve antes de que el toque pueda seleccionarlo
  noBtn.addEventListener('touchstart', function (event) {
    event.preventDefault(); // evita el clic sintético posterior
    dodge(true);
  }, { passive: false });

  // Refuerzo para toques, lápiz y ratón (también evita clics accidentales)
  noBtn.addEventListener('pointerdown', function (event) {
    event.preventDefault();
    dodge(true);
  });

  noBtn.addEventListener('mousedown', function (event) {
    event.preventDefault();
    dodge(true);
  });

  // Por si algún navegador llega a generar un clic, nunca hace nada y se mueve
  noBtn.addEventListener('click', function (event) {
    event.preventDefault();
    event.stopPropagation();
    dodge(true);
  });

  // Esquiva proactiva cuando el cursor se aproxima al botón flotante
  document.addEventListener('pointermove', function (event) {
    if (!state.isFloating || event.pointerType === 'touch') return;

    const r = noBtn.getBoundingClientRect();
    if (
      event.clientX > r.left - POINTER_BUFFER &&
      event.clientX < r.right + POINTER_BUFFER &&
      event.clientY > r.top - POINTER_BUFFER &&
      event.clientY < r.bottom + POINTER_BUFFER
    ) {
      dodge(false);
    }
  }, { passive: true });

  window.addEventListener('resize', syncAfterResize);
  window.addEventListener('orientationchange', syncAfterResize);

  /* ---------- 6. Navegación entre pantallas ---------- */
  const screens = [inviteScreen, successScreen, dateScreen];

  function showScreen(target) {
    screens.forEach(function (screen) {
      screen.hidden = screen !== target;
      screen.classList.toggle('is-active', screen === target);
    });

    // Accesibilidad: lleva el foco al título de la nueva pantalla
    const heading = target.querySelector('h1, h2');
    if (heading) {
      try {
        heading.focus({ preventScroll: true });
      } catch (error) {
        heading.focus();
      }
    }
  }

  /* ---------- 7. Celebración de corazones y confeti ---------- */
  const CONFETTI_COLORS = ['#e63964', '#f47fa5', '#ffc6d8', '#ffd166', '#ffffff', '#ff9ebb'];
  const HEART_GLYPHS = ['❤️', '💖', '💕', '💗', '♥'];

  /** Vacía la capa de celebración (compatible con navegadores antiguos de iOS). */
  function clearCelebrationLayer() {
    while (celebrationLayer.firstChild) {
      celebrationLayer.removeChild(celebrationLayer.firstChild);
    }
  }

  function launchCelebration() {
    const fragment = document.createDocumentFragment();

    // Confeti que cae desde arriba
    for (let i = 0; i < 55; i++) {
      const piece = document.createElement('span');
      piece.className = 'confetti-piece';
      piece.style.left = randomBetween(0, 100) + '%';
      piece.style.backgroundColor = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
      piece.style.setProperty('--rot', Math.round(randomBetween(-180, 180)) + 'deg');
      piece.style.setProperty('--drift', Math.round(randomBetween(-120, 120)) + 'px');
      piece.style.setProperty('--duration', randomBetween(2.6, 4.6).toFixed(2) + 's');
      piece.style.setProperty('--delay', randomBetween(0, 1.3).toFixed(2) + 's');
      fragment.appendChild(piece);
    }

    // Corazones que suben desde abajo
    for (let i = 0; i < 26; i++) {
      const heart = document.createElement('span');
      heart.className = 'burst-heart';
      heart.textContent = HEART_GLYPHS[i % HEART_GLYPHS.length];
      heart.style.left = randomBetween(0, 96) + '%';
      heart.style.setProperty('--size', randomBetween(1, 2.2).toFixed(2) + 'rem');
      heart.style.setProperty('--rot', Math.round(randomBetween(-25, 25)) + 'deg');
      heart.style.setProperty('--drift', Math.round(randomBetween(-90, 90)) + 'px');
      heart.style.setProperty('--duration', randomBetween(3, 5).toFixed(2) + 's');
      heart.style.setProperty('--delay', randomBetween(0, 1.5).toFixed(2) + 's');
      fragment.appendChild(heart);
    }

    clearCelebrationLayer();
    celebrationLayer.appendChild(fragment);

    clearTimeout(celebrationTimer);
    celebrationTimer = setTimeout(clearCelebrationLayer, 6500);
  }

  /* ---------- 8. Botones del flujo principal ---------- */

  // "¡SÍ! ❤️" -> elimina al botón "No", celebra y muestra la confirmación
  yesBtn.addEventListener('click', function () {
    if (noBtn.isConnected) noBtn.remove();
    state.isFloating = false;
    launchCelebration();
    showScreen(successScreen);
  });

  // "Ver nuestra cita" -> muestra los detalles de la cita
  viewDateBtn.addEventListener('click', function () {
    launchCelebration();
    showScreen(dateScreen);
  });

  // "Volver" -> regresa a la pantalla de confirmación
  backBtn.addEventListener('click', function () {
    showScreen(successScreen);
  });
})();
