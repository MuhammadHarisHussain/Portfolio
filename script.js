/* Shared by index.html and the pages in /projects. */
const root = document.documentElement;
const $ = (s) => document.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
};
const css = (name) => getComputedStyle(root).getPropertyValue(name).trim();
const onTheme = [];

/* ---------- Theme ---------- */
const themeBtn = $('#themeBtn');
themeBtn.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  store.set('theme', root.dataset.theme);
  onTheme.forEach((fn) => fn());
});

/* ---------- Mobile menu ---------- */
const burger = $('#burger');
const links = $('#links');
function setMenu(open) {
  links.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', open);
}
burger.addEventListener('click', () => setMenu(!links.classList.contains('open')));
links.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && links.classList.contains('open')) { setMenu(false); burger.focus(); }
});

/* ---------- Active section pill ---------- */
const spy = [...links.querySelectorAll('a[href^="#"]')].map((a) => ({ a, sec: $(a.getAttribute('href')) }));
const pill = $('.pill');
let active;
function markSection(force) {
  const atEnd = innerHeight + scrollY >= document.body.scrollHeight - 4;
  let now = null;
  for (const s of spy) if (s.sec.getBoundingClientRect().top < innerHeight * 0.4) now = s.a;
  if (atEnd && spy.length) now = spy[spy.length - 1].a;
  if (now === active && !force) return;
  active = now;
  spy.forEach(({ a }) => {
    a.classList.toggle('on', a === now);
    if (a === now) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  });
  pill.style.opacity = now ? 1 : 0;
  if (now) {
    pill.style.width = now.offsetWidth + 'px';
    pill.style.transform = `translateX(${now.offsetLeft}px)`;
  }
}
if (spy.length) {
  addEventListener('scroll', () => markSection(false), { passive: true });
  addEventListener('resize', () => markSection(true));
  document.fonts.ready.then(() => markSection(true));
}

/* ---------- Snow ---------- */
const snow = $('#snow');
const snowBtn = $('#snowBtn');
const sx = snow.getContext('2d');
const mouse = { x: -999, y: -999 };
let flakes = [], snowOn = false, snowRaf = 0, flakeColor;
const makeFlake = (anywhere) => ({
  x: Math.random() * innerWidth, y: anywhere ? Math.random() * innerHeight : -10,
  r: 1 + Math.random() * 3.2, v: 0.25 + Math.random() * 0.6, p: Math.random() * 6.28,
});
function sizeSnow() {
  const d = Math.min(devicePixelRatio || 1, 2);
  snow.width = innerWidth * d; snow.height = innerHeight * d;
  sx.setTransform(d, 0, 0, d, 0, 0);
  const n = Math.min(80, Math.round(innerWidth * innerHeight / 16000));
  flakes = Array.from({ length: n }, () => makeFlake(true));
}
function drawSnow() {
  sx.clearRect(0, 0, innerWidth, innerHeight);
  sx.strokeStyle = sx.fillStyle = flakeColor;
  sx.lineWidth = 1;
  flakes.forEach((f, i) => {
    f.p += 0.01; f.y += f.v; f.x += Math.sin(f.p) * 0.3;
    const dx = f.x - mouse.x, dy = f.y - mouse.y, dist = Math.hypot(dx, dy);
    if (dist < 90 && dist > 0) { f.x += dx / dist * 1.6; f.y += dy / dist * 1.6; }
    if (f.y > innerHeight + 10 || f.x < -20 || f.x > innerWidth + 20) flakes[i] = makeFlake(false);
    sx.globalAlpha = 0.25 + f.r / 9;
    sx.beginPath();
    if (f.r > 2.4) {
      for (let k = 0; k < 3; k++) {
        const a = f.p * 0.5 + k * Math.PI / 3, x = Math.cos(a) * f.r * 1.5, y = Math.sin(a) * f.r * 1.5;
        sx.moveTo(f.x - x, f.y - y); sx.lineTo(f.x + x, f.y + y);
      }
      sx.stroke();
    } else { sx.arc(f.x, f.y, f.r * 0.7, 0, 6.29); sx.fill(); }
  });
  snowRaf = requestAnimationFrame(drawSnow);
}
function setSnow(on) {
  snowOn = on;
  snowBtn.setAttribute('aria-pressed', on);
  cancelAnimationFrame(snowRaf);
  if (on) { flakeColor = css('--flake'); sizeSnow(); drawSnow(); }
  else sx.clearRect(0, 0, innerWidth, innerHeight);
}
snowBtn.addEventListener('click', () => { setSnow(!snowOn); store.set('snow', snowOn ? 'on' : 'off'); });
let lastW = innerWidth;
addEventListener('resize', () => {
  // Phones fire resize when the address bar hides; only rebuild on a real width change.
  if (snowOn && innerWidth !== lastW) sizeSnow();
  lastW = innerWidth;
});
onTheme.push(() => { flakeColor = css('--flake'); });
addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
setSnow(store.get('snow') ? store.get('snow') === 'on' : !calm);

