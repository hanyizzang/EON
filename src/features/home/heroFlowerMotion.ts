import { flowerLayerMasks, flowerLayers } from "./heroFlowerLayers";

const vertexSource = `
  attribute vec2 corner;
  uniform vec4 region;
  uniform vec2 artworkSize;
  varying vec2 pixel;

  void main() {
    pixel = region.xy + corner * region.zw;
    vec2 point = pixel / artworkSize;
    gl_Position = vec4(point.x * 2.0 - 1.0, 1.0 - point.y * 2.0, 0.0, 1.0);
  }
`;

const fragmentSource = `
  precision highp float;

  uniform sampler2D original;
  uniform sampler2D masks;
  uniform vec2 artworkSize;
  uniform vec2 atlasSize;
  uniform vec4 region;
  uniform vec4 mask;
  uniform vec2 root;
  uniform vec2 tip;
  uniform vec2 motion;
  uniform float petal;

  varying vec2 pixel;

  float layerCoverage(vec2 position) {
    vec2 local = (position - region.xy) / region.zw;
    if (any(lessThan(local, vec2(0.0))) || any(greaterThan(local, vec2(1.0)))) return 0.0;
    return texture2D(masks, (mask.xy + local * mask.zw) / atlasSize).r;
  }

  void main() {
    // Flex increases toward the tip. The root remains at its original pixel.
    vec2 axis = tip - root;
    float flex = clamp(dot(pixel - root, axis) / dot(axis, axis), 0.0, 1.0);
    vec2 source = pixel - motion * flex * flex;
    float fixedCoverage = layerCoverage(pixel);
    float movedCoverage = layerCoverage(source);
    vec3 color = texture2D(original, source / artworkSize).rgb;

    // Use shared coverage at overlaps. On a petal silhouette against the dark background,
    // also replace the old edge so it doesn't show through the moved one.
    vec3 rest = texture2D(original, pixel / artworkSize).rgb;
    float darker = min(max(rest.r, max(rest.g, rest.b)), max(color.r, max(color.g, color.b)));
    float silhouette = petal * (1.0 - smoothstep(0.10, 0.30, darker));
    float edgeCoverage = smoothstep(0.06, 0.62, max(fixedCoverage, movedCoverage));
    float alpha = mix(min(fixedCoverage, movedCoverage), edgeCoverage, silhouette);
    gl_FragColor = vec4(color * alpha, alpha);
  }
`;

function compileShader(gl: WebGLRenderingContext, kind: number, source: string) {
  const shader = gl.createShader(kind);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  gl.deleteShader(shader);
  return null;
}

function uploadTexture(gl: WebGLRenderingContext, unit: number, texture: WebGLTexture, image: HTMLImageElement) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
  return gl.getError() === gl.NO_ERROR;
}

export function createHeroFlowerMotion(canvas: HTMLCanvasElement, image: HTMLImageElement) {
  if (image.naturalWidth !== 1122 || image.naturalHeight !== 1402) return null;

  const gl = canvas.getContext("webgl", { alpha: true, antialias: false, depth: false });
  if (!gl) return null;

  const vertex = compileShader(gl, gl.VERTEX_SHADER, vertexSource);
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
  const program = gl.createProgram();
  const originalTexture = gl.createTexture();
  const maskTexture = gl.createTexture();
  const quad = gl.createBuffer();
  const deleteResources = () => {
    gl.deleteProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    gl.deleteTexture(originalTexture);
    gl.deleteTexture(maskTexture);
    gl.deleteBuffer(quad);
  };

  if (!vertex || !fragment || !program || !originalTexture || !maskTexture || !quad) {
    deleteResources();
    return null;
  }

  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    deleteResources();
    return null;
  }

  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clearColor(0, 0, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, "corner");
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(corner);

  gl.uniform1i(gl.getUniformLocation(program, "original"), 0);
  gl.uniform1i(gl.getUniformLocation(program, "masks"), 1);
  gl.uniform2f(gl.getUniformLocation(program, "artworkSize"), canvas.width, canvas.height);
  gl.uniform2f(gl.getUniformLocation(program, "atlasSize"), flowerLayerMasks.width, flowerLayerMasks.height);
  if (!uploadTexture(gl, 0, originalTexture, image)) {
    deleteResources();
    return null;
  }

  const region = gl.getUniformLocation(program, "region");
  const mask = gl.getUniformLocation(program, "mask");
  const root = gl.getUniformLocation(program, "root");
  const tip = gl.getUniformLocation(program, "tip");
  const motion = gl.getUniformLocation(program, "motion");
  const petal = gl.getUniformLocation(program, "petal");

  let frame: number | null = null;
  let lastFrame: number | null = null;
  let seconds = 0;
  let active = false;
  let ready = false;

  const draw = (now: number) => {
    // Keep the native pixel coordinates while limiting draws to 30 fps.
    if (lastFrame === null || now - lastFrame >= 30) {
      if (lastFrame !== null) seconds += Math.min(now - lastFrame, 80) / 1000;
      lastFrame = now;
      gl.clear(gl.COLOR_BUFFER_BIT);

      for (const [index, layer] of flowerLayers.entries()) {
        const phase = Math.max(0, seconds - layer.delay);
        const strength = Math.min(1, phase / 0.75);
        const wind = Math.sin(phase * 1.08);
        const flutter = Math.sin(phase * 1.62 + index * 0.55);
        const bend = layer.strength * strength * (wind * 0.77 + flutter * 0.23);
        const dx = layer.tip[0] - layer.root[0];
        const dy = layer.tip[1] - layer.root[1];
        const length = Math.hypot(dx, dy);

        gl.uniform4f(region, ...layer.region);
        gl.uniform4f(mask, ...layer.mask);
        gl.uniform2f(root, ...layer.root);
        gl.uniform2f(tip, ...layer.tip);
        gl.uniform1f(petal, layer.name.startsWith("petal_") ? 1 : 0);
        gl.uniform2f(motion, (-dy * bend) / length, (dx * bend) / length);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      canvas.setAttribute("data-flower-ready", "");
    }
    frame = requestAnimationFrame(draw);
  };

  const pause = () => {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    lastFrame = null;
  };

  const play = () => {
    if (active && ready && frame === null && !gl.isContextLost()) frame = requestAnimationFrame(draw);
  };

  const onContextLost = () => {
    pause();
    canvas.removeAttribute("data-flower-ready");
  };
  canvas.addEventListener("webglcontextlost", onContextLost);

  const atlas = new Image();
  atlas.onload = () => {
    if (gl.isContextLost()) return;
    ready = uploadTexture(gl, 1, maskTexture, atlas);
    play();
  };
  atlas.src = "/eon-home/hero-flower-layer-masks.png";

  return {
    setActive(value: boolean) {
      active = value;
      if (active) play();
      else pause();
    },
    dispose() {
      atlas.onload = null;
      onContextLost();
      canvas.removeEventListener("webglcontextlost", onContextLost);
      deleteResources();
    },
  };
}
