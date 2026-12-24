import * as THREE from "three";

// A small hand-written voxel world: terrain, buildings, player physics and camera.
// It knows nothing about React; components/World.jsx passes callbacks in.

const SIZE = 56;
const TALL = 24;
const MID = SIZE / 2;
const GROUND = 4; // first free y above the grass
const SHORE = 24;

const BLOCKS = [
  null, "grass", "dirt", "sand", "path", "planks", "log", "leaves", "cobble", "brick", "dark_planks", "lamp",
  "stone", "ore_gold", "ore_diamond", "ore_ruby", "ore_emerald", "ore_sapphire", "ore_amethyst", "ore_rose", "obsidian", "deepslate", "glass", "wool",
];
const ID = Object.fromEntries(BLOCKS.map((b, i) => [b, i]));

// f is the direction the front door faces.
export const PLACES = [
  { id: "about", label: "About", icon: "item_sign", x: 15, z: 22, f: [1, 0] },
  { id: "skills", label: "Skills", icon: "item_pickaxe", x: 28, z: 13, f: [0, 1] },
  { id: "work", label: "Projects", icon: "chest_closed", x: 41, z: 22, f: [-1, 0] },
  { id: "certifications", label: "Certifications", icon: "item_trophy", x: 39, z: 38, f: [-1, 0] },
  { id: "contact", label: "Contact", icon: "item_book", x: 17, z: 38, f: [1, 0] },
];
const SPAWN = { x: MID + 0.5, z: 34.5 };
const REACH = 3;

