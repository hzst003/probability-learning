"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Canvas } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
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

type Vec3 = [number, number, number];
type ShapeKind = "pyramid" | "triPrism" | "pentaPrism";

type ShapeData = {
  points: Vec3[];
  faces: number[][];
};

const SHAPES: { kind: ShapeKind; name: string; desc: string }[] = [
  { kind: "pyramid", name: "金字塔", desc: "正方形底面 + 1 个顶点" },
  { kind: "triPrism", name: "三棱柱", desc: "上下两个三角形 + 3 个侧面" },
  { kind: "pentaPrism", name: "五棱柱", desc: "上下两个五边形 + 5 个侧面" },
];

const FACE_COLORS = [
  "#f87171",
  "#fb923c",
  "#facc15",
  "#4ade80",
  "#22d3ee",
  "#60a5fa",
  "#a78bfa",
  "#f472b6",
];

const fmt = (v: number) => (Math.abs(v) < 0.0005 ? 0 : v).toFixed(2);

function ring(n: number, radius: number, y: number, offset: number): Vec3[] {
  return Array.from({ length: n }, (_, i) => {
    const a = offset + (i * Math.PI * 2) / n;
    return [radius * Math.cos(a), y, radius * Math.sin(a)];
  });
}

function makePyramid(n: number, width: number, height: number): ShapeData {
  const base = ring(n, width / 2, -height / 2, Math.PI / 4);
  const apex: Vec3 = [0, height / 2, 0];
  const faces: number[][] = [Array.from({ length: n }, (_, i) => i)];
  for (let i = 0; i < n; i++) faces.push([i, (i + 1) % n, n]);
  return { points: [...base, apex], faces };
}

function makePrism(n: number, width: number, height: number): ShapeData {
  const offset = -Math.PI / 2;
  const bottom = ring(n, width / 2, -height / 2, offset);
  const top = ring(n, width / 2, height / 2, offset);
  const faces: number[][] = [
    Array.from({ length: n }, (_, i) => i),
    Array.from({ length: n }, (_, i) => n + i),
  ];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    faces.push([i, j, n + j, n + i]);
  }
  return { points: [...bottom, ...top], faces };
}

// 让每个面的顶点按“从外部看逆时针”排列，这样正面朝外，FrontSide 渲染才可见
function orientFaces({ points, faces }: ShapeData): ShapeData {
  const center = new THREE.Vector3();
  points.forEach((p) => center.add(new THREE.Vector3(...p)));
  center.divideScalar(points.length);

  const oriented = faces.map((face) => {
    const [a, b, c] = face.map((i) => new THREE.Vector3(...points[i]));
    const normal = new THREE.Vector3().crossVectors(
      new THREE.Vector3().subVectors(b, a),
      new THREE.Vector3().subVectors(c, a),
    );
    const centroid = new THREE.Vector3();
    face.forEach((i) => centroid.add(new THREE.Vector3(...points[i])));
    centroid.divideScalar(face.length).sub(center);
    return normal.dot(centroid) < 0 ? [...face].reverse() : face;
  });

  return { points, faces: oriented };
}

function makeShape(kind: ShapeKind, width: number, height: number) {
  const raw =
    kind === "pyramid"
      ? makePyramid(4, width, height)
      : kind === "triPrism"
        ? makePrism(3, width, height)
        : makePrism(5, width, height);
  return orientFaces(raw);
}

type MeshArrays = {
  positions: number[];
  colors: number[];
  indices: number[];
};

function buildMeshArrays(shape: ShapeData, shared: boolean): MeshArrays {
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const color = new THREE.Color();

  if (shared) {
    shape.points.forEach((p) => positions.push(...p));
    shape.faces.forEach((face) => {
      for (let k = 1; k < face.length - 1; k++) {
        indices.push(face[0], face[k], face[k + 1]);
      }
    });
  } else {
    shape.faces.forEach((face, f) => {
      const start = positions.length / 3;
      color.set(FACE_COLORS[f % FACE_COLORS.length]);
      face.forEach((i) => {
        positions.push(...shape.points[i]);
        colors.push(color.r, color.g, color.b);
      });
      for (let k = 1; k < face.length - 1; k++) {
        indices.push(start, start + k, start + k + 1);
      }
    });
  }

  return { positions, colors, indices };
}

function buildEdgePositions(shape: ShapeData) {
  const seen = new Set<string>();
  const positions: number[] = [];
  shape.faces.forEach((face) => {
    face.forEach((a, k) => {
      const b = face[(k + 1) % face.length];
      const key = a < b ? `${a}-${b}` : `${b}-${a}`;
      if (seen.has(key)) return;
      seen.add(key);
      positions.push(...shape.points[a], ...shape.points[b]);
    });
  });
  return { positions, count: seen.size };
}

function toMeshGeometry({ positions, colors, indices }: MeshArrays) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  if (colors.length > 0) {
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  }
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

function toPositionGeometry(positions: number[]) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  return geometry;
}

type ViewOptions = {
  wireframe: boolean;
  shared: boolean;
  colorByFace: boolean;
  showVertices: boolean;
  showEdges: boolean;
  showLabels: boolean;
};

