"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";

type RenderState = "server" | "webgl" | "no-webgl";
type Mode = "indexed" | "non-indexed";
type TriangleId = 0 | 1 | null;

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

const TRI_COLORS = ["#f97316", "#3b82f6"];
const SHARED_COLOR = "#a855f7";

// 正方形的 4 个角：左下、右下、右上、左上
const CORNERS: [number, number, number][] = [
  [-1, -1, 0],
  [1, -1, 0],
  [1, 1, 0],
  [-1, 1, 0],
];
const INDICES = [0, 1, 2, 0, 2, 3];

interface GeometryData {
  positions: Float32Array;
  index: Uint16Array | null;
  /** 每个顶点属于哪些三角形 */
  vertexTriangles: number[][];
  /** 每个顶点对应正方形的哪个角 */
  vertexCorner: number[];
}

function buildData(mode: Mode): GeometryData {
  if (mode === "indexed") {
    const positions = new Float32Array(CORNERS.flat());
    const vertexTriangles = CORNERS.map((_, v) =>
      [0, 1].filter((t) => INDICES.slice(t * 3, t * 3 + 3).includes(v)),
    );
    return {
      positions,
      index: new Uint16Array(INDICES),
      vertexTriangles,
      vertexCorner: [0, 1, 2, 3],
    };
  }
  const positions = new Float32Array(INDICES.flatMap((i) => CORNERS[i]));
  return {
    positions,
    index: null,
    vertexTriangles: INDICES.map((_, v) => [Math.floor(v / 3)]),
    vertexCorner: [...INDICES],
  };
}

function fmt(n: number): string {
  return (n >= 0 ? " " : "") + n.toFixed(1);
}

function Label({
  text,
  color,
  position,
}: {
  text: string;
  color: string;
  position: [number, number, number];
}) {
  const { texture, aspect } = useMemo(() => {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d")!;
    const font = "bold 44px monospace";
    ctx.font = font;
    const width = Math.ceil(ctx.measureText(text).width) + 32;
    canvas.width = width;
    canvas.height = 64;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(0, 0, width, 64, 12);
    ctx.fill();
    ctx.font = font;
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, width / 2, 34);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { texture: tex, aspect: width / 64 };
  }, [text, color]);

  useEffect(() => () => texture.dispose(), [texture]);

  const h = 0.26;
  return (
    <sprite position={position} scale={[h * aspect, h, 1]}>
      <spriteMaterial map={texture} depthTest={false} />
    </sprite>
  );
}

function Square({
  data,
  highlight,
}: {
  data: GeometryData;
  highlight: TriangleId;
}) {
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(data.positions, 3));
    if (data.index) g.setIndex(new THREE.BufferAttribute(data.index, 1));
    // 索引模式下 start/count 指 index 数组位置，非索引模式下指顶点位置
    g.addGroup(0, 3, 0);
    g.addGroup(3, 3, 1);
    g.computeVertexNormals();
    return g;
  }, [data]);

  const materials = useMemo(
    () =>
      TRI_COLORS.map(
        (c) =>
          new THREE.MeshStandardMaterial({
            color: c,
            side: THREE.DoubleSide,
            transparent: true,
          }),
      ),
    [],
  );

  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => materials.forEach((m) => m.dispose()), [materials]);

  useEffect(() => {
    materials.forEach((m, i) => {
      const active = highlight === null || highlight === i;
      m.opacity = active ? 0.9 : 0.15;
      m.emissive.set(highlight === i ? TRI_COLORS[i] : "#000000");
      m.emissiveIntensity = highlight === i ? 0.35 : 0;
    });
  }, [highlight, materials]);

  // 同一位置可能有多个顶点（非索引模式），合并成一个标签
  const labels = CORNERS.map((pos, corner) => {
    const ids = data.vertexCorner
      .map((c, v) => (c === corner ? v : -1))
      .filter((v) => v >= 0);
    return { pos, ids };
  });

  return (
    <>
      <mesh geometry={geometry} material={materials} />
      <mesh geometry={geometry}>
        <meshBasicMaterial color="#1e293b" wireframe />
      </mesh>
      {labels.map(({ pos, ids }, corner) => {
        const shared = ids.some((v) => data.vertexTriangles[v].length > 1);
        const duplicated = ids.length > 1;
        const color = shared
          ? SHARED_COLOR
          : duplicated
            ? "#ef4444"
            : TRI_COLORS[data.vertexTriangles[ids[0]][0]];
        return (
          <group key={corner} position={pos}>
            <mesh>
              <sphereGeometry args={[0.07, 16, 16]} />
              <meshStandardMaterial color={color} />
            </mesh>
            <Label
              text={ids.map((v) => `v${v}`).join(" / ")}
              color={color}
              position={[pos[0] * 0.45, pos[1] * 0.25, 0]}
            />
          </group>
        );
      })}
    </>
  );
}

