/* Blog index: filters by format and theme. Without JavaScript the controls stay hidden
 * and every article remains listed. */
(() => {
  'use strict';
  const bound = new WeakSet();
  function init() {
    const root = document.querySelector('[data-blog]'),
      tools = root?.querySelector('[data-blog-tools]');
    if (!tools || bound.has(root)) return;
    bound.add(root);
    const items = Array.from(root.querySelectorAll('[data-blog-item]'));
    const years = Array.from(root.querySelectorAll('[data-blog-year]'));
    const formats = Array.from(tools.querySelectorAll('button[data-format]'));
    const theme = tools.querySelector('select');
    const count = root.querySelector('[data-blog-count]'),
      none = root.querySelector('[data-blog-empty]');
    let format = '';
    function apply() {
      let shown = 0;
      for (const item of items) {
        item.hidden = Boolean(
          (format && item.dataset.format !== format) || (theme?.value && item.dataset.theme !== theme.value),
        );
        if (!item.hidden) shown++;
      }
      for (const year of years) year.hidden = !year.querySelector('[data-blog-item]:not([hidden])');
      count.textContent = shown === 1 ? root.dataset.countOne : root.dataset.countMany.replace('#', shown);
      none.hidden = shown > 0;
    }
    for (const button of formats)
      button.addEventListener('click', () => {
        format = button.dataset.format;
        for (const other of formats) other.setAttribute('aria-pressed', String(other === button));
        apply();
      });
    theme?.addEventListener('change', apply);
    apply();
  }
  init();
  window.addEventListener('mdc:content-change', init);
})();
