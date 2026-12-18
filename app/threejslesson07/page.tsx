"use client";

import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { ContactShadows, OrbitControls, PerspectiveCamera } from "@react-three/drei";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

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

type MaterialId = "basic" | "lambert" | "phong" | "standard" | "physical";

interface MaterialMeta {
  id: MaterialId;
  name: string;
  className: string;
  model: string;
  lighting: string;
  usesMetalRough: boolean;
  cost: number;
  summary: string;
}

const MATERIALS: MaterialMeta[] = [
  {
    id: "basic",
    name: "Basic",
    className: "MeshBasicMaterial",
    model: "无光照",
    lighting: "不受灯光影响",
    usesMetalRough: false,
    cost: 1,
    summary: "只输出纯色，没有明暗，球体看起来像一个平面圆盘。适合 UI、线框、调试。",
  },
  {
    id: "lambert",
    name: "Lambert",
    className: "MeshLambertMaterial",
    model: "Lambert 漫反射",
    lighting: "只有漫反射，无高光",
    usesMetalRough: false,
    cost: 2,
    summary: "有明暗过渡但表面哑光，没有镜面高光。适合纸张、木头、墙面等粗糙物体。",
  },
  {
    id: "phong",
    name: "Phong",
    className: "MeshPhongMaterial",
    model: "Blinn-Phong",
    lighting: "漫反射 + 镜面高光",
    usesMetalRough: false,
    cost: 3,
    summary: "出现明亮的高光点，用 shininess 控制高光大小。本页把它映射为 (1 - roughness) × 150。",
  },
  {
    id: "standard",
    name: "Standard",
    className: "MeshStandardMaterial",
    model: "PBR 金属/粗糙度",
    lighting: "基于物理，能量守恒，反射环境",
    usesMetalRough: true,
    cost: 4,
    summary: "真正响应 metalness 与 roughness，可反射环境贴图。现代项目的默认首选。",
  },
  {
    id: "physical",
    name: "Physical",
    className: "MeshPhysicalMaterial",
    model: "PBR 扩展",
    lighting: "Standard + 清漆 / 光泽 / 透射等",
    usesMetalRough: true,
    cost: 5,
    summary: "在 Standard 基础上增加 clearcoat 清漆层、sheen、transmission 等，适合车漆、玻璃、布料。",
  },
];

const SPACING = 2.6;

interface MaterialParams {
  color: string;
  metalness: number;
  roughness: number;
  clearcoat: number;
}

const INITIAL_PARAMS: MaterialParams = {
  color: "#e0533d",
  metalness: 0.3,
  roughness: 0.35,
  clearcoat: 1,
};

const COLOR_PRESETS = ["#e0533d", "#f5b82e", "#3fb36b", "#2f7de1", "#8b5cf6", "#d9d9d9", "#c9a227"];

const phongShininess = (roughness: number) => Math.max(1, (1 - roughness) * 150);

function LabMaterial({
  id,
  params,
  envIntensity,
}: {
  id: MaterialId;
  params: MaterialParams;
  envIntensity: number;
}) {
  const { color, metalness, roughness, clearcoat } = params;
  switch (id) {
    case "basic":
      return <meshBasicMaterial color={color} />;
    case "lambert":
      return <meshLambertMaterial color={color} />;
    case "phong":
      return (
        <meshPhongMaterial color={color} specular="#ffffff" shininess={phongShininess(roughness)} />
      );
    case "standard":
      return (
        <meshStandardMaterial
          color={color}
          metalness={metalness}
          roughness={roughness}
          envMapIntensity={envIntensity}
        />
      );
    case "physical":
      return (
        <meshPhysicalMaterial
          color={color}
          metalness={metalness}
          roughness={roughness}
          clearcoat={clearcoat}
          clearcoatRoughness={0.05}
          envMapIntensity={envIntensity}
        />
      );
  }
}

function RoomEnvironmentMap() {
  const gl = useThree((s) => s.gl);

  const envTexture = useMemo(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const texture = pmrem.fromScene(room, 0.04).texture;
    room.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        (obj.material as THREE.Material).dispose();
      }
    });
    pmrem.dispose();
    return texture;
  }, [gl]);

  useEffect(() => () => envTexture.dispose(), [envTexture]);

  return <primitive attach="environment" object={envTexture} />;
}

