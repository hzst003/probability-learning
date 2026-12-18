"use client";

import { useRef, useState, useSyncExternalStore, type RefObject } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";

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

interface Product {
  name: string;
  sales: number;
  color: string;
}

type ChartMode = "bar" | "sphere";

const DEFAULT_DATA: Product[] = [
  { name: "商品 A", sales: 100, color: "#60a5fa" },
  { name: "商品 B", sales: 200, color: "#34d399" },
  { name: "商品 C", sales: 150, color: "#fbbf24" },
  { name: "商品 D", sales: 300, color: "#f87171" },
  { name: "商品 E", sales: 250, color: "#a78bfa" },
];

const MAX_SALES = 1000;
const MAX_BAR_HEIGHT = 4;
const MIN_BAR_HEIGHT = 0.05;
const MAX_SPHERE_RADIUS = 0.9;
const MIN_SPHERE_RADIUS = 0.08;
const SPACING = 2;
const BAR_WIDTH = 1;

function clampSales(value: number) {
  if (!Number.isFinite(value)) return 0;
  return Math.min(MAX_SALES, Math.max(0, Math.round(value)));
}

// Html 默认挂到 events.connected 上，该值在 Canvas 连接事件后会变化，导致标签 root 被同步卸载重建而丢失
type LabelPortal = RefObject<HTMLElement>;

interface ItemProps {
  product: Product;
  x: number;
  maxSales: number;
  mode: ChartMode;
  portal: LabelPortal;
}

function DataItem({ product, x, maxSales, mode, portal }: ItemProps) {
  const barRef = useRef<THREE.Mesh>(null);
  const sphereRef = useRef<THREE.Mesh>(null);
  const valueLabelRef = useRef<THREE.Group>(null);

  const ratio = maxSales > 0 ? product.sales / maxSales : 0;
  const barHeight = Math.max(MIN_BAR_HEIGHT, ratio * MAX_BAR_HEIGHT);
  // 球体体积与销量成正比，半径取立方根
  const radius = Math.max(MIN_SPHERE_RADIUS, Math.cbrt(ratio) * MAX_SPHERE_RADIUS);
  const top = mode === "bar" ? barHeight : radius * 2;

  useFrame((_, delta) => {
    const t = 1 - Math.exp(-delta * 8);
    const bar = barRef.current;
    if (bar) {
      bar.scale.y = THREE.MathUtils.lerp(bar.scale.y, barHeight, t);
      bar.position.y = bar.scale.y / 2;
    }
    const sphere = sphereRef.current;
    if (sphere) {
      const s = THREE.MathUtils.lerp(sphere.scale.x, radius, t);
      sphere.scale.setScalar(s);
      sphere.position.y = s;
    }
    const label = valueLabelRef.current;
    if (label) {
      label.position.y = THREE.MathUtils.lerp(label.position.y, top + 0.35, t);
    }
  });

  return (
    <group position={[x, 0, 0]}>
      {mode === "bar" ? (
        <mesh ref={barRef} scale={[1, MIN_BAR_HEIGHT, 1]} castShadow>
          <boxGeometry args={[BAR_WIDTH, 1, BAR_WIDTH]} />
          <meshStandardMaterial color={product.color} roughness={0.4} metalness={0.1} />
        </mesh>
      ) : (
        <mesh ref={sphereRef} scale={MIN_SPHERE_RADIUS} castShadow>
          <sphereGeometry args={[1, 48, 48]} />
          <meshStandardMaterial color={product.color} roughness={0.3} metalness={0.2} />
        </mesh>
      )}

      <group ref={valueLabelRef} position={[0, 0.4, 0]}>
        <Html center portal={portal} zIndexRange={[10, 0]}>
          <div className="pointer-events-none whitespace-nowrap rounded bg-slate-900/80 px-2 py-0.5 font-mono text-sm font-bold text-white">
            {product.sales}
          </div>
        </Html>
      </group>

      <Html position={[0, -0.01, 0.9]} center portal={portal} zIndexRange={[10, 0]}>
        <div className="pointer-events-none whitespace-nowrap text-sm font-medium text-slate-200">
          {product.name}
        </div>
      </Html>
    </group>
  );
}

interface SceneProps {
  data: Product[];
  mode: ChartMode;
  portal: LabelPortal;
}

