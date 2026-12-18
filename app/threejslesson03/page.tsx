"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { Canvas, useThree } from "@react-three/fiber";
import {
  Edges,
  Grid,
  OrbitControls,
  OrthographicCamera,
  PerspectiveCamera,
} from "@react-three/drei";
import * as THREE from "three";

type RenderState = "server" | "webgl" | "no-webgl";
type CameraType = "perspective" | "orthographic";
type Vec3 = [number, number, number];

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

const DEFAULT_POSITION: Vec3 = [5, 4, 6];
const DEFAULT_FOV = 50;
const DEFAULT_ZOOM = 60;
const POSITION_LIMIT = 12;

const PRESETS: { label: string; position: Vec3 }[] = [
  { label: "正视", position: [0, 0, 8] },
  { label: "俯视", position: [0, 9, 0.001] },
  { label: "侧视", position: [8, 0, 0] },
  { label: "斜视", position: DEFAULT_POSITION },
];

function AxisLabel({
  position,
  text,
  color,
}: {
  position: Vec3;
  text: string;
  color: string;
}) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(64, 64, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 72px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 64, 68);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    return map;
  }, [text, color]);

  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <sprite position={position} scale={[0.5, 0.5, 0.5]}>
      <spriteMaterial map={texture} depthTest={false} />
    </sprite>
  );
}

