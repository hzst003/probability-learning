"use client";

import { useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, useHelper } from "@react-three/drei";
import * as THREE from "three";

type RenderState = "server" | "webgl" | "no-webgl";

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

type LightId = "ambient" | "hemisphere" | "directional" | "point" | "spot";
type Vec3 = [number, number, number];

interface LightSettings {
  intensity: number;
  color: string;
  groundColor: string;
  position: Vec3;
  angle: number;
  penumbra: number;
}

interface LightMeta {
  id: LightId;
  name: string;
  className: string;
  hasPosition: boolean;
  positionMeaning: string;
  castShadow: boolean;
  decay: string;
  cost: number;
  intensityRange: { min: number; max: number; step: number; unit: string };
  summary: string;
  analogy: string;
  observe: string[];
}

const LIGHTS: LightMeta[] = [
  {
    id: "ambient",
    name: "环境光",
    className: "AmbientLight",
    hasPosition: false,
    positionMeaning: "没有位置和方向",
    castShadow: false,
    decay: "无",
    cost: 1,
    intensityRange: { min: 0, max: 3, step: 0.01, unit: "" },
    summary:
      "环境光会均匀照亮场景里的每一个表面，没有方向，所以球体各处亮度完全相同，看起来像一个扁平的圆盘，也不会产生阴影。",
    analogy: "类比：阴天时无处不在的散射光。",
    observe: [
      "旋转视角：球体任何角度都一样亮，没有明暗交界线。",
      "它通常只用来“补光”，防止背光面变成纯黑。",
    ],
  },
  {
    id: "hemisphere",
    name: "半球光",
    className: "HemisphereLight",
    hasPosition: true,
    positionMeaning: "位置只决定“天空”方向（从位置指向原点）",
    castShadow: false,
    decay: "无",
    cost: 1,
    intensityRange: { min: 0, max: 5, step: 0.01, unit: "" },
    summary:
      "半球光有两种颜色：朝向天空的表面受“天空色”照亮，朝向地面的表面受“地面色”照亮，中间平滑过渡。它没有阴影，常用于模拟户外的天光与地面反光。",
    analogy: "类比：晴天户外，头顶是蓝天，脚下是草地反射的绿光。",
    observe: [
      "把天空色设为浅蓝、地面色设为棕色，球体上下呈现两种色调。",
      "改变位置相当于把“天空”转到别的方向。",
    ],
  },
  {
    id: "directional",
    name: "平行光",
    className: "DirectionalLight",
    hasPosition: true,
    positionMeaning: "位置只决定光线方向（从位置射向原点），远近不影响亮度",
    castShadow: true,
    decay: "无（距离无关）",
    cost: 2,
    intensityRange: { min: 0, max: 6, step: 0.01, unit: "" },
    summary:
      "平行光的所有光线方向相同、互相平行，就像来自无限远处。亮度与距离无关，只与表面朝向有关，会投射平行的阴影。",
    analogy: "类比：太阳光。",
    observe: [
      "把位置拉远或拉近，球的亮度不变，只有方向变化才有影响。",
      "背光面完全黑暗，明暗交界线清晰。",
    ],
  },
  {
    id: "point",
    name: "点光源",
    className: "PointLight",
    hasPosition: true,
    positionMeaning: "光从这个点向四面八方发射",
    castShadow: true,
    decay: "平方反比 1/d²",
    cost: 3,
    intensityRange: { min: 0, max: 200, step: 1, unit: "cd" },
    summary:
      "点光源从一个点向所有方向均匀发光，亮度随距离按平方反比衰减（decay = 2）。投射阴影时需要渲染 6 个方向的阴影贴图，开销较大。",
    analogy: "类比：房间里一只裸露的灯泡。",
    observe: [
      "把灯靠近球体：亮斑又小又亮；拉远后迅速变暗。",
      "地面上离灯近的地方更亮，形成一圈渐变光晕。",
    ],
  },
  {
    id: "spot",
    name: "聚光灯",
    className: "SpotLight",
    hasPosition: true,
    positionMeaning: "灯从这个位置照向原点（target）",
    castShadow: true,
    decay: "平方反比 1/d²",
    cost: 3,
    intensityRange: { min: 0, max: 400, step: 1, unit: "cd" },
    summary:
      "聚光灯从一个点沿锥形范围发光，锥形之外完全没有光。angle 控制锥角大小，penumbra 控制边缘的柔和程度，同样按平方反比衰减并能投射阴影。",
    analogy: "类比：舞台追光灯、手电筒。",
    observe: [
      "调小锥角：地面上出现清晰的圆形光斑。",
      "penumbra 调到 0 边缘锐利，调到 1 边缘柔和。",
    ],
  },
];