export function createWorld(host, { night, calm, onNear, onOpen, onMove, onDogs, onPet }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, coarse ? 1.5 : 2));
  renderer.shadowMap.enabled = true;
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color();
  scene.fog = new THREE.Fog(0xffffff, 28, 75);
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 120);

  /* ---------- textures ---------- */
  const loader = new THREE.TextureLoader();
  const textures = new Map();
  const tex = (name) => {
    if (!textures.has(name)) {
      const t = loader.load(`/textures/${name}.png`);
      t.magFilter = THREE.NearestFilter;
      t.colorSpace = THREE.SRGBColorSpace;
      textures.set(name, t);
    }
    return textures.get(name);
  };
  const lambert = (name, extra) => new THREE.MeshLambertMaterial({ map: tex(name), ...extra });

  /* ---------- voxels ---------- */
  const grid = new Uint8Array(SIZE * TALL * SIZE);
  const inside = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < SIZE && y < TALL && z < SIZE;
  const at = (x, y, z) => (inside(x, y, z) ? grid[x + SIZE * (z + SIZE * y)] : 0);
  const put = (x, y, z, block) => {
    if (inside(x, y, z)) grid[x + SIZE * (z + SIZE * y)] = block ? ID[block] : 0;
  };
  const wobble = (x, z) => Math.sin(x * 0.55) * 0.9 + Math.cos(z * 0.45 + 1) * 0.9;

  for (let x = 0; x < SIZE; x++)
    for (let z = 0; z < SIZE; z++) {
      const d = Math.hypot(x - MID, z - MID) + wobble(x, z);
      if (d > SHORE) continue;
      for (let y = 0; y < GROUND - 1; y++) put(x, y, z, d > SHORE - 2 ? "sand" : "dirt");
      put(x, GROUND - 1, z, d > SHORE - 2.4 ? "sand" : "grass");
    }

  // Building coordinates: u runs along the front, v points out of the door.
  const local = (p) => (u, v) => [p.x + p.f[0] * v - p.f[1] * u, p.z + p.f[1] * v + p.f[0] * u];
  const spots = PLACES.map((p) => {
    const [x, z] = local(p)(0, 6);
    return { ...p, sx: x + 0.5, sz: z + 0.5 };
  });

  const pave = (x, z) => {
    if (at(x, GROUND - 1, z)) put(x, GROUND - 1, z, "path");
  };
  for (const s of spots) {
    const steps = 60;
    for (let i = 0; i <= steps; i++) {
      const x = Math.floor(s.sx + ((MID + 0.5 - s.sx) * i) / steps);
      const z = Math.floor(s.sz + ((MID + 1.5 - s.sz) * i) / steps);
      pave(x, z);
      pave(x + 1, z);
      pave(x, z + 1);
    }
  }
  for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) if (Math.hypot(x, z) < 3.6) pave(MID + x, MID + 1 + z);

  const builder = (p) => {
    const l = local(p);
    return (u, y, v, block) => {
      const [x, z] = l(u, v);
      put(x, GROUND + y, z, block);
    };
  };
  const box = (b, w, d, h, wall, corner) => {
    for (let u = -w; u <= w; u++)
      for (let v = -d; v <= d; v++)
        for (let y = 0; y < h; y++) {
          const edgeU = Math.abs(u) === w;
          const edgeV = Math.abs(v) === d;
          if (edgeU || edgeV) b(u, y, v, edgeU && edgeV ? corner : wall);
        }
  };
  const roof = (b, w, d, y, block) => {
    for (let i = 0; w - i >= 0; i++)
      for (let u = -(w - i); u <= w - i; u++) for (let v = -d; v <= d; v++) b(u, y + i, v, block);
  };
  const door = (b, d) => {
    b(0, 0, d, "dark_planks");
    b(0, 1, d, "dark_planks");
  };

  const [about, skills, work, certs, contact] = PLACES.map(builder);

  // About: a cottage.
  box(about, 3, 3, 4, "planks", "log");
  roof(about, 4, 4, 4, "brick");
  door(about, 3);
  [-2, 2].forEach((u) => about(u, 1, 3, "glass"));
  about(-2, 7, -2, "cobble");
  about(-2, 8, -2, "cobble");

  // Skills: a rocky mine entrance with every ore showing.
  for (let u = -5; u <= 5; u++)
    for (let v = -4; v <= 3; v++)
      for (let y = 0; y < 7; y++) {
        const r = Math.hypot(u / 5.4, (v + 0.5) / 4.4, y / 6.6);
        if (r > 1 || (Math.abs(u) < 2 && y < 3 && v > -1)) continue;
        const n = Math.abs(Math.sin(u * 12.9 + v * 78.2 + y * 37.7) * 43758.5) % 1;
        skills(u, y, v, n < 0.22 ? ["ore_gold", "ore_diamond", "ore_ruby", "ore_emerald", "ore_sapphire", "ore_amethyst", "ore_rose"][Math.floor((n / 0.22) * 7)] : "stone");
      }
  for (let y = 0; y < 3; y++) [-2, 2].forEach((u) => skills(u, y, 3, "log"));
  for (let u = -2; u <= 2; u++) skills(u, 3, 3, "log");
  [-1, 0, 1].forEach((u) => [0, 1, 2].forEach((y) => skills(u, y, -1, "deepslate")));
  skills(0, 2, 0, "lamp");

  // Projects: an open workshop. The project chests are added as models below.
  box(work, 4, 3, 4, "cobble", "log");
  for (let u = -3; u <= 3; u++) for (let y = 0; y < 3; y++) work(u, y, 3, null);
  for (let u = -5; u <= 5; u++) for (let v = -4; v <= 4; v++) work(u, 4, v, "dark_planks");
  for (let u = -3; u <= 3; u++) for (let v = -2; v <= 2; v++) work(u, 5, v, "dark_planks");
  [-3, 3].forEach((u) => work(u, 3, 2, "lamp"));

  // Certifications: a trophy tower.
  box(certs, 2, 2, 8, "cobble", "stone");
  door(certs, 2);
  [3, 6].forEach((y) => certs(0, y, 2, "glass"));
  for (let u = -3; u <= 3; u++) for (let v = -3; v <= 3; v++) certs(u, 8, v, "stone");
  for (let i = -3; i <= 3; i += 2) [-3, 3].forEach((e) => (certs(i, 9, e, "stone"), certs(e, 9, i, "stone")));
  certs(0, 9, 0, "ore_gold");
  certs(0, 10, 0, "lamp");

  // Contact: a portal.
  for (let u = -2; u <= 2; u++) for (let y = 0; y < 6; y++) if (Math.abs(u) === 2 || y === 0 || y === 5) contact(u, y, 0, "obsidian");
  [[-3, 0, 0], [3, 0, 1], [-3, 0, 1], [4, 0, 0], [3, 1, 0]].forEach(([u, y, v]) => contact(u, y, v, "obsidian"));

  // Trees and lamp posts, kept clear of buildings and paths.
  const clear = (x, z, gap) =>
    at(x, GROUND - 1, z) === ID.grass && !at(x, GROUND, z) && PLACES.every((p) => Math.hypot(p.x - x, p.z - z) > gap) && spots.every((s) => Math.hypot(s.sx - x, s.sz - z) > 4);
  [[22, 7], [36, 8], [9, 28], [47, 30], [8, 34], [46, 14], [11, 14], [28, 46], [22, 45], [34, 47], [48, 24], [24, 41], [33, 42]].forEach(([x, z], i) => {
    if (!clear(x, z, 6)) return;
    const h = 4 + (i % 3);
    for (let y = h - 2; y <= h + 1; y++) {
      const r = y < h ? 2 : 1;
      for (let a = -r; a <= r; a++) for (let c = -r; c <= r; c++) if (Math.abs(a) + Math.abs(c) < r * 2) put(x + a, GROUND + y, z + c, "leaves");
    }
    for (let y = 0; y < h; y++) put(x, GROUND + y, z, "log");
  });
  const posts = [[23, 24], [33, 24], [23, 34], [33, 34]];
  posts.forEach(([x, z]) => {
    put(x, GROUND, z, "log");
    put(x, GROUND + 1, z, "log");
    put(x, GROUND + 2, z, "lamp");
  });

  // One instanced mesh per block type; blocks with no visible face are skipped.
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const lampMaterial = new THREE.MeshBasicMaterial({ map: tex("lamp") });
  const materialFor = (b) => {
    if (b === "grass") {
      const [side, top, under] = [lambert("grass_side"), lambert("grass_top"), lambert("dirt")];
      return [side, side, top, under, side, side];
    }
    return b === "lamp" ? lampMaterial : lambert(b);
  };
  const cells = BLOCKS.map(() => []);
  for (let y = 0; y < TALL; y++)
    for (let z = 0; z < SIZE; z++)
      for (let x = 0; x < SIZE; x++) {
        const b = at(x, y, z);
        if (b && !(at(x + 1, y, z) && at(x - 1, y, z) && at(x, y + 1, z) && at(x, y - 1, z) && at(x, y, z + 1) && at(x, y, z - 1))) cells[b].push(x, y, z);
      }
  const matrix = new THREE.Matrix4();
  cells.forEach((list, b) => {
    if (!list.length) return;
    const mesh = new THREE.InstancedMesh(cube, materialFor(BLOCKS[b]), list.length / 3);
    for (let i = 0; i < list.length; i += 3) mesh.setMatrixAt(i / 3, matrix.makeTranslation(list[i] + 0.5, list[i + 1] + 0.5, list[i + 2] + 0.5));
    mesh.castShadow = b !== ID.grass && b !== ID.sand;
    mesh.receiveShadow = true;
    scene.add(mesh);
  });

  /* ---------- models ---------- */
  const part = (w, h, d, material, x, y, z, parent) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.set(x, y, z);
    m.castShadow = true;
    parent.add(m);
    return m;
  };

  const water = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.MeshLambertMaterial({ color: 0x3f79d6, transparent: true, opacity: 0.8 }));
  water.rotation.x = -Math.PI / 2;
  water.position.set(MID, GROUND - 0.7, MID);
  scene.add(water);

  const portal = new THREE.Mesh(new THREE.PlaneGeometry(3, 4), new THREE.MeshBasicMaterial({ map: tex("portal"), transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
  tex("portal").wrapS = tex("portal").wrapT = THREE.RepeatWrapping;
  tex("portal").repeat.set(3, 4);
  portal.rotation.y = Math.PI / 2;
  portal.position.set(PLACES[4].x + 0.5, GROUND + 3, PLACES[4].z + 0.5);
  scene.add(portal);

  {
    const p = PLACES[2];
    const front = lambert("chest_closed", { transparent: true });
    const wood = lambert("planks");
    [-3, -1, 1, 3].forEach((u) => {
      const [x, z] = local(p)(u, 1);
      const chest = new THREE.Group();
      part(1.1, 1, 0.9, wood, 0, 0.5, 0, chest);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.25), front);
      face.position.set(0, 0.55, 0.47);
      chest.add(face);
      chest.position.set(x + 0.5, GROUND, z + 0.5);
      chest.rotation.y = Math.atan2(p.f[0], p.f[1]);
      scene.add(chest);
      put(x, GROUND, z, "planks"); // solid for collisions; added after meshing so it isn't drawn
    });
  }

  const cloudMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, fog: false });
  const clouds = new THREE.Group();
  [[0, 0, 9, 5], [18, 14, 12, 6], [40, -4, 8, 8], [52, 30, 11, 5], [6, 44, 10, 7], [30, 56, 13, 5], [-14, 26, 9, 6]].forEach(([x, z, w, d]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1, d), cloudMaterial);
    m.position.set(x, 23, z);
    clouds.add(m);
  });
  scene.add(clouds);

  // Player
  const hero = new THREE.Group();
  const px = 1 / 17;
  const blazer = lambert("blazer");
  const hair = lambert("hair");
  const sides = (front, rest) => [rest, rest, rest, rest, front, rest];
  part(8 * px, 8 * px, 8 * px, sides(lambert("face"), hair), 0, 28 * px, 0, hero);
  part(8.6 * px, 7 * px, 1.4 * px, hair, 0, 21.5 * px, -3 * px, hero);
  part(8 * px, 12 * px, 4 * px, sides(lambert("torso"), blazer), 0, 18 * px, 0, hero);
  const limb = (w, material, x, y) => {
    const joint = new THREE.Group();
    joint.position.set(x * px, y * px, 0);
    part(w * px, 12 * px, 4 * px, material, 0, -6 * px, 0, joint);
    hero.add(joint);
    return joint;
  };
  const armMaterial = lambert("arm");
  const legMaterial = lambert("leg");
  const limbs = [limb(3.6, armMaterial, -5.9, 24), limb(3.6, armMaterial, 5.9, 24), limb(3.9, legMaterial, -2, 12), limb(3.9, legMaterial, 2, 12)];
  scene.add(hero);

  // Sheep
  const wool = lambert("wool");
  const dark = new THREE.MeshLambertMaterial({ color: 0x4a4038 });
  const sheep = [[25, 38], [31, 21], [44, 30]].map(([x, z], i) => {
    const g = new THREE.Group();
    part(0.8, 0.7, 1.2, wool, 0, 0.75, 0, g);
    part(0.5, 0.5, 0.45, dark, 0, 1.05, 0.75, g);
    part(0.55, 0.2, 0.35, wool, 0, 1.36, 0.72, g);
    [[-0.25, -0.4], [0.25, -0.4], [-0.25, 0.4], [0.25, 0.4]].forEach(([a, b]) => part(0.2, 0.45, 0.2, dark, a, 0.22, b, g));
    g.position.set(x, GROUND, z);
    scene.add(g);
    return { g, dir: i * 2.1, wait: i, walk: false };
  });

  // Floating signs and items over each destination
  const markers = new THREE.Group();
  const fontFamily = getComputedStyle(document.documentElement).getPropertyValue("--font-pixel") || "monospace";
  const extra = [];
  const makeSign = (text) => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 96;
    const g = c.getContext("2d");
    g.font = `600 60px ${fontFamily}`;
    g.letterSpacing = "1px"; // also stops the font joining "fi"
    const w = g.measureText(text).width + 48;
    g.fillStyle = "rgba(28,23,18,.85)";
    g.fillRect(256 - w / 2, 0, w, 96);
    g.fillStyle = "#fff";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, 256, 50);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    extra.push(map);
    const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map, fog: false, alphaTest: 0.1 }));
    return sign;
  };
  spots.forEach((s) => {
    const sign = makeSign(s.label);
    sign.scale.set(4.6, 0.86, 1);
    sign.position.set(s.sx, GROUND + 3.5, s.sz);
    const item = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(s.icon), fog: false, alphaTest: 0.1 }));
    item.position.set(s.sx, GROUND + 2.4, s.sz);
    sign.userData.id = item.userData.id = s.id;
    markers.add(sign, item);
  });
  scene.add(markers);

  // Barfi the dog and her five puppies
  const coat = (color) => lambert("wool", { color });
  const nose = new THREE.MeshLambertMaterial({ color: 0x2a1d1d });
  const makeDog = (main, accent, headSize) => {
    const g = new THREE.Group();
    const fur = coat(main);
    const mark = coat(accent);
    part(0.46, 0.42, 0.95, fur, 0, 0.56, 0, g);
    part(0.48, 0.2, 0.4, mark, 0, 0.7, -0.12, g);
    const head = new THREE.Group();
    head.position.set(0, 0.86, 0.56);
    head.scale.setScalar(headSize);
    part(0.44, 0.4, 0.4, fur, 0, 0.06, 0, head);
    part(0.24, 0.18, 0.22, coat(0xfff8ea), 0, -0.03, 0.3, head);
    part(0.1, 0.08, 0.05, nose, 0, 0.04, 0.42, head);
    [-1, 1].forEach((side) => {
      part(0.1, 0.32, 0.2, mark, side * 0.26, 0.04, -0.04, head);
      part(0.07, 0.08, 0.02, nose, side * 0.12, 0.12, 0.205, head);
    });
    g.add(head);
    const legs = [[-0.15, 0.34], [0.15, 0.34], [-0.15, -0.34], [0.15, -0.34]].map(([x, z]) => {
      const joint = new THREE.Group();
      joint.position.set(x, 0.38, z);
      part(0.15, 0.38, 0.15, fur, 0, -0.19, 0, joint);
      g.add(joint);
      return joint;
    });
    const tail = new THREE.Group();
    tail.position.set(0, 0.7, -0.46);
    part(0.11, 0.42, 0.11, mark, 0, 0.18, -0.06, tail);
    tail.rotation.x = -0.6;
    g.add(tail);
    scene.add(g);
    return { g, legs, tail, stride: 0, happy: 0 };
  };
  const barfi = makeDog(0xf6dfae, 0xd99a4e, 1);
  part(0.5, 0.09, 0.12, new THREE.MeshLambertMaterial({ color: 0xc8323c }), 0, 0.72, 0.42, barfi.g);
  part(0.12, 0.12, 0.04, new THREE.MeshLambertMaterial({ color: 0xf0c23b }), 0, 0.62, 0.5, barfi.g);
  const nameTag = makeSign("Barfi");
  nameTag.scale.set(2.4, 0.45, 1);
  nameTag.position.y = 1.65;
  barfi.g.add(nameTag);
  const puppies = [[0xf6dfae, 0xd99a4e], [0xd99a4e, 0xf6dfae], [0xfff8ea, 0xb87a3c], [0x8a5a34, 0xf6dfae], [0xf0cd8c, 0x6e4526]].map(([main, accent], i) => {
    const pup = makeDog(main, accent, 1.3);
    pup.g.scale.setScalar(0.46);
    pup.slot = (i / 5) * Math.PI * 2;
    return pup;
  });

  /* ---------- light ---------- */
  const sky = new THREE.HemisphereLight(0xffffff, 0x8a7a5c, 1);
  const sun = new THREE.DirectionalLight(0xffffff, 1);
  sun.position.set(MID + 26, 40, MID + 18);
  sun.target.position.set(MID, GROUND, MID);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(coarse ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 100 });
  sun.shadow.normalBias = 0.05;
  scene.add(sky, sun, sun.target);
  const lamps = posts.map(([x, z]) => {
    const l = new THREE.PointLight(0xffc46b, 0, 14, 1.4);
    l.position.set(x + 0.5, GROUND + 3.6, z + 0.5);
    scene.add(l);
    return l;
  });
  const DAY = new THREE.Color(0x8fc4f0);
  const NIGHT = new THREE.Color(0x0e1530);
  let dark01 = night ? 1 : 0;
  let darkGoal = dark01;
  const light = () => {
    scene.background.lerpColors(DAY, NIGHT, dark01);
    scene.fog.color.copy(scene.background);
    sky.intensity = 2.1 - 1.4 * dark01;
    sun.intensity = 2.4 - 1.9 * dark01;
    sun.color.set(dark01 > 0.5 ? 0x9db4ff : 0xfff1d6);
    lamps.forEach((l) => (l.intensity = 34 * dark01));
    cloudMaterial.opacity = 0.75 - 0.6 * dark01;
  };
  light();

  /* ---------- player ---------- */
  const pos = new THREE.Vector3(SPAWN.x, GROUND, SPAWN.z);
  const vel = new THREE.Vector3();
  const HALF = 0.3;
  const HEIGHT = 1.8;
  const solid = (x, y, z) => at(Math.floor(x), Math.floor(y), Math.floor(z)) > 0;
  const blocked = (x, y, z) => {
    for (let i = Math.floor(x - HALF); i <= Math.floor(x + HALF); i++)
      for (let k = Math.floor(z - HALF); k <= Math.floor(z + HALF); k++) {
        if (!at(i, GROUND - 1, k)) return true; // no walking off the island
        for (let j = Math.floor(y + 0.001); j <= Math.floor(y + HEIGHT); j++) if (at(i, j, k)) return true;
      }
    return false;
  };

  let yaw = 0; // camera sits behind the player, looking along (-sin, -cos)
  let pitch = 0.42;
  let distance = 7.5;
  let grounded = true;
  let stride = 0;
  let paused = false;
  let near = null;
  const keys = new Set();
  const stick = { x: 0, y: 0 };
  let wantJump = false;

  const step = (dt) => {
    let side = stick.x;
    let ahead = -stick.y;
    if (keys.has("KeyW") || keys.has("ArrowUp")) ahead += 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) ahead -= 1;
    if (keys.has("KeyD")) side += 1;
    if (keys.has("KeyA")) side -= 1;
    if (keys.has("ArrowLeft")) yaw += dt * 2.2;
    if (keys.has("ArrowRight")) yaw -= dt * 2.2;
    const size = Math.hypot(side, ahead);
    const speed = size > 0.12 ? (5.2 * Math.min(size, 1)) / size : 0;
    vel.x = (-Math.sin(yaw) * ahead + Math.cos(yaw) * side) * speed;
    vel.z = (-Math.cos(yaw) * ahead - Math.sin(yaw) * side) * speed;
    vel.y -= 26 * dt;
    if (wantJump || keys.has("Space")) {
      if (grounded) vel.y = 8.4;
      wantJump = false;
    }

    let bumped = false;
    if (vel.x) {
      if (blocked(pos.x + vel.x * dt, pos.y, pos.z)) bumped = true;
      else pos.x += vel.x * dt;
    }
    if (vel.z) {
      if (blocked(pos.x, pos.y, pos.z + vel.z * dt)) bumped = true;
      else pos.z += vel.z * dt;
    }
    // Step up single blocks automatically.
    if (bumped && grounded && vel.y <= 0 && !blocked(pos.x + vel.x * 0.08, pos.y + 1, pos.z + vel.z * 0.08)) vel.y = 8.4;

    const y = pos.y + vel.y * dt;
    if (blocked(pos.x, y, pos.z)) {
      grounded = vel.y < 0;
      if (grounded) pos.y = Math.floor(y) + 1;
      vel.y = 0;
    } else {
      pos.y = y;
      grounded = false;
    }

    const moving = speed > 0;
    if (moving) {
      const goal = Math.atan2(vel.x, vel.z);
      const turn = Math.atan2(Math.sin(goal - hero.rotation.y), Math.cos(goal - hero.rotation.y));
      hero.rotation.y += turn * Math.min(1, dt * 12);
      stride += dt * 9;
    }
    const swing = moving ? Math.sin(stride) * 0.75 : 0;
    limbs.forEach((l, i) => (l.rotation.x += ((i === 0 || i === 3 ? swing : -swing) - l.rotation.x) * Math.min(1, dt * 14)));
  };

  const follow = () => {
    hero.position.copy(pos);
    const hx = pos.x;
    const hy = pos.y + 1.6;
    const hz = pos.z;
    const dx = Math.sin(yaw) * Math.cos(pitch);
    const dy = Math.sin(pitch);
    const dz = Math.cos(yaw) * Math.cos(pitch);
    let room = 0.8;
    while (room < 7.5 && !solid(hx + dx * (room + 0.3), hy + dy * (room + 0.3), hz + dz * (room + 0.3))) room += 0.15;
    distance = room < distance ? room : distance + (room - distance) * 0.08;
    camera.position.set(hx + dx * distance, hy + dy * distance, hz + dz * distance);
    camera.lookAt(hx, hy + 0.4, hz);
  };

  const checkNear = () => {
    const s = spots.find((p) => Math.hypot(p.sx - pos.x, p.sz - pos.z) < REACH);
    if ((s?.id ?? null) !== near) onNear((near = s?.id ?? null));
  };

  // Walk a dog towards a point, sliding along walls. Returns whether it moved.
  const trot = (dog, x, z, speed, dt) => {
    const at = dog.g.position;
    const dx = x - at.x;
    const dz = z - at.z;
    const d = Math.hypot(dx, dz);
    const move = Math.min(speed * dt, d);
    const go = d > 0.05;
    if (go) {
      const nx = at.x + (dx / d) * move;
      const nz = at.z + (dz / d) * move;
      if (!blocked(nx, GROUND, at.z)) at.x = nx;
      if (!blocked(at.x, GROUND, nz)) at.z = nz;
      const turn = Math.atan2(dx, dz) - dog.g.rotation.y;
      dog.g.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 9);
      dog.stride += dt * 14;
    }
    const swing = go ? Math.sin(dog.stride) * 0.6 : 0;
    dog.legs.forEach((l, i) => (l.rotation.x = i === 0 || i === 3 ? swing : -swing));
    if (!calm) dog.tail.rotation.z = Math.sin(clock * (dog.happy ? 24 : 11) + (dog.slot ?? 0)) * 0.55;
    return go;
  };

  // Put the family beside the player, on whichever side has room.
  const gather = () => {
    const spot = [0.9, -0.9, 1.6, -1.6, 2.4, -2.4, 3.14]
      .map((a) => [pos.x - Math.sin(yaw + a) * 2.6, pos.z - Math.cos(yaw + a) * 2.6])
      .find(([x, z]) => !blocked(x, GROUND, z)) ?? [pos.x, pos.z];
    barfi.g.position.set(spot[0], GROUND, spot[1]);
    barfi.g.rotation.y = yaw;
    puppies.forEach((p) => {
      const x = spot[0] + Math.sin(p.slot) * 1.2;
      const z = spot[1] + Math.cos(p.slot) * 1.2;
      p.g.position.set(blocked(x, GROUND, z) ? spot[0] : x, GROUND, blocked(x, GROUND, z) ? spot[1] : z);
    });
  };
  gather();

  // Petting: the dog stops, faces Shagun, hops and gives off hearts.
  const dogs = [barfi, ...puppies];
  const HAPPY = 1.4;
  const hearts = [];
  let petting = 0;
  let dogsNear = null;
  const addHeart = (dog, delay) => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex("item_heart"), alphaTest: 0.1, depthTest: false }));
    sprite.renderOrder = 2; // in front of the name tag
    sprite.scale.setScalar(dog === barfi ? 0.42 : 0.28);
    sprite.visible = false;
    scene.add(sprite);
    hearts.push({ sprite, dog, age: -delay, side: (hearts.length % 3) - 1 });
  };
  const pet = (list) => {
    if (petting > 0.4) return;
    petting = HAPPY;
    const [first] = list;
    hero.rotation.y = Math.atan2(first.g.position.x - pos.x, first.g.position.z - pos.z);
    list.forEach((dog, i) => {
      dog.happy = HAPPY;
      for (let n = 0; n < (dog === barfi ? 3 : 2); n++) addHeart(dog, i * 0.08 + n * 0.25);
    });
    onPet();
  };
  const affection = (dt) => {
    petting = Math.max(0, petting - dt);
    if (petting) limbs[1].rotation.x = -1.1 + (calm ? 0 : Math.sin(clock * 16) * 0.25);
    dogs.forEach((dog) => {
      dog.happy = Math.max(0, dog.happy - dt);
      if (!dog.happy) return;
      const at = dog.g.position;
      const turn = Math.atan2(pos.x - at.x, pos.z - at.z) - dog.g.rotation.y;
      dog.g.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 10);
    });
    for (let i = hearts.length - 1; i >= 0; i--) {
      const h = hearts[i];
      h.age += dt;
      h.sprite.visible = h.age > 0;
      const at = h.dog.g.position;
      const base = h.dog === barfi ? 1.25 : 0.75;
      const side = h.side * (h.dog === barfi ? 0.6 : 0.28);
      h.sprite.position.set(at.x + Math.cos(yaw) * side, GROUND + base + (calm ? 0.3 : h.age * 0.9), at.z - Math.sin(yaw) * side);
      if (h.age > 1) {
        scene.remove(h.sprite);
        h.sprite.material.dispose();
        hearts.splice(i, 1);
      }
    }
    const close = Math.hypot(pos.x - barfi.g.position.x, pos.z - barfi.g.position.z) < 5;
    if (close !== dogsNear) onDogs((dogsNear = close));
  };
  const hop = (dog) => (calm || !dog.happy ? 0 : Math.abs(Math.sin(dog.happy * 9)) * 0.22);

  let following = false;
  const family = (dt) => {
    const b = barfi.g.position;
    const away = Math.hypot(pos.x - b.x, pos.z - b.z);
    if (away > 12) gather(); // got stuck behind something
    following = away > (following ? 2.3 : 3.4);
    if (barfi.happy) trot(barfi, b.x, b.z, 0, dt);
    else if (following) trot(barfi, pos.x, pos.z, 5.6, dt);
    else if (away < 1.3) trot(barfi, b.x * 2 - pos.x, b.z * 2 - pos.z, 3, dt);
    else trot(barfi, b.x, b.z, 0, dt);

    b.y = GROUND + hop(barfi);

    // The puppies keep a loose ring around her that slowly turns.
    puppies.forEach((p, i) => {
      if (!calm) p.slot += dt * 0.35;
      const x = b.x + Math.sin(p.slot) * 1.2;
      const z = b.z + Math.cos(p.slot) * 1.2;
      const at = p.g.position;
      if (Math.hypot(at.x - b.x, at.z - b.z) > 6) at.set(b.x, GROUND, b.z);
      if (p.happy) {
        trot(p, at.x, at.z, 0, dt);
        at.y = GROUND + hop(p);
        return;
      }
      trot(p, x, z, 6.2, dt);
      at.y = GROUND + (calm ? 0 : Math.max(0, Math.sin(clock * 5 + i * 1.9)) * 0.14);
    });
  };

  const wander = (dt) =>
    sheep.forEach((s) => {
      s.wait -= dt;
      if (s.wait < 0) {
        s.walk = !s.walk;
        s.wait = 2 + Math.random() * 3;
        if (s.walk) s.dir = Math.random() * Math.PI * 2;
      }
      if (!s.walk) return;
      const x = s.g.position.x + Math.sin(s.dir) * dt * 0.8;
      const z = s.g.position.z + Math.cos(s.dir) * dt * 0.8;
      if (blocked(x, GROUND, z) || blocked(x + Math.sin(s.dir), GROUND, z + Math.cos(s.dir))) s.dir += 2;
      else s.g.position.set(x, GROUND, z);
      s.g.rotation.y = s.dir;
    });

  /* ---------- loop ---------- */
  let last = 0;
  let clock = 0;
  let told = 0;
  renderer.setAnimationLoop((now) => {
    const dt = Math.min((now - last) / 1000 || 0, 0.25);
    last = now;
    clock += dt;
    if (!paused) {
      // Small fixed-size slices keep walking speed and collisions right on slow devices.
      const slices = Math.ceil(dt / 0.03);
      for (let i = 0; i < slices; i++) {
        step(dt / slices);
        family(dt / slices);
      }
      affection(dt);
      checkNear();
      if (!calm) {
        wander(dt);
        clouds.position.x = Math.sin(clock * 0.02) * 14;
        tex("portal").offset.y = clock * 0.15;
        markers.children.forEach((m, i) => i % 2 && (m.position.y = GROUND + 2.4 + Math.sin(clock * 2 + i) * 0.12));
      }
    }
    if (dark01 !== darkGoal) {
      dark01 = calm ? darkGoal : dark01 + Math.sign(darkGoal - dark01) * Math.min(dt * 0.8, Math.abs(darkGoal - dark01));
      light();
    }
    follow();
    renderer.render(scene, camera);
    if (now - told > 200) {
      told = now;
      onMove(Math.floor(pos.x - MID), Math.floor(pos.y - GROUND), Math.floor(pos.z - MID));
    }
  });

  /* ---------- input ---------- */
  const stop = new AbortController();
  const on = (target, type, fn, opts) => target.addEventListener(type, fn, { signal: stop.signal, ...opts });
  const MOVE = /^(Key[WASD]|Arrow(Up|Down|Left|Right)|Space)$/;

  on(window, "keydown", (e) => {
    if (paused || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === "KeyF" && near && !e.repeat) {
      onOpen(near);
      return;
    }
    if (e.code === "KeyP" && dogsNear && !e.repeat) {
      pet(dogs);
      return;
    }
    if (!MOVE.test(e.code)) return;
    if (e.code === "Space" && e.target.closest?.("button, a")) return;
    e.preventDefault();
    keys.add(e.code);
  });
  on(window, "keyup", (e) => keys.delete(e.code));
  on(window, "blur", () => keys.clear());

  const canvas = renderer.domElement;
  const ray = new THREE.Raycaster();
  let drag = null;
  on(canvas, "pointerdown", (e) => {
    if (drag) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 };
    canvas.setPointerCapture(e.pointerId);
  });
  on(canvas, "pointermove", (e) => {
    if (e.pointerId !== drag?.id) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    drag.x = e.clientX;
    drag.y = e.clientY;
    yaw -= dx * 0.006;
    pitch = THREE.MathUtils.clamp(pitch + dy * 0.005, -0.1, 1.3);
  });
  on(canvas, "pointerup", (e) => {
    if (e.pointerId !== drag?.id) return;
    const tapped = drag.moved < 8;
    drag = null;
    if (!tapped || paused) return;
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera);
    const hit = ray.intersectObjects([...markers.children, ...dogs.map((d) => d.g)])[0]?.object;
    if (hit?.userData.id) {
      onOpen(hit.userData.id);
      return;
    }
    // Dogs are small, so a near miss on screen still counts.
    const reach = e.pointerType === "touch" ? 40 : 24;
    const petted = dogs
      .map((dog) => {
        let o = hit;
        while (o && o !== dog.g) o = o.parent;
        if (o) return { dog, d: -1 };
        const v = dog.g.position.clone().setY(dog.g.position.y + (dog === barfi ? 0.6 : 0.3)).project(camera);
        const d = v.z > 1 ? Infinity : Math.hypot(((v.x + 1) / 2) * r.width + r.left - e.clientX, ((1 - v.y) / 2) * r.height + r.top - e.clientY);
        return { dog, d };
      })
      .sort((a, b) => a.d - b.d)[0];
    if (petted.d < reach) pet([petted.dog]);
  });
  on(canvas, "pointercancel", () => (drag = null));

  const fit = () => {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.fov = w < h ? 75 : 60;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  const resize = new ResizeObserver(fit);
  resize.observe(host);
  fit();

  const halt = () => {
    keys.clear();
    stick.x = stick.y = 0;
  };

  return {
    setNight: (v) => (darkGoal = v ? 1 : 0),
    setPaused: (v) => {
      paused = v;
      if (v) halt();
    },
    setStick: (x, y) => Object.assign(stick, { x, y }),
    jump: () => (wantJump = true),
    pet: () => pet(dogs),
    travel(id) {
      const s = spots.find((p) => p.id === id);
      halt();
      vel.set(0, 0, 0);
      pos.set(s ? s.sx + s.f[0] : SPAWN.x, GROUND, s ? s.sz + s.f[1] : SPAWN.z);
      yaw = s ? Math.atan2(s.f[0], s.f[1]) : 0;
      hero.rotation.y = yaw + Math.PI;
      pitch = 0.42;
      distance = 7.5;
      gather();
    },
    dispose() {
      renderer.setAnimationLoop(null);
      stop.abort();
      resize.disconnect();
      scene.traverse((o) => {
        o.geometry?.dispose();
        [o.material].flat().forEach((m) => m?.dispose());
        if (o.isInstancedMesh || o.isLight) o.dispose();
      });
      [...textures.values(), ...extra].forEach((t) => t.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