function LabScene({
  cameraType,
  position,
  fov,
  zoom,
  onCameraChange,
}: {
  cameraType: CameraType;
  position: Vec3;
  fov: number;
  zoom: number;
  onCameraChange: (position: Vec3, zoom: number) => void;
}) {
  const get = useThree((state) => state.get);

  const handleControlsChange = useCallback(() => {
    const camera = get().camera;
    const { x, y, z } = camera.position;
    const currentZoom =
      camera instanceof THREE.OrthographicCamera ? camera.zoom : zoom;
    onCameraChange([x, y, z], currentZoom);
  }, [get, onCameraChange, zoom]);

  return (
    <>
      <color attach="background" args={["#f4f7fb"]} />
      <ambientLight intensity={1.2} />
      <directionalLight position={[6, 8, 5]} intensity={2} />
      <directionalLight position={[-5, -3, -4]} intensity={0.3} />

      {cameraType === "perspective" ? (
        <PerspectiveCamera
          makeDefault
          position={position}
          fov={fov}
          near={0.1}
          far={200}
        />
      ) : (
        <OrthographicCamera
          makeDefault
          position={position}
          zoom={zoom}
          near={-100}
          far={200}
        />
      )}

      <mesh position={[0, 0.75, 0]}>
        <boxGeometry args={[1.5, 1.5, 1.5]} />
        <meshStandardMaterial color="#818cf8" roughness={0.35} metalness={0.1} />
        <Edges color="#1e1b4b" />
      </mesh>

      <axesHelper args={[4]} />
      <AxisLabel position={[4.4, 0, 0]} text="X" color="#ef4444" />
      <AxisLabel position={[0, 4.4, 0]} text="Y" color="#22c55e" />
      <AxisLabel position={[0, 0, 4.4]} text="Z" color="#3b82f6" />

      <Grid
        args={[20, 20]}
        cellSize={0.5}
        cellColor="#cbd5e1"
        sectionSize={2}
        sectionColor="#94a3b8"
        fadeDistance={30}
        infiniteGrid
      />

      <OrbitControls
        makeDefault
        enableDamping
        target={[0, 0, 0]}
        maxDistance={POSITION_LIMIT * 1.5}
        minZoom={15}
        maxZoom={200}
        onChange={handleControlsChange}
      />
    </>
  );
}

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  unit = "",
  accent,
  disabled = false,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  accent: string;
  disabled?: boolean;
  onChange: (value: number) => void;
}) {
  return (
    <label className={`block ${disabled ? "opacity-40" : ""}`}>
      <div className="mb-1.5 flex items-center justify-between text-sm">
        <span className="font-medium text-slate-700">{label}</span>
        <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-600">
          {value.toFixed(step < 1 ? 1 : 0)}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-2 w-full cursor-pointer appearance-none rounded-full bg-slate-200 disabled:cursor-not-allowed"
        style={{ accentColor: accent }}
      />
    </label>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function ThreeLesson03Page() {
  const renderState = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );

  const [cameraType, setCameraType] = useState<CameraType>("perspective");
  const [position, setPosition] = useState<Vec3>(DEFAULT_POSITION);
  const [fov, setFov] = useState(DEFAULT_FOV);
  const [zoom, setZoom] = useState(DEFAULT_ZOOM);

  const handleCameraChange = useCallback((next: Vec3, nextZoom: number) => {
    setPosition(next);
    setZoom(nextZoom);
  }, []);

  const setAxis = (index: 0 | 1 | 2, value: number) => {
    setPosition((prev) => {
      const next: Vec3 = [...prev];
      next[index] = value;
      return next;
    });
  };

  const reset = () => {
    setPosition(DEFAULT_POSITION);
    setFov(DEFAULT_FOV);
    setZoom(DEFAULT_ZOOM);
  };

  const distance = Math.hypot(...position);
  const isPerspective = cameraType === "perspective";

  return (
    <div className="flex h-screen w-screen flex-col bg-slate-50 text-slate-800 lg:flex-row">
      <main className="relative min-h-0 flex-1 p-4">
        <div className="relative h-full overflow-hidden rounded-3xl border border-slate-200 bg-[#f4f7fb] shadow-inner">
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
            <Canvas>
              <LabScene
                cameraType={cameraType}
                position={position}
                fov={fov}
                zoom={zoom}
                onCameraChange={handleCameraChange}
              />
            </Canvas>
          )}

          <div className="pointer-events-none absolute left-4 top-4 rounded-2xl border border-white/60 bg-white/80 px-4 py-3 shadow-sm backdrop-blur">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Camera Position
            </div>
            <div className="mt-1 flex gap-3 font-mono text-sm">
              <span className="text-red-500">X {position[0].toFixed(2)}</span>
              <span className="text-green-600">Y {position[1].toFixed(2)}</span>
              <span className="text-blue-500">Z {position[2].toFixed(2)}</span>
            </div>
          </div>

          <div className="pointer-events-none absolute bottom-4 left-4 rounded-xl bg-white/80 px-3 py-2 text-xs text-slate-500 shadow-sm backdrop-blur">
            左键拖动旋转 · 右键拖动平移 · 滚轮缩放
          </div>
        </div>
      </main>

      <aside className="max-h-[50vh] w-full shrink-0 space-y-4 overflow-y-auto lg:max-h-none border-t border-slate-200 bg-slate-50 p-4 lg:w-[360px] lg:border-l lg:border-t-0">
        <header className="px-1 pt-1">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-500" />
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-600">
              Lesson 03
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Three.js 相机实验室</h1>
          <p className="mt-1 text-sm text-slate-500">
            对比透视相机与正交相机，观察位置与视野角度对画面的影响。
          </p>
        </header>

        <Panel title="相机类型">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
            {(
              [
                ["perspective", "透视相机", "Perspective"],
                ["orthographic", "正交相机", "Orthographic"],
              ] as const
            ).map(([type, name, en]) => (
              <button
                key={type}
                type="button"
                onClick={() => setCameraType(type)}
                className={`rounded-lg px-3 py-2 text-sm transition ${
                  cameraType === type
                    ? "bg-white font-semibold text-indigo-600 shadow"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <div>{name}</div>
                <div className="text-[10px] opacity-70">{en}Camera</div>
              </button>
            ))}
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-500">
            {isPerspective
              ? "透视相机模拟人眼：近大远小，平行线会汇聚到消失点。"
              : "正交相机没有透视：物体大小与距离无关，平行线保持平行，常用于工程制图。"}
          </p>
        </Panel>

        <Panel title="相机位置">
          <div className="space-y-4">
            <SliderRow
              label="X 位置"
              value={position[0]}
              min={-POSITION_LIMIT}
              max={POSITION_LIMIT}
              step={0.1}
              accent="#ef4444"
              onChange={(v) => setAxis(0, v)}
            />
            <SliderRow
              label="Y 位置"
              value={position[1]}
              min={-POSITION_LIMIT}
              max={POSITION_LIMIT}
              step={0.1}
              accent="#22c55e"
              onChange={(v) => setAxis(1, v)}
            />
            <SliderRow
              label="Z 位置"
              value={position[2]}
              min={-POSITION_LIMIT}
              max={POSITION_LIMIT}
              step={0.1}
              accent="#3b82f6"
              onChange={(v) => setAxis(2, v)}
            />
          </div>
          <div className="mt-4 grid grid-cols-4 gap-2">
            {PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setPosition(preset.position)}
                className="rounded-lg border border-slate-200 bg-white py-1.5 text-xs text-slate-600 transition hover:border-indigo-300 hover:text-indigo-600"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </Panel>

        <Panel title="镜头参数">
          <div className="space-y-4">
            <SliderRow
              label="FOV 视野角度"
              value={fov}
              min={10}
              max={120}
              step={1}
              unit="°"
              accent="#6366f1"
              disabled={!isPerspective}
              onChange={setFov}
            />
            {!isPerspective && (
              <>
                <p className="-mt-2 text-xs text-amber-600">
                  正交相机没有 FOV，请使用下方缩放控制画面大小。
                </p>
                <SliderRow
                  label="Zoom 缩放"
                  value={zoom}
                  min={15}
                  max={200}
                  step={1}
                  accent="#f59e0b"
                  onChange={setZoom}
                />
              </>
            )}
          </div>
        </Panel>

        <Panel title="实时数据">
          <dl className="grid grid-cols-2 gap-2 text-sm">
            {[
              ["相机类型", isPerspective ? "Perspective" : "Orthographic"],
              ["到原点距离", distance.toFixed(2)],
              [isPerspective ? "FOV" : "Zoom", isPerspective ? `${fov}°` : zoom.toFixed(0)],
              ["观察目标", "(0, 0, 0)"],
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl bg-slate-50 px-3 py-2">
                <dt className="text-[11px] text-slate-400">{k}</dt>
                <dd className="font-mono font-semibold text-slate-700">{v}</dd>
              </div>
            ))}
          </dl>
          <button
            type="button"
            onClick={reset}
            className="mt-4 w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 active:scale-[0.99]"
          >
            重置相机
          </button>
        </Panel>
      </aside>
    </div>
  );
}
