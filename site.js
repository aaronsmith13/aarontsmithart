// Mobile menu
const menu = document.getElementById('menu');
menu.addEventListener('click', () => {
  menu.setAttribute('aria-expanded', document.getElementById('header').classList.toggle('open'));
});

// Galleries: justified rows at least MIN_ROW tall, plus a one-image-at-a-time view
const gallery = document.querySelector('.gallery');
if (gallery) {
  const MIN_ROW = 400, GAP = 9.5;
  const thumbs = [...gallery.querySelectorAll('.thumb')];
  const ratio = t => { const i = t.firstElementChild; return i.getAttribute('width') / i.getAttribute('height'); };

  const layout = () => {
    const total = gallery.clientWidth;
    if (!total) return; // hidden while viewing a single image
    const set = (t, w, h) => {
      t.style.width = w + 'px';
      t.style.height = h + 'px';
      t.firstElementChild.sizes = Math.ceil(w) + 'px';
    };
    if (innerWidth <= 640) return thumbs.forEach(t => set(t, total, total / ratio(t)));

    const rows = [];
    let row = [], sum = 0;
    for (const t of thumbs) {
      const r = ratio(t);
      if (row.length && (total - GAP * row.length) / (sum + r) < MIN_ROW) {
        rows.push([row, sum]);
        row = []; sum = 0;
      }
      row.push(t); sum += r;
    }
    rows.push([row, sum]);

    let tallest = 0;
    rows.forEach(([items, s], n) => {
      let h = (total - GAP * (items.length - 1) - 0.1) / s;
      // keep a leftover last row from ballooning past the rest
      if (n && n === rows.length - 1) h = Math.min(h, tallest);
      tallest = Math.max(tallest, h);
      items.forEach(t => set(t, ratio(t) * h, h));
    });
  };
  layout();
  addEventListener('resize', layout);

  const viewer = document.createElement('div');
  viewer.id = 'viewer';
  viewer.innerHTML = '<img alt=""><div class="controls"><button type="button">prev</button> / <button type="button">next</button></div>';
  gallery.after(viewer);
  const close = document.createElement('button');
  close.id = 'close';
  close.type = 'button';
  close.setAttribute('aria-label', 'Back to thumbnails');
  close.textContent = '×';
  document.getElementById('header').append(close);

  const big = viewer.querySelector('img');
  const [prev, next] = viewer.querySelectorAll('button');
  let current = -1, scroll = 0;

  const show = n => {
    const opening = current < 0;
    if (opening) scroll = scrollY;
    current = (n + thumbs.length) % thumbs.length;
    const img = thumbs[current].firstElementChild;
    big.removeAttribute('src');
    big.src = thumbs[current].href;
    big.alt = img.alt;
    document.body.classList.add('viewing');
    if (opening) scrollTo(0, 0);
    new Image().src = thumbs[(current + 1) % thumbs.length].href;
  };
  const hide = () => {
    if (current < 0) return;
    const last = thumbs[current];
    current = -1;
    document.body.classList.remove('viewing');
    layout();
    scrollTo(0, scroll);
    last.focus({ preventScroll: true });
  };
  // The URL hash holds the open image, so the browser's Back button closes the view
  const go = n => { history.replaceState(null, '', '#' + ((n + thumbs.length) % thumbs.length + 1)); show(n); };
  const fromHash = () => {
    const n = parseInt(location.hash.slice(1), 10);
    n >= 1 && n <= thumbs.length ? show(n - 1) : hide();
  };

  thumbs.forEach((t, n) => t.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    if (innerWidth <= 640) return;
    history.pushState(null, '', '#' + (n + 1));
    show(n);
  }));
  const shut = () => { history.replaceState(null, '', location.pathname + location.search); hide(); };
  close.addEventListener('click', shut);
  prev.addEventListener('click', () => go(current - 1));
  next.addEventListener('click', () => go(current + 1));
  big.addEventListener('click', () => go(current + 1));
  addEventListener('popstate', fromHash);
  addEventListener('keydown', e => {
    if (current < 0) return;
    if (e.key === 'ArrowLeft') go(current - 1);
    if (e.key === 'ArrowRight') go(current + 1);
    if (e.key === 'Escape') shut();
  });
  fromHash();
}

// Contact form: opens the visitor's email app with the message filled in
const form = document.getElementById('contact-form');
if (form) form.addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(form), v = k => f.get(k).trim();
  const body = `${v('message')}\n\n${v('first')} ${v('last')}\n${v('email')}`;
  location.href = `mailto:${form.dataset.to}?subject=${encodeURIComponent(v('subject'))}&body=${encodeURIComponent(body)}`;
  form.querySelector('.status').textContent = `Your email app should open with this message ready to send. If it doesn't, write to ${form.dataset.to}.`;
});
