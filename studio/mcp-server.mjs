import readline from 'node:readline';

const BRIDGE_URL = (process.env.HESHI_BRIDGE_URL || 'http://127.0.0.1:5189').replace(/\/+$/, '');
const TAKEOVER_CODE = (process.env.HESHI_TAKEOVER_CODE || '').trim();

const TOOLS = [
  {
    name: 'heshi_get_studio_state',
    description:
      '获取「鹤诗的封面制作工坊」当前实时状态，包括画幅、模板、全部小标题/卡片/人物属性及其画布像素包围盒。',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'heshi_set_cover_content',
    description:
      '更新封面文案、模板（T01~T12）与画幅（3:4/16:9/4:3/9:16）。云端算力为主模式下，请优先由桌面端 AI 直接产出精炼 line1/line2/enSubtitle/badgeText，而非依赖 smartParse 机械截断。',
    inputSchema: {
      type: 'object',
      properties: {
        rawTitle: { type: 'string', description: '原始短视频标题（提供且 smartParse=true 时自动拆行配英文并推荐模板）' },
        smartParse: { type: 'boolean', description: '是否根据 rawTitle 自动拆行并推荐模板' },
        templateId: {
          type: 'string',
          enum: ['T01', 'T02', 'T03', 'T04', 'T05', 'T06', 'T07', 'T08', 'T09', 'T10', 'T11', 'T12'],
        },
        aspectRatio: { type: 'string', enum: ['3:4', '16:9', '4:3', '9:16'] },
        line1: { type: 'string' },
        line2: { type: 'string' },
        enSubtitle: { type: 'string' },
        badgeText: { type: 'string' },
        highlightWords: { type: 'string', description: '空格或逗号分隔的高亮变色词' },
        fontStyle: { type: 'string', enum: ['heavy-sans', 'brush', 'editorial-serif'] },
      },
    },
  },
  {
    name: 'heshi_adjust_element',
    description:
      '独立调节工作台中的任意一个小标题、胶囊、自由卡片或人物的位置偏移、缩放倍率、旋转角度或专属配色。',
    inputSchema: {
      type: 'object',
      required: ['layerId'],
      properties: {
        layerId: {
          type: 'string',
          description:
            '目标元素 ID：enSubtitle | line1 | line2 | badge | subject | secondary | card:<id>',
        },
        offsetX: { type: 'number' },
        offsetY: { type: 'number' },
        scale: { type: 'number' },
        rotate: { type: 'number' },
        text: { type: 'string' },
        subText: { type: 'string' },
        color: { type: 'string', description: '文字颜色 Hex（如 #FFE135）' },
        bgColor: { type: 'string', description: '胶囊或卡片背景色 Hex' },
        borderColor: { type: 'string', description: '胶囊或卡片边框色 Hex' },
        borderRadius: { type: 'number', description: '圆角像素' },
      },
    },
  },
  {
    name: 'heshi_manage_card',
    description: '向封面添加、修改或删除自由交互卡片（胶囊标签 / 便签卡片 / 数据卡片）。',
    inputSchema: {
      type: 'object',
      required: ['action'],
      properties: {
        action: { type: 'string', enum: ['add', 'update', 'remove'] },
        id: { type: 'string', description: 'update/remove 时必填卡片 ID' },
        text: { type: 'string' },
        subText: { type: 'string' },
        styleVariant: { type: 'string', enum: ['pill', 'note', 'stat'] },
        offsetX: { type: 'number' },
        offsetY: { type: 'number' },
        scale: { type: 'number' },
        rotate: { type: 'number' },
        bgColor: { type: 'string' },
        textColor: { type: 'string' },
        borderColor: { type: 'string' },
      },
    },
  },
  {
    name: 'heshi_load_local_image',
    description:
      '将云端生成的电影底图(ai-bg)、整图大片(ai-full)、云端抠好人像(subject-cutout)或本地图片注入工作台（支持 localPath 或 remoteUrl 自动转 Base64 防跨域），优先释放本机浏览器算力。',
    inputSchema: {
      type: 'object',
      required: ['target'],
      properties: {
        target: {
          type: 'string',
          enum: ['ai-bg', 'ai-full', 'subject-cutout', 'subject', 'secondary', 'background'],
        },
        localPath: { type: 'string', description: '本地图片绝对路径（与 remoteUrl 二选一）' },
        remoteUrl: { type: 'string', description: '云端生图返回的公网图片 URL（网关自动代下载）' },
        runCutout: {
          type: 'boolean',
          description: '仅当 target=subject 且未在云端抠图时才设为 true 触发本地抠图',
        },
      },
    },
  },
  {
    name: 'heshi_export_cover',
    description: '让工作台按指定画幅渲染无参考线高清封面并保存到本地文件。',
    inputSchema: {
      type: 'object',
      required: ['savePath'],
      properties: {
        aspectRatio: { type: 'string', enum: ['3:4', '16:9', '4:3', '9:16'] },
        format: { type: 'string', enum: ['png', 'jpeg'] },
        savePath: { type: 'string', description: '导出图片保存的本地绝对路径' },
      },
    },
  },
];

