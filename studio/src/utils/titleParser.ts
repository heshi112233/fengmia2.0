import { TemplateId } from '../types/cover';

export interface ParsedTitleResult {
  line1: string;
  line2: string;
  highlightWords: string;
  enSubtitle: string;
  badgeText: string;
  recommendedTemplate: TemplateId;
}

const PHRASE_DICT: Array<[RegExp, string]> = [
  [/国债|债务|赤字/, 'GLOBAL SOVEREIGN DEBT CRISIS'],
  [/财富自由|赚钱|薪资|收入/, 'THE SECRET TO WEALTH'],
  [/万达|王健林|地产|老赖/, 'THE REAL ESTATE GIANT CRISIS'],
  [/英伟达|黄仁勋|芯片|算力|GPU/, 'INSIDE THE AI CHIP EMPIRE'],
  [/华为|鸿蒙|智驾/, 'THE TECH GIANT BREAKTHROUGH'],
  [/字节|抖音|红果|短剧/, 'BYTEDANCE NEW STRATEGY'],
  [/马斯克|SpaceX|火箭|太空/, 'ELON MUSK CAPITAL GAME'],
  [/特朗普|关税|美国政府|美联储/, 'US POLICY & GLOBAL MARKET'],
  [/AI|大模型|Deepseek|Openclaw|编程|Vibe/i, 'THE NEXT AI REVOLUTION'],
  [/黄金|白银|大宗/, 'GOLD & MARKET VOLATILITY'],
  [/股票|韩股|日元|崩盘|金融危机|暴雷/, 'GLOBAL FINANCIAL SHOCKWAVE'],
  [/能源|石油|霍尔木兹|委内瑞拉|电力/, 'GLOBAL ENERGY & POWER BATTLE'],
  [/机器人|无人驾驶|自动驾驶|折叠屏/, 'FUTURE HARDWARE & ROBOTICS'],
  [/药价|药神|医疗|拍片/, 'BEHIND HEALTHCARE PRICING'],
  [/星巴克|老乡鸡|亚朵|外卖|二手车|消费/, 'CHINA CONSUMER BRAND WARS'],
  [/隧道|海底|工程|发布会|南极|米兰/, 'ON-SITE EXCLUSIVE REPORT'],
  [/对话|CEO|创始人|老板/, 'EXCLUSIVE FOUNDER INTERVIEW'],
  [/世界杯|球星|赌球|体育/, 'THE BUSINESS OF SPORTS'],
];

const TEMPLATE_RULES: Array<[RegExp, TemplateId]> = [
  [/探秘|地下|海底|隧道|发布会|冬奥|南极|古堡|现场|体验/, 'T11'],
  [/对话|CEO|创始人|百亿企业|公开课|真财实学/, 'T12'],
  [/老赖|踢馆|赌球|二手车|虾胡闹|翻车|黑幕/, 'T07'],
  [/暴雷|崩盘|崩了|抽风|金融危机|卡脖子|暴涨|关税|违法/, 'T04'],
  [/AI|Deepseek|Vibe|鸿蒙|机器人|芯片|折叠屏|小度|拍片|大模型/i, 'T05'],
  [/万达|王健林|英伟达|黄仁勋|马斯克|特朗普|梁文锋|翻盘|大豆谈判/, 'T02'],
  [/牌桌|混战|大乱斗|短剧|婚前协议|私募|球星/, 'T03'],
  [/神秘园区|收购|药神|反垄断|大火|永不破产|资本战争/, 'T06'],
  [/星巴克|老乡鸡|亚朵|卖生态|卖硬件|车圈|智驾/, 'T10'],
  [/猫|罚单|红果|上头|抽奖|金条|旧手机|野兽|打折/, 'T09'],
  [/财富自由|算力县城|免税|洗衣粉|GDP|世界杯|隐藏黑马/, 'T08'],
  [/国债|政府|全球经济|能源|火箭|太空|沙特|委内瑞拉/, 'T01'],
];

