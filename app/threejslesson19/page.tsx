"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import * as THREE from "three";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { VertexNormalsHelper } from "three/examples/jsm/helpers/VertexNormalsHelper.js";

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

type FunctionId = "sincos" | "paraboloid" | "ripple";
type DisplayMode = "solid" | "wireframe" | "both";

interface SurfaceFunction {
  id: FunctionId;
  label: string;
  formula: string;
  fn: (x: number, y: number) => number;
}

const FUNCTIONS: SurfaceFunction[] = [
  {
    id: "sincos",
    label: "正弦余弦波",
    formula: "z = sin(x) · cos(y)",
    fn: (x, y) => Math.sin(x) * Math.cos(y),
  },
  {
    id: "paraboloid",
    label: "旋转抛物面",
    formula: "z = x² + y²",
    fn: (x, y) => x * x + y * y,
  },
  {
    id: "ripple",
    label: "水波纹",
    formula: "z = sin(√(x² + y²))",
    fn: (x, y) => Math.sin(Math.sqrt(x * x + y * y)),
  },
];

interface SurfaceParams {
  fn: (x: number, y: number) => number;
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  segments: number;
  zScale: number;
}

interface SurfaceStats {
  vertices: number;
  triangles: number;
  zMin: number;
  zMax: number;
}

/**
 * 网格顶点 (i, j) 对应 x = xMin + i·dx, y = yMin + j·dy，
 * 存放在下标 j·(n+1) + i 处；每个小方格拆成两个三角形。
 * 法线取自曲面 F(x,y,z) = s·f(x,y) − z 的梯度：n ∝ (−s·∂f/∂x, −s·∂f/∂y, 1)，
 * 偏导用中心差分求，这样在 r = 0 这类不可导点也不会出现 NaN。
 */
function buildSurfaceGeometry(params: SurfaceParams): {
  geometry: THREE.BufferGeometry;
  stats: SurfaceStats;
} {
  const { fn, xMin, xMax, yMin, yMax, segments: n, zScale } = params;
  const count = (n + 1) * (n + 1);
  const dx = (xMax - xMin) / n;
  const dy = (yMax - yMin) / n;
  const hx = dx * 0.5;
  const hy = dy * 0.5;

  const positions = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const heights = new Float32Array(count);

  let zMin = Infinity;
  let zMax = -Infinity;

  for (let j = 0; j <= n; j++) {
    const y = yMin + j * dy;
    for (let i = 0; i <= n; i++) {
      const x = xMin + i * dx;
      const k = j * (n + 1) + i;
      const z = fn(x, y);
      heights[k] = z;
      if (z < zMin) zMin = z;
      if (z > zMax) zMax = z;

      positions[k * 3] = x;
      positions[k * 3 + 1] = y;
      positions[k * 3 + 2] = z * zScale;

      const fx = (fn(x + hx, y) - fn(x - hx, y)) / (2 * hx);
      const fy = (fn(x, y + hy) - fn(x, y - hy)) / (2 * hy);
      const nx = -zScale * fx;
      const ny = -zScale * fy;
      const len = Math.hypot(nx, ny, 1);
      normals[k * 3] = nx / len;
      normals[k * 3 + 1] = ny / len;
      normals[k * 3 + 2] = 1 / len;
    }
  }

  const color = new THREE.Color();
  const range = zMax - zMin || 1;
  for (let k = 0; k < count; k++) {
    const t = (heights[k] - zMin) / range;
    color.setHSL(0.66 * (1 - t), 0.75, 0.5);
    colors[k * 3] = color.r;
    colors[k * 3 + 1] = color.g;
    colors[k * 3 + 2] = color.b;
  }

  const indices = new Uint32Array(n * n * 6);
  let p = 0;
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i;
      const b = a + 1;
      const c = a + (n + 1);
      const d = c + 1;
      // 逆时针绕序（从 +z 方向看），与法线朝向一致
      indices[p++] = a;
      indices[p++] = b;
      indices[p++] = d;
      indices[p++] = a;
      indices[p++] = d;
      indices[p++] = c;
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  return {
    geometry,
    stats: { vertices: count, triangles: n * n * 2, zMin, zMax },
  };
}

function NormalsHelper({
  mesh,
  size,
}: {
  mesh: THREE.Mesh | null;
  size: number;
}) {
  const scene = useThree((state) => state.scene);

  useEffect(() => {
    if (!mesh) return;
    const helper = new VertexNormalsHelper(mesh, size, 0xffdd00);
    scene.add(helper);
    return () => {
      scene.remove(helper);
      helper.dispose();
    };
  }, [mesh, size, scene]);

  return null;
}

