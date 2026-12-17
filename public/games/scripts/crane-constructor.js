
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
        cam = new T.PerspectiveCamera(45, 1, 0.1, 600);
      scene.background = new T.Color(0xaedcf0);
      scene.fog = new T.Fog(0xcfe6e4, 60, 190);
      scene.add(new T.HemisphereLight(0xfff1dd, 0x5a4a32, 0.7));
      const sun = new T.DirectionalLight(0xffdfae, 1);
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      Object.assign(sun.shadow.camera, {
        left: -22,
        right: 22,
        top: 26,
        bottom: -18,
      });
      scene.add(sun, sun.target);
      const mats = {},
        M = (c) =>
          mats[c] ||
          (mats[c] = new T.MeshStandardMaterial({ color: c, roughness: 0.7 }));
      const B = new T.BoxGeometry(1, 1, 1),
        S = new T.SphereGeometry(1, 16, 12),
        C = new T.CylinderGeometry(1, 1, 1, 18),
        K = new T.ConeGeometry(1, 1, 14);
      function m(g, c, p, s, par = scene) {
        const o = new T.Mesh(g, M(c));
        o.position.set(...p);
        o.scale.set(...s);
        o.castShadow = o.receiveShadow = true;
        par.add(o);
        return o;
      }
      function group(par, x = 0, y = 0, z = 0) {
        const g = new T.Group();
        g.position.set(x, y, z);
        par.add(g);
        return g;
      }
      const SITES = [
        ["Little Cottage", "#e58c52"],
        ["Corner Bakery", "#dc6951"],
        ["Sunnyvale School", "#e6c15e"],
        ["Skyline Apartments", "#7398c4"],
        ["River Lookout", "#c5a065"],
        ["Fire Station", "#d65447"],
        ["Community Hospital", "#e5e6d9"],
        ["City Hall", "#6788b9"],
        ["Central Station", "#bc8b52"],
        ["Harbor Tower", "#cc8348"],
      ];
      // tractor and trailer
      const tr = group(scene),
        body = group(tr),
        wheels = [];
      for (const [x, r, z] of [
        [-0.6, 0.85, 0.85],
        [1.45, 0.55, 0.75],
        [-3.1, 0.5, 0.85],
      ])
        for (const q of [-z, z]) {
          const w = group(tr, x, r, q);
          w.r = r;
          m(C, "#17191b", [0, 0, 0], [r, 0.42, r], w).rotation.x = Math.PI / 2;
          m(C, "#f5c542", [0, 0, 0], [r * 0.5, 0.46, r * 0.5], w).rotation.x =
            Math.PI / 2;
          m(B, "#7a5a10", [0, 0, 0], [r * 0.9, 0.13, 0.48], w);
          wheels.push(w);
        }
      for (const [c, p, s] of [
        ["#2b8a3e", [0.4, 1.1, 0], [2.6, 0.55, 1.1]],
        ["#37b24d", [1.25, 1.6, 0], [1.15, 0.55, 0.95]],
        ["#2b8a3e", [-0.6, 1.75, 0], [1.5, 0.12, 1.5]],
        ["#37b24d", [-0.45, 3.25, 0], [1.6, 0.18, 1.35]],
        ["#ffe9a0", [1.85, 1.65, 0], [0.08, 0.22, 0.6]],
        ["#8b5a2b", [-3.1, 0.95, 0], [2.5, 0.2, 1.7]],
        ["#333333", [-1.55, 0.9, 0], [0.8, 0.12, 0.15]],
      ])
        m(B, c, p, s, body);
      for (const x of [-1.1, 0.2])
        for (const z of [-0.6, 0.6])
          m(B, "#1f4d2a", [x, 2.5, z], [0.09, 1.45, 0.09], body);
      m(S, "#e0a878", [-0.5, 2.55, 0], [0.26, 0.28, 0.26], body);
      m(S, "#ffb000", [-0.5, 2.75, 0], [0.3, 0.18, 0.3], body);
      m(B, "#2457a6", [-0.55, 2.05, 0], [0.45, 0.6, 0.6], body);
      m(C, "#2d2f31", [0.8, 2.35, 0.3], [0.1, 1.1, 0.1], body);
      const cargo = Array.from({ length: 18 }, (_, i) =>
        m(
          B,
          i % 2 ? "#d9653a" : "#c2502c",
          [-3.85 + (i % 3) * 0.75, 1.22 + ((i / 3) | 0) * 0.3, 0],
          [0.68, 0.27, 1.1],
          body,
        ),
      );
      // state
      let mode = "menu",
        stage = 0,
        score = 0,
        hp = 3,
        bricks = 0,
        floors = 4,
        len = 100,
        x = 3,
        y = 0,
        vx = 0,
        vy = 0,
        air = false,
        susp = 0,
        sv = 0,
        inv = 0,
        shake = 0,
        clock = 0,
        last = 0,
        smoke = 0,
        world,
        items = [],
        haz = [],
        pits = [],
        taken = [],
        bits = [],
        keys = {},
        camX = 3,
        camY = 2,
        camD = 20,
        tx = 0,
        tv = 0,
        th = 0,
        om = 0,
        hang,
        fall,
        wait = 0,
        stack = [],
        crane,
        trolley,
        rope,
        jib,
        ac,
        engine,
        vol,
        resume = "drive",
        action = null;
      function say(t) {
        const e = $("msg");
        e.textContent = t;
        e.classList.remove("pop");
        void e.offsetWidth;
        e.classList.add("pop");
      }
      function tone(f, d = 0.12, type = "triangle", v = 0.08) {
        if (!ac) return;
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
      function fling(o, vx, vy, vz, g = 22, life = 2, sp = 8) {
        bits.push({ o, vx, vy, vz, g, life, sp: (Math.random() - 0.5) * sp });
      }
      function puff(px, py, pz, c, n, pow = 3, g = 8, size = 0.14) {
        for (let i = 0; i < n; i++)
          fling(
            m(g < 0 ? S : B, c, [px, py, pz], [size, size, size]),
            (Math.random() - 0.5) * pow,
            Math.random() * pow,
            (Math.random() - 0.5) * pow,
            g,
            0.4 + Math.random() * 0.6,
          );
      }
      function h(q) {
        for (const p of pits) if (Math.abs(q - p) < 1.2) return -5;
        const f = Math.max(0, Math.min(1, (q - 6) / 10, (len - 12 - q) / 10));
        return f * (Math.sin(q * 0.13) + Math.sin(q * 0.31) * 0.35);
      }
      function strip(top, bottom, depth, c, par) {
        const s = new T.Shape();
        s.moveTo(-30, bottom(-30));
        for (let q = -30; q < len + 40; q += 0.4) s.lineTo(q, top(q));
        for (let q = len + 40; q >= -30; q -= 0.4) s.lineTo(q, bottom(q));
        const o = new T.Mesh(
          new T.ExtrudeGeometry(s, { depth, bevelEnabled: false }),
          M(c),
        );
        o.position.z = -depth / 2;
        o.receiveShadow = true;
        par.add(o);
      }
      function load() {
        if (world) {
          world.traverse((o) => {
            if (o.geometry && o.geometry.type === "ExtrudeGeometry")
              o.geometry.dispose();
          });
          scene.remove(world);
        }
        stack.forEach((o) => scene.remove(o));
        bits.forEach((b) => scene.remove(b.o));
        if (hang) scene.remove(hang);
        world = group(scene);
        floors = 4 + stage;
        len = 110 + stage * 12;
        items = [];
        haz = [];
        pits = [];
        taken = [];
        stack = [];
        bits = [];
        hang = fall = null;
        for (
          let q = 20, i = 0;
          q < len - 24;
          q += 11 + Math.random() * 4, i++
        ) {
          const type = ["rock", "cone", "pit", "mud"][(i + stage) % 4];
          if (type === "pit") {
            pits.push(q);
            continue;
          }
          const g = group(world, q, h(q), 0);
          if (type === "rock") {
            m(S, "#7d7a70", [0, 0.3, 0], [0.65, 0.6, 0.8], g);
            m(S, "#94918a", [0.3, 0.55, 0.3], [0.35, 0.3, 0.4], g);
          }
          if (type === "cone") {
            m(K, "#ff7a1a", [0, 0.55, 0], [0.38, 1, 0.38], g);
            m(B, "#ff7a1a", [0, 0.06, 0], [0.9, 0.12, 0.9], g);
            m(C, "#ffffff", [0, 0.5, 0], [0.23, 0.14, 0.23], g);
          }
          if (type === "mud") m(C, "#4a3220", [0, 0.02, 0], [1.6, 0.06, 2], g);
          haz.push({ q, type, g });
        }
        strip(
          (q) => h(q) - 0.3,
          () => -9,
          6,
          "#9a6b3f",
          world,
        );
        strip(h, (q) => h(q) - 0.3, 6.2, "#6faa45", world);
        const n = floors + 5;
        for (let i = 0; i < n; i++) {
          const q = 13 + (i * (len - 32)) / n,
            g = group(
              world,
              q,
              Math.max(0, h(q)) + (i % 3 === 2 ? 3.6 : 1.4),
              0,
            );
          m(B, "#d9653a", [0, 0, 0], [0.9, 0.45, 0.55], g);
          m(B, "#f6b48a", [0, 0.24, 0], [0.7, 0.04, 0.4], g);
          items.push({ q, g });
        }
        m(B, "#6a9a48", [len / 2, -3, -30], [len + 200, 1, 52], world);
        for (let q = -20; q < len + 40; q += 8) {
          const z = -8 - Math.random() * 10;
          m(C, "#6b4526", [q, -1.5, z], [0.25, 2, 0.25], world);
          m(
            S,
            q % 3 ? "#3f7d3a" : "#57924a",
            [q, 0.3, z],
            [1.4, 1.7, 1.4],
            world,
          );
        }
        for (let q = -40; q < len + 80; q += 26) {
          m(K, "#8fa9b5", [q, 4, -65], [18, 14 + Math.random() * 9, 8], world);
          m(
            S,
            "#ffffff",
            [q + 9, 19 + Math.random() * 4, -50],
            [4, 1.3, 1],
            world,
          ).castShadow = false;
        }
        m(B, "#9aa0a6", [len, 0.15, 0], [4.6, 0.3, 3.4], world);
        crane = group(world, len, 0, -2.2);
        const mast = m(C, "#f2b21b", [8, 10, 0], [0.3, 20, 0.3], crane);
        crane.mast = mast;
        jib = m(B, "#f2b21b", [1, 10, 0], [15, 0.4, 0.4], crane);
        trolley = m(B, "#333a40", [0, 10, 0], [1, 0.45, 0.8], crane);
        rope = m(C, "#222222", [0, 0, 0], [0.04, 1, 0.04], world);
        crane.visible = rope.visible = false;
        x = 3;
        y = vx = vy = susp = sv = inv = bricks = tx = tv = th = om = wait = 0;
        air = false;
        camX = 3;
        keys = {};
        $("task").textContent =
          `${SITES[stage][0]}: collect at least ${floors} bricks`;
        $("act").textContent = "Jump";
        hud();
      }
      function hud() {
        $("stage").textContent = `Contract ${stage + 1}/10`;
        $("bricks").textContent = `Bricks ${bricks}`;
        $("score").textContent = `Score ${score}`;
        $("hp").textContent = "❤️".repeat(hp) + "🖤".repeat(3 - hp);
        cargo.forEach((c, i) => (c.visible = i < bricks));
      }
      function menu(title, text, btn, fn) {
        mode = "menu";
        keys = {};
        action = fn;
        $("title").textContent = title;
        $("copy").textContent = text;
        $("start").textContent = btn;
        $("menu").style.display = "grid";
      }
      function play(to) {
        mode = to;
        $("menu").style.display = "none";
        $("start").blur();
        focus();
      }
      function newRun() {
        stage = score = 0;
        hp = 3;
        load();
        play("drive");
      }
      function pause() {
        if (mode === "drive" || mode === "crane") {
          resume = mode;
          menu("Paused", "The site can wait.", "Resume", () => play(resume));
        }
      }
      function damage() {
        hp--;
        inv = 1.6;
        shake = 0.6;
        tone(80, 0.4, "sawtooth", 0.2);
        if (navigator.vibrate) navigator.vibrate(150);
        const it = taken.pop();
        if (it) {
          bricks--;
          it.g.visible = true;
          it.got = false;
          fling(m(B, "#d9653a", [x - 3, y + 2, 0], [0.7, 0.3, 0.5]), -4, 8, 3);
        }
        hud();
        if (hp <= 0) {
          const s = score;
          menu(
            "Tractor wrecked",
            `You scored ${s}. Try the campaign again?`,
            "Try again",
            newRun,
          );
        }
      }
      function newBlock() {
        hang = group(scene);
        m(B, SITES[stage][1], [0, 0, 0], [3, 1, 2.4], hang);
        for (const q of [-0.9, 0, 0.9])
          m(B, "#bfe8f5", [q, -0.02, 1.22], [0.5, 0.55, 0.05], hang);
        m(B, "#fff3d6", [0, 0.46, 0], [3.12, 0.1, 2.52], hang);
      }
      function act() {
        if (mode === "drive" && !air) {
          vy = 10;
          air = true;
          sv -= 3;
          tone(300, 0.15);
          puff(x - 0.6, y + 0.2, 1, "#d2b48c", 8);
        } else if (mode === "crane" && hang && !fall) {
          fall = { vx: tv + om * 5 * Math.cos(th), vy: om * 5 * Math.sin(th) };
          tone(240, 0.1);
        }
      }
      function drive(dt) {
        const dir =
            (keys.ArrowRight || keys.KeyD ? 1 : 0) -
            (keys.ArrowLeft || keys.KeyA ? 1 : 0),
          slope = air ? 0 : (h(x + 1.2) - h(x - 1)) / 2.2,
          was = vx;
        vx +=
          (dir * 14 -
            vx * (dir ? 1.4 : 2.4) -
            (Math.abs(slope) < 1 ? slope * 9 : 0)) *
          dt;
        x = Math.max(2, x + vx * dt);
        inv -= dt;
        const g = h(x);
        if (!air && g < y - 1) {
          air = true;
          vy = 0;
        }
        if (air) {
          vy -= 24 * dt;
          y += vy * dt;
          if (vy < 0 && y <= g && y > g - 1.2) {
            sv += vy * 0.45;
            shake = Math.min(0.35, -vy * 0.025);
            puff(x - 0.6, g + 0.1, 1, "#d2b48c", 14, 5);
            tone(70, 0.15, "sine", 0.2);
            y = g;
            vy = 0;
            air = false;
          }
          if (y < -4) {
            const p = pits.reduce((a, b) =>
              Math.abs(b - x) < Math.abs(a - x) ? b : a,
            );
            x = p - 4.5;
            y = h(x);
            vx = vy = 0;
            air = false;
            damage();
          }
        } else y = g;
        sv += (-130 * susp - 9 * sv) * dt;
        susp += sv * dt;
        body.position.y = susp * 0.5 + (air ? 0 : Math.sin(clock * 38) * 0.012);
        const pitch = air
          ? Math.max(-0.25, Math.min(0.3, vy * 0.028))
          : Math.abs(slope) < 1
            ? Math.atan(slope)
            : 0;
        tr.rotation.z += (pitch - tr.rotation.z) * Math.min(1, dt * 9);
        body.rotation.z +=
          (Math.max(
            -0.09,
            Math.min(0.09, ((vx - was) / Math.max(dt, 0.001)) * 0.007),
          ) -
            body.rotation.z) *
          Math.min(1, dt * 6);
        for (const w of wheels) w.rotation.z -= (vx * dt) / w.r;
        smoke -= dt;
        if (smoke <= 0) {
          smoke = dir ? 0.07 : 0.22;
          puff(x + 0.8, y + 3 + susp, 0.3, "#8d9396", 1, 0.8, -3, 0.16);
        }
        if (!air && Math.abs(vx) > 4 && Math.random() < dt * 20)
          puff(x - 1, y + 0.1, 1, "#c8a574", 1, 2);
        for (const it of items) {
          it.g.rotation.y += dt * 2.5;
          if (
            !it.got &&
            Math.abs(it.q - x) < 1.5 &&
            Math.abs(it.g.position.y - y - 1.6) < 1.5
          ) {
            it.got = true;
            it.g.visible = false;
            taken.push(it);
            bricks++;
            score += 10;
            sv -= 1.2;
            puff(it.q, it.g.position.y, 0, "#ffd970", 10, 5);
            tone(520 + bricks * 30);
            hud();
          }
        }
        for (const o of haz) {
          if (o.done || Math.abs(o.q - x - 0.5) > 1.5 || y - h(o.q) > 0.75)
            continue;
          if (o.type === "mud") {
            vx *= 1 - 3 * dt;
            if (Math.abs(vx) > 1) puff(x, y + 0.2, 1, "#4a3220", 1, 4);
          } else if (inv <= 0) {
            o.done = true;
            for (const p of [...o.g.children]) {
              scene.attach(p);
              fling(
                p,
                vx + 2 + Math.random() * 3,
                5 + Math.random() * 4,
                (Math.random() - 0.5) * 7,
              );
            }
            vx *= -0.35;
            damage();
            if (mode !== "drive") return;
          }
        }
        if (x > len - 7) {
          if (bricks >= floors) {
            x = len - 7;
            vx = 0;
            air = false;
            y = 0;
            tr.rotation.z = body.rotation.z = 0;
            mode = "crane";
            crane.visible = rope.visible = true;
            newBlock();
            $("act").textContent = "Drop";
            $("task").textContent =
              `Stack ${floors} floors. Each brick is one try.`;
            say("Run the crane!");
          } else {
            x = len - 7;
            vx = 0;
            $("task").textContent =
              `Drive back: ${floors - bricks} more bricks needed`;
          }
        }
      }
      function craneStep(dt) {
        const top = 0.3 + stack.length,
          py = top + 8,
          dir =
            (keys.ArrowRight || keys.KeyD ? 1 : 0) -
            (keys.ArrowLeft || keys.KeyA ? 1 : 0),
          a = dir * 11 - tv * 3;
        tv += a * dt;
        tx += tv * dt;
        if (Math.abs(tx) > 5.5) {
          tx = Math.sign(tx) * 5.5;
          tv = 0;
        }
        om +=
          (-3.6 * Math.sin(th) -
            (a / 5) * Math.cos(th) +
            Math.sin(clock * 1.7) * (0.25 + stage * 0.05) -
            om * 0.3) *
          dt;
        th += om * dt;
        trolley.position.set(tx, py, 0);
        jib.position.y = py + 0.35;
        crane.mast.scale.y = py + 2;
        crane.mast.position.y = (py + 2) / 2 - 1;
        const hx = len + tx + Math.sin(th) * 5,
          hy = py - Math.cos(th) * 5;
        if (hang && !fall) {
          hang.position.set(hx, hy, 0);
          hang.rotation.z = th;
        }
        rope.visible = !!hang && !fall;
        rope.position.set((len + tx + hx) / 2, (py + hy) / 2, 0);
        rope.scale.y = 5;
        rope.rotation.z = th;
        if (fall) {
          fall.vy -= 22 * dt;
          const p = hang.position;
          p.x += fall.vx * dt;
          p.y += fall.vy * dt;
          hang.rotation.z *= 1 - dt * 5;
          if (p.y <= top + 0.5) {
            const below = stack.length
                ? stack[stack.length - 1].position.x
                : len,
              off = p.x - below;
            bricks--;
            if (Math.abs(off) > 1.5) {
              fling(hang, Math.sign(off) * 3, 2, 0, 22, 2, 9);
              say("It toppled!");
              tone(90, 0.4, "sawtooth", 0.15);
            } else {
              const perfect = Math.abs(off) < 0.25;
              if (perfect) {
                p.x = below;
                score += 150;
                say("Perfect!");
                puff(p.x, top, 1.3, "#ffe17c", 24, 8);
                tone(880, 0.25);
              } else {
                score += 50;
                say("Good");
              }
              p.y = top + 0.5;
              hang.rotation.z = 0;
              stack.push(hang);
              shake = 0.2;
              puff(p.x, top, 1.3, "#d9d2c3", 12, 4);
              tone(110, 0.2, "square", 0.1);
            }
            hang = fall = null;
            wait = 0.6;
            hud();
          }
        }
        if (!hang) {
          wait -= dt;
          if (wait <= 0) {
            if (stack.length >= floors) complete();
            else if (bricks > 0) newBlock();
            else
              menu(
                "Out of bricks",
                `You built ${stack.length} of ${floors} floors.`,
                "Retry contract",
                () => {
                  hp = 3;
                  load();
                  play("drive");
                },
              );
          }
        }
      }
      function complete() {
        const top = 0.3 + stack.length,
          q = stack[stack.length - 1].position.x,
          roof = group(scene, q, top + 0.6, 0);
        stack.push(roof);
        if (stage % 2) {
          m(B, "#596b73", [0, -0.4, 0], [3.3, 0.4, 2.7], roof);
          m(C, "#dddddd", [0, 0.5, 0], [0.06, 1.6, 0.06], roof);
          m(B, "#e03131", [0.4, 1, 0], [0.8, 0.5, 0.06], roof);
        } else
          m(K, "#a8432b", [0, 0.3, 0], [2.4, 1.8, 2], roof).rotation.y =
            Math.PI / 4;
        for (let i = 0; i < 80; i++)
          fling(
            m(
              B,
              ["#ff5d8f", "#ffd43b", "#4dd4ff", "#69db7c"][i % 4],
              [q, top + 2, 1],
              [0.18, 0.1, 0.18],
            ),
            (Math.random() - 0.5) * 12,
            Math.random() * 12,
            (Math.random() - 0.5) * 8,
            12,
            2.5,
            15,
          );
        score += floors * 40;
        hud();
        [523, 659, 784, 1047].forEach((f, i) =>
          setTimeout(() => tone(f, 0.3), i * 130),
        );
        mode = "done";
        setTimeout(() => {
          if (stage === 9)
            menu(
              "City complete!",
              `All ten landmarks built. Final score ${score}.`,
              "Play again",
              newRun,
            );
          else
            menu(
              "Contract complete!",
              `${SITES[stage][0]} is finished. Score ${score}.`,
              "Next contract",
              () => {
                stage++;
                hp = 3;
                load();
                play("drive");
              },
            );
        }, 2200);
      }
      $("start").onclick = () => {
        const A = window.AudioContext || window.webkitAudioContext;
        if (!ac && A) {
          ac = new A();
          engine = ac.createOscillator();
          engine.type = "sawtooth";
          vol = ac.createGain();
          vol.gain.value = 0;
          const f = ac.createBiquadFilter();
          f.frequency.value = 300;
          engine.connect(f).connect(vol).connect(ac.destination);
          engine.start();
        }
        if (ac) ac.resume();
        if (action) action();
        else newRun();
      };
      $("act").onpointerdown = (e) => {
        e.preventDefault();
        act();
      };
      document.querySelectorAll("[data-k]").forEach((b) => {
        b.onpointerdown = (e) => {
          e.preventDefault();
          keys[b.dataset.k] = 1;
        };
        b.onpointerup =
          b.onpointercancel =
          b.onpointerleave =
            () => (keys[b.dataset.k] = 0);
      });
      addEventListener("keydown", (e) => {
        if (/Space|Arrow/.test(e.code)) e.preventDefault();
        keys[e.code] = 1;
        if (!e.repeat && ["Space", "ArrowUp", "KeyW"].includes(e.code)) act();
        if (e.code === "KeyP") pause();
      });
      addEventListener("keyup", (e) => (keys[e.code] = 0));
      addEventListener("blur", () => (keys = {}));
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) pause();
      });
      function resize() {
        R.setSize(innerWidth, innerHeight);
        cam.aspect = innerWidth / innerHeight;
        cam.updateProjectionMatrix();
      }
      addEventListener("resize", resize);
      resize();
      load();
      function frame(t) {
        requestAnimationFrame(frame);
        const dt = Math.min(0.033, (t - last) / 1000 || 0);
        last = t;
        const paused = mode === "menu" && $("title").textContent === "Paused";
        if (!paused) {
          clock += dt;
          if (mode === "drive") drive(dt);
          else if (mode === "crane") craneStep(dt);
          for (const b of bits) {
            b.vy -= b.g * dt;
            b.o.position.x += b.vx * dt;
            b.o.position.y += b.vy * dt;
            b.o.position.z += b.vz * dt;
            b.o.rotation.x += b.sp * dt;
            b.o.rotation.z += b.sp * dt;
            b.life -= dt;
          }
          bits = bits.filter((b) => b.life > 0 || (scene.remove(b.o), false));
        }
        tr.position.set(x, y, 0);
        const building = x >= len - 7,
          top = stack.length,
          k = Math.min(1, dt * 4);
        camX += ((building ? len : x + 2 + vx * 0.3) - camX) * k;
        camY +=
          ((building ? Math.max(4, top + 2.5) : y * 0.5 + 2.5) - camY) * k;
        camD +=
          ((building
            ? Math.max(21, 16 / cam.aspect)
            : Math.max(15, 14 / cam.aspect)) -
            camD) *
          k;
        shake = Math.max(0, shake - dt * 1.4);
        const j = () => (Math.random() - 0.5) * shake * 0.7;
        cam.position.set(
          camX - (building ? 0 : 3) + j(),
          camY + camD * 0.2 + j(),
          camD,
        );
        cam.lookAt(camX, camY, 0);
        scene.fog.near = camD + 35;
        scene.fog.far = camD + 160;
        sun.position.set(camX - 10, camY + 20, 14);
        sun.target.position.set(camX, camY, 0);
        if (vol) {
          engine.frequency.value = 42 + Math.abs(vx) * 9;
          vol.gain.value = mode === "drive" ? 0.06 : 0;
        }
        R.render(scene, cam);
      }
      requestAnimationFrame(frame);
    
