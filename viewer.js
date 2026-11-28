/* =========================================================
   Interactive 3D Model Viewer (Three.js r160)
   - 360° orbit, zoom, pan, standard views, reset, auto-rotate
   - Upload GLB / GLTF (+bin/textures) / OBJ (+MTL) / STL files
   - Auto-loads assets/models/robot.(glb|gltf|obj|stl) if present
   - Falls back to a representative (not-to-scale) demo robot
   Loaded as a classic script using dynamic import() so it also
   works when index.html is opened directly from disk.
   ========================================================= */
(async function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const stage = $("viewerStage");
  const canvas = $("viewerCanvas");
  const loading = $("viewerLoading");
  const loadingText = $("viewerLoadingText");
  const infoName = $("infoName");
  const infoStats = $("infoStats");
  const toast = (msg) => (window.siteToast ? window.siteToast(msg) : console.log(msg));

  function setLoading(on, message) {
    loading.classList.toggle("hidden", !on);
    if (message) {
      loadingText.textContent = message;
    }
  }

  let THREE;
  let OrbitControls;
  let GLTFLoader;
  let OBJLoader;
  let MTLLoader;
  let STLLoader;
  let RoomEnvironment;
  try {
    THREE = await import("three");
    ({ OrbitControls } = await import("three/addons/controls/OrbitControls.js"));
    ({ GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js"));
    ({ OBJLoader } = await import("three/addons/loaders/OBJLoader.js"));
    ({ MTLLoader } = await import("three/addons/loaders/MTLLoader.js"));
    ({ STLLoader } = await import("three/addons/loaders/STLLoader.js"));
    ({ RoomEnvironment } = await import("three/addons/environments/RoomEnvironment.js"));
  } catch (err) {
    console.error(err);
    setLoading(true, "The 3D engine (Three.js) could not be loaded. Please check your internet connection and reload the page.");
    loading.querySelector(".spinner").style.display = "none";
    return;
  }

  /* ---------------- Renderer, scene, camera ---------------- */
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(40, 1, 0.01, 200);
  camera.position.set(3, 2.4, 3.4);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.screenSpacePanning = true;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 1.6;
  controls.minDistance = 0.3;
  controls.maxDistance = 30;
  controls.keyPanSpeed = 14;
  canvas.tabIndex = 0;
  controls.listenToKeyEvents(canvas);

  scene.add(new THREE.HemisphereLight(0xcfe3ff, 0x0b1a33, 0.6));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(3, 6, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -3;
  sun.shadow.camera.right = 3;
  sun.shadow.camera.top = 3;
  sun.shadow.camera.bottom = -3;
  sun.shadow.bias = -0.0005;
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0x38bdf8, 0.9);
  rim.position.set(-4, 3, -4);
  scene.add(rim);

  const grid = new THREE.GridHelper(10, 50, 0x2f7cf6, 0x1e3a66);
  grid.material.transparent = true;
  grid.material.opacity = 0.55;
  scene.add(grid);
  const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.ShadowMaterial({ opacity: 0.35 }));
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.0005;
  shadowPlane.receiveShadow = true;
  scene.add(shadowPlane);

  // pivot = normalised placement; content = the actual model
  const pivot = new THREE.Group();
  scene.add(pivot);
  let content = null;
  let wireframe = false;
  let fitDistance = 5;
  let fitTarget = new THREE.Vector3(0, 0.5, 0);
  let originalSize = new THREE.Vector3();
  let currentName = "";
  let isDemo = false;

  /* ---------------- Resize & render loop ---------------- */
  function resize() {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (!w || !h) {
      return;
    }
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(stage);
  resize();

  let tween = null;
  let visible = true;
  new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
  }).observe(stage);

  function animate(time) {
    requestAnimationFrame(animate);
    if (!visible && !document.fullscreenElement) {
      return;
    }
    if (tween) {
      const t = Math.min(1, (time - tween.start) / tween.duration);
      const k = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      camera.position.lerpVectors(tween.fromPos, tween.toPos, k);
      controls.target.lerpVectors(tween.fromTarget, tween.toTarget, k);
      if (t >= 1) {
        tween = null;
      }
    }
    controls.update();
    renderer.render(scene, camera);
  }
  requestAnimationFrame(animate);

  function flyTo(position, target, duration = 700) {
    tween = {
      start: performance.now(),
      duration,
      fromPos: camera.position.clone(),
      toPos: position.clone(),
      fromTarget: controls.target.clone(),
      toTarget: target.clone()
    };
  }

  /* ---------------- Fit & views ---------------- */
  function fitContent() {
    pivot.position.set(0, 0, 0);
    pivot.scale.setScalar(1);
    pivot.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(content);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    originalSize.copy(size);
    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const s = 2 / maxDim;
    pivot.scale.setScalar(s);
    pivot.position.set(-center.x * s, -box.min.y * s, -center.z * s);
    pivot.updateMatrixWorld(true);

    const scaled = size.clone().multiplyScalar(s);
    const radius = scaled.length() / 2;
    fitDistance = (radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2))) * 1.05;
    fitTarget = new THREE.Vector3(0, scaled.y / 2, 0);
    controls.maxDistance = fitDistance * 5;
    updateInfo();
  }

  const VIEW_DIRS = {
    front: [0, 0, 1],
    back: [0, 0, -1],
    left: [-1, 0, 0],
    right: [1, 0, 0],
    top: [0, 1, 0.0001],
    bottom: [0, -1, 0.0001],
    iso: [1, 0.75, 1.15]
  };

  function setView(name, animateIt = true) {
    const dir = new THREE.Vector3(...VIEW_DIRS[name]).normalize();
    const pos = fitTarget.clone().add(dir.multiplyScalar(fitDistance));
    if (animateIt) {
      flyTo(pos, fitTarget);
    } else {
      camera.position.copy(pos);
      controls.target.copy(fitTarget);
    }
    document.querySelectorAll(".views button").forEach((b) => b.classList.toggle("active", b.dataset.view === name));
  }

  function stopAutoRotate() {
    controls.autoRotate = false;
    $("btnAutoRotate").classList.remove("active");
  }

  /* ---------------- Model management ---------------- */
  function disposeObject(obj) {
    obj.traverse((o) => {
      if (o.geometry) {
        o.geometry.dispose();
      }
      if (o.material) {
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
          Object.values(m).forEach((v) => {
            if (v && v.isTexture) {
              v.dispose();
            }
          });
          m.dispose();
        });
      }
    });
  }

  function prepareMeshes(obj) {
    obj.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        if (o.geometry && !o.geometry.attributes.normal) {
          o.geometry.computeVertexNormals();
        }
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
          if (m) {
            m.wireframe = wireframe;
            m.side = THREE.DoubleSide;
          }
        });
      }
    });
  }

  function setContent(obj, name, demo = false) {
    if (content) {
      pivot.remove(content);
      disposeObject(content);
    }
    content = obj;
    currentName = name;
    isDemo = demo;
    prepareMeshes(content);
    pivot.add(content);
    fitContent();
    setView("iso", false);
    setLoading(false);
  }

  function updateInfo() {
    let tris = 0;
    let meshes = 0;
    content.traverse((o) => {
      if (o.isMesh && o.geometry) {
        meshes += 1;
        const g = o.geometry;
        tris += g.index ? g.index.count / 3 : g.attributes.position.count / 3;
      }
    });
    const f = (v) => (v >= 100 ? v.toFixed(0) : v.toPrecision(3));
    infoName.textContent = currentName;
    infoStats.textContent = isDemo
      ? "Representative concept model — not to scale.\nUpload your SolidWorks export to view the real CAD model."
      : `${meshes} mesh(es) · ${Math.round(tris).toLocaleString()} triangles\nSize: ${f(originalSize.x)} × ${f(originalSize.y)} × ${f(originalSize.z)} (model units)`;
  }

  /* ---------------- Demo robot (representative, not to scale) ---------------- */
  function buildDemoRobot() {
    const robot = new THREE.Group();
    const mat = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, ...opts });
    const box = (w, h, d, material, x, y, z) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
      m.position.set(x, y, z);
      robot.add(m);
      return m;
    };
    const cyl = (rt, rb, h, material, seg = 32) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), material);

    const wheelR = 3.3;
    const wheelZ = -1;
    const plateY = 4.5;
    const plateT = 0.3;
    const top = plateY + plateT;

    // Base plate — rounded outline with wheel notches and mounting holes
    const shape = new THREE.Shape();
    const N = 160;
    for (let i = 0; i <= N; i += 1) {
      const a = (i / N) * Math.PI * 2;
      let x = 7.2 * Math.cos(a);
      const y = 7.2 * Math.sin(a);
      if (Math.abs(-y - wheelZ) < 2.6) {
        x = Math.sign(x) * Math.min(Math.abs(x), 4.9);
      }
      if (i === 0) {
        shape.moveTo(x, y);
      } else {
        shape.lineTo(x, y);
      }
    }
    const holes = [[0, 5.6], [-2.2, 5.2], [2.2, 5.2], [-5.3, -5], [5.3, -5], [0, -6], [-3.5, 3.6], [3.5, 3.6], [0, 0.6], [-1.6, -3.4], [1.6, -3.4]];
    holes.forEach(([hx, hy]) => {
      const h = new THREE.Path();
      h.absarc(hx, hy, 0.28, 0, Math.PI * 2, true);
      shape.holes.push(h);
    });
    const plateGeo = new THREE.ExtrudeGeometry(shape, { depth: plateT, bevelEnabled: false, curveSegments: 24 });
    plateGeo.rotateX(Math.PI / 2);
    const plate = new THREE.Mesh(plateGeo, new THREE.MeshPhysicalMaterial({
      color: 0xd8ecff, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.42, clearcoat: 1
    }));
    plate.position.y = top;
    robot.add(plate);

    // Wheels + gear motors
    const tyre = mat(0x1a1a1a, { roughness: 0.9 });
    const hub = mat(0xf5d90a, { roughness: 0.4 });
    const motorMat = mat(0xf7c600, { roughness: 0.45 });
    [-1, 1].forEach((side) => {
      const wheel = new THREE.Group();
      const t = cyl(wheelR, wheelR, 2.6, tyre, 48);
      t.rotation.z = Math.PI / 2;
      wheel.add(t);
      const torus = new THREE.Mesh(new THREE.TorusGeometry(wheelR - 0.15, 0.25, 12, 48), tyre);
      torus.rotation.y = Math.PI / 2;
      torus.position.x = 1.3 * side;
      wheel.add(torus);
      const h = cyl(2.3, 2.3, 2.7, hub, 32);
      h.rotation.z = Math.PI / 2;
      wheel.add(h);
      for (let k = 0; k < 5; k += 1) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.1, 0.5), hub);
        spoke.position.x = 1.45 * side;
        spoke.rotation.x = (k / 5) * Math.PI * 2;
        spoke.position.y = Math.cos(spoke.rotation.x) * 1;
        spoke.position.z = -Math.sin(spoke.rotation.x) * 1;
        wheel.add(spoke);
      }
      wheel.position.set(side * 6.3, wheelR, wheelZ);
      robot.add(wheel);

      box(3.8, 2.2, 2.2, motorMat, side * 2.9, wheelR, wheelZ);
      const shaftCap = cyl(0.9, 0.9, 0.6, motorMat);
      shaftCap.rotation.z = Math.PI / 2;
      shaftCap.position.set(side * 4.9, wheelR, wheelZ);
      robot.add(shaftCap);
      box(0.25, 1.4, 2.6, mat(0xb8d8f5, { transparent: true, opacity: 0.6 }), side * 1.2, wheelR + 0.5, wheelZ);
    });

    // Front caster
    const caster = new THREE.Mesh(new THREE.SphereGeometry(0.9, 24, 16), mat(0xc0c7d1, { metalness: 0.8, roughness: 0.25 }));
    caster.position.set(0, 0.9, 5);
    robot.add(caster);
    const post = cyl(0.6, 0.6, plateY - 1.6, mat(0x9aa4b1, { metalness: 0.7, roughness: 0.3 }));
    post.position.set(0, 1.6 + (plateY - 1.6) / 2, 5);
    robot.add(post);

    // L298N motor driver
    const pcbRed = mat(0xc81e2a, { roughness: 0.5 });
    box(4.3, 0.16, 4.3, pcbRed, -3, top + 0.3, 1.4);
    const sink = new THREE.Group();
    for (let f = 0; f < 7; f += 1) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.0, 2.8), mat(0x16181c, { metalness: 0.6, roughness: 0.4 }));
      fin.position.x = f * 0.22;
      sink.add(fin);
    }
    sink.position.set(-4.85, top + 1.4, 1.4);
    robot.add(sink);
    const terminal = mat(0x1d4ed8, { roughness: 0.5 });
    box(0.9, 0.8, 1.4, terminal, -1.25, top + 0.75, 2.6);
    box(0.9, 0.8, 1.4, terminal, -1.25, top + 0.75, 0.6);
    box(1.4, 0.8, 0.9, terminal, -2.6, top + 0.75, -0.55);
    [-2.3, -3.1].forEach((cx) => {
      const cap = cyl(0.35, 0.35, 0.9, mat(0x222831, { metalness: 0.4 }), 20);
      cap.position.set(cx, top + 0.85, 2.6);
      robot.add(cap);
    });

    // ESP32-S development board
    box(2.6, 0.15, 5.2, mat(0x111418), 2.5, top + 0.95, 1.2);
    box(1.7, 0.28, 2.0, mat(0xdfe3e8, { metalness: 0.85, roughness: 0.25 }), 2.5, top + 1.15, 2.6);
    box(0.5, 0.25, 0.7, mat(0x7c8796, { metalness: 0.8 }), 2.5, top + 1.12, -1.2);
    [-1, 1].forEach((side) => box(0.25, 0.8, 4.8, mat(0x0b0b0b), 2.5 + side * 1.15, top + 0.5, 1.2));

    // Breadboard
    box(3.4, 0.8, 4.4, mat(0xf2f2ee, { roughness: 0.8 }), 2.6, top + 0.4, -3.7);
    // Battery
    const batt = cyl(0.95, 0.95, 6.2, mat(0x8b5cf6, { roughness: 0.35 }), 32);
    batt.rotation.z = Math.PI / 2;
    batt.position.set(-2.6, top + 0.95, -3.9);
    robot.add(batt);
    box(6.6, 0.25, 2.2, mat(0x101010), -2.6, top + 0.12, -3.9);

    // Ultrasonic sensor on front bracket
    box(3.8, 3.8, 0.3, mat(0xd8ecff, { transparent: true, opacity: 0.55 }), 0, top + 1.9, 6.2);
    box(4.5, 2.0, 0.16, mat(0x1f6fd1), 0, top + 3.0, 6.45);
    [-1.25, 1.25].forEach((ux) => {
      const tr = cyl(0.8, 0.8, 1.2, mat(0xc9ced6, { metalness: 0.9, roughness: 0.25 }), 32);
      tr.rotation.x = Math.PI / 2;
      tr.position.set(ux, top + 3.0, 7.1);
      robot.add(tr);
      const mesh = new THREE.Mesh(new THREE.CircleGeometry(0.62, 24), mat(0x2b2f36, { roughness: 1 }));
      mesh.position.set(ux, top + 3.0, 7.71);
      robot.add(mesh);
    });

    // IR line sensors (under the front, facing the floor)
    [-1.5, 1.5].forEach((ix) => {
      box(1.2, 0.12, 2.8, mat(0x1f6fd1), ix, plateY - 0.5, 5.4);
      box(0.25, 0.9, 0.25, mat(0x1b1b1b), ix - 0.2, plateY - 1.0, 6.5);
      box(0.25, 0.9, 0.25, mat(0x2a3a8a), ix + 0.2, plateY - 1.0, 6.5);
      box(0.15, 0.5, 0.15, mat(0x9aa4b1, { metalness: 0.7 }), ix, plateY - 0.2, 4.6);
    });

    // Jumper wires
    const wire = (color, pts) => {
      const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.07, 8, false), mat(color, { roughness: 0.6 }));
      robot.add(tube);
    };
    const yb = top + 1.0;
    wire(0xef4444, [[1.4, yb, 0], [0, yb + 3.2, 0.5], [-1.5, yb + 1.2, 1.8], [-1.5, top + 1.1, 2.6]]);
    wire(0xf97316, [[1.4, yb, 0.5], [0.2, yb + 3.8, 1.2], [-1.6, yb + 1.4, 1.1], [-2.4, top + 0.6, 0.0]]);
    wire(0x22c55e, [[1.4, yb, 1.0], [0.4, yb + 2.8, 1.6], [-1.8, yb + 1.0, 0.6], [-2.8, top + 0.6, 0.0]]);
    wire(0xeab308, [[1.4, yb, 1.5], [0.6, yb + 2.4, 3.0], [-2, yb + 1.0, 0.2], [-3.0, top + 0.6, -0.2]]);
    wire(0xffffff, [[3.6, yb, 2.0], [3.0, yb + 2.6, 4.5], [0.8, top + 3.3, 6.2]]);
    wire(0x8b5cf6, [[3.6, yb, 2.5], [2.0, yb + 2.2, 5.0], [-0.8, top + 3.3, 6.2]]);
    wire(0xef4444, [[-5.6, top + 0.9, -3.9], [-5.4, top + 1.6, -1.0], [-1.2, top + 1.0, 0.6]]);
    wire(0x111111, [[0.4, top + 0.9, -3.9], [0.0, top + 1.8, -1.6], [-1.0, top + 1.0, 0.4]]);

    return robot;
  }

  function loadDemo() {
    setContent(buildDemoRobot(), "Demo robot model (representative)", true);
  }

  /* ---------------- File loading ---------------- */
  const defaultMaterial = () => new THREE.MeshStandardMaterial({ color: 0xb9c7da, metalness: 0.25, roughness: 0.45 });

  function readAs(file, type) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = () => reject(r.error);
      if (type === "text") {
        r.readAsText(file);
      } else {
        r.readAsArrayBuffer(file);
      }
    });
  }

  function stlToObject(buffer) {
    const geo = new STLLoader().parse(buffer);
    geo.computeVertexNormals();
    const material = geo.hasColors
      ? new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.2, roughness: 0.5 })
      : defaultMaterial();
    const group = new THREE.Group();
    group.add(new THREE.Mesh(geo, material));
    return group;
  }

  async function loadFiles(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) {
      return;
    }
    const byExt = (ext) => files.find((f) => f.name.toLowerCase().endsWith(ext));
    const main = byExt(".glb") || byExt(".gltf") || byExt(".obj") || byExt(".stl");
    if (!main) {
      toast("Please choose a .glb, .gltf, .obj or .stl file");
      return;
    }
    const ext = main.name.toLowerCase().split(".").pop();
    setLoading(true, `Loading ${main.name}…`);
    stopAutoRotate();

    // Map side files (bin, textures, mtl) to blob URLs for multi-file formats
    const blobUrls = new Map();
    files.forEach((f) => blobUrls.set(f.name, URL.createObjectURL(f)));
    const manager = new THREE.LoadingManager();
    manager.setURLModifier((url) => {
      const name = decodeURIComponent(url.split(/[\\/]/).pop().split("?")[0]);
      return blobUrls.get(name) || url;
    });

    try {
      let obj;
      if (ext === "glb") {
        const buffer = await readAs(main, "buffer");
        const gltf = await new GLTFLoader(manager).parseAsync(buffer, "");
        obj = gltf.scene;
      } else if (ext === "gltf") {
        const gltf = await new GLTFLoader(manager).loadAsync(blobUrls.get(main.name));
        obj = gltf.scene;
      } else if (ext === "obj") {
        const loader = new OBJLoader(manager);
        const mtl = byExt(".mtl");
        if (mtl) {
          const materials = new MTLLoader(manager).parse(await readAs(mtl, "text"), "");
          materials.preload();
          loader.setMaterials(materials);
        }
        obj = loader.parse(await readAs(main, "text"));
        if (!mtl) {
          obj.traverse((o) => {
            if (o.isMesh) {
              o.material = defaultMaterial();
            }
          });
        }
      } else {
        obj = stlToObject(await readAs(main, "buffer"));
      }
      setContent(obj, main.name, false);
      toast(`Loaded ${main.name}`);
    } catch (err) {
      console.error(err);
      setLoading(false);
      toast(`Could not load ${main.name}: ${err.message || err}`);
    } finally {
      setTimeout(() => blobUrls.forEach((u) => URL.revokeObjectURL(u)), 4000);
    }
  }

  // Try a published model in assets/models/, otherwise show the demo
  async function loadDefault() {
    setLoading(true, "Loading 3D model…");
    const candidates = ["robot.glb", "robot.gltf", "robot.obj", "robot.stl"];
    for (const name of candidates) {
      const url = "assets/models/" + name;
      try {
        const res = await fetch(url, { cache: "no-cache" });
        if (!res.ok) {
          continue;
        }
        let obj;
        if (name.endsWith(".glb") || name.endsWith(".gltf")) {
          obj = (await new GLTFLoader().loadAsync(url)).scene;
        } else if (name.endsWith(".obj")) {
          obj = new OBJLoader().parse(await res.text());
          obj.traverse((o) => {
            if (o.isMesh) {
              o.material = defaultMaterial();
            }
          });
        } else {
          obj = stlToObject(await res.arrayBuffer());
        }
        setContent(obj, "SolidWorks model · " + name, false);
        return;
      } catch (err) {
        /* not available (or opened from disk) — try next */
      }
    }
    loadDemo();
  }

  /* ---------------- UI wiring ---------------- */
  $("modelUpload").addEventListener("change", (e) => {
    loadFiles(e.target.files);
    e.target.value = "";
  });
  $("btnReset").addEventListener("click", () => {
    if (content) {
      fitContent();
    }
    setView("iso");
  });
  $("btnDefault").addEventListener("click", () => {
    loadDemo();
    setView("iso");
  });
  document.querySelectorAll(".views button").forEach((b) => b.addEventListener("click", () => {
    stopAutoRotate();
    setView(b.dataset.view);
  }));
  $("btnAutoRotate").addEventListener("click", (e) => {
    controls.autoRotate = !controls.autoRotate;
    e.currentTarget.classList.toggle("active", controls.autoRotate);
  });
  $("btnWire").addEventListener("click", (e) => {
    wireframe = !wireframe;
    e.currentTarget.classList.toggle("active", wireframe);
    content.traverse((o) => {
      if (o.isMesh) {
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
          m.wireframe = wireframe;
        });
      }
    });
  });
  $("btnGrid").addEventListener("click", (e) => {
    grid.visible = !grid.visible;
    shadowPlane.visible = grid.visible;
    e.currentTarget.classList.toggle("active", grid.visible);
  });
  $("btnUpAxis").addEventListener("click", () => {
    if (!content) {
      return;
    }
    content.rotateOnWorldAxis(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
    fitContent();
    setView("iso");
    toast("Model rotated 90° about X (use for Z-up exports)");
  });
  $("btnShot").addEventListener("click", () => {
    renderer.render(scene, camera);
    const a = document.createElement("a");
    a.href = renderer.domElement.toDataURL("image/png");
    a.download = "robot-3d-view.png";
    a.click();
  });
  $("btnFull").addEventListener("click", () => {
    const shell = $("viewerShell");
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else if (shell.requestFullscreen) {
      shell.requestFullscreen();
    }
  });

  controls.addEventListener("start", () => {
    tween = null;
    stopAutoRotate();
    document.querySelectorAll(".views button").forEach((b) => b.classList.remove("active"));
  });

  // Double-click to focus on a point of the model
  const raycaster = new THREE.Raycaster();
  canvas.addEventListener("dblclick", (e) => {
    if (!content) {
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObject(content, true)[0];
    if (hit) {
      const offset = camera.position.clone().sub(controls.target);
      flyTo(hit.point.clone().add(offset.multiplyScalar(0.6)), hit.point, 600);
    }
  });

  // Drag & drop onto the viewer
  ["dragenter", "dragover"].forEach((type) => stage.addEventListener(type, (e) => {
    e.preventDefault();
    stage.classList.add("dragging");
  }));
  ["dragleave", "drop"].forEach((type) => stage.addEventListener(type, (e) => {
    e.preventDefault();
    if (type === "dragleave" && stage.contains(e.relatedTarget)) {
      return;
    }
    stage.classList.remove("dragging");
  }));
  stage.addEventListener("drop", (e) => loadFiles(e.dataTransfer.files));

  window.robotViewer = { setView, loadFiles, loadDemo };
  await loadDefault();
})();
