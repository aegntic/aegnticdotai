// The still is the rest pose, light map and non-WebGL fallback. Each construction
// uses its own 3D rails. Orthographic UV projection preserves the studio finish.
const profiles = {
  fold: () => import('./machine-fold.js'),
  parallax: () => import('./machine-parallax.js'),
  phase: () => import('./machine-phase.js'),
  tension: () => import('./machine-tension.js')
};
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = x => Math.max(0, Math.min(x, 1));
const smooth = t => t * t * (3 - 2 * t);

function sample(path, u) {
  const segments = path.length === 2 ? 1 : (path.length - 1) / 3;
  const index = Math.min(Math.floor(u * segments), segments - 1);
  const t = u * segments - index;
  const r = 1 - t;
  const [a,b,c,d] = path.slice(index * 3);
  if (!d) return a.map((v,k) => v * r + b[k] * t);
  return a.map((v,k) => v*r*r*r + 3*b[k]*r*r*t + 3*c[k]*r*t*t + d[k]*t*t*t);
}

// Independent grid coordinates keep tessellation diagonals out of the drawing.
function patch(data, {paths, grid, part}) {
  const start = data.position.length / 3;
  const cols = paths.every(p => p.length === 2) ? Math.max(1, grid[0]) : Math.max(42, grid[0] * 2);
  const rows = Math.max(3, grid[1]);
  for (let i = 0; i <= cols; i++) {
    const u = i / cols;
    const a = sample(paths[0],u);
    const b = sample(paths[1],u);
    for (let j = 0; j <= rows; j++) {
      const v = j / rows;
      const [x,y,z] = a.map((value,k) => value + (b[k] - value) * v);
      data.position.push(x - 768,512 - y,z);
      data.uv.push(x / 1536,1 - y / 1024);
      data.weave.push(u * grid[0],v * grid[1],grid[0],grid[1]);
      data.part.push(part);
      if (i === 0 || j === 0) continue;
      const q = start + i * (rows + 1) + j;
      data.faces.push(q-rows-2,q-1,q,q-rows-2,q,q-rows-1);
    }
  }
}

function geometry(T, build) {
  const data = {position: [], uv: [], weave: [], part: [], faces: []};
  build(face => patch(data,face));
  const model = new T.BufferGeometry();
  for (const [key, size] of Object.entries({position:3, uv:2, weave:4, part:1})) {
    model.setAttribute(key,new T.Float32BufferAttribute(data[key],size));
  }
  model.setIndex(data.faces);
  return model;
}

const varyings = `
  varying vec4 vWeave;
  varying float vPart;
  varying vec3 vPosition;
  uniform float progress;
  uniform float tilt;
  uniform float density;
`;

const vertex = `
  vWeave = weave;
  vPart = part;
  float lift = smoothstep(0.19,0.66,progress);
  float drift = smoothstep(0.41,1.0,progress);
  float angle = 2.4 * part + 0.4;
  vec3 apart = vec3(cos(angle), sin(angle), 1.4 * cos(angle * 0.7));
  // Keep the projected finish registered until the ribs start to separate.
  transformed.z *= .18 + .82 * smoothstep(.17,.58,progress);
  transformed += apart * (lift * 13.0 + drift * 108.0);
  vPosition = (modelViewMatrix * vec4(transformed,1.0)).xyz;
`;

