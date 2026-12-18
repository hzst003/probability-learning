"use client";

import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Canvas, useFrame, type ThreeEvent } from "@react-three/fiber";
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

type FaceDef = {
  name: string;
  normal: Vec3;
  // 四个角按从外侧看逆时针排列，保证三角形法线朝外
  corners: [Vec3, Vec3, Vec3, Vec3];
};

type TriangleData = {
  id: number;
  faceName: string;
  half: "A" | "B";
  vertices: [Vec3, Vec3, Vec3];
  normal: THREE.Vector3;
  centroid: THREE.Vector3;
  faceCenter: THREE.Vector3;
  color: string;
};

const FACES: FaceDef[] = [
  {
    name: "+X 右面",
    normal: [1, 0, 0],
    corners: [
      [1, -1, 1],
      [1, -1, -1],
      [1, 1, -1],
      [1, 1, 1],
    ],
  },
  {
    name: "-X 左面",
    normal: [-1, 0, 0],
    corners: [
      [-1, -1, -1],
      [-1, -1, 1],
      [-1, 1, 1],
      [-1, 1, -1],
    ],
  },
  {
    name: "+Y 顶面",
    normal: [0, 1, 0],
    corners: [
      [-1, 1, 1],
      [1, 1, 1],
      [1, 1, -1],
      [-1, 1, -1],
    ],
  },
  {
    name: "-Y 底面",
    normal: [0, -1, 0],
    corners: [
      [-1, -1, -1],
      [1, -1, -1],
      [1, -1, 1],
      [-1, -1, 1],
    ],
  },
  {
    name: "+Z 前面",
    normal: [0, 0, 1],
    corners: [
      [-1, -1, 1],
      [1, -1, 1],
      [1, 1, 1],
      [-1, 1, 1],
    ],
  },
  {
    name: "-Z 后面",
    normal: [0, 0, -1],
    corners: [
      [1, -1, -1],
      [-1, -1, -1],
      [-1, 1, -1],
      [1, 1, -1],
    ],
  },
];

function buildTriangles(): TriangleData[] {
  const result: TriangleData[] = [];
  FACES.forEach((face) => {
    const [a, b, c, d] = face.corners;
    const faceCenter = new THREE.Vector3();
    face.corners.forEach((p) => faceCenter.add(new THREE.Vector3(...p)));
    faceCenter.divideScalar(4);

    const halves: { half: "A" | "B"; vertices: [Vec3, Vec3, Vec3] }[] = [
      { half: "A", vertices: [a, b, c] },
      { half: "B", vertices: [a, c, d] },
    ];

    halves.forEach(({ half, vertices }) => {
      const id = result.length;
      const centroid = new THREE.Vector3();
      vertices.forEach((p) => centroid.add(new THREE.Vector3(...p)));
      centroid.divideScalar(3);
      const hue = (id * 360) / 12;
      result.push({
        id,
        faceName: face.name,
        half,
        vertices,
        normal: new THREE.Vector3(...face.normal),
        centroid,
        faceCenter,
        color: `hsl(${hue}, 75%, ${half === "A" ? 55 : 42}%)`,
      });
    });
  });
  return result;
}

const fmt = (n: number) => (Object.is(n, -0) ? 0 : n).toFixed(2);
const fmtVec = (v: Vec3) => `(${fmt(v[0])}, ${fmt(v[1])}, ${fmt(v[2])})`;

function Triangle({
  data,
  selected,
  wireframe,
  explode,
  onSelect,
}: {
  data: TriangleData;
  selected: boolean;
  wireframe: boolean;
  explode: boolean;
  onSelect: (id: number) => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(data.vertices.flat(), 3),
    );
    g.computeVertexNormals();
    return g;
  }, [data]);

  const edgeGeometry = useMemo(() => {
    const [p0, p1, p2] = data.vertices;
    const g = new THREE.BufferGeometry();
    g.setAttribute(
      "position",
      new THREE.Float32BufferAttribute([...p0, ...p1, ...p1, ...p2, ...p2, ...p0], 3),
    );
    return g;
  }, [data]);

  const explodeTarget = useMemo(() => {
    const inPlane = data.centroid.clone().sub(data.faceCenter).multiplyScalar(0.45);
    return data.normal.clone().multiplyScalar(0.9).add(inPlane);
  }, [data]);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const target = explode ? explodeTarget : new THREE.Vector3();
    groupRef.current.position.lerp(target, Math.min(1, delta * 6));
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 4) return;
    onSelect(data.id);
  };

  return (
    <group ref={groupRef}>
      <mesh
        geometry={geometry}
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
      >
        <meshStandardMaterial
          color={selected ? "#ffffff" : data.color}
          emissive={selected ? data.color : hovered ? "#333333" : "#000000"}
          emissiveIntensity={selected ? 0.6 : 1}
          side={THREE.DoubleSide}
          polygonOffset
          polygonOffsetFactor={1}
          polygonOffsetUnits={1}
        />
      </mesh>

      {(wireframe || selected) && (
        <lineSegments geometry={edgeGeometry}>
          <lineBasicMaterial color={selected ? "#ff2d55" : "#111111"} />
        </lineSegments>
      )}

      {selected &&
        data.vertices.map((v, i) => (
          <group key={i} position={v}>
            <mesh>
              <sphereGeometry args={[0.05, 16, 16]} />
              <meshBasicMaterial color="#ff2d55" />
            </mesh>
            <Html
              distanceFactor={8}
              center
              zIndexRange={[10, 0]}
              style={{ pointerEvents: "none" }}
            >
              <div className="translate-y-[-18px] whitespace-nowrap rounded bg-black/75 px-1.5 py-0.5 font-mono text-[11px] text-white">
                V{i} {fmtVec(v)}
              </div>
            </Html>
          </group>
        ))}
    </group>
  );
}

