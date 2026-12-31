/** Print only the visible A4 sheet, whether started from a button or Ctrl/Cmd+P. */
export function setupPrinting() {
  addEventListener('beforeprint', () => {
    const paper = document.querySelector('.paper');
    if (!paper || document.querySelector('.print-root')) return;
    const root = document.createElement('div');
    root.className = 'print-root';
    root.append(paper.cloneNode(true));
    document.body.append(root);
    document.body.classList.add('printing');
  });
  addEventListener('afterprint', () => {
    document.querySelector('.print-root')?.remove();
    document.body.classList.remove('printing');
  });
}
