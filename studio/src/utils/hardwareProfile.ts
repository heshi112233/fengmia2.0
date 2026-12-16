export type HardwarePreference = 'auto' | 'gpu-fp16' | 'cpu-fp16' | 'cpu-quint8';

export interface ResolvedAccelConfig {
  device: 'gpu' | 'cpu';
  model: 'isnet' | 'isnet_fp16' | 'isnet_quint8';
  tierLabel: string;
  reason: string;
}

export interface HardwareProfile {
  gpuRenderer: string;
  hasWebGpu: boolean;
  isSoftwareRenderer: boolean;
  cpuCores: number;
  deviceMemoryGb: number | null;
  detectedAt: number;
  resolved: ResolvedAccelConfig;
}

const HARDWARE_PREF_KEY = 'heshi_studio_hardware_pref_v1';

export function loadHardwarePreference(): HardwarePreference {
  try {
    const val = localStorage.getItem(HARDWARE_PREF_KEY);
    if (
      val === 'auto' ||
      val === 'gpu-fp16' ||
      val === 'cpu-fp16' ||
      val === 'cpu-quint8'
    ) {
      return val;
    }
  } catch {
    // 忽略读取异常
  }
  return 'auto';
}

export function saveHardwarePreference(pref: HardwarePreference): void {
  try {
    localStorage.setItem(HARDWARE_PREF_KEY, pref);
  } catch {
    // 忽略存储异常
  }
}

function detectWebGlRenderer(): { renderer: string; isSoftware: boolean } {
  try {
    const canvas = document.createElement('canvas');
    const gl =
      (canvas.getContext('webgl2') as WebGLRenderingContext | null) ||
      (canvas.getContext('webgl') as WebGLRenderingContext | null) ||
      (canvas.getContext('experimental-webgl') as WebGLRenderingContext | null);
    if (!gl) {
      return { renderer: '未检测到 WebGL 硬件', isSoftware: true };
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const raw = ext
      ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '')
      : String(gl.getParameter(gl.RENDERER) || '');
    const cleaned = raw.trim() || '通用 GPU 渲染器';
    const isSoftware = /swiftshader|microsoft basic render|llvmpipe|software/i.test(
      cleaned
    );
    return { renderer: cleaned, isSoftware };
  } catch {
    return { renderer: '通用设备（无独立显卡信息）', isSoftware: true };
  }
}

async function detectWebGpuAdapter(): Promise<{
  hasWebGpu: boolean;
  adapterName: string;
}> {
  try {
    const nav = navigator as unknown as {
      gpu?: {
        requestAdapter?: () => Promise<{
          isFallbackAdapter?: boolean;
          info?: { description?: string; vendor?: string; device?: string };
        } | null>;
      };
    };
    if (!nav.gpu?.requestAdapter) {
      return { hasWebGpu: false, adapterName: '' };
    }
    const adapter = await nav.gpu.requestAdapter();
    if (!adapter || adapter.isFallbackAdapter) {
      return { hasWebGpu: false, adapterName: '' };
    }
    const desc =
      adapter.info?.description ||
      adapter.info?.device ||
      adapter.info?.vendor ||
      '';
    return { hasWebGpu: true, adapterName: desc.trim() };
  } catch {
    return { hasWebGpu: false, adapterName: '' };
  }
}

export function resolveAccelConfig(
  raw: {
    hasWebGpu: boolean;
    isSoftwareRenderer: boolean;
    cpuCores: number;
    deviceMemoryGb: number | null;
  },
  preference: HardwarePreference = 'auto'
): ResolvedAccelConfig {
  if (preference === 'gpu-fp16') {
    return {
      device: 'gpu',
      model: 'isnet_fp16',
      tierLabel: 'GPU · fp16',
      reason: '已手动指定 GPU WebGPU 硬件加速（异常时将自动回退 CPU）',
    };
  }
  if (preference === 'cpu-fp16') {
    return {
      device: 'cpu',
      model: 'isnet_fp16',
      tierLabel: 'CPU · fp16',
      reason: '已手动指定多核 CPU 均衡推理',
    };
  }
  if (preference === 'cpu-quint8') {
    return {
      device: 'cpu',
      model: 'isnet_quint8',
      tierLabel: 'CPU · quint8',
      reason: '已手动指定轻量量化模式（低内存高兼容）',
    };
  }

  // auto：完全依据当前运行设备动态搭配
  if (raw.hasWebGpu && !raw.isSoftwareRenderer) {
    return {
      device: 'gpu',
      model: 'isnet_fp16',
      tierLabel: 'GPU · fp16',
      reason: '检测到可用硬件 WebGPU，自动搭配 GPU 半精度加速',
    };
  }

  if (
    raw.cpuCores >= 6 &&
    (raw.deviceMemoryGb === null || raw.deviceMemoryGb >= 8)
  ) {
    return {
      device: 'cpu',
      model: 'isnet_fp16',
      tierLabel: 'CPU · fp16',
      reason: `未启用 WebGPU，依据 ${raw.cpuCores} 线程 CPU 自动搭配半精度均衡模式`,
    };
  }

  return {
    device: 'cpu',
    model: 'isnet_quint8',
    tierLabel: 'CPU · quint8',
    reason: '自动搭配轻量低内存量化模式以保证流畅稳定',
  };
}

/**
 * 动态探测当前设备的真实显卡、WebGPU、CPU 与内存配置（绝不硬编码型号）
 */
export async function detectHardwareProfile(
  preference: HardwarePreference = 'auto'
): Promise<HardwareProfile> {
  const cpuCores = Math.max(1, Number(navigator.hardwareConcurrency || 4));
  const navMem = (navigator as unknown as { deviceMemory?: number }).deviceMemory;
  const deviceMemoryGb = typeof navMem === 'number' ? navMem : null;

  const [glInfo, gpuInfo] = await Promise.all([
    Promise.resolve(detectWebGlRenderer()),
    detectWebGpuAdapter(),
  ]);

  const gpuRenderer = gpuInfo.adapterName || glInfo.renderer;
  const isSoftwareRenderer = glInfo.isSoftware && !gpuInfo.hasWebGpu;

  return {
    gpuRenderer,
    hasWebGpu: gpuInfo.hasWebGpu,
    isSoftwareRenderer,
    cpuCores,
    deviceMemoryGb,
    detectedAt: Date.now(),
    resolved: resolveAccelConfig(
      {
        hasWebGpu: gpuInfo.hasWebGpu,
        isSoftwareRenderer,
        cpuCores,
        deviceMemoryGb,
      },
      preference
    ),
  };
}
