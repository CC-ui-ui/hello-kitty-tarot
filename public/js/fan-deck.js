/** Fan-shaped deck with swipe-to-browse interaction */

class FanDeck {
  constructor(options) {
    this.container = options.container;
    this.hintEl = options.hintEl;
    this.cardCount = options.cardCount || 78;
    this.onSelect = options.onSelect;
    this.drawnIndices = new Set(options.drawnIndices || []);
    this.scrollIndex = 0;
    this.cardEls = [];
    this.isDragging = false;
    this.dragStartY = 0;
    this.dragAccum = 0;
    this.lastSlideSound = 0;
    this.disabled = false;
    this.touchCardIndex = null;
    this._boundMove = this.onMove.bind(this);
    this._boundEnd = this.onEnd.bind(this);
    this._boundTouchEnd = this.onTouchEnd.bind(this);
  }

  get cardW() {
    if (window.innerWidth >= 1024) return 78;
    if (window.innerWidth >= 768) return 72;
    return 66;
  }

  get cardH() {
    return Math.round(this.cardW * 1.5);
  }

  init() {
    this.container.innerHTML = '';
    this.cardEls = [];

    for (let i = 0; i < this.cardCount; i++) {
      const el = document.createElement('div');
      el.className = 'fan-card';
      el.dataset.index = i;
      el.innerHTML = `<img src="images/cards/card_back.webp" alt="牌背" draggable="false">`;
      if (this.drawnIndices.has(i)) el.classList.add('drawn');
      el.addEventListener('click', () => {
        // Mobile uses touchend; prevent double-fire after touch
        if ('ontouchstart' in window) return;
        this.onCardTap(i);
      });
      this.container.appendChild(el);
      this.cardEls.push(el);
    }

    this.bindEvents();
    requestAnimationFrame(() => {
      this.layout();
      this.updateHint();
      setTimeout(() => this.layout(), 120);
    });
  }

  bindEvents() {
    this.container.addEventListener('mousedown', e => {
      if (e.button !== 0) return;
      this.onStart(e.clientY, e);
    });
    this.container.addEventListener('touchstart', e => {
      if (!e.touches.length) return;
      const card = e.target.closest('.fan-card');
      this.touchCardIndex = card ? parseInt(card.dataset.index, 10) : null;
      this.onStart(e.touches[0].clientY, e);
    }, { passive: true });

    window.addEventListener('mousemove', this._boundMove);
    window.addEventListener('mouseup', this._boundEnd);
    window.addEventListener('touchmove', this._boundMove, { passive: false });
    window.addEventListener('touchend', this._boundTouchEnd);
    window.addEventListener('touchcancel', this._boundEnd);

    this.container.addEventListener('wheel', e => {
      if (this.disabled) return;
      e.preventDefault();
      const dir = e.deltaY > 0 ? 1 : -1;
      this.shiftScroll(dir);
    }, { passive: false });
  }

  destroy() {
    window.removeEventListener('mousemove', this._boundMove);
    window.removeEventListener('mouseup', this._boundEnd);
    window.removeEventListener('touchmove', this._boundMove);
    window.removeEventListener('touchend', this._boundTouchEnd);
    window.removeEventListener('touchcancel', this._boundEnd);
  }

  onStart(y, e) {
    if (this.disabled) return;
    this.isDragging = true;
    this.didDrag = false;
    this.dragStartY = y;
    this.dragAccum = 0;
    getAudioContext();
    // Do not preventDefault on touchstart — it blocks tap on iOS/Android
    if (e.type === 'mousedown' && e.cancelable) e.preventDefault();
  }

  onTouchEnd() {
    const wasDrag = this.didDrag;
    const index = this.touchCardIndex;
    this.isDragging = false;
    this.dragAccum = 0;
    this.touchCardIndex = null;
    if (!wasDrag && index != null && !Number.isNaN(index)) {
      this.onCardTap(index);
    }
  }

