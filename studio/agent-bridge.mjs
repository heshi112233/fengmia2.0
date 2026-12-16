import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.env.HESHI_BRIDGE_PORT || 5189);
const HOST = '127.0.0.1';

let latestSnapshot = {
  connected: false,
  lastHeartbeatAt: 0,
  appName: '鹤诗的封面制作工坊',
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
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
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

function dispatchToBrowser(command, timeoutMs = 15000) {
  if (!isBrowserOnline()) {
    return Promise.reject(
      new Error('工作台网页未连接 AI 接管网关。请先在工作台顶部点击「AI 接管」并开启桥接开关。')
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

      // 补发积压队列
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

    // 3. 浏览器端上报状态与心跳（同时顺带拉取备用队列）
    if (req.method === 'POST' && pathname === '/api/bridge/state') {
      const body = await readJsonBody(req);
      latestSnapshot = {
        ...latestSnapshot,
        connected: true,
        lastHeartbeatAt: Date.now(),
        state: body.state ?? latestSnapshot.state,
        bounds: body.bounds ?? latestSnapshot.bounds,
        templates: body.templates ?? latestSnapshot.templates,
      };
      const commands = pendingQueue.splice(0, pendingQueue.length);
      sendJson(res, 200, { ok: true, commands });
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

    // 5. 外部 AI 查询当前工作台完整状态
    if (req.method === 'GET' && pathname === '/api/state') {
      sendJson(res, 200, {
        ok: true,
        browserOnline: isBrowserOnline(),
        lastHeartbeatAt: latestSnapshot.lastHeartbeatAt,
        state: latestSnapshot.state,
        bounds: latestSnapshot.bounds,
        templates: latestSnapshot.templates,
      });
      return;
    }

    // 6. 外部 AI 下发操控指令
    if (req.method === 'POST' && pathname === '/api/command') {
      const cmd = await readJsonBody(req);
      if (!cmd || !cmd.type) {
        sendJson(res, 400, { ok: false, error: '缺少 command.type 字段' });
        return;
      }

      // 特殊增强：支持从本地磁盘读取图片路径转为 DataURL 发给浏览器
      if (cmd.type === 'SET_IMAGE' && cmd.payload?.localPath && !cmd.payload?.url) {
        const dataUrl = localFileToDataUrl(String(cmd.payload.localPath));
        cmd.payload = { ...cmd.payload, url: dataUrl };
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

    // 7. 外部 AI 导出成品图（可直接保存本地磁盘或返回 Base64）
    if (req.method === 'POST' && pathname === '/api/export') {
      const body = await readJsonBody(req);
      const result = await dispatchToBrowser({
        type: 'EXPORT_IMAGE',
        source: body.source || 'HTTP_API',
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
  console.log(`  - 状态查询: GET  http://${HOST}:${PORT}/api/state`);
  console.log(`  - 指令操控: POST http://${HOST}:${PORT}/api/command`);
  console.log(`  - 导出图片: POST http://${HOST}:${PORT}/api/export`);
});