const INITIAL_SETTINGS: Record<LightId, LightSettings> = {
  ambient: {
    intensity: 1,
    color: "#ffffff",
    groundColor: "#000000",
    position: [0, 0, 0],
    angle: 0,
    penumbra: 0,
  },
  hemisphere: {
    intensity: 2,
    color: "#8ec5ff",
    groundColor: "#8a5a2b",
    position: [0, 5, 0],
    angle: 0,
    penumbra: 0,
  },
  directional: {
    intensity: 3,
    color: "#ffffff",
    groundColor: "#000000",
    position: [4, 5, 3],
    angle: 0,
    penumbra: 0,
  },
  point: {
    intensity: 60,
    color: "#ffffff",
    groundColor: "#000000",
    position: [2.5, 2.5, 2.5],
    angle: 0,
    penumbra: 0,
  },
  spot: {
    intensity: 150,
    color: "#ffffff",
    groundColor: "#000000",
    position: [3, 5, 3],
    angle: Math.PI / 7,
    penumbra: 0.3,
  },
};

const COLOR_PRESETS = ["#ffffff", "#ffb46b", "#8ec5ff", "#ff4d4d", "#4dff88", "#b388ff"];

const FLOOR_Y = -1;

function LightMarker({ position, color }: { position: Vec3; color: string }) {
  return (
    <mesh position={position} raycast={() => null}>
      <sphereGeometry args={[0.12, 16, 12]} />
      <meshBasicMaterial color={color} toneMapped={false} />
    </mesh>
  );
}

interface RigProps {
  s: LightSettings;
  showHelper: boolean;
}

function HemisphereRig({ s, showHelper }: RigProps) {
  const ref = useRef<THREE.HemisphereLight>(null!);
  useHelper(showHelper && ref, THREE.HemisphereLightHelper, 0.6);
  return (
    <hemisphereLight
      ref={ref}
      color={s.color}
      groundColor={s.groundColor}
      intensity={s.intensity}
      position={s.position}
    />
  );
}

function DirectionalRig({ s, showHelper }: RigProps) {
  const ref = useRef<THREE.DirectionalLight>(null!);
  useHelper(showHelper && ref, THREE.DirectionalLightHelper, 0.8);
  return (
    <>
      <directionalLight
        ref={ref}
        color={s.color}
        intensity={s.intensity}
        position={s.position}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0005}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
        shadow-camera-near={0.1}
        shadow-camera-far={30}
      />
      {showHelper && <LightMarker position={s.position} color={s.color} />}
    </>
  );
}

function PointRig({ s, showHelper }: RigProps) {
  const ref = useRef<THREE.PointLight>(null!);
  useHelper(showHelper && ref, THREE.PointLightHelper, 0.3);
  return (
    <>
      <pointLight
        ref={ref}
        color={s.color}
        intensity={s.intensity}
        position={s.position}
        decay={2}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.001}
      />
      {showHelper && <LightMarker position={s.position} color={s.color} />}
    </>
  );
}

function SpotRig({ s, showHelper }: RigProps) {
  const ref = useRef<THREE.SpotLight>(null!);
  useHelper(showHelper && ref, THREE.SpotLightHelper);
  return (
    <>
      <spotLight
        ref={ref}
        color={s.color}
        intensity={s.intensity}
        position={s.position}
        angle={s.angle}
        penumbra={s.penumbra}
        decay={2}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0005}
      />
      {showHelper && <LightMarker position={s.position} color={s.color} />}
    </>
  );
}

function ActiveLight({ id, s, showHelper }: { id: LightId } & RigProps) {
  switch (id) {
    case "ambient":
      return <ambientLight color={s.color} intensity={s.intensity} />;
    case "hemisphere":
      return <HemisphereRig s={s} showHelper={showHelper} />;
    case "directional":
      return <DirectionalRig s={s} showHelper={showHelper} />;
    case "point":
      return <PointRig s={s} showHelper={showHelper} />;
    case "spot":
      return <SpotRig s={s} showHelper={showHelper} />;
  }
}

