import * as T from './three-0.186.1.min.js';
import { rigs } from './robot-rigs.js';
import { createRobotRenderer } from './robot-renderer.js';

function surface(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d');
}

function material(canvas) {
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({ map, transparent: true, side: T.DoubleSide, depthWrite: false });
}

// Pattern the original metal finish onto a curved housing in orthographic projection.
// A broad front and rounded shoulders keep the lens plane nearly rigid when it turns.
function housing(w, h, depth) {
  const geometry = new T.PlaneGeometry(w, h, 32, 24);
  const vertices = geometry.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const u = vertices.getX(i) * 2 / w;
    const v = vertices.getY(i) * 2 / h;
    vertices.setZ(i, depth * Math.pow(Math.max(0, 1 - u ** 4 - v ** 4), .4));
  }
  geometry.computeVertexNormals();
  return geometry;
}

// Remove the studio backdrop from moving parts, including the clipped fringe.
function keyPaper(ctx) {
  const pixels = ctx.getImageData(0,0,ctx.canvas.width,ctx.canvas.height);
  const data = pixels.data;
  for (let i=0; i<data.length; i+=4) {
    const white = Math.min(data[i],data[i+1],data[i+2]);
    if (white > 227) data[i+3] *= Math.max(0,(244-white)/17);
  }
  ctx.putImageData(pixels,0,0);
}

function bearing(part) {
  const size = part.depth;
  const joint = new T.Mesh(new T.SphereGeometry(1,24,16),
    new T.MeshStandardMaterial({color:0x18212c,metalness:.65,roughness:.3,transparent:true}));
  joint.scale.set(size*.68,size*.45,size*.34);
  joint.position.set(part.pivot[0],-part.pivot[1],1);
  joint.renderOrder = 1;
  return joint;
}

function cutPart(base, image, part, scale, paper) {
  const { outline, pivot: [px, py], depth } = part;
  const xs = outline.filter((_,i) => i % 2 === 0);
  const ys = outline.filter((_,i) => i % 2);
  const x = Math.min(...xs), y = Math.min(...ys);
  const w = Math.max(...xs) - x, h = Math.max(...ys) - y;
  const patch = surface(w * scale, h * scale);
  const mask = new Path2D();
  for (let i = 0; i < outline.length; i += 2) mask.lineTo(outline[i], outline[i+1]);
  mask.closePath();
  patch.setTransform(scale,0,0,scale,-x*scale,-y*scale);
  patch.clip(mask);
  patch.drawImage(image,0,0,image.naturalWidth/scale,image.naturalHeight/scale);
  base.save();
  base.clip(mask);
  if (paper) {
    keyPaper(patch);
    base.fillStyle = paper;
    base.fillRect(x,y,w,h);
  } else base.clearRect(x,y,w,h);
  base.restore();
  const joint = new T.Group();
  joint.position.set(px,-py,2);
  const shell = new T.Mesh(housing(w,h,depth), material(patch.canvas));
  shell.position.set(x+w/2-px,py-y-h/2,0);
  shell.renderOrder = 2;
  joint.add(shell);
  return joint;
}

function glow(parent,x,y,z,size) {
  const ctx = surface(64,64);
  const fade = ctx.createRadialGradient(32,32,0,32,32,32);
  fade.addColorStop(0,'#d6faff');
  fade.addColorStop(.28,'#38caffaa');
  fade.addColorStop(1,'#0070ff00');
  ctx.fillStyle = fade;
  ctx.fillRect(0,0,64,64);
  const sprite = new T.Sprite(new T.SpriteMaterial({
    map: new T.CanvasTexture(ctx.canvas), blending: T.AdditiveBlending, depthWrite: false
  }));
  sprite.scale.set(size*2,size*2,1);
  sprite.position.set(x,y,z);
  sprite.renderOrder = 7;
  parent.add(sprite);
  return sprite;
}

