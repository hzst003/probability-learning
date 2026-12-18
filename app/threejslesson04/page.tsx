"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";

type RenderState = "server" | "webgl" | "no-webgl";
type Quality = "low" | "medium" | "high";

type RendererStats = {
  fps: number;
  width: number;
  height: number;
  bufferWidth: number;
  bufferHeight: number;
  dpr: number;
  calls: number;
  triangles: number;
};

let cachedWebGLSupport: boolean | null = null;

function detectWebGL(): boolean {
  if (cachedWebGLSupport === null) {
    try {
      const canvas = document.createElement("canvas");
      cachedWebGLSupport = Boolean(
        canvas.getContext("webgl2") || canvas.getContext("webgl"),
      );
    } catch {
      cachedWebGLSupport = false;
    }
  }
  return cachedWebGLSupport;
}

const subscribe = () => () => {};
const getClientSnapshot = (): RenderState =>
  detectWebGL() ? "webgl" : "no-webgl";
const getServerSnapshot = (): RenderState => "server";
const getDeviceDpr = () => window.devicePixelRatio;
const getServerDpr = () => 1;
const formatDpr = (dpr: number) => String(Math.round(dpr * 100) / 100);

const QUALITY_PRESETS: Record<
  Quality,
  {
    label: string;
    description: string;
    dpr: (deviceDpr: number) => number;
    antialias: boolean;
    shadows: boolean;
    segments: number;
  }
> = {
  low: {
    label: "低",
    description: "DPR 0.5，关闭抗锯齿和阴影：像素少、最省性能，但画面发糊、边缘有锯齿。",
    dpr: () => 0.5,
    antialias: false,
    shadows: false,
    segments: 1,
  },
  medium: {
    label: "中",
    description: "DPR 1，开启抗锯齿，关闭阴影：清晰度与性能的折中。",
    dpr: () => 1,
    antialias: true,
    shadows: false,
    segments: 2,
  },
  high: {
    label: "高",
    description: "DPR = 设备像素比（最高 2），开启抗锯齿和阴影：最清晰，GPU 负担最大。",
    dpr: (deviceDpr) => Math.min(deviceDpr, 2),
    antialias: true,
    shadows: true,
    segments: 8,
  },
};

const EMPTY_STATS: RendererStats = {
  fps: 0,
  width: 0,
  height: 0,
  bufferWidth: 0,
  bufferHeight: 0,
  dpr: 0,
  calls: 0,
  triangles: 0,
};

function RotatingCube({ segments }: { segments: number }) {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    // 暂停后恢复时 delta 可能很大，限制一下避免立方体"跳"一下
    const dt = Math.min(delta, 0.1);
    mesh.rotation.x += dt * 0.6;
    mesh.rotation.y += dt * 0.9;
  });

  return (
    <mesh ref={meshRef} castShadow position={[0, 0.3, 0]}>
      <boxGeometry args={[1.6, 1.6, 1.6, segments, segments, segments]} />
      <meshStandardMaterial color="#f97316" roughness={0.35} metalness={0.2} />
    </mesh>
  );
}

function StatsReporter({ onReport }: { onReport: (s: RendererStats) => void }) {
  const frames = useRef(0);
  const elapsed = useRef(0);
  const bufferSize = useRef(new THREE.Vector2());

  useFrame((state, delta) => {
    const { gl, size, viewport } = state;
    // useFrame 在本帧 render 之前执行；关闭自动清零后，这里读到的是上一帧的统计
    gl.info.autoReset = false;
    const { calls, triangles } = gl.info.render;
    gl.info.reset();

    frames.current += 1;
    elapsed.current += delta;
    if (elapsed.current < 0.5) return;

    gl.getDrawingBufferSize(bufferSize.current);
    onReport({
      fps: Math.round(frames.current / elapsed.current),
      width: Math.round(size.width),
      height: Math.round(size.height),
      bufferWidth: bufferSize.current.x,
      bufferHeight: bufferSize.current.y,
      dpr: viewport.dpr,
      calls,
      triangles,
    });
    frames.current = 0;
    elapsed.current = 0;
  });

  return null;
}