// Reveal the rulings across each surface, then release individual spans.
// fwidth keeps the strokes legible through rotation and device scale changes.
const fragment = `
  vec2 uv = vMapUv;
  vec2 grid = vWeave.xy;
  vec2 px = max(fwidth(grid),vec2(0.0001));
  vec2 cell = abs(fract(grid - 0.5) - 0.5) / px;
  vec2 edge = min(grid,vWeave.zw - grid) / px;
  float border = 1.0 - smoothstep(0.0,1.32*density,min(edge.x,edge.y));
  float wire = 1.0 - smoothstep(0.0,0.94*density,min(cell.x,cell.y));
  float key = fract(sin(dot(floor(grid),vec2(41.32,17.61)) + vPart*3.7)*4391.23);
  float wave = 0.14 * uv.y + 0.07 * uv.x + 0.055 * sin(uv.x*8.0+vPart);
  float strip = smoothstep(0.18,0.36, progress - wave - key*0.035);
  float gone = smoothstep(0.55,0.79, progress - key*0.12 - 0.09*uv.x);
  vec3 base = diffuseColor.rgb;
  float paper = smoothstep(0.78,0.987,min(min(base.r,base.g),base.b));
  vec3 n = normalize(cross(dFdx(vPosition),dFdy(vPosition)));
  float reflection = pow(abs(dot(n,normalize(vec3(0.66 + tilt,0.49,0.79)))),12.0);
  base += reflection * min(0.085,abs(tilt)*0.4 + progress*0.28);
  float ink = max(border*.94,wire*.63);
  vec3 blueprint = mix(vec3(.022,.033,.045),vec3(.11,.14,.16),uv.y);
  float trace = strip * (0.025 + ink * 0.975);
  float metal = (1.0 - strip) * (1.0 - paper);
  float alpha = metal + trace;
  diffuseColor.rgb = (base*metal + blueprint*trace) / max(alpha,0.001);
  diffuseColor.a = alpha * (1.0 - gone);
  if (diffuseColor.a < 0.004) discard;
`;

function finish(T, image, uniforms) {
  const map = new T.CanvasTexture(image);
  map.colorSpace = T.SRGBColorSpace;
  const metal = new T.MeshBasicMaterial({map, side: T.DoubleSide, transparent: true});
  metal.forceSinglePass = true;
  metal.onBeforeCompile = shader => {
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader = varyings + 'attribute vec4 weave; attribute float part;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vertex);
    shader.fragmentShader = varyings +
      shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + fragment);
  };
  return metal;
}

function createScene(T, image, build) {
  const canvas = document.createElement('canvas');
  const options = {alpha: true, antialias: true, powerPreference: 'low-power'};
  const context = canvas.getContext('webgl2',options);
  if (!context || context.isContextLost()) return null;
  const renderer = new T.WebGLRenderer({canvas,context,...options});
  const camera = new T.OrthographicCamera(-864,864,576,-576,1,4000);
  camera.position.z = 2000;
  const scene = new T.Scene();
  const uniforms = {progress:{value:0}, tilt:{value:0}, density:{value:1}};
  const model = new T.Mesh(geometry(T,build),finish(T,image,uniforms));
  scene.add(model);
  canvas.setAttribute('aria-hidden','true');
  canvas.hidden = true;
  image.after(canvas);
  return {camera,scene,model,renderer,canvas,uniforms};
}

function render(view, motion) {
  const {camera,scene,model,renderer,uniforms} = view;
  const {progress,x,y,direction} = motion;
  const turn = smooth(clamp(progress / .32));
  const swing = smooth(clamp(progress / .67));
  const yaw = direction * (swing * .23 + .085 * progress) + x * .047;
  model.rotation.set(.115 * swing - y * .04,yaw,direction * (swing * -.041 - turn * .028) + x * .008);
  model.scale.setScalar(1 + turn * .04 + swing * .05);
  model.position.set(10 * x, -8 * y, 0);
  uniforms.progress.value = progress;
  uniforms.tilt.value = yaw;
  renderer.render(scene,camera);
}

function dimensions(view, image) {
  // The camera and canvas include 6.25% overscan on each side for the turn.
  const width = image.clientWidth * 1.125;
  if (!width) return;
  const pixels = Math.min(1950,Math.round(width * Math.min(2,devicePixelRatio)));
  view.uniforms.density.value = Math.max(.94, pixels / width);
  view.renderer.setSize(pixels,Math.round(pixels * 2 / 3),false);
}

function draw(state) {
  const {motion, image, view} = state;
  const reveal = smooth(clamp(motion.progress * 8 + (Math.abs(motion.x) + Math.abs(motion.y)) * 2));
  const active = motion.progress > .001 || Math.abs(motion.x) + Math.abs(motion.y) > .005;
  if (!active || motion.progress >= .999) {
    view.canvas.hidden = true;
    image.style.opacity = active ? '0' : '';
    return;
  }
  render(view,motion);
  if (state.failed) return;
  view.canvas.hidden = false;
  image.style.opacity = String(1 - reveal);
  view.canvas.style.opacity = String(.94 + .06 * reveal);
}

