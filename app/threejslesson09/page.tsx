"use client";

import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { Canvas } from "@react-three/fiber";
import { Line, OrbitControls } from "@react-three/drei";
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

const AXIS_LENGTH = 6;
const RANGE = 5;
const CUBE_SIZE = 0.5;

const AXES: { name: "X" | "Y" | "Z"; color: string; dir: Vec3; coneRotation: Vec3 }[] = [
  { name: "X", color: "#ef4444", dir: [1, 0, 0], coneRotation: [0, 0, -Math.PI / 2] },
  { name: "Y", color: "#22c55e", dir: [0, 1, 0], coneRotation: [0, 0, 0] },
  { name: "Z", color: "#3b82f6", dir: [0, 0, 1], coneRotation: [Math.PI / 2, 0, 0] },
];

const scale = (v: Vec3, k: number): Vec3 => [v[0] * k, v[1] * k, v[2] * k];

function AxisLabel({
  position,
  color,
  text,
  size = 0.35,
}: {
  position: Vec3;
  color: string;
  text: string;
  size?: number;
}) {
  const { texture, aspect } = useMemo(() => {
    const fontPx = 96;
    const font = `bold ${fontPx}px ui-monospace, Consolas, monospace`;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d")!;
    ctx.font = font;
    canvas.width = Math.ceil(ctx.measureText(text).width) + 16;
    canvas.height = Math.ceil(fontPx * 1.25);
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { texture: tex, aspect: canvas.width / canvas.height };
  }, [text, color]);

  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <sprite position={position} scale={[size * aspect, size, 1]} renderOrder={10} raycast={() => null}>
      <spriteMaterial map={texture} transparent depthTest={false} toneMapped={false} />
    </sprite>
  );
}

function Axes() {
  return (
    <>
      {AXES.map((a) => (
        <group key={a.name}>
          <Line points={[scale(a.dir, -AXIS_LENGTH), scale(a.dir, AXIS_LENGTH)]} color={a.color} lineWidth={2.5} />
          <mesh position={scale(a.dir, AXIS_LENGTH)} rotation={a.coneRotation}>
            <coneGeometry args={[0.1, 0.3, 16]} />
            <meshBasicMaterial color={a.color} />
          </mesh>
          <AxisLabel position={scale(a.dir, AXIS_LENGTH + 0.45)} color={a.color} text={a.name} size={0.45} />
          {Array.from({ length: RANGE * 2 + 1 }, (_, i) => i - RANGE)
            .filter((n) => n !== 0)
            .map((n) => (
              <mesh key={n} position={scale(a.dir, n)}>
                <sphereGeometry args={[0.035, 8, 8]} />
                <meshBasicMaterial color={a.color} />
              </mesh>
            ))}
        </group>
      ))}
      <mesh>
        <sphereGeometry args={[0.07, 16, 16]} />
        <meshBasicMaterial color="#111827" />
      </mesh>
      <AxisLabel position={[-0.25, -0.25, 0]} color="#111827" text="O" />
    </>
  );
}

interface ProjectionProps {
  p: Vec3;
  showPlanes: boolean;
  showVector: boolean;
}

