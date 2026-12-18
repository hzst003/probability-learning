"use client";

import { useState, useSyncExternalStore } from "react";
import { Canvas, type ThreeEvent } from "@react-three/fiber";
import {
  Billboard,
  Edges,
  Grid,
  Html,
  Line,
  OrbitControls,
  Text,
} from "@react-three/drei";

type RenderState = "server" | "webgl" | "no-webgl";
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

const CUBE_SIZE = 2;
const HALF = CUBE_SIZE / 2;
const AXIS_LENGTH = 3;

const VERTICES: Vec3[] = [
  [-HALF, -HALF, -HALF],
  [HALF, -HALF, -HALF],
  [HALF, HALF, -HALF],
  [-HALF, HALF, -HALF],
  [-HALF, -HALF, HALF],
  [HALF, -HALF, HALF],
  [HALF, HALF, HALF],
  [-HALF, HALF, HALF],
];

const AXES: { label: string; color: string; dir: Vec3 }[] = [
  { label: "X", color: "#e53935", dir: [1, 0, 0] },
  { label: "Y", color: "#43a047", dir: [0, 1, 0] },
  { label: "Z", color: "#1e88e5", dir: [0, 0, 1] },
];

const formatCoord = ([x, y, z]: Vec3) =>
  `(${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)})`;

function Axes() {
  return (
    <group>
      {AXES.map(({ label, color, dir }) => {
        const end = dir.map((d) => d * AXIS_LENGTH) as Vec3;
        const start = dir.map((d) => -d * AXIS_LENGTH) as Vec3;
        const labelPos = dir.map((d) => d * (AXIS_LENGTH + 0.3)) as Vec3;
        const coneRotation: Vec3 =
          label === "X"
            ? [0, 0, -Math.PI / 2]
            : label === "Z"
              ? [Math.PI / 2, 0, 0]
              : [0, 0, 0];
        return (
          <group key={label}>
            <Line points={[start, end]} color={color} lineWidth={2.5} />
            <mesh position={end} rotation={coneRotation}>
              <coneGeometry args={[0.08, 0.25, 16]} />
              <meshBasicMaterial color={color} />
            </mesh>
            <Billboard position={labelPos}>
              <Text
                fontSize={0.3}
                color={color}
                anchorX="center"
                anchorY="middle"
              >
                {label}
              </Text>
            </Billboard>
          </group>
        );
      })}
    </group>
  );
}

function Vertex({
  index,
  position,
  selected,
  onSelect,
}: {
  index: number;
  position: Vec3;
  selected: boolean;
  onSelect: (index: number) => void;
}) {
  const [hovered, setHovered] = useState(false);

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect(index);
  };

  return (
    <group position={position}>
      <mesh
        onClick={handleClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = "auto";
        }}
        scale={selected || hovered ? 1.4 : 1}
      >
        <sphereGeometry args={[0.09, 24, 24]} />
        <meshStandardMaterial
          color={selected ? "#ff6f00" : "#7b1fa2"}
          emissive={selected ? "#ff6f00" : "#000000"}
          emissiveIntensity={selected ? 0.4 : 0}
        />
      </mesh>
      {selected && (
        <Html distanceFactor={8} position={[0, 0.3, 0]} center>
          <div className="whitespace-nowrap rounded-md border border-orange-300 bg-white/95 px-2 py-1 font-mono text-sm text-gray-800 shadow">
            V{index}: {formatCoord(position)}
          </div>
        </Html>
      )}
    </group>
  );
}

function Scene({
  showVertices,
  selected,
  onSelect,
}: {
  showVertices: boolean;
  selected: number | null;
  onSelect: (index: number) => void;
}) {
  return (
    <>
      <color attach="background" args={["#f5f7fa"]} />
      <ambientLight intensity={0.7} />
      <directionalLight position={[5, 8, 5]} intensity={1} />

      <mesh>
        <boxGeometry args={[CUBE_SIZE, CUBE_SIZE, CUBE_SIZE]} />
        <meshStandardMaterial
          color="#90caf9"
          transparent
          opacity={0.35}
          depthWrite={false}
        />
        <Edges color="#1565c0" />
      </mesh>

      {showVertices &&
        VERTICES.map((v, i) => (
          <Vertex
            key={i}
            index={i}
            position={v}
            selected={selected === i}
            onSelect={onSelect}
          />
        ))}

      <Axes />

      <Grid
        position={[0, -HALF - 0.001, 0]}
        args={[20, 20]}
        cellSize={0.5}
        cellThickness={0.6}
        cellColor="#c5cad3"
        sectionSize={2}
        sectionThickness={1.2}
        sectionColor="#9aa3b2"
        fadeDistance={25}
        infiniteGrid
      />

      <OrbitControls enableDamping makeDefault />
    </>
  );
}

export default function VertexLabPage() {
  const renderState = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );
  const [showVertices, setShowVertices] = useState(true);
  const [selected, setSelected] = useState<number | null>(null);

  const toggleVertices = () => {
    setShowVertices((v) => !v);
    setSelected(null);
  };

  return (
    <div className="relative h-screen w-screen bg-[#f5f7fa] text-gray-800">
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
          camera={{ position: [5, 4, 6.5], fov: 50, near: 0.1, far: 100 }}
          onPointerMissed={() => setSelected(null)}
        >
          <Scene
            showVertices={showVertices}
            selected={selected}
            onSelect={setSelected}
          />
        </Canvas>
      )}

      <div className="absolute left-4 top-4 w-72 rounded-xl border border-gray-200 bg-white/90 p-4 shadow-lg backdrop-blur">
        <h1 className="text-lg font-bold">顶点 Vertex 实验室</h1>
        <p className="mt-1 text-sm text-gray-500">
          边长为 {CUBE_SIZE} 的立方体，中心在原点。点击紫色小球查看顶点坐标。
        </p>

        <div className="mt-4 flex items-center justify-between">
          <span id="vertex-toggle-label" className="text-sm font-medium">
            显示顶点
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={showVertices}
            aria-labelledby="vertex-toggle-label"
            onClick={toggleVertices}
            className={`relative h-6 w-11 rounded-full transition-colors ${
              showVertices ? "bg-blue-500" : "bg-gray-300"
            }`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                showVertices ? "left-5.5" : "left-0.5"
              }`}
            />
          </button>
        </div>

        <div className="mt-4 rounded-lg bg-gray-50 p-3 text-sm">
          <div className="text-gray-500">当前选中顶点</div>
          {selected !== null ? (
            <div className="mt-1 font-mono text-base">
              V{selected} = {formatCoord(VERTICES[selected])}
            </div>
          ) : (
            <div className="mt-1 text-gray-400">未选择</div>
          )}
        </div>

        <div className="mt-4 flex gap-3 text-xs font-medium">
          <span className="text-[#e53935]">■ X 轴</span>
          <span className="text-[#43a047]">■ Y 轴</span>
          <span className="text-[#1e88e5]">■ Z 轴</span>
        </div>
      </div>
    </div>
  );
}