interface SceneProps {
  activeId: LightId;
  settings: LightSettings;
  showHelper: boolean;
  fillLight: boolean;
  sphereColor: string;
  roughness: number;
}

function Scene({ activeId, settings, showHelper, fillLight, sphereColor, roughness }: SceneProps) {
  return (
    <>
      <color attach="background" args={["#0f1117"]} />
      {fillLight && <ambientLight intensity={0.08} />}
      <ActiveLight id={activeId} s={settings} showHelper={showHelper} />

      <mesh castShadow receiveShadow>
        <sphereGeometry args={[1, 96, 64]} />
        <meshStandardMaterial color={sphereColor} roughness={roughness} metalness={0} />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y, 0]} receiveShadow>
        <planeGeometry args={[16, 16]} />
        <meshStandardMaterial color="#9ca3af" roughness={0.9} />
      </mesh>
      <gridHelper args={[16, 16, "#4b5563", "#374151"]} position={[0, FLOOR_Y + 0.002, 0]} />

      <OrbitControls enableDamping makeDefault target={[0, 0, 0]} maxPolarAngle={Math.PI * 0.49} />
    </>
  );
}

interface SliderProps {
  label: string;
  hint?: string;
  value: number;
  min: number;
  max: number;
  step: number;
  digits?: number;
  unit?: string;
  disabled?: boolean;
  onChange: (v: number) => void;
}

