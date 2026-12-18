"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";

type RenderState = "server" | "webgl" | "no-webgl";
type Axis = "x" | "y" | "z";
type Angles = Record<Axis, number>;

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
const UNIT_VECTORS: Record<Axis, [number, number, number]> = {
  x: [1, 0, 0],
  y: [0, 1, 0],
  z: [0, 0, 1],
};
const ZERO_ANGLES: Angles = { x: 0, y: 0, z: 0 };

const degToRad = (deg: number) => (deg * Math.PI) / 180;

function wrapDegrees(deg: number): number {
  return ((((deg + 180) % 360) + 360) % 360) - 180;
}

function toEuler(angles: Angles): THREE.Euler {
  return new THREE.Euler(
    degToRad(angles.x),
    degToRad(angles.y),
    degToRad(angles.z),
    "XYZ",
  );
}

function AxisArrow({
  axis,
  length,
  dashed = false,
  label,
}: {
  axis: Axis;
  length: number;
  dashed?: boolean;
  label: string;
}) {
  const color = AXIS_COLORS[axis];
  const end = useMemo(
    () => UNIT_VECTORS[axis].map((v) => v * length) as [number, number, number],
    [axis, length],
  );
  const rotation = useMemo<[number, number, number]>(() => {
    if (axis === "x") return [0, 0, -Math.PI / 2];
    if (axis === "z") return [Math.PI / 2, 0, 0];
    return [0, 0, 0];
  }, [axis]);

  const line = useMemo(() => {
    const geometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(...end),
    ]);
    const material = dashed
      ? new THREE.LineDashedMaterial({
          color,
          dashSize: 0.15,
          gapSize: 0.1,
          transparent: true,
          opacity: 0.6,
        })
      : new THREE.LineBasicMaterial({ color });
    const obj = new THREE.Line(geometry, material);
    if (dashed) obj.computeLineDistances();
    return obj;
  }, [color, dashed, end]);

  return (
    <group>
      <primitive object={line} />
      {!dashed && (
        <mesh position={end} rotation={rotation}>
          <coneGeometry args={[0.07, 0.22, 16]} />
          <meshBasicMaterial color={color} />
        </mesh>
      )}
      <TextSprite
        text={label}
        color={color}
        opacity={dashed ? 0.7 : 1}
        position={end.map((v) => v * 1.12) as [number, number, number]}
      />
    </group>
  );
}

function TextSprite({
  text,
  color,
  opacity,
  position,
}: {
  text: string;
  color: string;
  opacity: number;
  position: [number, number, number];
}) {
  const { texture, aspect } = useMemo(() => {
    const fontSize = 64;
    const font = `bold ${fontSize}px sans-serif`;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d")!;
    ctx.font = font;
    canvas.width = Math.ceil(ctx.measureText(text).width) + 16;
    canvas.height = fontSize + 16;
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textBaseline = "middle";
    ctx.fillText(text, 8, canvas.height / 2);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { texture: tex, aspect: canvas.width / canvas.height };
  }, [text, color]);

  const height = 0.32;
  return (
    <sprite position={position} scale={[height * aspect, height, 1]}>
      <spriteMaterial
        map={texture}
        transparent
        opacity={opacity}
        depthTest={false}
      />
    </sprite>
  );
}

function AutoRotator({
  enabled,
  axes,
  speed,
  onTick,
}: {
  enabled: boolean;
  axes: Record<Axis, boolean>;
  speed: number;
  onTick: (delta: Angles) => void;
}) {
  useFrame((_, delta) => {
    if (!enabled) return;
    const step = speed * Math.min(delta, 0.1);
    onTick({
      x: axes.x ? step : 0,
      y: axes.y ? step : 0,
      z: axes.z ? step : 0,
    });
  });
  return null;
}

