"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Canvas } from "@react-three/fiber";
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

const AXES = ["X", "Y", "Z"] as const;
const VERTEX_COLORS = ["#ef4444", "#22c55e", "#3b82f6"];
const DEFAULT_VALUES = ["-1.5", "-1", "0", "1.5", "-1", "0", "0", "1.5", "0"];

function parseValues(raw: string[]): number[] {
  return raw.map((v) => {
    const n = Number(v);
    return v.trim() !== "" && Number.isFinite(n) ? n : 0;
  });
}

function isValid(v: string): boolean {
  return v.trim() !== "" && Number.isFinite(Number(v));
}

function Triangle({ positions }: { positions: Float32Array }) {
  const geometryRef = useRef<THREE.BufferGeometry>(null);
  const edgeGeometryRef = useRef<THREE.BufferGeometry>(null);

  useEffect(() => {
    const geometry = geometryRef.current;
    const edgeGeometry = edgeGeometryRef.current;
    if (!geometry || !edgeGeometry) return;

    let attr = geometry.getAttribute("position") as
      | THREE.BufferAttribute
      | undefined;
    if (!attr) {
      attr = new THREE.BufferAttribute(new Float32Array(9), 3);
      geometry.setAttribute("position", attr);
    }
    (attr.array as Float32Array).set(positions);
    attr.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();

    const edgeArray = new Float32Array(12);
    edgeArray.set(positions);
    edgeArray.set(positions.subarray(0, 3), 9);
    edgeGeometry.setAttribute(
      "position",
      new THREE.BufferAttribute(edgeArray, 3),
    );
    edgeGeometry.computeBoundingSphere();
  }, [positions]);

  return (
    <>
      <mesh>
        <bufferGeometry ref={geometryRef} />
        <meshStandardMaterial
          color="#f59e0b"
          side={THREE.DoubleSide}
          transparent
          opacity={0.85}
        />
      </mesh>
      <line>
        <bufferGeometry ref={edgeGeometryRef} />
        <lineBasicMaterial color="#92400e" />
      </line>
      {[0, 1, 2].map((i) => (
        <mesh
          key={i}
          position={[
            positions[i * 3],
            positions[i * 3 + 1],
            positions[i * 3 + 2],
          ]}
        >
          <sphereGeometry args={[0.1, 16, 16]} />
          <meshStandardMaterial color={VERTEX_COLORS[i]} />
        </mesh>
      ))}
    </>
  );
}

function Scene({ positions }: { positions: Float32Array }) {
  return (
    <>
      <color attach="background" args={["#f8fafc"]} />
      <ambientLight intensity={0.7} />
      <directionalLight position={[5, 5, 5]} intensity={1} />
      <gridHelper args={[10, 10, "#94a3b8", "#e2e8f0"]} />
      <axesHelper args={[3]} />
      <Triangle positions={positions} />
      <OrbitControls enableDamping />
    </>
  );
}

