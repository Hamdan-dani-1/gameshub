
      const $ = (id) => document.getElementById(id);
      if (!window.THREE) {
        $("copy").textContent =
          "The 3D engine could not load. Check your internet connection and reload.";
        $("start").hidden = true;
        throw Error("three.js missing");
      }
      const T = THREE,
        R = new T.WebGLRenderer({ antialias: true });
      R.setPixelRatio(Math.min(devicePixelRatio, 1.75));
      R.shadowMap.enabled = true;
      R.shadowMap.type = T.PCFSoftShadowMap;
      document.body.prepend(R.domElement);
      const scene = new T.Scene(),
        cam = new T.PerspectiveCamera(62, 1, 0.1, 900);
      function tex(w, h, draw) {
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        draw(c.getContext("2d"));
        return new T.CanvasTexture(c);
      }
      const sky = tex(1024, 512, (g) => {
        const l = g.createLinearGradient(0, 0, 0, 512);
        [
          [0, "#14224a"],
          [0.35, "#6a5a92"],
          [0.47, "#e98a78"],
          [0.5, "#ffc47e"],
          [0.52, "#4a4438"],
          [1, "#20221c"],
        ].forEach((s) => l.addColorStop(...s));
        g.fillStyle = l;
        g.fillRect(0, 0, 1024, 512);
        const s = g.createRadialGradient(256, 238, 4, 256, 238, 90);
        s.addColorStop(0, "#fffbe0");
        s.addColorStop(0.15, "#ffd27a");
        s.addColorStop(1, "#ffb06000");
        g.fillStyle = s;
        g.fillRect(150, 140, 220, 200);
      });
      sky.mapping = T.EquirectangularReflectionMapping;
      scene.background = sky;
      scene.environment = new T.PMREMGenerator(R).fromEquirectangular(
        sky,
      ).texture;
      scene.fog = new T.Fog(0xd99284, 70, 360);
      scene.add(new T.HemisphereLight(0xffd9c4, 0x303828, 0.6));
      const sun = new T.DirectionalLight(0xffc08a, 1.3);
      sun.position.set(-18, 22, -10);
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      Object.assign(sun.shadow.camera, {
        left: -25,
        right: 25,
        top: 35,
        bottom: -35,
      });
      scene.add(sun);
      const speckle = (g, base, n) => {
        g.fillStyle = base;
        g.fillRect(0, 0, 512, 512);
        for (let i = 0; i < n; i++) {
          g.fillStyle = Math.random() < 0.5 ? "#ffffff12" : "#0003";
          g.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
        }
      };
      const asphalt = tex(512, 512, (g) => {
        speckle(g, "#3b3c42", 9000);
        g.fillStyle = "#e8e4d8";
        g.fillRect(10, 0, 9, 512);
        g.fillRect(493, 0, 9, 512);
        for (const x of [167, 337]) g.fillRect(x, 0, 8, 210);
      });
      const grass = tex(512, 512, (g) => speckle(g, "#47552f", 12000));
      function ground(w, map, rx, y) {
        map.wrapS = map.wrapT = T.RepeatWrapping;
        map.repeat.set(rx, 600 / 12);
        map.anisotropy = 8;
        const m = new T.Mesh(
          new T.PlaneGeometry(w, 600),
          new T.MeshStandardMaterial({
            map,
            roughness: 0.9,
            envMapIntensity: 0.25,
          }),
        );
        m.rotation.x = -Math.PI / 2;
        m.position.set(0, y, -260);
        m.receiveShadow = true;
        scene.add(m);
      }
      ground(12.6, asphalt, 1, 0);
      ground(500, grass, 40, -0.06);
      const mat = (color, o = {}) =>
        new T.MeshStandardMaterial({ color, roughness: 0.5, ...o });
      function mesh(geo, m, x, y, z, parent = scene) {
        const o = new T.Mesh(geo, m);
        o.position.set(x, y, z);
        o.castShadow = true;
        parent.add(o);
        return o;
      }
      const box = (w, h, d) => new T.BoxGeometry(w, h, d),
        cyl = (a, b, h, n = 16) => new T.CylinderGeometry(a, b, h, n);
      const moving = [];
      const steel = mat(0x9aa0a8, { metalness: 0.8, roughness: 0.35 });
      for (const x of [-7.3, 7.3]) {
        mesh(box(0.12, 0.3, 600), steel, x, 0.65, -260);
        for (let i = 0; i < 40; i++)
          moving.push(mesh(box(0.14, 0.8, 0.14), steel, x, 0.4, -i * 10));
      }
      const bark = mat(0x4b3426),
        leaf = mat(0x28442c, { roughness: 1 }),
        trunk = cyl(0.2, 0.3, 2),
        crown = new T.ConeGeometry(1.7, 5, 8);
      for (let i = 0; i < 50; i++) {
        const t = new T.Group(),
          s = 0.7 + Math.random();
        mesh(trunk, bark, 0, 1, 0, t);
        mesh(crown, leaf, 0, 4, 0, t);
        t.scale.setScalar(s);
        t.position.set((i % 2 ? 1 : -1) * (11 + Math.random() * 22), 0, -i * 8);
        scene.add(t);
        moving.push(t);
      }
      const lamp = mat(0xffe2a0, { emissive: 0xffc860 });
      for (let i = 0; i < 10; i++) {
        const p = new T.Group(),
          side = i % 2 ? 1 : -1;
        mesh(cyl(0.09, 0.14, 7), steel, 0, 3.5, 0, p);
        mesh(box(2, 0.1, 0.1), steel, -side, 7, 0, p);
        mesh(box(0.6, 0.16, 0.3), lamp, -side * 2, 6.95, 0, p);
        p.position.set(side * 8, 0, -i * 40);
        scene.add(p);
        moving.push(p);
      }
      function side(pts, w, m, parent) {
        const s = new T.Shape();
        s.moveTo(...pts[0]);
        pts.slice(1).forEach((p) => s.lineTo(...p));
        const g = new T.ExtrudeGeometry(s, {
          depth: w,
          bevelThickness: 0.12,
          bevelSize: 0.08,
          bevelSegments: 4,
        });
        g.translate(0, 0, -w / 2);
        g.rotateY(-Math.PI / 2);
        return mesh(g, m, 0, 0, 0, parent);
      }
      const rubber = mat(0x101114, { roughness: 0.9 }),
        glass = mat(0x0b1520, { metalness: 0.9, roughness: 0.05 }),
        head = mat(0xffffff, { emissive: 0xfff0b0 }),
        tyre = cyl(0.4, 0.4, 0.32, 24),
        rim = cyl(0.24, 0.24, 0.34, 12);
      function car(color, type) {
        const c = new T.Group(),
          paint = mat(color, { metalness: 0.65, roughness: 0.22 });
        c.wheels = [];
        side(
          [
            [-2.2, 0.35],
            [-2.2, 0.68],
            [-1.6, 0.86],
            [-0.8, 0.98],
            [1.7, 1.04],
            [2.2, 0.92],
            [2.2, 0.35],
          ],
          1.7,
          paint,
          c,
        );
        side(
          [
            [-0.9, 0.98],
            [-0.2, 1.42],
            [0.75, 1.45],
            [1.55, 1.02],
          ],
          1.45,
          glass,
          c,
        );
        mesh(box(1.5, 0.07, 0.95), paint, 0, 1.52, 0.28, c);
        c.tail = mat(0x990000, { emissive: 0xaa0000 });
        for (const x of [-0.65, 0.65]) {
          mesh(box(0.45, 0.14, 0.08), head, x, 0.68, -2.3, c);
          mesh(box(0.5, 0.14, 0.08), c.tail, x, 0.8, 2.3, c);
        }
        for (const x of [-0.94, 0.94])
          for (const z of [-1.4, 1.4]) {
            const w = new T.Group();
            w.position.set(x, 0.4, z);
            mesh(tyre, rubber, 0, 0, 0, w).rotation.z = Math.PI / 2;
            mesh(rim, steel, 0, 0, 0, w).rotation.z = Math.PI / 2;
            mesh(box(0.36, 0.08, 0.44), rubber, 0, 0, 0, w);
            c.add(w);
            c.wheels.push(w);
          }
        if (type === "sport") {
          mesh(box(1.9, 0.08, 0.45), paint, 0, 1.32, 2, c);
          for (const x of [-0.6, 0.6])
            mesh(box(0.08, 0.3, 0.15), rubber, x, 1.15, 2, c);
        }
        if (type === "truck")
          mesh(box(2.1, 2, 3.1), mat(0xd8dade), 0, 2, 0.75, c);
        scene.add(c);
        return c;
      }
      const me = car(0xd4142a, "sport");
      const colors = [
        0x1c5fd0, 0xe8e8ec, 0x15171c, 0xf2a900, 0x16865a, 0x7a8089, 0x6b3fb5,
        0x1c5fd0, 0xe8e8ec, 0x9aa0a8,
      ];
      const traffic = colors.map((c, i) => {
        const t = car(c, i % 5 === 3 ? "truck" : "");
        t.visible = false;
        return t;
      });
      let mode = "menu",
        v = 0,
        x = 0,
        vx = 0,
        hp,
        nitro,
        score,
        gap,
        inv,
        shake = 0,
        msgT = 0,
        dist,
        last = 0,
        muted = false,
        ac,
        osc,
        vol,
        keys = {},
        best = 0;
      try {
        best = +localStorage.getItem("turbo-best") || 0;
      } catch {}
      const bestText = () => ($("best").textContent = "Best " + best);
      bestText();
      function spawn(z) {
        const t = traffic.find((t) => !t.visible),
          lane = (Math.random() * 3) | 0;
        if (
          !t ||
          traffic.some(
            (o) =>
              o.visible && o.lane === lane && Math.abs(o.position.z - z) < 30,
          )
        )
          return;
        t.lane = lane;
        t.speed = [18, 22, 26][lane];
        t.position.set((lane - 1) * 4, 0, z);
        t.visible = true;
      }
      function say(s) {
        $("msg").textContent = s;
        msgT = 1;
      }
      function audio() {
        if (ac) {
          ac.resume();
          return;
        }
        const C = window.AudioContext || window.webkitAudioContext;
        if (!C) return;
        ac = new C();
        const f = ac.createBiquadFilter();
        f.frequency.value = 500;
        vol = ac.createGain();
        vol.gain.value = 0;
        f.connect(vol).connect(ac.destination);
        osc = ["sawtooth", "square"].map((type) => {
          const o = ac.createOscillator();
          o.type = type;
          o.connect(f);
          o.start();
          return o;
        });
      }
      function crash() {
        if (!ac || muted) return;
        const b = ac.createBuffer(1, ac.sampleRate * 0.4, ac.sampleRate),
          d = b.getChannelData(0);
        for (let i = 0; i < d.length; i++)
          d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
        const s = ac.createBufferSource(),
          g = ac.createGain();
        s.buffer = b;
        g.gain.value = 0.4;
        s.connect(g).connect(ac.destination);
        s.start();
      }
      function start() {
        v = 20;
        x = vx = score = inv = shake = gap = dist = msgT = 0;
        hp = nitro = 100;
        keys = {};
        traffic.forEach((t) => (t.visible = false));
        [-60, -100, -145, -190, -240, -290].forEach(spawn);
        mode = "play";
        $("menu").style.display = "none";
        $("start").blur();
        focus();
        audio();
      }
      function over() {
        mode = "over";
        if (score > best) {
          best = score | 0;
          try {
            localStorage.setItem("turbo-best", best);
          } catch {}
        }
        bestText();
        $("title").textContent = "Wrecked";
        $("copy").textContent =
          `You scored ${score | 0} over ${(dist / 1000).toFixed(2)} km.`;
        $("start").textContent = "Race again";
        $("menu").style.display = "grid";
      }
      $("start").onclick = () => {
        if (mode === "pause") {
          mode = "play";
          $("menu").style.display = "none";
          $("start").blur();
          if (ac) ac.resume();
        } else start();
      };
      function pause() {
        if (mode !== "play") return;
        mode = "pause";
        keys = {};
        $("title").textContent = "Paused";
        $("copy").textContent = "Take a breather.";
        $("start").textContent = "Resume";
        $("menu").style.display = "grid";
        if (ac) ac.suspend();
      }
      addEventListener("keydown", (e) => {
        if (/Arrow|Space/.test(e.code)) e.preventDefault();
        keys[e.code] = 1;
        if (e.code === "KeyP") pause();
        if (e.code === "KeyM") muted = !muted;
      });
      addEventListener("keyup", (e) => (keys[e.code] = 0));
      addEventListener("blur", () => (keys = {}));
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) pause();
      });
      document.querySelectorAll("[data-k]").forEach((b) => {
        b.onpointerdown = (e) => {
          e.preventDefault();
          keys[b.dataset.k] = 1;
        };
        b.onpointerup =
          b.onpointercancel =
          b.onpointerleave =
            () => (keys[b.dataset.k] = 0);
        b.oncontextmenu = (e) => e.preventDefault();
      });
      function hit(dmg) {
        hp = Math.max(0, hp - dmg);
        inv = 1.2;
        shake = 0.6;
        crash();
        if (navigator.vibrate) navigator.vibrate(150);
      }
      function update(dt) {
        const gas = keys.ArrowUp || keys.KeyW,
          brake = keys.ArrowDown || keys.KeyS,
          boost = keys.Space && nitro > 0,
          dir =
            (keys.ArrowRight || keys.KeyD ? 1 : 0) -
            (keys.ArrowLeft || keys.KeyA ? 1 : 0);
        nitro = Math.max(0, Math.min(100, nitro + (boost ? -30 : 6) * dt));
        if (boost) v += (88 - v) * 0.35 * dt;
        else if (gas && v < 70) v += (1 + 17 * (1 - v / 70)) * dt;
        else v -= (2 + v * 0.04) * dt;
        if (brake) v -= 38 * dt;
        if (Math.abs(x) > 5.3) {
          v -= v * 0.6 * dt;
          shake = Math.max(shake, v / 300);
        }
        v = Math.max(0, v);
        vx += (((dir * Math.min(v, 28)) / 28) * 9 - vx) * Math.min(1, dt * 6);
        x += vx * dt;
        if (Math.abs(x) > 6.2) {
          x = Math.sign(x) * 6.2;
          vx = -vx * 0.4;
          if (inv <= 0 && v > 10) {
            hit(8);
            v *= 0.75;
            say("Guardrail!");
          }
        }
        dist += v * dt;
        score += v * dt * (v > 55 ? 2 : 1);
        gap += v * dt;
        inv -= dt;
        if (gap > Math.max(24, 48 - dist / 200)) {
          gap = 0;
          spawn(-300);
        }
        for (const t of traffic) {
          if (!t.visible) continue;
          const p = t.position,
            before = p.z;
          p.z += (v - t.speed) * dt;
          t.wheels.forEach((w) => (w.rotation.x -= (t.speed * dt) / 0.4));
          const dx = Math.abs(p.x - x);
          if (dx < 2 && Math.abs(p.z) < 4.5) {
            if (inv <= 0) {
              hit(18 + Math.abs(v - t.speed) * 0.7);
              vx = x > p.x ? 7 : -7;
              v = t.speed * 0.7;
              say("Crash!");
            }
            p.z = p.z < 0 ? -4.6 : 4.6;
          } else if (before < 0 && p.z >= 0 && dx < 4.2 && v - t.speed > 14) {
            score += 250;
            nitro = Math.min(100, nitro + 12);
            say("Near miss +250");
          }
          if (p.z > 20 || p.z < -340) t.visible = false;
        }
        me.tail.emissive.setHex(brake ? 0xff2020 : 0x770000);
        if (hp <= 0) over();
      }
      function resize() {
        R.setSize(innerWidth, innerHeight);
        cam.aspect = innerWidth / innerHeight;
        cam.updateProjectionMatrix();
      }
      addEventListener("resize", resize);
      resize();
      function frame(t) {
        requestAnimationFrame(frame);
        const dt = Math.min(0.05, (t - last) / 1000 || 0);
        last = t;
        if (mode === "play") update(dt);
        const live = mode === "play" ? v : 0,
          roll = mode === "menu" ? 14 : live;
        asphalt.offset.y = (asphalt.offset.y + (roll * dt) / 12) % 1;
        grass.offset.y = asphalt.offset.y;
        for (const o of moving) {
          o.position.z += roll * dt;
          if (o.position.z > 14) o.position.z -= 400;
        }
        me.position.x = x;
        me.rotation.set(0, -vx * 0.028, vx * 0.006);
        me.wheels.forEach((w) => (w.rotation.x -= (roll * dt) / 0.4));
        shake = Math.max(0, shake - dt);
        const j = () => (Math.random() - 0.5) * shake * 0.6,
          tall = cam.aspect < 1;
        cam.position.set(
          x * 0.8 + j(),
          tall ? 4.3 : 3.2 + j(),
          tall ? 10.5 : 7.4,
        );
        cam.lookAt(x * 0.9, 1, -8);
        cam.fov = (tall ? 72 : 60) + live * 0.22;
        cam.updateProjectionMatrix();
        const gear = Math.min(6, (1 + v / 13) | 0),
          rev = Math.min(1, (v - (gear - 1) * 13) / (gear < 6 ? 13 : 23));
        if (osc) {
          const f = 48 + gear * 5 + rev * 105;
          osc[0].frequency.value = f;
          osc[1].frequency.value = f / 2;
          vol.gain.value = mode === "play" && !muted ? 0.07 : 0;
        }
        $("score").textContent = (score || 0) | 0;
        $("kmh").textContent = (v * 3.6) | 0;
        $("gear").textContent = "Gear " + gear;
        $("rpm").style.width = 20 + rev * 80 + "%";
        $("hp").style.width = (hp ?? 100) + "%";
        $("ni").style.width = (nitro ?? 100) + "%";
        $("vig").style.opacity = 0.25 + live / 150;
        msgT = Math.max(0, msgT - dt);
        $("msg").style.opacity = msgT > 0 ? 1 : 0;
        R.render(scene, cam);
      }
      requestAnimationFrame(frame);
    
