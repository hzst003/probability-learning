"use client";

import { useSyncExternalStore } from "react";
import { Canvas } from "@react-three/fiber";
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

const CONCEPTS = [
  {
    name: "Scene",
    title: "场景",
    color: "bg-sky-100 text-sky-700",
    desc: "场景是一个三维“舞台”，所有物体、灯光都要放进场景里才能被看到。在 React Three Fiber 中，<Canvas> 会自动创建场景，写在里面的组件都会加入场景。",
    code: "<Canvas> ... </Canvas>",
  },
  {
    name: "Camera",
    title: "相机",
    color: "bg-violet-100 text-violet-700",
    desc: "相机决定我们从哪个位置、哪个角度观察场景。本页使用透视相机（PerspectiveCamera），近大远小，和人眼看到的效果类似。fov 是视野角度，position 是相机位置。",
    code: "camera={{ position: [4, 4, 6], fov: 50 }}",
  },
  {
    name: "Mesh",
    title: "网格物体",
    color: "bg-red-100 text-red-700",
    desc: "Mesh 是场景中可见的物体，由“几何体 Geometry（形状）”和“材质 Material（外观）”组成。中间的红色立方体就是 boxGeometry + meshStandardMaterial。",
    code: "<mesh><boxGeometry /><meshStandardMaterial color=\"red\" /></mesh>",
  },
  {
    name: "Light",
    title: "灯光",
    color: "bg-amber-100 text-amber-700",
    desc: "灯光照亮物体。没有灯光时，标准材质会是一片漆黑。环境光 ambientLight 均匀照亮所有面；平行光 directionalLight 像太阳光，产生明暗面，让立方体更有立体感。",
    code: "<ambientLight /> <directionalLight position={[5, 8, 5]} />",
  },
  {
    name: "Renderer",
    title: "渲染器",
    color: "bg-emerald-100 text-emerald-700",
    desc: "渲染器负责把“场景 + 相机”计算成二维图像，画到网页的 <canvas> 上，并且每秒刷新约 60 次。React Three Fiber 的 <Canvas> 会自动创建 WebGLRenderer。",
    code: "renderer.render(scene, camera)",
  },
];

function RedCube() {
  return (
    <mesh position={[0, 0.75, 0]}>
      <boxGeometry args={[1.5, 1.5, 1.5]} />
      <meshStandardMaterial color="red" />
    </mesh>
  );
}

function SceneContent() {
  return (
    <>
      <color attach="background" args={["#f5f7fa"]} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[5, 8, 5]} intensity={1.2} />
      <RedCube />
      <gridHelper args={[20, 20, "#888888", "#cccccc"]} />
      <axesHelper args={[3]} />
      <OrbitControls enableDamping enableZoom minDistance={2} maxDistance={30} />
    </>
  );
}

export default function ThreeLesson02Page() {
  const renderState = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );

  return (
    <div className="flex h-screen w-screen flex-col bg-slate-50 text-slate-800 lg:flex-row">
      <div className="relative min-h-[50vh] flex-1">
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
          <Canvas camera={{ position: [4, 4, 6], fov: 50, near: 0.1, far: 100 }}>
            <SceneContent />
          </Canvas>
        )}
        <div className="pointer-events-none absolute left-4 top-4 rounded-lg bg-white/85 px-4 py-3 text-sm shadow">
          <p className="font-semibold">操作提示</p>
          <p>左键拖动：旋转视角</p>
          <p>滚轮：缩放</p>
          <p>右键拖动：平移</p>
          <p className="mt-2 font-semibold">坐标轴颜色</p>
          <p>
            <span className="text-red-500">红 = X 轴</span>，
            <span className="text-green-600">绿 = Y 轴</span>，
            <span className="text-blue-500">蓝 = Z 轴</span>
          </p>
        </div>
      </div>

      <aside className="w-full overflow-y-auto border-l border-slate-200 bg-white p-6 lg:w-[400px]">
        <h1 className="text-xl font-bold">第 2 课：Three.js 基础场景</h1>
        <p className="mt-2 text-sm text-slate-600">
          任何 Three.js 画面都离不开下面五个核心概念。它们的关系是：把 Mesh
          和 Light 放进 Scene，用 Camera 去观察，再由 Renderer 画到屏幕上。
        </p>

        <div className="mt-5 space-y-4">
          {CONCEPTS.map((c) => (
            <section
              key={c.name}
              className="rounded-xl border border-slate-200 p-4 shadow-sm"
            >
              <div className="flex items-center gap-2">
                <span
                  className={`rounded-md px-2 py-0.5 font-mono text-sm font-semibold ${c.color}`}
                >
                  {c.name}
                </span>
                <span className="font-semibold">{c.title}</span>
              </div>
              <p className="mt-2 text-sm leading-6 text-slate-700">{c.desc}</p>
              <code className="mt-2 block overflow-x-auto rounded bg-slate-100 px-2 py-1 text-xs text-slate-700">
                {c.code}
              </code>
            </section>
          ))}
        </div>

        <section className="mt-5 rounded-xl bg-slate-100 p-4 text-sm leading-6">
          <p className="font-semibold">本页还用到的辅助工具</p>
          <p>gridHelper：网格地面，帮助判断物体位置和大小。</p>
          <p>axesHelper：坐标轴，显示 X / Y / Z 三个方向。</p>
          <p>OrbitControls：轨道控制器，让鼠标可以旋转、缩放视角。</p>
        </section>
      </aside>
    </div>
  );
}
