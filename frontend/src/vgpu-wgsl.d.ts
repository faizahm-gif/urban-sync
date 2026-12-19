// Lets TypeScript type `import shader from "./x.wgsl"` as a vgpu ShaderSource.
declare module "*.wgsl" {
  const source: import("@vgpu/wgsl").ShaderSource;
  export default source;
}
