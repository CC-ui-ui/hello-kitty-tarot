/** localStorage wrapper for history and preferences */

const STORAGE_KEYS = {
  HISTORY: 'kitty_tarot_history',
  THEME: 'kitty_tarot_theme',
  DAILY: 'kitty_tarot_daily',
  AI_CONFIG: 'kitty_tarot_ai_config',
  AI_SKIP_PROMPT: 'kitty_tarot_ai_skip',
};

const MAX_HISTORY = 50;

const DEFAULT_AI_ENDPOINT = 'https://ark.cn-beijing.volces.com/api/v3/chat/completions';

function isProxyEndpoint(url) {
  if (!url) return false;
  return !url.includes('ark.cn-beijing.volces.com') && !url.includes('volces.com/api/v3');
}

function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.HISTORY) || '[]');
  } catch {
    return [];
  }
}

function saveHistory(records) {
  const trimmed = records.slice(0, MAX_HISTORY);
  localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(trimmed));
  return trimmed;
}

function addHistoryRecord(record) {
  const history = loadHistory();
  history.unshift({
    id: Date.now().toString(36),
    timestamp: Date.now(),
    ...record,
  });
  return saveHistory(history);
}

function clearHistory() {
  localStorage.removeItem(STORAGE_KEYS.HISTORY);
}

function getTheme() {
  return localStorage.getItem(STORAGE_KEYS.THEME) || 'light';
}

function setTheme(theme) {
  localStorage.setItem(STORAGE_KEYS.THEME, theme);
  document.documentElement.setAttribute('data-theme', theme === 'dark' ? 'dark' : '');
}

function getDailyDrawDate() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.DAILY) || 'null');
  } catch {
    return null;
  }
}

function setDailyDraw(data) {
  localStorage.setItem(STORAGE_KEYS.DAILY, JSON.stringify(data));
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function canDrawDaily() {
  const saved = getDailyDrawDate();
  return !saved || saved.date !== todayKey();
}

function loadAIConfig() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.AI_CONFIG);
    if (!raw) return null;
    const cfg = JSON.parse(raw);
    const endpoint = (cfg.endpoint || DEFAULT_AI_ENDPOINT).trim();
    const modelId = (cfg.modelId || '').trim();
    const apiKey = (cfg.apiKey || '').trim();
    const useProxy = isProxyEndpoint(endpoint);

    if (useProxy && endpoint.startsWith('https://')) {
      return { apiKey, modelId, endpoint };
    }
    if (!apiKey || !modelId) return null;

    return {
      apiKey,
      modelId,
      endpoint,
    };
  } catch {
    return null;
  }
}

function saveAIConfig({ apiKey, modelId, endpoint }) {
  const config = {
    apiKey: apiKey.trim(),
    modelId: modelId.trim(),
    endpoint: (endpoint || DEFAULT_AI_ENDPOINT).trim(),
    savedAt: Date.now(),
  };
  localStorage.setItem(STORAGE_KEYS.AI_CONFIG, JSON.stringify(config));
  return config;
}

function clearAIConfig() {
  localStorage.removeItem(STORAGE_KEYS.AI_CONFIG);
}

function isAIConfigured() {
  const cfg = loadAIConfig();
  return cfg !== null;
}

function maskApiKey(key) {
  if (!key || key.length < 8) return '****';
  return `${key.slice(0, 4)}****${key.slice(-4)}`;
}

function setAISkipPrompt(skipped) {
  if (skipped) {
    localStorage.setItem(STORAGE_KEYS.AI_SKIP_PROMPT, '1');
  } else {
    localStorage.removeItem(STORAGE_KEYS.AI_SKIP_PROMPT);
  }
}

function hasSkippedAIPrompt() {
  return localStorage.getItem(STORAGE_KEYS.AI_SKIP_PROMPT) === '1';
}