function Slider({ label, hint, value, min, max, step, digits = 2, unit, disabled, onChange }: SliderProps) {
  return (
    <label className={`block text-xs ${disabled ? "text-slate-300" : "text-slate-600"}`}>
      <div className="mb-1 flex items-center justify-between">
        <span className={`font-semibold ${disabled ? "text-slate-300" : "text-slate-700"}`}>{label}</span>
        <span className="font-mono">
          {value.toFixed(digits)}
          {unit ? ` ${unit}` : ""}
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
        className="w-full accent-slate-700 disabled:cursor-not-allowed"
      />
      {hint && <p className="mt-0.5 text-[11px] text-slate-400">{hint}</p>}
    </label>
  );
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <p className="mb-1 text-xs font-semibold text-slate-700">{label}</p>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-8 w-12 cursor-pointer rounded border border-slate-200 bg-transparent"
        />
        <span className="font-mono text-xs text-slate-500">{value}</span>
        <div className="ml-auto flex gap-1">
          {COLOR_PRESETS.map((c) => (
            <button
              key={c}
              onClick={() => onChange(c)}
              title={c}
              className={`h-5 w-5 rounded-full border ${
                value === c ? "border-slate-800 ring-2 ring-slate-300" : "border-slate-200"
              }`}
              style={{ background: c }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function Check({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  children: ReactNode;
}) {
  return (
    <label className="flex items-center gap-2 text-xs text-slate-600">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="accent-slate-700"
      />
      {children}
    </label>
  );
}

function ComparisonTable({ activeId }: { activeId: LightId }) {
  const yes = <span className="text-emerald-600">✓</span>;
  const no = <span className="text-slate-300">—</span>;
  const rows: { label: string; values: ReactNode[] }[] = [
    { label: "有位置", values: [no, no, no, yes, yes] },
    { label: "有方向", values: [no, yes, yes, no, yes] },
    { label: "距离衰减", values: [no, no, no, yes, yes] },
    { label: "投射阴影", values: LIGHTS.map((l) => (l.castShadow ? yes : no)) },
    {
      label: "性能开销",
      values: LIGHTS.map((l) => (
        <span key={l.id} className="text-amber-500">
          {"●".repeat(l.cost)}
        </span>
      )),
    },
  ];

  return (
    <table className="w-full text-center text-xs">
      <thead>
        <tr className="border-b border-slate-200 text-slate-500">
          <th className="py-1 text-left font-medium">特性</th>
          {LIGHTS.map((l) => (
            <th
              key={l.id}
              className={`px-1 py-1 font-semibold ${l.id === activeId ? "text-slate-900" : "text-slate-500"}`}
            >
              {l.name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.label} className="border-b border-slate-100 last:border-0">
            <td className="py-1 text-left whitespace-nowrap text-slate-500">{r.label}</td>
            {r.values.map((v, i) => (
              <td key={LIGHTS[i].id} className={`px-1 py-1 ${LIGHTS[i].id === activeId ? "bg-slate-50" : ""}`}>
                {v}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function IlluminationReadout({ meta, s }: { meta: LightMeta; s: LightSettings }) {
  const distance = Math.hypot(...s.position);
  if (meta.id === "point" || meta.id === "spot") {
    const arriving = s.intensity / Math.max(distance - 1, 0.01) ** 2;
    return (
      <p className="mt-1 font-mono text-[11px] text-slate-500">
        到球面最近距离 d ≈ {(distance - 1).toFixed(2)}，到达亮度 ≈ I / d² = {s.intensity.toFixed(0)} /{" "}
        {Math.max(distance - 1, 0.01).toFixed(2)}² ≈ {arriving.toFixed(2)}
      </p>
    );
  }
  if (meta.id === "directional" || meta.id === "hemisphere") {
    const dir = s.position.map((v) => v / (distance || 1));
    return (
      <p className="mt-1 font-mono text-[11px] text-slate-500">
        光线方向（单位向量）= ({dir.map((v) => (-v).toFixed(2)).join(", ")})，与距离无关
      </p>
    );
  }
  return <p className="mt-1 font-mono text-[11px] text-slate-500">所有表面接收到的亮度 = {s.intensity.toFixed(2)}</p>;
}

function LightLab() {
  const [activeId, setActiveId] = useState<LightId>("directional");
  const [allSettings, setAllSettings] = useState(INITIAL_SETTINGS);
  const [showHelper, setShowHelper] = useState(true);
  const [fillLight, setFillLight] = useState(false);
  const [sphereColor, setSphereColor] = useState("#ffffff");
  const [roughness, setRoughness] = useState(0.35);

  const meta = LIGHTS.find((l) => l.id === activeId)!;
  const s = allSettings[activeId];

  const update = <K extends keyof LightSettings>(key: K, value: LightSettings[K]) =>
    setAllSettings((prev) => ({ ...prev, [activeId]: { ...prev[activeId], [key]: value } }));

  const updateAxis = (axis: 0 | 1 | 2, value: number) => {
    const next = [...s.position] as Vec3;
    next[axis] = value;
    update("position", next);
  };

  return (
    <div className="flex h-screen w-screen bg-[#f5f7fb] text-slate-800">
      <div className="relative flex-1">
        <Canvas shadows="percentage" camera={{ position: [9, 7, 12], fov: 45, near: 0.1, far: 100 }}>
          <Scene
            activeId={activeId}
            settings={s}
            showHelper={showHelper}
            fillLight={fillLight}
            sphereColor={sphereColor}
            roughness={roughness}
          />
        </Canvas>

        <div className="absolute top-4 left-4 max-w-md rounded-xl bg-white/85 p-3 shadow-md backdrop-blur">
          <h1 className="text-base font-bold">Lesson 08 · 灯光实验室</h1>
          <p className="mt-1 text-xs text-slate-500">
            场景中只有当前选中的一种灯光，球体的明暗、高光和地面阴影全部来自它。拖拽旋转视角，滚轮缩放。
          </p>
        </div>

        <div className="absolute bottom-4 left-1/2 w-[min(680px,92%)] -translate-x-1/2 rounded-xl bg-white/90 p-3 shadow-md backdrop-blur">
          <div className="flex items-baseline gap-2">
            <span className="text-sm font-bold">{meta.name}</span>
            <span className="font-mono text-xs text-slate-500">THREE.{meta.className}</span>
            <span className="ml-auto text-xs text-slate-500">{meta.analogy}</span>
          </div>
          <p className="mt-1 text-xs text-slate-600">{meta.summary}</p>
          <IlluminationReadout meta={meta} s={s} />
        </div>
      </div>

      <aside className="flex w-96 shrink-0 flex-col gap-5 overflow-y-auto border-l border-slate-200 bg-white p-4">
        <section>
          <h2 className="mb-2 text-sm font-semibold text-slate-700">选择灯光</h2>
          <div className="grid grid-cols-5 gap-1">
            {LIGHTS.map((l) => (
              <button
                key={l.id}
                onClick={() => setActiveId(l.id)}
                className={`rounded-lg px-1 py-2 text-xs font-semibold transition ${
                  l.id === activeId
                    ? "bg-slate-800 text-white shadow"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {l.name}
              </button>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-700">{meta.name}参数</h2>
            <button
              onClick={() =>
                setAllSettings((prev) => ({ ...prev, [activeId]: INITIAL_SETTINGS[activeId] }))
              }
              className="rounded bg-slate-100 px-2 py-0.5 text-xs hover:bg-slate-200"
            >
              重置
            </button>
          </div>

          <Slider
            label="强度 intensity"
            hint={
              meta.intensityRange.unit === "cd"
                ? "单位为坎德拉（cd），实际照到物体上的亮度还要除以距离的平方。"
                : undefined
            }
            value={s.intensity}
            min={meta.intensityRange.min}
            max={meta.intensityRange.max}
            step={meta.intensityRange.step}
            digits={meta.intensityRange.step >= 1 ? 0 : 2}
            unit={meta.intensityRange.unit}
            onChange={(v) => update("intensity", v)}
          />

          <ColorField
            label={activeId === "hemisphere" ? "天空色 color" : "颜色 color"}
            value={s.color}
            onChange={(v) => update("color", v)}
          />
          {activeId === "hemisphere" && (
            <ColorField label="地面色 groundColor" value={s.groundColor} onChange={(v) => update("groundColor", v)} />
          )}

          <div>
            <p className="mb-1 text-xs font-semibold text-slate-700">位置 position</p>
            <p className="mb-2 text-[11px] text-slate-400">{meta.positionMeaning}</p>
            <div className="flex flex-col gap-2">
              {(["X", "Y", "Z"] as const).map((axis, i) => (
                <Slider
                  key={axis}
                  label={axis}
                  value={s.position[i]}
                  min={i === 1 ? -0.5 : -6}
                  max={i === 1 ? 8 : 6}
                  step={0.05}
                  disabled={!meta.hasPosition}
                  onChange={(v) => updateAxis(i as 0 | 1 | 2, v)}
                />
              ))}
            </div>
          </div>

          {activeId === "spot" && (
            <>
              <Slider
                label="锥角 angle"
                hint="光锥的半角（弧度），最大 π/2。"
                value={s.angle}
                min={0.05}
                max={Math.PI / 2}
                step={0.01}
                onChange={(v) => update("angle", v)}
              />
              <Slider
                label="半影 penumbra"
                hint="0 = 边缘锐利，1 = 边缘完全柔化。"
                value={s.penumbra}
                min={0}
                max={1}
                step={0.01}
                onChange={(v) => update("penumbra", v)}
              />
            </>
          )}
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold text-slate-700">观察设置</h2>
          <Check checked={showHelper} onChange={setShowHelper}>
            显示灯光辅助线（Helper）与光源位置
          </Check>
          <Check checked={fillLight} onChange={setFillLight}>
            添加微弱补光（避免背光面纯黑）
          </Check>
          <ColorField label="球体颜色" value={sphereColor} onChange={setSphereColor} />
          <Slider
            label="球体粗糙度 roughness"
            hint="越小高光越集中、越亮；越大表面越哑光。"
            value={roughness}
            min={0}
            max={1}
            step={0.01}
            onChange={setRoughness}
          />
        </section>

        <section>
          <h2 className="mb-2 text-sm font-semibold text-slate-700">动手观察：{meta.name}</h2>
          <ul className="list-disc space-y-1 pl-4 text-xs text-slate-600">
            {meta.observe.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="mb-2 text-sm font-semibold text-slate-700">五种灯光对比</h2>
          <ComparisonTable activeId={activeId} />
        </section>
      </aside>
    </div>
  );
}

export default function ThreeLesson08Page() {
  const renderState = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );

  if (renderState === "server") {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#f5f7fb] text-gray-500">
        3D 场景加载中...
      </div>
    );
  }
  if (renderState === "no-webgl") {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#f5f7fb] text-gray-600">
        当前浏览器不支持 WebGL，无法显示 3D 场景。
      </div>
    );
  }
  return <LightLab />;
}