function Scene({
  triangles,
  selectedId,
  wireframe,
  explode,
  onSelect,
}: {
  triangles: TriangleData[];
  selectedId: number | null;
  wireframe: boolean;
  explode: boolean;
  onSelect: (id: number) => void;
}) {
  return (
    <>
      <color attach="background" args={["#e5e5e5"]} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[5, 6, 4]} intensity={1.2} />
      <directionalLight position={[-4, -3, -5]} intensity={0.4} />
      {triangles.map((t) => (
        <Triangle
          key={t.id}
          data={t}
          selected={selectedId === t.id}
          wireframe={wireframe}
          explode={explode}
          onSelect={onSelect}
        />
      ))}
      <axesHelper args={[2.2]} />
      <OrbitControls enableDamping />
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
    <label className="flex cursor-pointer items-center justify-between gap-3 py-1">
      <span>{label}</span>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={`relative h-5 w-9 rounded-full transition-colors ${checked ? "bg-blue-500" : "bg-gray-300"}`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${checked ? "left-4.5" : "left-0.5"}`}
        />
      </button>
    </label>
  );
}

export default function TriangleFaceLabPage() {
  const renderState = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );

  const triangles = useMemo(() => buildTriangles(), []);
  // BoxGeometry 构造时会用 Math.random() 生成 uuid，只能在客户端创建
  const boxTriangleCount = useMemo(() => {
    if (renderState === "server") return null;
    const g = new THREE.BoxGeometry(2, 2, 2);
    const count = (g.index?.count ?? 0) / 3;
    g.dispose();
    return count;
  }, [renderState]);

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [wireframe, setWireframe] = useState(true);
  const [explode, setExplode] = useState(false);

  const selected = selectedId === null ? null : triangles[selectedId];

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
        <Canvas
          camera={{ position: [4, 3.5, 5], fov: 50, near: 0.1, far: 100 }}
          onPointerMissed={() => setSelectedId(null)}
        >
          <Scene
            triangles={triangles}
            selectedId={selectedId}
            wireframe={wireframe}
            explode={explode}
            onSelect={setSelectedId}
          />
        </Canvas>
      )}

      <div className="absolute left-4 top-4 z-20 w-72 rounded-xl bg-white/90 p-4 text-sm text-gray-800 shadow-lg backdrop-blur">
        <h1 className="mb-1 text-base font-bold">三角形面 Face 实验室</h1>
        <p className="mb-3 text-xs text-gray-500">
          立方体的每个正方形面由两个三角形组成。拖动鼠标旋转，滚轮缩放，点击三角形查看顶点。
        </p>

        <div className="mb-3 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg bg-gray-100 p-2">
            <div className="text-lg font-bold">{FACES.length}</div>
            <div className="text-xs text-gray-500">正方形面</div>
          </div>
          <div className="rounded-lg bg-gray-100 p-2">
            <div className="text-lg font-bold">×2</div>
            <div className="text-xs text-gray-500">每面三角形</div>
          </div>
          <div className="rounded-lg bg-blue-100 p-2">
            <div className="text-lg font-bold text-blue-700">{triangles.length}</div>
            <div className="text-xs text-blue-600">三角形总数</div>
          </div>
        </div>
        <p className="mb-3 text-xs text-gray-500">
          对照：<code>BoxGeometry</code> 的索引数 ÷ 3 = {boxTriangleCount ?? "…"} 个三角形
        </p>

        <div className="border-t pt-2">
          <Toggle label="三角形线框" checked={wireframe} onChange={setWireframe} />
          <Toggle label="三角形分离展示" checked={explode} onChange={setExplode} />
        </div>
      </div>

      <div className="absolute right-4 top-4 z-20 w-72 rounded-xl bg-white/90 p-4 text-sm text-gray-800 shadow-lg backdrop-blur">
        <h2 className="mb-2 font-bold">选中的三角形</h2>
        {selected ? (
          <>
            <div className="mb-2 flex items-center gap-2">
              <span
                className="inline-block h-4 w-4 rounded"
                style={{ background: selected.color }}
              />
              <span>
                #{selected.id} · {selected.faceName} · 三角形 {selected.half}
              </span>
            </div>
            <table className="w-full font-mono text-xs">
              <thead>
                <tr className="text-gray-500">
                  <th className="text-left">顶点</th>
                  <th>x</th>
                  <th>y</th>
                  <th>z</th>
                </tr>
              </thead>
              <tbody>
                {selected.vertices.map((v, i) => (
                  <tr key={i}>
                    <td className="font-bold text-rose-600">V{i}</td>
                    <td className="text-center">{fmt(v[0])}</td>
                    <td className="text-center">{fmt(v[1])}</td>
                    <td className="text-center">{fmt(v[2])}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-xs text-gray-500">
              法线方向：{fmtVec([selected.normal.x, selected.normal.y, selected.normal.z])}
              <br />
              坐标为立方体局部坐标（边长 2，中心在原点），分离模式下不变。
            </p>
          </>
        ) : (
          <p className="text-xs text-gray-500">点击任意三角形查看它的三个顶点坐标。</p>
        )}
      </div>

      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-white/80 px-4 py-1.5 text-xs text-gray-600 shadow">
        坐标轴：<span className="text-red-500">X 红</span> ·{" "}
        <span className="text-green-600">Y 绿</span> ·{" "}
        <span className="text-blue-500">Z 蓝</span>
      </div>
    </div>
  );
}
