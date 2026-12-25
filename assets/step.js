// Turns the four stacked cases of the training-step figure into tabs.
(() => {
  const fig = document.getElementById('step');
  if (!fig) return;
  const list = fig.querySelector('[role=tablist]');
  const tabs = [...list.querySelectorAll('[role=tab]')];
  const panels = tabs.map(t => document.getElementById(t.getAttribute('aria-controls')));

  function show(i, byUser) {
    tabs.forEach((t, j) => {
      const on = i === j;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      panels[j].classList.toggle('on', on);
    });
    if (byUser) {
      fig.classList.remove('play');
      void fig.offsetWidth; // restart the short animation
      fig.classList.add('play');
    }
  }

  tabs.forEach((t, i) => {
    t.dataset.t = t.textContent;
    panels[i].setAttribute('role', 'tabpanel');
    panels[i].setAttribute('aria-labelledby', t.id);
    panels[i].tabIndex = 0;
    t.addEventListener('click', () => show(i, true));
  });
  list.addEventListener('keydown', e => {
    const n = tabs.length, i = tabs.indexOf(document.activeElement);
    const to = { ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n, Home: 0, End: n - 1 }[e.key];
    if (i < 0 || to === undefined) return;
    e.preventDefault();
    tabs[to].focus();
    show(to, true);
  });
  list.hidden = false;
  fig.classList.add('live');
  show(1, false); // open on the case with a deletion
})();