export default function BufferGeometryLabPage() {
  const renderState = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );
  const [rawValues, setRawValues] = useState<string[]>(DEFAULT_VALUES);

  const positions = new Float32Array(parseValues(rawValues));

  const updateValue = (index: number, value: string) => {
    setRawValues((prev) => prev.map((v, i) => (i === index ? value : v)));
  };

  return (
    <div className="flex h-screen w-screen flex-col bg-slate-50 text-slate-800 lg:flex-row">
      <div className="h-1/2 min-h-0 flex-1 lg:h-full">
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
          <Canvas camera={{ position: [0, 1, 6], fov: 50, near: 0.1, far: 100 }}>
            <Scene positions={positions} />
          </Canvas>
        )}
      </div>

      <aside className="h-1/2 w-full overflow-y-auto border-t border-slate-200 bg-white p-5 lg:h-full lg:w-[420px] lg:border-l lg:border-t-0">
        <h1 className="text-xl font-bold">BufferGeometry 数据实验室</h1>
        <p className="mt-1 text-sm text-slate-500">
          三角形的 3 个顶点保存在一个 Float32Array 中，通过{" "}
          <code className="rounded bg-slate-100 px-1">position</code>{" "}
          attribute（itemSize = 3）交给 BufferGeometry。
        </p>

        <section className="mt-5">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-semibold">编辑顶点坐标</h2>
            <button
              type="button"
              onClick={() => setRawValues(DEFAULT_VALUES)}
              className="rounded border border-slate-300 px-2 py-0.5 text-xs hover:bg-slate-100"
            >
              重置
            </button>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-slate-500">
                <th className="py-1 text-left font-medium">顶点</th>
                {AXES.map((a) => (
                  <th key={a} className="py-1 font-medium">
                    {a}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[0, 1, 2].map((v) => (
                <tr key={v}>
                  <td
                    className="py-1 font-mono font-semibold"
                    style={{ color: VERTEX_COLORS[v] }}
                  >
                    v{v}
                  </td>
                  {AXES.map((axis, a) => {
                    const idx = v * 3 + a;
                    const valid = isValid(rawValues[idx]);
                    return (
                      <td key={axis} className="px-1 py-1">
                        <input
                          type="number"
                          step={0.1}
                          value={rawValues[idx]}
                          onChange={(e) => updateValue(idx, e.target.value)}
                          aria-label={`v${v} ${axis}`}
                          className={`w-full rounded border px-2 py-1 font-mono outline-none focus:ring-2 focus:ring-amber-300 ${
                            valid
                              ? "border-slate-300"
                              : "border-red-400 bg-red-50"
                          }`}
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-1 text-xs text-slate-400">
            输入无效时按 0 处理；场景中的彩色小球对应各顶点，拖动鼠标可旋转视角。
          </p>
        </section>

        <section className="mt-5">
          <h2 className="mb-2 font-semibold">三个顶点的 XYZ 数值</h2>
          <div className="space-y-1 font-mono text-sm">
            {[0, 1, 2].map((v) => (
              <div
                key={v}
                className="rounded bg-slate-50 px-2 py-1"
                style={{ borderLeft: `4px solid ${VERTEX_COLORS[v]}` }}
              >
                v{v}: X = {positions[v * 3]}, Y = {positions[v * 3 + 1]}, Z ={" "}
                {positions[v * 3 + 2]}
              </div>
            ))}
          </div>
        </section>

        <section className="mt-5">
          <h2 className="mb-2 font-semibold">Float32Array 数据</h2>
          <pre className="overflow-x-auto rounded bg-slate-100 p-3 text-xs leading-5">
            {`const positions = new Float32Array([\n${[0, 1, 2]
              .map(
                (v) =>
                  `  ${Array.from(positions.subarray(v * 3, v * 3 + 3)).join(", ")}, // v${v}`,
              )
              .join("\n")}\n]);\n\ngeometry.setAttribute(\n  "position",\n  new THREE.BufferAttribute(positions, 3)\n);`}
          </pre>
          <div className="mt-2 grid grid-cols-3 gap-1 font-mono text-xs">
            {Array.from(positions).map((n, i) => (
              <div
                key={i}
                className="rounded border border-slate-200 px-1.5 py-1"
                title={`v${Math.floor(i / 3)}.${AXES[i % 3]}`}
              >
                <span className="text-slate-400">[{i}]</span> {n}
              </div>
            ))}
          </div>
          <ul className="mt-2 space-y-0.5 text-xs text-slate-500">
            <li>length = {positions.length}（3 顶点 × 3 分量）</li>
            <li>
              byteLength = {positions.byteLength} 字节（每个 float32 占{" "}
              {Float32Array.BYTES_PER_ELEMENT} 字节）
            </li>
            <li>count = {positions.length / 3}（attribute.count = length / itemSize）</li>
            <li>
              提示：输入 0.1 会显示为 {new Float32Array([0.1])[0]}，这是单精度浮点的精度误差。
            </li>
          </ul>
        </section>
      </aside>
    </div>
  );
}