function Scene({
  angles,
  autoRotate,
  autoAxes,
  speed,
  onTick,
}: {
  angles: Angles;
  autoRotate: boolean;
  autoAxes: Record<Axis, boolean>;
  speed: number;
  onTick: (delta: Angles) => void;
}) {
  const boxGeometry = useMemo(() => new THREE.BoxGeometry(1.5, 1.5, 1.5), []);
  const rotation: [number, number, number, THREE.EulerOrder] = [
    degToRad(angles.x),
    degToRad(angles.y),
    degToRad(angles.z),
    "XYZ",
  ];

  return (
    <>
      <color attach="background" args={["#e5e5e5"]} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[5, 8, 5]} intensity={1} />
      <gridHelper args={[8, 16, "#9ca3af", "#d1d5db"]} position={[0, -1.6, 0]} />

      {AXES.map((axis) => (
        <AxisArrow
          key={`world-${axis}`}
          axis={axis}
          length={3}
          dashed
          label={`${axis.toUpperCase()}（旋转前）`}
        />
      ))}

      <group rotation={rotation}>
        <mesh geometry={boxGeometry}>
          <meshStandardMaterial color="orange" transparent opacity={0.85} />
        </mesh>
        <lineSegments>
          <edgesGeometry args={[boxGeometry]} />
          <lineBasicMaterial color="#7c2d12" />
        </lineSegments>
        {AXES.map((axis) => (
          <AxisArrow
            key={`local-${axis}`}
            axis={axis}
            length={2}
            label={`${axis.toUpperCase()}'（旋转后）`}
          />
        ))}
      </group>

      <AutoRotator
        enabled={autoRotate}
        axes={autoAxes}
        speed={speed}
        onTick={onTick}
      />
      <OrbitControls enableDamping />
    </>
  );
}

function formatVec(v: THREE.Vector3): string {
  const f = (n: number) => {
    const r = Math.abs(n) < 0.0005 ? 0 : n;
    return (r >= 0 ? " " : "") + r.toFixed(3);
  };
  return `(${f(v.x)}, ${f(v.y)}, ${f(v.z)})`;
}