function Scene({
  quality,
  onReport,
}: {
  quality: Quality;
  onReport: (s: RendererStats) => void;
}) {
  const preset = QUALITY_PRESETS[quality];
  return (
    <>
      <color attach="background" args={["#0f172a"]} />
      <ambientLight intensity={0.4} />
      <directionalLight
        position={[4, 6, 3]}
        intensity={1.6}
        castShadow={preset.shadows}
        shadow-mapSize={[1024, 1024]}
      />
      <RotatingCube segments={preset.segments} />
      <mesh rotation-x={-Math.PI / 2} position={[0, -1.2, 0]} receiveShadow>
        <planeGeometry args={[12, 12]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
      <OrbitControls enableDamping />
      <StatsReporter onReport={onReport} />
    </>
  );
}

function StatItem({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-lg bg-slate-800/80 px-3 py-2">
      <div className="text-xs text-slate-400">{label}</div>
      <div className="font-mono text-lg text-white">{value}</div>
      {hint && <div className="text-[11px] text-slate-500">{hint}</div>}
    </div>
  );
}

export default function ThreeLesson04Page() {
  const renderState = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );
  const deviceDpr = useSyncExternalStore(subscribe, getDeviceDpr, getServerDpr);
  const [quality, setQuality] = useState<Quality>("medium");
  const [paused, setPaused] = useState(false);
  const [stats, setStats] = useState<RendererStats>(EMPTY_STATS);

  const preset = QUALITY_PRESETS[quality];
  const fpsText = paused ? "0（已暂停）" : String(stats.fps);

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100 lg:flex-row">
      <div className="relative h-[60vh] shrink-0 lg:h-screen lg:flex-1">
        {renderState === "server" && (
          <div className="flex h-full items-center justify-center text-slate-500">
            3D 场景加载中...
          </div>
        )}
        {renderState === "no-webgl" && (
          <div className="flex h-full items-center justify-center text-slate-400">
            当前浏览器不支持 WebGL，无法显示 3D 场景。
          </div>
        )}
        {renderState === "webgl" && (
          // antialias 是 WebGL 上下文创建时的参数，修改它必须重建 Canvas
          <Canvas
            key={quality}
            camera={{ position: [3, 2.5, 4.5], fov: 50 }}
            dpr={preset.dpr(deviceDpr)}
            gl={{ antialias: preset.antialias }}
            shadows={preset.shadows && "percentage"}
            frameloop={paused ? "never" : "always"}
          >
            <Scene quality={quality} onReport={setStats} />
          </Canvas>
        )}

        <div className="pointer-events-none absolute left-3 top-3 rounded-md bg-black/60 px-3 py-1.5 font-mono text-sm">
          FPS: <span className="text-green-400">{fpsText}</span>
        </div>
      </div>

      <aside className="w-full space-y-5 overflow-y-auto p-5 lg:h-screen lg:w-[380px]">
        <h1 className="text-xl font-bold">Three.js 渲染器实验室</h1>

        <section className="grid grid-cols-2 gap-2">
          <StatItem label="实时 FPS" value={fpsText} />
          <StatItem label="设备像素比（窗口）" value={formatDpr(deviceDpr)} />
          <StatItem label="画布宽度（CSS 像素）" value={`${stats.width}px`} />
          <StatItem label="画布高度（CSS 像素）" value={`${stats.height}px`} />
          <StatItem
            label="渲染器 DPR"
            value={formatDpr(stats.dpr)}
            hint="由质量档位决定"
          />
          <StatItem
            label="实际绘制缓冲区"
            value={`${stats.bufferWidth}×${stats.bufferHeight}`}
            hint="= CSS 尺寸 × DPR"
          />
          <StatItem label="Draw Calls" value={String(stats.calls)} />
          <StatItem label="三角形数" value={String(stats.triangles)} />
        </section>

        <section className="space-y-2">
          <h2 className="font-semibold">渲染质量</h2>
          <div className="flex gap-2">
            {(Object.keys(QUALITY_PRESETS) as Quality[]).map((q) => (
              <button
                key={q}
                onClick={() => setQuality(q)}
                className={`flex-1 rounded-md px-3 py-2 text-sm transition ${
                  quality === q
                    ? "bg-orange-500 text-white"
                    : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                }`}
              >
                {QUALITY_PRESETS[q].label}
              </button>
            ))}
          </div>
          <p className="text-sm text-slate-400">{preset.description}</p>
        </section>

        <section className="space-y-2">
          <h2 className="font-semibold">动画控制</h2>
          <button
            onClick={() => setPaused((p) => !p)}
            className="w-full rounded-md bg-sky-600 px-3 py-2 text-sm hover:bg-sky-500"
          >
            {paused ? "▶ 继续渲染" : "⏸ 暂停渲染"}
          </button>
          <p className="text-sm text-slate-400">
            暂停时把 Canvas 的 <code>frameloop</code> 设为{" "}
            <code>&quot;never&quot;</code>，渲染循环停止，画面定格在最后一帧，GPU
            不再工作。
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-300">
          <h2 className="font-semibold text-slate-100">Renderer 是做什么的？</h2>
          <p>
            Three.js 中的 <b>Scene</b> 只是一份“数据”：有哪些物体、灯光和材质；
            <b>Camera</b> 决定从哪里、以什么角度去看。真正把它们变成屏幕上像素的，是{" "}
            <b>WebGLRenderer</b>。
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              创建并管理 <code>&lt;canvas&gt;</code> 和 WebGL 上下文，抗锯齿等参数在创建时确定。
            </li>
            <li>
              每一帧调用 <code>renderer.render(scene, camera)</code>：把几何体和材质编译成着色器，提交给
              GPU 绘制。
            </li>
            <li>
              通过 <code>setSize</code> / <code>setPixelRatio</code>{" "}
              控制画布尺寸和像素密度：缓冲区像素 = CSS 尺寸 × DPR，DPR 越高越清晰，但像素数按平方增长。
            </li>
            <li>负责阴影贴图、色彩空间、色调映射等全局渲染设置。</li>
            <li>
              通过 <code>renderer.info</code> 暴露 draw calls、三角形数等性能指标。
            </li>
          </ul>
          <p>
            在 React Three Fiber 中，<code>&lt;Canvas&gt;</code> 会自动创建 Renderer
            并驱动渲染循环；<code>dpr</code>、<code>gl</code>、<code>shadows</code>、
            <code>frameloop</code> 这些属性就是在配置 Renderer，在{" "}
            <code>useFrame</code> 里可以通过 <code>state.gl</code> 直接访问它。
          </p>
        </section>
      </aside>
    </div>
  );
}
