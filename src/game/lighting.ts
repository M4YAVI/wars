import * as THREE from 'three';

export function lightRig(scene: THREE.Scene, shadows = true) {
  const sky = new THREE.HemisphereLight(0xe0f2ff, 0xbcafe9, 1.84);
  const sun = new THREE.DirectionalLight(0xffefd6, 2.81);
  sun.position.set(11, 17, 8);
  sun.castShadow = shadows;
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.bias = -.00034;
  sun.shadow.normalBias = .009;
  const rim = new THREE.DirectionalLight(0xfff3c6, 1.28);
  rim.position.set(-5, 5, -9);
  scene.add(sun, sky, rim, sun.target);
  return (width: number) => {
    const camera = sun.shadow.camera;
    camera.left = camera.bottom = -width;
    camera.right = camera.top = width;
    camera.far = 68;
    camera.updateProjectionMatrix();
    sun.shadow.normalBias = width > 10 ? .024 : .008;
  };
}