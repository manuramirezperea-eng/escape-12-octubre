/* ==========================================================================
   Lightweight Zero-Dependency WebGL 3D Engine (WebGL 1.0)
   Built specifically for Escape 12 de Octubre 3D — smooth 60fps on mobile
   and desktop, works 100% offline with zero external CDN dependencies.
   ========================================================================== */

(function () {
  // Minimal column-major 4x4 matrix math
  const M4 = {
    create() {
      const m = new Float32Array(16);
      m[0] = m[5] = m[10] = m[15] = 1;
      return m;
    },
    identity(out) {
      out.fill(0);
      out[0] = out[5] = out[10] = out[15] = 1;
      return out;
    },
    multiply(out, a, b) {
      const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3];
      const a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7];
      const a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11];
      const a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];
      for (let i = 0; i < 4; i++) {
        const b0 = b[i * 4], b1 = b[i * 4 + 1], b2 = b[i * 4 + 2], b3 = b[i * 4 + 3];
        out[i * 4]     = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
        out[i * 4 + 1] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
        out[i * 4 + 2] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
        out[i * 4 + 3] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
      }
      return out;
    },
    perspective(out, fovyRad, aspect, near, far) {
      const f = 1.0 / Math.tan(fovyRad / 2);
      const nf = 1 / (near - far);
      out.fill(0);
      out[0] = f / aspect;
      out[5] = f;
      out[10] = (far + near) * nf;
      out[11] = -1;
      out[14] = (2 * far * near) * nf;
      return out;
    },
    lookAt(out, eye, center, up) {
      let zx = eye[0] - center[0], zy = eye[1] - center[1], zz = eye[2] - center[2];
      let zl = Math.hypot(zx, zy, zz) || 1;
      zx /= zl; zy /= zl; zz /= zl;

      let xx = up[1] * zz - up[2] * zy;
      let xy = up[2] * zx - up[0] * zz;
      let xz = up[0] * zy - up[1] * zx;
      let xl = Math.hypot(xx, xy, xz) || 1;
      xx /= xl; xy /= xl; xz /= xl;

      const yx = zy * xz - zz * xy;
      const yy = zz * xx - zx * xz;
      const yz = zx * xy - zy * xx;

      out[0] = xx; out[1] = yx; out[2] = zx; out[3] = 0;
      out[4] = xy; out[5] = yy; out[6] = zy; out[7] = 0;
      out[8] = xz; out[9] = yz; out[10] = zz; out[11] = 0;
      out[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
      out[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
      out[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
      out[15] = 1;
      return out;
    },
    composeTRS(out, tx, ty, tz, rx, ry, rz, sx, sy, sz) {
      // Y * X * Z rotation order
      const cx = Math.cos(rx), sxr = Math.sin(rx);
      const cy = Math.cos(ry), syr = Math.sin(ry);
      const cz = Math.cos(rz), szr = Math.sin(rz);

      const m00 = cy * cz + syr * sxr * szr;
      const m01 = -cy * szr + syr * sxr * cz;
      const m02 = syr * cx;
      const m10 = cx * szr;
      const m11 = cx * cz;
      const m12 = -sxr;
      const m20 = -syr * cz + cy * sxr * szr;
      const m21 = syr * szr + cy * sxr * cz;
      const m22 = cy * cx;

      out[0] = m00 * sx; out[1] = m10 * sx; out[2] = m20 * sx; out[3] = 0;
      out[4] = m01 * sy; out[5] = m11 * sy; out[6] = m21 * sy; out[7] = 0;
      out[8] = m02 * sz; out[9] = m12 * sz; out[10] = m22 * sz; out[11] = 0;
      out[12] = tx;      out[13] = ty;      out[14] = tz;      out[15] = 1;
      return out;
    },
    project(vp, x, y, z, width, height) {
      const cx = vp[0] * x + vp[4] * y + vp[8] * z + vp[12];
      const cy = vp[1] * x + vp[5] * y + vp[9] * z + vp[13];
      const cw = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
      if (cw <= 0.1) return null;
      const nx = cx / cw;
      const ny = cy / cw;
      return {
        x: (nx * 0.5 + 0.5) * width,
        y: (1 - (ny * 0.5 + 0.5)) * height,
        z: cw
      };
    }
  };

  function hexToRgb(hex) {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }

  // Geometry builders
  function buildBoxGeo() {
    const faces = [
      // +Z
      { n: [0,0,1],  v: [[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]] },
      // -Z
      { n: [0,0,-1], v: [[.5,-.5,-.5],[-.5,-.5,-.5],[-.5,.5,-.5],[.5,.5,-.5]] },
      // +X
      { n: [1,0,0],  v: [[.5,-.5,.5],[.5,-.5,-.5],[.5,.5,-.5],[.5,.5,.5]] },
      // -X
      { n: [-1,0,0], v: [[-.5,-.5,-.5],[-.5,-.5,.5],[-.5,.5,.5],[-.5,.5,-.5]] },
      // +Y
      { n: [0,1,0],  v: [[-.5,.5,.5],[.5,.5,.5],[.5,.5,-.5],[-.5,.5,-.5]] },
      // -Y
      { n: [0,-1,0], v: [[-.5,-.5,-.5],[.5,-.5,-.5],[.5,-.5,.5],[-.5,-.5,.5]] }
    ];
    const pos = [], norm = [], uv = [];
    for (const f of faces) {
      const idx = [0,1,2, 0,2,3];
      const uvs = [[0,0],[1,0],[1,1],[0,1]];
      for (const i of idx) {
        pos.push(...f.v[i]);
        norm.push(...f.n);
        uv.push(...uvs[i]);
      }
    }
    return { pos: new Float32Array(pos), norm: new Float32Array(norm), uv: new Float32Array(uv), count: pos.length / 3 };
  }

  function buildPlaneGeo() {
    const pos = new Float32Array([
      -.5, 0, .5,  .5, 0, .5,  .5, 0, -.5,
      -.5, 0, .5,  .5, 0, -.5, -.5, 0, -.5
    ]);
    const norm = new Float32Array([
      0,1,0, 0,1,0, 0,1,0,
      0,1,0, 0,1,0, 0,1,0
    ]);
    const uv = new Float32Array([
      0,1, 1,1, 1,0,
      0,1, 1,0, 0,0
    ]);
    return { pos, norm, uv, count: 6 };
  }

  function buildCylinderGeo(segs = 14) {
    const pos = [], norm = [], uv = [];
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0);
      const c1 = Math.cos(a1), s1 = Math.sin(a1);
      // Side quad
      const p00 = [c0 * .5, -.5, s0 * .5], p10 = [c1 * .5, -.5, s1 * .5];
      const p11 = [c1 * .5, .5, s1 * .5],  p01 = [c0 * .5, .5, s0 * .5];
      pos.push(...p00, ...p10, ...p11, ...p00, ...p11, ...p01);
      norm.push(c0,0,s0, c1,0,s1, c1,0,s1, c0,0,s0, c1,0,s1, c0,0,s0);
      uv.push(i/segs,0, (i+1)/segs,0, (i+1)/segs,1, i/segs,0, (i+1)/segs,1, i/segs,1);
      // Top cap
      pos.push(0,.5,0, c0*.5,.5,s0*.5, c1*.5,.5,s1*.5);
      norm.push(0,1,0, 0,1,0, 0,1,0);
      uv.push(.5,.5, c0*.5+.5,s0*.5+.5, c1*.5+.5,s1*.5+.5);
      // Bottom cap
      pos.push(0,-.5,0, c1*.5,-.5,s1*.5, c0*.5,-.5,s0*.5);
      norm.push(0,-1,0, 0,-1,0, 0,-1,0);
      uv.push(.5,.5, c1*.5+.5,s1*.5+.5, c0*.5+.5,s0*.5+.5);
    }
    return { pos: new Float32Array(pos), norm: new Float32Array(norm), uv: new Float32Array(uv), count: pos.length / 3 };
  }

  function buildSphereGeo(latSegs = 10, lonSegs = 14) {
    const pos = [], norm = [], uv = [];
    for (let y = 0; y < latSegs; y++) {
      const t0 = (y / latSegs) * Math.PI;
      const t1 = ((y + 1) / latSegs) * Math.PI;
      const sy0 = Math.sin(t0), cy0 = Math.cos(t0);
      const sy1 = Math.sin(t1), cy1 = Math.cos(t1);
      for (let x = 0; x < lonSegs; x++) {
        const p0 = (x / lonSegs) * Math.PI * 2;
        const p1 = ((x + 1) / lonSegs) * Math.PI * 2;
        const pt = (sy, cy, p) => [sy * Math.cos(p) * 0.5, cy * 0.5, sy * Math.sin(p) * 0.5];
        const nm = (sy, cy, p) => [sy * Math.cos(p), cy, sy * Math.sin(p)];
        const v00 = pt(sy0, cy0, p0), v10 = pt(sy0, cy0, p1);
        const v11 = pt(sy1, cy1, p1), v01 = pt(sy1, cy1, p0);
        const n00 = nm(sy0, cy0, p0), n10 = nm(sy0, cy0, p1);
        const n11 = nm(sy1, cy1, p1), n01 = nm(sy1, cy1, p0);
        pos.push(...v00, ...v10, ...v11, ...v00, ...v11, ...v01);
        norm.push(...n00, ...n10, ...n11, ...n00, ...n11, ...n01);
        uv.push(x/lonSegs,y/latSegs, (x+1)/lonSegs,y/latSegs, (x+1)/lonSegs,(y+1)/latSegs,
                x/lonSegs,y/latSegs, (x+1)/lonSegs,(y+1)/latSegs, x/lonSegs,(y+1)/latSegs);
      }
    }
    return { pos: new Float32Array(pos), norm: new Float32Array(norm), uv: new Float32Array(uv), count: pos.length / 3 };
  }

  function buildTorusGeo(R = 0.5, r = 0.14, segs = 20, tubeSegs = 10) {
    const pos = [], norm = [], uv = [];
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      for (let j = 0; j < tubeSegs; j++) {
        const b0 = (j / tubeSegs) * Math.PI * 2;
        const b1 = ((j + 1) / tubeSegs) * Math.PI * 2;
        const pt = (a, b) => {
          const rad = R + r * Math.cos(b);
          return [rad * Math.cos(a), r * Math.sin(b), rad * Math.sin(a)];
        };
        const nm = (a, b) => [Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a)];
        const v00 = pt(a0, b0), v10 = pt(a1, b0), v11 = pt(a1, b1), v01 = pt(a0, b1);
        const n00 = nm(a0, b0), n10 = nm(a1, b0), n11 = nm(a1, b1), n01 = nm(a0, b1);
        pos.push(...v00, ...v10, ...v11, ...v00, ...v11, ...v01);
        norm.push(...n00, ...n10, ...n11, ...n00, ...n11, ...n01);
        uv.push(i/segs,j/tubeSegs, (i+1)/segs,j/tubeSegs, (i+1)/segs,(j+1)/tubeSegs,
                i/segs,j/tubeSegs, (i+1)/segs,(j+1)/tubeSegs, i/segs,(j+1)/tubeSegs);
      }
    }
    return { pos: new Float32Array(pos), norm: new Float32Array(norm), uv: new Float32Array(uv), count: pos.length / 3 };
  }

  class Engine3D {
    constructor(canvas) {
      this.canvas = canvas;
      const gl = canvas.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'high-performance' })
              || canvas.getContext('experimental-webgl', { antialias: true });
      if (!gl) {
        throw new Error('WebGL no está disponible en este navegador.');
      }
      this.gl = gl;
      this.initShaders();
      this.geos = {
        box: this.uploadGeo(buildBoxGeo()),
        plane: this.uploadGeo(buildPlaneGeo()),
        cylinder: this.uploadGeo(buildCylinderGeo(14)),
        sphere: this.uploadGeo(buildSphereGeo(10, 14)),
        torus: this.uploadGeo(buildTorusGeo(0.5, 0.16, 20, 10))
      };
      this.textures = {};
      this.initProceduralTextures();

      this.projMat = M4.create();
      this.viewMat = M4.create();
      this.vpMat = M4.create();
      this.modelMat = M4.create();
      this.mvpMat = M4.create();

      this.width = 1;
      this.height = 1;
      this.lightDir = [0.45, 0.82, 0.38];
      const ll = Math.hypot(...this.lightDir);
      this.lightDir = this.lightDir.map(v => v / ll);

      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    }

    initShaders() {
      const gl = this.gl;
      const vsSrc = `
        attribute vec3 aPos;
        attribute vec3 aNorm;
        attribute vec2 aUV;
        uniform mat4 uMVP;
        uniform mat4 uModel;
        uniform vec2 uUVScale;
        varying vec3 vNorm;
        varying vec3 vWorldPos;
        varying vec2 vUV;
        void main() {
          vec4 wp = uModel * vec4(aPos, 1.0);
          vWorldPos = wp.xyz;
          vec3 wn = vec3(uModel * vec4(aNorm, 0.0));
          vNorm = length(wn) > 0.0001 ? normalize(wn) : vec3(0.0, 1.0, 0.0);
          vUV = aUV * uUVScale;
          gl_Position = uMVP * vec4(aPos, 1.0);
        }
      `;
      const fsSrc = `
        precision mediump float;
        uniform vec3 uColor;
        uniform vec3 uEmissive;
        uniform float uOpacity;
        uniform vec3 uLightDir;
        uniform vec3 uAmbient;
        uniform vec3 uFogColor;
        uniform float uFogNear;
        uniform float uFogFar;
        uniform vec3 uCamPos;
        uniform float uUseTex;
        uniform sampler2D uTex;
        varying vec3 vNorm;
        varying vec3 vWorldPos;
        varying vec2 vUV;
        void main() {
          vec3 n = normalize(vNorm + vec3(0.0, 0.0001, 0.0));
          float diff = max(dot(n, uLightDir), 0.0);
          float hemi = n.y * 0.5 + 0.5;
          vec3 base = uColor;
          if (uUseTex > 0.5) {
            vec4 tex = texture2D(uTex, vUV);
            base *= tex.rgb;
          }
          // Soft clinical rim + directional lighting
          vec3 light = uAmbient * (0.72 + 0.34 * hemi) + vec3(0.58, 0.62, 0.65) * diff;
          vec3 col = base * light + uEmissive;
          float dist = length(vWorldPos - uCamPos);
          float fogFactor = clamp((dist - uFogNear) / (uFogFar - uFogNear), 0.0, 1.0);
          col = mix(col, uFogColor, fogFactor);
          gl_FragColor = vec4(col, uOpacity);
        }
      `;
      const compile = (type, src) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
          throw new Error(gl.getShaderInfoLog(s));
        }
        return s;
      };
      const prog = gl.createProgram();
      gl.attachShader(prog, compile(gl.VERTEX_SHADER, vsSrc));
      gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fsSrc));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(prog));
      }
      gl.useProgram(prog);
      this.prog = prog;
      this.loc = {
        aPos: gl.getAttribLocation(prog, 'aPos'),
        aNorm: gl.getAttribLocation(prog, 'aNorm'),
        aUV: gl.getAttribLocation(prog, 'aUV'),
        uMVP: gl.getUniformLocation(prog, 'uMVP'),
        uModel: gl.getUniformLocation(prog, 'uModel'),
        uUVScale: gl.getUniformLocation(prog, 'uUVScale'),
        uColor: gl.getUniformLocation(prog, 'uColor'),
        uEmissive: gl.getUniformLocation(prog, 'uEmissive'),
        uOpacity: gl.getUniformLocation(prog, 'uOpacity'),
        uLightDir: gl.getUniformLocation(prog, 'uLightDir'),
        uAmbient: gl.getUniformLocation(prog, 'uAmbient'),
        uFogColor: gl.getUniformLocation(prog, 'uFogColor'),
        uFogNear: gl.getUniformLocation(prog, 'uFogNear'),
        uFogFar: gl.getUniformLocation(prog, 'uFogFar'),
        uCamPos: gl.getUniformLocation(prog, 'uCamPos'),
        uUseTex: gl.getUniformLocation(prog, 'uUseTex'),
        uTex: gl.getUniformLocation(prog, 'uTex')
      };
      gl.enableVertexAttribArray(this.loc.aPos);
      gl.enableVertexAttribArray(this.loc.aNorm);
      gl.enableVertexAttribArray(this.loc.aUV);
    }

    uploadGeo(g) {
      const gl = this.gl;
      const make = (arr) => {
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
        return buf;
      };
      return {
        pos: make(g.pos),
        norm: make(g.norm),
        uv: make(g.uv),
        count: g.count
      };
    }

    makeCanvasTex(drawFn, size = 128, repeat = true) {
      const c = document.createElement('canvas');
      c.width = c.height = size;
      drawFn(c.getContext('2d'), size);
      const gl = this.gl;
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
      gl.generateMipmap(gl.TEXTURE_2D);
      return tex;
    }

    initProceduralTextures() {
      this.textures.tile = this.makeCanvasTex((ctx, s) => {
        ctx.fillStyle = '#dde5e8';
        ctx.fillRect(0, 0, s, s);
        ctx.fillStyle = '#edf2f4';
        ctx.fillRect(2, 2, s / 2 - 4, s / 2 - 4);
        ctx.fillRect(s / 2 + 2, s / 2 + 2, s / 2 - 4, s / 2 - 4);
        ctx.fillStyle = '#e5ecee';
        ctx.fillRect(s / 2 + 2, 2, s / 2 - 4, s / 2 - 4);
        ctx.fillRect(2, s / 2 + 2, s / 2 - 4, s / 2 - 4);
      });

      this.textures.corridor = this.makeCanvasTex((ctx, s) => {
        ctx.fillStyle = '#d3dee3';
        ctx.fillRect(0, 0, s, s);
        ctx.fillStyle = '#e6eef2';
        ctx.fillRect(2, 2, s - 4, s / 2 - 3);
        ctx.fillRect(2, s / 2 + 1, s - 4, s / 2 - 3);
      });

      this.textures.sterile = this.makeCanvasTex((ctx, s) => {
        ctx.fillStyle = '#cbe0dc';
        ctx.fillRect(0, 0, s, s);
        ctx.strokeStyle = '#9ec4be';
        ctx.lineWidth = 3;
        ctx.strokeRect(2, 2, s - 4, s - 4);
        ctx.beginPath();
        ctx.moveTo(s / 2, 0); ctx.lineTo(s / 2, s);
        ctx.moveTo(0, s / 2); ctx.lineTo(s, s / 2);
        ctx.stroke();
      });

      this.textures.garden = this.makeCanvasTex((ctx, s) => {
        ctx.fillStyle = '#5fa166';
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 65; i++) {
          ctx.fillStyle = i % 2 === 0 ? '#6db073' : '#4e8f56';
          const x = (i * 47) % s, y = (i * 73) % s;
          ctx.fillRect(x, y, 8, 8);
        }
      });

      this.textures.pediatric = this.makeCanvasTex((ctx, s) => {
        ctx.fillStyle = '#f2f0e8';
        ctx.fillRect(0, 0, s, s);
        const dots = ['#57c9aa', '#f2b84b', '#5ea1e8', '#eb7a7a'];
        dots.forEach((c, i) => {
          ctx.fillStyle = c;
          ctx.globalAlpha = 0.45;
          ctx.beginPath();
          ctx.arc(((i % 2) * 0.5 + 0.25) * s, (Math.floor(i / 2) * 0.5 + 0.25) * s, 10, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.globalAlpha = 1;
      });

      this.textures.plaza = this.makeCanvasTex((ctx, s) => {
        ctx.fillStyle = '#becbd3';
        ctx.fillRect(0, 0, s, s);
        ctx.strokeStyle = '#9aaab5';
        ctx.lineWidth = 4;
        ctx.strokeRect(2, 2, s / 2 - 4, s / 2 - 4);
        ctx.strokeRect(s / 2 + 2, 2, s / 2 - 4, s / 2 - 4);
        ctx.strokeRect(2, s / 2 + 2, s / 2 - 4, s / 2 - 4);
        ctx.strokeRect(s / 2 + 2, s / 2 + 2, s / 2 - 4, s / 2 - 4);
      });

      this.textures.metro = this.makeCanvasTex((ctx, s) => {
        ctx.fillStyle = '#1b2b36';
        ctx.fillRect(0, 0, s, s);
        ctx.fillStyle = '#d93838';
        ctx.beginPath();
        ctx.moveTo(s / 2, 14); ctx.lineTo(s - 10, s / 2);
        ctx.lineTo(s / 2, s - 14); ctx.lineTo(10, s / 2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#1f5fa8';
        ctx.fillRect(8, s / 2 - 14, s - 16, 28);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 17px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('METRO L3', s / 2, s / 2 + 1);
      }, 128, false);
    }

    getSignTexture(key, text, accentHex = '#22a885') {
      if (this.textures[`sign_${key}`]) return `sign_${key}`;
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 64;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#11222e';
      ctx.fillRect(0, 0, 256, 64);
      ctx.fillStyle = accentHex;
      ctx.fillRect(0, 0, 256, 10);
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 3;
      ctx.strokeRect(2, 2, 252, 60);
      ctx.fillStyle = '#f2f7fa';
      ctx.font = 'bold 23px "Space Grotesk", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 128, 37);

      const gl = this.gl;
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      this.textures[`sign_${key}`] = tex;
      return `sign_${key}`;
    }

    resize(w, h, dpr = 1) {
      this.width = w;
      this.height = h;
      this.canvas.width = Math.max(1, Math.floor(w * dpr));
      this.canvas.height = Math.max(1, Math.floor(h * dpr));
      this.canvas.style.width = `${w}px`;
      this.canvas.style.height = `${h}px`;
      this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    }

    beginFrame(camPos, target, fovDeg, bgHex, ambientHex, fogNear = 24, fogFar = 64) {
      const gl = this.gl;
      const bg = hexToRgb(bgHex);
      const amb = hexToRgb(ambientHex);
      gl.clearColor(bg[0], bg[1], bg[2], 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      const aspect = Math.max(0.2, this.width / Math.max(1, this.height));
      M4.perspective(this.projMat, (fovDeg * Math.PI) / 180, aspect, 0.25, 130);
      M4.lookAt(this.viewMat, camPos, target, [0, 1, 0]);
      M4.multiply(this.vpMat, this.projMat, this.viewMat);

      gl.uniform3f(this.loc.uLightDir, this.lightDir[0], this.lightDir[1], this.lightDir[2]);
      gl.uniform3f(this.loc.uAmbient, amb[0], amb[1], amb[2]);
      gl.uniform3f(this.loc.uFogColor, bg[0], bg[1], bg[2]);
      gl.uniform1f(this.loc.uFogNear, fogNear);
      gl.uniform1f(this.loc.uFogFar, fogFar);
      gl.uniform3f(this.loc.uCamPos, camPos[0], camPos[1], camPos[2]);
      this.boundGeo = null;
    }

    bindGeo(name) {
      if (this.boundGeo === name) return this.geos[name];
      const gl = this.gl;
      const g = this.geos[name];
      gl.bindBuffer(gl.ARRAY_BUFFER, g.pos);
      gl.vertexAttribPointer(this.loc.aPos, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, g.norm);
      gl.vertexAttribPointer(this.loc.aNorm, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, g.uv);
      gl.vertexAttribPointer(this.loc.aUV, 2, gl.FLOAT, false, 0, 0);
      this.boundGeo = name;
      return g;
    }

    drawMesh(geoName, x, y, z, sx, sy, sz, colorHex, opts = {}) {
      const gl = this.gl;
      const g = this.bindGeo(geoName);
      const rx = opts.rx || 0, ry = opts.ry || 0, rz = opts.rz || 0;
      M4.composeTRS(this.modelMat, x, y, z, rx, ry, rz, sx, sy, sz);
      M4.multiply(this.mvpMat, this.vpMat, this.modelMat);

      const c = hexToRgb(colorHex);
      const e = opts.emissive ? hexToRgb(opts.emissive) : [0, 0, 0];
      const op = opts.opacity !== undefined ? opts.opacity : 1.0;

      if (op < 0.99 && opts.depthWrite === false) gl.depthMask(false);

      gl.uniformMatrix4fv(this.loc.uMVP, false, this.mvpMat);
      gl.uniformMatrix4fv(this.loc.uModel, false, this.modelMat);
      gl.uniform3f(this.loc.uColor, c[0], c[1], c[2]);
      gl.uniform3f(this.loc.uEmissive, e[0], e[1], e[2]);
      gl.uniform1f(this.loc.uOpacity, op);

      if (opts.tex && this.textures[opts.tex]) {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.textures[opts.tex]);
        gl.uniform1i(this.loc.uTex, 0);
        gl.uniform1f(this.loc.uUseTex, 1.0);
        gl.uniform2f(this.loc.uUVScale, opts.uvX || 1, opts.uvY || 1);
      } else {
        gl.uniform1f(this.loc.uUseTex, 0.0);
        gl.uniform2f(this.loc.uUVScale, 1, 1);
      }

      gl.drawArrays(gl.TRIANGLES, 0, g.count);
      if (op < 0.99 && opts.depthWrite === false) gl.depthMask(true);
    }

    projectToScreen(x, y, z) {
      return M4.project(this.vpMat, x, y, z, this.width, this.height);
    }
  }

  window.Engine3D = Engine3D;
})();
