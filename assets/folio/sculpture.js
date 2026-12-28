(() => {
  const canvas = document.getElementById('sculpture');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const figure = canvas.closest('figure');
  const tau = 2 * Math.PI;
  const { sin, cos, hypot, min, max } = Math;
  const shapes = [
    {
      label: ['Trefoil', '三叶结'], count: 530, tilt: .18, turn: -.21, roll: -.45,
      path: t => [sin(t) + 2 * sin(2*t), cos(t) - 2 * cos(2*t), -1.12 * sin(3*t), .68 + .09*cos(3*t)]
    },
    {
      label: ['Ripple', '涟漪'], count: 340, tilt: .98, turn: -.21, roll: .34,
      path: t => [2.3*cos(t), 2.3*sin(t), 1.02*sin(3*t), .83 + .21*cos(3*t)]
    },
    {
      label: ['Orbit', '轨道'], count: 560, tilt: .66, turn: .28, roll: -.45,
      path: t => {
        const r = 2.15 + .83 * cos(5*t);
        return [r*cos(2*t), r*sin(2*t), 1.13*sin(5*t), .49];
      }
    }
  ];

  let current = 0, pitch = 0, yaw = 0, frame = 0;
  // Rotate a 3D centreline, then project each circular cross section onto the page.
  function draw() {
    frame = 0;
    const shape = shapes[current];
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const dpi = min(3, max(2, window.devicePixelRatio));
    const w = Math.round(width * dpi);
    const h = Math.round(height * dpi);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const a = shape.tilt + pitch, b = shape.turn + yaw, c = shape.roll;
    const n = Math.round(shape.count * min(1, max(.62, width/555)));
    const pts = [];
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < n; i++) {
      const [u, v, w, r] = shape.path(tau * i / n);
      const py = v*cos(a) - w*sin(a), pz = v*sin(a) + w*cos(a);
      const px = u*cos(b) + pz*sin(b);
      const x = px*cos(c) - py*sin(c), y = px*sin(c) + py*cos(c);
      const z = pz*cos(b) - u*sin(b);
      pts.push({x, y, z, r});
      x0 = min(x0, x-r); x1 = max(x1, x+r);
      y0 = min(y0, y-r); y1 = max(y1, y+r);
    }
    const scale = min(w/(x1-x0), h/(y1-y0)) * .973;
    ctx.resetTransform();
    ctx.clearRect(0, 0, w, h);
    ctx.setTransform(scale, 0, 0, scale, (w-scale*(x0+x1))/2, (h-scale*(y0+y1))/2);
    const rings = pts.map(({x,y,z,r}, i) => {
      const before = pts[(i+n-1)%n], after = pts[(i+1)%n];
      const dx = after.x - before.x, dy = after.y - before.y, dz = after.z - before.z;
      const angle = Math.atan2(dy, dx);
      const depth = dz/hypot(dx,dy,dz);
      return {x, y, z, r, angle, depth};
    });

    // Join camera-facing half-ellipses into short, opaque bands. Paint the
    // distant bands first so each crossing hides the lines underneath it.
    function arc({x,y,r,angle,depth}, reverse) {
      const start = reverse ? tau/4 : -tau/4;
      ctx.ellipse(x, y, max(.0001, r*Math.abs(depth)), r, angle, start, -start, (depth > 0) !== reverse);
    }
    const ordered = rings.map((p, i) => i).sort((i, j) => rings[i].z - rings[j].z);
    ctx.lineWidth = max(.017, .76*dpi/scale);
    for (const i of ordered) {
      const item = rings[i], next = rings[(i+1)%n];
      const {x,y,r,angle} = item;
      const dx = r * sin(angle), dy = r * cos(angle);
      const paper = ctx.createLinearGradient(x+dx, y-dy, x-dx, y+dy);
      paper.addColorStop(0, '#547afb');
      paper.addColorStop(.15, '#d8e4ff');
      paper.addColorStop(.48, '#f9f9f6');
      paper.addColorStop(.8, '#e6edff');
      paper.addColorStop(1, '#91adff');
      ctx.fillStyle = paper;
      ctx.beginPath();
      arc(item, false);
      arc(next, true);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      arc(item.depth > 0 ? item : next, false);
      ctx.strokeStyle = '#193de4';
      ctx.stroke();
    }
  }
  function requestDraw() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function label() {
    const zh = document.documentElement.lang === 'zh-CN';
    const name = shapes[current].label[zh ? 1 : 0];
    figure.querySelector('.figure-id').textContent = (zh ? '图 ' : 'Fig. ') + '0' + (current + 1);
    figure.querySelector('.figure-name').textContent = name;
    figure.querySelector('.prev').setAttribute('aria-label', zh ? '上一个图形' : 'Previous shape');
    figure.querySelector('.next').setAttribute('aria-label', zh ? '下一个图形' : 'Next shape');
    canvas.setAttribute('aria-label', zh ? name + '，拖动旋转' : name + ' in blue ink. Drag to rotate.');
  }
  function change(delta) {
    current = (current + delta + shapes.length) % shapes.length;
    pitch = yaw = 0;
    label();
    draw();
    if (canvas.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      canvas.animate([{opacity: .3, transform: 'scale(.96)'}, {opacity: 1, transform: 'scale(1)'}], {duration: 360, easing: 'ease-out'});
    }
  }
  figure.querySelector('.prev').addEventListener('click', () => change(-1));
  figure.querySelector('.next').addEventListener('click', () => change(1));
  document.addEventListener('folio:language', label);
  let drag;
  canvas.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = {x:e.clientX, y:e.clientY, pitch, yaw, id:e.pointerId};
  });
  canvas.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId) return;
    yaw = drag.yaw + (e.clientX - drag.x) * 4 / canvas.clientWidth;
    pitch = drag.pitch - (e.clientY - drag.y) * 4 / canvas.clientWidth;
    requestDraw();
  });
  canvas.addEventListener('lostpointercapture', () => { drag = null; });
  canvas.tabIndex = 0;
  canvas.addEventListener('keydown', e => {
    const keys = {ArrowLeft:[-.15,0], ArrowRight:[.15,0], ArrowUp:[0,.15], ArrowDown:[0,-.15], Home:[-yaw,-pitch]};
    if (!Object.hasOwn(keys, e.key)) return;
    e.preventDefault();
    const [x,y] = keys[e.key];
    yaw += x; pitch += y;
    requestDraw();
  });
  figure.querySelector('figcaption').hidden = false;
  label();
  draw();
  new ResizeObserver(requestDraw).observe(canvas);
})();
