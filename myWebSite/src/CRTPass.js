// CRT 屏幕后处理着色器
// 参考 cool-retro-term 的 distortCoordinates / applyRasterization / convertWithChroma：
// 低强度桶形曲率、子像素掩码、扫描线、RGB 会聚偏移、暗角与轻微噪点。
// 叠加在 VHS 之后、强度刻意压得很低，只补 CRT 玻璃面板的质感。

export const CRTShader = {
  uniforms: {
    tDiffuse: { value: null },
    time: { value: 0 },
    resolution: { value: null },
    intensity: { value: 1 },        // 总强度（移动端降低）
    curvature: { value: 0.012 },    // 曲率：只让边角有轻微弧面感
    chroma: { value: 0.0011 },      // RGB 会聚偏移
    scanline: { value: 0.045 },     // 扫描线
    maskStrength: { value: 0.16 },  // 子像素掩码
    vignette: { value: 0.14 },      // 暗角
    noise: { value: 0.018 }         // 噪点
  },

  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,

  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float time;
    uniform vec2 resolution;
    uniform float intensity;
    uniform float curvature;
    uniform float chroma;
    uniform float scanline;
    uniform float maskStrength;
    uniform float vignette;
    uniform float noise;
    varying vec2 vUv;

    float rand(vec2 co) {
      return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453);
    }

    // 桶形畸变：uv 以中心为原点向外微推，模拟 CRT 玻璃弧面
    vec2 distort(vec2 uv) {
      vec2 centered = uv * 2.0 - 1.0;
      float r2 = dot(centered, centered);
      centered *= 1.0 + curvature * r2;
      return centered * 0.5 + 0.5;
    }

    void main() {
      vec2 uv = distort(vUv);
      vec2 dir = uv - 0.5;

      // 曲率把边角推到画面外，这里直接切黑，形成弧面圆角
      float edge = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);

      // RGB 会聚偏移：越靠边差异越明显
      float shift = chroma * (0.35 + length(dir) * 2.0) * intensity;
      vec3 color;
      color.r = texture2D(tDiffuse, uv + dir * shift).r;
      color.g = texture2D(tDiffuse, uv).g;
      color.b = texture2D(tDiffuse, uv - dir * shift).b;

      // 子像素掩码（三色条栅格），强度很低，避免出现色斑
      float px = floor(uv.x * resolution.x);
      float sub = mod(px, 3.0);
      vec3 mask = vec3(
        sub < 1.0 ? 1.0 : 0.84,
        (sub >= 1.0 && sub < 2.0) ? 1.0 : 0.84,
        sub >= 2.0 ? 1.0 : 0.84
      );
      color = mix(color, color * mask, maskStrength * intensity);

      // 扫描线：与 VHS 的慢速扫描线互补，这里用更细的像素级扫描线
      float scan = 0.5 + 0.5 * cos(uv.y * resolution.y * 3.14159265);
      color *= 1.0 - scanline * scan * intensity;

      // 暗角
      float vig = 1.0 - smoothstep(0.25, 0.85, dot(dir, dir) * 2.0);
      color *= mix(1.0 - vignette * intensity, 1.0, vig);

      // 噪点（非常轻）
      float n = rand(uv * resolution + time * 60.0);
      color += (n - 0.5) * noise * intensity;

      color *= edge;
      gl_FragColor = vec4(color, 1.0);
    }
  `
}
