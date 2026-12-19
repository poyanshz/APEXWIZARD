"use client";

import { forwardRef, useImperativeHandle, useRef } from "react";
import { FRAG, VERT } from "@/lib/shader";
import { P_VH } from "@/lib/geometry";

export type RenderArgs = {
  time: number;
  camZVh: number;
  yaw: number;
  pitch: number;
  halfWVh: number;
  pointerX: number;
  pointerY: number;
  spark: number;
  flat: boolean;
};

export type CanvasHandle = {
  ensure: () => boolean;
  render: (args: RenderArgs) => void;
  setStops: (floats: Float32Array) => void;
  resize: () => void;
  dispose: () => void;
};

const COMMONUniforms = ["uRes", "uTime", "uCamZ", "uYaw", "uPitch", "uHalfW", "uBloom", "uDrift", "uSpark", "uFlat"] as const;

const CorridorCanvas = forwardRef<CanvasHandle>(function CorridorCanvas(_, ref) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const glRef = useRef<WebGL2RenderingContext | null>(null);
  const uni = useRef<Record<string, WebGLUniformLocation | null>>({});
  const stopsRef = useRef<Float32Array>(new Float32Array(8 * 4 * 3));

  useImperativeHandle(ref, () => ({
    ensure() {
      const canvas = canvasRef.current;
      if (!canvas || glRef.current) return !!glRef.current;
      const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
      if (!gl) return false;
      const compile = (type: number, src: string) => {
        const sh = gl.createShader(type)!;
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
          console.error(gl.getShaderInfoLog(sh));
          return null;
        }
        return sh;
      };
      const vs = compile(gl.VERTEX_SHADER, VERT);
      const fs = compile(gl.FRAGMENT_SHADER, FRAG);
      if (!vs || !fs) return false;
      const prog = gl.createProgram()!;
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        console.error(gl.getProgramInfoLog(prog));
        return false;
      }
      gl.useProgram(prog);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, "aPos");
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      for (const name of COMMONUniforms) uni.current[name] = gl.getUniformLocation(prog, name);
      uni.current.uStops = gl.getUniformLocation(prog, "uStops");
      uni.current.uPointer = gl.getUniformLocation(prog, "uPointer");
      glRef.current = gl;
      this.resize();
      gl.uniform3fv(uni.current.uStops, stopsRef.current);
      gl.uniform3f(gl.getUniformLocation(prog, "uInk"), 0.0745, 0.0648, 0.1078);
      return true;
    },
    render(args) {
      const gl = glRef.current;
      const canvas = canvasRef.current;
      if (!gl || !canvas) return;
      const u = uni.current;
      gl.uniform2f(u.uRes, canvas.width, canvas.height);
      gl.uniform1f(u.uTime, args.time);
      gl.uniform1f(u.uCamZ, args.camZVh);
      gl.uniform1f(u.uYaw, args.yaw);
      gl.uniform1f(u.uPitch, args.pitch);
      gl.uniform1f(u.uHalfW, args.halfWVh);
      gl.uniform1f(u.uBloom, 46);
      gl.uniform1f(u.uDrift, 30);
      gl.uniform1f(u.uSpark, args.spark);
      gl.uniform1f(u.uFlat, args.flat ? 1 : 0);
      gl.uniform2f(u.uPointer, args.pointerX, args.pointerY);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    setStops(floats) {
      stopsRef.current = floats;
      const gl = glRef.current;
      if (gl) gl.uniform3fv(uni.current.uStops, floats);
    },
    resize() {
      const canvas = canvasRef.current;
      const gl = glRef.current;
      if (!canvas || !gl) return;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(2, Math.round((w * dpr) / 2));
      canvas.height = Math.max(2, Math.round((h * dpr) / 2));
      gl.viewport(0, 0, canvas.width, canvas.height);
    },
    dispose() {
      glRef.current?.getExtension("WEBGL_lose_context")?.loseContext();
      glRef.current = null;
    },
  }));

  return <canvas ref={canvasRef} className="nl-gl" aria-hidden="true" />;
});

export default CorridorCanvas;
export { P_VH };
