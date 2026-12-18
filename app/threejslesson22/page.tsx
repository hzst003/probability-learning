"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";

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

const REMOTE_BASE = "https://threejs.org/examples/textures";

type TextureKey = "earth" | "crate" | "grid";

interface TextureSpec {
  label: string;
  sources: string[];
  fallback: () => THREE.Texture;
}

interface TextureState {
  status: "loading" | "loaded" | "fallback";
  texture: THREE.Texture | null;
  source?: string;
}

function makeCanvasTexture(
  draw: (ctx: CanvasRenderingContext2D, size: number) => void,
): THREE.Texture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  draw(canvas.getContext("2d")!, size);
  return new THREE.CanvasTexture(canvas);
}

function drawFailedLabel(ctx: CanvasRenderingContext2D, size: number) {
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.fillRect(0, size / 2 - 40, size, 80);
  ctx.fillStyle = "#fff";
  ctx.font = "bold 36px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("图片加载失败 · 备用纹理", size / 2, size / 2);
}

const TEXTURE_SPECS: Record<TextureKey, TextureSpec> = {
  earth: {
    label: "地球表面",
    sources: [
      "/textures/earth_atmos_2048.jpg",
      `${REMOTE_BASE}/planets/earth_atmos_2048.jpg`,
    ],
    fallback: () =>
      makeCanvasTexture((ctx, size) => {
        ctx.fillStyle = "#1e3a8a";
        ctx.fillRect(0, 0, size, size);
        ctx.fillStyle = "#15803d";
        for (let i = 0; i < 14; i++) {
          ctx.beginPath();
          ctx.ellipse(
            ((i * 97) % size) + 20,
            ((i * 151) % (size - 80)) + 40,
            30 + ((i * 13) % 40),
            18 + ((i * 7) % 25),
            i,
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }
        drawFailedLabel(ctx, size);
      }),
  },
  crate: {
    label: "木箱",
    sources: ["/textures/crate.gif", `${REMOTE_BASE}/crate.gif`],
    fallback: () =>
      makeCanvasTexture((ctx, size) => {
        const cell = size / 8;
        for (let y = 0; y < 8; y++) {
          for (let x = 0; x < 8; x++) {
            ctx.fillStyle = (x + y) % 2 ? "#a16207" : "#facc15";
            ctx.fillRect(x * cell, y * cell, cell, cell);
          }
        }
        drawFailedLabel(ctx, size);
      }),
  },
  grid: {
    label: "UV 网格",
    sources: [
      "/textures/uv_grid_opengl.jpg",
      `${REMOTE_BASE}/uv_grid_opengl.jpg`,
    ],
    fallback: () =>
      makeCanvasTexture((ctx, size) => {
        ctx.fillStyle = "#f5f5f5";
        ctx.fillRect(0, 0, size, size);
        ctx.strokeStyle = "#7c3aed";
        ctx.lineWidth = 3;
        for (let i = 0; i <= 8; i++) {
          const p = (i * size) / 8;
          ctx.beginPath();
          ctx.moveTo(p, 0);
          ctx.lineTo(p, size);
          ctx.moveTo(0, p);
          ctx.lineTo(size, p);
          ctx.stroke();
        }
        drawFailedLabel(ctx, size);
      }),
  },
};

const TEXTURE_KEYS = Object.keys(TEXTURE_SPECS) as TextureKey[];

const INITIAL_TEXTURES: Record<TextureKey, TextureState> = {
  earth: { status: "loading", texture: null },
  crate: { status: "loading", texture: null },
  grid: { status: "loading", texture: null },
};

function prepareTexture(texture: THREE.Texture) {
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.center.set(0.5, 0.5);
  texture.anisotropy = 8;
  texture.needsUpdate = true;
}

function useLabTextures() {
  const [reloadToken, setReloadToken] = useState(0);
  const [textures, setTextures] =
    useState<Record<TextureKey, TextureState>>(INITIAL_TEXTURES);

  const reload = () => {
    setTextures(INITIAL_TEXTURES);
    setReloadToken((t) => t + 1);
  };

  useEffect(() => {
    let cancelled = false;
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");
    const created: THREE.Texture[] = [];

    const finish = (key: TextureKey, state: TextureState) => {
      if (state.texture) {
        created.push(state.texture);
        prepareTexture(state.texture);
      }
      if (cancelled) {
        state.texture?.dispose();
        return;
      }
      setTextures((prev) => ({ ...prev, [key]: state }));
    };

    for (const key of TEXTURE_KEYS) {
      const { sources, fallback } = TEXTURE_SPECS[key];
      const tryLoad = (index: number) => {
        if (cancelled) return;
        if (index >= sources.length) {
          finish(key, { status: "fallback", texture: fallback() });
          return;
        }
        const url = `${sources[index]}?r=${reloadToken}`;
        loader.load(
          url,
          (texture) =>
            finish(key, { status: "loaded", texture, source: sources[index] }),
          undefined,
          () => tryLoad(index + 1),
        );
      };
      tryLoad(0);
    }

    return () => {
      cancelled = true;
      created.forEach((t) => t.dispose());
    };
  }, [reloadToken]);

  return [textures, reload] as const;
}

interface SceneProps {
  textures: Record<TextureKey, TextureState>;
  repeat: number;
  rotationDeg: number;
  autoRotate: boolean;
}

function Scene({ textures, repeat, rotationDeg, autoRotate }: SceneProps) {
  const sphereRef = useRef<THREE.Mesh>(null);
  const cubeRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (!autoRotate) return;
    if (sphereRef.current) sphereRef.current.rotation.y += delta * 0.3;
    if (cubeRef.current) {
      cubeRef.current.rotation.y += delta * 0.4;
      cubeRef.current.rotation.x += delta * 0.2;
    }
  });

  const mapProps = (map: THREE.Texture | null) =>
    map
      ? {
          map,
          "map-repeat": [repeat, repeat] as [number, number],
          "map-rotation": THREE.MathUtils.degToRad(rotationDeg),
        }
      : { map: null };

  const earth = textures.earth.texture;
  const crate = textures.crate.texture;
  const grid = textures.grid.texture;

  return (
    <>
      <color attach="background" args={["#0f172a"]} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[1, 3, 6]} intensity={2} />
      <directionalLight position={[-5, -2, -4]} intensity={0.4} />

      <mesh ref={sphereRef} position={[-1.8, 0, 0]}>
        <sphereGeometry args={[1.4, 64, 64]} />
        <meshStandardMaterial
          key={earth?.uuid ?? "none"}
          {...mapProps(earth)}
          color={earth ? "#ffffff" : "#334155"}
          roughness={0.8}
        />
      </mesh>

      {/* BoxGeometry 材质顺序：+X、-X、+Y、-Y、+Z、-Z */}
      <mesh ref={cubeRef} position={[2, 0, 0]}>
        <boxGeometry args={[1.8, 1.8, 1.8]} />
        {[crate, grid, earth, crate, grid, earth].map((map, i) => (
          <meshStandardMaterial
            key={`${i}-${map?.uuid ?? "none"}`}
            attach={`material-${i}`}
            {...mapProps(map)}
            color={map ? FACE_TINTS[i] : "#334155"}
            roughness={0.7}
          />
        ))}
      </mesh>

      <OrbitControls
        target={[-1.5, 0, 0]}
        enableDamping
        minDistance={3}
        maxDistance={20}
      />
    </>
  );
}

