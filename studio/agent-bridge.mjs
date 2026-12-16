import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const PORT = Number(process.env.HESHI_BRIDGE_PORT || 5189);
const HOST = '127.0.0.1';

function getHostHardware() {
  const cpus = os.cpus() || [];
  return {
    platform: process.platform,
    arch: process.arch,
    cpuModel: cpus[0]?.model || 'Unknown CPU',
    cpuCores: cpus.length || 1,
    totalMemGb: Math.round((os.totalmem() / (1024 * 1024 * 1024)) * 10) / 10,
  };
}

let latestSnapshot = {
  connected: false,
  lastHeartbeatAt: 0,
  appName: '鹤诗的封面制作工坊',
  takeoverCode: '',
  requireCode: true,
  computeMode: 'cloud-first',
  browserHardware: null,
  currentTemplatePrompt: null,
  activeAgentName: '',
  activeAgentAt: 0,
  state: null,
  bounds: [],
  templates: [],
};

const sseClients = new Set();
const pendingQueue = [];
const pendingWaiters = new Map();

function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization, X-Takeover-Code'
  );
}

function sendJson(res, status, data) {
  setCorsHeaders(res);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 40 * 1024 * 1024) {
        reject(new Error('请求体超过 40MB 上限'));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch (err) {
        reject(new Error('JSON 解析失败: ' + err.message));
      }
    });
    req.on('error', reject);
  });
}

function isBrowserOnline() {
  return Date.now() - latestSnapshot.lastHeartbeatAt < 10000;
}

function getComputePolicyText(mode) {
  if (mode === 'cloud-first') {
    return '当前策略：桌面端 AI 云端算力为主（cloud-first）。请优先由云端大模型直接精炼双行标题、英文微标与卡片，并优先调用云端图像算力生成大片底图(ai-bg)/整图(ai-full)或云端人像抠图(subject-cutout)后注入工坊，释放本机浏览器算力。';
  }
  return '当前策略：本地浏览器渲染为主（local-first）。优先利用工坊程序化商业底图与本地浏览器 WASM 自动人像抠图完成制作。';
}

function verifyTakeoverCode(req, urlObj, body = {}) {
  if (!latestSnapshot.requireCode || !latestSnapshot.takeoverCode) {
    return true;
  }
  const supplied =
    req.headers['x-takeover-code'] ||
    urlObj.searchParams.get('code') ||
    body?.code ||
    '';
  return (
    String(supplied).trim().toUpperCase() ===
    String(latestSnapshot.takeoverCode).trim().toUpperCase()
  );
}

