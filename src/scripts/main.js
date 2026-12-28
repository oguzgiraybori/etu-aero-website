import { mountNav } from './navigation.js';
import { mountModals } from './modal.js';
import { mountReveal } from './reveal.js';
import { mountTwilight } from './twilight.js';
import { mountStars } from './starfield.js';

mountNav();
mountModals();
mountReveal();
window.__hazir = true;
document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

// Atmosfer süstür: hata verirse sayfanın geri kalanı çalışmaya devam eder.
try {
  const sky = document.getElementById('sky');
  if (sky) {
    const twilight = mountTwilight(sky);
    mountStars(sky.querySelector('.sky__stars'), twilight);
    window.alacakaranlik = twilight;
  }
} catch (e) { console.warn('Atmosfer başlatılamadı', e); }
