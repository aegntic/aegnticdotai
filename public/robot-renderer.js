// Both renderers use the same orthographic Three.js scene, joints and textures.
// The software path projects the front of each housing and its optical elements.
function paintOptic(ctx, node) {
  const {radius, tube} = node.geometry.parameters;
  const color = '#' + node.material.color.getHexString();
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  if (tube) {
    ctx.lineWidth = 2 * tube;
    ctx.strokeStyle = color;
    ctx.stroke();
    return;
  }
  const glass = ctx.createRadialGradient(-radius*.32, -radius*.45, 0, 0, 0, radius);
  glass.addColorStop(0, node.material.opacity < 1 ? '#d3efff' : '#546370');
  glass.addColorStop(.36, color);
  glass.addColorStop(1, '#08131d');
  ctx.fillStyle = glass;
  ctx.fill();
}

function project(ctx, node, sx, sy) {
  const e = node.matrixWorld.elements;
  const texture = node.material.map?.image;
  const vertices = node.geometry.attributes.position;
  const depth = texture && !node.isSprite ? vertices.getZ(Math.floor(vertices.count/2)) : 0;
  // Source canvases have a downward Y axis. The Three.js camera looks down -Z.
  ctx.setTransform(sx*e[0], -sy*e[1], -sx*e[4], sy*e[5],
    sx*(e[12]+depth*e[8]), -sy*(e[13]+depth*e[9]));
  ctx.globalAlpha = node.material.opacity;
  ctx.globalCompositeOperation = node.isSprite ? 'lighter' : 'source-over';
  if (!texture) return paintOptic(ctx, node);
  const {width, height} = node.isSprite ? {width:1,height:1} : node.geometry.parameters;
  ctx.drawImage(texture, -width/2, -height/2, width, height);
}

function softwareRenderer() {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas rendering unavailable');
  return {
    domElement: canvas,
    setSize(width, height) {
      canvas.width = width;
      canvas.height = height;
    },
    render(scene, camera) {
      ctx.resetTransform();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      scene.updateMatrixWorld(true);
      const layers = [];
      scene.traverseVisible(node => {
        if ((node.isMesh || node.isSprite) && node.material.visible) layers.push(node);
      });
      layers.sort((a,b) => a.renderOrder - b.renderOrder);
      const sx = canvas.width / camera.right, sy = canvas.height / -camera.bottom;
      for (const node of layers) project(ctx, node, sx, sy);
    },
    dispose() {
      canvas.width = canvas.height = 0;
    }
  };
}

export function createRobotRenderer(T, software = false) {
  if (!software && window.WebGL2RenderingContext) {
    try {
      const canvas = document.createElement('canvas');
      const options = {alpha:true, antialias:true, powerPreference:'low-power'};
      const context = canvas.getContext('webgl2', options);
      if (context && !context.isContextLost()) {
        return new T.WebGLRenderer({canvas, context, ...options});
      }
    } catch (error) {
      console.warn('Switching robot rendering to Canvas', error);
    }
  }
  return softwareRenderer();
}