function optic(head,{eye:[x,y,w,h],pivot,depth}) {
  const lens = new T.Group();
  lens.position.set(x-pivot[0],pivot[1]-y,depth+1);
  lens.scale.set(w,h,w);
  head.add(lens);
  const bezel = new T.Mesh(new T.TorusGeometry(.79,.035,10,48),
    new T.MeshStandardMaterial({color:0x486073,metalness:.58,roughness:.23,transparent:true,opacity:.65}));
  bezel.renderOrder = 3;
  const glass = new T.Mesh(new T.SphereGeometry(.75,32,20),
    new T.MeshStandardMaterial({color:0x123f59,roughness:.21,transparent:true,opacity:.3,depthWrite:false}));
  glass.scale.z = .38;
  glass.renderOrder = 5;
  const iris = new T.Mesh(new T.TorusGeometry(.46,.023,8,40),
    new T.MeshBasicMaterial({color:0x65dcff,transparent:true,opacity:.35}));
  iris.renderOrder = 4;
  iris.position.z = .04;
  lens.add(bezel,glass,iris);
  const shine = glow(lens,0,0,.32,.52);
  return { lens, iris, shine };
}

function makeModel(image,rig) {
  const {width, heads, limbs=[], lights=[]} = rig;
  const scale = image.naturalWidth/width;
  const height = image.naturalHeight/scale;
  const base = surface(image.naturalWidth,image.naturalHeight);
  base.scale(scale,scale);
  base.drawImage(image,0,0,width,height);
  const paper = rig.transparent || rig.mirrored ? null : 'rgb('+base.getImageData(0,0,1,1).data.slice(0,3).join(',')+')';
  const model = new T.Group();
  const attach = part => {
    const node = cutPart(base,image,part,scale,paper);
    if (part !== rig.ring) model.add(bearing(part));
    model.add(node);
    return node;
  };
  const faces = heads.map(part => {
    const head = attach(part);
    return {head, ...optic(head,part)};
  });
  const arms = limbs.map(attach);
  const ring = rig.ring && attach(rig.ring);
  if (ring) {
    const rim = new T.Mesh(new T.TorusGeometry(34,4.9,14,64),
      new T.MeshStandardMaterial({color:0x697988,metalness:.64,roughness:.29,transparent:true}));
    rim.scale.x = .91;
    rim.renderOrder = 1;
    ring.add(rim);
  }
  const signals = lights.map(([x,y,size]) => glow(model,x,-y,4,size));
  rig.assemble?.(model,arms,signals);
  const torso = rig.mirrored ? housing(width,height,52) : new T.PlaneGeometry(width,height);
  const body = new T.Mesh(torso,material(base.canvas));
  body.position.set(width/2,-height/2,0);
  model.add(body);
  return {model,body,faces,arms,ring,signals,height};
}

function stage(image,rig) {
  const parts = makeModel(image,rig);
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(0,rig.width,0,-parts.height,1,1500);
  camera.position.z = 700;
  const light = new T.DirectionalLight(0xf4fcff,3);
  light.position.set(-2,4,4);
  scene.add(parts.model,light,new T.AmbientLight(0x9ad4ff,.8));
  return {...parts,scene,camera,light};
}

