/** AI interpretation — user-provided Doubao (Volcengine Ark) API */

const AI_TIMEOUT_MS = 30000;

const SYSTEM_PROMPT = `你是一位精通塔罗牌的占卜师，风格温柔治愈，解读深入浅出。
请用温暖的语气、结合 Hello Kitty 可爱治愈的风格为用户解读。
总字数约 300 字，逐张解读每张牌在当前位置的含义，最后给出综合指引和温馨建议，结尾附一句正能量鼓励语。`;

function buildFallbackReading(question, spread, drawnCards) {
  const parts = [];

  if (question) {
    parts.push(`关于「${question}」，牌面为你揭示了以下指引：\n`);
  } else if (spread.id === 'daily') {
    parts.push('今日的星象能量为你带来以下启示：\n');
  } else {
    parts.push('牌面为你揭示了以下指引：\n');
  }

  drawnCards.forEach((draw, i) => {
    const card = getCardById(draw.cardId);
    if (!card) return;
    const pos = spread.positions[i];
    const orientation = draw.reversed ? '逆位' : '正位';
    const meaning = draw.reversed ? card.reversedMeaning : card.uprightMeaning;
    const keywords = draw.reversed ? card.reversedKeywords : card.uprightKeywords;

    parts.push(
      `【${pos.label}】${card.nameCN}（${orientation}）\n` +
      `关键词：${keywords.join('、')}\n` +
      `${meaning}\n`
    );
  });

  parts.push('\n综合而言，牌面鼓励你保持开放与信任，跟随内心的指引前行。每一次选择都是成长的契机，请温柔地对待自己。');

  return {
    text: parts.join('\n'),
    isFallback: true,
    error: null,
  };
}

function buildUserPrompt(question, spread, drawnCards) {
  const cardsDetail = drawnCards.map((draw, i) => {
    const card = getCardById(draw.cardId);
    const pos = spread.positions[i];
    return `${pos.label}：${card.nameCN}（${draw.reversed ? '逆位' : '正位'}）`;
  }).join('；');

  return `用户问题：${question || '今日运势'}
牌阵类型：${spread.name}
抽牌结果：${cardsDetail}

请根据以上信息进行塔罗解读。`;
}

function isProxyEndpoint(url) {
  if (!url) return false;
  return !url.includes('ark.cn-beijing.volces.com') && !url.includes('volces.com/api/v3');
}

async function callDoubaoAPI(config, userPrompt) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);
  const useProxy = isProxyEndpoint(config.endpoint);

  const headers = { 'Content-Type': 'application/json' };
  if (config.apiKey) {
    if (useProxy) {
      headers['X-Ark-Api-Key'] = config.apiKey;
    } else {
      headers.Authorization = `Bearer ${config.apiKey}`;
    }
  }

  try {
    const response = await fetch(config.endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: config.modelId,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userPrompt },
        ],
        stream: false,
        temperature: 0.7,
      }),
      signal: controller.signal,
    });

    clearTimeout(timer);

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const msg = data.error?.message || data.message || `HTTP ${response.status}`;
      throw new Error(msg);
    }

    const text = data.choices?.[0]?.message?.content;
    if (!text) throw new Error('API 返回内容为空');

    return { text: text.trim(), isFallback: false, error: null };
  } catch (err) {
    clearTimeout(timer);
    if (err.name === 'AbortError') {
      throw new Error('请求超时，请稍后再试');
    }
    if (err.message === 'Failed to fetch') {
      throw new Error('网络错误或 CORS 限制，请配置 Cloudflare Worker 代理地址');
    }
    throw err;
  }
}

async function getAIReading(question, spread, drawnCards) {
  const config = loadAIConfig();

  if (!config || (!config.apiKey && !isProxyEndpoint(config.endpoint))) {
    await delay(1200);
    const result = buildFallbackReading(question, spread, drawnCards);
    result.noConfig = true;
    return result;
  }

  const userPrompt = buildUserPrompt(question, spread, drawnCards);

  try {
    return await callDoubaoAPI(config, userPrompt);
  } catch (err) {
    const fallback = buildFallbackReading(question, spread, drawnCards);
    fallback.error = err.message;
    return fallback;
  }
}

async function testAIConnection(config) {
  return callDoubaoAPI(config, '请回复「连接成功」四个字，不要加其他内容。');
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
