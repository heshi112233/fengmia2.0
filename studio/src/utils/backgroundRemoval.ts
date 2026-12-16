export interface RemovalProgress {
  stage: 'loading' | 'processing' | 'done' | 'error';
  message: string;
  percent: number;
}

/**
 * 本地浏览器端 AI 自动人像抠图（基于 @imgly/background-removal，懒加载）
 */
export async function runLocalBackgroundRemoval(
  imageUrl: string,
  onProgress?: (p: RemovalProgress) => void
): Promise<string> {
  onProgress?.({
    stage: 'loading',
    message: '正在初始化本地抠图引擎（首次需拉取轻量 WASM 模型）...',
    percent: 12,
  });

  const { removeBackground } = await import('@imgly/background-removal');

  onProgress?.({
    stage: 'processing',
    message: '正在精细分离人物轮廓...',
    percent: 45,
  });

  const blob = await removeBackground(imageUrl, {
    progress: (key: string, current: number, total: number) => {
      if (total > 0) {
        const ratio = Math.min(1, current / total);
        const pct = key.includes('fetch')
          ? Math.round(12 + ratio * 48)
          : Math.round(60 + ratio * 38);
        onProgress?.({
          stage: 'processing',
          message: key.includes('fetch')
            ? `加载本地抠图模型中 ${Math.round(ratio * 100)}%`
            : `AI 分离人像与背景中 ${Math.round(ratio * 100)}%`,
          percent: pct,
        });
      }
    },
  });

  onProgress?.({
    stage: 'done',
    message: '抠图完成！',
    percent: 100,
  });

  return URL.createObjectURL(blob);
}

/**
 * 生成一个内置示例人物透明图（SVG 转 DataURL），让用户在尚未上传照片时也能直观预览所有 12 套排版效果
 */
let cachedDemoAvatarUrl: string | null = null;

export function getDemoPresenterPlaceholder(): string {
  if (cachedDemoAvatarUrl) return cachedDemoAvatarUrl;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 760">
  <defs>
    <linearGradient id="shirt" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="100%" stop-color="#dbe3f0"/>
    </linearGradient>
    <linearGradient id="skin" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffe0c8"/>
      <stop offset="100%" stop-color="#f2bfa0"/>
    </linearGradient>
    <linearGradient id="hair" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1c1917"/>
      <stop offset="100%" stop-color="#3f3f46"/>
    </linearGradient>
  </defs>
  <!-- 头发后层 -->
  <path d="M210 190 C190 270 185 380 205 460 L395 460 C415 380 410 270 390 190 C370 110 230 110 210 190 Z" fill="url(#hair)"/>
  <!-- 白衬衫西装领肩部 -->
  <path d="M90 760 C105 560 155 470 245 450 L355 450 C445 470 495 560 510 760 Z" fill="url(#shirt)"/>
  <path d="M250 450 L300 565 L350 450" fill="none" stroke="#94a3b8" stroke-width="5"/>
  <!-- 颈部 -->
  <rect x="266" y="365" width="68" height="95" rx="28" fill="url(#skin)"/>
  <!-- 脸部轮廓 -->
  <ellipse cx="300" cy="260" rx="84" ry="104" fill="url(#skin)"/>
  <!-- 头发前刘海 -->
  <path d="M212 245 C215 160 265 132 318 140 C370 148 390 195 388 245 C372 195 342 178 300 185 C258 192 228 210 212 245 Z" fill="url(#hair)"/>
  <!-- 五官微笑 -->
  <circle cx="268" cy="258" r="7" fill="#18181b"/>
  <circle cx="332" cy="258" r="7" fill="#18181b"/>
  <path d="M254 240 Q268 232 282 240" fill="none" stroke="#18181b" stroke-width="4" stroke-linecap="round"/>
  <path d="M318 240 Q332 232 346 240" fill="none" stroke="#18181b" stroke-width="4" stroke-linecap="round"/>
  <path d="M278 304 Q300 322 322 304" fill="none" stroke="#be123c" stroke-width="4.5" stroke-linecap="round"/>
  <!-- 标志性指点手势 -->
  <path d="M180 650 C165 570 175 505 200 490 C215 480 226 500 222 545 L245 560 C252 585 240 620 220 655 Z" fill="url(#skin)" stroke="#e2a684" stroke-width="3"/>
  <path d="M420 650 C435 570 425 505 400 490 C385 480 374 500 378 545 L355 560 C348 585 360 620 380 655 Z" fill="url(#skin)" stroke="#e2a684" stroke-width="3"/>
  <!-- 领口微麦 -->
  <rect x="291" y="542" width="18" height="26" rx="5" fill="#18181b"/>
  <circle cx="300" cy="548" r="3" fill="#22c55e"/>
</svg>`;

  cachedDemoAvatarUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  return cachedDemoAvatarUrl;
}