function pose(parts,rig,x,y,age) {
  if (rig.pose) return rig.pose(parts,rig,x,y,age);
  const kick = Math.sin(Math.min(1,age/650)*Math.PI)**2;
  const bounce = Math.sin(Math.min(1,age/790)*Math.PI*2)*Math.exp(-age/410);
  const strength = rig.mirrored ? 1 : .73;
  parts.light.position.set(-2+3*x,4-2*y,4);
  parts.model.position.y = rig.floating ? 10*kick-3*y : 0;
  if (rig.mirrored) parts.body.rotation.set(.035*y,.045*x,0);
  parts.faces.forEach(({head,lens,iris,shine},i) => {
    const t = Math.max(0,age-i*68);
    const nod = Math.sin(Math.min(1,t/520)*Math.PI)**2;
    head.rotation.set(strength*(.105*y+.13*nod),strength*.14*x,-.052*x+.045*nod);
    lens.rotation.set(y*.17,x*.25,0);
    iris.position.set(.13*x,-.1*y,.04);
    iris.scale.setScalar(1-.64*nod);
    iris.material.opacity = .26+.72*nod;
    shine.position.set(-.14+.32*x,.2-.28*y,.32);
    shine.material.opacity = .46+.52*nod;
  });
  parts.arms.forEach((arm,i) => {
    const sign = i%2 ? 1 : -1;
    arm.rotation.set(.075*y+.12*bounce,.06*x,sign*(.025*y+.09*kick)-.022*x);
  });
  if(parts.ring) {
    parts.ring.rotation.set(.17*y,.42*x+2*Math.PI*(.5-.5*Math.cos(Math.PI*Math.min(age/930,1))),-.11*x);
    parts.ring.position.y = -rig.ring.pivot[1]+16*kick+3*y;
  }
  parts.signals.forEach((s,i) => {
    s.material.opacity = .13+.8*Math.sin(Math.PI*Math.min(1,Math.max(0,age-i*90)/530));
  });
}

// Only visible artwork leases a renderer. No GPU readback or idle render loop.
function mount(image,rig,name,wake) {
  const art = image.parentElement;
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none';
  if (rig.mirrored) canvas.style.transform = 'scaleX(-1)';
  const button = document.createElement('button');
  button.type = 'button';
  button.setAttribute('aria-label',name === 'contact' ? 'Move the robotic arm' : 'Animate the '+name+' robot');
  button.style.cssText = 'position:absolute;pointer-events:auto;cursor:pointer;background:none;border:0;padding:0;border-radius:22%';
  const react = () => {
    if (performance.now()-state.start < 100) return;
    state.start = performance.now();
    wake();
  };
  button.onclick = react;
  art.closest('section').addEventListener('click',event=>{
    if (event.target.closest('a[href],summary') && !button.hidden) react();
  },true);
  art.append(canvas,button);
  const state = {image,rig,canvas,button,start:-Infinity,x:0,y:0,visible:false};
  return state;
}

function fit(state) {
  const {image,canvas,button,rig} = state;
  const style = getComputedStyle(image);
  const [horizontal,vertical] = style.objectPosition.split(' ').map(parseFloat);
  const scale = Math.min(image.clientWidth/image.naturalWidth,image.clientHeight/image.naturalHeight);
  const w = image.naturalWidth*scale, h = image.naturalHeight*scale;
  const left = (image.clientWidth-w)*horizontal/100;
  const top = (image.clientHeight-h)*vertical/100;
  canvas.style.objectPosition = style.objectPosition;
  const ratio = Math.min(2,Math.max(1.25,devicePixelRatio),1536/Math.max(w,h));
  state.width = Math.max(1,Math.round(w*ratio));
  state.height = Math.max(1,Math.round(h*ratio));
  const [x,y,width,height] = rig.focus;
  const unit = w/rig.width;
  Object.assign(button.style,{
    left: (rig.mirrored ? image.clientWidth-left-(x+width)*unit : left+x*unit)+'px',
    top: top+y*unit+'px',width: width*unit+'px',height: height*unit+'px'
  });
}

function draw(renderer,state,pointer,now,delta) {
  const {image,rig,button,width,height} = state;
  const rect = button.getBoundingClientRect();
  const midY = rect.top+rect.height/2;
  const targetY = pointer?.y ?? innerHeight/2;
  const tx = pointer ? Math.tanh((pointer.x-rect.left-rect.width/2)/200)*(rig.mirrored?-1:1) : 0;
  const ty = Math.tanh((targetY-midY)/260);
  const ease = 1-Math.exp(-delta/97);
  state.x += (tx-state.x)*ease;
  state.y += (ty-state.y)*ease;
  const age = Math.max(0,now-state.start);
  const parts = state.parts ??= stage(image,rig);
  pose(parts,rig,state.x,state.y,age);
  if (renderer.domElement.width !== width || renderer.domElement.height !== height)
    renderer.setSize(width,height,false);
  renderer.render(parts.scene,parts.camera);
  image.style.opacity = '0';
  return age < 960 || Math.abs(tx-state.x)+Math.abs(ty-state.y)>.002;
}

