'use client';

import { Suspense, useState, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment } from '@react-three/drei';
import { useModel } from '../lib/useModel';

function Model() {
  const gltf = useModel('/screen_support.glb');

  return <primitive object={gltf.scene} scale={10} />;
}

// 燈光組件
function Lights() {
  return (
    <>
      {/* 環境光 */}
      <ambientLight intensity={0.8} />

      {/* 平行光與點光源 */}
      <directionalLight position={[5, 8, 5]} intensity={2.5} color="#FFFFFF" castShadow />
      <directionalLight position={[-5, 5, -2]} intensity={1.5} color="#FFFFFF" />
      <directionalLight position={[0, 4, 6]} intensity={2.0} color="#FFFFFF" />
      <pointLight position={[0, 3, 2]} intensity={3} color="#FFFFFF" />

      {/* 環境反射 */}
      <Environment files="/hdri/city.hdr" background={false} environmentIntensity={0.4} />
    </>
  );
}

export default function Support( { autoRotate }: { autoRotate: boolean }) {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div className="absolute inset-0 w-full h-full z-0">
      <Canvas
        frameloop="demand" // 畫面有變化時才重新渲染
        camera={{
          position: isMobile ? [-3, 4, -10] : [-4, 6, -6],
          fov: isMobile ? 55 : 45,
        }}
        gl={{
          alpha: true,
          antialias: true
        }}
      >
        <Lights />

        {/* 將 Suspense 包裹剛剛建立的 Model 元件 */}
        <Suspense fallback={null}>
          <Model  />
        </Suspense>

        <OrbitControls
          makeDefault // 設定為預設控制器
          enableDamping={true}  // 阻尼效果
          dampingFactor={0.05} // 阻尼系數
          enableZoom={true} // 縮放
          enablePan={true} // 平移
          panSpeed={1.0} // 平移速度
          zoomSpeed={1.0} // 縮放速度
          enableRotate={true} // 旋轉
          autoRotate={autoRotate} // 自動旋轉
          autoRotateSpeed={5} // 自動旋轉速度

          // 目的地/焦點位置
          target={[0, 0, 0]} // 相機旋轉與縮放的中心點
        />
      </Canvas>
    </div>
  );
}