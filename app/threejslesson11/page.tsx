"use client";

import {
  createContext,
  useContext,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from "react";
import { Canvas } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import * as THREE from "three";

type RenderState = "server" | "webgl" | "no-webgl";
type Axis = "x" | "y" | "z";
type Vec3 = Record<Axis, number>;
type CompareMode = "overlay" | "side";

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

const AXES: Axis[] = ["x", "y", "z"];
const AXIS_COLORS: Record<Axis, string> = {
  x: "#ef4444",
  y: "#22c55e",
  z: "#3b82f6",
};
const AXIS_NAMES: Record<Axis, string> = { x: "宽", y: "高", z: "深" };
const BASE_SIZE: Vec3 = { x: 1.5, y: 1.5, z: 1.5 };
const ONE: Vec3 = { x: 1, y: 1, z: 1 };
const MIN_SCALE = 0.1;
const MAX_SCALE = 3;
const PRESETS: { label: string; scale: Vec3 }[] = [
  { label: "缩小一半", scale: { x: 0.5, y: 0.5, z: 0.5 } },
  { label: "放大两倍", scale: { x: 2, y: 2, z: 2 } },
  { label: "压扁", scale: { x: 1.8, y: 0.4, z: 1.8 } },
  { label: "拉高", scale: { x: 0.6, y: 2.5, z: 0.6 } },
  { label: "长条", scale: { x: 3, y: 0.5, z: 0.5 } },
];

const volume = (v: Vec3) => v.x * v.y * v.z;
const surfaceArea = (v: Vec3) => 2 * (v.x * v.y + v.y * v.z + v.z * v.x);
const fmt = (n: number, d = 2) => n.toFixed(d);

// Html 默认挂到 events.connected 上，该值在 Canvas 连接事件后会变化，导致标签 root 被同步卸载重建
const LabelPortalContext = createContext<RefObject<HTMLDivElement | null> | null>(null);

function DimensionLabel({
  position,
  text,
  color,
  visible,
}: {
  position: [number, number, number];
  text: string;
  color: string;
  visible: boolean;
}) {
  const portal = useContext(LabelPortalContext);
  return (
    <Html position={position} center portal={(portal ?? undefined) as RefObject<HTMLElement> | undefined}>
      <span
        className="pointer-events-none select-none whitespace-nowrap rounded-full bg-white/90 px-2 py-0.5 font-mono text-[11px] font-bold shadow"
        style={{ color, display: visible ? undefined : "none" }}
      >
        {text}
      </span>
    </Html>
  );
}

function SizedBox({
  size,
  position,
  ghost = false,
  visible = true,
  showLabels,
}: {
  size: Vec3;
  position: [number, number, number];
  ghost?: boolean;
  visible?: boolean;
  showLabels: boolean;
}) {
  const geometry = useMemo(
    () => new THREE.BoxGeometry(BASE_SIZE.x, BASE_SIZE.y, BASE_SIZE.z),
    [],
  );
  const scale: [number, number, number] = [
    size.x / BASE_SIZE.x,
    size.y / BASE_SIZE.y,
    size.z / BASE_SIZE.z,
  ];
  const offset = 0.25;

  return (
    <group position={position}>
      <group scale={scale} visible={visible}>
        {ghost ? (
          <lineSegments>
            <edgesGeometry args={[geometry]} />
            <lineBasicMaterial color="#64748b" />
          </lineSegments>
        ) : (
          <>
            <mesh geometry={geometry} castShadow>
              <meshStandardMaterial
                color="#6366f1"
                transparent
                opacity={0.82}
                roughness={0.35}
                metalness={0.1}
              />
            </mesh>
            <lineSegments>
              <edgesGeometry args={[geometry]} />
              <lineBasicMaterial color="#312e81" />
            </lineSegments>
          </>
        )}
        {ghost && (
          <mesh geometry={geometry}>
            <meshBasicMaterial color="#94a3b8" transparent opacity={0.12} depthWrite={false} />
          </mesh>
        )}
      </group>
      <DimensionLabel
        position={[0, -size.y / 2 - offset, size.z / 2 + offset]}
        text={`${ghost ? "原 " : ""}X ${fmt(size.x)}`}
        color={ghost ? "#64748b" : AXIS_COLORS.x}
        visible={visible && showLabels}
      />
      <DimensionLabel
        position={[size.x / 2 + offset, 0, size.z / 2 + offset]}
        text={`${ghost ? "原 " : ""}Y ${fmt(size.y)}`}
        color={ghost ? "#64748b" : AXIS_COLORS.y}
        visible={visible && showLabels}
      />
      <DimensionLabel
        position={[size.x / 2 + offset, -size.y / 2 - offset, 0]}
        text={`${ghost ? "原 " : ""}Z ${fmt(size.z)}`}
        color={ghost ? "#64748b" : AXIS_COLORS.z}
        visible={visible && showLabels}
      />
    </group>
  );
}

function Scene({
  scale,
  mode,
  showOriginal,
  showLabels,
}: {
  scale: Vec3;
  mode: CompareMode;
  showOriginal: boolean;
  showLabels: boolean;
}) {
  const current: Vec3 = {
    x: BASE_SIZE.x * scale.x,
    y: BASE_SIZE.y * scale.y,
    z: BASE_SIZE.z * scale.z,
  };
  const gap = 0.6;
  const originalX = mode === "side" ? -BASE_SIZE.x / 2 - gap / 2 : 0;
  const currentX = mode === "side" ? current.x / 2 + gap / 2 : 0;

  return (
    <>
      <color attach="background" args={["#f1f5f9"]} />
      <ambientLight intensity={0.65} />
      <directionalLight position={[6, 10, 6]} intensity={1.1} />
      <directionalLight position={[-6, 4, -4]} intensity={0.3} />
      <gridHelper args={[16, 32, "#94a3b8", "#cbd5e1"]} />
      <axesHelper args={[1]} position={[0, 0.001, 0]} />

      <SizedBox
        size={BASE_SIZE}
        position={[originalX, BASE_SIZE.y / 2, 0]}
        ghost
        visible={showOriginal}
        showLabels={showLabels && mode === "side"}
      />
      <SizedBox
        size={current}
        position={[currentX, current.y / 2, 0]}
        showLabels={showLabels}
      />

      <OrbitControls enableDamping target={[0, 1, 0]} maxPolarAngle={Math.PI / 2 - 0.02} />
    </>
  );
}

function StatCard({
  title,
  size,
  accent,
}: {
  title: string;
  size: Vec3;
  accent: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
      <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-500">
        <span className="h-2.5 w-2.5 rounded-full" style={{ background: accent }} />
        {title}
      </div>
      <div className="space-y-1 font-mono text-xs">
        {AXES.map((axis) => (
          <div key={axis} className="flex justify-between">
            <span style={{ color: AXIS_COLORS[axis] }}>
              {axis.toUpperCase()}（{AXIS_NAMES[axis]}）
            </span>
            <span className="text-slate-800">{fmt(size[axis])}</span>
          </div>
        ))}
        <div className="mt-1 flex justify-between border-t border-slate-100 pt-1">
          <span className="text-slate-500">体积</span>
          <span className="text-slate-800">{fmt(volume(size), 3)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">表面积</span>
          <span className="text-slate-800">{fmt(surfaceArea(size), 3)}</span>
        </div>
      </div>
    </div>
  );
}

export default function ThreeLesson11Page() {
  const renderState = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );

  const [scale, setScale] = useState<Vec3>(ONE);
  const [uniform, setUniform] = useState(false);
  const [mode, setMode] = useState<CompareMode>("overlay");
  const [showOriginal, setShowOriginal] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const labelLayerRef = useRef<HTMLDivElement>(null);

  const updateAxis = (axis: Axis, value: number) => {
    if (uniform) {
      setScale({ x: value, y: value, z: value });
    } else {
      setScale((prev) => ({ ...prev, [axis]: value }));
    }
  };

  const toggleUniform = (checked: boolean) => {
    setUniform(checked);
    if (checked) {
      const avg = Number(((scale.x + scale.y + scale.z) / 3).toFixed(2));
      setScale({ x: avg, y: avg, z: avg });
    }
  };

  const reset = () => {
    setScale(ONE);
    setUniform(false);
    setMode("overlay");
    setShowOriginal(true);
    setShowLabels(true);
  };

  const current: Vec3 = {
    x: BASE_SIZE.x * scale.x,
    y: BASE_SIZE.y * scale.y,
    z: BASE_SIZE.z * scale.z,
  };
  const volumeRatio = volume(scale);
  const areaRatio = surfaceArea(current) / surfaceArea(BASE_SIZE);

  return (
    <div className="flex h-screen w-screen flex-col bg-slate-100 text-slate-800 lg:flex-row">
      <div className="relative min-h-[50vh] flex-1">
        {renderState === "server" && (
          <div className="flex h-full items-center justify-center text-slate-500">
            3D 场景加载中...
          </div>
        )}
        {renderState === "no-webgl" && (
          <div className="flex h-full items-center justify-center text-slate-600">
            当前浏览器不支持 WebGL，无法显示 3D 场景。
          </div>
        )}
        {renderState === "webgl" && (
          <LabelPortalContext.Provider value={labelLayerRef}>
            <Canvas camera={{ position: [5, 4, 6], fov: 50, near: 0.1, far: 100 }}>
              <Scene
                scale={scale}
                mode={mode}
                showOriginal={showOriginal}
                showLabels={showLabels}
              />
            </Canvas>
          </LabelPortalContext.Provider>
        )}
        <div
          ref={labelLayerRef}
          className="pointer-events-none absolute inset-0 overflow-hidden"
        />

        <div className="pointer-events-none absolute left-4 top-4 rounded-xl border border-white/60 bg-white/80 px-4 py-3 text-xs text-slate-600 shadow-sm backdrop-blur">
          <div className="mb-1 flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm bg-indigo-500/80" /> 缩放后的立方体
          </div>
          <div className="mb-1 flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm border border-dashed border-slate-500 bg-slate-300/40" />
            原始立方体（{fmt(BASE_SIZE.x)} × {fmt(BASE_SIZE.y)} × {fmt(BASE_SIZE.z)}）
          </div>
          <div className="text-slate-400">拖动旋转视角 · 滚轮缩放镜头</div>
        </div>

        <div className="pointer-events-none absolute bottom-4 left-4 rounded-xl bg-slate-900/85 px-4 py-2 font-mono text-xs text-slate-100 shadow">
          mesh.scale.set({fmt(scale.x)}, {fmt(scale.y)}, {fmt(scale.z)})
        </div>
      </div>

      <aside className="w-full overflow-y-auto border-l border-slate-200 bg-slate-50 p-5 text-sm lg:w-[400px]">
        <div className="mb-5">
          <div className="text-[11px] font-semibold uppercase tracking-widest text-indigo-500">
            Three.js Lab · 11
          </div>
          <h1 className="text-xl font-bold text-slate-900">三维缩放实验室</h1>
          <p className="mt-1 text-xs text-slate-500">
            调整 scale，观察立方体在三个方向上的尺寸变化。
          </p>
        </div>

        <section className="mb-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">缩放控制</h2>
            <label className="flex cursor-pointer items-center gap-2 text-xs">
              <span className={uniform ? "font-semibold text-indigo-600" : "text-slate-500"}>
                等比例缩放
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={uniform}
                onClick={() => toggleUniform(!uniform)}
                className={`relative h-5 w-9 rounded-full transition-colors ${
                  uniform ? "bg-indigo-500" : "bg-slate-300"
                }`}
              >
                <span
                  className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${
                    uniform ? "left-[18px]" : "left-0.5"
                  }`}
                />
              </button>
            </label>
          </div>

          <div className="space-y-4">
            {AXES.map((axis) => (
              <div key={axis}>
                <div className="mb-1 flex items-center justify-between">
                  <label
                    htmlFor={`scale-${axis}`}
                    className="font-semibold"
                    style={{ color: AXIS_COLORS[axis] }}
                  >
                    scale.{axis}
                    <span className="ml-1 text-xs font-normal text-slate-400">
                      （{AXIS_NAMES[axis]}）
                    </span>
                  </label>
                  <input
                    type="number"
                    min={MIN_SCALE}
                    max={MAX_SCALE}
                    step={0.05}
                    value={scale[axis]}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (Number.isFinite(v)) {
                        updateAxis(axis, Math.min(MAX_SCALE, Math.max(MIN_SCALE, v)));
                      }
                    }}
                    className="w-20 rounded-md border border-slate-200 px-2 py-0.5 text-right font-mono text-xs focus:border-indigo-400 focus:outline-none"
                  />
                </div>
                <input
                  id={`scale-${axis}`}
                  type="range"
                  min={MIN_SCALE}
                  max={MAX_SCALE}
                  step={0.05}
                  value={scale[axis]}
                  onChange={(e) => updateAxis(axis, Number(e.target.value))}
                  className="w-full"
                  style={{ accentColor: AXIS_COLORS[axis] }}
                />
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>{MIN_SCALE}×</span>
                  <span>1×</span>
                  <span>{MAX_SCALE}×</span>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setScale(p.scale);
                  if (!(p.scale.x === p.scale.y && p.scale.y === p.scale.z)) {
                    setUniform(false);
                  }
                }}
                className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-600"
              >
                {p.label}
              </button>
            ))}
          </div>
        </section>

        <section className="mb-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="mb-3 font-semibold">对比方式</h2>
          <div className="mb-3 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 text-xs">
            {(
              [
                ["overlay", "叠加对比"],
                ["side", "并排对比"],
              ] as [CompareMode, string][]
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setMode(value)}
                className={`rounded-md py-1.5 font-medium transition ${
                  mode === value
                    ? "bg-white text-indigo-600 shadow-sm"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="flex gap-4 text-xs">
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={showOriginal}
                onChange={(e) => setShowOriginal(e.target.checked)}
                className="accent-indigo-500"
              />
              显示原始立方体
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={showLabels}
                onChange={(e) => setShowLabels(e.target.checked)}
                className="accent-indigo-500"
              />
              显示尺寸标注
            </label>
          </div>
        </section>

        <section className="mb-4 grid grid-cols-2 gap-3">
          <StatCard title="原始尺寸" size={BASE_SIZE} accent="#94a3b8" />
          <StatCard title="当前尺寸" size={current} accent="#6366f1" />
        </section>

        <section className="mb-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="mb-2 font-semibold">变化倍数</h2>
          <div className="grid grid-cols-3 gap-2 text-center">
            {AXES.map((axis) => (
              <div key={axis} className="rounded-lg bg-slate-50 py-2">
                <div className="text-[10px] text-slate-400">{axis.toUpperCase()} 方向</div>
                <div
                  className="font-mono text-base font-bold"
                  style={{ color: AXIS_COLORS[axis] }}
                >
                  {fmt(scale[axis])}×
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 space-y-1 font-mono text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">体积倍数 = sx·sy·sz</span>
              <span className="font-bold text-slate-800">{fmt(volumeRatio, 3)}×</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">表面积倍数</span>
              <span className="font-bold text-slate-800">{fmt(areaRatio, 3)}×</span>
            </div>
          </div>
        </section>

        <button
          type="button"
          onClick={reset}
          className="mb-4 w-full rounded-xl bg-indigo-600 py-2.5 font-semibold text-white shadow-sm transition hover:bg-indigo-500 active:scale-[0.99]"
        >
          重置
        </button>

        <section className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-4 text-xs leading-relaxed text-slate-600">
          <p className="mb-1 font-semibold text-indigo-700">知识点</p>
          <p>当前尺寸 = 原始尺寸 × scale，三个轴互相独立。</p>
          <p>等比例缩放 k 倍时：长度 ×k，表面积 ×k²，体积 ×k³。</p>
          <p>scale 为 1 表示原始大小；小于 1 缩小，大于 1 放大。</p>
        </section>
      </aside>
    </div>
  );
}
