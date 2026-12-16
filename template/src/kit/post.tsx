import React, {useEffect, useMemo} from 'react';
import {useFrame, useThree} from '@react-three/fiber';
import {EffectComposer, RenderPass, EffectPass, BloomEffect} from 'postprocessing';
import * as THREE from 'three';

export const Post: React.FC<{bloom?: number}> = ({bloom = 1.2}) => {
  const {gl, scene, camera, size} = useThree();
  const composer = useMemo(() => {
    const c = new EffectComposer(gl, {frameBufferType: THREE.HalfFloatType});
    c.addPass(new RenderPass(scene, camera));
    c.addPass(new EffectPass(camera, new BloomEffect({intensity: bloom, luminanceThreshold: 0.7, mipmapBlur: true})));
    return c;
  }, [gl, scene, camera, bloom]);
  useEffect(() => composer.setSize(size.width, size.height), [composer, size]);
  useEffect(() => () => composer.dispose(), [composer]);
  useFrame(() => { composer.render(); }, 1);
  return null;
};