function Scene({ data, mode, portal }: SceneProps) {
  const maxSales = Math.max(1, ...data.map((d) => d.sales));
  const offset = ((data.length - 1) * SPACING) / 2;
  const floorWidth = data.length * SPACING + 2;

  return (
    <>
      <color attach="background" args={["#0f172a"]} />
      <ambientLight intensity={0.5} />
      <directionalLight position={[5, 10, 6]} intensity={2} castShadow />
      <directionalLight position={[-6, 4, -4]} intensity={0.4} />

      <mesh rotation-x={-Math.PI / 2} position={[0, -0.001, 0]} receiveShadow>
        <planeGeometry args={[floorWidth, 6]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
      <gridHelper args={[floorWidth, floorWidth, "#475569", "#334155"]} />

      {data.map((product, i) => (
        <DataItem
          key={product.name}
          product={product}
          x={i * SPACING - offset}
          maxSales={maxSales}
          mode={mode}
          portal={portal}
        />
      ))}

      <OrbitControls
        enableDamping
        target={[0, 2, 0]}
        minDistance={4}
        maxDistance={30}
        maxPolarAngle={Math.PI / 2 - 0.05}
      />
    </>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-slate-800 px-4 py-2">
      <div className="text-xs text-slate-400">{label}</div>
      <div className="font-mono text-lg font-bold text-white">{value}</div>
    </div>
  );
}

export default function ThreeJs23Page() {
  const renderState = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );
  const [data, setData] = useState<Product[]>(DEFAULT_DATA);
  const [mode, setMode] = useState<ChartMode>("bar");
  const labelLayerRef = useRef<HTMLDivElement>(null);

  const updateSales = (index: number, value: number) => {
    setData((prev) =>
      prev.map((p, i) => (i === index ? { ...p, sales: clampSales(value) } : p)),
    );
  };

  const total = data.reduce((sum, p) => sum + p.sales, 0);
  const average = data.length ? total / data.length : 0;
  const best = data.reduce((a, b) => (b.sales > a.sales ? b : a), data[0]);
  const worst = data.reduce((a, b) => (b.sales < a.sales ? b : a), data[0]);

  return (
    <div className="flex h-screen w-screen flex-col bg-slate-900 text-slate-100">
      <header className="flex flex-wrap items-center gap-3 border-b border-slate-700 px-4 py-3">
        <h1 className="mr-4 text-lg font-bold">3D 数据可视化实验室</h1>
        <StatCard label="商品数" value={String(data.length)} />
        <StatCard label="总销量" value={String(total)} />
        <StatCard label="平均销量" value={average.toFixed(1)} />
        <StatCard label="最高" value={`${best.name} · ${best.sales}`} />
        <StatCard label="最低" value={`${worst.name} · ${worst.sales}`} />
      </header>

      <div className="flex min-h-0 flex-1">
        <main className="relative min-w-0 flex-1 overflow-hidden">
          {renderState === "server" && (
            <div className="flex h-full items-center justify-center text-slate-400">
              3D 场景加载中...
            </div>
          )}
          {renderState === "no-webgl" && (
            <div className="flex h-full items-center justify-center text-slate-300">
              当前浏览器不支持 WebGL，无法显示 3D 场景。
            </div>
          )}
          {renderState === "webgl" && (
            <Canvas shadows camera={{ position: [0, 5, 13], fov: 50, near: 0.1, far: 100 }}>
              <Scene data={data} mode={mode} portal={labelLayerRef as LabelPortal} />
            </Canvas>
          )}
          <div
            ref={labelLayerRef}
            className="pointer-events-none absolute inset-0 overflow-hidden"
          />
          <div className="pointer-events-none absolute bottom-3 left-3 text-xs text-slate-400">
            左键拖动旋转 · 滚轮缩放 · 右键拖动平移
          </div>
        </main>

        <aside className="w-80 shrink-0 space-y-5 overflow-y-auto border-l border-slate-700 p-4 text-sm">
          <div>
            <div className="mb-2 font-medium">展示模式</div>
            <div className="flex gap-2">
              {(
                [
                  ["bar", "柱状图"],
                  ["sphere", "球体图"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  onClick={() => setMode(value)}
                  className={`flex-1 rounded px-3 py-1.5 transition-colors ${
                    mode === value
                      ? "bg-blue-600 text-white"
                      : "bg-slate-700 text-slate-200 hover:bg-slate-600"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-2 font-medium">编辑销量（0 – {MAX_SALES}）</div>
            <ul className="space-y-3">
              {data.map((product, i) => (
                <li key={product.name}>
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2">
                      <span
                        className="inline-block h-3 w-3 rounded-sm"
                        style={{ backgroundColor: product.color }}
                      />
                      {product.name}
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={MAX_SALES}
                      value={product.sales}
                      onChange={(e) => updateSales(i, Number(e.target.value))}
                      className="w-24 rounded bg-slate-800 px-2 py-1 text-right font-mono text-white outline-none ring-1 ring-slate-600 focus:ring-blue-500"
                    />
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={MAX_SALES}
                    step={10}
                    value={product.sales}
                    onChange={(e) => updateSales(i, Number(e.target.value))}
                    className="w-full"
                  />
                </li>
              ))}
            </ul>
          </div>

          <button
            onClick={() => setData(DEFAULT_DATA)}
            className="w-full rounded bg-slate-700 px-3 py-2 transition-colors hover:bg-slate-600"
          >
            恢复默认数据
          </button>

          <p className="text-xs leading-relaxed text-slate-400">
            高度按当前最大销量归一化：最高的柱体固定为 {MAX_BAR_HEIGHT} 个单位，其余按比例缩放，
            避免数值过大或过小导致图形失真。球体图中球的体积与销量成正比。
          </p>
        </aside>
      </div>
    </div>
  );
}
