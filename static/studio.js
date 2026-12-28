(() => {
  const pages = ['workspace', 'review', 'library'];
  const buttons = [...document.querySelectorAll('[data-view]')];
  const pill = document.querySelector('.view-pill');
  let current = 'workspace';
  function position() {
    const active = buttons.find(b => b.dataset.view === current);
    if (!active || !pill) return;
    pill.style.width = active.offsetWidth + 'px';
    pill.style.transform = 'translateX(' + active.offsetLeft + 'px)';
  }
  function show(view, updateHistory = true, scroll = true) {
    if (!pages.includes(view)) view = 'workspace';
    current = view;
    document.body.dataset.studioView = view;
    document.querySelectorAll('[data-page]').forEach(p => {
      p.hidden = p.dataset.page !== view;
    });
    buttons.forEach(b => {
      if (b.dataset.view === view) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    position();
    if (updateHistory && location.hash !== '#' + view) history.pushState(null, '', '#' + view);
    if (scroll) document.querySelector('.view-nav')?.scrollIntoView({block: 'start', behavior: 'instant'});
  }
  window.promptStudioView = show;
  buttons.forEach(b => b.addEventListener('click', () => show(b.dataset.view)));
  addEventListener('popstate', () => show(location.hash.slice(1), false));
  addEventListener('hashchange', () => show(location.hash.slice(1), false));
  addEventListener('resize', position);
  document.getElementById('newProject')?.addEventListener('click', () => show('workspace'));
  // Hold controls retain the original click handlers for the actual action.
  let holdTimer, heldButton, authorized;
  function cancelHold() {
    clearTimeout(holdTimer);
    heldButton?.classList.remove('studio-holding');
    heldButton = null;
  }
  const deletions = '[data-delete-prompt], #clearSavedPrompts';
  document.addEventListener('pointerdown', e => {
    const b = e.target.closest(deletions);
    if (!b || e.button !== 0) return;
    cancelHold();
    heldButton = b;
    b.classList.add('studio-holding');
    holdTimer = setTimeout(() => {
      authorized = b;
      cancelHold();
      b.click();
      authorized = null;
    }, 850);
  }, true);
  for (const event of ['pointerup', 'pointercancel', 'blur']) {
    addEventListener(event, cancelHold, true);
  }
  document.addEventListener('click', e => {
    const b = e.target.closest(deletions);
    if (b && e.detail > 0 && authorized !== b) {
      e.preventDefault();
      e.stopImmediatePropagation();
      b.title = 'Press and hold to delete. Keyboard users can activate normally.';
    }
  }, true);
  // A spring-loaded shortcut gives the workspace a direct path to the editor.
  const pull = document.createElement('button');
  pull.type = 'button';
  pull.className = 'studio-pull';
  pull.innerHTML = '<span aria-hidden="true">↧</span> Open prompt studio';
  pull.addEventListener('click', () => show('review'));
  const workspace = document.querySelector('[data-page="workspace"]');
  workspace?.before(pull);
  let startY = null;
  pull.addEventListener('pointerdown', e => {
    startY = e.clientY;
    pull.setPointerCapture(e.pointerId);
    pull.classList.add('pulling');
  });
  pull.addEventListener('pointermove', e => {
    if (startY === null) return;
    const distance = Math.max(0, Math.min(48, (e.clientY - startY) * .42));
    pull.style.transform = 'translateY(' + distance + 'px) scaleY(' + (1 + distance / 250) + ')';
  });
  function releasePull() {
    startY = null;
    pull.classList.remove('pulling');
    pull.style.transform = '';
  }
  pull.addEventListener('pointerup', releasePull);
  pull.addEventListener('pointercancel', releasePull);
  const originalShow = show;
  window.promptStudioView = (view, history = true) => {
    originalShow(view, history);
    pull.hidden = view !== 'workspace';
  };
  buttons.forEach(b => b.addEventListener('click', () => { pull.hidden = b.dataset.view !== 'workspace'; }));
  addEventListener('popstate', () => { pull.hidden = current !== 'workspace'; });
  addEventListener('hashchange', () => { pull.hidden = current !== 'workspace'; });
  pull.hidden = current !== 'workspace';
  // Provide a direct route to the editor after restoring a saved workspace.
  const jump = document.createElement('button');
  jump.type = 'button';
  jump.className = 'studio-jump';
  jump.textContent = 'Open prompt studio →';
  jump.addEventListener('click', () => show('review'));
  document.querySelector('.view-nav')?.append(jump);
  const save = document.getElementById('savePrompt');
  if (save) {
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    icon.setAttribute('viewBox', '0 0 24 24');
    icon.setAttribute('aria-hidden', 'true');
    icon.classList.add('studio-heart');
    icon.innerHTML = '<path fill="currentColor" d="M12 21 C10 19 2 14 2 8 C2 2 9 1 12 7 C15 1 22 2 22 8 C22 14 14 19 12 21 Z"><animate attributeName="d" dur=".55s" begin="indefinite" fill="remove" values="M12 21 C10 19 2 14 2 8 C2 2 9 1 12 7 C15 1 22 2 22 8 C22 14 14 19 12 21 Z;M12 20 C8 18 1 13 1 9 C1 4 9 5 12 8 C16 3 23 4 23 9 C23 15 15 18 12 20 Z;M12 21 C10 19 2 14 2 8 C2 2 9 1 12 7 C15 1 22 2 22 8 C22 14 14 19 12 21 Z"/></path>';
    save.prepend(icon);
    save.addEventListener('click', () => {
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) icon.querySelector('animate')?.beginElement?.();
    });
  }
  show(location.hash.slice(1) || 'workspace', false, false);
})();

// Scroll deck: sections 02-04 share one pinned stage, driven by the page's only scrollbar.
// Scrolling pans a tall section; crossing into the next one plays a CSS transition that always finishes.
(() => {
  const $ = id => document.getElementById(id);
  const workspace = document.querySelector('.workspace'), brief = $('briefPanel');
  const cards = [$('outputTypes')?.closest('.card'), brief, $('workspacePanel')];
  if (!workspace || cards.some(c => !c)) return;
  const names = ['Prompt settings', 'Evidence review', 'Editable brief'];
  const deck = document.createElement('section');
  deck.className = 'deck';
  deck.dataset.page = 'workspace';
  deck.setAttribute('aria-label', 'Sections 02 to 04');
  deck.innerHTML = '<div class="deck-stage"><div class="deck-nav"><i class="deck-line"></i></div><div class="deck-slides"></div><p class="deck-hint">Scroll for the next section</p></div>';
  const stage = deck.querySelector('.deck-stage'), nav = deck.querySelector('.deck-nav');
  const host = deck.querySelector('.deck-slides'), line = deck.querySelector('.deck-line');
  const PIN = 12;      // matches .deck-stage { top }
  const PADDING = 36;  // top + bottom padding of .deck-slide
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const button = (html, run) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = html;
    b.addEventListener('click', run);
    nav.append(b);
    return b;
  };
  const slides = [], pans = [], tabs = [], homes = [];
  const starts = [], ranges = [];
  let active = false, frame = 0, stale = true, current = 0, shown = false, travel = 0;
  const scrolled = () => PIN - deck.getBoundingClientRect().top;

  cards.forEach((card, i) => {
    homes[i] = document.createComment('deck home');
    card.before(homes[i]);
    slides[i] = document.createElement('div');
    slides[i].className = 'deck-slide';
    slides[i].style.zIndex = i + 1;
    pans[i] = document.createElement('div');
    pans[i].className = 'deck-pan';
    slides[i].append(pans[i]);
    host.append(slides[i]);
    tabs[i] = button(`<b>0${i + 2}</b><span>${names[i]}</span>`, () => {
      // Jump straight there: the slide transition supplies the motion.
      scrollTo({ top: scrollY - scrolled() + starts[i], behavior: 'instant' });
    });
  });
  button('Open prompt studio', () => window.promptStudioView?.('review')).className = 'deck-open';

  // Class changes happen only when the section changes, never on every frame.
  function show(index, visible) {
    current = index;
    shown = visible;
    slides.forEach((slide, i) => {
      slide.classList.toggle('prev', i < index);
      slide.classList.toggle('next', i > index);
      slide.classList.toggle('on', visible && i === index);
      slide.inert = i !== index;
      tabs[i].setAttribute('aria-current', i === index);
    });
    deck.classList.toggle('end', index === slides.length - 1);
  }

  // Layout is read only when something changes size, not while scrolling.
  function measure() {
    const view = host.clientHeight;
    if (!view) return;
    const y = scrolled(), before = starts[current], pinned = y > 0 && y < travel;
    const gap = innerHeight * .4;
    let next = 0;
    cards.forEach((card, i) => {
      ranges[i] = Math.max(0, card.offsetHeight + PADDING - view);
      starts[i] = next;
      next += ranges[i] + gap;
    });
    travel = next - gap / 2;
    deck.style.height = (stage.offsetHeight + travel) + 'px';
    stale = false;
    // If an earlier section changed height, stay on the same content.
    if (pinned && before !== undefined && starts[current] !== before) {
      scrollBy({ top: starts[current] - before, behavior: 'instant' });
    }
  }

  function update() {
    frame = 0;
    if (!active || deck.hidden) return;
    if (stale) measure();
    if (stale) return;
    const top = deck.getBoundingClientRect().top;
    const y = clamp(PIN - top, 0, travel);
    const edge = i => starts[i] + ranges[i] + (starts[i + 1] - starts[i] - ranges[i]) / 2;
    let index = current;
    // 16px of slack on each side stops flickering at a boundary.
    while (index < slides.length - 1 && y > edge(index) + 16) index++;
    while (index > 0 && y < edge(index - 1) - 16) index--;
    const visible = top < innerHeight * .65;
    // Only the current section pans, so the outgoing one leaves from where it was.
    pans[index].style.transform = `translate3d(0,${-Math.round(clamp(y - starts[index], 0, ranges[index]))}px,0)`;
    if (index !== current || visible !== shown) show(index, visible);
    line.style.setProperty('--p', (1 + (slides.length - 1) * (travel ? y / travel : 0)) / slides.length);
  }

  const queue = () => { frame ||= requestAnimationFrame(update); };
  const remeasure = () => { stale = true; queue(); };

  function sync() {
    if (active === brief.hidden) {
      active = !brief.hidden;
      cards.forEach((card, i) => active ? pans[i].append(card) : homes[i].after(card));
      workspace.classList.toggle('has-deck', active);
      if (active) {
        deck.hidden = (document.body.dataset.studioView || 'workspace') !== 'workspace';
        starts.length = 0;
        show(0, false);
        workspace.after(deck);
      } else deck.remove();
    }
    remeasure();
  }

  // Keyboard or script focus on a field outside the stage scrolls the page to it.
  let pointerDown = false;
  host.addEventListener('pointerdown', () => { pointerDown = true; });
  addEventListener('pointerup', () => { pointerDown = false; });
  addEventListener('pointercancel', () => { pointerDown = false; });
  host.addEventListener('focusin', e => {
    if (pointerDown) return;
    const view = host.getBoundingClientRect(), box = e.target.getBoundingClientRect();
    let delta = 0;
    if (box.top < view.top) delta = box.top - view.top - 12;
    else if (box.bottom > view.bottom) delta = Math.min(box.bottom - view.bottom + 12, box.top - view.top - 12);
    if (delta) scrollBy({ top: delta, behavior: 'instant' });
  });

  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', remeasure);
  const sizes = new ResizeObserver(remeasure);
  [...cards, stage].forEach(el => sizes.observe(el));
  new MutationObserver(sync).observe(brief, { attributes: true, attributeFilter: ['hidden'] });
  new MutationObserver(remeasure).observe(document.body, { attributes: true, attributeFilter: ['data-studio-view'] });
  sync();
})();