export default function ThreeLesson10Page() {
  const renderState = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );

  const [angles, setAngles] = useState<Angles>(ZERO_ANGLES);
  const [autoRotate, setAutoRotate] = useState(false);
  const [autoAxes, setAutoAxes] = useState<Record<Axis, boolean>>({
    x: false,
    y: true,
    z: false,
  });
  const [speed, setSpeed] = useState(45);

  const handleTick = (delta: Angles) => {
    setAngles((prev) => ({
      x: wrapDegrees(prev.x + delta.x),
      y: wrapDegrees(prev.y + delta.y),
      z: wrapDegrees(prev.z + delta.z),
    }));
  };

  const reset = () => {
    setAngles(ZERO_ANGLES);
    setAutoRotate(false);
  };

  const euler = toEuler(angles);
  const rotatedAxes = AXES.map((axis) => ({
    axis,
    before: new THREE.Vector3(...UNIT_VECTORS[axis]),
    after: new THREE.Vector3(...UNIT_VECTORS[axis]).applyEuler(euler),
  }));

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
          <Canvas camera={{ position: [4, 3.5, 5], fov: 50, near: 0.1, far: 100 }}>
            <Scene
              angles={angles}
              autoRotate={autoRotate}
              autoAxes={autoAxes}
              speed={speed}
              onTick={handleTick}
            />
          </Canvas>
        )}
        <div className="pointer-events-none absolute left-3 top-3 rounded bg-white/80 px-3 py-2 text-xs text-gray-700 shadow">
          <div>虚线：世界坐标轴（旋转前）</div>
          <div>实线箭头：立方体局部坐标轴（旋转后）</div>
          <div>拖动鼠标可旋转视角，滚轮缩放</div>
        </div>
      </div>

      <aside className="w-full overflow-y-auto bg-white p-5 text-sm text-gray-800 shadow-lg lg:w-96">
        <h1 className="mb-4 text-lg font-bold">三维旋转实验室</h1>

        <section className="mb-5 space-y-4">
          {AXES.map((axis) => (
            <div key={axis}>
              <div className="mb-1 flex items-center justify-between">
                <label
                  htmlFor={`slider-${axis}`}
                  className="font-semibold"
                  style={{ color: AXIS_COLORS[axis] }}
                >
                  绕 {axis.toUpperCase()} 轴旋转
                </label>
                <span className="font-mono">
                  {angles[axis].toFixed(1)}° ={" "}
                  {degToRad(angles[axis]).toFixed(3)} rad
                </span>
              </div>
              <input
                id={`slider-${axis}`}
                type="range"
                min={-180}
                max={180}
                step={1}
                value={angles[axis]}
                onChange={(e) =>
                  setAngles((prev) => ({ ...prev, [axis]: Number(e.target.value) }))
                }
                className="w-full"
                style={{ accentColor: AXIS_COLORS[axis] }}
              />
            </div>
          ))}
        </section>

        <section className="mb-5 rounded border border-gray-200 p-3">
          <label className="flex items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={autoRotate}
              onChange={(e) => setAutoRotate(e.target.checked)}
            />
            自动旋转
          </label>
          <div className="mt-2 flex gap-4">
            {AXES.map((axis) => (
              <label key={axis} className="flex items-center gap-1">
                <input
                  type="checkbox"
                  checked={autoAxes[axis]}
                  onChange={(e) =>
                    setAutoAxes((prev) => ({ ...prev, [axis]: e.target.checked }))
                  }
                />
                <span style={{ color: AXIS_COLORS[axis] }}>
                  {axis.toUpperCase()} 轴
                </span>
              </label>
            ))}
          </div>
          <div className="mt-2">
            <label htmlFor="speed" className="mb-1 block">
              速度：{speed}°/秒
            </label>
            <input
              id="speed"
              type="range"
              min={5}
              max={180}
              step={5}
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </section>

        <button
          type="button"
          onClick={reset}
          className="mb-5 w-full rounded bg-gray-800 py-2 font-semibold text-white hover:bg-gray-700"
        >
          重置
        </button>

        <section className="mb-5">
          <h2 className="mb-2 font-semibold">当前旋转角度</h2>
          <div className="grid grid-cols-3 gap-2 text-center font-mono">
            {AXES.map((axis) => (
              <div
                key={axis}
                className="rounded bg-gray-100 py-2"
                style={{ color: AXIS_COLORS[axis] }}
              >
                <div className="text-xs">{axis.toUpperCase()}</div>
                <div className="text-base font-bold">{angles[axis].toFixed(1)}°</div>
              </div>
            ))}
          </div>
          <p className="mt-2 font-mono text-xs text-gray-500">
            rotation.set({degToRad(angles.x).toFixed(3)},{" "}
            {degToRad(angles.y).toFixed(3)}, {degToRad(angles.z).toFixed(3)})
          </p>
        </section>

        <section className="mb-5">
          <h2 className="mb-2 font-semibold">坐标轴方向（旋转前 → 旋转后）</h2>
          <table className="w-full font-mono text-xs">
            <thead>
              <tr className="text-gray-500">
                <th className="text-left">轴</th>
                <th className="text-left">旋转前</th>
                <th className="text-left">旋转后</th>
              </tr>
            </thead>
            <tbody>
              {rotatedAxes.map(({ axis, before, after }) => (
                <tr key={axis} style={{ color: AXIS_COLORS[axis] }}>
                  <td className="py-1 font-bold">{axis.toUpperCase()}</td>
                  <td className="whitespace-pre">{formatVec(before)}</td>
                  <td className="whitespace-pre">{formatVec(after)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="rounded bg-amber-50 p-3 text-xs leading-relaxed text-gray-700">
          <p className="mb-1 font-semibold">知识点</p>
          <p>弧度 = 角度 × π / 180。Three.js 的 rotation 只接受弧度。</p>
          <p>
            欧拉角顺序为 XYZ：object.rotation 依次绕 X、Y、Z 轴旋转，
            顺序不同，最终姿态也不同。
          </p>
        </section>
      </aside>
    </div>
  );
}