function Scene({
  data,
  highlight,
}: {
  data: GeometryData;
  highlight: TriangleId;
}) {
  return (
    <>
      <color attach="background" args={["#f8fafc"]} />
      <ambientLight intensity={0.8} />
      <directionalLight position={[3, 4, 5]} intensity={0.8} />
      <gridHelper
        args={[6, 6, "#94a3b8", "#e2e8f0"]}
        rotation={[Math.PI / 2, 0, 0]}
        position={[0, 0, -0.01]}
      />
      <Square data={data} highlight={highlight} />
      <OrbitControls enableDamping />
    </>
  );
}

function TriangleButtons({
  highlight,
  setHighlight,
  data,
}: {
  highlight: TriangleId;
  setHighlight: (t: TriangleId) => void;
  data: GeometryData;
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {([0, 1] as const).map((t) => {
        const verts = data.index
          ? Array.from(data.index.slice(t * 3, t * 3 + 3))
          : [t * 3, t * 3 + 1, t * 3 + 2];
        const active = highlight === t;
        return (
          <button
            key={t}
            type="button"
            onClick={() => setHighlight(active ? null : t)}
            onMouseEnter={() => setHighlight(t)}
            className="rounded-lg border-2 px-2 py-1.5 text-left text-xs transition"
            style={{
              borderColor: TRI_COLORS[t],
              background: active ? `${TRI_COLORS[t]}22` : "white",
            }}
          >
            <div className="font-semibold" style={{ color: TRI_COLORS[t] }}>
              三角形 {t}
            </div>
            <div className="font-mono text-slate-600">
              ({verts.map((v) => `v${v}`).join(", ")})
            </div>
          </button>
        );
      })}
    </div>
  );
}

