# Build notes

- Machine: MacBook Pro i9-9880H, AMD Radeon Pro 5500M, macOS.
- 3D renders with `--gl=angle --chrome-mode=chrome-for-testing` (Remotion downloads Chrome for Testing 158 itself). No browser-executable override needed.
- `@react-three/postprocessing`'s `<EffectComposer>` renders **transparent frames** during `remotion render` (works in the Studio). Use `kit/post.tsx`: a `postprocessing` EffectComposer driven from `useFrame(..., 1)`. Rendered correctly first time.
- Spike (1080x1920, 60 frames, one extruded box + bloom): 21.6 s wall including bundling ≈ well under budget.
