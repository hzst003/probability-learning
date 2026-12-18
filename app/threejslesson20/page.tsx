"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";

type RenderState = "server" | "webgl" | "no-webgl";
type ViewMode = "solid" | "wireframe" | "both";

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

const MODES: { value: ViewMode; label: string }[] = [
  { value: "solid", label: "实体" },
  { value: "wireframe", label: "线框" },
  { value: "both", label: "实体 + 线框" },
];

interface ShapeInfo {
  name: string;
  color: string;
  position: [number, number, number];
  geometry: THREE.BufferGeometry;
}

function countTriangles(geometry: THREE.BufferGeometry): number {
  const index = geometry.getIndex();
  if (index) return index.count / 3;
  return geometry.getAttribute("position").count / 3;
}

function createShapes(detail: number): ShapeInfo[] {
  const radial = Math.max(3, detail * 2);
  return [
    {
      name: "立方体",
      color: "#f97316",
      position: [-4.5, 0, 0],
      geometry: new THREE.BoxGeometry(1.6, 1.6, 1.6, detail, detail, detail),
    },
    {
      name: "球体",
      color: "#3b82f6",
      position: [-1.5, 0, 0],
      geometry: new THREE.SphereGeometry(1, radial, Math.max(2, detail)),
    },
    {
      name: "圆柱体",
      color: "#22c55e",
      position: [1.5, 0, 0],
      geometry: new THREE.CylinderGeometry(0.8, 0.8, 1.8, radial, detail),
    },
    {
      name: "圆环",
      color: "#a855f7",
      position: [4.5, 0, 0],
      geometry: new THREE.TorusGeometry(0.8, 0.3, Math.max(3, detail), radial),
    },
  ];
}

function Shape({ shape, mode }: { shape: ShapeInfo; mode: ViewMode }) {
  const showSolid = mode !== "wireframe";
  const showWire = mode !== "solid";

  return (
    <group position={shape.position}>
      {showSolid && (
        <mesh geometry={shape.geometry}>
          <meshStandardMaterial
            color={shape.color}
            roughness={0.45}
            metalness={0.1}
            polygonOffset
            polygonOffsetFactor={1}
            polygonOffsetUnits={1}
          />
        </mesh>
      )}
      {showWire && (
        <mesh geometry={shape.geometry}>
          <meshBasicMaterial
            color={mode === "both" ? "#111827" : shape.color}
            wireframe
            transparent={mode === "both"}
            opacity={mode === "both" ? 0.6 : 1}
          />
        </mesh>
      )}
    </group>
  );
}

function Scene({
  shapes,
  mode,
  showGrid,
}: {
  shapes: ShapeInfo[];
  mode: ViewMode;
  showGrid: boolean;
}) {
  return (
    <>
      <color attach="background" args={["#e5e5e5"]} />
      <ambientLight intensity={0.5} />
      <directionalLight position={[5, 8, 5]} intensity={1.2} />
      <directionalLight position={[-5, -3, -5]} intensity={0.3} />
      {shapes.map((shape) => (
        <Shape key={shape.name} shape={shape} mode={mode} />
      ))}
      {showGrid && (
        <gridHelper args={[16, 16, "#6b7280", "#a3a3a3"]} position={[0, -1.3, 0]} />
      )}
      <OrbitControls enableDamping minDistance={3} maxDistance={30} />
    </>
  );
}

export default function ThreeLesson20Page() {
  const renderState = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );
  const [mode, setMode] = useState<ViewMode>("both");
  const [detail, setDetail] = useState(8);
  const [showGrid, setShowGrid] = useState(true);

  const shapes = useMemo(() => createShapes(detail), [detail]);

  useEffect(() => {
    return () => shapes.forEach((shape) => shape.geometry.dispose());
  }, [shapes]);

  const counts = shapes.map((shape) => ({
    name: shape.name,
    color: shape.color,
    triangles: countTriangles(shape.geometry),
  }));
  const total = counts.reduce((sum, item) => sum + item.triangles, 0);

  return (
    <div className="relative h-screen w-screen bg-[#e5e5e5]">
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
        <>
          <Canvas camera={{ position: [0, 4, 10], fov: 50, near: 0.1, far: 100 }}>
            <Scene shapes={shapes} mode={mode} showGrid={showGrid} />
          </Canvas>

          <div className="absolute left-4 top-4 w-72 space-y-4 rounded-lg bg-white/90 p-4 text-sm text-gray-800 shadow-lg">
            <h1 className="text-base font-bold">Three.js 线框实验室</h1>

            <div>
              <div className="mb-2 font-medium">显示模式</div>
              <div className="flex gap-1">
                {MODES.map((item) => (
                  <button
                    key={item.value}
                    onClick={() => setMode(item.value)}
                    className={`flex-1 rounded px-2 py-1 transition-colors ${
                      mode === item.value
                        ? "bg-blue-600 text-white"
                        : "bg-gray-200 hover:bg-gray-300"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1 flex justify-between font-medium">
                <span>细分程度</span>
                <span className="text-blue-600">{detail}</span>
              </div>
              <input
                type="range"
                min={1}
                max={32}
                value={detail}
                onChange={(e) => setDetail(Number(e.target.value))}
                className="w-full"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={showGrid}
                onChange={(e) => setShowGrid(e.target.checked)}
              />
              显示网格
            </label>

            <div>
              <div className="mb-1 font-medium">三角形数量</div>
              <ul className="space-y-1">
                {counts.map((item) => (
                  <li key={item.name} className="flex justify-between">
                    <span className="flex items-center gap-2">
                      <span
                        className="inline-block h-3 w-3 rounded-sm"
                        style={{ backgroundColor: item.color }}
                      />
                      {item.name}
                    </span>
                    <span className="font-mono">{item.triangles.toLocaleString()}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-2 flex justify-between border-t pt-2 font-bold">
                <span>合计</span>
                <span className="font-mono">{total.toLocaleString()}</span>
              </div>
            </div>

            <p className="text-xs text-gray-500">
              左键拖动旋转，滚轮缩放，右键拖动平移。
            </p>
          </div>
        </>
      )}
    </div>
  );
}