function frame(state, now) {
  state.pending = 0;
  if (!state.view || !state.visible || reduced.matches || state.failed) return;
  const {motion,target,stage} = state;
  const rect = stage.getBoundingClientRect();
  const span = Math.min(rect.height,innerHeight);
  target.progress = clamp((span - rect.bottom) / (span * .73));
  const blend = 1 - Math.exp(-Math.min(70,now - state.time) / 76);
  state.time = now;
  let settling = false;
  for (const key of ['progress','x','y']) {
    const diff = target[key] - motion[key];
    if (Math.abs(diff) > .0007) {
      motion[key] += diff * blend;
      settling = true;
    } else motion[key] = target[key];
  }
  draw(state);
  if (settling) state.wake();
}

function stop(state) {
  cancelAnimationFrame(state.pending);
  state.pending = 0;
  state.image.style.removeProperty('opacity');
  const view = state.view;
  if (!view) return;
  view.canvas.remove();
  view.model.geometry.dispose();
  view.model.material.map.dispose();
  view.model.material.dispose();
  view.renderer.dispose();
  state.view = null;
}

async function load(state) {
  if (state.loading || state.failed || state.view || reduced.matches || !state.visible) return;
  state.loading = true;
  const {image,name} = state;
  try {
    const [T, module] = await Promise.all([import('./three-0.186.1.min.js'), profiles[name](), image.decode()]);
    if (reduced.matches || !state.visible) return;
    const view = createScene(T,image,module[name]);
    if (!view) { state.failed = true; return; }
    state.view = view;
    view.canvas.addEventListener('webglcontextlost',() => { state.failed = true; stop(state); });
    view.renderer.debug.onShaderError = (gl, program, vs, fs) => {
      state.failed = true;
      console.warn('Using machine still',gl.getProgramInfoLog(program),gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs));
      queueMicrotask(() => stop(state));
    };
    dimensions(view,image);
    view.renderer.compile(view.scene,view.camera);
    state.wake();
  } catch (error) {
    state.failed = true;
    stop(state);
    console.warn('Using machine still',error);
  } finally {
    state.loading = false;
  }
}

function attach(host) {
  const image = host.querySelector('img');
  const name = image.getAttribute('src').split('/').pop().split('.')[0];
  const direction = name === 'fold' ? -1 : 1;
  const state = {
    image, name, stage: host.parentElement, time: 0,
    target: {x:0,y:0,progress:0}, motion: {x:0,y:0,progress:0,direction},
    wake() {
      if (state.visible && state.view && !state.pending && !reduced.matches) {
        state.pending = requestAnimationFrame(t => frame(state,t));
      }
    }
  };
  const observer = new IntersectionObserver(([entry]) => {
    state.visible = entry.isIntersecting;
    if (state.visible) { load(state); state.wake(); }
  }, {rootMargin: '160px'});
  observer.observe(state.stage);
  new ResizeObserver(() => {
    if (state.view) dimensions(state.view,image);
    state.wake();
  }).observe(image);
  new ResizeObserver(state.wake).observe(state.stage);
  window.addEventListener('resize',state.wake);
  const reset = () => { state.target.x = 0; state.target.y = 0; state.wake(); };
  state.stage.addEventListener('pointermove',event => {
    if (!state.view || event.pointerType === 'touch') return;
    const rect = state.stage.getBoundingClientRect();
    state.target.x = event.clientX / innerWidth - .5;
    state.target.y = (event.clientY - rect.top) / rect.height - .5;
    state.wake();
  });
  state.stage.addEventListener('pointerleave',reset);
  window.addEventListener('scroll',state.wake,{passive:true});
  reduced.addEventListener('change',() => {
    reset();
    if (reduced.matches) stop(state);
    else load(state);
  });
}

document.querySelectorAll('.machine-art,.ae-phase').forEach(attach);
