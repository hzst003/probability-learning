"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { Canvas, type ThreeEvent } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";

type RenderState = "server" | "webgl" | "no-webgl";
type Axis = "x" | "y" | "z";
type Vec3 = [number, number, number];
type Size = Record<Axis, number>;

interface Edge {
  id: number;
  a: number;
  b: number;
  axis: Axis;
}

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
const HIGHLIGHT_COLOR = "#facc15";
const HOVER_COLOR = "#f97316";
const DEFAULT_SIZE: Size = { x: 2, y: 2, z: 2 };

// 顶点编号 i 的二进制位：bit0 → x，bit1 → y，bit2 → z（0 为负侧，1 为正侧）
function buildVertices(size: Size): Vec3[] {
  return Array.from({ length: 8 }, (_, i) => [
    ((i & 1 ? 1 : -1) * size.x) / 2,
    ((i & 2 ? 1 : -1) * size.y) / 2,
    ((i & 4 ? 1 : -1) * size.z) / 2,
  ]);
}

// 只相差一个二进制位的两个顶点之间有一条边，共 8 × 3 / 2 = 12 条
const EDGES: Edge[] = (() => {
  const list: Edge[] = [];
  for (let i = 0; i < 8; i++) {
    AXES.forEach((axis, bit) => {
      const mask = 1 << bit;
      if (!(i & mask)) list.push({ id: list.length, a: i, b: i | mask, axis });
    });
  }
  return list;
})();

const vertexName = (i: number) => `V${i}`;
const edgeName = (e: Edge) => `E${e.id}（${vertexName(e.a)}–${vertexName(e.b)}）`;

function edgeLength(vertices: Vec3[], e: Edge): number {
  const [x1, y1, z1] = vertices[e.a];
  const [x2, y2, z2] = vertices[e.b];
  return Math.hypot(x2 - x1, y2 - y1, z2 - z1);
}

const fmt = (n: number) => (Math.abs(n) < 0.0005 ? 0 : n).toFixed(2);
const fmtVec = (v: Vec3) => `(${fmt(v[0])}, ${fmt(v[1])}, ${fmt(v[2])})`;

function TextSprite({
  text,
  color,
  position,
  height = 0.28,
}: {
  text: string;
  color: string;
  position: Vec3;
  height?: number;
}) {
  const { texture, aspect } = useMemo(() => {
    const fontSize = 64;
    const font = `bold ${fontSize}px sans-serif`;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d")!;
    ctx.font = font;
    canvas.width = Math.ceil(ctx.measureText(text).width) + 24;
    canvas.height = fontSize + 24;
    ctx.font = font;
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = color;
    ctx.textBaseline = "middle";
    ctx.fillText(text, 12, canvas.height / 2);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { texture: tex, aspect: canvas.width / canvas.height };
  }, [text, color]);

  return (
    <sprite
      position={position}
      scale={[height * aspect, height, 1]}
      renderOrder={10}
      raycast={() => null}
    >
      <spriteMaterial map={texture} transparent depthTest={false} />
    </sprite>
  );
}