function ProjectionLines({ p, showPlanes, showVector }: ProjectionProps) {
  const [x, y, z] = p;
  const floor: Vec3 = [x, 0, z];
  const dash = { dashed: true, dashSize: 0.15, gapSize: 0.1, lineWidth: 1.5 } as const;

  return (
    <>
      <Line points={[p, floor]} color="#22c55e" {...dash} />
      <Line points={[floor, [x, 0, 0]]} color="#3b82f6" {...dash} />
      <Line points={[floor, [0, 0, z]]} color="#ef4444" {...dash} />
      <Line points={[p, [0, y, 0]]} color="#a855f7" {...dash} />

      <mesh position={floor}>
        <sphereGeometry args={[0.07, 16, 16]} />
        <meshBasicMaterial color="#f59e0b" />
      </mesh>
      <AxisLabel
        position={[floor[0], -0.3, floor[2]]}
        color="#b45309"
        text={`P'(${x.toFixed(1)}, 0, ${z.toFixed(1)})`}
        size={0.28}
      />

      {showPlanes && (
        <>
          <Line points={[p, [x, y, 0]]} color="#64748b" {...dash} />
          <Line points={[[x, y, 0], [x, 0, 0]]} color="#64748b" {...dash} />
          <Line points={[[x, y, 0], [0, y, 0]]} color="#64748b" {...dash} />
          <Line points={[p, [0, y, z]]} color="#64748b" {...dash} />
          <Line points={[[0, y, z], [0, 0, z]]} color="#64748b" {...dash} />
          <Line points={[[0, y, z], [0, y, 0]]} color="#64748b" {...dash} />
          {([[x, y, 0], [0, y, z]] as Vec3[]).map((q) => (
            <mesh key={q.join(",")} position={q}>
              <sphereGeometry args={[0.05, 12, 12]} />
              <meshBasicMaterial color="#64748b" />
            </mesh>
          ))}
        </>
      )}

      {([[x, 0, 0], [0, y, 0], [0, 0, z]] as Vec3[]).map((q, i) => (
        <mesh key={i} position={q}>
          <sphereGeometry args={[0.06, 12, 12]} />
          <meshBasicMaterial color={AXES[i].color} />
        </mesh>
      ))}

      {showVector && <Line points={[[0, 0, 0], p]} color="#111827" lineWidth={2} />}
    </>
  );
}

function Cube({ p }: { p: Vec3 }) {
  return (
    <group position={p}>
      <mesh>
        <boxGeometry args={[CUBE_SIZE, CUBE_SIZE, CUBE_SIZE]} />
        <meshStandardMaterial color="#f97316" roughness={0.4} />
      </mesh>
      <AxisLabel position={[0, CUBE_SIZE / 2 + 0.3, 0]} color="#c2410c" text="P" size={0.4} />
    </group>
  );
}

function Scene({ p, showPlanes, showVector }: ProjectionProps) {
  return (
    <>
      <color attach="background" args={["#f8fafc"]} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[5, 8, 6]} intensity={1.5} />

      <gridHelper args={[RANGE * 2, RANGE * 2, "#94a3b8", "#cbd5e1"]} position={[0, -0.001, 0]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
        <planeGeometry args={[RANGE * 2, RANGE * 2]} />
        <meshBasicMaterial color="#e2e8f0" transparent opacity={0.5} />
      </mesh>

      <Axes />
      <ProjectionLines p={p} showPlanes={showPlanes} showVector={showVector} />
      <Cube p={p} />

      <OrbitControls enableDamping makeDefault />
    </>
  );
}

