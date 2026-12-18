"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { Canvas, useFrame, type ThreeEvent } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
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
type Rotation = { x: number; y: number; z: number };

type FaceInfo = {
  name: string;
  normal: Vec3;
  color: string;
};

const CUBE_SIZE = 1.6;
const HALF = CUBE_SIZE / 2;

// 顺序与 BoxGeometry 的材质组一致：+X, -X, +Y, -Y, +Z, -Z
const FACES: FaceInfo[] = [
  { name: "右面 +X", normal: [1, 0, 0], color: "#ef4444" },
  { name: "左面 -X", normal: [-1, 0, 0], color: "#f472b6" },
  { name: "上面 +Y", normal: [0, 1, 0], color: "#22c55e" },
  { name: "下面 -Y", normal: [0, -1, 0], color: "#a3e635" },
  { name: "前面 +Z", normal: [0, 0, 1], color: "#3b82f6" },
  { name: "后面 -Z", normal: [0, 0, -1], color: "#22d3ee" },
];

const DEG = Math.PI / 180;

function toEuler(r: Rotation) {
  return new THREE.Euler(r.x * DEG, r.y * DEG, r.z * DEG);
}

function worldNormal(normal: Vec3, r: Rotation) {
  return new THREE.Vector3(...normal).applyEuler(toEuler(r)).normalize();
}

function lightDirection(azimuth: number, elevation: number) {
  const a = azimuth * DEG;
  const e = elevation * DEG;
  return new THREE.Vector3(
    Math.cos(e) * Math.sin(a),
    Math.sin(e),
    Math.cos(e) * Math.cos(a),
  ).normalize();
}

const fmt = (v: number) => (Math.abs(v) < 0.0005 ? 0 : v).toFixed(3);

const UP = new THREE.Vector3(0, 1, 0);

function Arrow({
  origin,
  direction,
  color,
  length = 1,
  thickness = 1,
  onClick,
}: {
  origin: Vec3;
  direction: Vec3;
  color: string;
  length?: number;
  thickness?: number;
  onClick?: (e: ThreeEvent<MouseEvent>) => void;
}) {
  const quaternion = useMemo(
    () =>
      new THREE.Quaternion().setFromUnitVectors(
        UP,
        new THREE.Vector3(...direction).normalize(),
      ),
    [direction],
  );
  const headLength = Math.min(0.25, length * 0.3);
  const shaftLength = length - headLength;
  const shaftRadius = 0.025 * thickness;
  const headRadius = 0.08 * thickness;

  return (
    <group position={origin} quaternion={quaternion} onClick={onClick}>
      <mesh position={[0, shaftLength / 2, 0]}>
        <cylinderGeometry args={[shaftRadius, shaftRadius, shaftLength, 12]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <mesh position={[0, shaftLength + headLength / 2, 0]}>
        <coneGeometry args={[headRadius, headLength, 16]} />
        <meshBasicMaterial color={color} />
      </mesh>
    </group>
  );
}

function NormalCube({
  rotation,
  showNormals,
  selected,
  onSelect,
  autoRotate,
  onAutoRotate,
}: {
  rotation: Rotation;
  showNormals: boolean;
  selected: number;
  onSelect: (index: number) => void;
  autoRotate: boolean;
  onAutoRotate: (deltaDeg: number) => void;
}) {
  useFrame((_, delta) => {
    if (autoRotate) onAutoRotate(delta * 30);
  });

  const handleCubeClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const index = e.face?.materialIndex;
    if (typeof index === "number") onSelect(index);
  };

  return (
    <group rotation={[rotation.x * DEG, rotation.y * DEG, rotation.z * DEG]}>
      <mesh onClick={handleCubeClick} castShadow receiveShadow>
        <boxGeometry args={[CUBE_SIZE, CUBE_SIZE, CUBE_SIZE]} />
        {FACES.map((face, i) => (
          <meshStandardMaterial
            key={face.name}
            attach={`material-${i}`}
            color={i === selected ? face.color : "#d4d4d8"}
            emissive={i === selected ? face.color : "#000000"}
            emissiveIntensity={i === selected ? 0.15 : 0}
            roughness={0.5}
            metalness={0.1}
          />
        ))}
      </mesh>

      {showNormals &&
        FACES.map((face, i) => (
          <Arrow
            key={face.name}
            origin={[
              face.normal[0] * HALF,
              face.normal[1] * HALF,
              face.normal[2] * HALF,
            ]}
            direction={face.normal}
            color={face.color}
            length={i === selected ? 1.3 : 0.9}
            thickness={i === selected ? 1.5 : 1}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(i);
            }}
          />
        ))}
    </group>
  );
}

