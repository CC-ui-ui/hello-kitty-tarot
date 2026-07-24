/** Hello Kitty Tarot — Main Application */

const App = {
  state: {
    page: 'welcome',
    mode: null,       // 'divination' | 'daily'
    question: '',
    spread: null,
    drawnCards: [],   // { cardId, reversed, deckIndex }
    isDrawing: false,
    fanDeck: null,
    shuffledDeck: [],
  },

  init() {
    this.bindNavigation();
    this.bindWelcome();
    this.bindMenu();
    this.bindQuestion();
    this.bindDraw();
    this.bindResult();
    this.bindHistory();
    this.bindModal();
    this.bindTheme();
    this.bindAISettings();
    this.renderExampleTags();
    this.renderSpreadList();
    setTheme(getTheme());
    this.preloadMajorArcana();
    this.updateWelcomeAIStatus();
    updateAIStatusIndicators();

    if (!isAIConfigured() && !hasSkippedAIPrompt()) {
      setTimeout(showAIWelcomePrompt, 600);
    }
  },

  /* ── Navigation ── */

  navigate(page) {
    this.state.page = page;
    document.querySelectorAll('.page').forEach(el => {
      el.classList.toggle('active', el.dataset.page === page);
    });
  },

  bindNavigation() {
    document.querySelectorAll('[data-nav]').forEach(el => {
      el.addEventListener('click', () => this.navigate(el.dataset.nav));
    });
  },

  bindWelcome() {
    document.getElementById('btn-start').addEventListener('click', () => {
      this.navigate('menu');
    });

    document.getElementById('btn-welcome-ai').addEventListener('click', () => {
      AISettings.open(false);
    });
  },

  bindAISettings() {
    AISettings.init();
    bindAIPromptModal();

    document.getElementById('btn-menu-ai').addEventListener('click', () => {
      AISettings.open(false);
    });

    document.getElementById('settings-toggle').addEventListener('click', () => {
      AISettings.open(false);
    });

    document.getElementById('btn-settings-back').addEventListener('click', () => {
      this.navigate('menu');
    });
  },

  updateWelcomeAIStatus() {
    const el = document.getElementById('welcome-ai-status');
    if (!el) return;
    if (isAIConfigured()) {
      el.textContent = '🤖 豆包 AI 已连接';
      el.className = 'welcome-ai-status connected';
    } else {
      el.textContent = '🤖 未连接豆包 AI · 将使用内置牌义解读';
      el.className = 'welcome-ai-status disconnected';
    }
  },

  /* ── Menu ── */

  bindMenu() {
    document.querySelectorAll('[data-mode]').forEach(el => {
      el.addEventListener('click', () => {
        const mode = el.dataset.mode;
        this.state.mode = mode;
        this.state.question = '';
        this.state.drawnCards = [];

        if (mode === 'divination') {
          this.navigate('question');
          document.getElementById('question-input').value = '';
          document.getElementById('btn-to-spread').disabled = true;
        } else if (mode === 'daily') {
          this.state.spread = DAILY_FORTUNE_SPREAD;
          this.startDrawPage();
        }
      });
    });
  },

  /* ── Question ── */

  bindQuestion() {
    const input = document.getElementById('question-input');
    const btnNext = document.getElementById('btn-to-spread');
    const charCount = document.getElementById('char-count');

    input.addEventListener('input', () => {
      this.state.question = input.value.trim();
      btnNext.disabled = !this.state.question;
      charCount.textContent = input.value.length > 0
        ? `${input.value.length}/200`
        : '';
    });

    btnNext.addEventListener('click', () => {
      this.navigate('spread');
    });

    document.getElementById('btn-skip-single').addEventListener('click', () => {
      this.state.question = '';
      this.state.spread = getSpreadById('single');
      this.startDrawPage();
    });
  },

  renderExampleTags() {
    const container = document.getElementById('example-tags');
    EXAMPLE_QUESTIONS.forEach(q => {
      const tag = document.createElement('button');
      tag.className = 'example-tag';
      tag.textContent = `${q.emoji} ${q.label}`;
      tag.addEventListener('click', () => {
        const input = document.getElementById('question-input');
        input.value = q.text;
        this.state.question = q.text;
        document.getElementById('btn-to-spread').disabled = false;
        document.getElementById('char-count').textContent = `${q.text.length}/200`;
        container.querySelectorAll('.example-tag').forEach(t => t.classList.remove('selected'));
        tag.classList.add('selected');
      });
      container.appendChild(tag);
    });
  },

  /* ── Spread Selection ── */

  renderSpreadList() {
    const container = document.getElementById('spread-list');
    SPREADS.forEach(spread => {
      const card = document.createElement('button');
      card.className = 'spread-card';
      card.innerHTML = `
        <span class="spread-card-icon">${spread.icon}</span>
        <div class="spread-card-info">
          <h3>${spread.name} <small>(${spread.cardCount}张)</small></h3>
          <p>${spread.description}</p>
        </div>
        <span class="spread-badge${spread.advanced ? ' advanced' : ''}">${spread.tag}</span>
      `;
      card.addEventListener('click', () => {
        this.state.spread = spread;
        this.startDrawPage();
      });
      container.appendChild(card);
    });
  },

  /* ── Draw Page ── */

  startDrawPage() {
    if (this.state.fanDeck) {
      this.state.fanDeck.destroy();
      this.state.fanDeck = null;
    }
    this.state.drawnCards = [];
    this.state.isDrawing = false;
    this.state.shuffledDeck = this.shuffleDeck();
    this.navigate('draw');
    this.renderDrawPage();
  },

  shuffleDeck() {
    const ids = TAROT_CARDS.map(c => c.id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    return ids;
  },

  bindDraw() {
    document.getElementById('btn-draw-back').addEventListener('click', () => {
      if (this.state.drawnCards.length > 0) {
        if (confirm('确定放弃本次占卜？')) {
          this.goBackFromDraw();
        }
      } else {
        this.goBackFromDraw();
      }
    });

    document.getElementById('btn-analyze').addEventListener('click', () => {
      this.startAnalysis();
    });
  },

  goBackFromDraw() {
    if (this.state.mode === 'daily') {
      this.navigate('menu');
    } else if (this.state.spread?.id === 'single' && !this.state.question) {
      this.navigate('question');
    } else if (this.state.question) {
      this.navigate('spread');
    } else {
      this.navigate('menu');
    }
  },

  renderDrawPage() {
    const spread = this.state.spread;
    const count = spread.cardCount;
    const drawn = this.state.drawnCards.length;

    document.getElementById('draw-title').textContent =
      this.state.mode === 'daily'
        ? `抽取今日运势 — 第 ${Math.min(drawn + 1, count)}/${count} 张 · 78张牌库`
        : `抽取塔罗牌 — 第 ${Math.min(drawn + 1, count)}/${count} 张 · 78张牌库`;

    this.renderDotProgress(count, drawn);
    this.renderDrawnSlots(spread);
    this.initFanDeck();

    const btnAnalyze = document.getElementById('btn-analyze');
    btnAnalyze.classList.toggle('hidden', drawn < count);
  },

  initFanDeck() {
    const spread = this.state.spread;
    const isComplete = this.state.drawnCards.length >= spread.cardCount;
    const drawnIndices = new Set(this.state.drawnCards.map(d => d.deckIndex));

    if (!this.state.fanDeck) {
      this.state.fanDeck = new FanDeck({
        container: document.getElementById('fan-deck'),
        hintEl: document.getElementById('fan-hint'),
        cardCount: TAROT_CARDS.length,
        drawnIndices,
        onSelect: (index, el) => this.onFanCardSelect(index, el),
      });
      this.state.fanDeck.init();

      if (!this._fanResizeBound) {
        this._fanResizeBound = () => this.state.fanDeck?.layout();
        window.addEventListener('resize', this._fanResizeBound);
        window.addEventListener('orientationchange', this._fanResizeBound);
      }
    } else {
      this.state.fanDeck.drawnIndices = drawnIndices;
      this.state.fanDeck.layout();
      this.state.fanDeck.updateHint();
    }

    this.state.fanDeck.setDisabled(isComplete);
  },

  renderDotProgress(total, filled) {
    const container = document.getElementById('dot-progress');
    container.innerHTML = '';
    for (let i = 0; i < total; i++) {
      const dot = document.createElement('div');
      dot.className = 'dot';
      if (i < filled) dot.classList.add('filled');
      else if (i === filled) dot.classList.add('active');
      container.appendChild(dot);
    }
  },

  renderDrawnSlots(spread) {
    const container = document.getElementById('drawn-slots');
    container.innerHTML = '';

    for (let i = 0; i < spread.cardCount; i++) {
      const slot = document.createElement('div');
      slot.className = 'drawn-slot';
      slot.dataset.slotIndex = i;
      const pos = spread.positions[i];
      const draw = this.state.drawnCards[i];

      if (draw) {
        const card = getCardById(draw.cardId);
        slot.innerHTML = `
          <div class="slot-card${draw.reversed ? ' reversed' : ''}" data-slot="${i}">
            <img src="images/cards/${card.imageFile}" alt="${card.nameCN}" loading="lazy">
          </div>
          <span class="slot-label">${pos.label}</span>
          <span class="slot-name">${card.nameCN}${draw.reversed ? ' ↓' : ''}</span>
        `;
        slot.querySelector('.slot-card').addEventListener('click', () => {
          this.showCardModal(card, draw.reversed);
        });
      } else {
        slot.innerHTML = `
          <div class="slot-placeholder" data-slot="${i}"></div>
          <span class="slot-label">${pos.label}</span>
        `;
      }
      container.appendChild(slot);
    }
  },

  async onFanCardSelect(deckIndex, fanEl) {
    if (this.state.isDrawing) return;
    if (this.state.drawnCards.some(d => d.deckIndex === deckIndex)) return;

    const spread = this.state.spread;
    if (this.state.drawnCards.length >= spread.cardCount) return;

    this.state.isDrawing = true;
    playDrawSound();

    const cardId = this.state.shuffledDeck[deckIndex];
    const card = getCardById(cardId);
    if (!card) { this.state.isDrawing = false; return; }
    const reversed = Math.random() < 0.3;
    const slotIndex = this.state.drawnCards.length;

    const slots = document.getElementById('drawn-slots');
    const targetSlot = slots.querySelector(`[data-slot="${slotIndex}"]`) ||
      slots.querySelector('.slot-placeholder');

    if (targetSlot && fanEl) {
      await Animations.flyCardToSlot(fanEl, targetSlot);
    }

    playFlipSound();

    this.state.drawnCards.push({ cardId: card.id, reversed, deckIndex });

    const deckArea = document.getElementById('deck-area');
    if (targetSlot) {
      const dr = deckArea.getBoundingClientRect();
      const tr = targetSlot.getBoundingClientRect();
      Animations.burstParticles(
        deckArea,
        tr.left - dr.left + tr.width / 2,
        tr.top - dr.top + tr.height / 2
      );
    }

    this.state.fanDeck?.markDrawn(deckIndex);
    this.state.isDrawing = false;
    this.renderDrawPage();
  },

  /* ── Analysis ── */

  async startAnalysis() {
    this.navigate('result');
    this.renderResultPage(true);

    const result = await getAIReading(
      this.state.question,
      this.state.spread,
      this.state.drawnCards
    );

    this.renderResultPage(false, result.text, result.isFallback, result);

    addHistoryRecord({
      question: this.state.question,
      spreadId: this.state.spread.id,
      spreadName: this.state.spread.name,
      mode: this.state.mode,
      drawnCards: this.state.drawnCards,
      analysis: result.text,
      isFallback: result.isFallback,
      blessing: getRandomBlessing(),
    });
  },

  bindResult() {
    document.getElementById('btn-save-image').addEventListener('click', () => {
      saveResultAsImage(document.getElementById('result-content'));
    });
  },

  renderResultPage(loading, text, isFallback, meta = {}) {
    const spread = this.state.spread;
    const cardsEl = document.getElementById('result-cards');
    const loadingEl = document.getElementById('analysis-loading');
    const textEl = document.getElementById('analysis-text');
    const blessingEl = document.getElementById('blessing-card');
    const actionsEl = document.getElementById('result-actions');

    cardsEl.innerHTML = '';
    this.state.drawnCards.forEach((draw, i) => {
      const card = getCardById(draw.cardId);
      const pos = spread.positions[i];
      const item = document.createElement('div');
      item.className = `result-card-item${draw.reversed ? ' reversed' : ''}`;
      item.innerHTML = `
        <img src="images/cards/${card.imageFile}" alt="${card.nameCN}" loading="lazy">
        <span class="slot-label">${pos.label}</span>
        <span class="slot-name">${card.nameCN}${draw.reversed ? ' (逆位)' : ''}</span>
      `;
      item.addEventListener('click', () => this.showCardModal(card, draw.reversed));
      cardsEl.appendChild(item);
    });

    if (loading) {
      loadingEl.classList.remove('hidden');
      textEl.classList.add('hidden');
      blessingEl.classList.add('hidden');
      actionsEl.classList.add('hidden');
    } else {
      loadingEl.classList.add('hidden');
      textEl.classList.remove('hidden');
      appendParagraphs(textEl, text);

      if (isFallback) {
        appendFallbackNote(textEl, meta);
      }

      const blessing = getRandomBlessing();
      document.getElementById('blessing-text').textContent = blessing;
      blessingEl.classList.remove('hidden');
      actionsEl.classList.remove('hidden');
    }
  },

  /* ── History ── */

  bindHistory() {
    document.getElementById('btn-clear-history').addEventListener('click', () => {
      if (confirm('确定清除全部占卜记录？')) {
        clearHistory();
        this.renderHistoryList();
        showToast('记录已清除');
      }
    });
  },

  renderHistoryList() {
    const container = document.getElementById('history-list');
    const btnClear = document.getElementById('btn-clear-history');
    const history = loadHistory();

    container.innerHTML = '';

    if (!history.length) {
      container.innerHTML = `
        <div class="history-empty">
          <div class="history-empty-icon">🔮</div>
          <p>还没有占卜记录，快去试试吧～</p>
        </div>`;
      btnClear.classList.add('hidden');
      return;
    }

    btnClear.classList.remove('hidden');

    history.forEach(record => {
      const item = document.createElement('div');
      item.className = 'history-item';
      const date = new Date(record.timestamp);
      const timeStr = `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
      const q = record.question || (record.mode === 'daily' ? '今日运势' : '—');

      const info = document.createElement('div');
      info.className = 'history-item-info';

      const timeEl = document.createElement('div');
      timeEl.className = 'time';
      timeEl.textContent = timeStr;

      const tagEl = document.createElement('span');
      tagEl.className = 'spread-tag';
      tagEl.textContent = record.spreadName || '';

      const questionEl = document.createElement('div');
      questionEl.className = 'question';
      questionEl.textContent = q;

      info.append(timeEl, tagEl, questionEl);
      const arrow = document.createElement('span');
      arrow.textContent = '›';
      item.append(info, arrow);

      item.addEventListener('click', () => {
        this.state.spread = getSpreadById(record.spreadId) || DAILY_FORTUNE_SPREAD;
        this.state.drawnCards = record.drawnCards;
        this.state.question = record.question || '';
        this.navigate('result');
        this.renderResultPage(false, record.analysis, record.isFallback);
        document.getElementById('blessing-text').textContent = record.blessing || getRandomBlessing();
        document.getElementById('blessing-card').classList.remove('hidden');
        document.getElementById('result-actions').classList.remove('hidden');
      });

      container.appendChild(item);
    });
  },

  /* ── Modal ── */

  bindModal() {
    document.getElementById('modal-close').addEventListener('click', () => {
      document.getElementById('card-modal').classList.add('hidden');
    });
    document.getElementById('modal-backdrop').addEventListener('click', () => {
      document.getElementById('card-modal').classList.add('hidden');
    });
  },

  showCardModal(card, reversed) {
    const modal = document.getElementById('card-modal');
    const img = document.getElementById('modal-card-img');
    img.src = `images/cards/${card.imageFile}`;
    img.style.transform = reversed ? 'rotate(180deg)' : '';
    document.getElementById('modal-card-name').textContent =
      `${card.nameCN}${reversed ? '（逆位）' : '（正位）'}`;
    modal.classList.remove('hidden');
  },

  /* ── Theme ── */

  bindTheme() {
    const btn = document.getElementById('theme-toggle');
    btn.addEventListener('click', () => {
      const next = getTheme() === 'dark' ? 'light' : 'dark';
      setTheme(next);
      btn.textContent = next === 'dark' ? '☀️' : '🌙';
    });
    btn.textContent = getTheme() === 'dark' ? '☀️' : '🌙';
  },

  /* ── Preload ── */

  preloadMajorArcana() {
    MAJOR_ARCANA.forEach(card => {
      const img = new Image();
      img.src = `images/cards/${card.imageFile}`;
    });
    const back = new Image();
    back.src = 'images/cards/card_back.webp';
  },
};

document.addEventListener('DOMContentLoaded', () => {
  App.init();

  document.querySelector('[data-nav="history"]')?.addEventListener('click', () => {
    App.renderHistoryList();
  });
});