function AxisSlider({
  name,
  color,
  value,
  onChange,
}: {
  name: string;
  color: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block text-xs text-slate-600">
      <div className="mb-1 flex items-center justify-between">
        <span className="font-bold" style={{ color }}>
          {name} 坐标
        </span>
        <span className="font-mono">{value.toFixed(1)}</span>
      </div>
      <input
        type="range"
        min={-RANGE}
        max={RANGE}
        step={0.1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
        style={{ accentColor: color }}
      />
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
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="accent-slate-700" />
      {children}
    </label>
  );
}

const INITIAL_POSITION: Vec3 = [2, 1.5, 3];

function PositionLab() {
  const [p, setP] = useState<Vec3>(INITIAL_POSITION);
  const [showPlanes, setShowPlanes] = useState(false);
  const [showVector, setShowVector] = useState(true);

  const [x, y, z] = p;
  const distance = Math.hypot(x, y, z);
  const floorDistance = Math.hypot(x, z);

  const setAxis = (i: 0 | 1 | 2, v: number) =>
    setP((prev) => {
      const next = [...prev] as Vec3;
      next[i] = v;
      return next;
    });

  return (
    <div className="flex h-screen w-screen bg-[#f8fafc] text-slate-800">
      <div className="relative flex-1">
        <Canvas camera={{ position: [8, 6, 10], fov: 45, near: 0.1, far: 100 }}>
          <Scene p={p} showPlanes={showPlanes} showVector={showVector} />
        </Canvas>

        <div className="absolute top-4 left-4 max-w-md rounded-xl bg-white/85 p-3 shadow-md backdrop-blur">
          <h1 className="text-base font-bold">Lesson 09 · 三维位置实验室</h1>
          <p className="mt-1 text-xs text-slate-500">
            拖动右侧滑块移动立方体，观察它的坐标与投影。拖拽旋转视角，滚轮缩放。
          </p>
        </div>

        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-xl bg-white/90 px-5 py-3 text-center shadow-md backdrop-blur">
          <p className="font-mono text-2xl font-bold">
            P = (<span className="text-red-500">{x.toFixed(1)}</span>,{" "}
            <span className="text-green-600">{y.toFixed(1)}</span>,{" "}
            <span className="text-blue-500">{z.toFixed(1)}</span>)
          </p>
          <p className="mt-1 font-mono text-sm text-slate-600">|OP| = {distance.toFixed(3)}</p>
        </div>
      </div>

      <aside className="flex w-80 shrink-0 flex-col gap-5 overflow-y-auto border-l border-slate-200 bg-white p-4">
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-700">位置 position</h2>
            <div className="flex gap-1">
              <button
                onClick={() => setP([0, 0, 0])}
                className="rounded bg-slate-100 px-2 py-0.5 text-xs hover:bg-slate-200"
              >
                归零
              </button>
              <button
                onClick={() => setP(INITIAL_POSITION)}
                className="rounded bg-slate-100 px-2 py-0.5 text-xs hover:bg-slate-200"
              >
                重置
              </button>
            </div>
          </div>
          {AXES.map((a, i) => (
            <AxisSlider key={a.name} name={a.name} color={a.color} value={p[i]} onChange={(v) => setAxis(i as 0 | 1 | 2, v)} />
          ))}
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold text-slate-700">辅助显示</h2>
          <Check checked={showVector} onChange={setShowVector}>
            显示原点到 P 的连线 OP
          </Check>
          <Check checked={showPlanes} onChange={setShowPlanes}>
            显示到 XY、YZ 平面的投影
          </Check>
        </section>

        <section className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
          <h2 className="mb-2 text-sm font-semibold text-slate-700">距离计算</h2>
          <p>先算 P 在地面（XZ 平面）上的投影 P′ 到原点的距离：</p>
          <p className="my-1 font-mono">
            |OP′| = √(x² + z²) = √({(x * x).toFixed(2)} + {(z * z).toFixed(2)}) = {floorDistance.toFixed(3)}
          </p>
          <p>再与高度 y 组成直角三角形：</p>
          <p className="my-1 font-mono">
            |OP| = √(|OP′|² + y²) = √(x² + y² + z²)
          </p>
          <p className="font-mono">
            = √({(x * x).toFixed(2)} + {(y * y).toFixed(2)} + {(z * z).toFixed(2)}) = {distance.toFixed(3)}
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-sm font-semibold text-slate-700">辅助线说明</h2>
          <ul className="list-disc space-y-1 pl-4 text-xs text-slate-600">
            <li>
              <span className="font-semibold text-green-600">绿色虚线</span>：P 垂直落到地面，长度 = |y|。
            </li>
            <li>
              <span className="font-semibold text-blue-500">蓝色虚线</span>：P′ 平行于 Z 轴连到 X 轴上的点 (x, 0, 0)。
            </li>
            <li>
              <span className="font-semibold text-red-500">红色虚线</span>：P′ 平行于 X 轴连到 Z 轴上的点 (0, 0, z)。
            </li>
            <li>
              <span className="font-semibold text-purple-500">紫色虚线</span>：P 水平连到 Y 轴上的点 (0, y, 0)。
            </li>
            <li>三个轴上的彩色小球就是 P 在各轴上的投影。</li>
          </ul>
        </section>
      </aside>
    </div>
  );
}

export default function ThreeLesson09Page() {
  const renderState = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );

  if (renderState === "server") {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#f8fafc] text-gray-500">
        3D 场景加载中...
      </div>
    );
  }
  if (renderState === "no-webgl") {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#f8fafc] text-gray-600">
        当前浏览器不支持 WebGL，无法显示 3D 场景。
      </div>
    );
  }
  return <PositionLab />;
}
