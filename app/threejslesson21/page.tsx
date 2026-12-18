"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from "react";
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

const BASE_LAP_SECONDS = 10;
const UI_UPDATE_INTERVAL = 0.1;

interface MotionStatus {
  progress: number;
  position: [number, number, number];
}

function createCurve(): THREE.CatmullRomCurve3 {
  return new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-4, 0, 0),
      new THREE.Vector3(-2, 2, 2.5),
      new THREE.Vector3(0, 0.5, 3.5),
      new THREE.Vector3(2.5, 2.5, 2),
      new THREE.Vector3(4, 0, 0),
      new THREE.Vector3(2.5, -1.5, -2.5),
      new THREE.Vector3(0, 1.5, -3.5),
      new THREE.Vector3(-2.5, -1, -2.5),
    ],
    true,
    "catmullrom",
    0.5,
  );
}

function Scene({
  playing,
  speed,
  loop,
  progressRef,
  onStatus,
  onFinish,
}: {
  playing: boolean;
  speed: number;
  loop: boolean;
  progressRef: RefObject<number>;
  onStatus: (status: MotionStatus) => void;
  onFinish: () => void;
}) {
  const curve = useMemo(() => createCurve(), []);
  const tube = useMemo(
    () => new THREE.TubeGeometry(curve, 300, 0.08, 16, true),
    [curve],
  );
  useEffect(() => () => tube.dispose(), [tube]);

  const ballRef = useRef<THREE.Mesh>(null);
  const point = useMemo(() => new THREE.Vector3(), []);
  const sinceUpdate = useRef(0);
  const startPoint = useMemo(() => curve.getPointAt(0), [curve]);

  useFrame((_, delta) => {
    if (playing) {
      let next = progressRef.current + (delta * speed) / BASE_LAP_SECONDS;
      if (next >= 1) {
        if (loop) {
          next %= 1;
        } else {
          next = 1;
          onFinish();
        }
      }
      progressRef.current = next;
    }

    curve.getPointAt(progressRef.current, point);
    ballRef.current?.position.copy(point);

    sinceUpdate.current += delta;
    if (sinceUpdate.current >= UI_UPDATE_INTERVAL) {
      sinceUpdate.current = 0;
      onStatus({
        progress: progressRef.current,
        position: [point.x, point.y, point.z],
      });
    }
  });

  return (
    <>
      <color attach="background" args={["#e5e5e5"]} />
      <ambientLight intensity={0.5} />
      <directionalLight position={[5, 8, 5]} intensity={1.2} />
      <directionalLight position={[-5, -3, -5]} intensity={0.3} />

      <mesh geometry={tube}>
        <meshStandardMaterial
          color="#3b82f6"
          roughness={0.4}
          transparent
          opacity={0.55}
        />
      </mesh>

      <mesh position={startPoint}>
        <boxGeometry args={[0.3, 0.3, 0.3]} />
        <meshStandardMaterial color="#22c55e" />
      </mesh>

      <mesh ref={ballRef}>
        <sphereGeometry args={[0.25, 32, 32]} />
        <meshStandardMaterial color="#ef4444" roughness={0.3} />
      </mesh>

      <axesHelper args={[1.5]} />
      <gridHelper args={[12, 12, "#6b7280", "#a3a3a3"]} position={[0, -2.5, 0]} />
      <OrbitControls enableDamping minDistance={3} maxDistance={30} />
    </>
  );
}

export default function ThreeLesson21Page() {
  const renderState = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [loop, setLoop] = useState(true);
  const [status, setStatus] = useState<MotionStatus>({
    progress: 0,
    position: [0, 0, 0],
  });
  const progressRef = useRef(0);

  const handlePlay = () => {
    if (progressRef.current >= 1) progressRef.current = 0;
    setPlaying(true);
  };

  const handleReset = () => {
    progressRef.current = 0;
    setPlaying(false);
  };

  const [x, y, z] = status.position;
  const percent = status.progress * 100;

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
          <Canvas camera={{ position: [0, 6, 10], fov: 50, near: 0.1, far: 100 }}>
            <Scene
              playing={playing}
              speed={speed}
              loop={loop}
              progressRef={progressRef}
              onStatus={setStatus}
              onFinish={() => setPlaying(false)}
            />
          </Canvas>

          <div className="absolute left-4 top-4 w-72 space-y-4 rounded-lg bg-white/90 p-4 text-sm text-gray-800 shadow-lg">
            <h1 className="text-base font-bold">3D 物体沿路径运动实验室</h1>

            <div className="flex gap-1">
              <button
                onClick={handlePlay}
                disabled={playing}
                className="flex-1 rounded bg-blue-600 px-2 py-1 text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
              >
                播放
              </button>
              <button
                onClick={() => setPlaying(false)}
                disabled={!playing}
                className="flex-1 rounded bg-gray-200 px-2 py-1 transition-colors hover:bg-gray-300 disabled:opacity-50"
              >
                暂停
              </button>
              <button
                onClick={handleReset}
                className="flex-1 rounded bg-gray-200 px-2 py-1 transition-colors hover:bg-gray-300"
              >
                重置
              </button>
            </div>

            <div>
              <div className="mb-1 flex justify-between font-medium">
                <span>速度</span>
                <span className="text-blue-600">{speed.toFixed(1)}×</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={5}
                step={0.1}
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
                className="w-full"
              />
              <div className="text-xs text-gray-500">
                1× 时绕行一圈约 {BASE_LAP_SECONDS} 秒
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={loop}
                onChange={(e) => setLoop(e.target.checked)}
              />
              循环运动
            </label>

            <div>
              <div className="mb-1 flex justify-between font-medium">
                <span>路径进度</span>
                <span className="font-mono text-blue-600">{percent.toFixed(1)}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded bg-gray-200">
                <div
                  className="h-full bg-red-500"
                  style={{ width: `${percent}%` }}
                />
              </div>
              <div className="mt-1 font-mono text-xs text-gray-500">
                t = {status.progress.toFixed(3)}
              </div>
            </div>

            <div>
              <div className="mb-1 font-medium">小球坐标</div>
              <div className="grid grid-cols-3 gap-1 font-mono text-center">
                <div className="rounded bg-red-50 py-1 text-red-600">X {x.toFixed(2)}</div>
                <div className="rounded bg-green-50 py-1 text-green-600">Y {y.toFixed(2)}</div>
                <div className="rounded bg-blue-50 py-1 text-blue-600">Z {z.toFixed(2)}</div>
              </div>
            </div>

            <p className="text-xs text-gray-500">
              curve.getPointAt(t) 按弧长均匀取点，t 从 0 到 1 对应路径起点到终点。
              左键拖动旋转，滚轮缩放，右键拖动平移。
            </p>
          </div>
        </>
      )}
    </div>
  );
}