function dispatchToBrowser(command, timeoutMs = 15000) {
  if (!isBrowserOnline()) {
    return Promise.reject(
      new Error('工作台网页未连接 AI 接管网关。请先在工作台顶部点击「AI接管」并开启桥接开关。')
    );
  }
  const id = `cmd_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const fullCmd = { ...command, id };

  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pendingWaiters.delete(id);
      reject(new Error('等待工作台执行超时（15s）'));
    }, timeoutMs);

    pendingWaiters.set(id, { resolve, reject, timer });

    if (sseClients.size > 0) {
      const payload = `event: command\ndata: ${JSON.stringify(fullCmd)}\n\n`;
      for (const client of sseClients) {
        try {
          client.write(payload);
        } catch {
          sseClients.delete(client);
        }
      }
    } else {
      pendingQueue.push(fullCmd);
    }
  });
}

function localFileToDataUrl(filePath) {
  const abs = path.resolve(filePath);
  if (!fs.existsSync(abs)) {
    throw new Error(`本地文件不存在: ${abs}`);
  }
  const ext = path.extname(abs).toLowerCase();
  const mimeMap = {
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
  };
  const mime = mimeMap[ext] || 'image/png';
  const buf = fs.readFileSync(abs);
  return `data:${mime};base64,${buf.toString('base64')}`;
}

async function remoteUrlToDataUrl(remoteUrl) {
  const res = await fetch(remoteUrl);
  if (!res.ok) {
    throw new Error(`下载远端图片失败: HTTP ${res.status}`);
  }
  const ct = (res.headers.get('content-type') || 'image/png').split(';')[0].trim();
  const arrBuf = await res.arrayBuffer();
  const buf = Buffer.from(arrBuf);
  return `data:${ct};base64,${buf.toString('base64')}`;
}

function saveDataUrlToFile(dataUrl, savePath) {
  const match = /^data:([^;]+);base64,(.+)$/.exec(dataUrl);
  if (!match) {
    throw new Error('导出结果不是有效的 Base64 DataURL');
  }
  const abs = path.resolve(savePath);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  const buf = Buffer.from(match[2], 'base64');
  fs.writeFileSync(abs, buf);
  return { savePath: abs, bytes: buf.length };
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    setCorsHeaders(res);
    res.writeHead(204);
    res.end();
    return;
  }

  const urlObj = new URL(req.url || '/', `http://${HOST}:${PORT}`);
  const pathname = urlObj.pathname;

  try {
    // 1. 健康检查
    if (req.method === 'GET' && pathname === '/api/health') {
      sendJson(res, 200, {
        ok: true,
        bridgePort: PORT,
        browserOnline: isBrowserOnline(),
        requireCode: latestSnapshot.requireCode,
        computeMode: latestSnapshot.computeMode,
        hardware: {
          host: getHostHardware(),
          browser: latestSnapshot.browserHardware,
        },
        activeAgentName:
          Date.now() - latestSnapshot.activeAgentAt < 10 * 60 * 1000
            ? latestSnapshot.activeAgentName
            : '',
        sseClients: sseClients.size,
      });
      return;
    }

    // 2. 浏览器端建立 SSE 接收指令
    if (req.method === 'GET' && pathname === '/api/bridge/events') {
      setCorsHeaders(res);
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      });
      res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);
      sseClients.add(res);
      latestSnapshot.lastHeartbeatAt = Date.now();
      latestSnapshot.connected = true;

      while (pendingQueue.length > 0) {
        const nextCmd = pendingQueue.shift();
        res.write(`event: command\ndata: ${JSON.stringify(nextCmd)}\n\n`);
      }

      const pingTimer = setInterval(() => {
        try {
          res.write(`: ping\n\n`);
        } catch {
          clearInterval(pingTimer);
        }
      }, 15000);

      req.on('close', () => {
        clearInterval(pingTimer);
        sseClients.delete(res);
      });
      return;
    }

    // 3. 浏览器端上报状态、动态口令与云端提示词骨架
    if (req.method === 'POST' && pathname === '/api/bridge/state') {
      const body = await readJsonBody(req);
      latestSnapshot = {
        ...latestSnapshot,
        connected: true,
        lastHeartbeatAt: Date.now(),
        takeoverCode:
          body.takeoverCode !== undefined
            ? String(body.takeoverCode)
            : latestSnapshot.takeoverCode,
        requireCode:
          body.requireCode !== undefined
            ? Boolean(body.requireCode)
            : latestSnapshot.requireCode,
        computeMode:
          body.computeMode !== undefined
            ? String(body.computeMode)
            : latestSnapshot.computeMode,
        browserHardware:
          body.browserHardware !== undefined
            ? body.browserHardware
            : latestSnapshot.browserHardware,
        currentTemplatePrompt:
          body.currentTemplatePrompt !== undefined
            ? body.currentTemplatePrompt
            : latestSnapshot.currentTemplatePrompt,
        state: body.state ?? latestSnapshot.state,
        bounds: body.bounds ?? latestSnapshot.bounds,
        templates: body.templates ?? latestSnapshot.templates,
      };
      const commands = pendingQueue.splice(0, pendingQueue.length);
      sendJson(res, 200, {
        ok: true,
        commands,
        activeAgentName:
          Date.now() - latestSnapshot.activeAgentAt < 10 * 60 * 1000
            ? latestSnapshot.activeAgentName
            : '',
      });
      return;
    }

    // 4. 浏览器端回传命令执行结果
    if (req.method === 'POST' && pathname === '/api/bridge/result') {
      const body = await readJsonBody(req);
      const waiter = pendingWaiters.get(body.id);
      if (waiter) {
        clearTimeout(waiter.timer);
        pendingWaiters.delete(body.id);
        if (body.ok) {
          if (body.state || body.bounds) {
            latestSnapshot.state = body.state ?? latestSnapshot.state;
            latestSnapshot.bounds = body.bounds ?? latestSnapshot.bounds;
            latestSnapshot.lastHeartbeatAt = Date.now();
          }
          waiter.resolve(body);
        } else {
          waiter.reject(new Error(body.error || '工作台执行失败'));
        }
      }
      sendJson(res, 200, { ok: true });
      return;
    }

    // 5. 外部 AI 握手接入（校验口令并返回算力策略与当前云端生图提示词骨架）
    if (req.method === 'POST' && pathname === '/api/handshake') {
      const body = await readJsonBody(req);
      if (!verifyTakeoverCode(req, urlObj, body)) {
        sendJson(res, 401, {
          ok: false,
          error: '接管口令无效或已刷新，请在工作台重新复制最新接管口令。',
        });
        return;
      }

      const agentName = String(body.agentName || body.source || '桌面AI模型').slice(0, 32);
      latestSnapshot.activeAgentName = agentName;
      latestSnapshot.activeAgentAt = Date.now();

      if (isBrowserOnline()) {
        try {
          await dispatchToBrowser(
            {
              type: 'HANDSHAKE',
              source: agentName,
              payload: { agentName, computeMode: latestSnapshot.computeMode },
            },
            5000
          );
        } catch {
          // 忽略通知失败
        }
      }

      sendJson(res, 200, {
        ok: true,
        message: `握手成功！${agentName} 已接管「鹤诗的封面制作工坊」`,
        browserOnline: isBrowserOnline(),
        activeAgentName: agentName,
        computeMode: latestSnapshot.computeMode,
        computePolicy: getComputePolicyText(latestSnapshot.computeMode),
        hardware: {
          host: getHostHardware(),
          browser: latestSnapshot.browserHardware,
        },
        currentTemplatePrompt: latestSnapshot.currentTemplatePrompt,
        state: latestSnapshot.state,
        bounds: latestSnapshot.bounds,
        templates: latestSnapshot.templates,
      });
      return;
    }

    // 6. 外部 AI 查询当前工作台完整状态
    if (req.method === 'GET' && pathname === '/api/state') {
      if (!verifyTakeoverCode(req, urlObj)) {
        sendJson(res, 401, {
          ok: false,
          error: '接管口令无效或已刷新，请在工作台重新复制最新接管口令。',
        });
        return;
      }
      sendJson(res, 200, {
        ok: true,
        browserOnline: isBrowserOnline(),
        lastHeartbeatAt: latestSnapshot.lastHeartbeatAt,
        computeMode: latestSnapshot.computeMode,
        computePolicy: getComputePolicyText(latestSnapshot.computeMode),
        hardware: {
          host: getHostHardware(),
          browser: latestSnapshot.browserHardware,
        },
        currentTemplatePrompt: latestSnapshot.currentTemplatePrompt,
        state: latestSnapshot.state,
        bounds: latestSnapshot.bounds,
        templates: latestSnapshot.templates,
      });
      return;
    }

    // 7. 外部 AI 下发操控指令（支持 localPath 与 remoteUrl 自动代拉防跨域）
    if (req.method === 'POST' && pathname === '/api/command') {
      const cmd = await readJsonBody(req);
      if (!verifyTakeoverCode(req, urlObj, cmd)) {
        sendJson(res, 401, {
          ok: false,
          error: '接管口令无效或已刷新，请在工作台重新复制最新接管口令。',
        });
        return;
      }
      if (!cmd || !cmd.type) {
        sendJson(res, 400, { ok: false, error: '缺少 command.type 字段' });
        return;
      }

      if (cmd.source) {
        latestSnapshot.activeAgentName = String(cmd.source).slice(0, 32);
        latestSnapshot.activeAgentAt = Date.now();
      }

      if (cmd.type === 'SET_IMAGE' && !cmd.payload?.url) {
        if (cmd.payload?.localPath) {
          const dataUrl = localFileToDataUrl(String(cmd.payload.localPath));
          cmd.payload = { ...cmd.payload, url: dataUrl };
        } else if (cmd.payload?.remoteUrl) {
          const dataUrl = await remoteUrlToDataUrl(String(cmd.payload.remoteUrl));
          cmd.payload = { ...cmd.payload, url: dataUrl };
        }
      }

      const result = await dispatchToBrowser(cmd);
      sendJson(res, 200, {
        ok: true,
        result: result.result ?? null,
        state: result.state ?? latestSnapshot.state,
        bounds: result.bounds ?? latestSnapshot.bounds,
      });
      return;
    }

    // 8. 外部 AI 导出成品图
    if (req.method === 'POST' && pathname === '/api/export') {
      const body = await readJsonBody(req);
      if (!verifyTakeoverCode(req, urlObj, body)) {
        sendJson(res, 401, {
          ok: false,
          error: '接管口令无效或已刷新，请在工作台重新复制最新接管口令。',
        });
        return;
      }
      const result = await dispatchToBrowser({
        type: 'EXPORT_IMAGE',
        source: body.source || latestSnapshot.activeAgentName || 'HTTP_API',
        payload: {
          aspectRatio: body.aspectRatio,
          format: body.format || 'png',
        },
      });
      const dataUrl = result.result?.dataUrl;
      let saved = null;
      if (body.savePath && dataUrl) {
        saved = saveDataUrlToFile(dataUrl, String(body.savePath));
      }
      sendJson(res, 200, {
        ok: true,
        aspectRatio: result.result?.aspectRatio,
        format: result.result?.format,
        saved,
        dataUrl: body.omitDataUrl ? undefined : dataUrl,
      });
      return;
    }

    sendJson(res, 404, { ok: false, error: '未找到接口路径: ' + pathname });
  } catch (err) {
    sendJson(res, 500, {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    });
  }
});

server.listen(PORT, HOST, () => {
  console.log(
    `[鹤诗的封面制作工坊 · AI接管网关] 已启动于 http://${HOST}:${PORT}`
  );
  console.log(`  - 默认算力策略: ${latestSnapshot.computeMode} (桌面端 AI 云端算力为主)`);
  console.log(`  - 握手验证: POST http://${HOST}:${PORT}/api/handshake`);
  console.log(`  - 状态查询: GET  http://${HOST}:${PORT}/api/state`);
  console.log(`  - 指令操控: POST http://${HOST}:${PORT}/api/command`);
  console.log(`  - 导出图片: POST http://${HOST}:${PORT}/api/export`);
});