function AxisLabel({
  position,
  text,
  color,
}: {
  position: [number, number, number];
  text: string;
  color: string;
}) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.font = "bold 48px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 6;
      ctx.strokeStyle = "#000";
      ctx.strokeText(text, 32, 34);
      ctx.fillStyle = color;
      ctx.fillText(text, 32, 34);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [text, color]);

  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <sprite position={position} scale={[0.6, 0.6, 0.6]}>
      <spriteMaterial map={texture} depthTest={false} transparent />
    </sprite>
  );
}

function Axes({ length }: { length: number }) {
  const gridSize = Math.ceil(length * 2);
  return (
    <group>
      <axesHelper args={[length]} />
      <gridHelper
        args={[gridSize, gridSize, "#555", "#333"]}
        rotation={[Math.PI / 2, 0, 0]}
      />
      <AxisLabel position={[length + 0.4, 0, 0]} text="X" color="#ff5555" />
      <AxisLabel position={[0, length + 0.4, 0]} text="Y" color="#55ff55" />
      <AxisLabel position={[0, 0, length + 0.4]} text="Z" color="#5599ff" />
    </group>
  );
}

function Surface({
  geometry,
  mode,
  showNormals,
  normalSize,
}: {
  geometry: THREE.BufferGeometry;
  mode: DisplayMode;
  showNormals: boolean;
  normalSize: number;
}) {
  const [mesh, setMesh] = useState<THREE.Mesh | null>(null);

  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <group>
      <mesh ref={setMesh} geometry={geometry} visible={mode !== "wireframe"}>
        <meshStandardMaterial
          vertexColors
          side={THREE.DoubleSide}
          roughness={0.45}
          metalness={0.1}
          polygonOffset
          polygonOffsetFactor={1}
          polygonOffsetUnits={1}
        />
      </mesh>
      {mode !== "solid" && (
        <mesh geometry={geometry}>
          <meshBasicMaterial
            wireframe
            vertexColors={mode === "wireframe"}
            color={mode === "wireframe" ? "#ffffff" : "#111111"}
            transparent={mode === "both"}
            opacity={mode === "both" ? 0.35 : 1}
          />
        </mesh>
      )}
      {showNormals && (
        <NormalsHelper key={geometry.uuid} mesh={mesh} size={normalSize} />
      )}
    </group>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  format = (v) => v.toFixed(1),
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
}) {
  return (
    <label className="block">
      <div className="mb-1 flex justify-between text-xs text-gray-300">
        <span>{label}</span>
        <span className="font-mono text-white">{format(value)}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-sky-400"
      />
    </label>
  );
}

