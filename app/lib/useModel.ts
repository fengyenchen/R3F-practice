import { useLoader } from '@react-three/fiber';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

// public 裡的模型用 meshopt 壓縮過，載入時需要解碼器（未壓縮的 glb 也能正常載入）
const withMeshopt = (loader: GLTFLoader) => {
  loader.setMeshoptDecoder(MeshoptDecoder);
};

export function useModel(path: string) {
  return useLoader(GLTFLoader, path, withMeshopt);
}

// 先開始下載，避免多個 useModel 一個等一個
export function preloadModel(path: string) {
  useLoader.preload(GLTFLoader, path, withMeshopt);
}