const HOT_KEYWORDS = [
  '国债危机',
  '财富自由',
  '怎么样了',
  '卡脖子',
  '神秘园区',
  '资本局',
  '资本游戏',
  '大乱斗',
  '暴雷',
  '崩了',
  '老赖',
  '踢馆',
  '卖身',
  '基建狂魔',
  '算力县城',
  '双标',
  '骗人',
  '疯了吧',
  '大饼',
  '35亿',
  '1500亿',
  '500亿',
  '600亿',
];

export function parseTitleSmart(rawInput: string): ParsedTitleResult {
  const cleaned = rawInput
    .replace(/#[^\s#]+/g, '')
    .replace(/【[^】]+】/g, '')
    .replace(/^(今天我们来聊聊|一口气了解|一个视频讲清楚|深度揭秘|揭秘)[，,：:\s]*/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  // 匹配推荐模板
  let recommendedTemplate: TemplateId = 'T01';
  for (const [regex, tpl] of TEMPLATE_RULES) {
    if (regex.test(rawInput)) {
      recommendedTemplate = tpl;
      break;
    }
  }

  // 生成英文微副标
  let enSubtitle = 'DEEP DIVE INTO BUSINESS & FINANCE';
  for (const [regex, en] of PHRASE_DICT) {
    if (regex.test(rawInput)) {
      enSubtitle = en;
      break;
    }
  }

  // 提取追问/尾部子句作为胶囊提示
  let mainPart = cleaned;
  let badgeText = '深度拆解';
  const segments = cleaned
    .split(/[|｜，,。.！!？?]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (segments.length >= 2) {
    // 取前一段或最有冲击力的一段为主标题，另一段放胶囊
    const first = segments[0];
    const second = segments[1];
    if (first.length <= 10 && second.length <= 10) {
      mainPart = first;
      badgeText = second + (/[?？]$/.test(cleaned) ? '?' : '');
    } else {
      mainPart = first.length <= second.length ? first : second;
      badgeText = (first.length <= second.length ? second : first).slice(0, 10);
    }
  } else if (segments.length === 1) {
    mainPart = segments[0];
  }

  // 保留尾部情绪符号
  const tailPunctMatch = rawInput.trim().match(/([?？!！]{1,3}|…|\.{3})$/);
  const tailPunct = tailPunctMatch
    ? tailPunctMatch[1].replace(/？/g, '?').replace(/！/g, '!')
    : '';

  // 将主标题拆分为上行（引子）+ 下行（核心爆点）
  const plain = mainPart.replace(/[?？!！…\.]+$/g, '').trim();
  let line1 = '';
  let line2 = '';

  if (plain.length <= 4) {
    line1 = '深度解析';
    line2 = plain + tailPunct;
  } else if (plain.length <= 7) {
    const splitAt = Math.max(2, Math.floor(plain.length * 0.42));
    line1 = plain.slice(0, splitAt);
    line2 = plain.slice(splitAt) + tailPunct;
  } else if (plain.length <= 12) {
    const splitAt = Math.ceil(plain.length * 0.45);
    line1 = plain.slice(0, splitAt);
    line2 = plain.slice(splitAt) + tailPunct;
  } else {
    // 过长时自动浓缩为前10字
    const short = plain.slice(0, 10);
    line1 = short.slice(0, 4);
    line2 = short.slice(4) + (tailPunct || '?!');
  }

  // 识别高亮关键词
  let highlightWords = line2.replace(/[?？!！…\.]+$/g, '');
  for (const kw of HOT_KEYWORDS) {
    if (line1.includes(kw) || line2.includes(kw)) {
      highlightWords = kw;
      break;
    }
  }
  // 如果含数字金额，优先高亮数字
  const numMatch = (line1 + ' ' + line2).match(/\d+(?:\.\d+)?[亿万倍%元美]?/);
  if (numMatch && numMatch[0].length >= 2) {
    highlightWords = numMatch[0];
  }

  return {
    line1,
    line2,
    highlightWords,
    enSubtitle,
    badgeText,
    recommendedTemplate,
  };
}
