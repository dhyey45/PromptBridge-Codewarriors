/* Intro hand-off, 3D pieces and fun effects. App logic is untouched. */
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const colors = ['#303bd5', '#ffc72c', '#ff573b', '#80d0b1'];
  const make = (tag, props = {}) => Object.assign(document.createElement(tag), props);
  const hero = document.querySelector('.hero');
  const intro = document.getElementById('intro');

  // Spinning 3D cube in the header
  const cube = make('div', { id: 'cube' });
  cube.setAttribute('aria-hidden', 'true');
  [['ASK', 'rotateY(0deg)'], ['PROOF', 'rotateY(90deg)'], ['BRIEF', 'rotateY(180deg)'], ['PROMPT', 'rotateY(-90deg)'], ['✦', 'rotateX(90deg)'], ['✦', 'rotateX(-90deg)']]
    .forEach(([text, turn], i) => {
      const face = make('i', { textContent: text });
      face.style.cssText = `background:${colors[[1, 3, 2, 1, 3, 2][i]]};transform:${turn} translateZ(60px);font-style:normal`;
      cube.append(face);
    });
  hero?.append(cube);

  // Bridge that builds itself while scrolling
  const bridge = make('section', { id: 'bridge', innerHTML: '<p><span>Vague idea</span><span>Clear brief</span></p><div id="deck"><span id="ball"></span></div>' });
  bridge.setAttribute('aria-hidden', 'true');
  document.querySelector('.app-head')?.before(bridge);
  const deck = bridge.querySelector('#deck'), ball = bridge.querySelector('#ball');
  const planks = Array.from({ length: 18 }, (_, i) => {
    const plank = make('b');
    plank.style.setProperty('--c', colors[[1, 3, 2][i % 3]]);
    deck.append(plank);
    return plank;
  });
  let built = -1;
  const build = () => {
    const p = still ? 1 : Math.max(0, Math.min(1, (innerHeight - bridge.getBoundingClientRect().top) / (innerHeight * .65)));
    if (p === built) return; // nothing to redraw once the bridge is off screen
    built = p;
    planks.forEach((plank, i) => plank.classList.toggle('on', i < p * planks.length));
    ball.style.left = `calc(${p * 100}% - ${p * 42}px)`;
  };
  addEventListener('scroll', build, { passive: true });
  addEventListener('resize', build);
  build();

  function bit(x, y, dx, dy, time) {
    const piece = make('i', { className: 'bit' });
    piece.style.cssText = `left:${x}px;top:${y}px;background:${colors[Math.random() * 4 | 0]}`;
    document.body.append(piece);
    piece.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx}px,${dy}px) rotate3d(1,1,1,${Math.random() * 900}deg)`, opacity: 0 }],
      { duration: time, easing: 'cubic-bezier(.2,.6,.5,1)' }).onfinish = () => piece.remove();
  }

  if (!still) {
    // Confetti pop on every button press
    document.addEventListener('click', e => {
      const button = e.target.closest('.btn');
      if (!button) return;
      const r = button.getBoundingClientRect();
      for (let i = 0; i < 18; i++) {
        const a = Math.random() * 6.28, d = 40 + Math.random() * 100;
        bit(r.left + r.width / 2, r.top + r.height / 2, Math.cos(a) * d, Math.sin(a) * d + 60, 600 + Math.random() * 500);
      }
    }, true);

    // Party button: confetti rain and a header flip
    const party = make('button', { id: 'party', type: 'button', textContent: '🎉', title: 'Party mode' });
    party.setAttribute('aria-label', 'Party mode');
    party.onclick = () => {
      for (let i = 0; i < 160; i++) bit(Math.random() * innerWidth, -20 - Math.random() * 200, Math.random() * 200 - 100, innerHeight + 260, 1600 + Math.random() * 1600);
      hero?.animate([{ transform: 'perspective(1400px) rotateX(0)' }, { transform: 'perspective(1400px) rotateX(360deg)' }], { duration: 1200, easing: 'cubic-bezier(.5,0,.2,1)' });
    };
    document.body.append(party);
  }

  // Start entrance animations once the intro has gone
  let started = false;
  function start() {
    if (started) return;
    started = true;
    intro?.remove();
    if (still) return;
    const rise = [{ opacity: 0, transform: 'perspective(1000px) rotateX(-24deg) translateY(80px) scale(.94)' }, { opacity: 1, transform: 'none' }];
    const timing = { duration: 900, easing: 'cubic-bezier(.2,.9,.25,1.15)' };
    hero?.animate(rise, timing);
    const seen = new IntersectionObserver(list => list.forEach(e => {
      if (!e.isIntersecting) return;
      seen.unobserve(e.target);
      e.target.animate(rise, timing);
    }), { threshold: .05 });
    document.querySelectorAll('.card,.foot').forEach(el => seen.observe(el));
  }
  if (intro && !still) {
    intro.onclick = start;
    addEventListener('keydown', e => { if (e.key === 'Escape') start(); });
    setTimeout(start, 3000);
  } else start();
})();

/* Aurora extras: intro starfield, card spotlight, idea dice and Bridgy the buddy. */
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = (tag, props = {}) => Object.assign(document.createElement(tag), props);
  const intro = document.getElementById('intro');

  if (intro?.isConnected && !still) {
    const canvas = el('canvas'), g = canvas.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 2);
    const w = innerWidth, h = innerHeight, tints = ['#fffaf0', '#ffc72c', '#ff573b', '#80d0b1'];
    canvas.width = w * dpr; canvas.height = h * dpr; g.scale(dpr, dpr);
    intro.prepend(canvas);
    intro.append(el('u'));
    const star = (i, d, v) => ({ a: Math.random() * 6.283, d, v, c: tints[i % 4] });
    const stars = Array.from({ length: 280 }, (_, i) => star(i, Math.random() * Math.hypot(w, h) / 2, .4 + Math.random()));
    const t0 = performance.now();
    let burst = false;
    (function draw(now) {
      if (!intro.isConnected) return;
      const t = now - t0, warp = t < 1100 ? 1 + 14 * (1 - t / 1100) : 1;
      if (!burst && t > 1200) { burst = true; for (let i = 0; i < 160; i++) stars.push(star(i, 0, 3 + Math.random() * 7)); }
      g.clearRect(0, 0, w, h);
      for (const s of stars) {
        const from = s.d;
        s.d += s.v * warp;
        const cos = Math.cos(s.a), sin = Math.sin(s.a);
        g.strokeStyle = s.c; g.lineWidth = Math.min(2.6, .5 + s.d / 300);
        g.beginPath(); g.moveTo(w / 2 + cos * from, h / 2 + sin * from);
        g.lineTo(w / 2 + cos * (s.d + 2), h / 2 + sin * (s.d + 2)); g.stroke();
      }
      requestAnimationFrame(draw);
    })(t0);
  }

  const say = el('div', { id: 'say' });
  say.setAttribute('role', 'status');
  const buddy = el('button', { id: 'buddy', type: 'button', innerHTML: '<i></i><i></i>' });
  buddy.setAttribute('aria-label', 'Bridgy, tip buddy');
  document.body.append(say, buddy);
  let hide;
  const talk = text => {
    say.textContent = text; say.classList.add('on');
    clearTimeout(hide); hide = setTimeout(() => say.classList.remove('on'), 4200);
  };
  const tips = ['Hi, I’m Bridgy! Tap me for tips.', 'Say who it’s for. Briefs love an audience.', 'Add a deadline so the plan stays real.', 'Name one thing it must NOT do.', 'Paste source notes to back your claims.', 'Try the 🎲 button if you’re stuck.'];
  let n = 0;
  buddy.onclick = () => talk(tips[n++ % tips.length]);
  setTimeout(buddy.onclick, still ? 500 : 3600);
  document.getElementById('analyze')?.addEventListener('click', () => talk('Crossing the bridge… check your brief!'));

  const request = document.getElementById('request'), demo = document.getElementById('demo');
  if (request && demo) {
    const ideas = ['Build a website for a street-food stall with a live queue, for office workers, in 2 weeks.', 'Make an app that helps hostel students split chores fairly, with reminders, on a small budget.', 'Design a campaign to get our college to plant 500 trees before the monsoon.', 'Create a booking page for a neighbourhood pet groomer that works well on phones.'];
    const dice = el('button', { type: 'button', className: 'btn mint smallbtn', textContent: '🎲 Surprise idea' });
    let last = '', k = Math.random() * ideas.length | 0;
    dice.onclick = () => {
      if (request.value.trim() && request.value !== last) return talk('Clear your request first. I won’t overwrite your words.');
      request.value = last = ideas[k++ % ideas.length];
      request.dispatchEvent(new Event('input', { bubbles: true }));
      talk('Fresh idea loaded. Now analyze it!');
    };
    demo.after(dice);
  }

  if (still) return;
  let frame = 0;
  addEventListener('pointermove', e => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const b = buddy.getBoundingClientRect();
      const a = Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2);
      buddy.style.setProperty('--ex', `${Math.cos(a) * 4}px`);
      buddy.style.setProperty('--ey', `${Math.sin(a) * 5}px`);
      const card = e.target.closest?.('.card');
      if (card) {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--x', `${e.clientX - r.left}px`);
        card.style.setProperty('--y', `${e.clientY - r.top}px`);
      }
    });
  }, { passive: true });
})();
