// Üst menü ve tam ekran mobil menü. Yerel <dialog>: odak tuzağı, ESC ve odağın geri dönüşü tarayıcıdan.
import { lock } from './modal.js';
export function mountNav() {
  const nav = document.getElementById('nav');
  if (!nav) return;
  const solid = () => nav.toggleAttribute('data-solid', scrollY > 32);
  solid(); addEventListener('scroll', solid, { passive: true });
  const menu = document.getElementById('menu');
  document.getElementById('menu-ac').addEventListener('click', () => {
    menu.querySelectorAll('img[data-src]').forEach((i) => { i.src = i.dataset.src; delete i.dataset.src; });
    menu.showModal(); lock(true);
  });
  document.getElementById('menu-kapat').addEventListener('click', () => menu.close());
  menu.addEventListener('close', () => lock(false));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) menu.close(); });
  matchMedia('(min-width: 1161px)').addEventListener('change', (e) => { if (e.matches && menu.open) menu.close(); });
}
