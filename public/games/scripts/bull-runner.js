
      const $ = (id) => document.getElementById(id);
      if (!window.THREE) {
        $("copy").textContent =
          "The 3D engine could not load. Check your internet and reload.";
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
        cam = new T.PerspectiveCamera(48, 1, 0.1, 500);
      function tex(w, h, draw) {
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        draw(c.getContext("2d"));
        return new T.CanvasTexture(c);
      }
      scene.background = tex(8, 256, (g) => {
        const l = g.createLinearGradient(0, 0, 0, 256);
        l.addColorStop(0, "#4d77b8");
        l.addColorStop(0.45, "#f6c38a");
        l.addColorStop(1, "#e8955f");
        g.fillStyle = l;
        g.fillRect(0, 0, 8, 256);
      });
      scene.fog = new T.Fog(0xeeb184, 40, 110);
      scene.add(new T.HemisphereLight(0xffe6cc, 0x55402c, 0.75));
      const sun = new T.DirectionalLight(0xffc48a, 1.1);
      sun.position.set(-8, 14, 9);
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      Object.assign(sun.shadow.camera, {
        left: -16,
        right: 20,
        top: 14,
        bottom: -12,
      });
      scene.add(sun);
      const mats = {},
        M = (c) =>
          mats[c] ||
          (mats[c] = new T.MeshStandardMaterial({ color: c, roughness: 0.75 }));
      const B = new T.BoxGeometry(1, 1, 1),
        S = new T.SphereGeometry(1, 20, 14),
        C = new T.CylinderGeometry(1, 1, 1, 14),
        K = new T.ConeGeometry(1, 1, 12),
        L = new T.CylinderGeometry(1, 0.68, 1, 12);
      function m(g, c, p, s, par = scene) {
        const o = new T.Mesh(g, M(c));
        o.position.set(...p);
        o.scale.set(...s);
        o.castShadow = o.receiveShadow = true;
        par.add(o);
        return o;
      }
      function group(par, x, y, z) {
        const g = new T.Group();
        g.position.set(x, y, z);
        par.add(g);
        return g;
      }
      function ground(color, depth, z, y) {
        const map = tex(256, 256, (g) => {
          g.fillStyle = color;
          g.fillRect(0, 0, 256, 256);
          for (let i = 0; i < 2500; i++) {
            g.fillStyle = Math.random() < 0.5 ? "#ffffff18" : "#0000002a";
            g.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
          }
        });
        map.wrapS = map.wrapT = T.RepeatWrapping;
        map.repeat.set(25, depth / 8);
        const o = new T.Mesh(
          new T.PlaneGeometry(200, depth),
          new T.MeshStandardMaterial({ map, roughness: 1 }),
        );
        o.rotation.x = -Math.PI / 2;
        o.position.set(0, y, z);
        o.receiveShadow = true;
        scene.add(o);
        return map;
      }
      const maps = [
        ground("#6f7a3c", 200, -60, -0.03),
        ground("#a9744a", 5.6, 0, 0),
      ];
      const moving = [];
      for (let i = 0; i < 30; i++) {
        const f = group(scene, i * 2 - 20, 0, -3.4);
        m(B, "#6b4124", [0, 0.5, 0], [0.16, 1, 0.16], f);
        for (const y of [0.45, 0.8])
          m(B, "#8a5a32", [1, y, 0], [2, 0.1, 0.08], f);
        moving.push(f);
      }
      for (let i = 0; i < 10; i++) {
        const h = group(scene, i * 6 - 20, 0, -11 - (i % 3) * 2),
          t = 3 + (i % 3);
        m(
          B,
          ["#f1e2c4", "#e9b77d", "#d98c6a"][i % 3],
          [0, t / 2, 0],
          [4, t, 3],
          h,
        );
        m(K, "#a8432b", [0, t + 0.8, 0], [3.2, 1.6, 2.6], h).rotation.y =
          Math.PI / 4;
        for (const x of [-1, 1])
          m(B, "#4a3428", [x, t * 0.6, 1.52], [0.7, 0.9, 0.05], h);
        m(C, "#5a3b25", [3, 1, 1], [0.15, 2, 0.15], h);
        m(S, "#3f6334", [3, 2.4, 1], [1, 1.2, 1], h);
        moving.push(h);
      }
      for (let i = 0; i < 8; i++)
        m(K, "#8c6f7a", [i * 18 - 60, 5, -55], [14, 10 + (i % 3) * 4, 6]);
      function limb(par, pos, len, r, c) {
        const g = group(par, ...pos);
        m(L, c, [0, -len / 2, 0], [r, len, r], g);
        m(S, c, [0, 0, 0], [r, r, r], g);
        return g;
      }
      const man = group(scene, 0, 0, 0),
        hips = group(man, 0, 0.95, 0),
        upper = group(hips, 0, 0, 0);
      m(S, "#27313f", [0, 0, 0], [0.19, 0.16, 0.23], hips);
      m(L, "#d93b30", [0, 0.36, 0], [0.25, 0.62, 0.27], upper);
      m(S, "#d93b30", [0, 0.64, 0], [0.24, 0.15, 0.3], upper);
      m(S, "#d8a076", [0.03, 0.97, 0], [0.17, 0.2, 0.17], upper);
      m(S, "#2b1a12", [-0.01, 1.06, 0], [0.19, 0.14, 0.19], upper);
      m(S, "#111111", [0.19, 1, 0.07], [0.025, 0.025, 0.025], upper);
      const legs = [-0.14, 0.14].map((z) => {
        const a = limb(hips, [0, 0, z], 0.48, 0.12, "#27313f"),
          b = limb(a, [0, -0.48, 0], 0.45, 0.09, "#27313f");
        m(B, "#f2f2f2", [0.09, -0.47, 0], [0.32, 0.12, 0.16], b);
        return [a, b];
      });
      const arms = [-0.33, 0.33].map((z) => {
        const a = limb(upper, [0, 0.62, z], 0.34, 0.085, "#d93b30"),
          b = limb(a, [0, -0.34, 0], 0.32, 0.065, "#d8a076");
        return [a, b];
      });
      const bull = group(scene, -4, 0, 0),
        body = group(bull, 0, 0, 0),
        hide = "#241a16";
      m(S, hide, [-0.1, 1.15, 0], [1.15, 0.66, 0.56], body);
      m(S, hide, [0.45, 1.42, 0], [0.7, 0.65, 0.6], body);
      m(S, hide, [-0.85, 1.2, 0], [0.55, 0.55, 0.48], body);
      const headG = group(body, 1.2, 1.25, 0);
      m(S, hide, [0, 0, 0], [0.45, 0.42, 0.38], headG);
      m(S, "#4a372c", [0.36, -0.2, 0], [0.27, 0.22, 0.26], headG);
      for (const z of [-1, 1]) {
        const curve = new T.QuadraticBezierCurve3(
          new T.Vector3(0, 0.25, z * 0.25),
          new T.Vector3(0, 0.3, z * 0.85),
          new T.Vector3(0.45, 0.65, z * 0.7),
        );
        const horn = new T.Mesh(
          new T.TubeGeometry(curve, 12, 0.07, 8),
          M("#efe4c8"),
        );
        horn.castShadow = true;
        headG.add(horn);
        m(S, "#ff2a12", [0.36, 0.08, z * 0.2], [0.06, 0.05, 0.05], headG);
        m(S, "#0a0605", [0.61, -0.18, z * 0.1], [0.04, 0.05, 0.05], headG);
      }
      const tail = limb(body, [-1.35, 1.45, 0], 0.8, 0.05, hide);
      const hooves = [
        [0.65, -0.32],
        [0.65, 0.32],
        [-0.85, -0.3],
        [-0.85, 0.3],
      ].map(([x, z]) => {
        const a = limb(bull, [x, 0.98, z], 0.52, 0.18, hide),
          b = limb(a, [0, -0.52, 0], 0.42, 0.1, hide);
        m(C, "#0c0907", [0, -0.42, 0], [0.11, 0.12, 0.11], b);
        return [a, b];
      });
      const dust = Array.from({ length: 40 }, () => {
        const o = m(S, "#d9b184", [0, -5, 0], [0.08, 0.08, 0.08]);
        o.castShadow = false;
        o.life = 0;
        return o;
      });
      function puff(x, y, n) {
        for (const o of dust) {
          if (n <= 0) break;
          if (o.life <= 0) {
            o.life = 0.5;
            o.position.set(x, y, (Math.random() - 0.5) * 0.8);
            o.vy = Math.random() * 1.6;
            n--;
          }
        }
      }
      let mode = "menu",
        y = 0,
        vy = 0,
        jumps = 0,
        sl = 0,
        hp = 3,
        dist = 0,
        coins = 0,
        speed = 7.5,
        spawnIn = 0,
        shake = 0,
        run = 0,
        last = 0,
        clock = 0,
        obs = [],
        gold = [],
        muted = false,
        ac,
        best = 0;
      let held = false,
        buf = 0,
        squash = 0,
        flip = 0,
        stun = 0,
        slow = 0,
        combo = 0,
        magnet = 0,
        beat = 0,
        step = 0,
        debris = [];
      function say(t) {
        const e = $("msg");
        e.textContent = t;
        e.classList.remove("pop");
        void e.offsetWidth;
        e.classList.add("pop");
      }
      function smash(o, f) {
        if (o.broke || o.type === "pit" || o.type === "beam") return;
        o.broke = true;
        o.g.updateMatrixWorld(true);
        const parts = [];
        o.g.traverse((q) => q.isMesh && parts.push(q));
        for (const q of parts) {
          scene.attach(q);
          debris.push({
            q,
            vx: (Math.random() - 0.3) * f,
            vy: 3 + Math.random() * f,
            vz: (Math.random() - 0.5) * f,
            sp: (Math.random() - 0.5) * 14,
            life: 2,
          });
        }
      }
      try {
        best = +localStorage.getItem("bull-best-3d") || 0;
      } catch {}
      $("best").textContent = best;
      function tone(f, d = 0.1, type = "square", v = 0.05) {
        if (muted || !ac) return;
        const o = ac.createOscillator(),
          g = ac.createGain();
        o.type = type;
        o.frequency.value = f;
        g.gain.setValueAtTime(v, ac.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + d);
        o.connect(g).connect(ac.destination);
        o.start();
        o.stop(ac.currentTime + d);
      }
      const hearts = () =>
        ($("hp").textContent = "❤️".repeat(hp) + "🖤".repeat(3 - hp));
      const types = {
        hurdle: [0.4, 0.9],
        rock: [1, 0.75],
        barrel: [0.85, 0.85],
        crates: [0.85, 2.3],
        pit: [2.2, 0],
        beam: [0.6, 1.7],
      };
      function spawn() {
        const pool =
            dist < 60 ? ["hurdle", "rock", "barrel"] : Object.keys(types),
          type = pool[(Math.random() * pool.length) | 0],
          [w, h] = types[type],
          g = group(scene, 20, 0, 0);
        if (type === "hurdle") {
          for (const z of [-1, 1])
            m(B, "#5b351c", [0, 0.45, z], [0.14, 0.9, 0.14], g);
          m(B, "#f0b23c", [0, 0.8, 0], [0.18, 0.2, 2.3], g);
        }
        if (type === "rock") {
          m(S, "#77756b", [0, 0.25, 0], [0.55, 0.55, 0.7], g);
          m(S, "#8b887c", [0.15, 0.45, 0.3], [0.3, 0.3, 0.35], g);
        }
        let roll;
        if (type === "barrel") {
          roll = group(g, 0, 0.43, 0);
          m(C, "#9a4a24", [0, 0, 0], [0.43, 1.5, 0.43], roll).rotation.x =
            Math.PI / 2;
          for (const z of [-0.5, 0.5])
            m(C, "#33302c", [0, 0, z], [0.45, 0.1, 0.45], roll).rotation.x =
              Math.PI / 2;
          m(B, "#d99b50", [0, 0, 0.76], [0.7, 0.12, 0.03], roll);
        }
        if (type === "crates")
          for (const q of [0.38, 1.15, 1.92])
            m(B, "#b5793a", [0, q, 0], [0.8, 0.74, 1.3], g);
        if (type === "pit") {
          m(B, "#140b06", [0, 0.015, 0], [w, 0.02, 4], g);
          for (const x of [-1.15, 1.15])
            m(B, "#6b4124", [x, 0.06, 0], [0.15, 0.1, 4], g);
        }
        if (type === "beam") {
          for (const z of [-1.6, 1.6])
            m(B, "#5b351c", [0, 1, z], [0.2, 2, 0.2], g);
          m(B, "#7d4b27", [0, 1.5, 0], [0.5, 0.45, 3.4], g);
          m(B, "#ffd35c", [0, 1.34, 0], [0.52, 0.1, 3.4], g);
        }
        obs.push({ g, type, w, h, roll, hit: false });
        for (let i = -1; i < 2; i++) {
          const c = m(
            C,
            "#ffcc22",
            [
              20 + i * 1.1,
              type === "beam"
                ? 0.6
                : type === "crates"
                  ? 3.4 - Math.abs(i) * 0.4
                  : 2 - Math.abs(i) * 0.45,
              0,
            ],
            [0.22, 0.06, 0.22],
          );
          c.rotation.x = Math.PI / 2;
          gold.push(c);
        }
        spawnIn = speed * (1.05 + Math.random() * 0.6);
      }
      function jump() {
        if (mode !== "play") return;
        if (jumps > 1) {
          buf = 0.14;
          return;
        }
        vy = jumps ? 9.5 : 10.5;
        if (jumps) flip = 1;
        buf = 0;
        jumps++;
        sl = 0;
        puff(0, y + 0.1, 8);
        tone(jumps > 1 ? 620 : 440, 0.12, "triangle");
      }
      function slide() {
        if (mode !== "play") return;
        sl = 0.75;
        if (y > 0) vy = -14;
        tone(180, 0.15, "sawtooth", 0.03);
      }
      function start() {
        obs.forEach((o) => scene.remove(o.g));
        gold.forEach((c) => scene.remove(c));
        obs = [];
        gold = [];
        y =
          vy =
          jumps =
          sl =
          dist =
          coins =
          shake =
          combo =
          magnet =
          stun =
          slow =
          flip =
          squash =
          buf =
            0;
        hp = 3;
        speed = 8.5;
        debris.forEach((d) => scene.remove(d.q));
        debris = [];
        spawnIn = 2;
        bull.position.x = -4;
        hearts();
        $("coins").textContent = 0;
        mode = "play";
        $("menu").style.display = "none";
        $("start").blur();
        focus();
        const A = window.AudioContext || window.webkitAudioContext;
        if (!ac && A) ac = new A();
        if (ac) ac.resume();
      }
      function menu(title, text, btn) {
        $("title").textContent = title;
        $("copy").textContent = text;
        $("start").textContent = btn;
        $("menu").style.display = "grid";
      }
      function pause() {
        if (mode === "play") {
          mode = "pause";
          menu("Paused", "The bull is waiting.", "Resume");
        }
      }
      $("start").onclick = () => {
        if (mode === "pause") {
          mode = "play";
          $("menu").style.display = "none";
          $("start").blur();
        } else start();
      };
      $("jump").onpointerdown = (e) => {
        e.preventDefault();
        held = true;
        jump();
      };
      for (const n of ["pointerup", "pointercancel", "pointerleave"])
        $("jump").addEventListener(n, () => (held = false));
      addEventListener("keyup", (e) => {
        if (["Space", "ArrowUp", "KeyW"].includes(e.code)) held = false;
      });
      $("slide").onpointerdown = (e) => {
        e.preventDefault();
        slide();
      };
      addEventListener("keydown", (e) => {
        if (/Space|Arrow/.test(e.code)) e.preventDefault();
        if (e.repeat) return;
        if (["Space", "ArrowUp", "KeyW"].includes(e.code)) {
          held = true;
          jump();
        }
        if (["ArrowDown", "KeyS"].includes(e.code)) slide();
        if (e.code === "KeyP") pause();
        if (e.code === "KeyM") muted = !muted;
      });
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) pause();
      });
      function over() {
        mode = "over";
        const d = dist | 0,
          record = d > best;
        if (record) {
          best = d;
          try {
            localStorage.setItem("bull-best-3d", best);
          } catch {}
        }
        $("best").textContent = best;
        menu(
          "Caught!",
          `You ran ${d} m and grabbed ${coins} coins.${record ? " New record!" : ""}`,
          "Run again",
        );
      }
      function update(dt) {
        dist += speed * dt;
        speed = Math.min(13, 8.5 + dist / 110);
        buf -= dt;
        magnet -= dt;
        vy -= (vy > 0 ? (held ? 26 : 42) : 48) * dt;
        y += vy * dt;
        if (y <= 0) {
          const hard = vy < -4;
          if (hard) {
            squash = Math.min(0.3, -vy * 0.022);
            puff(0, 0.1, 10);
            tone(80, 0.08, "sine", 0.1);
          }
          y = vy = jumps = flip = 0;
          if (hard && buf > 0) jump();
        }
        beat -= dt;
        if (beat <= 0) {
          beat += 0.15;
          const n = step++ % 16,
            f = [
              196, 0, 247, 294, 0, 247, 330, 294, 175, 0, 220, 262, 0, 330, 294,
              262,
            ][n];
          if (f) tone(f, 0.13, "triangle", 0.045);
          if (n % 4 === 0) tone(65, 0.14, "sine", 0.2);
          if (n % 2) tone(6000, 0.02, "square", 0.008);
        }
        sl = Math.max(0, sl - dt);
        spawnIn -= speed * dt;
        if (spawnIn <= 0) spawn();
        for (const o of obs) {
          o.g.position.x -= (speed + (o.roll ? 2 : 0)) * dt;
          if (o.roll) o.roll.rotation.z += ((speed + 2) * dt) / 0.43;
          const d = Math.abs(o.g.position.x),
            touch =
              o.type === "pit"
                ? d < o.w / 2 - 0.2 && y < 0.1
                : d < o.w / 2 + 0.2 &&
                  (o.type === "beam"
                    ? y + (sl ? 0.8 : 1.8) > 1.3 && y < 1.7
                    : y < o.h - 0.15);
          if (touch && stun > 0) o.passed = true;
          if (touch && !o.hit && stun <= 0) {
            o.hit = true;
            hp--;
            shake = 0.7;
            stun = 0.9;
            slow = 0.25;
            combo = 0;
            smash(o, 8);
            puff(0, 0.8, 16);
            tone(90, 0.35, "sawtooth", 0.15);
            if (navigator.vibrate) navigator.vibrate(120);
            hearts();
            if (hp <= 0) {
              over();
              return;
            }
          }
          if (!o.hit && !o.passed && o.g.position.x < -1) {
            o.passed = true;
            combo++;
            $("coins").textContent = coins += Math.min(combo, 5);
            if (combo % 5 === 0) {
              magnet = 6;
              say("Coin magnet!");
            } else say(combo > 1 ? "Perfect x" + combo : "Nice!");
          }
          if (o.g.position.x < bull.position.x + 1.7) smash(o, 11);
        }
        for (const c of gold) {
          c.position.x -= speed * dt;
          c.rotation.z += 4 * dt;
          if (magnet > 0 && c.position.x < 7 && c.position.x > -2) {
            const k = Math.min(1, dt * 9);
            c.position.x -= c.position.x * k;
            c.position.y += (y + 1 - c.position.y) * k;
          }
          if (
            Math.abs(c.position.x) < 0.5 &&
            Math.abs(c.position.y - y - (sl ? 0.4 : 1)) < 0.9
          ) {
            $("coins").textContent = ++coins;
            tone(1100, 0.07, "sine");
            c.position.x = -99;
          }
        }
        obs = obs.filter(
          (o) => o.g.position.x > -20 || (scene.remove(o.g), false),
        );
        gold = gold.filter(
          (c) => c.position.x > -20 || (scene.remove(c), false),
        );
        $("score").textContent = dist | 0;
      }
      function animate(dt, v) {
        const prev = Math.sin(run);
        run += v * dt * 1.5;
        clock += dt;
        const s = Math.sin(run),
          air = y > 0,
          sliding = sl > 0 && !air;
        const down = mode === "over",
          k = Math.min(1, dt * 20),
          to = (o, a) => (o.rotation.z += (a - o.rotation.z) * k);
        squash = Math.max(0, squash - dt * 1.8);
        flip = Math.max(0, flip - dt * 2.4);
        stun = Math.max(0, stun - dt);
        const st = air ? Math.max(-0.08, Math.min(0.14, vy * 0.012)) : 0;
        man.scale.set(
          1 + squash * 0.6 - st * 0.5,
          1 - squash + st,
          1 + squash * 0.6,
        );
        man.visible = down || !(stun > 0 && (stun * 14) % 2 < 1);
        man.rotation.z += ((down ? -1.5 : 0) - man.rotation.z) * k * 0.5;
        man.position.y = down
          ? 0.2
          : y + (air || sliding ? 0 : Math.abs(Math.cos(run)) * 0.12);
        hips.position.y +=
          ((sliding ? 0.3 : 0.95 - squash * 0.8) - hips.position.y) * k;
        hips.rotation.z = flip > 0 ? -(1 - flip) * Math.PI * 2 : 0;
        to(
          upper,
          sliding
            ? 1.25
            : stun > 0.5
              ? -0.8
              : -0.15 - v * 0.012 + Math.sin(run * 2) * 0.05,
        );
        upper.rotation.y = air || sliding ? 0 : Math.sin(run) * 0.2;
        legs.forEach(([a, b], i) => {
          const q = run + i * Math.PI,
            tuck = flip > 0;
          to(
            a,
            sliding
              ? 1.45 + i * 0.2
              : tuck
                ? 1.7
                : air
                  ? vy > 0
                    ? i
                      ? -0.5
                      : 1.2
                    : i
                      ? 0.25
                      : 0.65
                  : Math.sin(q) * 1.05,
          );
          to(
            b,
            sliding
              ? -i * 0.6
              : tuck
                ? -2.2
                : air
                  ? vy > 0
                    ? i
                      ? -1.1
                      : -1.7
                    : -0.4
                  : -0.25 - Math.max(0, Math.cos(q)) * 1.7,
          );
        });
        arms.forEach(([a, b], i) => {
          to(
            a,
            stun > 0.4
              ? 2.6 + Math.sin(clock * 30 + i * 3)
              : air
                ? i
                  ? 2.4
                  : -1
                : -Math.sin(run + i * Math.PI) * 1.1,
          );
          to(b, sliding ? 0.4 : 1.5);
        });
        const g = run * 0.85;
        hooves.forEach(([a, b], i) => {
          const q = g + (i > 1 ? 2.4 : 0) + (i % 2) * 0.5;
          a.rotation.z = Math.sin(q) * 0.7;
          b.rotation.z = (i > 1 ? 1 : -1) * Math.max(0, Math.cos(q)) * 1.1;
        });
        body.position.y = Math.abs(Math.sin(g)) * 0.14;
        body.rotation.z = Math.cos(g) * 0.05;
        headG.rotation.z = -0.2 + Math.sin(g) * 0.1;
        tail.rotation.z = -0.8 + Math.sin(g) * 0.4;
        const target = mode === "over" ? -1.6 : -(2 + hp * 0.65);
        bull.position.x += (target - bull.position.x) * Math.min(1, dt * 3);
        if (v && Math.sign(prev) !== Math.sign(s)) {
          puff(bull.position.x - 0.8, 0.1, 3);
          if (mode === "play") tone(55, 0.09, "sine", 0.12);
        }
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
        let dt = Math.min(0.04, (t - last) / 1000 || 0);
        last = t;
        if (mode === "pause") return R.render(scene, cam);
        if (slow > 0) {
          slow -= dt;
          dt *= 0.35;
        }
        if (mode === "play") update(dt);
        const v = mode === "play" ? speed : mode === "menu" ? 6 : 0;
        for (const map of maps)
          map.offset.x = (map.offset.x + (v * dt) / 8) % 1;
        for (const o of moving) {
          o.position.x -= v * dt;
          if (o.position.x < -30) o.position.x += 60;
        }
        for (const o of dust)
          if (o.life > 0) {
            o.life -= dt;
            o.position.x -= v * dt * 0.4;
            o.position.y += o.vy * dt;
            o.vy -= 3 * dt;
            o.scale.setScalar(0.04 + o.life * 0.2);
            if (o.life <= 0) o.position.y = -5;
          }
        for (const d of debris) {
          d.vy -= 22 * dt;
          const a = d.q.position;
          a.x += (d.vx - v * 0.3) * dt;
          a.y += d.vy * dt;
          a.z += d.vz * dt;
          if (a.y < 0.15) {
            a.y = 0.15;
            d.vy *= -0.45;
            d.vx *= 0.7;
            d.vz *= 0.7;
            d.sp *= 0.7;
          }
          d.q.rotation.x += d.sp * dt;
          d.q.rotation.z += d.sp * dt;
          d.life -= dt;
        }
        debris = debris.filter((d) => d.life > 0 || (scene.remove(d.q), false));
        animate(dt, v || (mode === "over" ? 3 : 0));
        shake = Math.max(0, shake - dt);
        const far = Math.max(9.5, 13 / cam.aspect),
          j = () => (Math.random() - 0.5) * shake * 0.5;
        cam.position.set(-1.5 + j(), 1.5 + far * 0.24 + j() + y * 0.2, far);
        cam.lookAt(2, 1.2 + y * 0.25, 0);
        cam.fov = 48 + (mode === "play" ? (speed - 8.5) * 1.4 : 0);
        cam.updateProjectionMatrix();
        scene.fog.near = far + 25;
        scene.fog.far = far + 95;
        R.render(scene, cam);
      }
      requestAnimationFrame(frame);
    