/* ---------- Dot portrait (data in assets/portrait.js) ---------- */
const face = $('#portrait');
if (face && window.PORTRAIT) {
  const { w, h, data } = window.PORTRAIT;
  const raw = atob(data);
  const ctx = face.getContext('2d');
  const dots = [];
  for (let i = 0; i < raw.length; i++) {
    const v = raw.charCodeAt(i);
    if (v) dots.push({ c: i % w + 0.5, r: Math.floor(i / w) + 0.5, v: v / 255, ox: 0, oy: 0 });
  }
  let cell, ink, dark, frame = 0, visible = true, intro = calm ? 1 : 0, start = 0;
  const near = { x: -999, y: -999 };

  const setup = () => {
    const d = Math.min(devicePixelRatio || 1, 2), W = face.clientWidth, H = face.clientHeight;
    face.width = W * d; face.height = H * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    cell = W / w;
    ink = css('--ink');
    dark = root.dataset.theme === 'dark';
    wake();
  };
  const draw = (t) => {
    frame = 0;
    start = start || t;
    if (intro < 1) intro = Math.min(1, (t - start) / 1300);
    ctx.clearRect(0, 0, face.clientWidth, face.clientHeight);
    ctx.fillStyle = ink;
    ctx.beginPath();
    let moving = intro < 1;
    const reach = cell * 11;
    for (const p of dots) {
      const x = p.c * cell, y = p.r * cell;
      const dx = x - near.x, dy = y - near.y, dist = Math.hypot(dx, dy) || 1;
      const push = dist < reach ? (1 - dist / reach) * cell * 5 : 0;
      p.ox += (dx / dist * push - p.ox) * 0.16;
      p.oy += (dy / dist * push - p.oy) * 0.16;
      if (push || Math.abs(p.ox) + Math.abs(p.oy) > 0.05) moving = true;
      // Dots scan in from top to bottom on load.
      const show = Math.max(0, Math.min(1, intro * 1.6 - p.r / h));
      const tone = dark ? p.v : 1 - p.v;
      const rad = cell * 0.62 * Math.sqrt(0.03 + tone * 0.97) * Math.min(1, show * 1.7);
      if (rad < 0.15) continue;
      const px = x + p.ox, py = y + p.oy;
      ctx.moveTo(px + rad, py);
      ctx.arc(px, py, rad, 0, 6.29);
    }
    ctx.fill();
    if (moving && visible) wake();
  };
  const wake = () => { if (!frame) frame = requestAnimationFrame(draw); };

  if (!calm) {
    face.addEventListener('pointermove', (e) => {
      const b = face.getBoundingClientRect();
      near.x = e.clientX - b.left; near.y = e.clientY - b.top; wake();
    });
    for (const ev of ['pointerleave', 'pointercancel']) face.addEventListener(ev, () => { near.x = near.y = -999; wake(); });
  }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); }).observe(face);
  new ResizeObserver(setup).observe(face);
  onTheme.push(setup);

  // Label on the detection box: edit these words freely.
  const names = ['Haris', 'AI engineer', 'Vision + language', 'SZABIST student'];
  const label = $('#label');
  let n = 0;
  if (!calm) setInterval(() => { label.textContent = names[++n % names.length]; }, 2600);
}

/* ---------- Contact ---------- */
const EMAIL = 'harishussain1258@gmail.com';
const form = $('#contactForm');
if (form) {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = new FormData(form);
    const subject = f.get('subject').trim() || `Portfolio message from ${f.get('name')}`;
    const body = `${f.get('message')}\n\n${f.get('name')}\n${f.get('email')}`;
    location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    $('#formStatus').textContent = `Your email app should open with the message ready to send. If it doesn't, write to ${EMAIL}.`;
  });

  const copy = $('#copyEmail');
  copy.addEventListener('click', async () => {
    const text = copy.querySelector('span');
    try { await navigator.clipboard.writeText(EMAIL); text.textContent = 'Email address copied'; }
    catch { text.textContent = EMAIL; }
    setTimeout(() => { text.textContent = 'Copy email address'; }, 2200);
  });
}