function CustomShape({
  shape,
  mesh,
  edgePositions,
  options,
}: {
  shape: ShapeData;
  mesh: MeshArrays;
  edgePositions: number[];
  options: ViewOptions;
}) {
  const useVertexColors = options.colorByFace && !options.shared;

  const meshGeometry = useMemo(() => toMeshGeometry(mesh), [mesh]);
  const edges = useMemo(() => toPositionGeometry(edgePositions), [edgePositions]);
  const points = useMemo(() => toPositionGeometry(shape.points.flat()), [shape]);

  useEffect(() => () => meshGeometry.dispose(), [meshGeometry]);
  useEffect(() => () => edges.dispose(), [edges]);
  useEffect(() => () => points.dispose(), [points]);

  return (
    <group>
      <mesh geometry={meshGeometry} castShadow>
        <meshStandardMaterial
          key={`${options.wireframe}-${useVertexColors}`}
          color={useVertexColors ? "#ffffff" : "#38bdf8"}
          vertexColors={useVertexColors}
          wireframe={options.wireframe}
          roughness={0.5}
          metalness={0.1}
          polygonOffset
          polygonOffsetFactor={1}
          polygonOffsetUnits={1}
        />
      </mesh>

      {options.showEdges && (
        <lineSegments geometry={edges}>
          <lineBasicMaterial color="#f8fafc" />
        </lineSegments>
      )}

      {options.showVertices && (
        <points geometry={points}>
          <pointsMaterial
            color="#fde047"
            size={0.14}
            sizeAttenuation
            depthTest={false}
          />
        </points>
      )}

      {options.showLabels &&
        shape.points.map((p, i) => (
          <Html
            key={i}
            position={[p[0] * 1.12, p[1] + (p[1] >= 0 ? 0.15 : -0.15), p[2] * 1.12]}
            center
            style={{ pointerEvents: "none" }}
          >
            <span className="rounded bg-slate-900/80 px-1 font-mono text-[10px] text-yellow-300">
              v{i}
            </span>
          </Html>
        ))}
    </group>
  );
}

