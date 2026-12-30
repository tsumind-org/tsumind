/**
 * Nền vải lụa cuộn sóng của chế độ Sáng (chủ dự án 31/12/2026). Một shader tính độ cao mặt vải từ vài sóng sin uốn lẫn
 * nhau rồi chiếu sáng nghiêng: sườn khuất pha màu --primary, sườn đón sáng pha trắng. Nền trang vẫn là của token, lớp
 * này chỉ phủ lên với độ phủ thấp (`SHADE_MAX`) để chữ giữ tương phản.
 *
 * Chạy trong luồng riêng (`silk.worker.ts`): không dùng `window` hay `document`.
 */
export type SilkSize = { w: number; h: number };
export type SilkOptions = {
  /** Màu --primary, mỗi kênh 0..1. */
  tint: [number, number, number];
  /** Giảm chuyển động: vẽ đúng một khung rồi đứng yên. */
  still: boolean;
  /** Điện thoại, máy tính bảng: vẽ nhỏ hơn và thưa khung hơn cho đỡ tốn pin. */
  lite: boolean;
};
export type Silk = {
  options: (o: SilkOptions) => void;
  resize: (s: SilkSize) => void;
  run: (on: boolean) => void;
};

/** Độ phủ tối đa của màu --primary ở đáy nếp gấp. `test/silk.test.ts` tính tương phản chữ theo số này. */
export const SHADE_MAX = 0.15;
const LIGHT_MAX = 0.75;

const VERT = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
uniform float uSpan;
uniform float uTime;
uniform vec3 uTint;
out vec4 color;

float cloth(vec2 p) {
  float t = uTime;
  p += 0.34 * vec2(sin(p.y * 1.3 + t * 0.23), sin(p.x * 1.1 - t * 0.19));
  p += 0.16 * vec2(sin(p.y * 2.6 - t * 0.27 + 1.7), sin(p.x * 2.2 + t * 0.24));
  return 0.52 * sin(p.x * 1.3 + p.y * 3.0 + t * 0.42)
       + 0.27 * sin(p.y * 5.1 - p.x * 1.2 - t * 0.33 + 2.0)
       + 0.11 * sin(p.x * 2.1 + p.y * 8.3 + t * 0.38 + 4.0);
}

void main() {
  vec2 p = gl_FragCoord.xy / uSpan;
  p = mat2(0.883, 0.469, -0.469, 0.883) * p;
  const float e = 0.012;
  float h = cloth(p);
  vec2 slope = vec2(cloth(p + vec2(e, 0.0)) - h, cloth(p + vec2(0.0, e)) - h) / e;
  float s = dot(slope, vec2(0.35, 0.94)) * 0.62;
  s = s / (1.0 + abs(s));
  float shade = smoothstep(0.0, 0.75, -s) * 0.8 + smoothstep(0.3, -0.9, h) * 0.2;
  float light = smoothstep(0.05, 0.72, s);
  shade *= ${SHADE_MAX.toFixed(3)};
  light *= ${LIGHT_MAX.toFixed(3)};
  // Rắc nhiễu dưới một bậc màu để dải chuyển sắc nhạt không hiện vằn.
  float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  float a = shade + light * (1.0 - shade);
  color = vec4(uTint * shade + vec3(light * (1.0 - shade)), a) + grain / 255.0;
}`;

/** Trả `undefined` khi máy không có WebGL 2: trang giữ nền lưới tĩnh. */
export function createSilk(cv: OffscreenCanvas, onLost: () => void): Silk | undefined {
  const attrs: WebGLContextAttributes = {
    alpha: true,
    antialias: false,
    depth: false,
    powerPreference: 'low-power',
  };
  // Máy không có tăng tốc đồ hoạ thì phép thử đầu trả null; vẫn vẽ được bằng CPU nếu vẽ thật nhỏ.
  const fast = cv.getContext('webgl2', { ...attrs, failIfMajorPerformanceCaveat: true });
  const gl = (fast ?? cv.getContext('webgl2', attrs)) as WebGL2RenderingContext | null;
  if (!gl) return undefined;

  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERT],
    [gl.FRAGMENT_SHADER, FRAG],
  ] as const) {
    const sh = gl.createShader(type);
    if (!sh) return undefined;
    gl.shaderSource(sh, source);
    gl.compileShader(sh);
    gl.attachShader(program, sh);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return undefined;
  gl.useProgram(program);
  const at = (name: string) => gl.getUniformLocation(program, name);
  const uSpan = at('uSpan');
  const uTime = at('uTime');
  const uTint = at('uTint');

  let opt: SilkOptions = { tint: [0, 0, 0], still: true, lite: true };
  let size: SilkSize = { w: 1, h: 1 };
  let on = false;
  let raf = 0;
  let last = 0;
  // Bắt đầu ở giữa chừng để khung đầu tiên đã có nếp gấp đẹp; thời gian chỉ trôi khi đang chạy nên không giật lúc quay lại.
  let clock = 40;

  const draw = () => {
    gl.uniform1f(uTime, clock);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const fit = () => {
    let scale = 0.25;
    if (fast) scale = opt.lite ? 0.4 : 0.5;
    cv.width = Math.max(1, Math.round(size.w * scale));
    cv.height = Math.max(1, Math.round(size.h * scale));
    gl.viewport(0, 0, cv.width, cv.height);
    // Màn hẹp thì nếp gấp nhỏ lại, để điện thoại cũng thấy trọn vài nếp thay vì một mảng màu.
    gl.uniform1f(uSpan, scale * Math.min(560, Math.max(270, size.w * 0.42)));
    gl.uniform3f(uTint, ...opt.tint);
    draw();
  };
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const gap = now - last;
    // Trừ hao 3 ms: màn hình 60 Hz báo khung lệch nhau vài phần nghìn giây, so khít thì rớt khung.
    if (gap < (fast && !opt.lite ? 1000 / 60 : 1000 / 30) - 3) return;
    last = now;
    clock += Math.min(gap, 100) / 1000;
    draw();
  };
  const sync = () => {
    cancelAnimationFrame(raf);
    last = performance.now();
    if (on && !opt.still) raf = requestAnimationFrame(frame);
  };

  cv.addEventListener('webglcontextlost', () => {
    cancelAnimationFrame(raf);
    onLost();
  });

  return {
    options: (o) => {
      opt = o;
      fit();
      sync();
    },
    resize: (s) => {
      size = s;
      fit();
    },
    run: (v) => {
      on = v;
      sync();
    },
  };
}
