"use client";

import { useEffect, useRef } from "react";

/*
  The hero is one path-traced scene rendered five times, once per light.
  Light adds up, so summing the five images with changing weights relights the
  scene in real time for the price of a few texture reads. A depth matte adds a
  small parallax. The poster beneath uses the resting weights below, so if WebGL
  is missing, or motion is unwelcome, the still image is already correct.
*/
const PASSES = ["key", "rim", "near", "mid", "far"] as const;
export const REST = [1, 0.75, 0.8, 1.2, 0.5];

const VERT = `attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;v.y=1.-v.y;gl_Position=vec4(p,0.,1.);}`;
const FRAG = `precision highp float;varying vec2 v;
uniform sampler2D t0,t1,t2,t3,t4,td;uniform float w[5];uniform vec2 o,s,m;
vec3 L(sampler2D t,vec2 u){return pow(texture2D(t,u).rgb,vec3(2.2));}
void main(){vec2 u=o+v*s;float d=texture2D(td,u).r;u+=m*(d-.7);d=texture2D(td,u).r;u=clamp(o+v*s+m*(d-.7),.001,.999);
vec3 c=L(t0,u)*w[0]+L(t1,u)*w[1]+L(t2,u)*w[2]+L(t3,u)*w[3]+L(t4,u)*w[4];
float k=max(c.r,max(c.g,c.b));if(k>.6)c*=(.6+.4*(1.-exp((.6-k)/.4)))/k; // roll off highlights without shifting hue
c=pow(c,vec3(1./2.2));c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;gl_FragColor=vec4(c,1.);}`;

const load = (src: string) =>
  new Promise<HTMLImageElement>((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = no;
    i.src = src;
  });

const bump = (x: number) => Math.exp(-x * x);

export function HeroLight() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || conn?.saveData) return;

    let dead = false;
    let raf = 0;
    let stop = () => {};

    // Without a real GPU the browser would draw this on the CPU and the page would
    // stutter, so those visitors keep the still image.
    const opts: WebGLContextAttributes = { alpha: false, antialias: false, powerPreference: "low-power", failIfMajorPerformanceCaveat: true };

    const start = async () => {
      const probe = document.createElement("canvas").getContext("webgl", opts);
      if (!probe) return;
      // Not every browser reports software rendering as a caveat, so check the name too.
      const info = probe.getExtension("WEBGL_debug_renderer_info");
      const gpu = String(probe.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : probe.RENDERER));
      probe.getExtension("WEBGL_lose_context")?.loseContext();
      if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(gpu)) return;
      const tall = window.matchMedia("(max-aspect-ratio: 1/1)").matches;
      const shape = tall ? "tall" : "wide";
      let imgs: HTMLImageElement[];
      try {
        imgs = await Promise.all([...PASSES, "depth"].map((n) => load(`/hero/${shape}-${n}.webp`)));
      } catch {
        return;
      }
      if (dead) return;
      const gl = canvas.getContext("webgl", opts);
      if (!gl) return;

      const shader = (type: number, src: string) => {
        const s = gl.createShader(type)!;
        gl.shaderSource(s, src);
        gl.compileShader(s);
        return s;
      };
      const prog = gl.createProgram()!;
      gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const p = gl.getAttribLocation(prog, "p");
      gl.enableVertexAttribArray(p);
      gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
      const U = (n: string) => gl.getUniformLocation(prog, n);
      imgs.forEach((img, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.uniform1i(U(i < 5 ? `t${i}` : "td"), i);
      });
      const uW = U("w"), uO = U("o"), uS = U("s"), uM = U("m");
      const [iw, ih] = [imgs[0].naturalWidth, imgs[0].naturalHeight];

      const size = () => {
        const r = canvas.parentElement!;
        const cw = r.clientWidth, ch = r.clientHeight, dpr = Math.min(devicePixelRatio, 1.5);
        canvas.width = cw * dpr;
        canvas.height = ch * dpr;
        gl.viewport(0, 0, canvas.width, canvas.height);
        // Same maths as object-fit: cover; object-position: 78% 50%
        const k = Math.max(cw / iw, ch / ih), sx = cw / (iw * k), sy = ch / (ih * k);
        gl.uniform2f(uO, (1 - sx) * 0.78, (1 - sy) * 0.5);
        gl.uniform2f(uS, sx, sy);
      };
      const ro = new ResizeObserver(size);
      ro.observe(canvas.parentElement!);
      size();

      let frames = 0, spent = 0;
      let tx = 0, ty = 0, x = 0, y = 0, shown = true, t = 0, last = 0;
      const move = (e: PointerEvent) => {
        if (e.pointerType === "touch") return;
        tx = (e.clientX / innerWidth) * 2 - 1;
        ty = (e.clientY / innerHeight) * 2 - 1;
      };
      window.addEventListener("pointermove", move, { passive: true });

      const frame = (now: number) => {
        raf = 0;
        if (dead || !shown || document.hidden) return;
        // Same rule for hardware that turns out to be too slow: average every 40 frames.
        spent += Math.min(now - last, 1000);
        if (++frames === 40) {
          if (spent / frames > 36) {
            dead = true;
            delete canvas.dataset.live;
            return;
          }
          frames = spent = 0;
        }
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;
        t += dt;
        const ease = 1 - Math.exp(-dt * 2.6);
        x += (tx - x) * ease;
        y += (ty - y) * ease;
        const out = Math.min(scrollY / innerHeight, 1);
        // A slow pulse of light walks out of the nave every eleven seconds.
        const c = (t % 11) / 11 * 9 - 1.5;
        const ramp = Math.min(t / 1.5, 1);
        const w = [
          REST[0] * (1 - 0.28 * Math.max(x, 0) - 0.45 * out),
          REST[1] * (1 + 0.6 * x),
          REST[2] + ramp * 1.3 * bump(c - 3.6),
          REST[3] + ramp * 2.4 * bump(c - 2.3),
          REST[4] + ramp * 0.8 * bump(c - 1) + 0.9 * out,
        ];
        gl.uniform1fv(uW, w.map((n) => Math.max(n, 0)));
        gl.uniform2f(uM, x * 0.004, y * 0.002 - out * 0.012);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        canvas.dataset.live = "";
        raf = requestAnimationFrame(frame);
      };
      const wake = () => {
        if (raf || dead) return;
        last = performance.now();
        frames = spent = 0;
        raf = requestAnimationFrame(frame);
      };
      const io = new IntersectionObserver(([e]) => {
        shown = e.isIntersecting;
        if (shown) wake();
      });
      io.observe(canvas);
      const lost = (e: Event) => {
        e.preventDefault();
        dead = true;
        delete canvas.dataset.live;
      };
      canvas.addEventListener("webglcontextlost", lost);
      document.addEventListener("visibilitychange", wake);
      wake();

      stop = () => {
        ro.disconnect();
        io.disconnect();
        window.removeEventListener("pointermove", move);
        document.removeEventListener("visibilitychange", wake);
        canvas.removeEventListener("webglcontextlost", lost);
      };
    };

    // Wait until the page itself has finished loading.
    const go = () => setTimeout(() => !dead && start(), 300);
    if (document.readyState === "complete") go();
    else window.addEventListener("load", go, { once: true });

    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("load", go);
      stop();
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" />;
}