export default function IndexedGeometryLabPage() {
  const renderState = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );
  const [mode, setMode] = useState<Mode>("indexed");
  const [highlight, setHighlight] = useState<TriangleId>(null);

  const data = useMemo(() => buildData(mode), [mode]);
  const vertexCount = data.positions.length / 3;
  const triangleCount = (data.index ? data.index.length : vertexCount) / 3;
  const positionBytes = data.positions.byteLength;
  const indexBytes = data.index ? data.index.byteLength : 0;

  const vertexInHighlight = (v: number) =>
    highlight !== null && data.vertexTriangles[v].includes(highlight);

  return (
    <div className="flex min-h-screen w-full flex-col bg-slate-50 text-slate-800 lg:h-screen lg:flex-row">
      {/* 左侧：顶点数组 */}
      <aside className="w-full overflow-y-auto border-b border-slate-200 bg-white p-4 lg:h-full lg:w-[320px] lg:border-b-0 lg:border-r">
        <h1 className="text-lg font-bold">Indexed Geometry 实验室</h1>
        <p className="mt-1 text-xs text-slate-500">
          用 BufferGeometry 画一个正方形（由 2 个三角形组成）。
        </p>

        <div className="mt-4 flex rounded-lg bg-slate-100 p-1 text-sm">
          {(["non-indexed", "indexed"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`flex-1 rounded-md py-1.5 font-medium transition ${
                mode === m ? "bg-white shadow" : "text-slate-500"
              }`}
            >
              {m === "indexed" ? "索引模式" : "非索引模式"}
            </button>
          ))}
        </div>

        <h2 className="mt-5 font-semibold">顶点数组 position</h2>
        <p className="text-xs text-slate-500">
          itemSize = 3，每行一个顶点 (x, y, z)
        </p>
        <table className="mt-2 w-full font-mono text-xs">
          <thead>
            <tr className="text-slate-400">
              <th className="py-1 text-left font-medium">顶点</th>
              <th className="py-1 text-left font-medium">x, y, z</th>
              <th className="py-1 text-left font-medium">用于</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: vertexCount }, (_, v) => {
              const tris = data.vertexTriangles[v];
              const shared = tris.length > 1;
              const color = shared ? SHARED_COLOR : TRI_COLORS[tris[0]];
              const lit = vertexInHighlight(v);
              const dim = highlight !== null && !lit;
              return (
                <tr
                  key={v}
                  className="transition"
                  style={{
                    background: lit ? `${color}22` : undefined,
                    opacity: dim ? 0.35 : 1,
                  }}
                >
                  <td
                    className="border-l-4 py-1 pl-2 font-semibold"
                    style={{ borderColor: color, color }}
                  >
                    v{v}
                  </td>
                  <td className="whitespace-pre py-1">
                    {Array.from(data.positions.subarray(v * 3, v * 3 + 3))
                      .map(fmt)
                      .join(",")}
                  </td>
                  <td className="py-1">
                    {shared ? (
                      <span
                        className="rounded px-1 text-white"
                        style={{ background: SHARED_COLOR }}
                      >
                        共享
                      </span>
                    ) : (
                      <span style={{ color }}>T{tris[0]}</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <pre className="mt-3 overflow-x-auto rounded bg-slate-100 p-2 text-[11px] leading-4">
          {`const positions = new Float32Array([\n${Array.from(
            { length: vertexCount },
            (_, v) =>
              `  ${Array.from(data.positions.subarray(v * 3, v * 3 + 3)).join(", ")}, // v${v}`,
          ).join("\n")}\n]);`}
        </pre>
      </aside>

      {/* 中间：3D 场景 */}
      <main className="relative h-[60vh] min-h-0 flex-1 lg:h-full">
        {renderState === "server" && (
          <div className="flex h-full items-center justify-center text-slate-500">
            3D 场景加载中...
          </div>
        )}
        {renderState === "no-webgl" && (
          <div className="flex h-full items-center justify-center text-slate-600">
            当前浏览器不支持 WebGL，无法显示 3D 场景。
          </div>
        )}
        {renderState === "webgl" && (
          <Canvas camera={{ position: [0, 0, 4.5], fov: 50, near: 0.1, far: 100 }}>
            <Scene data={data} highlight={highlight} />
          </Canvas>
        )}

        <div className="pointer-events-none absolute left-3 top-3 grid grid-cols-2 gap-2 text-sm">
          <div className="rounded-lg bg-white/90 px-3 py-2 shadow">
            <div className="text-xs text-slate-500">顶点数量</div>
            <div className="text-2xl font-bold">{vertexCount}</div>
          </div>
          <div className="rounded-lg bg-white/90 px-3 py-2 shadow">
            <div className="text-xs text-slate-500">三角形数量</div>
            <div className="text-2xl font-bold">{triangleCount}</div>
          </div>
          <div className="col-span-2 rounded-lg bg-white/90 px-3 py-1.5 text-xs text-slate-600 shadow">
            内存：position {positionBytes} B + index {indexBytes} B ={" "}
            <b>{positionBytes + indexBytes} B</b>
          </div>
        </div>

        <div
          className="absolute bottom-3 left-1/2 w-[280px] -translate-x-1/2"
          onMouseLeave={() => setHighlight(null)}
        >
          <TriangleButtons
            highlight={highlight}
            setHighlight={setHighlight}
            data={data}
          />
        </div>
      </main>

      {/* 右侧：索引数组 + 解释 */}
      <aside className="w-full overflow-y-auto border-t border-slate-200 bg-white p-4 lg:h-full lg:w-[340px] lg:border-l lg:border-t-0">
        <h2 className="font-semibold">索引数组 index</h2>
        {data.index ? (
          <>
            <p className="text-xs text-slate-500">
              每 3 个数字组成一个三角形，数字就是顶点编号。
            </p>
            <div className="mt-2 space-y-2">
              {([0, 1] as const).map((t) => {
                const dim = highlight !== null && highlight !== t;
                return (
                  <div
                    key={t}
                    className="flex items-center gap-2 transition"
                    style={{ opacity: dim ? 0.35 : 1 }}
                    onMouseEnter={() => setHighlight(t)}
                    onMouseLeave={() => setHighlight(null)}
                  >
                    <span
                      className="w-8 text-xs font-semibold"
                      style={{ color: TRI_COLORS[t] }}
                    >
                      T{t}
                    </span>
                    {Array.from(data.index!.slice(t * 3, t * 3 + 3)).map(
                      (v, k) => {
                        const shared = data.vertexTriangles[v].length > 1;
                        return (
                          <div
                            key={k}
                            className="flex h-12 w-12 flex-col items-center justify-center rounded-lg border-2 font-mono"
                            style={{
                              borderColor: TRI_COLORS[t],
                              background:
                                highlight === t ? `${TRI_COLORS[t]}22` : "white",
                            }}
                          >
                            <span className="text-[10px] text-slate-400">
                              [{t * 3 + k}]
                            </span>
                            <span
                              className="text-lg font-bold"
                              style={{ color: shared ? SHARED_COLOR : undefined }}
                            >
                              {v}
                            </span>
                          </div>
                        );
                      },
                    )}
                  </div>
                );
              })}
            </div>
            <pre className="mt-3 overflow-x-auto rounded bg-slate-100 p-2 text-[11px] leading-4">
              {`geometry.setIndex([\n  0, 1, 2, // T0\n  0, 2, 3, // T1\n]);`}
            </pre>
            <p className="mt-2 text-xs text-slate-500">
              紫色数字 <b style={{ color: SHARED_COLOR }}>0</b> 和{" "}
              <b style={{ color: SHARED_COLOR }}>2</b> 出现了两次：两个三角形共用这两个顶点。
            </p>
          </>
        ) : (
          <>
            <div className="mt-2 rounded-lg border-2 border-dashed border-slate-300 p-3 text-center font-mono text-sm text-slate-400">
              geometry.index = null
            </div>
            <p className="mt-2 text-xs text-slate-500">
              没有索引时，GPU 直接按顺序每 3 个顶点画一个三角形，相当于隐含的顺序：
            </p>
            <div className="mt-2 flex flex-wrap gap-1 font-mono text-xs">
              {Array.from({ length: vertexCount }, (_, v) => {
                const t = Math.floor(v / 3);
                return (
                  <span
                    key={v}
                    className="rounded border px-2 py-1"
                    style={{
                      borderColor: TRI_COLORS[t],
                      color: TRI_COLORS[t],
                      opacity: highlight !== null && highlight !== t ? 0.35 : 1,
                    }}
                  >
                    {v}
                  </span>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-red-500">
              注意左侧 v0 与 v3、v2 与 v4 的坐标完全相同——同一个角被存了两遍。
            </p>
          </>
        )}

        <section className="mt-6 rounded-lg bg-amber-50 p-3 text-sm leading-6">
          <h3 className="font-semibold text-amber-800">顶点共享有什么用？</h3>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-slate-700">
            <li>
              正方形只有 <b>4 个角</b>，但两个三角形一共要用 <b>6 个顶点</b>。
            </li>
            <li>
              <b>非索引</b>：把 6 个顶点全部写进数组，对角线上的两个角各重复一次。
            </li>
            <li>
              <b>索引</b>：只存 4 个不同的角，再用一个“编号清单”告诉 GPU
              每个三角形用哪几个角。
            </li>
            <li>
              好处：数据更少、更省内存；改一个角的位置，两个三角形会一起变，不会出现裂缝。
            </li>
            <li>
              模型越大（成千上万个三角形），一个顶点往往被 4～6 个三角形共用，省下的空间就越明显。
            </li>
          </ul>
        </section>

        <section className="mt-4 rounded-lg bg-slate-50 p-3 text-xs leading-5 text-slate-600">
          <h3 className="mb-1 font-semibold text-slate-700">对比</h3>
          <div className="grid grid-cols-3 gap-y-1">
            <span />
            <span className="font-medium">非索引</span>
            <span className="font-medium">索引</span>
            <span>顶点数</span>
            <span>6</span>
            <span>4</span>
            <span>三角形数</span>
            <span>2</span>
            <span>2</span>
            <span>内存</span>
            <span>72 B</span>
            <span>48 + 12 = 60 B</span>
          </div>
        </section>
      </aside>
    </div>
  );
}
