"use client";

import { useState, useSyncExternalStore } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Grid } from "@react-three/drei";
import { DoubleSide } from "three";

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

type GeometryKind = "box" | "sphere" | "cylinder" | "cone" | "torus" | "plane";

type ParamSpec = {
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
};

type GeometryDef = {
  kind: GeometryKind;
  name: string;
  threeName: string;
  icon: string;
  color: string;
  params: ParamSpec[];
};

const GEOMETRIES: GeometryDef[] = [
  {
    kind: "box",
    name: "立方体",
    threeName: "BoxGeometry",
    icon: "■",
    color: "#f97316",
    params: [
      { key: "width", label: "宽度 width", min: 0.2, max: 4, step: 0.1, defaultValue: 2 },
      { key: "height", label: "高度 height", min: 0.2, max: 4, step: 0.1, defaultValue: 2 },
      { key: "depth", label: "深度 depth", min: 0.2, max: 4, step: 0.1, defaultValue: 2 },
      { key: "widthSegments", label: "宽度分段", min: 1, max: 10, step: 1, defaultValue: 1 },
      { key: "heightSegments", label: "高度分段", min: 1, max: 10, step: 1, defaultValue: 1 },
      { key: "depthSegments", label: "深度分段", min: 1, max: 10, step: 1, defaultValue: 1 },
    ],
  },
  {
    kind: "sphere",
    name: "球体",
    threeName: "SphereGeometry",
    icon: "●",
    color: "#3b82f6",
    params: [
      { key: "radius", label: "半径 radius", min: 0.2, max: 3, step: 0.1, defaultValue: 1.5 },
      { key: "widthSegments", label: "经线分段", min: 3, max: 64, step: 1, defaultValue: 32 },
      { key: "heightSegments", label: "纬线分段", min: 2, max: 64, step: 1, defaultValue: 16 },
    ],
  },
  {
    kind: "cylinder",
    name: "圆柱体",
    threeName: "CylinderGeometry",
    icon: "▮",
    color: "#22c55e",
    params: [
      { key: "radiusTop", label: "顶部半径", min: 0, max: 3, step: 0.1, defaultValue: 1 },
      { key: "radiusBottom", label: "底部半径", min: 0, max: 3, step: 0.1, defaultValue: 1 },
      { key: "height", label: "高度 height", min: 0.2, max: 5, step: 0.1, defaultValue: 2.5 },
      { key: "radialSegments", label: "径向分段", min: 3, max: 64, step: 1, defaultValue: 32 },
      { key: "heightSegments", label: "高度分段", min: 1, max: 10, step: 1, defaultValue: 1 },
    ],
  },
  {
    kind: "cone",
    name: "圆锥体",
    threeName: "ConeGeometry",
    icon: "▲",
    color: "#eab308",
    params: [
      { key: "radius", label: "底面半径", min: 0.2, max: 3, step: 0.1, defaultValue: 1.2 },
      { key: "height", label: "高度 height", min: 0.2, max: 5, step: 0.1, defaultValue: 2.5 },
      { key: "radialSegments", label: "径向分段", min: 3, max: 64, step: 1, defaultValue: 32 },
      { key: "heightSegments", label: "高度分段", min: 1, max: 10, step: 1, defaultValue: 1 },
    ],
  },
  {
    kind: "torus",
    name: "圆环",
    threeName: "TorusGeometry",
    icon: "◎",
    color: "#a855f7",
    params: [
      { key: "radius", label: "圆环半径", min: 0.3, max: 3, step: 0.1, defaultValue: 1.3 },
      { key: "tube", label: "管道半径", min: 0.05, max: 1.5, step: 0.05, defaultValue: 0.4 },
      { key: "radialSegments", label: "管道截面分段", min: 3, max: 32, step: 1, defaultValue: 16 },
      { key: "tubularSegments", label: "圆周分段", min: 3, max: 128, step: 1, defaultValue: 64 },
      { key: "arc", label: "圆心角 (度)", min: 10, max: 360, step: 5, defaultValue: 360 },
    ],
  },
  {
    kind: "plane",
    name: "平面",
    threeName: "PlaneGeometry",
    icon: "▭",
    color: "#ec4899",
    params: [
      { key: "width", label: "宽度 width", min: 0.2, max: 5, step: 0.1, defaultValue: 3 },
      { key: "height", label: "高度 height", min: 0.2, max: 5, step: 0.1, defaultValue: 3 },
      { key: "widthSegments", label: "宽度分段", min: 1, max: 20, step: 1, defaultValue: 4 },
      { key: "heightSegments", label: "高度分段", min: 1, max: 20, step: 1, defaultValue: 4 },
    ],
  },
];

