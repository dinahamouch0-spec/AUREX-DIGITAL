const menu = document.querySelector<HTMLDialogElement>('#menu');
const open = document.querySelector<HTMLButtonElement>('.menu-open');

if (menu && open) {
  open.addEventListener('click', () => menu.showModal());
  menu.querySelector('.menu-close')?.addEventListener('click', () => menu.close());
  // Same-page links do not navigate away, so close first or the target stays covered.
  menu.querySelectorAll('nav a').forEach((a) => a.addEventListener('click', () => menu.close()));
  matchMedia('(min-width: 860px)').addEventListener('change', (e) => e.matches && menu.close());
}

export {};
