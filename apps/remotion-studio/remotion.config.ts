/**
 * Studio 2.5D — Remotion Render Configuration (Sprint 1 Task 1.1)
 *
 * Dùng cho pipeline render headless trên máy có GPU (Vulkan/Metal/DirectX):
 * - OpenGL renderer: 'angle' (tránh SwiftShader CPU chậm)
 * - Video image format: 'jpeg' (tăng tốc render đáng kể)
 * - Concurrency an toàn: 2–3 để tránh WebGL Context Lost
 */
export const REMOTION_STUDIO_CONFIG = {
  chromiumOpenGlRenderer: 'angle' as const,
  videoImageFormat: 'jpeg' as const,
  jpegQuality: 92,
  defaultConcurrency: 2,
  defaultFps: 30,
  compositionId: 'Studio25DComposition',
  entryPoint: 'apps/remotion-studio/src/compositions/Studio25DComposition.tsx',
};

export default REMOTION_STUDIO_CONFIG;