function Label({ meta, active }: { meta: MaterialMeta; active: boolean }) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 168;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = active ? "#1e293b" : "rgba(255,255,255,0.92)";
    ctx.beginPath();
    ctx.roundRect(8, 8, 496, 152, 28);
    ctx.fill();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = active ? "#ffffff" : "#1e293b";
    ctx.font = "bold 60px system-ui, sans-serif";
    ctx.fillText(meta.name, 256, 62);
    ctx.fillStyle = active ? "#cbd5e1" : "#64748b";
    ctx.font = "34px system-ui, sans-serif";
    ctx.fillText(meta.model, 256, 124);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }, [meta, active]);

  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <sprite position={[0, -1.6, 0]} scale={[1.9, 0.62, 1]} raycast={() => null}>
      <spriteMaterial map={texture} transparent depthWrite={false} toneMapped={false} />
    </sprite>
  );
}

function FitCamera({ halfWidth, fov }: { halfWidth: number; fov: number }) {
  const aspect = useThree((s) => s.size.width / Math.max(1, s.size.height));
  const tan = Math.tan(THREE.MathUtils.degToRad(fov / 2));
  const distance = Math.max(9, halfWidth / (tan * aspect) + 1.2);
  return <PerspectiveCamera makeDefault fov={fov} near={0.1} far={100} position={[0, 1.6, distance]} />;
}

interface SceneProps {
  params: MaterialParams;
  envEnabled: boolean;
  envIntensity: number;
  lightIntensity: number;
  focusId: MaterialId | null;
  onFocus: (id: MaterialId) => void;
}

function Scene({ params, envEnabled, envIntensity, lightIntensity, focusId, onFocus }: SceneProps) {
  const geometry = useMemo(() => new THREE.SphereGeometry(1, 64, 48), []);
  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <>
      <FitCamera halfWidth={((MATERIALS.length - 1) / 2) * SPACING + 1.2} fov={45} />
      <color attach="background" args={["#eef1f6"]} />
      {envEnabled && <RoomEnvironmentMap />}

      <ambientLight intensity={0.25 * lightIntensity} />
      <directionalLight position={[4, 6, 5]} intensity={2.2 * lightIntensity} />
      <pointLight position={[-6, 2, 4]} intensity={30 * lightIntensity} color="#9cc4ff" />

      {MATERIALS.map((meta, i) => {
        const x = (i - (MATERIALS.length - 1) / 2) * SPACING;
        const active = focusId === meta.id;
        return (
          <group key={meta.id} position={[x, 0, 0]}>
            <mesh
              geometry={geometry}
              scale={active ? 1.08 : 1}
              onClick={(e) => {
                e.stopPropagation();
                onFocus(meta.id);
              }}
            >
              <LabMaterial id={meta.id} params={params} envIntensity={envIntensity} />
            </mesh>
            <Label meta={meta} active={active} />
          </group>
        );
      })}

      <ContactShadows position={[0, -1.05, 0]} scale={16} blur={2.4} opacity={0.35} far={3} />
      <OrbitControls enableDamping makeDefault target={[0, 0, 0]} />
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
  onChange: (v: number) => void;
}