function EdgeStick({
  start,
  end,
  color,
  radius,
  onClick,
  onHover,
}: {
  start: Vec3;
  end: Vec3;
  color: string;
  radius: number;
  onClick: () => void;
  onHover: (hovering: boolean) => void;
}) {
  const { position, quaternion, length } = useMemo(() => {
    const s = new THREE.Vector3(...start);
    const e = new THREE.Vector3(...end);
    const dir = e.clone().sub(s);
    const q = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir.clone().normalize(),
    );
    return {
      position: s.add(e).multiplyScalar(0.5),
      quaternion: q,
      length: dir.length(),
    };
  }, [start, end]);

  const handleClick = (ev: ThreeEvent<MouseEvent>) => {
    ev.stopPropagation();
    onClick();
  };

  return (
    <group position={position} quaternion={quaternion}>
      <mesh raycast={() => null}>
        <cylinderGeometry args={[radius, radius, length, 12]} />
        <meshStandardMaterial color={color} />
      </mesh>
      {/* 更粗的透明圆柱，扩大点击范围 */}
      <mesh
        onClick={handleClick}
        onPointerOver={(ev) => {
          ev.stopPropagation();
          onHover(true);
        }}
        onPointerOut={() => onHover(false)}
      >
        <cylinderGeometry args={[0.09, 0.09, length, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

function Scene({
  size,
  vertices,
  showVertices,
  showEdges,
  showFaces,
  selectedEdge,
  hoveredEdge,
  onSelectEdge,
  onHoverEdge,
}: {
  size: Size;
  vertices: Vec3[];
  showVertices: boolean;
  showEdges: boolean;
  showFaces: boolean;
  selectedEdge: number | null;
  hoveredEdge: number | null;
  onSelectEdge: (id: number) => void;
  onHoverEdge: (id: number | null) => void;
}) {
  const selected = selectedEdge !== null ? EDGES[selectedEdge] : null;
  const maxHalf = Math.max(size.x, size.y, size.z) / 2;

  return (
    <>
      <color attach="background" args={["#e5e5e5"]} />
      <ambientLight intensity={0.7} />
      <directionalLight position={[5, 8, 5]} intensity={1} />
      <gridHelper
        args={[10, 20, "#9ca3af", "#d1d5db"]}
        position={[0, -size.y / 2 - 0.3, 0]}
      />
      <axesHelper args={[maxHalf + 1.2]} />

      {showFaces && (
        <mesh raycast={() => null}>
          <boxGeometry args={[size.x, size.y, size.z]} />
          <meshStandardMaterial
            color="#fb923c"
            transparent
            opacity={0.35}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}

      {showEdges &&
        EDGES.map((e) => {
          const isSelected = e.id === selectedEdge;
          const isHovered = e.id === hoveredEdge;
          return (
            <EdgeStick
              key={e.id}
              start={vertices[e.a]}
              end={vertices[e.b]}
              color={
                isSelected
                  ? HIGHLIGHT_COLOR
                  : isHovered
                    ? HOVER_COLOR
                    : AXIS_COLORS[e.axis]
              }
              radius={isSelected ? 0.06 : isHovered ? 0.045 : 0.03}
              onClick={() => onSelectEdge(e.id)}
              onHover={(h) => {
                onHoverEdge(h ? e.id : null);
                document.body.style.cursor = h ? "pointer" : "auto";
              }}
            />
          );
        })}

      {showVertices &&
        vertices.map((v, i) => {
          const isEndpoint = selected !== null && (selected.a === i || selected.b === i);
          return (
            <group key={i}>
              <mesh position={v} raycast={() => null}>
                <sphereGeometry args={[isEndpoint ? 0.12 : 0.08, 20, 20]} />
                <meshStandardMaterial color={isEndpoint ? HIGHLIGHT_COLOR : "#1f2937"} />
              </mesh>
              <TextSprite
                text={isEndpoint ? `${vertexName(i)} ${fmtVec(v)}` : vertexName(i)}
                color={isEndpoint ? "#b45309" : "#1f2937"}
                position={v.map((c) => c * 1.18) as Vec3}
                height={isEndpoint ? 0.26 : 0.22}
              />
            </group>
          );
        })}

      {selected && showEdges && (
        <TextSprite
          text={`|${edgeName(selected)}| = ${edgeLength(vertices, selected).toFixed(2)}`}
          color="#b45309"
          position={
            vertices[selected.a].map(
              (c, k) => ((c + vertices[selected.b][k]) / 2) * 1.25,
            ) as Vec3
          }
          height={0.26}
        />
      )}

      <OrbitControls enableDamping makeDefault />
    </>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label
      className={`flex flex-1 cursor-pointer items-center justify-center gap-1 rounded border py-2 font-semibold ${
        checked ? "border-gray-800 bg-gray-800 text-white" : "border-gray-300 text-gray-600"
      }`}
    >
      <input
        type="checkbox"
        className="hidden"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      {label}
    </label>
  );
}

export default function EdgeLabPage() {
  const renderState = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );

  const [size, setSize] = useState<Size>(DEFAULT_SIZE);
  const [showVertices, setShowVertices] = useState(true);
  const [showEdges, setShowEdges] = useState(true);
  const [showFaces, setShowFaces] = useState(true);
  const [selectedEdge, setSelectedEdge] = useState<number | null>(null);
  const [hoveredEdge, setHoveredEdge] = useState<number | null>(null);

  const vertices = useMemo(() => buildVertices(size), [size]);
  const selected = selectedEdge !== null ? EDGES[selectedEdge] : null;
  const totalLength = EDGES.reduce((sum, e) => sum + edgeLength(vertices, e), 0);

  const toggleEdge = (id: number) =>
    setSelectedEdge((prev) => (prev === id ? null : id));

  return (
    <div className="flex h-screen w-screen flex-col bg-[#e5e5e5] lg:flex-row">
      <div className="relative min-h-[50vh] flex-1">
        {renderState === "server" && (
          <div className="flex h-full items-center justify-center text-gray-500">
            3D 场景加载中...
          </div>
        )}
        {renderState === "no-webgl" && (
          <div className="flex h-full items-center justify-center text-gray-600">
            当前浏览器不支持 WebGL，无法显示 3D 场景。
          </div>
        )}
        {renderState === "webgl" && (
          <Canvas
            camera={{ position: [4, 3.5, 5], fov: 50, near: 0.1, far: 100 }}
            onPointerMissed={() => setSelectedEdge(null)}
          >
            <Scene
              size={size}
              vertices={vertices}
              showVertices={showVertices}
              showEdges={showEdges}
              showFaces={showFaces}
              selectedEdge={selectedEdge}
              hoveredEdge={hoveredEdge}
              onSelectEdge={toggleEdge}
              onHoverEdge={setHoveredEdge}
            />
          </Canvas>
        )}
        <div className="pointer-events-none absolute left-3 top-3 rounded bg-white/80 px-3 py-2 text-xs text-gray-700 shadow">
          <div>点击任意一条边可高亮，点击空白处取消</div>
          <div>
            边颜色：<span style={{ color: AXIS_COLORS.x }}>平行 X 轴</span> /{" "}
            <span style={{ color: AXIS_COLORS.y }}>平行 Y 轴</span> /{" "}
            <span style={{ color: AXIS_COLORS.z }}>平行 Z 轴</span>
          </div>
          <div>拖动鼠标旋转视角，滚轮缩放，右键平移</div>
        </div>
      </div>

      <aside className="w-full overflow-y-auto bg-white p-5 text-sm text-gray-800 shadow-lg lg:w-[26rem]">
        <h1 className="mb-4 text-lg font-bold">边 Edge 实验室</h1>

        <section className="mb-5">
          <h2 className="mb-2 font-semibold">显示开关</h2>
          <div className="flex gap-2">
            <Toggle label="顶点 (8)" checked={showVertices} onChange={setShowVertices} />
            <Toggle label="边 (12)" checked={showEdges} onChange={setShowEdges} />
            <Toggle label="面 (6)" checked={showFaces} onChange={setShowFaces} />
          </div>
        </section>

        <section className="mb-5 space-y-3">
          <h2 className="font-semibold">立方体尺寸</h2>
          {AXES.map((axis) => (
            <div key={axis}>
              <div className="mb-1 flex justify-between">
                <label htmlFor={`size-${axis}`} style={{ color: AXIS_COLORS[axis] }}>
                  {axis === "x" ? "长" : axis === "y" ? "高" : "宽"}（{axis.toUpperCase()} 方向）
                </label>
                <span className="font-mono">{size[axis].toFixed(1)}</span>
              </div>
              <input
                id={`size-${axis}`}
                type="range"
                min={0.5}
                max={4}
                step={0.1}
                value={size[axis]}
                onChange={(e) =>
                  setSize((prev) => ({ ...prev, [axis]: Number(e.target.value) }))
                }
                className="w-full"
                style={{ accentColor: AXIS_COLORS[axis] }}
              />
            </div>
          ))}
          <button
            type="button"
            onClick={() => {
              setSize(DEFAULT_SIZE);
              setSelectedEdge(null);
            }}
            className="w-full rounded bg-gray-800 py-2 font-semibold text-white hover:bg-gray-700"
          >
            重置为正方体
          </button>
        </section>

        <section className="mb-5 rounded border border-amber-300 bg-amber-50 p-3">
          <h2 className="mb-2 font-semibold">选中的边</h2>
          {selected ? (
            <div className="space-y-1 font-mono text-xs">
              <div className="text-sm font-bold text-amber-700">{edgeName(selected)}</div>
              <div>
                方向：
                <span style={{ color: AXIS_COLORS[selected.axis] }}>
                  平行于 {selected.axis.toUpperCase()} 轴
                </span>
              </div>
              <div>
                {vertexName(selected.a)} = {fmtVec(vertices[selected.a])}
              </div>
              <div>
                {vertexName(selected.b)} = {fmtVec(vertices[selected.b])}
              </div>
              <div className="pt-1 text-gray-600">
                长度 = √((x₂−x₁)² + (y₂−y₁)² + (z₂−z₁)²)
              </div>
              <div className="text-gray-600">
                = √(
                {AXES.map((_, k) => {
                  const d = vertices[selected.b][k] - vertices[selected.a][k];
                  return `${fmt(d)}²`;
                }).join(" + ")}
                )
              </div>
              <div className="text-sm font-bold text-amber-700">
                = {edgeLength(vertices, selected).toFixed(3)}
              </div>
            </div>
          ) : (
            <p className="text-xs text-gray-500">在 3D 场景或下方表格中点击一条边。</p>
          )}
        </section>

        <section className="mb-5">
          <h2 className="mb-2 font-semibold">全部 12 条边</h2>
          <table className="w-full font-mono text-xs">
            <thead>
              <tr className="text-gray-500">
                <th className="text-left">边</th>
                <th className="text-left">起点</th>
                <th className="text-left">终点</th>
                <th className="text-right">长度</th>
              </tr>
            </thead>
            <tbody>
              {EDGES.map((e) => (
                <tr
                  key={e.id}
                  onClick={() => toggleEdge(e.id)}
                  onMouseEnter={() => setHoveredEdge(e.id)}
                  onMouseLeave={() => setHoveredEdge(null)}
                  className={`cursor-pointer ${
                    e.id === selectedEdge ? "bg-yellow-200" : "hover:bg-gray-100"
                  }`}
                >
                  <td className="py-1 font-bold" style={{ color: AXIS_COLORS[e.axis] }}>
                    {vertexName(e.a)}–{vertexName(e.b)}
                  </td>
                  <td>{fmtVec(vertices[e.a])}</td>
                  <td>{fmtVec(vertices[e.b])}</td>
                  <td className="text-right">{edgeLength(vertices, e).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-right font-mono text-xs text-gray-600">
            12 条边总长 = 4 × ({fmt(size.x)} + {fmt(size.y)} + {fmt(size.z)}) ={" "}
            {totalLength.toFixed(2)}
          </p>
        </section>

        <section className="rounded bg-amber-50 p-3 text-xs leading-relaxed text-gray-700">
          <p className="mb-1 font-semibold">知识点</p>
          <p>边（Edge）是连接两个顶点的线段，长度由两点距离公式计算。</p>
          <p>长方体有 8 个顶点、12 条边、6 个面，每个方向各有 4 条平行且等长的边。</p>
          <p>欧拉公式：V − E + F = 8 − 12 + 6 = 2。</p>
        </section>
      </aside>
    </div>
  );
}
