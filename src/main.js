// Entry point: import fonts and styles, build the original art once, then start the game.
import '@fontsource/cinzel/latin-700.css';
import '@fontsource/cinzel/latin-900.css';
import '@fontsource/silkscreen/latin-400.css';
import '@fontsource/silkscreen/latin-700.css';
import './style.css';
import { createArt } from './art.js';
import { Sfx } from './audio.js';
import { Game } from './game.js';

function boot() {
  const loading = document.getElementById('loading');
  try {
    const started = performance.now();
    const art = createArt();
    const sfx = new Sfx();
    const game = new Game(art, sfx);
    window.__HOY__ = game;
    if (loading) loading.classList.add('hidden');
    console.info(`[Heart of Yggdrasil] ready in ${Math.round(performance.now() - started)} ms`);
  } catch (err) {
    console.error('[Heart of Yggdrasil] failed to start', err);
    if (loading) {
      loading.textContent = 'THE ROOTS COULD NOT WAKE — RELOAD THE PAGE';
      loading.classList.add('error');
    }
  }
}

boot();