function Slider({ label, hint, value, min, max, step, onChange }: SliderProps) {
  return (
    <label className="block text-xs text-slate-600">
      <div className="mb-1 flex items-center justify-between">
        <span className="font-semibold text-slate-700">{label}</span>
        <span className="font-mono">{value.toFixed(2)}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-slate-700"
      />
      {hint && <p className="mt-0.5 text-[11px] text-slate-400">{hint}</p>}
    </label>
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

function ComparisonTable({ params }: { params: MaterialParams }) {
  const shininess = phongShininess(params.roughness);
  const cell = (ok: boolean, text?: string) => (
    <span className={ok ? "text-emerald-600" : "text-slate-300"}>{text ?? (ok ? "✓" : "—")}</span>
  );

  const rows: { label: string; values: ReactNode[] }[] = [
    { label: "受灯光影响", values: [cell(false), cell(true), cell(true), cell(true), cell(true)] },
    { label: "镜面高光", values: [cell(false), cell(false), cell(true), cell(true), cell(true)] },
    {
      label: "color",
      values: MATERIALS.map((m) => (
        <span key={m.id} className="inline-block h-3 w-3 rounded-sm border border-slate-300" style={{ background: params.color }} />
      )),
    },
    {
      label: "metalness",
      values: MATERIALS.map((m) => cell(m.usesMetalRough, m.usesMetalRough ? params.metalness.toFixed(2) : undefined)),
    },
    {
      label: "roughness",
      values: MATERIALS.map((m) =>
        m.id === "phong"
          ? cell(true, `≈${shininess.toFixed(0)}*`)
          : cell(m.usesMetalRough, m.usesMetalRough ? params.roughness.toFixed(2) : undefined),
      ),
    },
    {
      label: "环境反射",
      values: [cell(false), cell(false), cell(false), cell(true), cell(true)],
    },
    {
      label: "clearcoat",
      values: MATERIALS.map((m) => cell(m.id === "physical", m.id === "physical" ? params.clearcoat.toFixed(2) : undefined)),
    },
    {
      label: "性能开销",
      values: MATERIALS.map((m) => (
        <span key={m.id} className="font-mono text-amber-500">
          {"●".repeat(m.cost)}
        </span>
      )),
    },
  ];

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-center text-xs">
        <thead>
          <tr className="border-b border-slate-200 text-slate-500">
            <th className="py-1 text-left font-medium">特性</th>
            {MATERIALS.map((m) => (
              <th key={m.id} className="px-1 py-1 font-semibold text-slate-700">
                {m.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label} className="border-b border-slate-100 last:border-0">
              <td className="py-1 text-left whitespace-nowrap text-slate-500">{r.label}</td>
              {r.values.map((v, i) => (
                <td key={MATERIALS[i].id} className="px-1 py-1 font-mono">
                  {v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-1 text-[11px] text-slate-400">
        * Phong 没有 roughness，本页用 shininess = (1 − roughness) × 150 模拟。
      </p>
    </div>
  );
}

function MaterialLab() {
  const [params, setParams] = useState<MaterialParams>(INITIAL_PARAMS);
  const [envEnabled, setEnvEnabled] = useState(true);
  const [envIntensity, setEnvIntensity] = useState(0.8);
  const [lightIntensity, setLightIntensity] = useState(1);
  const [focusId, setFocusId] = useState<MaterialId | null>("standard");
  const update = <K extends keyof MaterialParams>(key: K, value: MaterialParams[K]) =>
    setParams((prev) => ({ ...prev, [key]: value }));

  const focusMeta = MATERIALS.find((m) => m.id === focusId) ?? null;

  return (
    <div className="flex h-screen w-screen bg-[#f5f7fb] text-slate-800">
      <div className="relative flex-1">
        <Canvas>
          <Scene
            params={params}
            envEnabled={envEnabled}
            envIntensity={envIntensity}
            lightIntensity={lightIntensity}
            focusId={focusId}
            onFocus={setFocusId}
          />
        </Canvas>

        <div className="absolute top-4 left-4 max-w-md rounded-xl bg-white/85 p-3 shadow-md backdrop-blur">
          <h1 className="text-base font-bold">Lesson 07 · 材质对比实验室</h1>
          <p className="mt-1 text-xs text-slate-500">
            五个球体共用同一个 SphereGeometry 和同一套灯光，只有材质不同。点击球体查看说明，拖拽旋转视角。
          </p>
        </div>

        {focusMeta && (
          <div className="absolute bottom-4 left-1/2 w-[min(640px,90%)] -translate-x-1/2 rounded-xl bg-white/90 p-3 shadow-md backdrop-blur">
            <div className="flex items-baseline gap-2">
              <span className="text-sm font-bold">{focusMeta.name}</span>
              <span className="font-mono text-xs text-slate-500">THREE.{focusMeta.className}</span>
              <span className="ml-auto text-xs text-slate-500">{focusMeta.lighting}</span>
            </div>
            <p className="mt-1 text-xs text-slate-600">{focusMeta.summary}</p>
          </div>
        )}
      </div>

      <aside className="flex w-96 shrink-0 flex-col gap-5 overflow-y-auto border-l border-slate-200 bg-white p-4">
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-700">材质参数（实时同步到五个球）</h2>
            <button
              onClick={() => setParams(INITIAL_PARAMS)}
              className="rounded bg-slate-100 px-2 py-0.5 text-xs hover:bg-slate-200"
            >
              重置
            </button>
          </div>

          <div className="mb-3">
            <p className="mb-1 text-xs font-semibold text-slate-700">颜色 color</p>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={params.color}
                onChange={(e) => update("color", e.target.value)}
                className="h-8 w-12 cursor-pointer rounded border border-slate-200 bg-transparent"
              />
              <span className="font-mono text-xs text-slate-500">{params.color}</span>
              <div className="ml-auto flex gap-1">
                {COLOR_PRESETS.map((c) => (
                  <button
                    key={c}
                    onClick={() => update("color", c)}
                    title={c}
                    className={`h-5 w-5 rounded-full border ${
                      params.color === c ? "border-slate-800 ring-2 ring-slate-300" : "border-slate-200"
                    }`}
                    style={{ background: c }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <Slider
              label="金属度 metalness"
              hint="仅 Standard / Physical 生效。1 = 金属，漫反射消失，颜色进入反射。"
              value={params.metalness}
              min={0}
              max={1}
              step={0.01}
              onChange={(v) => update("metalness", v)}
            />
            <Slider
              label="粗糙度 roughness"
              hint="Standard / Physical 生效；Phong 映射为 shininess。0 = 镜面，1 = 完全哑光。"
              value={params.roughness}
              min={0}
              max={1}
              step={0.01}
              onChange={(v) => update("roughness", v)}
            />
            <Slider
              label="清漆 clearcoat"
              hint="仅 Physical 拥有：在表面再覆盖一层透明光滑涂层，类似车漆。"
              value={params.clearcoat}
              min={0}
              max={1}
              step={0.01}
              onChange={(v) => update("clearcoat", v)}
            />
          </div>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold text-slate-700">光照环境（五个球完全相同）</h2>
          <Slider
            label="直接光强度"
            hint="环境光 + 平行光 + 蓝色点光源，整体倍率。Basic 不受影响。"
            value={lightIntensity}
            min={0}
            max={2}
            step={0.01}
            onChange={setLightIntensity}
          />
          <Check checked={envEnabled} onChange={setEnvEnabled}>
            启用环境贴图 scene.environment（RoomEnvironment）
          </Check>
          {envEnabled && (
            <Slider
              label="环境反射强度 envMapIntensity"
              hint="只有 PBR 材质会读取 scene.environment，金属球没有它会发黑。"
              value={envIntensity}
              min={0}
              max={2}
              step={0.01}
              onChange={setEnvIntensity}
            />
          )}
        </section>

        <section>
          <h2 className="mb-2 text-sm font-semibold text-slate-700">五种材质的区别</h2>
          <ComparisonTable params={params} />
        </section>

        <section>
          <h2 className="mb-2 text-sm font-semibold text-slate-700">动手实验</h2>
          <ul className="list-disc space-y-1 pl-4 text-xs text-slate-600">
            <li>把直接光强度拖到 0：只有 Basic 仍然是原色，其余变暗（PBR 球仍有环境反射）。</li>
            <li>metalness = 1、roughness = 0：Standard / Physical 变成镜面金属，前三个毫无变化。</li>
            <li>关闭环境贴图再设 metalness = 1：金属球几乎全黑——金属需要“可反射的环境”。</li>
            <li>roughness = 1、clearcoat = 1：Standard 哑光，Physical 外面仍有一层亮清漆。</li>
          </ul>
        </section>
      </aside>
    </div>
  );
}

export default function ThreeLesson07Page() {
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
  return <MaterialLab />;
}

