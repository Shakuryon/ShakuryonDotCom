(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const head = document.getElementById('head');
  const burst = document.querySelector('.burst');
  const faces = Object.fromEntries([...head.querySelectorAll('.face')].map(el => [el.dataset.face, el]));
  let gaze = 'center', hovering = false, blinking = false, lastMove = 0;

  function show() {
    const want = hovering ? 'grin' : blinking ? 'blink' : gaze;
    for (const [name, el] of Object.entries(faces)) el.classList.toggle('on', name === want);
  }

  // Which way should the eyes look for a point on screen?
  function lookAt(x, y) {
    if (still.matches) return;
    const r = head.getBoundingClientRect();
    const dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height * 0.48);
    if (Math.hypot(dx, dy) < r.width * 0.22) gaze = 'center';
    else {
      const a = Math.atan2(-dy, dx) * 180 / Math.PI;
      gaze = a > -40 && a < 55 ? 'right' : a >= 55 && a < 115 ? 'up'
           : a >= 115 && a < 160 ? 'upleft' : a >= 160 || a <= -150 ? 'left' : 'down';
    }
    show();
  }

  const track = e => { lastMove = Date.now(); lookAt(e.clientX, e.clientY); };
  addEventListener('pointermove', track, { passive: true });
  addEventListener('pointerdown', track, { passive: true });
  head.addEventListener('pointerenter', () => { if (!still.matches) { hovering = true; show(); } });
  head.addEventListener('pointerleave', () => { hovering = false; show(); });
  document.querySelectorAll('a.choice').forEach(a => a.addEventListener('focus', () => {
    const r = a.getBoundingClientRect(); lookAt(r.left + r.width / 2, r.top + r.height / 2);
  }));

  // Blink now and then, and glance around when nobody is moving (phones).
  (function blink() {
    setTimeout(() => {
      if (!still.matches) { blinking = true; show(); setTimeout(() => { blinking = false; show(); }, 140); }
      blink();
    }, 2800 + Math.random() * 3000);
  })();
  setInterval(() => {
    if (still.matches || Date.now() - lastMove < 4000) return;
    const looks = ['center', 'center', 'left', 'right', 'up', 'down'];
    gaze = looks[Math.floor(Math.random() * looks.length)]; show();
  }, 2200);

  function bubbles(count, x, y) {
    for (let i = 0; i < count; i++) {
      const b = document.createElement('i'), size = 12 + Math.random() * 60;
      b.className = 'bubble';
      b.style.cssText = `width:${size}px;height:${size}px;left:${x - size / 2}px;top:${y - size / 2}px`;
      burst.append(b);
      b.animate([
        { transform: 'scale(.2)', opacity: 1 },
        { transform: `translate(${(Math.random() - .5) * 600}px, ${-80 - Math.random() * 420}px) scale(1)`, opacity: 0 }
      ], { duration: 600 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => b.remove();
    }
  }

  // Scrolling away: the head melts into bubbles.
  let lastY = scrollY;
  addEventListener('scroll', () => {
    if (still.matches) return;
    const p = Math.min(1, Math.max(0, scrollY / (innerHeight * 0.75)));
    head.style.opacity = 1 - p;
    head.style.translate = `0 ${-p * 60}px`;
    if (scrollY > lastY && p > 0 && p < 1) {
      const r = head.getBoundingClientRect();
      bubbles(2, r.left + Math.random() * r.width, r.top + Math.random() * r.height);
    }
    lastY = scrollY;
  }, { passive: true });

  // Picking a path: lift, burst, then go.
  document.querySelectorAll('[data-leave]').forEach(a => a.addEventListener('click', e => {
    if (still.matches || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    const r = head.getBoundingClientRect();
    document.body.classList.add('leaving');
    bubbles(45, r.left + r.width / 2, r.top + r.height / 2);
    setTimeout(() => { location.href = a.href; }, 700);
  }));
  addEventListener('pageshow', () => document.body.classList.remove('leaving'));
})();