function LightRig({
  azimuth,
  elevation,
  intensity,
}: {
  azimuth: number;
  elevation: number;
  intensity: number;
}) {
  const dir = lightDirection(azimuth, elevation);
  const distance = 4;
  const pos: Vec3 = [dir.x * distance, dir.y * distance, dir.z * distance];
  const toCenter: Vec3 = [-dir.x, -dir.y, -dir.z];

  return (
    <>
      <directionalLight
        position={pos}
        intensity={intensity}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <mesh position={pos}>
        <sphereGeometry args={[0.15, 16, 16]} />
        <meshBasicMaterial color="#facc15" />
      </mesh>
      <Arrow
        origin={pos}
        direction={toCenter}
        color="#facc15"
        length={1.2}
        thickness={0.8}
      />
    </>
  );
}

function Scene(props: {
  rotation: Rotation;
  showNormals: boolean;
  selected: number;
  onSelect: (index: number) => void;
  autoRotate: boolean;
  onAutoRotate: (deltaDeg: number) => void;
  azimuth: number;
  elevation: number;
  intensity: number;
  ambient: number;
}) {
  return (
    <>
      <color attach="background" args={["#0f172a"]} />
      <ambientLight intensity={props.ambient} />
      <LightRig
        azimuth={props.azimuth}
        elevation={props.elevation}
        intensity={props.intensity}
      />
      <NormalCube
        rotation={props.rotation}
        showNormals={props.showNormals}
        selected={props.selected}
        onSelect={props.onSelect}
        autoRotate={props.autoRotate}
        onAutoRotate={props.onAutoRotate}
      />
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -2, 0]}
        receiveShadow
      >
        <planeGeometry args={[12, 12]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
      <gridHelper args={[12, 12, "#475569", "#334155"]} position={[0, -1.99, 0]} />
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
  step = 1,
  unit = "",
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block text-xs">
      <div className="mb-1 flex justify-between text-slate-300">
        <span>{label}</span>
        <span className="font-mono">
          {Number.isInteger(step) ? Math.round(value) : value.toFixed(2)}
          {unit}
        </span>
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

const wrap = (deg: number) => ((((deg + 180) % 360) + 360) % 360) - 180;

export default function ThreeLesson16Page() {
  const renderState = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );

  const [rotation, setRotation] = useState<Rotation>({ x: 20, y: 30, z: 0 });
  const [showNormals, setShowNormals] = useState(true);
  const [selected, setSelected] = useState(4);
  const [autoRotate, setAutoRotate] = useState(false);
  const [azimuth, setAzimuth] = useState(45);
  const [elevation, setElevation] = useState(40);
  const [intensity, setIntensity] = useState(2);
  const [ambient, setAmbient] = useState(0.15);

  const face = FACES[selected];
  const world = worldNormal(face.normal, rotation);
  const light = lightDirection(azimuth, elevation);
  const lambert = Math.max(0, world.dot(light));
  const angle = Math.acos(THREE.MathUtils.clamp(world.dot(light), -1, 1)) / DEG;

  const handleAutoRotate = (d: number) =>
    setRotation((r) => ({ ...r, y: wrap(r.y + d) }));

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
        <Canvas
          shadows
          camera={{ position: [4, 3, 5], fov: 50, near: 0.1, far: 100 }}
        >
          <Scene
            rotation={rotation}
            showNormals={showNormals}
            selected={selected}
            onSelect={setSelected}
            autoRotate={autoRotate}
            onAutoRotate={handleAutoRotate}
            azimuth={azimuth}
            elevation={elevation}
            intensity={intensity}
            ambient={ambient}
          />
        </Canvas>
      )}

      <div className="absolute left-4 top-4 w-80 max-h-[calc(100vh-2rem)] space-y-4 overflow-y-auto rounded-xl bg-slate-950/85 p-4 shadow-xl backdrop-blur">
        <div>
          <h1 className="text-lg font-bold">Lesson 16 · 法线 Normal 实验室</h1>
          <p className="mt-1 text-xs text-slate-400">
            点击立方体的面或法线箭头选中该面；拖拽画布可旋转视角。
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setShowNormals((v) => !v)}
            className={`flex-1 rounded-md px-3 py-2 text-sm font-medium transition ${
              showNormals
                ? "bg-sky-500 text-white hover:bg-sky-400"
                : "bg-slate-700 text-slate-200 hover:bg-slate-600"
            }`}
          >
            {showNormals ? "隐藏法线" : "显示法线"}
          </button>
          <button
            onClick={() => setAutoRotate((v) => !v)}
            className={`flex-1 rounded-md px-3 py-2 text-sm font-medium transition ${
              autoRotate
                ? "bg-emerald-500 text-white hover:bg-emerald-400"
                : "bg-slate-700 text-slate-200 hover:bg-slate-600"
            }`}
          >
            {autoRotate ? "停止自转" : "自动旋转"}
          </button>
        </div>

        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-slate-200">立方体旋转</h2>
          <Slider
            label="绕 X 轴"
            value={rotation.x}
            min={-180}
            max={180}
            unit="°"
            onChange={(x) => setRotation((r) => ({ ...r, x }))}
          />
          <Slider
            label="绕 Y 轴"
            value={rotation.y}
            min={-180}
            max={180}
            unit="°"
            onChange={(y) => setRotation((r) => ({ ...r, y }))}
          />
          <Slider
            label="绕 Z 轴"
            value={rotation.z}
            min={-180}
            max={180}
            unit="°"
            onChange={(z) => setRotation((r) => ({ ...r, z }))}
          />
          <button
            onClick={() => setRotation({ x: 0, y: 0, z: 0 })}
            className="w-full rounded-md bg-slate-700 px-3 py-1.5 text-xs hover:bg-slate-600"
          >
            重置旋转
          </button>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-slate-200">选择面（法线颜色）</h2>
          <div className="grid grid-cols-2 gap-2">
            {FACES.map((f, i) => (
              <button
                key={f.name}
                onClick={() => setSelected(i)}
                className={`flex items-center gap-2 rounded-md border px-2 py-1.5 text-xs transition ${
                  i === selected
                    ? "border-white bg-slate-700"
                    : "border-slate-700 hover:bg-slate-800"
                }`}
              >
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: f.color }}
                />
                {f.name}
              </button>
            ))}
          </div>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-slate-200">方向光</h2>
          <Slider
            label="方位角"
            value={azimuth}
            min={-180}
            max={180}
            unit="°"
            onChange={setAzimuth}
          />
          <Slider
            label="仰角"
            value={elevation}
            min={-89}
            max={89}
            unit="°"
            onChange={setElevation}
          />
          <Slider
            label="光照强度"
            value={intensity}
            min={0}
            max={5}
            step={0.1}
            onChange={setIntensity}
          />
          <Slider
            label="环境光"
            value={ambient}
            min={0}
            max={1}
            step={0.05}
            onChange={setAmbient}
          />
        </section>
      </div>

      <div className="absolute right-4 top-4 w-72 space-y-3 rounded-xl bg-slate-950/85 p-4 shadow-xl backdrop-blur">
        <div className="flex items-center gap-2">
          <span
            className="h-3 w-3 rounded-full"
            style={{ backgroundColor: face.color }}
          />
          <h2 className="text-sm font-semibold">当前选中：{face.name}</h2>
        </div>

        <div>
          <div className="mb-1 text-xs text-slate-400">局部法线（几何体空间）</div>
          <VectorRow v={face.normal} />
        </div>

        <div>
          <div className="mb-1 text-xs text-slate-400">世界法线（旋转后）</div>
          <VectorRow v={[world.x, world.y, world.z]} />
        </div>

        <div>
          <div className="mb-1 text-xs text-slate-400">光线方向 L（指向光源）</div>
          <VectorRow v={[light.x, light.y, light.z]} />
        </div>

        <div className="space-y-1 border-t border-slate-700 pt-3 text-xs">
          <div className="flex justify-between">
            <span className="text-slate-400">N · L</span>
            <span className="font-mono">{fmt(world.dot(light))}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">法线与光线夹角</span>
            <span className="font-mono">{angle.toFixed(1)}°</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">漫反射亮度 max(0, N·L)</span>
            <span className="font-mono">{fmt(lambert)}</span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded bg-slate-800">
            <div
              className="h-full bg-yellow-400 transition-[width]"
              style={{ width: `${lambert * 100}%` }}
            />
          </div>
          <p className="pt-2 leading-relaxed text-slate-400">
            法线越正对光源（N·L 越接近 1），面越亮；夹角超过 90° 时 N·L ≤ 0，
            该面只受环境光照亮。
          </p>
        </div>
      </div>
    </div>
  );
}

function VectorRow({ v }: { v: Vec3 }) {
  const labels = ["X", "Y", "Z"];
  const colors = ["text-red-400", "text-green-400", "text-blue-400"];
  return (
    <div className="grid grid-cols-3 gap-2 font-mono text-sm">
      {v.map((n, i) => (
        <div key={labels[i]} className="rounded bg-slate-800 px-2 py-1 text-center">
          <span className={`${colors[i]} mr-1`}>{labels[i]}</span>
          {fmt(n)}
        </div>
      ))}
    </div>
  );
}
