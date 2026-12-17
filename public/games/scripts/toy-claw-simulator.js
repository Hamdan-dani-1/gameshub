
      (() => {
        "use strict";
        const $ = (id) => document.getElementById(id),
          cv = $("game"),
          ctx = cv.getContext("2d"),
          R = Math.random,
          TAU = 6.2832,
          cl = (v, l, h) => Math.max(l, Math.min(h, v));
        const TY = [
          ["🎅", "Santa Plush", 20, "#d7474f"],
          ["⛄", "Snowman Buddy", 15, "#edf6f4"],
          ["🦌", "Rudolph Plush", 20, "#ad6545"],
          ["🎁", "Mystery Gift", 25, "#e84a58"],
          ["🧦", "Candy Stocking", 15, "#57b875"],
          ["❄️", "Frosty Snowflake", 25, "#7adcf1"],
          ["🧸", "Holiday Teddy", 15, "#c98558"],
          ["⭐", "Golden Ornament", 50, "#ffe274"],
          ["🎄", "Tiny Tree", 25, "#48a768"],
          ["🛷", "Santa Sleigh", 35, "#d14a52"],
        ];
        const GOALS = [90, 220, 400, 640, 950],
          MS = [150, 400, 800],
          MODS = [
            "",
            "Coal lumps cost −15 tickets!",
            "The chute is sliding!",
            "Wind gusts, weaker grip and time bombs!",
            "Final stage: everything at once!",
          ],
          GN = ["Pocket Plush", "Golden Gift Box", "Grand Prize"],
          GB = [25, 50, 100];
        let W,
          H,
          B,
          floorY,
          chuteX,
          baseChute,
          windT = 3,
          TR = 24,
          CH = 46,
          maxR = 300,
          mode = "menu",
          last = 0,
          T = 0,
          tl = 180,
          tickets = 0,
          best = 0,
          stage = 0,
          gi = 0,
          gifts = 0,
          rb = false,
          toys = [],
          parts = [],
          keys = {},
          shake = 0,
          msgT = 0,
          clearT = 0,
          A;
        const C = {
          x: 0,
          vx: 0,
          rope: 28,
          th: 0,
          w: 0,
          jaw: 0,
          jt: 0,
          st: "idle",
          t: 0,
          held: null,
          slipT: 0,
        };
        try {
          best = +(localStorage.getItem("claw-best") || 0);
        } catch {}
        function bay() {
          const w = Math.min(W - 34, 1050),
            h = Math.min(H * 0.64, 620);
          return { x: (W - w) / 2, y: Math.max(118, H * 0.19), w, h };
        }
        function resize() {
          const d = Math.min(devicePixelRatio || 1, 2);
          W = innerWidth;
          H = innerHeight;
          cv.width = W * d;
          cv.height = H * d;
          ctx.setTransform(d, 0, 0, d, 0, 0);
          B = bay();
          TR = cl(B.w / 24, 17, 26);
          floorY = B.y + B.h - 37;
          baseChute = chuteX = B.x + B.w - Math.max(60, B.w * 0.1);
          maxR = floorY - B.y - 84;
          C.x = C.x ? cl(C.x, B.x + 38, B.x + B.w - 38) : B.x + B.w * 0.45;
          for (const t of toys) {
            t.x = cl(t.x, B.x + 14 + t.r, B.x + B.w - 14 - t.r);
            t.y = Math.min(t.y, floorY - t.r);
          }
        }
        /* audio */
        function ac() {
          try {
            A = A || new AudioContext();
            if (A.state === "suspended") A.resume();
          } catch {}
        }
        function tone(f, d = 0.1, ty = "sine", v = 0.05, f2) {
          if (!A) return;
          try {
            const o = A.createOscillator(),
              g = A.createGain(),
              t = A.currentTime;
            o.type = ty;
            o.frequency.setValueAtTime(f, t);
            if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
            g.gain.setValueAtTime(v, t);
            g.gain.exponentialRampToValueAtTime(0.0001, t + d);
            o.connect(g).connect(A.destination);
            o.start(t);
            o.stop(t + d);
          } catch {}
        }
        const arp = (n, ty = "triangle") =>
          n.forEach((f, i) => setTimeout(() => tone(f, 0.3, ty, 0.06), i * 90));
        /* particles */
        function burst(x, y, col, n, s = 260) {
          for (let i = 0; i < n; i++) {
            const a = R() * TAU,
              v = s * (0.3 + R());
            parts.push({
              x,
              y,
              vx: Math.cos(a) * v,
              vy: Math.sin(a) * v - s * 0.4,
              g: 600,
              l: 0,
              m: 0.5 + R() * 0.6,
              c: col,
              z: 2 + R() * 3,
            });
          }
        }
        const ftext = (x, y, s, col) =>
          parts.push({
            x,
            y,
            vx: 0,
            vy: -60,
            g: 0,
            l: 0,
            m: 1.2,
            c: col,
            tx: s,
          });
        function say(s) {
          const e = $("message");
          e.textContent = s;
          e.classList.remove("fade");
          msgT = 2.6;
        }
        function bump(id) {
          const e = $(id);
          e.classList.remove("pop");
          void e.offsetWidth;
          e.classList.add("pop");
        }
        /* toys */
        function spawn() {
          const n = 17 + stage * 2,
            span = baseChute - B.x - 130;
          for (let i = 0; i < n; i++) {
            const t = TY[i < 10 ? (i + stage) % 10 : (R() * 10) | 0];
            toys.push({
              icon: t[0],
              name: t[1],
              val: t[2],
              col: t[3],
              x: B.x + 24 + R() * span,
              y: B.y - 10 - i * TR * 1.25,
              vx: 0,
              vy: 0,
              r: TR * (0.92 + R() * 0.14),
              rot: R() * 6,
              av: (R() - 0.5) * 3,
              held: false,
              sq: 0,
            });
          }
          const nb = stage >= 1 ? 2 + stage : 0;
          for (let i = 0; i < nb; i++) {
            const bm = stage >= 3 && i % 2;
            toys.push({
              icon: bm ? "💣" : "🪨",
              name: bm ? "Time Bomb" : "Coal Lump",
              val: 0,
              bad: bm ? "bomb" : "coal",
              col: bm ? "#ff6b2d" : "#8a8a8a",
              x: B.x + 24 + R() * (baseChute - B.x - 130),
              y: B.y - 10 - (n + i) * TR * 1.25,
              vx: 0,
              vy: 0,
              r: TR,
              rot: R() * 6,
              av: (R() - 0.5) * 3,
              held: false,
              sq: 0,
            });
          }
        }
        function kin(x, y, r) {
          for (const t of toys) {
            if (t.held) continue;
            const dx = t.x - x,
              dy = t.y - y,
              d = Math.hypot(dx, dy),
              m = r + t.r;
            if (d < m && d > 0) {
              const o = m - d;
              t.x += (dx / d) * o;
              t.y += (dy / d) * o;
              t.vx += (dx / d) * o * 5;
              t.vy += (dy / d) * o * 3;
            }
          }
        }
        function sim(dt) {
          const hub = hubPos();
          for (let s = 0; s < 4; s++) {
            const h = dt / 4;
            if (mode === "play" || mode === "clear") {
              const px = Math.cos(C.th),
                py = -Math.sin(C.th),
                o = 26 * (1 - C.jaw) + 9,
                gx = hub.x + Math.sin(C.th) * 30,
                gy = hub.y + Math.cos(C.th) * 30;
              if (C.st !== "lift" || !C.held) {
                kin(gx + px * o, gy + py * o, 9);
                kin(gx - px * o, gy - py * o, 9);
              }
            }
            for (let i = toys.length - 1; i >= 0; i--) {
              const t = toys[i];
              if (t.held) continue;
              t.vy += 1500 * h;
              t.vx *= 1 - 0.5 * h;
              t.vy *= 1 - 0.1 * h;
              t.x += t.vx * h;
              t.y += t.vy * h;
              if (t.claw > 0) t.claw -= h;
              t.av *= 1 - 4 * h;
              t.av = cl(t.av, -5, 5);
              t.rot += t.av * h;
              t.sq *= 1 - 8 * h;
              const L = B.x + 14 + t.r,
                Rr = B.x + B.w - 14 - t.r;
              if (t.x < L) {
                t.x = L;
                t.vx = Math.abs(t.vx) * 0.3;
              }
              if (t.x > Rr) {
                t.x = Rr;
                t.vx = -Math.abs(t.vx) * 0.3;
              }
              const wl = chuteX - CH - 2;
              for (let k = 0; k < 6; k++) {
                const dx = t.x - wl,
                  dy = t.y - (floorY - k * 12),
                  d = Math.hypot(dx, dy),
                  m = t.r + 7;
                if (d < m && d > 0) {
                  t.x += (dx / d) * (m - d);
                  t.y += (dy / d) * (m - d);
                  const vn = (t.vx * dx) / d + (t.vy * dy) / d;
                  if (vn < 0) {
                    t.vx -= (dx / d) * vn * 1.05;
                    t.vy -= (dy / d) * vn * 1.05;
                  }
                }
              }
              const open = Math.abs(t.x - chuteX) < CH - 8;
              if (!open && t.y > floorY - t.r) {
                t.y = floorY - t.r;
                t.claw = 0;
                if (t.vy > 220) t.sq = 0.22;
                t.vy = t.vy > 260 ? -t.vy * 0.06 : 0;
                t.vx *= Math.pow(0.08, h);
                t.av = (t.vx / t.r) * 0.5;
              } else if (open && t.y > floorY + t.r + 2) {
                deliver(t);
                toys.splice(i, 1);
              }
            }
            const N = toys.length;
            for (let i = 0; i < N; i++) {
              const p = toys[i];
              if (p.held) continue;
              for (let j = i + 1; j < N; j++) {
                const q = toys[j];
                if (q.held) continue;
                const dx = q.x - p.x,
                  dy = q.y - p.y,
                  m = p.r + q.r;
                if (Math.abs(dx) > m || Math.abs(dy) > m) continue;
                const d = Math.hypot(dx, dy);
                if (d < m && d > 0.001) {
                  const nx = dx / d,
                    ny = dy / d,
                    o = (m - d) / 2;
                  p.x -= nx * o;
                  p.y -= ny * o;
                  q.x += nx * o;
                  q.y += ny * o;
                  const vr = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
                  if (vr < 0) {
                    const j2 = (-1.06 * vr) / 2;
                    p.vx -= nx * j2;
                    p.vy -= ny * j2;
                    q.vx += nx * j2;
                    q.vy += ny * j2;
                    p.av -= ny * vr * 0.01;
                    q.av += ny * vr * 0.01;
                  }
                }
              }
            }
          }
        }
        /* claw */
        const hubPos = () => {
          const L = C.rope + 34;
          return {
            x: C.x + Math.sin(C.th) * L,
            y: B.y + 12 + Math.cos(C.th) * L,
          };
        };
        function release(slip) {
          const t = C.held;
          if (!t) return;
          t.held = false;
          t.claw = 1.2;
          t.vx = C.vx * 0.7;
          t.vy = 0;
          C.held = null;
          C.jt = 0;
          C.slipT = 0;
          tone(slip ? 200 : 320, 0.15, "triangle", 0.07, 100);
          if (slip) say("Oh no — it slipped!");
        }
        function startClose() {
          C.st = "closing";
          C.t = 0.42;
          C.jt = 1;
          tone(500, 0.1, "square", 0.03, 300);
        }
        function press() {
          if (mode !== "play") return;
          ac();
          if (C.held) {
            release(false);
            return;
          }
          if (C.st === "idle") {
            if (C.rope < 60) {
              C.st = "descend";
              C.jt = 0;
              tone(300, 0.12, "sine", 0.05, 500);
            } else startClose();
          } else if (C.st === "descend") startClose();
        }
        function updClaw(dt, input) {
          const dir = input
              ? (keys.ArrowRight || keys.KeyD ? 1 : 0) -
                (keys.ArrowLeft || keys.KeyA ? 1 : 0)
              : 0,
            vert = input
              ? (keys.ArrowDown || keys.KeyS ? 1 : 0) -
                (keys.ArrowUp || keys.KeyW ? 1 : 0)
              : 0;
          const lock = C.st === "descend" || C.st === "closing",
            pv = C.vx;
          C.vx += ((lock ? 0 : dir * 340) - C.vx) * Math.min(1, 6 * dt);
          const nx = C.x + C.vx * dt,
            cx = cl(nx, B.x + 38, B.x + B.w - 38);
          if (cx !== nx) C.vx *= -0.2;
          C.x = cx;
          const acc = cl((C.vx - pv) / Math.max(dt, 0.001), -2500, 2500),
            L = C.rope + 34;
          C.w +=
            (-(1800 / L) * Math.sin(C.th) -
              (acc / L) * Math.cos(C.th) -
              1.4 * C.w) *
            dt;
          C.th = cl(C.th + C.w * dt, -0.7, 0.7);
          const hub = hubPos(),
            gx = hub.x + Math.sin(C.th) * 38,
            gy = hub.y + Math.cos(C.th) * 38;
          if (C.st === "idle") C.rope = cl(C.rope + vert * 260 * dt, 28, maxR);
          else if (C.st === "descend") {
            C.rope += 430 * dt;
            if (C.rope >= maxR) {
              C.rope = maxR;
              startClose();
            } else
              for (const t of toys)
                if (!t.held && Math.hypot(t.x - gx, t.y - gy) < t.r + 8) {
                  startClose();
                  break;
                }
          } else if (C.st === "closing") {
            C.t -= dt;
            if (C.t <= 0) {
              let bt = null,
                bd = 1e9;
              for (const t of toys) {
                if (t.held) continue;
                const d = Math.hypot(t.x - gx, t.y - gy);
                if (d < bd) {
                  bd = d;
                  bt = t;
                }
              }
              if (bt && bd < bt.r + 16) {
                C.held = bt;
                bt.held = true;
                const grip = 1 - bd / (bt.r + 50) - stage * 0.03;
                C.slipT = grip < 0.4 ? 1.5 + R() * 2 : 0;
                say(
                  grip < 0.4
                    ? `${bt.name} — shaky grip!`
                    : `${bt.name} grabbed! Carry it to the chute.`,
                );
                burst(bt.x, bt.y, "#fff08a", 10);
                tone(650, 0.12, "triangle", 0.07);
              } else {
                C.jt = 0;
                say("Missed! Line up over a toy.");
                tone(150, 0.2, "sawtooth", 0.04);
              }
              C.st = "lift";
            }
          } else if (C.st === "lift") {
            C.rope -= 540 * dt;
            if (C.rope <= 28) {
              C.rope = 28;
              C.st = "idle";
            }
          }
          C.jaw += (C.jt - C.jaw) * Math.min(1, 11 * dt);
          if (C.held) {
            const t = C.held;
            t.x += (gx - t.x) * Math.min(1, 16 * dt);
            t.y += (gy + t.r * 0.25 - t.y) * Math.min(1, 16 * dt);
            t.rot += (-C.th - t.rot) * Math.min(1, 6 * dt);
            t.vx = t.vy = 0;
            if (C.slipT > 0 && (C.slipT -= dt) <= 0) release(true);
          }
        }
        /* scoring / flow */
        function hud() {
          $("time").textContent = Math.max(0, Math.ceil(tl));
          $("pt").classList.toggle("low", tl <= 15 && mode === "play");
          $("tickets").textContent = tickets;
          $("best").textContent = best;
          $("stage").textContent = `${Math.min(stage + 1, 5)}/5`;
          $("gbar").style.width =
            Math.min(100, (tickets / GOALS[Math.min(stage, 4)]) * 100) + "%";
        }
        function score() {
          let rw = "";
          while (gi < MS.length && tickets >= MS[gi]) {
            const i = gi++;
            gifts++;
            tickets += GB[i];
            rw = `GIFT UNLOCKED: ${GN[i]}! +${GB[i]} bonus tickets`;
            burst(W / 2, H * 0.4, "#ffe373", 40, 420);
            arp([523, 659, 784, 1047]);
          }
          if (tickets > best) {
            best = tickets;
            rb = true;
            try {
              localStorage.setItem("claw-best", best);
            } catch {}
          }
          hud();
          bump("tickets");
          return rw;
        }
        function deliver(t) {
          if (!(t.claw > 0)) {
            say("Only toys dropped by the claw score!");
            return;
          }
          if (t.bad === "coal") {
            tickets = Math.max(0, tickets - 15);
            hud();
            ftext(chuteX, floorY - 20, "-15", "#ff6b7d");
            tone(120, 0.3, "sawtooth", 0.07, 60);
            shake = 8;
            say("Coal! −15 tickets");
            return;
          }
          if (t.bad === "bomb") {
            tl = Math.max(1, tl - 10);
            ftext(chuteX, floorY - 20, "-10s", "#ff6b7d");
            burst(chuteX, floorY, "#ff8a3d", 30, 400);
            tone(90, 0.4, "sawtooth", 0.09, 40);
            shake = 14;
            say("BOOM! −10 seconds");
            return;
          }
          tickets += t.val;
          const rw = score();
          burst(chuteX, floorY + 10, "#ffe373", 22, 300);
          ftext(chuteX, floorY - 20, "+" + t.val, "#ffe073");
          arp([660, 880], "sine");
          shake = 6;
          if (mode === "play") {
            if (tickets >= GOALS[stage]) {
              clearStage();
              return;
            }
            say(rw || `${t.name} delivered! +${t.val} tickets!`);
          }
        }
        function clearStage() {
          mode = "clear";
          clearT = 2;
          shake = 14;
          burst(W / 2, H * 0.4, "#ffdd73", 50, 450);
          arp([523, 659, 784, 1047, 1319]);
          say(`STAGE ${stage + 1} CLEAR! +25 seconds`);
          if (C.held) {
            C.held.held = false;
            C.held = null;
          }
        }
        function nextStage() {
          stage++;
          if (stage >= 5) {
            over();
            return;
          }
          tl += 25;
          toys = [];
          C.st = "idle";
          C.rope = 28;
          C.jt = 0;
          spawn();
          mode = "play";
          hud();
          say(`Stage ${stage + 1}: ${GOALS[stage]} tickets. ${MODS[stage]}`);
        }
        function start() {
          ac();
          stage = gi = gifts = tickets = 0;
          rb = false;
          tl = 180;
          toys = [];
          parts = [];
          C.held = null;
          C.st = "idle";
          C.rope = 28;
          C.jt = 0;
          C.th = C.w = 0;
          keys = {};
          spawn();
          mode = "play";
          hud();
          $("overlay").classList.add("hide");
          say("Stage 1: reach 90 tickets — drop toys over the chute wall!");
        }
        function over() {
          mode = "over";
          const win = stage >= 5;
          $("title").innerHTML = win
            ? "SANTA'S<br>CHAMPION!"
            : "TIME<br>IS UP!";
          $("copy").innerHTML = win
            ? `You cleared all five stages, won ${gifts} gifts and scored ${tickets} tickets!`
            : `You cleared ${stage} stage${stage == 1 ? "" : "s"}, won ${gifts} gifts and collected ${tickets} tickets.<br>${rb ? "New high score!" : "Try again and beat your best!"}`;
          $("start").textContent = win ? "PLAY AGAIN" : "TRY AGAIN";
          $("overlay").classList.remove("hide");
          if (win) burst(W / 2, H * 0.4, "#ffdd73", 60, 500);
        }
        function step(dt) {
          T += dt;
          chuteX =
            baseChute -
            ((mode !== "play" && mode !== "clear") || stage < 2
              ? 0
              : ((Math.sin(T * 0.9) + 1) / 2) * Math.min(110, B.w * 0.11));
          if (stage >= 3 && mode === "play" && (windT -= dt) <= 0) {
            windT = 2 + R() * 3;
            C.w += (R() < 0.5 ? -1 : 1) * (1.2 + R());
          }
          shake *= Math.exp(-8 * dt);
          for (const q of parts) {
            q.l += dt;
            q.vy += q.g * dt;
            q.x += q.vx * dt;
            q.y += q.vy * dt;
          }
          parts = parts.filter((q) => q.l < q.m);
          if (msgT > 0 && (msgT -= dt) <= 0) $("message").classList.add("fade");
          for (const t of toys) t.sq = Math.max(0, t.sq);
          if (mode === "play") {
            tl -= dt;
            if (tl <= 0) {
              tl = 0;
              hud();
              over();
              return;
            }
            $("time").textContent = Math.ceil(tl);
            $("pt").classList.toggle("low", tl <= 15);
          }
          if (mode === "clear") {
            clearT -= dt;
            if (clearT <= 0) nextStage();
          }
          updClaw(dt, mode === "play");
          sim(dt);
        }
        /* drawing */
        function rr(x, y, w, h, r, f) {
          ctx.fillStyle = f;
          ctx.beginPath();
          ctx.roundRect(x, y, w, h, r);
          ctx.fill();
        }
        function bg() {
          const g = ctx.createLinearGradient(0, 0, 0, H);
          g.addColorStop(0, "#15402f");
          g.addColorStop(1, "#0b1a14");
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, W, H);
          for (let i = 0; i < 40; i++) {
            ctx.globalAlpha = 0.3 + 0.3 * Math.sin(T * 2 + i);
            ctx.fillStyle = "#fff";
            ctx.beginPath();
            ctx.arc((i * 107 + 43) % W, (i * 67 + 19) % (H * 0.6), 1.4, 0, TAU);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
          ctx.fillStyle = "#0a2a1f";
          for (let i = 0; i < 9; i++) {
            const x = (i * W) / 8,
              h = H * 0.2 + (i % 3) * 30;
            ctx.beginPath();
            ctx.moveTo(x - 60, H);
            ctx.lineTo(x, H - h);
            ctx.lineTo(x + 60, H);
            ctx.fill();
          }
        }
        function cabinet() {
          const b = B;
          ctx.save();
          ctx.shadowColor = "#ed4055";
          ctx.shadowBlur = 30;
          rr(b.x - 16, b.y - 20, b.w + 32, b.h + 50, 30, "#c8283e");
          ctx.restore();
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(b.x - 16, b.y - 20, b.w + 32, b.h + 50, 30);
          ctx.clip();
          ctx.strokeStyle = "#fff";
          ctx.lineWidth = 7;
          ctx.setLineDash([14, 14]);
          ctx.lineDashOffset = -T * 14;
          ctx.beginPath();
          ctx.roundRect(b.x - 10, b.y - 14, b.w + 20, b.h + 38, 26);
          ctx.stroke();
          ctx.restore();
          ctx.setLineDash([]);
          rr(b.x - 6, b.y - 8, b.w + 12, b.h + 26, 22, "#1c4a35");
          rr(b.x, b.y, b.w, b.h, 14, "#0f2a21");
          for (let i = 0; i < 16; i++) {
            const x = b.x + 16 + (i * (b.w - 32)) / 15,
              on = (((T * 5) | 0) + i) % 3 === 0;
            ctx.shadowColor = ["#ffe073", "#ff5d6e", "#62e08a"][i % 3];
            ctx.shadowBlur = on ? 16 : 3;
            ctx.fillStyle = ["#ffe073", "#ff5d6e", "#62e08a"][i % 3];
            ctx.globalAlpha = on ? 1 : 0.45;
            ctx.beginPath();
            ctx.arc(x, b.y - 14, 4.5, 0, TAU);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
          ctx.shadowBlur = 0;
        }
        function inside() {
          const b = B;
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(b.x + 8, b.y + 8, b.w - 16, b.h - 16, 11);
          ctx.clip();
          const g = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
          g.addColorStop(0, "#3a8a68");
          g.addColorStop(0.7, "#235240");
          g.addColorStop(1, "#4a2a3e");
          ctx.fillStyle = g;
          ctx.fillRect(b.x, b.y, b.w, b.h);
          ctx.fillStyle = "#ffffff10";
          for (let i = 0; i < 8; i++)
            ctx.fillRect(b.x + (i * b.w) / 8, b.y, b.w / 16, b.h);
          ctx.fillStyle = "#08151f";
          ctx.fillRect(chuteX - CH, floorY, CH * 2, b.h);
          const fg = ctx.createLinearGradient(0, floorY, 0, floorY + 40);
          fg.addColorStop(0, "#b53147");
          fg.addColorStop(1, "#5f2036");
          ctx.fillStyle = fg;
          ctx.fillRect(b.x, floorY, chuteX - CH - b.x, 40);
          ctx.fillRect(chuteX + CH, floorY, b.x + b.w - chuteX - CH, 40);
          ctx.fillStyle = "#ffd0f3";
          ctx.fillRect(b.x, floorY, chuteX - CH - b.x, 3);
          ctx.fillRect(chuteX + CH, floorY, b.x + b.w - chuteX - CH, 3);
          ctx.shadowColor = "#ffe373";
          ctx.shadowBlur = 16 + 6 * Math.sin(T * 5);
          ctx.fillStyle = "#ffe373";
          ctx.fillRect(chuteX - CH, floorY - 3, CH * 2, 4);
          ctx.shadowBlur = 0;
          rr(chuteX - CH - 8, floorY - 70, 12, 70, 5, "#ffe073");
          ctx.fillStyle = "#ed4055";
          for (let k = 0; k < 4; k++)
            ctx.fillRect(chuteX - CH - 8, floorY - 68 + k * 16, 12, 7);
          for (const t of toys) {
            const sh = cl(1 - (floorY - t.y) / 320, 0.3, 1);
            ctx.fillStyle = "#0006";
            ctx.beginPath();
            ctx.ellipse(t.x, floorY - 2, t.r * sh, t.r * 0.22 * sh, 0, 0, TAU);
            ctx.fill();
          }
          for (const t of toys) {
            ctx.save();
            ctx.translate(t.x, t.y);
            ctx.rotate(t.rot);
            ctx.scale(1 + t.sq, 1 - t.sq);
            ctx.shadowColor = t.col;
            ctx.shadowBlur = t.held ? 20 : 8;
            ctx.font = `${t.r * 1.9}px serif`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(t.icon, 0, t.r * 0.08);
            ctx.restore();
          }
          drawClaw();
          const gl = ctx.createLinearGradient(
            b.x,
            b.y,
            b.x + b.w * 0.6,
            b.y + b.h,
          );
          gl.addColorStop(0, "#ffffff1c");
          gl.addColorStop(0.25, "#ffffff08");
          gl.addColorStop(0.26, "#0000");
          ctx.fillStyle = gl;
          ctx.fillRect(b.x, b.y, b.w, b.h);
          ctx.restore();
          ctx.fillStyle = "#c9faff";
          ctx.textAlign = "center";
          ctx.font = "900 12px Nunito";
          ctx.fillText(
            "▼ PRIZE CHUTE ▼",
            chuteX,
            b.y + b.h + 16 + Math.sin(T * 5) * 2,
          );
        }
        function drawClaw() {
          const top = B.y + 12,
            hub = hubPos();
          ctx.strokeStyle = "#8fa6ad";
          ctx.lineWidth = 8;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(B.x + 14, top);
          ctx.lineTo(B.x + B.w - 14, top);
          ctx.stroke();
          ctx.strokeStyle = "#cfe3e8";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(B.x + 14, top - 2);
          ctx.lineTo(B.x + B.w - 14, top - 2);
          ctx.stroke();
          rr(C.x - 24, top - 10, 48, 20, 6, "#1a2733");
          rr(C.x - 17, top - 6, 34, 5, 2, "#ff6bd0");
          ctx.strokeStyle = "#cfe8ee";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(C.x, top + 8);
          ctx.lineTo(hub.x, hub.y);
          ctx.stroke();
          ctx.save();
          ctx.translate(hub.x, hub.y);
          ctx.rotate(-C.th);
          const o = 1 - C.jaw;
          ctx.fillStyle = "#3a4f5c";
          ctx.beginPath();
          ctx.arc(0, 0, 10, 0, TAU);
          ctx.fill();
          ctx.fillStyle = "#ff6bd0";
          ctx.beginPath();
          ctx.arc(0, 0, 4, 0, TAU);
          ctx.fill();
          ctx.strokeStyle = "#8aa3ab";
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(0, 4);
          ctx.lineTo(0, 34);
          ctx.stroke();
          ctx.strokeStyle = "#e0f2f6";
          ctx.lineWidth = 6;
          for (const s of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(s * 5, 4);
            ctx.lineTo(s * (15 + o * 24), 24);
            ctx.quadraticCurveTo(s * (16 + o * 24), 44, s * (5 + o * 16), 52);
            ctx.stroke();
            ctx.fillStyle = "#ed4055";
            ctx.beginPath();
            ctx.arc(s * (5 + o * 16), 52, 3.2, 0, TAU);
            ctx.fill();
          }
          ctx.restore();
        }
        function big(t, y, s, col) {
          ctx.font = `${s}px Bungee,Impact`;
          ctx.textAlign = "center";
          ctx.textBaseline = "alphabetic";
          ctx.lineWidth = s * 0.14;
          ctx.strokeStyle = "#4a0f1c";
          ctx.lineJoin = "round";
          ctx.strokeText(t, W / 2, y);
          ctx.fillStyle = col;
          ctx.fillText(t, W / 2, y);
        }
        function render() {
          ctx.save();
          if (shake > 0.3)
            ctx.translate((R() - 0.5) * shake, (R() - 0.5) * shake);
          bg();
          cabinet();
          inside();
          for (let i = 0; i < 60; i++) {
            ctx.globalAlpha = 0.25 + (i % 4) * 0.12;
            ctx.fillStyle = "#fff";
            ctx.beginPath();
            ctx.arc(
              (i * 137 + Math.sin(T * 0.8 + i) * 20) % W,
              (i * 83 + T * (25 + (i % 5) * 12)) % H,
              1 + (i % 3) * 0.5,
              0,
              TAU,
            );
            ctx.fill();
          }
          ctx.globalAlpha = 1;
          for (const q of parts) {
            const k = 1 - q.l / q.m;
            ctx.globalAlpha = Math.min(1, k * 2);
            if (q.tx) {
              ctx.font = "22px Bungee,Impact";
              ctx.textAlign = "center";
              ctx.lineWidth = 4;
              ctx.strokeStyle = "#000";
              ctx.strokeText(q.tx, q.x, q.y);
              ctx.fillStyle = q.c;
              ctx.fillText(q.tx, q.x, q.y);
            } else {
              ctx.fillStyle = q.c;
              ctx.beginPath();
              ctx.arc(q.x, q.y, q.z * k + 0.5, 0, TAU);
              ctx.fill();
            }
          }
          ctx.globalAlpha = 1;
          if (mode === "clear")
            big(
              `STAGE ${stage + 1} CLEAR!`,
              H * 0.34,
              Math.min(W * 0.09, 70) * (1 + Math.max(0, clearT - 1.7) * 1.5),
              "#ffe073",
            );
          ctx.restore();
        }
        function frame(now) {
          requestAnimationFrame(frame);
          const dt = Math.min(0.035, (now - last) / 1000 || 0);
          last = now;
          step(dt);
          render();
        }
        /* input */
        document.querySelectorAll("[data-hold]").forEach((b) => {
          const k = b.dataset.hold;
          b.onpointerdown = (e) => {
            e.preventDefault();
            ac();
            keys[k] = 1;
            b.setPointerCapture(e.pointerId);
            b.classList.add("down");
          };
          ["pointerup", "pointercancel", "lostpointercapture"].forEach((ev) =>
            b.addEventListener(ev, () => {
              keys[k] = 0;
              b.classList.remove("down");
            }),
          );
        });
        $("grab").onpointerdown = (e) => {
          e.preventDefault();
          press();
        };
        addEventListener("keydown", (e) => {
          keys[e.code] = 1;
          if (/Arrow|Space/.test(e.code)) e.preventDefault();
          if (e.code === "Space" && !e.repeat) press();
        });
        addEventListener("keyup", (e) => (keys[e.code] = 0));
        addEventListener("blur", () => (keys = {}));
        $("start").onclick = start;
        addEventListener("resize", resize);
        resize();
        hud();
        spawn();
        requestAnimationFrame(frame);
      })();
    