type ParamValues = Record<string, number>;

function defaultParams(def: GeometryDef): ParamValues {
  return Object.fromEntries(def.params.map((p) => [p.key, p.defaultValue]));
}

function buildInitialParams(): Record<GeometryKind, ParamValues> {
  return Object.fromEntries(
    GEOMETRIES.map((def) => [def.kind, defaultParams(def)]),
  ) as Record<GeometryKind, ParamValues>;
}

function GeometryNode({ kind, p }: { kind: GeometryKind; p: ParamValues }) {
  switch (kind) {
    case "box":
      return (
        <boxGeometry
          args={[p.width, p.height, p.depth, p.widthSegments, p.heightSegments, p.depthSegments]}
        />
      );
    case "sphere":
      return <sphereGeometry args={[p.radius, p.widthSegments, p.heightSegments]} />;
    case "cylinder":
      return (
        <cylinderGeometry
          args={[p.radiusTop, p.radiusBottom, p.height, p.radialSegments, p.heightSegments]}
        />
      );
    case "cone":
      return (
        <coneGeometry args={[p.radius, p.height, p.radialSegments, p.heightSegments]} />
      );
    case "torus":
      return (
        <torusGeometry
          args={[p.radius, p.tube, p.radialSegments, p.tubularSegments, (p.arc * Math.PI) / 180]}
        />
      );
    case "plane":
      return (
        <planeGeometry args={[p.width, p.height, p.widthSegments, p.heightSegments]} />
      );
  }
}

function Scene({
  def,
  params,
  wireframe,
  scale,
}: {
  def: GeometryDef;
  params: ParamValues;
  wireframe: boolean;
  scale: number;
}) {
  return (
    <>
      <color attach="background" args={["#0f172a"]} />
      <ambientLight intensity={0.45} />
      <directionalLight position={[5, 8, 5]} intensity={1.2} />
      <directionalLight position={[-5, -3, -5]} intensity={0.4} />
      <mesh scale={scale}>
        <GeometryNode kind={def.kind} p={params} />
        <meshStandardMaterial
          color={def.color}
          wireframe={wireframe}
          side={DoubleSide}
          roughness={0.4}
          metalness={0.15}
        />
      </mesh>
      <Grid
        position={[0, -2.5, 0]}
        args={[20, 20]}
        cellColor="#334155"
        sectionColor="#475569"
        fadeDistance={25}
        infiniteGrid
      />
      <axesHelper args={[3]} />
      <OrbitControls enableDamping minDistance={2} maxDistance={20} />
    </>
  );
}

function formatValue(spec: ParamSpec, value: number): string {
  return spec.step >= 1 ? String(value) : value.toFixed(2);
}

