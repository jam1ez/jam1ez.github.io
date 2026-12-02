// Robot viewer: a quiet, lo-fi wireframe of the robot that slowly turns.
// Each robot button has data-src pointing at a .glb. If the file is missing,
// a simple placeholder robot is shown instead.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";

// Look: tweak these to make the lines quieter or louder.
const EDGE_ANGLE = 40;      // only draw edges where faces meet at more than this many degrees
// Line colour comes from --wire in style.css (a solid grey; no transparency, so overlaps stay clean).

const viewer = document.querySelector(".viewer");
if (viewer) init(viewer);

function init(viewer) {
  const canvas = viewer.querySelector("canvas");
  const status = document.querySelector(".robot-status");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Antialiased at the screen's real resolution so thin lines stay crisp.
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 2000);

  const controls = new OrbitControls(camera, viewer);
  controls.enableDamping = true;
  controls.enableZoom = false;          // don't hijack page scrolling
  controls.enablePan = false;
  controls.autoRotate = !reduceMotion;
  controls.autoRotateSpeed = 1.0;

  // Edges in ink, faces filled with the page colour so hidden edges are covered.
  const css = (v) => getComputedStyle(document.body).getPropertyValue(v).trim() || "#111";
  const lineMat = new THREE.LineBasicMaterial({ color: css("--wire") });
  const fillMat = new THREE.MeshBasicMaterial({
    color: css("--bg"), polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
  });
  const recolor = () => { lineMat.color.set(css("--wire")); fillMat.color.set(css("--bg")); };
  addEventListener("themechange", recolor);       // fired by the light/dark toggle

  let robot = null, radius = 12;

  // ---------- Models ----------
  const draco = new DRACOLoader().setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.7/");
  const loader = new GLTFLoader().setDRACOLoader(draco);
  const cache = new Map();

  function placeholder() {
    // A rough VEX-style robot: drivetrain, six wheels, tower, arm, intake roller.
    const g = new THREE.Group();
    const m = new THREE.MeshBasicMaterial();
    const box = (w, h, d, x, y, z, r = 0) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      b.position.set(x, y, z); b.rotation.x = r; g.add(b);
    };
    const cyl = (r, len, x, y, z, seg = 24) => {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), m);
      c.rotation.z = Math.PI / 2; c.position.set(x, y, z); g.add(c);
    };
    box(1, 1.2, 15, -6, 2, 0); box(1, 1.2, 15, 6, 2, 0);
    box(13, 1, 1, 0, 2, -7); box(13, 1, 1, 0, 2, 7);
    for (const z of [-5.5, 0, 5.5]) { cyl(1.6, 0.9, -7.2, 1.6, z); cyl(1.6, 0.9, 7.2, 1.6, z); }
    box(3, 2, 3, -3.5, 3.4, -4); box(3, 2, 3, 3.5, 3.4, -4);
    box(4, 1, 6, 0, 3, 1); box(4, 0.6, 4, 0, 4.2, -4.5);
    box(1, 12, 1, -4, 8, -3); box(1, 12, 1, 4, 8, -3);
    box(1, 1, 12, -4, 13, 2, -0.35); box(1, 1, 12, 4, 13, 2, -0.35);
    cyl(1.1, 11, 0, 2.6, 8.6);
    return g;
  }

  function prepare(obj) {
    // Center at the origin, scale to ~20 units, and add the edge lines.
    const box = new THREE.Box3().setFromObject(obj);
    const size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
    const s = 20 / Math.max(size.x, size.y, size.z || 1);
    obj.scale.setScalar(s);
    obj.position.sub(center.multiplyScalar(s));
    const meshes = [];
    obj.traverse((m) => { if (m.isMesh) meshes.push(m); });
    for (const m of meshes) {
      m.material = fillMat;
      m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, EDGE_ANGLE), lineMat));
    }
    // Bounding sphere: whatever the rotation, the whole robot stays inside it.
    obj.updateMatrixWorld(true);
    const sphere = new THREE.Box3().setFromObject(obj).getBoundingSphere(new THREE.Sphere());
    return { obj, radius: sphere.radius };
  }

  async function load(src) {
    if (cache.has(src)) return cache.get(src);
    let obj, real = true;
    try { obj = (await loader.loadAsync(src)).scene; }
    catch { obj = placeholder(); real = false; }
    const entry = { ...prepare(obj), real };
    cache.set(src, entry);
    return entry;
  }

  async function show(btn) {
    document.querySelectorAll(".robot-tabs button").forEach((b) => b.setAttribute("aria-pressed", b === btn));
    status.textContent = "loading…";
    const entry = await load(btn.dataset.src);
    if (robot) scene.remove(robot);
    robot = entry.obj; radius = entry.radius;
    scene.add(robot);
    frame();
    status.textContent = entry.real ? btn.dataset.note || "" : `placeholder — add ${btn.dataset.src.split("/").pop()}`;
  }

  // ---------- Camera fit and sizing ----------
  function frame() {
    // Distance so the bounding sphere fits both vertically and horizontally, plus a margin.
    const vFov = THREE.MathUtils.degToRad(camera.fov);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
    // The sphere around the bounding box is roomy, so 0.9 still keeps every corner in frame.
    const dist = (radius / Math.sin(Math.min(vFov, hFov) / 2)) * 0.9;
    const dir = new THREE.Vector3(1, 0.55, 1.15).normalize();
    camera.position.copy(dir.multiplyScalar(dist));
    camera.near = dist / 100; camera.far = dist * 10;
    camera.updateProjectionMatrix();
    controls.target.set(0, 0, 0);
    controls.update();
  }

  function resize() {
    const w = viewer.clientWidth, h = viewer.clientHeight;
    camera.aspect = w / h;
    renderer.setSize(w, h, false);
    frame();
  }

  // ---------- Loop (only while visible) ----------
  let visible = false;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { rootMargin: "100px" }).observe(viewer);
  function loop() {
    requestAnimationFrame(loop);
    if (!visible || !robot) return;
    controls.update();
    renderer.render(scene, camera);
  }

  document.querySelectorAll(".robot-tabs button").forEach((b) => b.addEventListener("click", () => show(b)));
  addEventListener("resize", resize);
  resize();
  show(document.querySelector(".robot-tabs button"));
  requestAnimationFrame(loop);
}