async function callBridge(pathname, method = 'GET', body) {
  const headers = { 'Content-Type': 'application/json' };
  if (TAKEOVER_CODE) {
    headers['X-Takeover-Code'] = TAKEOVER_CODE;
  }
  const res = await fetch(`${BRIDGE_URL}${pathname}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data;
}

async function handleToolCall(name, args = {}) {
  switch (name) {
    case 'heshi_get_studio_state':
      return await callBridge('/api/state', 'GET');
    case 'heshi_set_cover_content':
      return await callBridge('/api/command', 'POST', {
        type: 'SET_COVER',
        source: 'MCP_Agent',
        payload: args,
      });
    case 'heshi_adjust_element':
      return await callBridge('/api/command', 'POST', {
        type: 'ADJUST_ELEMENT',
        source: 'MCP_Agent',
        payload: args,
      });
    case 'heshi_manage_card': {
      const type =
        args.action === 'add'
          ? 'ADD_CARD'
          : args.action === 'update'
          ? 'UPDATE_CARD'
          : 'REMOVE_CARD';
      return await callBridge('/api/command', 'POST', {
        type,
        source: 'MCP_Agent',
        payload: args,
      });
    }
    case 'heshi_load_local_image':
      return await callBridge('/api/command', 'POST', {
        type: 'SET_IMAGE',
        source: 'MCP_Agent',
        payload: args,
      });
    case 'heshi_export_cover':
      return await callBridge('/api/export', 'POST', {
        ...args,
        source: 'MCP_Agent',
        omitDataUrl: true,
      });
    default:
      throw new Error(`未知工具: ${name}`);
  }
}

function writeMessage(msg) {
  process.stdout.write(JSON.stringify(msg) + '\n');
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });

rl.on('line', async (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let req;
  try {
    req = JSON.parse(trimmed);
  } catch {
    return;
  }

  const { id, method, params } = req;
  // Notification without id
  if (id === undefined || id === null) return;

  try {
    if (method === 'initialize') {
      writeMessage({
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: '2024-11-05',
          capabilities: { tools: {} },
          serverInfo: {
            name: 'heshi-cover-studio-mcp',
            version: '1.0.0',
          },
        },
      });
      return;
    }

    if (method === 'tools/list') {
      writeMessage({
        jsonrpc: '2.0',
        id,
        result: { tools: TOOLS },
      });
      return;
    }

    if (method === 'tools/call') {
      const toolName = params?.name;
      const toolArgs = params?.arguments || {};
      const out = await handleToolCall(toolName, toolArgs);
      writeMessage({
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(out, null, 2) }],
        },
      });
      return;
    }

    writeMessage({
      jsonrpc: '2.0',
      id,
      error: { code: -32601, message: `Method not found: ${method}` },
    });
  } catch (err) {
    writeMessage({
      jsonrpc: '2.0',
      id,
      result: {
        isError: true,
        content: [
          {
            type: 'text',
            text: `执行失败：${err instanceof Error ? err.message : String(err)}`,
          },
        ],
      },
    });
  }
});