function Scene(props: {
  shape: ShapeData;
  mesh: MeshArrays;
  edgePositions: number[];
  options: ViewOptions;
  height: number;
}) {
  return (
    <>
      <color attach="background" args={["#0f172a"]} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[4, 6, 5]} intensity={1.6} castShadow />
      <directionalLight position={[-5, 2, -4]} intensity={0.4} />
      <CustomShape
        shape={props.shape}
        mesh={props.mesh}
        edgePositions={props.edgePositions}
        options={props.options}
      />
      <gridHelper
        args={[10, 10, "#475569", "#334155"]}
        position={[0, -props.height / 2 - 0.01, 0]}
      />
      <axesHelper args={[2.5]} />
      <OrbitControls enableDamping makeDefault />
    </>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  step = 0.1,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block text-xs">
      <div className="mb-1 flex justify-between text-slate-300">
        <span>{label}</span>
        <span className="font-mono">{value.toFixed(2)}</span>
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

function Toggle({
  label,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label
      className={`flex items-center gap-2 text-xs ${
        disabled ? "cursor-not-allowed text-slate-500" : "cursor-pointer text-slate-300"
      }`}
    >
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="accent-sky-400"
      />
      {label}
    </label>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-md bg-slate-800 px-2 py-1.5">
      <div className="text-[10px] text-slate-400">{label}</div>
      <div className="font-mono text-base text-sky-300">{value}</div>
    </div>
  );
}

export default function ThreeLesson18Page() {
  const renderState = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );

  const [kind, setKind] = useState<ShapeKind>("pyramid");
  const [width, setWidth] = useState(2);
  const [height, setHeight] = useState(2);
  const [options, setOptions] = useState<ViewOptions>({
    wireframe: false,
    shared: false,
    colorByFace: true,
    showVertices: true,
    showEdges: true,
    showLabels: true,
  });

  const setOption = (key: keyof ViewOptions) => (v: boolean) =>
    setOptions((o) => ({ ...o, [key]: v }));

  const shape = useMemo(() => makeShape(kind, width, height), [kind, width, height]);
  const mesh = useMemo(() => buildMeshArrays(shape, options.shared), [shape, options.shared]);
  const edges = useMemo(() => buildEdgePositions(shape), [shape]);

  const vertexCount = shape.points.length;
  const bufferVertexCount = mesh.positions.length / 3;
  const triangleCount = mesh.indices.length / 3;
  const faceCount = shape.faces.length;
  const edgeCount = edges.count;

  const positionRows = Array.from({ length: bufferVertexCount }, (_, i) =>
    mesh.positions.slice(i * 3, i * 3 + 3),
  );
  const triangleRows = Array.from({ length: triangleCount }, (_, i) =>
    mesh.indices.slice(i * 3, i * 3 + 3),
  );

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-slate-900 text-slate-100">
      {renderState === "server" && (
        <div className="flex h-full items-center justify-center text-slate-400">
          3D 场景加载中...
        </div>
      )}
      {renderState === "no-webgl" && (
        <div className="flex h-full items-center justify-center text-slate-400">
          当前浏览器不支持 WebGL，无法显示 3D 场景。
        </div>
      )}
      {renderState === "webgl" && (
        <Canvas shadows camera={{ position: [4, 3, 5], fov: 50, near: 0.1, far: 100 }}>
          <Scene
            shape={shape}
            mesh={mesh}
            edgePositions={edges.positions}
            options={options}
            height={height}
          />
        </Canvas>
      )}

      <div className="absolute left-4 top-4 w-80 max-h-[calc(100vh-2rem)] space-y-4 overflow-y-auto rounded-xl bg-slate-950/85 p-4 shadow-xl backdrop-blur">
        <div>
          <h1 className="text-lg font-bold">Lesson 18 · 自定义几何体实验室</h1>
          <p className="mt-1 text-xs text-slate-400">
            只用 BufferGeometry + 顶点数组 + 索引数组搭建几何体，不使用任何现成几何体。
          </p>
        </div>

        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-slate-200">选择几何体</h2>
          <div className="grid grid-cols-3 gap-2">
            {SHAPES.map((s) => (
              <button
                key={s.kind}
                onClick={() => setKind(s.kind)}
                className={`rounded-md border px-2 py-2 text-sm transition ${
                  s.kind === kind
                    ? "border-sky-400 bg-sky-500/20 text-sky-200"
                    : "border-slate-700 hover:bg-slate-800"
                }`}
              >
                {s.name}
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-400">
            {SHAPES.find((s) => s.kind === kind)?.desc}
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-slate-200">尺寸</h2>
          <Slider label="宽度（底面外接圆直径）" value={width} min={0.5} max={4} onChange={setWidth} />
          <Slider label="高度" value={height} min={0.5} max={4} onChange={setHeight} />
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-slate-200">渲染模式</h2>
          <div className="flex gap-2">
            {[
              { label: "实体", value: false },
              { label: "线框", value: true },
            ].map((m) => (
              <button
                key={m.label}
                onClick={() => setOption("wireframe")(m.value)}
                className={`flex-1 rounded-md px-3 py-2 text-sm font-medium transition ${
                  options.wireframe === m.value
                    ? "bg-sky-500 text-white hover:bg-sky-400"
                    : "bg-slate-700 text-slate-200 hover:bg-slate-600"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-400">
            线框模式画的是三角形的边，能看到多边形面被拆成三角形时产生的对角线。
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-slate-200">显示</h2>
          <Toggle label="显示顶点" checked={options.showVertices} onChange={setOption("showVertices")} />
          <Toggle label="显示顶点编号" checked={options.showLabels} onChange={setOption("showLabels")} />
          <Toggle label="显示几何边" checked={options.showEdges} onChange={setOption("showEdges")} />
          <Toggle
            label="每个面不同颜色（顶点颜色）"
            checked={options.colorByFace}
            disabled={options.shared}
            onChange={setOption("colorByFace")}
          />
          <Toggle label="共享顶点（平滑法线）" checked={options.shared} onChange={setOption("shared")} />
          <p className="text-xs leading-relaxed text-slate-400">
            共享顶点时每个角只存一次，法线被相邻面平均，棱角会显得“发软”；
            每个面独立复制顶点时，法线垂直于该面，棱角分明。
          </p>
        </section>
      </div>

      <div className="absolute right-4 top-4 w-80 max-h-[calc(100vh-2rem)] space-y-3 overflow-y-auto rounded-xl bg-slate-950/85 p-4 shadow-xl backdrop-blur">
        <h2 className="text-sm font-semibold">几何体统计</h2>
        <div className="grid grid-cols-2 gap-2">
          <Stat label="几何顶点数" value={vertexCount} />
          <Stat label="三角形数量" value={triangleCount} />
          <Stat label="缓冲区顶点数" value={bufferVertexCount} />
          <Stat label="索引数量" value={mesh.indices.length} />
          <Stat label="面数 F" value={faceCount} />
          <Stat label="边数 E" value={edgeCount} />
        </div>
        <p className="text-xs text-slate-400">
          欧拉公式 V − E + F = {vertexCount} − {edgeCount} + {faceCount} ={" "}
          <span className="font-mono text-emerald-300">
            {vertexCount - edgeCount + faceCount}
          </span>
        </p>

        <div>
          <div className="mb-1 text-xs text-slate-400">
            position 顶点数组（每 3 个数字一个顶点）
          </div>
          <div className="max-h-44 overflow-y-auto rounded bg-slate-800 p-2 font-mono text-[11px] leading-5">
            {positionRows.map((p, i) => (
              <div key={i}>
                <span className="text-yellow-300">{i}</span>: ({fmt(p[0])}, {fmt(p[1])},{" "}
                {fmt(p[2])})
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-1 text-xs text-slate-400">
            index 索引数组（每 3 个索引一个三角形，逆时针为正面）
          </div>
          <div className="max-h-44 overflow-y-auto rounded bg-slate-800 p-2 font-mono text-[11px] leading-5">
            {triangleRows.map((t, i) => (
              <div key={i}>
                <span className="text-pink-300">t{i}</span>: [{t.join(", ")}]
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
