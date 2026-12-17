(() => {
  'use strict';

  const VERTEX_SHADER_SOURCE = `
    attribute vec2 a_position;
    varying vec2 v_uv;

    void main() {
      v_uv = a_position * 0.5 + 0.5;
      gl_Position = vec4(a_position, 0.0, 1.0);
    }
  `;

  const FRAGMENT_SHADER_SOURCE = `
    precision highp float;

    varying vec2 v_uv;
    uniform vec2 u_resolution;
    uniform float u_time;
    uniform float u_halo_white;

    // 2D Simplex Noise
    vec3 permute(vec3 x) {
      return mod(((x * 34.0) + 1.0) * x, 289.0);
    }

    float snoise(vec2 v) {
      const vec4 C = vec4(
        0.211324865405187,
        0.366025403784439,
        -0.577350269189626,
        0.024390243902439
      );
      vec2 i = floor(v + dot(v, C.yy));
      vec2 x0 = v - i + dot(i, C.xx);
      vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
      vec4 x12 = x0.xyxy + C.xxzz;
      x12.xy -= i1;
      i = mod(i, 289.0);
      vec3 p = permute(
        permute(i.y + vec3(0.0, i1.y, 1.0)) +
        i.x + vec3(0.0, i1.x, 1.0)
      );
      vec3 m = max(
        0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)),
        0.0
      );
      m = m * m;
      m = m * m;
      vec3 x = 2.0 * fract(p * C.www) - 1.0;
      vec3 h = abs(x) - 0.5;
      vec3 ox = floor(x + 0.5);
      vec3 a0 = x - ox;
      m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
      vec3 g;
      g.x = a0.x * x0.x + h.x * x0.y;
      g.yz = a0.yz * x12.xz + h.yz * x12.yw;
      return 130.0 * dot(m, g);
    }

    float fbm(vec2 p) {
      float value = 0.0;
      float amp = 0.55;
      mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
      for (int i = 0; i < 2; i++) {
        value += amp * snoise(p);
        p = rot * p * 1.75 + vec2(11.3, 7.1);
        amp *= 0.45;
      }
      return value;
    }

    mat2 rotate2d(float angle) {
      float s = sin(angle);
      float c = cos(angle);
      return mat2(c, -s, s, c);
    }

    void main() {
      // Aspect-corrected centered coordinates: always centered on desktop & mobile
      vec2 aspect = vec2(u_resolution.x / min(u_resolution.x, u_resolution.y),
                         u_resolution.y / min(u_resolution.x, u_resolution.y));
      vec2 uv = (v_uv - 0.5) * 2.0 * aspect;

      // Scale so the entire organic aura & soft edges stay comfortably inside the viewport
      vec2 p = uv * 1.42;

      float t = u_time;

      // Slow, silky, non-looping domain-warped fluid motion (lava-lamp / Yandex Wave feel)
      vec2 pRot = rotate2d(sin(t * 0.11) * 0.30 + t * 0.04) * p;

      vec2 q = vec2(
        fbm(pRot * 0.62 + vec2(t * 0.10, -t * 0.077)),
        fbm(pRot * 0.62 + vec2(-t * 0.089, t * 0.113) + vec2(5.2, 1.3))
      );

      vec2 r = vec2(
        fbm(pRot * 0.88 + 0.75 * q + vec2(t * 0.131, t * 0.067) + vec2(1.7, 9.2)),
        fbm(pRot * 0.88 + 0.75 * q + vec2(-t * 0.109, -t * 0.097) + vec2(8.3, 2.8))
      );

      // Broad, smooth warped radial distance (no small turbulent holes)
      vec2 warpedP = p + q * 0.22 + r * 0.09;
      float baseDist = length(warpedP);

      // Soft organic lobes (4-5 broad shifting waves)
      float angle = atan(warpedP.y, warpedP.x);
      float lobeWave =
        0.13 * sin(angle * 3.0 + t * 0.29 + q.x * 1.4) +
        0.08 * cos(angle * 4.0 - t * 0.21 + r.y * 1.2) +
        0.05 * sin(angle * 2.0 + t * 0.15);

      float organicDist = baseDist - lobeWave;

      // Broad, silky caustic fold / luminous inner sheen
      float ridgeNoise = snoise(pRot * 0.92 + r * 0.65 + vec2(t * 0.08, -t * 0.06));
      float ridge = pow(1.0 - clamp(abs(ridgeNoise), 0.0, 1.0), 2.2);

      // Smooth outer atmospheric dissolve into white
      float outerMask = 1.0 - smoothstep(0.42, 1.15, organicDist);
      // Extra soft safety fade near viewport edges so there is never a hard crop
      float edgeSafety = 1.0 - smoothstep(0.95, 1.40, length(p));
      float alpha = clamp(outerMask * edgeSafety, 0.0, 1.0);

      // Independent drifting color fields for purple, magenta, coral, and yellow
      float purpleField = snoise(pRot * 0.68 + q * 0.55 + vec2(-t * 0.07, t * 0.09) + vec2(3.1, 4.4));
      float coralField = snoise(pRot * 0.72 - r * 0.50 + vec2(t * 0.085, t * 0.055) + vec2(7.7, 2.1));

      // Palette adapted to light theme (high-key, luminous, saturated pigments)
      vec3 colYellowDeep = vec3(1.000, 0.835, 0.000); // #FFD500
      vec3 colYellowGlow = vec3(1.000, 0.925, 0.220); // #FFEC38
      vec3 colCoral      = vec3(1.000, 0.550, 0.440); // #FF8C70
      vec3 colMagenta    = vec3(0.970, 0.100, 0.555); // #F71A8E
      vec3 colPurple     = vec3(0.700, 0.180, 0.870); // #B32EDE

      // Outer aura blends smoothly between vibrant magenta and violet-purple
      float purpleMix = smoothstep(-0.25, 0.42, purpleField + 0.28 * sin(angle * 1.5 + t * 0.17));
      vec3 outerColor = mix(colMagenta, colPurple, purpleMix);

      // Warm coral/apricot glow on parts of the transition
      float coralMix = smoothstep(0.05, 0.55, coralField) * (1.0 - purpleMix * 0.6);
      outerColor = mix(outerColor, colCoral, coralMix * 0.55);

      // Large, soft luminous yellow center
      float coreDist = length(p + q * 0.18 + r * 0.06) - lobeWave * 0.65;
      float coreMask = 1.0 - smoothstep(0.22, 0.78, coreDist);

      // Smooth gradient: outer magenta/purple -> warm coral -> saturated yellow center
      vec3 midColor = mix(outerColor, colCoral, smoothstep(0.08, 0.46, coreMask));
      vec3 blobColor = mix(midColor, colYellowDeep, smoothstep(0.22, 0.72, coreMask));

      // Subtle silky luminous fold inside the yellow core
      blobColor = mix(blobColor, colYellowGlow, ridge * coreMask * 0.42);

      // Soft cloud-like bleed into white (on light bg) or pure pigment (on colored/transparent bg)
      float haloSoftness = smoothstep(0.0, 0.48, alpha);
      vec3 baseBlob = clamp(blobColor, 0.0, 1.0);
      vec3 finalColor = mix(baseBlob, mix(vec3(1.0), baseBlob, haloSoftness), u_halo_white);

      // Premultiplied alpha output so edges blend seamlessly over any background
      gl_FragColor = vec4(finalColor * alpha, alpha);
    }
  `;

  function compileShader(gl, type, source) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  function createProgram(gl, vertexSource, fragmentSource) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, vertexSource);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
    if (!vs || !fs) return null;

    const program = gl.createProgram();
    if (!program) return null;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return null;
    }
    return program;
  }

  function initWebGL(canvas, options = {}) {
    const gl = canvas.getContext('webgl', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'low-power',
    });

    if (!gl) return null;

    const program = createProgram(gl, VERTEX_SHADER_SOURCE, FRAGMENT_SHADER_SOURCE);
    if (!program) return null;

    const positionLocation = gl.getAttribLocation(program, 'a_position');
    const resolutionLocation = gl.getUniformLocation(program, 'u_resolution');
    const timeLocation = gl.getUniformLocation(program, 'u_time');
    const haloWhiteLocation = gl.getUniformLocation(program, 'u_halo_white');
    const isTransparentBg = new URLSearchParams(window.location.search).get('bg') === 'transparent';

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const maxDpr = options.maxDpr || 1.5;
    let width = 0;
    let height = 0;

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      const nextWidth = Math.max(1, Math.floor(rect.width * dpr));
      const nextHeight = Math.max(1, Math.floor(rect.height * dpr));
      if (nextWidth !== width || nextHeight !== height) {
        width = nextWidth;
        height = nextHeight;
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }
    }

    resize();

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let speed = reducedMotionQuery.matches ? 0.18 : (options.speed || 1.0);
    const onMotionChange = (e) => {
      speed = e.matches ? 0.18 : (options.speed || 1.0);
    };
    if (reducedMotionQuery.addEventListener) {
      reducedMotionQuery.addEventListener('change', onMotionChange);
    }

    let rafId = 0;
    let lastNow = performance.now();
    let elapsed = Math.random() * 100; // Start at a fresh organic phase

    gl.clearColor(0, 0, 0, 0);

    function render(now) {
      const dt = Math.min((now - lastNow) * 0.001, 0.05);
      lastNow = now;
      elapsed += dt * speed;

      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);

      gl.enableVertexAttribArray(positionLocation);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

      gl.uniform2f(resolutionLocation, width, height);
      gl.uniform1f(timeLocation, elapsed);
      gl.uniform1f(haloWhiteLocation, isTransparentBg ? 0.0 : 1.0);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
      rafId = requestAnimationFrame(render);
    }

    const resizeObserver = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(resize)
      : null;
    if (resizeObserver) {
      resizeObserver.observe(canvas);
    } else {
      window.addEventListener('resize', resize);
    }

    const onVisibilityChange = () => {
      if (document.hidden) {
        cancelAnimationFrame(rafId);
      } else {
        lastNow = performance.now();
        rafId = requestAnimationFrame(render);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      if (resizeObserver) resizeObserver.disconnect();
      else window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (reducedMotionQuery.removeEventListener) {
        reducedMotionQuery.removeEventListener('change', onMotionChange);
      }
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    };
  }

  // Graceful Canvas 2D fallback if WebGL is disabled/unavailable
  function initCanvas2DFallback(canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return () => {};

    let width = 0;
    let height = 0;
    let rafId = 0;
    let t = Math.random() * 50;
    let lastNow = performance.now();

    const blobs = [
      { color: 'rgba(175, 42, 220, 0.72)', rx: 0.24, ry: 0.20, fx: 0.41, fy: 0.37, r: 0.36, ox: -0.05, oy: -0.07 },
      { color: 'rgba(249, 22, 139, 0.78)', rx: 0.22, ry: 0.25, fx: 0.33, fy: 0.47, r: 0.35, ox: 0.06, oy: 0.05 },
      { color: 'rgba(255, 110, 107, 0.65)', rx: 0.19, ry: 0.21, fx: 0.53, fy: 0.29, r: 0.32, ox: 0.08, oy: -0.04 },
      { color: 'rgba(255, 214, 0, 0.94)', rx: 0.12, ry: 0.11, fx: 0.47, fy: 0.51, r: 0.29, ox: 0.0, oy: 0.0 },
      { color: 'rgba(255, 236, 46, 0.92)', rx: 0.09, ry: 0.10, fx: 0.61, fy: 0.43, r: 0.22, ox: 0.0, oy: 0.0 },
    ];

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = Math.max(1, Math.floor(rect.width * dpr));
      height = Math.max(1, Math.floor(rect.height * dpr));
      canvas.width = width;
      canvas.height = height;
    }

    resize();
    window.addEventListener('resize', resize);

    function render(now) {
      const dt = Math.min((now - lastNow) * 0.001, 0.05);
      lastNow = now;
      t += dt;

      const size = Math.min(width, height);
      const cx = width * 0.5;
      const cy = height * 0.5;

      ctx.clearRect(0, 0, width, height);
      ctx.save();
      ctx.filter = `blur(${Math.round(size * 0.085)}px)`;

      for (const b of blobs) {
        const x = cx + (b.ox + Math.sin(t * b.fx) * b.rx * 0.45) * size;
        const y = cy + (b.oy + Math.cos(t * b.fy) * b.ry * 0.45) * size;
        const radius = b.r * size;
        const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
        grad.addColorStop(0, b.color);
        grad.addColorStop(0.65, b.color);
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    }

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }

  function initYandexWaveBlob(canvas, options = {}) {
    if (!canvas) return () => {};
    return initWebGL(canvas, options) || initCanvas2DFallback(canvas);
  }

  window.initYandexWaveBlob = initYandexWaveBlob;

  // Auto-initialize when loaded as a standalone page / iframe
  const defaultCanvas = document.getElementById('yandex-wave-blob');
  if (defaultCanvas) {
    initYandexWaveBlob(defaultCanvas);
  }

  // Optional ?demo=1 preview to show the portrait over the blob
  const demoPortrait = document.getElementById('blob-demo-portrait');
  if (demoPortrait && new URLSearchParams(window.location.search).get('demo') === '1') {
    demoPortrait.hidden = false;
  }
})();
