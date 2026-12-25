const toggle = document.querySelector('.nav-toggle');
const nav = document.querySelector('.site-nav');
const groups = [...nav.querySelectorAll('details')];
toggle.hidden = false;
function setMenu(open) {
  toggle.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
  if (!open) groups.forEach((group) => (group.open = false));
}
toggle.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
groups.forEach((group) =>
  group.addEventListener('toggle', () => {
    if (group.open)
      groups.forEach((other) => {
        if (other !== group) other.open = false;
      });
  }),
);
document.addEventListener('click', (event) => {
  if (toggle.contains(event.target)) return;
  if (!nav.contains(event.target) || event.target.closest('a')) setMenu(false);
});
document.addEventListener('focusin', (event) => {
  if (!event.target.closest('.nav-wrap')) setMenu(false);
  groups.forEach((group) => {
    if (!group.contains(event.target)) group.open = false;
  });
});
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  const group = groups.find((item) => item.open);
  if (group) {
    group.open = false;
    group.querySelector('summary').focus();
  } else if (nav.classList.contains('open')) {
    setMenu(false);
    toggle.focus();
  }
});
matchMedia('(max-width: 62rem)').addEventListener('change', () => setMenu(false));

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
document.querySelectorAll('[data-carousel]').forEach((section) => {
  const rail = section.querySelector('.rail');
  const controls = section.querySelector('.rail-buttons');
  const [prev, next] = controls.querySelectorAll('button');
  function sync() {
    const end = rail.scrollWidth - rail.clientWidth;
    controls.hidden = end <= 1;
    prev.disabled = rail.scrollLeft <= 1;
    next.disabled = rail.scrollLeft >= end - 1;
  }
  controls.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    const step = rail.children[1].offsetLeft - rail.children[0].offsetLeft;
    const current = rail.scrollLeft / step;
    const index = button === prev ? Math.ceil(current - 0.02) - 1 : Math.floor(current + 0.02) + 1;
    rail.scrollTo({ left: index * step, behavior: reduceMotion.matches ? 'instant' : 'smooth' });
  });
  rail.addEventListener('scroll', sync, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(sync).observe(rail);
  else window.addEventListener('resize', sync);
  sync();
});

// Keep all dates visible without JavaScript or outside the published week.
const timetable = document.getElementById('cal-pieve-cesato');
if (timetable) {
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
  const dates = [...timetable.querySelectorAll('time[datetime]')];
  const previous = timetable.querySelector('details');
  if (dates.some((date) => date.dateTime >= today)) {
    for (const date of dates) {
      if (date.dateTime === today) date.setAttribute('aria-current', 'date');
      if (date.dateTime < today) {
        previous.querySelector('ul').append(date.closest('li'));
        previous.hidden = false;
      }
    }
  }
}

if (document.body.classList.contains('page-index')) {
  const shortcuts = [...document.querySelectorAll('.dock a')];
  const sections = shortcuts.map((link) => document.querySelector(link.hash));
  let highlighted = -1;
  function updateShortcut() {
    const threshold = Math.min(240, Math.max(100, window.innerHeight * 0.35));
    let active = 0;
    sections.forEach((section, index) => {
      if (section && section.getBoundingClientRect().top <= threshold) active = index;
    });
    if (window.innerHeight + scrollY >= document.documentElement.scrollHeight - 4) active = shortcuts.length - 1;
    if (active === highlighted) return;
    shortcuts[highlighted]?.removeAttribute('aria-current');
    shortcuts[active].setAttribute('aria-current', 'location');
    highlighted = active;
  }
  window.addEventListener('scroll', updateShortcut, { passive: true });
  window.addEventListener('resize', updateShortcut);
  updateShortcut();
}

const filters = document.querySelector('.filters');
if (filters) {
  filters.hidden = false;
  filters.addEventListener('click', (event) => {
    const button = event.target.closest('[data-news-filter]');
    if (!button) return;
    const filter = button.dataset.newsFilter;
    filters.querySelectorAll('button').forEach((item) => {
      item.setAttribute('aria-pressed', String(item === button));
    });
    document.querySelectorAll('[data-news-category]').forEach((item) => {
      item.hidden = filter !== 'all' && item.dataset.newsCategory !== filter;
    });
  });
}

// Keep the original links and content usable if dialog support is unavailable.
const dialog = document.createElement('dialog');
if (typeof dialog.showModal === 'function') {
  const panelTop = document.createElement('div');
  panelTop.className = 'panel-top';
  const label = document.createElement('span');
  const close = document.createElement('button');
  close.className = 'circle';
  close.setAttribute('aria-label', 'Chiudi');
  close.append(toggle.lastElementChild.cloneNode(true));
  panelTop.append(label, close);
  dialog.append(panelTop);
  document.body.append(dialog);

  const panels = [...document.querySelectorAll('[data-panel]')];
  panels.forEach((panel) => (panel.hidden = true));
  let cleanup;
  function show(content, caption, title, reset) {
    cleanup = reset;
    dialog.setAttribute('aria-label', title);
    label.textContent = caption;
    dialog.append(content);
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  function showPanel(panel) {
    if (dialog.open) return;
    const marker = document.createComment('panel');
    panel.before(marker);
    panel.hidden = false;
    const title = panel.querySelector('h2').textContent;
    show(panel, 'Notizie', title, () => {
      panel.hidden = true;
      marker.replaceWith(panel);
    });
  }
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    )
      dialog.close();
  });
  dialog.addEventListener('close', () => {
    cleanup?.();
    dialog.classList.remove('viewer');
    cleanup = null;
  });
  document.querySelectorAll('[data-news-open], [data-gallery]').forEach((link) => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (link.hasAttribute('data-gallery')) {
        event.preventDefault();
        const figure = document.createElement('figure');
        const image = link.querySelector('img').cloneNode();
        image.loading = 'eager';
        image.src = link.href;
        const caption = document.createElement('figcaption');
        caption.textContent = image.alt;
        figure.append(image, caption);
        dialog.classList.add('viewer');
        show(figure, 'Fotografie', image.alt, () => figure.remove());
      } else {
        const panel = document.getElementById(link.hash.slice(1));
        if (!panel) return;
        event.preventDefault();
        showPanel(panel);
      }
    });
  });
  function followHash() {
    const target = document.getElementById(location.hash.slice(1));
    if (panels.includes(target)) showPanel(target);
    if (target?.matches('details.timetable')) target.open = true;
  }
  window.addEventListener('hashchange', followHash);
  followHash();
}

// Only contact Google when someone explicitly asks for the embedded map.
const mapButton = document.querySelector('[data-map]');
if (mapButton) {
  mapButton.hidden = false;
  mapButton.addEventListener('click', () => {
    const frame = document.querySelector('.map-frame');
    frame.src = frame.dataset.src;
    frame.hidden = false;
    mapButton.hidden = true;
    frame.focus();
  });
}
