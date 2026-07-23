/** Spread configurations */

const SPREADS = [
  {
    id: 'single',
    name: '单张快抽',
    nameEN: 'Single Card',
    cardCount: 1,
    icon: '🃏',
    tag: '快速',
    description: '每日一牌、快问快答',
    positions: [{ label: '核心指引', key: 'core' }],
    skipQuestion: true,
  },
  {
    id: 'three',
    name: '三张牌阵',
    nameEN: 'Three Card',
    cardCount: 3,
    icon: '🃏🃏🃏',
    tag: '经典',
    description: '过去 · 现在 · 未来',
    positions: [
      { label: '过去', key: 'past' },
      { label: '现在', key: 'present' },
      { label: '未来', key: 'future' },
    ],
  },
  {
    id: 'four',
    name: '四张牌阵',
    nameEN: 'Four Card',
    cardCount: 4,
    icon: '🃏🃏🃏🃏',
    tag: '深入',
    description: '现状 · 挑战 · 建议 · 结果',
    positions: [
      { label: '现状', key: 'situation' },
      { label: '挑战', key: 'challenge' },
      { label: '建议', key: 'advice' },
      { label: '结果', key: 'outcome' },
    ],
  },
  {
    id: 'five',
    name: '五张牌阵',
    nameEN: 'Five Card',
    cardCount: 5,
    icon: '🃏🃏🃏🃏🃏',
    tag: '全面',
    description: '核心 · 阻碍 · 助力 · 建议 · 展望',
    positions: [
      { label: '核心', key: 'core' },
      { label: '阻碍', key: 'obstacle' },
      { label: '助力', key: 'support' },
      { label: '建议', key: 'advice' },
      { label: '展望', key: 'outlook' },
    ],
  },
  {
    id: 'celtic',
    name: '凯尔特十字',
    nameEN: 'Celtic Cross',
    cardCount: 10,
    icon: '✦',
    tag: '进阶',
    advanced: true,
    description: '深度综合解读',
    positions: [
      { label: '核心', key: 'core' },
      { label: '交叉', key: 'crossing' },
      { label: '基础', key: 'foundation' },
      { label: '过去', key: 'past' },
      { label: '目标', key: 'goal' },
      { label: '未来', key: 'future' },
      { label: '自我', key: 'self' },
      { label: '环境', key: 'environment' },
      { label: '希望', key: 'hope' },
      { label: '结果', key: 'result' },
    ],
  },
];

const DAILY_FORTUNE_SPREAD = {
  id: 'daily',
  name: '今日运势',
  nameEN: 'Daily Fortune',
  cardCount: 3,
  icon: '🌟',
  description: '今日能量 · 指引 · 祝福',
  positions: [
    { label: '今日能量', key: 'energy' },
    { label: '行动指引', key: 'guidance' },
    { label: '幸运祝福', key: 'blessing' },
  ],
};

const EXAMPLE_QUESTIONS = [
  { emoji: '💕', label: '感情发展', text: '我的感情关系近期会如何发展？' },
  { emoji: '💰', label: '财运状况', text: '我近期的财运趋势如何？' },
  { emoji: '💼', label: '事业抉择', text: '我应该如何做出这个事业抉择？' },
  { emoji: '🌱', label: '个人成长', text: '我在个人成长方面需要注意什么？' },
];

const BLESSINGS = [
  '愿Kitty的蝴蝶结为你带来好运，今天也要元气满满哦～',
  '星星已经在为你闪烁，相信美好的事情即将发生。',
  '像Hello Kitty一样保持纯真与勇气，你会找到属于自己的答案。',
  '今日宇宙能量温柔包裹着你，放轻松，一切都会好起来的。',
  '你的直觉是最可靠的向导，跟随内心的声音前行吧。',
  '每一张牌都是宇宙给你的小礼物，珍惜当下的每一刻。',
  '粉色能量正在环绕你，今天适合对自己温柔一点。',
  '命运之轮正在转向对你有利的方向，保持信心。',
];

function getSpreadById(id) {
  if (id === 'daily') return DAILY_FORTUNE_SPREAD;
  return SPREADS.find(s => s.id === id) || null;
}

function getRandomBlessing() {
  return BLESSINGS[Math.floor(Math.random() * BLESSINGS.length)];
}