export default function ThreeLesson21Page() {
  const renderState = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );

  const [functionId, setFunctionId] = useState<FunctionId>("sincos");
  const [xMin, setXMin] = useState(-Math.PI);
  const [xMax, setXMax] = useState(Math.PI);
  const [yMin, setYMin] = useState(-Math.PI);
  const [yMax, setYMax] = useState(Math.PI);
  const [segments, setSegments] = useState(60);
  const [zScale, setZScale] = useState(1);
  const [mode, setMode] = useState<DisplayMode>("solid");
  const [showNormals, setShowNormals] = useState(false);

  const current = FUNCTIONS.find((f) => f.id === functionId) ?? FUNCTIONS[0];

  // BufferGeometry 构造时会用 Math.random() 生成 uuid，只能在客户端创建
  const surface = useMemo(
    () =>
      renderState === "webgl"
        ? buildSurfaceGeometry({
            fn: current.fn,
            xMin,
            xMax,
            yMin,
            yMax,
            segments,
            zScale,
          })
        : null,
    [renderState, current, xMin, xMax, yMin, yMax, segments, zScale],
  );

  const axisLength =
    Math.max(Math.abs(xMin), xMax, Math.abs(yMin), yMax, 2) + 0.5;
  const normalSize = Math.min(xMax - xMin, yMax - yMin) / segments;

  const selectFunction = (id: FunctionId) => {
    setFunctionId(id);
    // 抛物面增长很快，切换时给出合适的默认缩放
    setZScale(id === "paraboloid" ? 0.2 : 1);
  };

  const resetRange = () => {
    setXMin(-Math.PI);
    setXMax(Math.PI);
    setYMin(-Math.PI);
    setYMax(Math.PI);
  };

  const modes: { id: DisplayMode; label: string }[] = [
    { id: "solid", label: "实体" },
    { id: "wireframe", label: "线框" },
    { id: "both", label: "实体+线框" },
  ];

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#14161c] text-white">
      {renderState === "server" && (
        <div className="flex h-full items-center justify-center text-gray-400">
          3D 场景加载中...
        </div>
      )}
      {renderState === "no-webgl" && (
        <div className="flex h-full items-center justify-center text-gray-400">
          当前浏览器不支持 WebGL，无法显示 3D 场景。
        </div>
      )}
      {surface && (
        <Canvas
          camera={{
            position: [8, -9, 7],
            up: [0, 0, 1],
            fov: 50,
            near: 0.1,
            far: 500,
          }}
        >
          <color attach="background" args={["#14161c"]} />
          <ambientLight intensity={0.45} />
          <directionalLight position={[6, -4, 10]} intensity={1.4} />
          <directionalLight position={[-6, 6, -4]} intensity={0.4} />
          <Surface
            geometry={surface.geometry}
            mode={mode}
            showNormals={showNormals}
            normalSize={normalSize}
          />
          <Axes length={axisLength} />
          <OrbitControls enableDamping makeDefault />
        </Canvas>
      )}

      <div className="pointer-events-none absolute left-1/2 top-4 -translate-x-1/2 rounded-lg bg-black/60 px-5 py-2 text-center backdrop-blur">
        <div className="text-xs text-gray-400">当前曲面</div>
        <div className="font-serif text-2xl italic tracking-wide">
          {current.formula}
        </div>
      </div>

      <aside className="absolute left-4 top-4 max-h-[calc(100vh-2rem)] w-72 space-y-4 overflow-y-auto rounded-xl bg-black/65 p-4 text-sm backdrop-blur">
        <h1 className="text-lg font-bold">数学曲面实验室</h1>

        <section className="space-y-2">
          <h2 className="text-xs font-semibold uppercase text-gray-400">
            函数
          </h2>
          {FUNCTIONS.map((f) => (
            <button
              key={f.id}
              onClick={() => selectFunction(f.id)}
              className={`block w-full rounded-md px-3 py-2 text-left transition ${
                f.id === functionId
                  ? "bg-sky-500 text-white"
                  : "bg-white/10 text-gray-200 hover:bg-white/20"
              }`}
            >
              <div className="font-serif italic">{f.formula}</div>
              <div className="text-xs opacity-75">{f.label}</div>
            </button>
          ))}
        </section>

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase text-gray-400">
              定义域
            </h2>
            <button
              onClick={resetRange}
              className="text-xs text-sky-300 hover:underline"
            >
              重置为 [−π, π]
            </button>
          </div>
          <Slider label="X 最小值" value={xMin} min={-10} max={-0.5} step={0.1} onChange={setXMin} />
          <Slider label="X 最大值" value={xMax} min={0.5} max={10} step={0.1} onChange={setXMax} />
          <Slider label="Y 最小值" value={yMin} min={-10} max={-0.5} step={0.1} onChange={setYMin} />
          <Slider label="Y 最大值" value={yMax} min={0.5} max={10} step={0.1} onChange={setYMax} />
        </section>

        <section className="space-y-3">
          <h2 className="text-xs font-semibold uppercase text-gray-400">
            网格与显示
          </h2>
          <Slider
            label="网格分段数"
            value={segments}
            min={2}
            max={200}
            step={1}
            onChange={setSegments}
            format={(v) => `${v} × ${v}`}
          />
          <Slider
            label="Z 轴缩放"
            value={zScale}
            min={0.05}
            max={3}
            step={0.05}
            onChange={setZScale}
            format={(v) => v.toFixed(2)}
          />
          <div className="grid grid-cols-3 gap-1">
            {modes.map((m) => (
              <button
                key={m.id}
                onClick={() => setMode(m.id)}
                className={`rounded-md px-2 py-1.5 text-xs transition ${
                  m.id === mode
                    ? "bg-sky-500 text-white"
                    : "bg-white/10 text-gray-200 hover:bg-white/20"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-xs text-gray-300">
            <input
              type="checkbox"
              checked={showNormals}
              onChange={(e) => setShowNormals(e.target.checked)}
              className="accent-sky-400"
            />
            显示顶点法线（黄色）
          </label>
        </section>

        {surface && (
          <section className="space-y-1 rounded-md bg-white/5 p-3 font-mono text-xs text-gray-300">
            <div>顶点数：{surface.stats.vertices.toLocaleString()}</div>
            <div>三角形：{surface.stats.triangles.toLocaleString()}</div>
            <div>
              z 范围：[{surface.stats.zMin.toFixed(2)},{" "}
              {surface.stats.zMax.toFixed(2)}]
            </div>
          </section>
        )}

        <p className="text-xs leading-relaxed text-gray-400">
          左键拖动旋转，滚轮缩放，右键拖动平移。法线由
          n ∝ (−∂z/∂x, −∂z/∂y, 1) 计算。
        </p>
      </aside>
    </div>
  );
}
