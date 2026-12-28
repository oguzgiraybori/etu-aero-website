import { still } from './motion.js';
export function lock(on) { const h = document.documentElement; h.style.overflow = on ? 'hidden' : ''; h.classList.toggle('menu-acik', on); }
export function openModal(d) { d.showModal(); d.scrollTop = 0; lock(true); }
export function closeModal(d) {
  if (still) return d.close();
  d.classList.add('is-closing');
  setTimeout(() => { d.classList.remove('is-closing'); d.close(); }, 200);
}
export function mountModals() {
  document.querySelectorAll('dialog.modal').forEach((d) => {
    d.addEventListener('close', () => lock(false));
    d.addEventListener('cancel', (e) => { e.preventDefault(); closeModal(d); });
    d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) closeModal(d); });
  });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-open]');
    if (b) openModal(document.getElementById(b.dataset.open));
  });
}
