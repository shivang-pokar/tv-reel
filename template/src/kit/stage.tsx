// Shared scene plumbing: environment reflections, lights, camera rig, post effects.
import React, {useEffect, useMemo} from 'react';
import * as THREE from 'three';
import {useFrame, useThree} from '@react-three/fiber';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {BloomEffect, ChromaticAberrationEffect, EffectComposer, EffectPass, NoiseEffect, RenderPass, VignetteEffect, BlendFunction} from 'postprocessing';
import {Palette, rand} from './palette';

/** Generated studio environment map, so glossy casings get reflections. No HDRI file. */
export const Env: React.FC = () => {
  const {gl, scene} = useThree();
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.55;
    return () => { env.dispose(); pm.dispose(); };
  }, [gl, scene]);
  return null;
};

export const Lights: React.FC<{pal: Palette; keyI?: number; rim?: number}> = ({pal, keyI: k = 2.6, rim = 3.2}) => (
  <>
    <ambientLight intensity={0.12} />
    <directionalLight position={[-4, 4, 5]} intensity={k} color={pal.key} />
    <directionalLight position={[5, 2, -3]} intensity={rim} color={pal.rim} />
    <directionalLight position={[0, 6, 2]} intensity={0.6} color="#ffffff" />
  </>
);

export type CamPose = {pos: [number, number, number]; look: [number, number, number]; fov?: number};

/** Sets the camera every frame. `kick` punches the FOV on each beat; `shake` jitters at the start of a cut. */
export const Cam: React.FC<{pose: CamPose; t: number; beat: number; kick?: number; shake?: number; seed?: number}> = ({pose, t, beat, kick = 1, shake = 1, seed = 3}) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const base = pose.fov ?? 42;
  const ph = (t % beat) / beat;
  const punch = kick * 2.2 * Math.exp(-ph * 9);
  const r = rand(Math.floor(t * 30) + seed);
  const sh = shake * Math.max(0, 1 - t / 0.2) * 0.08;
  camera.fov = base - punch;
  camera.near = 0.05; camera.far = 400;
  camera.position.set(pose.pos[0] + (r() - 0.5) * sh, pose.pos[1] + (r() - 0.5) * sh, pose.pos[2]);
  camera.lookAt(pose.look[0], pose.look[1], pose.look[2]);
  camera.updateProjectionMatrix();
  return null;
};

/** Bloom + grain + chromatic aberration + vignette. Draft mode = plain render (faster).
 *  Effect time is set from the frame number (not a clock) so every render of a frame is identical. */
export const Post: React.FC<{draft?: boolean; bloom?: number; aberration?: number}> = ({draft = false, bloom = 0.9, aberration = 0.0012}) => {
  const {gl, scene, camera, size} = useThree();
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {composer, fx} = useMemo(() => {
    const c = new EffectComposer(gl, {frameBufferType: THREE.HalfFloatType});
    c.addPass(new RenderPass(scene, camera));
    let pass: EffectPass | null = null;
    if (!draft) {
      const noise = new NoiseEffect({blendFunction: BlendFunction.OVERLAY});
      noise.blendMode.opacity.value = 0.16;
      pass = new EffectPass(camera,
        new BloomEffect({intensity: bloom, luminanceThreshold: 0.82, luminanceSmoothing: 0.2, mipmapBlur: true, radius: 0.7}),
        new ChromaticAberrationEffect({offset: new THREE.Vector2(aberration, aberration * 0.6), radialModulation: true, modulationOffset: 0.3}),
        noise,
        new VignetteEffect({darkness: 0.55, offset: 0.3}));
      c.addPass(pass);
    }
    return {composer: c, fx: pass};
  }, [gl, scene, camera, draft, bloom, aberration]);
  useEffect(() => composer.setSize(size.width, size.height), [composer, size]);
  useEffect(() => () => composer.dispose(), [composer]);
  useFrame(() => {
    if (fx) (fx.fullscreenMaterial as unknown as {time: number}).time = frame / fps;
    composer.render(0);
  }, 1);
  return null;
};

/** Back wall / floor colour with fog so sets read deep. */
export const Atmos: React.FC<{pal: Palette; near?: number; far?: number}> = ({pal, near = 8, far = 40}) => (
  <>
    <color attach="background" args={[pal.bg]} />
    <fog attach="fog" args={[pal.fog, near, far]} />
  </>
);