const FACE_TINTS = [
  "#ffffff",
  "#ffffff",
  "#ffffff",
  "#fca5a5",
  "#93c5fd",
  "#fde68a",
];

const FACE_LEGEND = [
  "右 +X：木箱",
  "左 -X：UV 网格",
  "上 +Y：地球",
  "下 -Y：木箱（红色调）",
  "前 +Z：UV 网格（蓝色调）",
  "后 -Z：地球（黄色调）",
];

function StatusBadge({ state }: { state: TextureState }) {
  if (state.status === "loading") {
    return <span className="text-amber-600">加载中…</span>;
  }
  if (state.status === "fallback") {
    return <span className="text-red-600">失败，已用备用纹理</span>;
  }
  const remote = state.source?.startsWith("http");
  return (
    <span className="text-green-600">
      已加载（{remote ? "公开资源" : "项目内"}）
    </span>
  );
}

export default function ThreeLesson22Page() {
  const renderState = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );
  const [textures, reloadTextures] = useLabTextures();
  const [repeat, setRepeat] = useState(1);
  const [rotationDeg, setRotationDeg] = useState(0);
  const [autoRotate, setAutoRotate] = useState(true);

  const loadedCount = TEXTURE_KEYS.filter(
    (k) => textures[k].status !== "loading",
  ).length;
  const allDone = loadedCount === TEXTURE_KEYS.length;

  return (
    <div className="relative h-screen w-screen bg-slate-900">
      {renderState === "server" && (
        <div className="flex h-full items-center justify-center text-gray-400">
          3D 场景加载中...
        </div>
      )}
      {renderState === "no-webgl" && (
        <div className="flex h-full items-center justify-center text-gray-300">
          当前浏览器不支持 WebGL，无法显示 3D 场景。
        </div>
      )}
      {renderState === "webgl" && (
        <>
          <Canvas camera={{ position: [-1.5, 1.5, 9], fov: 50, near: 0.1, far: 100 }}>
            <Scene
              textures={textures}
              repeat={repeat}
              rotationDeg={rotationDeg}
              autoRotate={autoRotate}
            />
          </Canvas>

          {!allDone && (
            <div className="pointer-events-none absolute inset-x-0 bottom-6 text-center text-sm text-white">
              纹理加载中 {loadedCount}/{TEXTURE_KEYS.length}…
            </div>
          )}

          <div className="absolute left-4 top-4 max-h-[calc(100vh-2rem)] w-72 space-y-4 overflow-y-auto rounded-lg bg-white/90 p-4 text-sm text-gray-800 shadow-lg">
            <h1 className="text-base font-bold">纹理贴图实验室</h1>

            <div>
              <div className="mb-1 flex justify-between font-medium">
                <span>加载状态</span>
                <span className="font-mono text-blue-600">
                  {loadedCount}/{TEXTURE_KEYS.length}
                </span>
              </div>
              <ul className="space-y-1">
                {TEXTURE_KEYS.map((key) => (
                  <li key={key} className="flex justify-between text-xs">
                    <span>{TEXTURE_SPECS[key].label}</span>
                    <StatusBadge state={textures[key]} />
                  </li>
                ))}
              </ul>
              <button
                onClick={reloadTextures}
                disabled={!allDone}
                className="mt-2 w-full rounded bg-gray-200 px-2 py-1 transition-colors hover:bg-gray-300 disabled:opacity-50"
              >
                重新加载纹理
              </button>
            </div>

            <div>
              <div className="mb-1 flex justify-between font-medium">
                <span>重复次数 repeat</span>
                <span className="text-blue-600">
                  {repeat} × {repeat}
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={6}
                step={1}
                value={repeat}
                onChange={(e) => setRepeat(Number(e.target.value))}
                className="w-full"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between font-medium">
                <span>纹理旋转 rotation</span>
                <span className="text-blue-600">{rotationDeg}°</span>
              </div>
              <input
                type="range"
                min={0}
                max={360}
                step={5}
                value={rotationDeg}
                onChange={(e) => setRotationDeg(Number(e.target.value))}
                className="w-full"
              />
            </div>

            <div className="flex gap-1">
              <button
                onClick={() => {
                  setRepeat(1);
                  setRotationDeg(0);
                }}
                className="flex-1 rounded bg-gray-200 px-2 py-1 transition-colors hover:bg-gray-300"
              >
                重置纹理参数
              </button>
            </div>

            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={autoRotate}
                onChange={(e) => setAutoRotate(e.target.checked)}
              />
              物体自动旋转
            </label>

            <div>
              <div className="mb-1 font-medium">立方体六个面</div>
              <ul className="space-y-0.5 text-xs text-gray-600">
                {FACE_LEGEND.map((text) => (
                  <li key={text}>{text}</li>
                ))}
              </ul>
            </div>

            <p className="text-xs text-gray-500">
              纹理使用 RepeatWrapping，repeat 控制平铺次数，rotation 绕纹理中心旋转。
              图片优先从项目内 /textures 加载，失败时改用 threejs.org 公开资源，再失败则使用
              Canvas 生成的备用纹理。左键拖动旋转，滚轮缩放。
            </p>
          </div>
        </>
      )}
    </div>
  );
}
