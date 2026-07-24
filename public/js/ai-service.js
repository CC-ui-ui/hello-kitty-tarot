/** AI interpretation — user-provided Doubao (Volcengine Ark) API */

const AI_TIMEOUT_MS = 30000;

const SYSTEM_PROMPT = `你是一位精通塔罗牌的占卜师，风格温柔治愈，解读深入浅出。
请用温暖的语气、结合 Hello Kitty 可爱治愈的风格为用户解读。
总字数约 300 字，逐张解读每张牌在当前位置的含义，最后给出综合指引和温馨建议，结尾附一句正能量鼓励语。`;

const POSITION_HINTS = {
  core: '这张牌直指问题核心，揭示你最需要看见的主题',
  past: '这张牌回溯已发生的影响，帮助你理解来龙去脉',
  present: '这张牌描述你此刻最真实的状态与能量',
  future: '这张牌指向近期可能展开的方向与趋势',
  situation: '这张牌勾勒当前处境的全貌',
  challenge: '这张牌点出主要阻力或需要面对的课题',
  support: '这张牌显示可用的资源、助力与内在力量',
  advice: '这张牌给出可执行的行动建议与调整方向',
  outcome: '这张牌预示若维持现状可能抵达的结果',
  crossing: '这张牌代表与核心议题交叉、冲突或催化因素',
  foundation: '这张牌揭示潜意识基础与深层动因',
  goal: '这张牌反映你的目标、动机与真正渴望',
  self: '这张牌映照你的态度、角色与自我认知',
  environment: '这张牌描述外部环境与他人的影响',
  hope: '这张牌呈现你的期待、恐惧与内心愿景',
  result: '这张牌总结整个牌阵的综合走向',
  energy: '这张牌描述今日主导你的能量基调',
  guidance: '这张牌给出今日适合采取的行动指引',
  blessing: '这张牌带来今日的祝福与幸运提示',
};

const ELEMENT_THEMES = {
  fire: '行动、热情与创造力',
  water: '情感、关系与直觉',
  air: '思考、沟通与抉择',
  earth: '物质、现实与稳定',
};

function getPositionHint(pos) {
  return POSITION_HINTS[pos.key] || `在「${pos.label}」位置上，此牌具有独特含义`;
}

function buildSynthesis(question, spread, drawnCards) {
  const cards = drawnCards.map(d => getCardById(d.cardId)).filter(Boolean);
  const reversedCount = drawnCards.filter(d => d.reversed).length;
  const majorCount = cards.filter(c => c.type === 'major').length;
  const elements = cards.map(c => c.element).filter(Boolean);
  const elementCounts = elements.reduce((acc, el) => {
    acc[el] = (acc[el] || 0) + 1;
    return acc;
  }, {});
  const dominant = Object.entries(elementCounts).sort((a, b) => b[1] - a[1])[0];

  const lines = ['\n—— 综合指引 ——'];

  if (majorCount >= Math.ceil(drawnCards.length / 2)) {
    lines.push('牌阵中出现较多大阿尔克那，此事具有较强命运性与转折意义，宜认真对待内在召唤。');
  }

  if (reversedCount === 0) {
    lines.push('全部牌均为正位，能量流动较为顺畅，适合主动推进与落实计划。');
  } else if (reversedCount === drawnCards.length) {
    lines.push('全部牌均为逆位，当前可能处于调整、延迟或内化阶段，先整理内在再行动更为稳妥。');
  } else if (reversedCount >= 2) {
    lines.push(`有 ${reversedCount} 张逆位牌，提示部分议题仍待疏通，不必急于求成。`);
  }

  if (dominant && dominant[1] >= 2) {
    lines.push(`牌面多次出现${ELEMENT_THEMES[dominant[0]] || dominant[0]}主题，这很可能是本次解读的关键线索。`);
  }

  if (question) {
    lines.push(`结合你的问题「${question}」，建议把每张牌在对应位置上的含义串联起来，观察从${spread.positions[0]?.label || '起点'}到${spread.positions[spread.positions.length - 1]?.label || '终点'}的演变。`);
  } else if (spread.id === 'daily') {
    lines.push('今日运势的关键，在于把「能量—行动—祝福」三步连贯起来，温柔而坚定地度过这一天。');
  } else {
    lines.push('请把各位置的牌义串联成一条故事线，你会更容易看见全貌。');
  }

  lines.push('牌面是镜子而非判决，最终选择权始终在你手中。愿Hello Kitty的粉色能量陪伴你，温柔而勇敢地向前。');
  return lines.join('\n');
}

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
      `${getPositionHint(pos)}\n` +
      `关键词：${keywords.join('、')}\n` +
      `${meaning}\n`
    );
  });

  parts.push(buildSynthesis(question, spread, drawnCards));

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