function lease(state,pool,wake) {
  const cached = state.software ? null : pool.pop();
  if (cached?.getContext?.().isContextLost()) {
    cached.dispose();
    state.software = true;
  }
  const renderer = state.software ? createRobotRenderer(T,true) : cached ?? createRobotRenderer(T);
  const canvas = renderer.domElement;
  canvas.style.cssText = state.canvas.style.cssText;
  canvas.setAttribute('aria-hidden','true');
  state.canvas.replaceWith(canvas);
  state.canvas = canvas;
  state.renderer = renderer;
  const controller = new AbortController();
  state.controller = controller;
  canvas.addEventListener('webglcontextlost',()=>{
    state.software = true;
    release(state,pool,true);
    wake();
  },{signal:controller.signal});
}

function release(state,pool,discard = false) {
  state.image.style.removeProperty('opacity');
  state.button.hidden = true;
  if (!state.renderer) return;
  state.controller.abort();
  const placeholder = document.createElement('canvas');
  placeholder.style.cssText = state.canvas.style.cssText;
  state.canvas.replaceWith(placeholder);
  state.canvas = placeholder;
  if (!discard && !state.software) pool.push(state.renderer);
  else state.renderer.dispose();
  state.renderer = null;
}

export function startRobots(motion) {
  const states = new Map(), pool = [];
  let pointer, request, previous = 0;
  function wake() {
    if (!request && !motion.matches && !document.hidden) request = requestAnimationFrame(tick);
  }
  function tick(now) {
    request = 0;
    if (motion.matches) return;
    const delta = Math.min(42,now-previous);
    previous = now;
    for (const state of states.values()) {
      if (!state.visible || state.failed) continue;
      try {
        if (!state.renderer) lease(state,pool,wake);
        state.button.hidden = false;
        if (draw(state.renderer,state,pointer,now,delta)) wake();
      } catch (error) {
        const retry = !!state.renderer?.isWebGLRenderer;
        release(state,pool,true);
        if (retry) {
          state.software = true;
          wake();
        } else {
          state.failed = true;
          console.warn('Using static robot artwork',error);
        }
      }
    }
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const state = states.get(entry.target);
      state.visible = entry.isIntersecting;
      if (state.visible && state.start === -Infinity) state.start = performance.now();
      if (!state.visible) release(state,pool);
    }
    wake();
  });
  const resize = new ResizeObserver(entries => {
    for (const entry of entries) fit(states.get(entry.target));
    wake();
  });
  for (const image of document.querySelectorAll('.world-art img,.contact-arm img')) {
    const name = image.src.split('/').pop().split('.')[0].replace('-mascot-v2','')
      .replace('cta-float','hero').replace('cta-reach-arm','contact');
    const rig = rigs[name === 'systems' ? 'manifesto' : name];
    if (!rig) continue;
    const ready = () => {
      const state = mount(image,rig,name,wake);
      states.set(image,state);
      fit(state);
      observer.observe(image);
      resize.observe(image);
      state.button.hidden = true;
    };
    if (image.complete && image.naturalWidth) ready();
    else image.addEventListener('load',ready,{once:true});
  }
  motion.addEventListener('change',()=>{
    if (motion.matches) for (const state of states.values()) release(state,pool);
    else wake();
  });
  document.addEventListener('visibilitychange',wake);
  document.addEventListener('pointermove',event=>{
    if(event.pointerType==='touch') return;
    pointer = {x:event.clientX,y:event.clientY};
    wake();
  },{passive:true});
  document.documentElement.addEventListener('pointerleave',()=>{pointer=null;wake()});
  window.addEventListener('scroll',wake,{passive:true});
}
