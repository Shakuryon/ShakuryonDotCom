(() => {
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const stage = document.getElementById('stage');
  const head = document.getElementById('head');
  const burst = document.querySelector('.burst');

  /* ---------- Eyes ---------- */
  const faces = Object.fromEntries([...head.querySelectorAll('.face')].map(el => [el.dataset.face, el]));
  let gaze = 'center', grinning = false, blinking = false, lastMove = 0;

  function show() {
    const want = grinning ? 'grin' : blinking ? 'blink' : gaze;
    for (const [name, el] of Object.entries(faces)) el.classList.toggle('on', name === want);
  }

  // Which way should the eyes look for a point on screen?
  function lookAt(x, y) {
    if (still.matches) return;
    const r = head.getBoundingClientRect();
    const dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height * 0.5);
    if (Math.hypot(dx, dy) < r.width * 0.22) gaze = 'center';
    else {
      const a = Math.atan2(-dy, dx) * 180 / Math.PI;
      gaze = a > -40 && a < 55 ? 'right' : a >= 55 && a < 115 ? 'up'
           : a >= 115 && a < 160 ? 'upleft' : a >= 160 || a <= -150 ? 'left' : 'down';
    }
    show();
  }
  const lookAtEl = el => { const r = el.getBoundingClientRect(); lookAt(r.left + r.width / 2, r.top + r.height / 2); };

  const track = e => { lastMove = Date.now(); lookAt(e.clientX, e.clientY); };
  addEventListener('pointermove', track, { passive: true });
  addEventListener('pointerdown', track, { passive: true });
  head.addEventListener('pointerenter', e => { if (!still.matches && e.pointerType === 'mouse') { grinning = true; show(); } });
  head.addEventListener('pointerleave', () => { grinning = false; show(); });

  // Blink now and then, and glance around when nobody is moving.
  (function blink() {
    setTimeout(() => {
      if (!still.matches) { blinking = true; show(); setTimeout(() => { blinking = false; show(); }, 140); }
      blink();
    }, 2800 + Math.random() * 3000);
  })();
  setInterval(() => {
    if (still.matches || Date.now() - lastMove < 4000) return;
    const looks = ['center', 'center', 'left', 'right', 'up', 'upleft', 'down'];
    gaze = looks[Math.floor(Math.random() * looks.length)]; show();
  }, 2200);

  /* ---------- Bubbles ---------- */
  function bubbles(count, x, y, spread = 600) {
    for (let i = 0; i < count; i++) {
      const b = document.createElement('i'), size = 12 + Math.random() * 56;
      b.className = 'bubble';
      b.style.cssText = `width:${size}px;height:${size}px;left:${x - size / 2}px;top:${y - size / 2}px`;
      burst.append(b);
      b.animate([
        { transform: 'scale(.2)', opacity: 1 },
        { transform: `translate(${(Math.random() - .5) * spread}px, ${-80 - Math.random() * 400}px) scale(1)`, opacity: 0 }
      ], { duration: 600 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => b.remove();
    }
  }

  /* ---------- Preloader: the head rattles, then the top pops open ---------- */
  if (root.classList.contains('loading')) {
    const wait = ms => new Promise(done => setTimeout(done, ms));
    const images = Promise.all([...stage.querySelectorAll('img')].map(img => img.decode ? img.decode().catch(() => {}) : null));
    Promise.race([Promise.all([images, wait(1000)]), wait(4000)]).then(() => {
      root.classList.remove('loading');
      const r = head.getBoundingClientRect();
      bubbles(14, r.left + r.width / 2, r.top + r.height * 0.3, 420);
    });
  }

  /* ---------- Choices ---------- */
  const picks = [...document.querySelectorAll('.pick')];
  const cards = [...document.querySelectorAll('.card')];
  let lastPointer = 'mouse';
  addEventListener('pointerdown', e => { lastPointer = e.pointerType; }, { capture: true, passive: true });

  function select(key) {
    picks.forEach(p => p.classList.toggle('is-on', p.dataset.pick === key));
    cards.forEach(c => c.classList.toggle('is-on', c.dataset.card === key));
  }

  // Leave with a burst of bubbles, then go.
  function leave(e, link, from) {
    if (still.matches || e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return;
    e.preventDefault();
    const r = from.getBoundingClientRect();
    bubbles(40, r.left + r.width / 2, r.top + r.height / 2);
    setTimeout(() => { location.href = link.href; }, 650);
  }

  picks.forEach(pick => {
    const key = pick.dataset.pick;
    let wasOn = false;
    pick.addEventListener('pointerdown', () => { wasOn = pick.classList.contains('is-on'); });
    pick.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') select(key); });
    pick.addEventListener('focus', () => { select(key); lookAtEl(pick); });
    pick.addEventListener('click', e => {
      select(key);
      if (key === 'art') {            // locked
        pick.classList.remove('nope'); void pick.offsetWidth; pick.classList.add('nope');
        return;
      }
      // On a touch screen the first tap only shows where it goes.
      const byKeyboard = e.detail === 0;
      if (!byKeyboard && lastPointer !== 'mouse' && !wasOn) { e.preventDefault(); return; }
      if (pick.hasAttribute('data-leave')) leave(e, pick, pick);
    });
    pick.addEventListener('animationend', () => pick.classList.remove('nope'));
  });
  document.querySelectorAll('.go[data-leave]').forEach(go => go.addEventListener('click', e => {
    const pick = picks.find(p => p.classList.contains('is-on')) || go;
    leave(e, go, pick);
  }));

  /* ---------- Scrolling away: the head melts into bubbles ---------- */
  let lastY = scrollY;
  addEventListener('scroll', () => {
    if (still.matches) return;
    const p = Math.min(1, Math.max(0, scrollY / (innerHeight * 0.75)));
    stage.style.opacity = 1 - p;
    stage.style.translate = `0 ${-p * 60}px`;
    if (scrollY > lastY && p > 0 && p < 1) {
      const r = head.getBoundingClientRect();
      bubbles(2, r.left + Math.random() * r.width, r.top + Math.random() * r.height);
    }
    lastY = scrollY;
  }, { passive: true });
})();