  onMove(e) {
    if (!this.isDragging || this.disabled) return;
    const y = e.touches ? e.touches[0].clientY : e.clientY;
    const delta = y - this.dragStartY;
    if (Math.abs(delta) > 4) this.didDrag = true;
    this.dragStartY = y;
    this.dragAccum += delta;

    const threshold = 18;
    while (Math.abs(this.dragAccum) >= threshold) {
      const dir = this.dragAccum > 0 ? 1 : -1;
      this.shiftScroll(dir);
      this.dragAccum -= dir * threshold;
    }
    if (e.cancelable) e.preventDefault();
  }

  onEnd() {
    this.isDragging = false;
    this.dragAccum = 0;
  }

  shiftScroll(dir) {
    let next = this.scrollIndex + dir;
    while (next >= 0 && next < this.cardCount && this.drawnIndices.has(next)) {
      next += dir;
    }
    if (next < 0 || next >= this.cardCount) return;
    this.scrollIndex = next;
    this.layout();
    this.updateHint();
    this.playSlideThrottled();
  }

  playSlideThrottled() {
    const now = Date.now();
    if (now - this.lastSlideSound > 70) {
      playSlideSound();
      this.lastSlideSound = now;
    }
  }

  onCardTap(index) {
    if (this.disabled) return;
    if (this.didDrag) { this.didDrag = false; return; }
    if (this.drawnIndices.has(index)) return;
    if (index !== this.scrollIndex) {
      this.scrollIndex = index;
      this.layout();
      this.updateHint();
      playSlideSound();
      return;
    }
    this.onSelect(index, this.cardEls[index]);
  }

  markDrawn(index) {
    this.drawnIndices.add(index);
    const el = this.cardEls[index];
    if (el) el.classList.add('drawn');
    this.scrollToNextAvailable();
    this.layout();
    this.updateHint();
  }

  scrollToNextAvailable() {
    if (!this.drawnIndices.has(this.scrollIndex)) return;
    for (let d = 1; d < this.cardCount; d++) {
      if (!this.drawnIndices.has(this.scrollIndex + d)) {
        this.scrollIndex += d;
        return;
      }
      if (this.scrollIndex - d >= 0 && !this.drawnIndices.has(this.scrollIndex - d)) {
        this.scrollIndex -= d;
        return;
      }
    }
  }

  layout() {
    const area = this.container.parentElement;
    const rect = area.getBoundingClientRect();
    const w = rect.width || area.clientWidth || 350;
    const h = rect.height || area.clientHeight || 380;
    const cw = this.cardW;
    const ch = this.cardH;

    const isMobile = w < 768;
    const pivotX = isMobile ? w * 0.92 : w + 20;
    const pivotY = h * 0.5;
    const radius = isMobile ? Math.min(h * 0.82, w * 0.95) : h * 0.92;
    const centerAngle = Math.PI;
    const angleStep = 0.062;
    const visibleRange = 18;

    this.cardEls.forEach((el, i) => {
      if (this.drawnIndices.has(i)) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        return;
      }

      const offset = i - this.scrollIndex;
      const angle = centerAngle + offset * angleStep;
      const x = pivotX + radius * Math.cos(angle) - cw / 2;
      const y = pivotY + radius * Math.sin(angle) - ch / 2;
      const rot = (angle * 180) / Math.PI + 90;
      const dist = Math.abs(offset);
      const scale = dist === 0 ? 1.1 : Math.max(0.72, 1 - dist * 0.022);
      const zIndex = 200 - dist;

      el.style.width = `${cw}px`;
      el.style.height = `${ch}px`;
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      el.style.zIndex = zIndex;
      el.style.opacity = dist > visibleRange ? '0' : String(Math.max(0.5, 1 - dist * 0.045));
      el.style.transform = `rotate(${rot}deg) scale(${scale})`;
      el.classList.toggle('is-front', offset === 0);
      el.style.pointerEvents = dist > visibleRange ? 'none' : 'auto';
    });
  }

  updateHint() {
    if (!this.hintEl) return;
    const remaining = this.cardCount - this.drawnIndices.size;
    const textEl = this.hintEl.querySelector('.fan-hint-count');
    if (textEl) {
      textEl.textContent = `${this.scrollIndex + 1} / ${this.cardCount}`;
    }
    this.hintEl.classList.toggle('hidden', remaining <= 0 || this.disabled);
  }

  setDisabled(v) {
    this.disabled = v;
    this.updateHint();
  }
}