export default function ThreeLesson05Page() {
  const renderState = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );

  const [kind, setKind] = useState<GeometryKind>("box");
  const [allParams, setAllParams] = useState(buildInitialParams);
  const [wireframe, setWireframe] = useState(false);
  const [scale, setScale] = useState(1);

  const def = GEOMETRIES.find((g) => g.kind === kind)!;
  const params = allParams[kind];

  const updateParam = (key: string, value: number) => {
    setAllParams((prev) => ({ ...prev, [kind]: { ...prev[kind], [key]: value } }));
  };

  const resetParams = () => {
    setAllParams((prev) => ({ ...prev, [kind]: defaultParams(def) }));
    setScale(1);
  };

  const codeSnippet = `new THREE.${def.threeName}(${def.params
    .map((s) =>
      s.key === "arc"
        ? `${((params[s.key] * Math.PI) / 180).toFixed(2)}`
        : formatValue(s, params[s.key]),
    )
    .join(", ")})`;

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-950 text-slate-100">
      <aside className="flex w-80 shrink-0 flex-col gap-5 overflow-y-auto border-r border-slate-800 bg-slate-900 p-5">
        <div>
          <h1 className="text-xl font-bold">Three.js 几何体实验室</h1>
          <p className="mt-1 text-xs text-slate-400">
            拖动鼠标旋转视角，滚轮缩放，右键平移
          </p>
        </div>

        <section>
          <h2 className="mb-2 text-sm font-semibold text-slate-300">选择几何体</h2>
          <div className="grid grid-cols-2 gap-2">
            {GEOMETRIES.map((g) => (
              <button
                key={g.kind}
                onClick={() => setKind(g.kind)}
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition ${
                  g.kind === kind
                    ? "border-sky-400 bg-sky-500/20 text-white"
                    : "border-slate-700 bg-slate-800 text-slate-300 hover:border-slate-500"
                }`}
              >
                <span style={{ color: g.color }}>{g.icon}</span>
                {g.name}
              </button>
            ))}
          </div>
        </section>

        <section>
          <h2 className="mb-2 text-sm font-semibold text-slate-300">渲染模式</h2>
          <div className="flex rounded-lg bg-slate-800 p-1">
            {[
              { label: "实体模式", value: false },
              { label: "线框模式", value: true },
            ].map((m) => (
              <button
                key={m.label}
                onClick={() => setWireframe(m.value)}
                className={`flex-1 rounded-md py-1.5 text-sm transition ${
                  wireframe === m.value
                    ? "bg-sky-500 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </section>

        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-300">尺寸调节</h2>
            <button
              onClick={resetParams}
              className="rounded border border-slate-600 px-2 py-0.5 text-xs text-slate-300 hover:bg-slate-800"
            >
              重置
            </button>
          </div>
          <div className="flex flex-col gap-3">
            <label className="block">
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-slate-400">整体缩放 scale</span>
                <span className="font-mono text-sky-300">{scale.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.2}
                max={2}
                step={0.05}
                value={scale}
                onChange={(e) => setScale(Number(e.target.value))}
                className="w-full accent-sky-500"
              />
            </label>
            {def.params.map((spec) => (
              <label key={`${kind}-${spec.key}`} className="block">
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-slate-400">{spec.label}</span>
                  <span className="font-mono text-sky-300">
                    {formatValue(spec, params[spec.key])}
                  </span>
                </div>
                <input
                  type="range"
                  min={spec.min}
                  max={spec.max}
                  step={spec.step}
                  value={params[spec.key]}
                  onChange={(e) => updateParam(spec.key, Number(e.target.value))}
                  className="w-full accent-sky-500"
                />
              </label>
            ))}
          </div>
        </section>
      </aside>

      <main className="relative flex-1">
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
          <Canvas camera={{ position: [4, 3, 6], fov: 50, near: 0.1, far: 100 }}>
            <Scene def={def} params={params} wireframe={wireframe} scale={scale} />
          </Canvas>
        )}

        <div className="pointer-events-none absolute right-4 top-4 w-72 rounded-xl border border-slate-700 bg-slate-900/85 p-4 text-sm backdrop-blur">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-semibold">
              <span style={{ color: def.color }}>{def.icon}</span> {def.name}
            </span>
            <span className="rounded bg-slate-800 px-2 py-0.5 text-xs text-slate-400">
              {wireframe ? "线框" : "实体"}
            </span>
          </div>
          <div className="mb-2 font-mono text-xs text-sky-300">{def.threeName}</div>
          <table className="w-full text-xs">
            <tbody>
              {def.params.map((spec) => (
                <tr key={spec.key} className="border-t border-slate-800">
                  <td className="py-1 font-mono text-slate-400">{spec.key}</td>
                  <td className="py-1 text-right font-mono text-slate-100">
                    {formatValue(spec, params[spec.key])}
                  </td>
                </tr>
              ))}
              <tr className="border-t border-slate-800">
                <td className="py-1 font-mono text-slate-400">scale</td>
                <td className="py-1 text-right font-mono text-slate-100">
                  {scale.toFixed(2)}
                </td>
              </tr>
            </tbody>
          </table>
          <pre className="mt-3 whitespace-pre-wrap break-all rounded bg-slate-950 p-2 font-mono text-[11px] text-emerald-300">
            {codeSnippet}
          </pre>
        </div>
      </main>
    </div>
  );
}
