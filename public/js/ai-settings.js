/** Doubao AI settings page logic */

const AISettings = {
  init() {
    this.form = document.getElementById('ai-settings-form');
    this.apiKeyInput = document.getElementById('ai-api-key');
    this.modelIdInput = document.getElementById('ai-model-id');
    this.endpointInput = document.getElementById('ai-endpoint');
    this.statusEl = document.getElementById('ai-status-badge');
    this.testBtn = document.getElementById('btn-ai-test');
    this.saveBtn = document.getElementById('btn-ai-save');
    this.clearBtn = document.getElementById('btn-ai-clear');
    this.testResult = document.getElementById('ai-test-result');

    this.bindEvents();
    this.renderStatus();
  },

  bindEvents() {
    this.form?.addEventListener('submit', e => {
      e.preventDefault();
      this.save();
    });

    this.testBtn?.addEventListener('click', () => this.test());
    this.clearBtn?.addEventListener('click', () => this.clear());

    document.getElementById('btn-ai-setup-later')?.addEventListener('click', () => {
      setAISkipPrompt(true);
      App.navigate('menu');
    });

    document.getElementById('btn-ai-setup-done')?.addEventListener('click', () => {
      if (isAIConfigured()) {
        App.navigate('menu');
      } else {
        showToast('请先保存有效的 API 配置');
      }
    });
  },

  open(fromWelcome = false) {
    this._fromWelcome = fromWelcome;
    this.loadForm();
    this.renderStatus();
    this.testResult.textContent = '';
    this.testResult.className = 'ai-test-result';

    const doneBtn = document.getElementById('btn-ai-setup-done');
    const laterBtn = document.getElementById('btn-ai-setup-later');
    if (doneBtn) doneBtn.classList.toggle('hidden', !fromWelcome);
    if (laterBtn) laterBtn.classList.toggle('hidden', !fromWelcome);

    App.navigate('settings');
  },

  loadForm() {
    const cfg = loadAIConfig();
    if (cfg) {
      this.apiKeyInput.value = cfg.apiKey;
      this.modelIdInput.value = cfg.modelId;
      this.endpointInput.value = cfg.endpoint;
    } else {
      this.apiKeyInput.value = '';
      this.modelIdInput.value = '';
      this.endpointInput.value = DEFAULT_AI_ENDPOINT;
    }
  },

  renderStatus() {
    if (!this.statusEl) return;
    const configured = isAIConfigured();
    this.statusEl.className = `ai-status-badge ${configured ? 'connected' : 'disconnected'}`;
    this.statusEl.textContent = configured
      ? (loadAIConfig().apiKey
        ? `已连接 · ${maskApiKey(loadAIConfig().apiKey)}`
        : '已连接 · Cloudflare Worker 代理')
      : '未连接豆包 AI';
  },

  getFormConfig() {
    return {
      apiKey: this.apiKeyInput.value.trim(),
      modelId: this.modelIdInput.value.trim(),
      endpoint: this.endpointInput.value.trim() || DEFAULT_AI_ENDPOINT,
    };
  },

  validate(cfg) {
    const useProxy = isProxyEndpoint(cfg.endpoint);
    if (!cfg.endpoint.startsWith('https://')) return 'API 地址需以 https:// 开头';
    if (!useProxy) {
      if (!cfg.apiKey) return '请填写 API Key';
      if (!cfg.modelId) return '请填写推理接入点 ID';
    }
    return null;
  },

  async save() {
    const cfg = this.getFormConfig();
    const err = this.validate(cfg);
    if (err) {
      showToast(err);
      return;
    }

    saveAIConfig(cfg);
    this.renderStatus();
    App.updateWelcomeAIStatus();
    updateAIStatusIndicators();
    showToast('豆包 AI 已保存 ✨');

    if (this._fromWelcome) {
      setAISkipPrompt(false);
      setTimeout(() => App.navigate('menu'), 800);
    }
  },

  async test() {
    const cfg = this.getFormConfig();
    const err = this.validate(cfg);
    if (err) {
      this.showTestResult(err, false);
      return;
    }

    this.testBtn.disabled = true;
    this.testBtn.textContent = '测试中...';
    this.showTestResult('正在连接豆包...', null);

    try {
      const result = await testAIConnection(cfg);
      this.showTestResult(`连接成功！\n${result.text}`, true);
    } catch (e) {
      this.showTestResult(`连接失败：${e.message}`, false);
    } finally {
      this.testBtn.disabled = false;
      this.testBtn.textContent = '测试连接';
    }
  },

  showTestResult(msg, success) {
    if (!this.testResult) return;
    this.testResult.textContent = msg;
    this.testResult.className = 'ai-test-result';
    if (success === true) this.testResult.classList.add('success');
    if (success === false) this.testResult.classList.add('error');
  },

  clear() {
    if (!confirm('确定清除已保存的豆包 API 配置？')) return;
    clearAIConfig();
    this.loadForm();
    this.renderStatus();
    App.updateWelcomeAIStatus();
    updateAIStatusIndicators();
    this.testResult.textContent = '';
    showToast('已清除配置');
  },
};

function showAIWelcomePrompt() {
  const modal = document.getElementById('ai-prompt-modal');
  if (modal) modal.classList.remove('hidden');
}

function hideAIWelcomePrompt() {
  document.getElementById('ai-prompt-modal')?.classList.add('hidden');
}

function bindAIPromptModal() {
  document.getElementById('ai-prompt-connect')?.addEventListener('click', () => {
    hideAIWelcomePrompt();
    AISettings.open(true);
  });

  document.getElementById('ai-prompt-skip')?.addEventListener('click', () => {
    setAISkipPrompt(true);
    hideAIWelcomePrompt();
    showToast('将使用内置牌义解读');
  });

  document.getElementById('ai-prompt-backdrop')?.addEventListener('click', () => {
    hideAIWelcomePrompt();
  });
}

function updateAIStatusIndicators() {
  const configured = isAIConfigured();
  document.querySelectorAll('.ai-status-dot').forEach(el => {
    el.classList.toggle('connected', configured);
    el.title = configured ? '豆包 AI 已连接' : '豆包 AI 未连接';
  });
  const menuDot = document.getElementById('menu-ai-dot');
  if (menuDot) menuDot.classList.toggle('connected', configured);
}
