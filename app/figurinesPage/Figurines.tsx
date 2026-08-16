"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";

import { Canvas, useFrame, useLoader } from "@react-three/fiber";

import { Environment, OrbitControls, ContactShadows } from "@react-three/drei";

import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as THREE from "three";

type FigurinesProps = {
  modelPath: string;
  autoRotate: boolean;
  canvasRef?: React.RefObject<HTMLCanvasElement | null>;
  isRecording: boolean;
  on360Complete: () => void;
};

// ============================================================
// Model
// ============================================================

function Model({ modelPath }: { modelPath: string }) {
  const gltf = useLoader(GLTFLoader, modelPath);

  const model = useMemo(() => gltf.scene.clone(), [gltf.scene]);

  const { scale, offset } = useMemo(() => {
    const box = new THREE.Box3().setFromObject(model);

    const size = new THREE.Vector3();

    const center = new THREE.Vector3();

    box.getSize(size);
    box.getCenter(center);

    const maxDimension = Math.max(size.x, size.y, size.z);

    // 控制公仔顯示大小
    const targetSize = 2;

    const scale = maxDimension > 0 ? targetSize / maxDimension : 1;

    return {
      scale,

      offset: new THREE.Vector3(-center.x, -box.min.y, -center.z),
    };
  }, [model]);

  return (
    <group position={[0, -0.7, 0]} scale={scale}>
      <primitive object={model} position={offset} />
    </group>
  );
}

// ============================================================
// Turntable
// ============================================================

function Turntable({
  modelPath,
  autoRotate,
  isRecording,
  on360Complete,
}: {
  modelPath: string;
  autoRotate: boolean;
  isRecording: boolean;
  on360Complete: () => void;
}) {
  const groupRef = useRef<THREE.Group>(null);

  // 360° 錄影開始角度
  const startRotationRef = useRef(0);

  // 目前已經錄了幾秒
  const elapsedRef = useRef(0);

  // 避免完成後重複呼叫
  const recordingActiveRef = useRef(false);

  // 避免 callback 更新造成 effect 重跑
  const on360CompleteRef = useRef(on360Complete);

  useEffect(() => {
    on360CompleteRef.current = on360Complete;
  }, [on360Complete]);

  // ========================================================
  // Recording start / stop
  // ========================================================

  useEffect(() => {
    if (isRecording && groupRef.current) {
      // 從目前模型角度開始
      startRotationRef.current = groupRef.current.rotation.y;

      elapsedRef.current = 0;

      recordingActiveRef.current = true;
    } else {
      recordingActiveRef.current = false;

      elapsedRef.current = 0;
    }
  }, [isRecording]);

  // ========================================================
  // Animation
  // ========================================================

  useFrame((_, delta) => {
    if (!groupRef.current) {
      return;
    }

    // ====================================================
    // 360° Recording
    // ====================================================

    if (isRecording && recordingActiveRef.current) {
      // 一圈需要幾秒
      const duration = 8;

      elapsedRef.current += delta;

      const progress = Math.min(elapsedRef.current / duration, 1);

      // 從目前角度開始
      // 轉 360°
      groupRef.current.rotation.y =
        startRotationRef.current + Math.PI * 2 * progress;

      // 完成一圈
      if (progress >= 1) {
        // 最後一幀強制回到 360°
        groupRef.current.rotation.y = startRotationRef.current + Math.PI * 2;

        recordingActiveRef.current = false;

        on360CompleteRef.current();
      }

      return;
    }

    // ====================================================
    // Normal Auto Rotate
    // ====================================================

    if (autoRotate) {
      groupRef.current.rotation.y += delta * 0.22;
    }
  });

  return (
    <group ref={groupRef}>
      <Model modelPath={modelPath} />
    </group>
  );
}

// ============================================================
// Lights
// ============================================================

function Lights() {
  return (
    <>
      <ambientLight intensity={1.2} />

      <directionalLight position={[4, 6, 5]} intensity={1.2} />

      <directionalLight position={[-4, 3, 2]} intensity={0.3} />

      <directionalLight position={[0, 4, -5]} intensity={0.6} />

      <Environment
        preset="studio"
        background={false}
        environmentIntensity={0.4}
      />
    </>
  );
}

// ============================================================
// Figurines
// ============================================================

export default function Figurines({
  modelPath,
  autoRotate,
  canvasRef,
  isRecording,
  on360Complete,
}: FigurinesProps) {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };

    handleResize();

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  return (
    <div className="absolute inset-0">
      <Canvas
        ref={canvasRef}
        shadows
        dpr={[1, 2]}
        camera={{
          position: isMobile ? [0, 1.4, 6.5] : [0, 1.1, 5.5],

          fov: isMobile ? 36 : 30,
        }}
        gl={{
          alpha: true,
          antialias: true,
          preserveDrawingBuffer: true,
        }}
      >
        <Lights />

        <Suspense fallback={null}>
          <Turntable
            modelPath={modelPath}
            autoRotate={autoRotate}
            isRecording={isRecording}
            on360Complete={on360Complete}
          />

          <ContactShadows
            position={[0, -1.32, 0]}
            opacity={0.22}
            scale={7}
            blur={2.8}
            far={4}
          />
        </Suspense>

        <OrbitControls
          makeDefault
          enableDamping
          dampingFactor={0.06}
          enablePan={false}
          enableZoom
          enableRotate
          rotateSpeed={0.55}
          zoomSpeed={0.7}
          minDistance={3}
          maxDistance={8}
          minPolarAngle={Math.PI / 3.3}
          maxPolarAngle={Math.PI / 1.75}
          target={[0, 0, 0]}
        />
      </Canvas>
    </div>
  );
}
