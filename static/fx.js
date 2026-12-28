/* Visual effects only. Reads the rendered score; app logic is untouched. */
(() => {
  const make = (tag, props) => Object.assign(document.createElement(tag), props);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const bar = make('div', { id: 'fxbar' });
  document.body.append(bar);
  let barFrame = 0;
  addEventListener('scroll', () => {
    barFrame ||= requestAnimationFrame(() => {
      barFrame = 0;
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    });
  }, { passive: true });

  if (!still) {
    const io = new IntersectionObserver(list => list.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('fx-in'); io.unobserve(e.target); }
    }));
    document.querySelectorAll('.flowcard,.core,.app-head').forEach((el, i) => {
      el.classList.add('fx-reveal'); el.style.transitionDelay = `${(i % 5) * 60}ms`; io.observe(el);
      el.addEventListener('transitionend', () => { el.style.transitionDelay = '0ms'; }, { once: true });
    });
    document.querySelectorAll('.flowcard').forEach(card => {
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        card.style.transform = `perspective(600px) rotateY(${x * 16}deg) rotateX(${-y * 20}deg) translateZ(12px)`;
      });
      card.addEventListener('pointerleave', () => { card.style.transform = ''; });
    });
    const hero = document.querySelector('.hero');
    hero?.addEventListener('pointermove', e => {
      const r = hero.getBoundingClientRect();
      hero.style.setProperty('--mx', `${((e.clientX - r.left) / r.width - .5) * -26}px`);
      hero.style.setProperty('--my', `${((e.clientY - r.top) / r.height - .5) * -16}px`);
    });
  }

  // Odometer cluster pop-up
  const ticks = Array.from({ length: 11 }, (_, i) =>
    `<line x1="100" y1="18" x2="100" y2="30" stroke="#fffaf0" stroke-width="3" transform="rotate(${i * 24 - 120} 100 100)"/>`).join('');
  const arc = (color, from) =>
    `<circle cx="100" cy="100" r="88" fill="none" stroke="${color}" stroke-width="9" pathLength="360" stroke-dasharray="80 280" transform="rotate(${from} 100 100)"/>`;
  const odo = make('dialog', { id: 'odo', innerHTML: `
    <h2>Prompt readiness</h2>
    <div class="cluster">
      <div class="mini"><span id="odoMet">0</span><small>CHECKS MET</small></div>
      <svg viewBox="0 0 200 172" aria-hidden="true">${arc('#ff573b', 150)}${arc('#ffc72c', 230)}${arc('#80d0b1', 310)}${ticks}
        <g class="needle"><path d="M96 104 100 26l4 78z" fill="#ff573b"/></g><circle cx="100" cy="100" r="12" fill="#ffc72c"/></svg>
      <div class="mini"><span id="odoLeft">0</span><small>POINTS LEFT</small></div>
    </div>
    <div class="drums" role="img"></div>
    <p></p>
    <button type="button" class="btn" data-a="replay">Replay</button><button type="button" class="btn coral" data-a="close">Close</button>` });
  document.body.append(odo);
  const needle = odo.querySelector('.needle'), drums = odo.querySelector('.drums');
  let score = 0, met = 0, total = 0;

  function play() {
    drums.setAttribute('aria-label', `${score} out of 100`);
    drums.innerHTML = String(score).padStart(3, '0').split('').map(() =>
      `<div class="drum"><div>${Array.from({ length: 20 }, (_, i) => `<span>${i % 10}</span>`).join('')}</div></div>`).join('');
    needle.style.transition = 'none'; needle.style.transform = 'rotate(-120deg)';
    odo.querySelector('#odoMet').textContent = `${met}/${total}`;
    odo.querySelector('#odoLeft').textContent = 100 - score;
    odo.querySelector('p').textContent = score >= 80 ? 'Strong detail. Review the facts before use.'
      : score >= 50 ? 'Good start. Add the missing details to climb higher.'
      : 'Needs more context. See the missing checks below.';
    odo.getBoundingClientRect(); // restart from zero
    needle.style.transition = '';
    setTimeout(() => {
      needle.style.transform = `rotate(${score * 2.4 - 120}deg)`;
      String(score).padStart(3, '0').split('').forEach((d, i) => {
        drums.children[i].firstChild.style.transform = `translateY(${-(10 + Number(d)) * 60}px)`;
      });
    }, 120);
  }
  const open = () => { if (!odo.open) odo.showModal(); play(); };
  odo.addEventListener('click', e => {
    const a = e.target.dataset.a;
    if (a === 'replay') play();
    if (a === 'close' || e.target === odo) odo.close();
  });

  const panel = document.getElementById('qualityPanel');
  if (!panel) return;
  new MutationObserver(() => {
    const m = panel.querySelector('.quality-head > strong')?.textContent.match(/\d+/);
    if (!m) return;
    score = Math.min(100, Number(m[0]));
    met = panel.querySelectorAll('.quality-ok').length;
    total = met + panel.querySelectorAll('.quality-missing').length;
    const label = panel.querySelector('.quality-head > strong');
    label.tabIndex = 0; label.title = 'Click to open readiness score cluster';
    label.setAttribute('role', 'button');
    label.setAttribute('aria-label', `Readiness score ${score} out of 100. Open score cluster.`);
    label.onclick = open;
    label.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } };
  }).observe(panel, { childList: true });
})();
