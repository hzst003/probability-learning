"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Canvas, type ThreeEvent } from "@react-three/fiber";
import { Edges, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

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

type ObjectId = "box" | "rounded" | "custom";
type DisplayMode = "all" | ObjectId;
type Vec3 = [number, number, number];

interface TransformState {
  position: Vec3;
  rotation: Vec3;
  scale: Vec3;
}

interface ObjectMeta {
  id: ObjectId;
  name: string;
  accent: string;
  description: string;
}

const OBJECTS: ObjectMeta[] = [
  {
    id: "box",
    name: "立方体 A",
    accent: "#f97316",
    description: "标准 BoxGeometry + MeshStandardMaterial（PBR 物理材质）",
  },
  {
    id: "rounded",
    name: "立方体 B",
    accent: "#0ea5e9",
    description: "圆角 RoundedBoxGeometry + MeshPhysicalMaterial（清漆）",
  },
  {
    id: "custom",
    name: "立方体 C",
    accent: "#a855f7",
    description: "手写顶点 BufferGeometry + MeshNormalMaterial（法线着色）",
  },
];

const INITIAL_TRANSFORMS: Record<ObjectId, TransformState> = {
  box: { position: [-2.5, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
  rounded: { position: [0, 0, 0], rotation: [0, 25, 0], scale: [1, 1, 1] },
  custom: { position: [2.5, 0, 0], rotation: [20, 30, 0], scale: [1, 1, 1] },
};

const SINGLE_TRANSFORM: TransformState = {
  position: [0, 0, 0],
  rotation: [0, 0, 0],
  scale: [1, 1, 1],
};

function createCustomCubeGeometry(size: number): THREE.BufferGeometry {
  const h = size / 2;
  // 每个面 4 个独立顶点，保证法线和 UV 不在面之间共享
  const faces: { normal: Vec3; corners: Vec3[] }[] = [
    { normal: [1, 0, 0], corners: [[h, -h, h], [h, -h, -h], [h, h, -h], [h, h, h]] },
    { normal: [-1, 0, 0], corners: [[-h, -h, -h], [-h, -h, h], [-h, h, h], [-h, h, -h]] },
    { normal: [0, 1, 0], corners: [[-h, h, h], [h, h, h], [h, h, -h], [-h, h, -h]] },
    { normal: [0, -1, 0], corners: [[-h, -h, -h], [h, -h, -h], [h, -h, h], [-h, -h, h]] },
    { normal: [0, 0, 1], corners: [[-h, -h, h], [h, -h, h], [h, h, h], [-h, h, h]] },
    { normal: [0, 0, -1], corners: [[h, -h, -h], [-h, -h, -h], [-h, h, -h], [h, h, -h]] },
  ];

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  faces.forEach((face, i) => {
    face.corners.forEach((c) => {
      positions.push(...c);
      normals.push(...face.normal);
    });
    uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
    const base = i * 4;
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeBoundingBox();
  return geometry;
}

interface MeshResources {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
}

function useMeshResources(wireframe: boolean): Record<ObjectId, MeshResources> {
  const resources = useMemo<Record<ObjectId, MeshResources>>(
    () => ({
      box: {
        geometry: new THREE.BoxGeometry(1.5, 1.5, 1.5, 1, 1, 1),
        material: new THREE.MeshStandardMaterial({
          color: "#f97316",
          roughness: 0.45,
          metalness: 0.2,
        }),
      },
      rounded: {
        geometry: new RoundedBoxGeometry(1.5, 1.5, 1.5, 4, 0.25),
        material: new THREE.MeshPhysicalMaterial({
          color: "#0ea5e9",
          roughness: 0.2,
          metalness: 0,
          clearcoat: 1,
          clearcoatRoughness: 0.1,
        }),
      },
      custom: {
        geometry: createCustomCubeGeometry(1.5),
        material: new THREE.MeshNormalMaterial({ flatShading: true }),
      },
    }),
    [],
  );

  useEffect(
    () => () => {
      Object.values(resources).forEach(({ geometry, material }) => {
        geometry.dispose();
        material.dispose();
      });
    },
    [resources],
  );

  useEffect(() => {
    Object.values(resources).forEach(({ material }) => {
      (material as THREE.MeshStandardMaterial).wireframe = wireframe;
    });
  }, [resources, wireframe]);

  return resources;
}

function colorHex(material: THREE.Material): string | null {
  const color = (material as THREE.Material & { color?: THREE.Color }).color;
  return color instanceof THREE.Color ? `#${color.getHexString()}` : null;
}

function getGeometryInfo(geometry: THREE.BufferGeometry): [string, string][] {
  const vertexCount = geometry.attributes.position.count;
  const indexCount = geometry.index?.count ?? 0;
  const triangles = indexCount > 0 ? indexCount / 3 : vertexCount / 3;
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  const size = new THREE.Vector3();
  geometry.boundingBox?.getSize(size);

  const rows: [string, string][] = [
    ["类型", geometry.type],
    ["顶点数", String(vertexCount)],
    ["索引数", indexCount > 0 ? String(indexCount) : "无（非索引）"],
    ["三角形数", String(triangles)],
    ["属性", Object.keys(geometry.attributes).join(", ")],
    ["包围盒尺寸", `${size.x.toFixed(2)} × ${size.y.toFixed(2)} × ${size.z.toFixed(2)}`],
  ];

  const params = (geometry as THREE.BufferGeometry & {
    parameters?: Record<string, number>;
  }).parameters;
  if (params) {
    rows.push([
      "构造参数",
      Object.entries(params)
        .map(([k, v]) => `${k}=${typeof v === "number" ? +v.toFixed(3) : v}`)
        .join(", "),
    ]);
  } else {
    rows.push(["构造参数", "无（手动设置 attribute 与 index）"]);
  }
  return rows;
}

function getMaterialInfo(material: THREE.Material): [string, string][] {
  const m = material as THREE.Material & {
    roughness?: number;
    metalness?: number;
    clearcoat?: number;
    flatShading?: boolean;
  };
  const rows: [string, string][] = [["类型", material.type]];
  const hex = colorHex(material);
  rows.push(["颜色", hex ?? "无（由法线方向决定颜色）"]);
  if (m.roughness !== undefined) rows.push(["粗糙度 roughness", String(m.roughness)]);
  if (m.metalness !== undefined) rows.push(["金属度 metalness", String(m.metalness)]);
  if (m.clearcoat !== undefined) rows.push(["清漆 clearcoat", String(m.clearcoat)]);
  if (m.flatShading !== undefined) rows.push(["平面着色 flatShading", String(m.flatShading)]);
  rows.push(["受光照影响", material instanceof THREE.MeshNormalMaterial ? "否" : "是"]);
  rows.push(["透明 transparent", String(material.transparent)]);
  rows.push(["渲染面 side", material.side === THREE.DoubleSide ? "双面" : material.side === THREE.BackSide ? "背面" : "正面"]);
  return rows;
}

const toRad = (deg: number) => (deg * Math.PI) / 180;

interface LabMeshProps {
  meta: ObjectMeta;
  resources: MeshResources;
  transform: TransformState;
  selected: boolean;
  onSelect: (id: ObjectId) => void;
}

function LabMesh({ meta, resources, transform, selected, onSelect }: LabMeshProps) {
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (!hovered) return;
    document.body.style.cursor = "pointer";
    return () => {
      document.body.style.cursor = "";
    };
  }, [hovered]);

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect(meta.id);
  };

  return (
    <mesh
      geometry={resources.geometry}
      material={resources.material}
      position={transform.position}
      rotation={transform.rotation.map(toRad) as Vec3}
      scale={transform.scale}
      onClick={handleClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      {(selected || hovered) && (
        <Edges
          threshold={15}
          scale={1.04}
          color={selected ? "#111827" : meta.accent}
          lineWidth={selected ? 2.5 : 1.5}
        />
      )}
    </mesh>
  );
}

interface SceneProps {
  resources: Record<ObjectId, MeshResources>;
  visible: ObjectMeta[];
  transforms: Record<ObjectId, TransformState>;
  selectedId: ObjectId | null;
  onSelect: (id: ObjectId | null) => void;
}

function Scene({ resources, visible, transforms, selectedId, onSelect }: SceneProps) {
  return (
    <>
      <color attach="background" args={["#f5f7fb"]} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[5, 8, 5]} intensity={1.4} />
      <directionalLight position={[-6, 3, -4]} intensity={0.5} />
      <gridHelper args={[14, 14, "#cbd5e1", "#e2e8f0"]} position={[0, -1.5, 0]} />
      <axesHelper args={[1.2]} position={[0, -1.49, 0]} />
      {visible.map((meta) => (
        <LabMesh
          key={meta.id}
          meta={meta}
          resources={resources[meta.id]}
          transform={transforms[meta.id]}
          selected={selectedId === meta.id}
          onSelect={onSelect}
        />
      ))}
      <OrbitControls enableDamping makeDefault />
    </>
  );
}

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  onChange: (v: number) => void;
}

function Slider({ label, value, min, max, step, unit = "", onChange }: SliderProps) {
  return (
    <label className="flex items-center gap-2 text-xs text-slate-600">
      <span className="w-4 font-mono font-semibold">{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="flex-1 accent-slate-700"
      />
      <span className="w-14 text-right font-mono">
        {value.toFixed(step < 1 ? 2 : 0)}
        {unit}
      </span>
    </label>
  );
}

function InfoTable({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <div>
      <h3 className="mb-1 text-sm font-semibold text-slate-700">{title}</h3>
      <table className="w-full text-xs">
        <tbody>
          {rows.map(([k, v]) => (
            <tr key={k} className="border-b border-slate-100 last:border-0">
              <td className="py-1 pr-2 align-top whitespace-nowrap text-slate-500">{k}</td>
              <td className="py-1 font-mono break-all text-slate-800">{v}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const AXES = ["X", "Y", "Z"] as const;

function MeshLab() {
  const [wireframe, setWireframe] = useState(false);
  const resources = useMeshResources(wireframe);
  const [mode, setMode] = useState<DisplayMode>("all");
  const [selectedId, setSelectedId] = useState<ObjectId | null>("box");
  const [groupTransforms, setGroupTransforms] = useState(INITIAL_TRANSFORMS);
  const [singleTransforms, setSingleTransforms] = useState<Record<ObjectId, TransformState>>({
    box: SINGLE_TRANSFORM,
    rounded: SINGLE_TRANSFORM,
    custom: SINGLE_TRANSFORM,
  });

  const isSingle = mode !== "all";
  const transforms = isSingle ? singleTransforms : groupTransforms;
  const setTransforms = isSingle ? setSingleTransforms : setGroupTransforms;
  const visible = isSingle ? OBJECTS.filter((o) => o.id === mode) : OBJECTS;

  const changeMode = (next: DisplayMode) => {
    setMode(next);
    if (next !== "all") setSelectedId(next);
  };

  const selectObject = (id: ObjectId | null) => {
    if (id === null) return;
    setSelectedId(id);
  };

  const selectedMeta = OBJECTS.find((o) => o.id === selectedId && visible.includes(o)) ?? null;

  const updateTransform = (key: keyof TransformState, axis: number, value: number) => {
    if (!selectedMeta) return;
    const id = selectedMeta.id;
    setTransforms((prev) => {
      const nextVec = [...prev[id][key]] as Vec3;
      nextVec[axis] = value;
      return { ...prev, [id]: { ...prev[id], [key]: nextVec } };
    });
  };

  const resetTransform = () => {
    if (!selectedMeta) return;
    const id = selectedMeta.id;
    setTransforms((prev) => ({
      ...prev,
      [id]: isSingle ? SINGLE_TRANSFORM : INITIAL_TRANSFORMS[id],
    }));
  };

  const current = selectedMeta ? transforms[selectedMeta.id] : null;
  const geometryInfo = selectedMeta ? getGeometryInfo(resources[selectedMeta.id].geometry) : [];
  const materialInfo = selectedMeta ? getMaterialInfo(resources[selectedMeta.id].material) : [];

  const modeButtons: { value: DisplayMode; label: string }[] = [
    { value: "all", label: "组合显示" },
    ...OBJECTS.map((o) => ({ value: o.id as DisplayMode, label: `单独：${o.name}` })),
  ];

  return (
    <div className="flex h-screen w-screen bg-[#f5f7fb] text-slate-800">
      <div className="relative flex-1">
        <Canvas camera={{ position: [0, 3.5, 8], fov: 50, near: 0.1, far: 100 }}>
          <Scene
            resources={resources}
            visible={visible}
            transforms={transforms}
            selectedId={selectedMeta?.id ?? null}
            onSelect={selectObject}
          />
        </Canvas>

        <div className="absolute top-4 left-4 rounded-xl bg-white/85 p-3 shadow-md backdrop-blur">
          <h1 className="text-base font-bold">Lesson 06 · Mesh 网格物体实验室</h1>
          <p className="mt-1 text-xs text-slate-500">
            Mesh = Geometry（形状） + Material（外观）。点击物体选中，拖拽旋转视角，滚轮缩放。
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {modeButtons.map((b) => (
              <button
                key={b.value}
                onClick={() => changeMode(b.value)}
                className={`rounded-md px-2.5 py-1 text-xs transition ${
                  mode === b.value
                    ? "bg-slate-800 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>
          <label className="mt-2 flex items-center gap-2 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={wireframe}
              onChange={(e) => setWireframe(e.target.checked)}
              className="accent-slate-700"
            />
            线框模式（观察三角形划分）
          </label>
        </div>
      </div>

      <aside className="w-80 shrink-0 overflow-y-auto border-l border-slate-200 bg-white p-4">
        <h2 className="mb-2 text-sm font-semibold text-slate-700">选择物体</h2>
        <div className="mb-4 flex flex-col gap-1.5">
          {visible.map((o) => (
            <button
              key={o.id}
              onClick={() => setSelectedId(o.id)}
              className={`flex items-start gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition ${
                selectedMeta?.id === o.id
                  ? "border-slate-800 bg-slate-50"
                  : "border-slate-200 hover:border-slate-400"
              }`}
            >
              <span
                className="mt-0.5 h-3 w-3 shrink-0 rounded-full"
                style={{ background: o.accent }}
              />
              <span>
                <span className="block font-semibold">{o.name}</span>
                <span className="text-slate-500">{o.description}</span>
              </span>
            </button>
          ))}
        </div>

        {selectedMeta && current ? (
          <div className="flex flex-col gap-4">
            <div>
              <div className="mb-1 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-700">
                  变换调节 · {selectedMeta.name}
                </h3>
                <button
                  onClick={resetTransform}
                  className="rounded bg-slate-100 px-2 py-0.5 text-xs hover:bg-slate-200"
                >
                  重置
                </button>
              </div>

              <p className="mt-2 mb-1 text-xs font-medium text-slate-500">位置 position</p>
              {AXES.map((a, i) => (
                <Slider
                  key={`p${a}`}
                  label={a}
                  value={current.position[i]}
                  min={-5}
                  max={5}
                  step={0.05}
                  onChange={(v) => updateTransform("position", i, v)}
                />
              ))}

              <p className="mt-2 mb-1 text-xs font-medium text-slate-500">旋转 rotation（角度）</p>
              {AXES.map((a, i) => (
                <Slider
                  key={`r${a}`}
                  label={a}
                  value={current.rotation[i]}
                  min={-180}
                  max={180}
                  step={1}
                  unit="°"
                  onChange={(v) => updateTransform("rotation", i, v)}
                />
              ))}

              <p className="mt-2 mb-1 text-xs font-medium text-slate-500">缩放 scale</p>
              {AXES.map((a, i) => (
                <Slider
                  key={`s${a}`}
                  label={a}
                  value={current.scale[i]}
                  min={0.1}
                  max={3}
                  step={0.05}
                  onChange={(v) => updateTransform("scale", i, v)}
                />
              ))}
            </div>

            <InfoTable title="Geometry 几何体信息" rows={geometryInfo} />
            <InfoTable title="Material 材质信息" rows={materialInfo} />
          </div>
        ) : (
          <p className="text-xs text-slate-500">点击场景中的立方体以查看信息并调节变换。</p>
        )}
      </aside>
    </div>
  );
}

export default function ThreeLesson06Page() {
  const renderState = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );

  if (renderState === "server") {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#f5f7fb] text-gray-500">
        3D 场景加载中...
      </div>
    );
  }
  if (renderState === "no-webgl") {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#f5f7fb] text-gray-600">
        当前浏览器不支持 WebGL，无法显示 3D 场景。
      </div>
    );
  }
  return <MeshLab />;
}
