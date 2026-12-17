
      (() => {
        "use strict";
        const $ = (id) => document.getElementById(id),
          c = $("field"),
          ctx = c.getContext("2d"),
          R = Math.random,
          TAU = 6.2832,
          cl = (v, l, h) => Math.max(l, Math.min(h, v));
        let W,
          H,
          u = 1,
          a,
          mode = "menu",
          last = 0,
          T = 0,
          sc = [0, 0],
          secs = 60,
          p1,
          p2,
          ball,
          keys = {},
          parts = [],
          trail = [],
          shk = 0,
          hit = 0,
          cd = 0,
          goalT = 0,
          cool = 0,
          diff = 1,
          paused = false,
          flash = 0,
          wave = 0,
          msg = "",
          msgT = 0,
          A;
        const D = [
          { s: 195, r: 0.34, k: 0.65 },
          { s: 228, r: 0.2, k: 0.42 },
          { s: 262, r: 0.1, k: 0.26 },
        ];
        function resize() {
          const d = Math.min(devicePixelRatio || 1, 2);
          W = innerWidth;
          H = innerHeight;
          c.width = W * d;
          c.height = H * d;
          ctx.setTransform(d, 0, 0, d, 0, 0);
          u = cl(W / 1000, 0.55, 1.15);
          const por = W < H,
            mx = Math.max(34, W * 0.065);
          a = {
            x: mx,
            y: H * (por ? 0.4 : 0.44),
            w: W - 2 * mx,
            h: H * (por ? 0.36 : 0.34),
          };
          if (p1) {
            for (const p of [p1, p2]) {
              p.x = cl(p.x, a.x, a.x + a.w);
              p.y = cl(p.y, a.y, a.y + a.h);
            }
          }
        }
        const mk = (x, col, sh, face) => ({
          x,
          y: a.y + a.h / 2,
          vx: 0,
          vy: 0,
          z: 0,
          vz: 0,
          face,
          kick: 0,
          ph: 0,
          col,
          sh,
          hd: 0,
        });
        function reset(drop) {
          p1 = mk(a.x + a.w * 0.25, "#1e7bff", "#eaf4ff", 1);
          p2 = mk(a.x + a.w * 0.75, "#ff3d55", "#fff1f1", -1);
          ball = {
            x: W / 2,
            y: a.y + a.h / 2,
            z: drop ? 160 * u : 0,
            vx: 0,
            vy: 0,
            vz: 0,
            r: 13 * u,
            rot: 0,
          };
          trail = [];
        }
        /* audio */
        function ac() {
          try {
            A = A || new AudioContext();
            if (A.state === "suspended") A.resume();
          } catch {}
        }
        function tone(f, d, ty = "sine", v = 0.06, f2) {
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
        const whistle = () => {
            tone(2300, 0.16, "sine", 0.05);
            setTimeout(() => tone(2300, 0.4, "sine", 0.05), 210);
          },
          chord = () =>
            [523, 659, 784, 1047, 1319].forEach((f, i) =>
              setTimeout(() => tone(f, 0.45, "triangle", 0.07), i * 90),
            );
        /* particles */
        const spark = (x, y, n, col, s, g = 700) => {
          for (let i = 0; i < n; i++) {
            const an = R() * TAU,
              v = s * (0.3 + R());
            parts.push({
              x,
              y,
              vx: Math.cos(an) * v,
              vy: Math.sin(an) * v - s * 0.3,
              g,
              l: 0,
              m: 0.35 + R() * 0.35,
              z: 2 + R() * 2.5,
              c: col,
            });
          }
        };
        const ring = (x, y, col) =>
          parts.push({
            x,
            y,
            ring: 1,
            l: 0,
            m: 0.4,
            c: col,
            vx: 0,
            vy: 0,
            g: 0,
          });
        function confetti(x, y) {
          const cs = [
            "#ff3d55",
            "#ffe36d",
            "#3df0a0",
            "#4da3ff",
            "#c77dff",
            "#fff",
          ];
          for (let i = 0; i < 110; i++)
            parts.push({
              x,
              y,
              vx: (R() - 0.5) * 1000 * u,
              vy: -(300 + R() * 800) * u,
              g: 900,
              l: 0,
              m: 2 + R() * 1.3,
              c: cs[i % 6],
              z: 5 + R() * 6,
              cf: 1,
              rot: R() * 6,
              vr: (R() - 0.5) * 16,
              ph: R() * 6,
            });
        }
        /* actions */
        function shoot(p, lob) {
          if (mode !== "play") return false;
          const dx = ball.x - p.x,
            dy = ball.y - p.y;
          if (Math.hypot(dx, dy) > 92 * u || ball.z > 70 * u) return false;
          const dir = p === p1 ? 1 : -1,
            gx = dir > 0 ? a.x + a.w : a.x;
          let ay = a.y + a.h * (0.4 + R() * 0.26);
          if (p === p1)
            ay +=
              ((keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0)) * a.h * 0.2;
          const tx = gx - ball.x,
            ty = ay - ball.y,
            m = Math.hypot(tx, ty) || 1,
            pw = (lob ? 540 : 760) * u;
          ball.vx = (tx / m) * pw + p.vx * 0.3;
          ball.vy = (ty / m) * pw * 0.8 + p.vy * 0.3 + (R() - 0.5) * 40 * u;
          ball.vz = (lob ? 640 : 90) * u;
          p.kick = 0.26;
          p.face = dir;
          shk = Math.max(shk, lob ? 4 : 7);
          hit = 0.035;
          const by = ball.y - ball.z - ball.r * 0.6;
          ring(ball.x, by, "#fff");
          spark(ball.x, by, 10, lob ? "#fff08a" : "#fff", 260 * u);
          tone(220, 0.12, "triangle", 0.12, 70);
          return true;
        }
        function jump(p) {
          if (mode === "play" && !p.z) p.vz = 440 * u;
        }
        function goal(side) {
          const cpu = side === 0;
          sc[cpu ? 1 : 0]++;
          $("s1").textContent = sc[0];
          $("s2").textContent = sc[1];
          const e = $(cpu ? "s2" : "s1");
          e.classList.remove("bump");
          void e.offsetWidth;
          e.classList.add("bump");
          mode = "goal";
          goalT = 2.6;
          shk = 24;
          flash = 1;
          wave = 1;
          msg = cpu ? "CPU SCORES!" : "GOAL!";
          msgT = 2.4;
          (cpu ? p2 : p1).vz = 520 * u;
          confetti(side === 0 ? a.x : a.x + a.w, a.y + a.h * 0.5);
          chord();
        }
        function mv(p, ix, iy, spd, dt) {
          const m = Math.hypot(ix, iy) || 1,
            on = ix || iy ? 1 : 0,
            k = Math.min(1, 11 * dt);
          p.vx += ((ix / m) * spd * on - p.vx) * k;
          p.vy += ((iy / m) * spd * on - p.vy) * k;
          p.x = cl(p.x + p.vx * dt, a.x + 20 * u, a.x + a.w - 20 * u);
          p.y = cl(p.y + p.vy * dt, a.y + 14 * u, a.y + a.h - 6 * u);
          if (ix > 0.1) p.face = 1;
          else if (ix < -0.1) p.face = -1;
          const sp = Math.hypot(p.vx, p.vy);
          p.ph += sp * dt * 0.05;
          p.kick = Math.max(0, p.kick - dt);
          p.hd = Math.max(0, p.hd - dt);
          if (sp > spd * 0.55 && R() < dt * 18)
            spark(p.x - p.face * 6 * u, p.y, 1, "#8be05a", 70 * u, 300);
          if (p.z || p.vz) {
            p.vz -= 1500 * u * dt;
            p.z += p.vz * dt;
            if (p.z <= 0) {
              if (p.vz < -250 * u) spark(p.x, p.y, 6, "#8be05a", 120 * u, 300);
              p.z = p.vz = 0;
            }
          }
        }
        function cpu(dt) {
          const d = D[diff];
          cool -= dt;
          const px = ball.x + ball.vx * d.r,
            py = ball.y + ball.vy * d.r,
            mid = a.y + a.h / 2;
          let tx, ty;
          if (ball.x < p2.x - 8 * u) {
            tx = px + 34 * u;
            ty = py;
          } else if (ball.x > a.x + a.w * 0.75) {
            tx = a.x + a.w - 60 * u;
            ty = cl(py, a.y + a.h * 0.35, a.y + a.h * 0.7);
          } else {
            tx = px + 70 * u;
            ty = py + (py < mid ? 1 : -1) * 70 * u;
          }
          const dx = tx - p2.x,
            dy = ty - p2.y,
            m = Math.hypot(dx, dy),
            go = m > 6 * u;
          mv(p2, go ? dx / m : 0, go ? dy / m : 0, d.s * u, dt);
          p2.face = -1;
          const bd = Math.hypot(ball.x - p2.x, ball.y - p2.y);
          if (
            cool <= 0 &&
            bd < 80 * u &&
            ball.x < p2.x + 6 * u &&
            ball.z < 60 * u &&
            shoot(p2, R() < 0.18)
          )
            cool = d.k;
          if (ball.z > 38 * u && bd < 95 * u && !p2.z && R() < dt * 6)
            p2.vz = 430 * u;
        }
        function physics(dt) {
          const ix = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0),
            iy = (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0);
          if (mode === "play") {
            mv(p1, ix, iy, 250 * u, dt);
            cpu(dt);
          } else {
            mv(p1, 0, 0, 0, dt);
            mv(p2, 0, 0, 0, dt);
          }
          const dx = p2.x - p1.x,
            dy = p2.y - p1.y,
            d = Math.hypot(dx, dy),
            mn = 34 * u;
          if (d < mn && d > 0) {
            const o = (mn - d) / 2;
            p1.x -= (dx / d) * o;
            p1.y -= (dy / d) * o;
            p2.x += (dx / d) * o;
            p2.y += (dy / d) * o;
          }
          if (mode === "count") return;
          const b = ball;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          if (b.z > 0 || b.vz > 0) {
            b.vz -= 1500 * u * dt;
            b.z += b.vz * dt;
            if (b.z <= 0) {
              b.z = 0;
              if (b.vz < -140 * u) {
                b.vz *= -0.55;
                spark(b.x, b.y, 4, "#8be05a", 90 * u, 300);
                tone(130, 0.08, "sine", 0.06, 60);
              } else b.vz = 0;
            }
          }
          const fr = Math.pow(b.z > 0 ? 0.8 : 0.38, dt);
          b.vx *= fr;
          b.vy *= fr;
          if (!b.z && Math.hypot(b.vx, b.vy) < 8 * u) b.vx = b.vy = 0;
          b.rot += (b.vx * dt) / b.r;
          if (Math.hypot(b.vx, b.vy) > 380 * u)
            trail.push({ x: b.x, y: b.y - b.z - b.r * 0.6, l: 0.35 });
          for (const p of [p1, p2]) {
            const ex = b.x - p.x,
              ey = b.y - p.y,
              e = Math.hypot(ex, ey),
              RR = 22 * u + b.r;
            if (e < RR && e > 0 && b.z < 46 * u && p.z < 26 * u) {
              const nx = ex / e,
                ny = ey / e,
                vr = (b.vx - p.vx) * nx + (b.vy - p.vy) * ny;
              b.x += nx * (RR - e);
              b.y += ny * (RR - e);
              if (vr < 0) {
                b.vx -= 1.35 * vr * nx;
                b.vy -= 1.35 * vr * ny;
                if (vr < -200 * u) {
                  spark(b.x, b.y - b.r, 5, "#fff", 120 * u);
                  tone(180, 0.06, "sine", 0.05, 90);
                }
              }
              b.vx += p.vx * 0.35;
              b.vy += p.vy * 0.35;
            } else if (
              p.z > 10 * u &&
              p.hd <= 0 &&
              b.z > 25 * u &&
              b.z < 100 * u &&
              e < RR + 10 * u &&
              mode === "play"
            ) {
              b.vx = (p === p1 ? 1 : -1) * 400 * u;
              b.vy += (R() - 0.5) * 120 * u;
              b.vz = 240 * u;
              p.hd = 0.35;
              shk = Math.max(shk, 5);
              ring(b.x, b.y - b.z, "#ffe36d");
              tone(300, 0.1, "triangle", 0.1, 120);
            }
          }
          const m1 = a.y + a.h * 0.3,
            m2 = a.y + a.h * 0.76,
            gz = 72 * u,
            nt = 46 * u;
          b.y = cl(b.y, a.y + b.r, a.y + a.h - b.r);
          if (mode === "play") {
            for (const s of [0, 1]) {
              const L = s === 0 ? b.x - b.r < a.x : b.x + b.r > a.x + a.w;
              if (!L) continue;
              const sg = s === 0 ? 1 : -1,
                wx = s === 0 ? a.x + b.r : a.x + a.w - b.r;
              if (b.y > m1 && b.y < m2) {
                if (b.z < gz) {
                  goal(s);
                  return;
                }
                b.x = wx;
                b.vx = sg * Math.abs(b.vx) * 0.5;
                b.vz = -Math.abs(b.vz);
              } else {
                b.x = wx;
                b.vx = sg * Math.abs(b.vx) * 0.7;
              }
            }
          } else if (mode === "goal") {
            b.x = cl(b.x, a.x - nt, a.x + a.w + nt);
            if (b.x < a.x || b.x > a.x + a.w) b.y = cl(b.y, m1 + b.r, m2 - b.r);
            if (b.x <= a.x - nt || b.x >= a.x + a.w + nt) b.vx *= -0.3;
          }
        }
        function step(dt) {
          T += dt;
          wave = Math.max(0, wave - dt * 0.45);
          flash = Math.max(0, flash - dt * 1.6);
          shk *= Math.exp(-7 * dt);
          msgT -= dt;
          for (const q of parts) {
            q.l += dt;
            q.vy += q.g * dt;
            q.vx *= 0.992;
            q.x += q.vx * dt;
            q.y += q.vy * dt;
            if (q.cf) q.rot += q.vr * dt;
          }
          parts = parts.filter((q) => q.l < q.m);
          for (const t of trail) t.l -= dt;
          trail = trail.filter((t) => t.l > 0);
          if (mode === "menu" || mode === "over") {
            mv(p1, 0, 0, 0, dt);
            mv(p2, 0, 0, 0, dt);
            return;
          }
          if (hit > 0) {
            hit -= dt;
            return;
          }
          if (mode === "count") {
            physics(dt);
            cd -= dt;
            if (cd <= 0) {
              mode = "play";
              whistle();
            }
            return;
          }
          if (mode === "goal") {
            goalT -= dt;
            const s = dt * (goalT > 1.9 ? 0.3 : 0.75);
            physics(s);
            if (goalT <= 0) {
              reset(true);
              mode = "count";
              cd = 2.4;
            }
            return;
          }
          secs -= dt;
          const t = $("timer");
          t.textContent = Math.max(0, Math.ceil(secs));
          t.classList.toggle("low", secs <= 10);
          if (secs <= 0) {
            end();
            return;
          }
          for (let i = 0; i < 2; i++) if (mode === "play") physics(dt / 2);
        }
        function show(t, p, b) {
          $("ct").innerHTML = t;
          $("cp").innerHTML = p;
          $("start").textContent = b;
          $("overlay").classList.remove("hide");
        }
        function end() {
          mode = "over";
          whistle();
          const w =
            sc[0] > sc[1]
              ? "YOU<br>WIN!"
              : sc[0] < sc[1]
                ? "CPU<br>WINS!"
                : "FULL<br>TIME!";
          if (sc[0] > sc[1]) confetti(W / 2, a.y);
          show(
            w,
            `Final score <b>${sc[0]} — ${sc[1]}</b><br>${sc[0] > sc[1] ? "Champion move!" : sc[0] < sc[1] ? "So close. Try again!" : "An even match!"}`,
            "REMATCH",
          );
        }
        function start() {
          ac();
          sc = [0, 0];
          secs = 60;
          $("s1").textContent = $("s2").textContent = "0";
          $("timer").textContent = 60;
          $("timer").classList.remove("low");
          parts = [];
          reset(true);
          mode = "count";
          cd = 3.4;
          $("overlay").classList.add("hide");
        }
        /* drawing */
        const HC = ["#f2b3c8", "#e9b894", "#c58fc9", "#a89be0", "#f0977b"],
          BC = ["#2b3478", "#c9457f", "#3aa6c9", "#e9b64f"];
        function crowd() {
          const top = H * 0.06,
            bot = a.y - 48 * u,
            rows = 5,
            rh = (bot - top) / rows;
          let g = ctx.createLinearGradient(0, 0, 0, bot);
          g.addColorStop(0, "#17285f");
          g.addColorStop(1, "#59478f");
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, W, bot + 4);
          for (let r = 0; r < rows; r++) {
            const y = top + r * rh + rh * 0.55,
              sz = rh * 0.4;
            for (let x = -10 + (r % 2) * sz; x < W + 20; x += sz * 1.9) {
              const i = (x * 0.37 + r * 13) | 0,
                ii = Math.abs(i),
                bob =
                  Math.sin(T * (3 + (ii % 3)) + ii) *
                    sz *
                    0.15 *
                    (1 + wave * 3) -
                  (wave > 0
                    ? Math.abs(Math.sin(T * 8 + ii)) * sz * 0.6 * wave
                    : 0);
              ctx.fillStyle = BC[(ii + r) % 4];
              ctx.beginPath();
              ctx.ellipse(
                x,
                y + sz * 0.95 + bob,
                sz * 0.62,
                sz * 0.5,
                0,
                0,
                TAU,
              );
              ctx.fill();
              ctx.fillStyle = HC[ii % 5];
              ctx.beginPath();
              ctx.arc(x, y + bob, sz * 0.45, 0, TAU);
              ctx.fill();
            }
          }
          ctx.fillStyle = "#fff";
          for (let i = 0; i < 4; i++)
            if (R() < 0.25) {
              const x = R() * W,
                y = top + R() * (bot - top);
              ctx.globalAlpha = 0.9;
              ctx.fillRect(x - 1, y - 5, 2, 10);
              ctx.fillRect(x - 5, y - 1, 10, 2);
            }
          ctx.globalAlpha = 1;
          for (let i = 0; i < 5; i++) {
            const x = W * (0.1 + i * 0.2),
              y = H * 0.035;
            const gl = ctx.createRadialGradient(x, y, 2, x, y, 90);
            gl.addColorStop(0, "#fff");
            gl.addColorStop(0.15, "#fffde5aa");
            gl.addColorStop(1, "#fff0");
            ctx.fillStyle = gl;
            ctx.fillRect(x - 90, y - 90, 180, 180);
          }
          const by = a.y - 46 * u,
            bh = 30 * u;
          for (let x = 0, i = 0; x < W; x += 210 * u, i++) {
            ctx.fillStyle = i % 2 ? "#0d2a6b" : "#b0172f";
            ctx.fillRect(x, by, 210 * u, bh);
            ctx.fillStyle = "#fff";
            ctx.font = `${13 * u}px Bungee,Impact`;
            ctx.textAlign = "center";
            ctx.fillText("STADIUM STARS ★", x + 105 * u, by + bh * 0.68);
          }
        }
        function pitch() {
          crowd();
          const gy = a.y - 16 * u;
          let g = ctx.createLinearGradient(0, gy, 0, H);
          g.addColorStop(0, "#3fae2c");
          g.addColorStop(1, "#1a7a18");
          ctx.fillStyle = g;
          ctx.fillRect(0, gy, W, H - gy);
          ctx.fillStyle = "#fff";
          ctx.globalAlpha = 0.06;
          const sw = a.w / 10;
          for (let i = 0; i < 10; i += 2)
            ctx.fillRect(a.x + i * sw, gy, sw, H - gy);
          ctx.globalAlpha = 1;
          ctx.strokeStyle = "#f3ffd8";
          ctx.lineWidth = 4 * u;
          ctx.strokeRect(a.x, a.y, a.w, a.h);
          ctx.beginPath();
          ctx.moveTo(W / 2, a.y);
          ctx.lineTo(W / 2, a.y + a.h);
          ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(
            W / 2,
            a.y + a.h / 2,
            a.h * 0.2,
            a.h * 0.2 * 0.9,
            0,
            0,
            TAU,
          );
          ctx.stroke();
          for (const s of [0, 1]) {
            const x = s ? a.x + a.w : a.x;
            ctx.strokeRect(
              s ? x - a.w * 0.13 : x,
              a.y + a.h * 0.18,
              a.w * 0.13,
              a.h * 0.64,
            );
          }
        }
        function goals(front) {
          const nt = 46 * u,
            m1 = a.y + a.h * 0.3,
            m2 = a.y + a.h * 0.76;
          for (const s of [0, 1]) {
            const x = s ? a.x + a.w : a.x,
              d = s ? 1 : -1;
            if (!front) {
              ctx.fillStyle = "#ffffff18";
              ctx.fillRect(Math.min(x, x + d * nt), m1, nt, m2 - m1);
              ctx.strokeStyle = "#ffffff77";
              ctx.lineWidth = 1;
              for (let i = 1; i < 6; i++) {
                ctx.beginPath();
                ctx.moveTo(x + (d * nt * i) / 6, m1);
                ctx.lineTo(x + (d * nt * i) / 6, m2);
                ctx.stroke();
              }
              for (let i = 1; i < 8; i++) {
                ctx.beginPath();
                ctx.moveTo(x, m1 + ((m2 - m1) * i) / 8);
                ctx.lineTo(x + d * nt, m1 + ((m2 - m1) * i) / 8);
                ctx.stroke();
              }
            } else {
              ctx.strokeStyle = "#fff";
              ctx.lineWidth = 6 * u;
              ctx.lineCap = "round";
              ctx.beginPath();
              ctx.moveTo(x, m1);
              ctx.lineTo(x, m2);
              ctx.stroke();
              ctx.beginPath();
              ctx.moveTo(x + d * nt, m1);
              ctx.lineTo(x, m1);
              ctx.lineTo(x, m2);
              ctx.lineTo(x + d * nt, m2);
              ctx.stroke();
            }
          }
        }
        function player(p) {
          const run = Math.hypot(p.vx, p.vy) > 25 * u,
            sp = p.ph;
          ctx.fillStyle = "#0006";
          ctx.beginPath();
          const sh = 1 - Math.min(0.4, p.z / (200 * u));
          ctx.ellipse(p.x, p.y, 24 * u * sh, 7 * u * sh, 0, 0, TAU);
          ctx.fill();
          ctx.save();
          ctx.translate(p.x, p.y - p.z);
          const sq =
            (run ? Math.abs(Math.sin(sp * 2)) * 0.04 : 0) +
            (p.vz > 0 ? 0.08 : p.z ? 0 : 0);
          ctx.scale(p.face * u * (1 - sq), u * (1 + sq));
          ctx.lineCap = "round";
          const leg = (i) => {
            let an = run ? Math.sin(sp + (i > 0 ? 0 : Math.PI)) * 0.85 : 0;
            if (i > 0 && p.kick > 0) an = -1 + (1 - p.kick / 0.26) * 2.5;
            if (p.z) an = i * 0.5;
            const hx = i * 5,
              fx = hx + Math.sin(an) * 21,
              fy = -20 + Math.cos(an) * 21;
            ctx.strokeStyle = "#e9b188";
            ctx.lineWidth = 7;
            ctx.beginPath();
            ctx.moveTo(hx, -20);
            ctx.lineTo(fx, fy);
            ctx.stroke();
            ctx.strokeStyle = p.col;
            ctx.lineWidth = 8;
            ctx.beginPath();
            ctx.moveTo(fx, fy - 1);
            ctx.lineTo(fx * 0.85 + hx * 0.15, fy - 7);
            ctx.stroke();
            ctx.fillStyle = "#14161a";
            ctx.beginPath();
            ctx.ellipse(fx + 4, fy + 2, 7, 4, 0, 0, TAU);
            ctx.fill();
          };
          leg(-1);
          const arm = (i, an) => {
            ctx.strokeStyle = "#e9b188";
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.moveTo(i * 9, -42);
            ctx.lineTo(i * 9 + Math.sin(an) * 14, -42 + Math.cos(an) * 13);
            ctx.stroke();
          };
          arm(-1, run ? Math.sin(sp) * 0.9 : 0.2);
          ctx.fillStyle = p.col;
          ctx.beginPath();
          ctx.ellipse(0, -34, 11.5, 15, 0, 0, TAU);
          ctx.fill();
          ctx.fillStyle = p.sh;
          ctx.fillRect(-3, -44, 6, 22);
          ctx.fillStyle = "#161a28";
          ctx.beginPath();
          ctx.ellipse(0, -21, 11, 7, 0, 0, TAU);
          ctx.fill();
          leg(1);
          arm(1, p.z ? -2.4 : run ? -Math.sin(sp) * 0.9 : -0.2);
          ctx.fillStyle = "#e9b188";
          ctx.beginPath();
          ctx.ellipse(2, -56, 12, 12, 0, 0, TAU);
          ctx.fill();
          ctx.fillStyle = "#3a2620";
          ctx.beginPath();
          ctx.arc(1, -58, 12.5, Math.PI * 1.05, TAU * 0.98);
          ctx.fill();
          ctx.fillStyle = "#111";
          ctx.beginPath();
          ctx.arc(8, -56, 2, 0, TAU);
          ctx.fill();
          ctx.restore();
        }
        function drawBall() {
          const b = ball,
            r = b.r,
            sh = 1 - Math.min(0.5, b.z / (260 * u));
          ctx.fillStyle = "#0006";
          ctx.beginPath();
          ctx.ellipse(b.x, b.y, r * sh * 1.1, r * 0.4 * sh, 0, 0, TAU);
          ctx.fill();
          ctx.fillStyle = "#fff";
          for (const t of trail) {
            ctx.globalAlpha = t.l * 1.3;
            ctx.beginPath();
            ctx.arc(t.x, t.y, r * t.l * 2, 0, TAU);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
          ctx.save();
          ctx.translate(b.x, b.y - b.z - r * 0.6);
          ctx.rotate(b.rot);
          const g = ctx.createRadialGradient(
            -r * 0.3,
            -r * 0.3,
            r * 0.1,
            0,
            0,
            r,
          );
          g.addColorStop(0, "#fff");
          g.addColorStop(1, "#cfd5de");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, TAU);
          ctx.fill();
          ctx.fillStyle = "#1c2028";
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.3, 0, TAU);
          ctx.fill();
          for (let i = 0; i < 5; i++) {
            const an = (i * TAU) / 5;
            ctx.beginPath();
            ctx.arc(
              Math.cos(an) * r * 0.74,
              Math.sin(an) * r * 0.74,
              r * 0.2,
              0,
              TAU,
            );
            ctx.fill();
          }
          ctx.strokeStyle = "#1c2028";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, TAU);
          ctx.stroke();
          ctx.restore();
        }
        function big(t, y, s, col) {
          ctx.font = `${s}px Bungee,Impact`;
          ctx.textAlign = "center";
          ctx.lineWidth = s * 0.14;
          ctx.strokeStyle = "#111";
          ctx.lineJoin = "round";
          ctx.strokeText(t, W / 2, y);
          ctx.fillStyle = col;
          ctx.fillText(t, W / 2, y);
        }
        function render() {
          ctx.save();
          ctx.translate((R() - 0.5) * shk, (R() - 0.5) * shk);
          const zm = 1 + Math.min(0.05, flash * 0.05);
          ctx.translate(W / 2, H / 2);
          ctx.scale(zm, zm);
          ctx.translate(-W / 2, -H / 2);
          pitch();
          goals(false);
          const L = [
            { y: p1.y, f: () => player(p1) },
            { y: p2.y, f: () => player(p2) },
            { y: ball.y, f: drawBall },
          ].sort((x, y) => x.y - y.y);
          for (const o of L) o.f();
          goals(true);
          for (const q of parts) {
            const k = 1 - q.l / q.m;
            if (q.ring) {
              ctx.globalAlpha = k;
              ctx.strokeStyle = q.c;
              ctx.lineWidth = 4 * k * u;
              ctx.beginPath();
              ctx.arc(q.x, q.y, 8 * u + (1 - k) * 55 * u, 0, TAU);
              ctx.stroke();
            } else if (q.cf) {
              ctx.globalAlpha = Math.min(1, k * 3);
              ctx.fillStyle = q.c;
              ctx.save();
              ctx.translate(q.x, q.y);
              ctx.rotate(q.rot);
              ctx.scale(1, Math.cos(q.l * 9 + q.ph));
              ctx.fillRect(-q.z / 2, -q.z / 3, q.z, q.z * 0.6);
              ctx.restore();
            } else {
              ctx.globalAlpha = k;
              ctx.fillStyle = q.c;
              ctx.beginPath();
              ctx.arc(q.x, q.y, q.z * k * u + 0.5, 0, TAU);
              ctx.fill();
            }
          }
          ctx.globalAlpha = 1;
          const vg = ctx.createRadialGradient(
            W / 2,
            H / 2,
            H * 0.35,
            W / 2,
            H / 2,
            H * 0.95,
          );
          vg.addColorStop(0, "#0000");
          vg.addColorStop(1, "#000a");
          ctx.fillStyle = vg;
          ctx.fillRect(0, 0, W, H);
          if (flash > 0) {
            ctx.fillStyle = `rgba(255,255,255,${flash * 0.45})`;
            ctx.fillRect(0, 0, W, H);
          }
          ctx.restore();
          if (mode === "count") {
            const n = cd > 0.4 ? Math.ceil(cd - 0.4) : 0,
              f = (cd - 0.4) % 1,
              s = (n ? 70 + Math.max(0, f) * 50 : 90) * Math.max(0.7, u);
            big(n ? String(n) : "GO!", H * 0.3, s, n ? "#fff" : "#3df0a0");
          }
          if (msgT > 0 && mode === "goal")
            big(
              msg,
              H * 0.28,
              Math.min(W * 0.12, 110) * (1 + Math.max(0, msgT - 2.1) * 1.5),
              "#ffe36d",
            );
          if (paused) big("PAUSED", H * 0.3, 70 * Math.max(0.7, u), "#fff");
        }
        function frame(now) {
          requestAnimationFrame(frame);
          const dt = Math.min(0.033, (now - last) / 1000 || 0);
          last = now;
          if (!paused) step(dt);
          render();
        }
        /* input */
        addEventListener("keydown", (e) => {
          keys[e.code] = 1;
          if (/Arrow|Space/.test(e.code)) e.preventDefault();
          if (e.repeat) return;
          if (e.code === "KeyP" || e.code === "Escape") {
            if (mode !== "menu" && mode !== "over") paused = !paused;
          }
          if (paused) return;
          if (e.code === "KeyZ") shoot(p1, false);
          if (e.code === "KeyX") shoot(p1, true);
          if (e.code === "Space") jump(p1);
        });
        addEventListener("keyup", (e) => (keys[e.code] = 0));
        addEventListener("blur", () => {
          if (mode === "play" || mode === "count") paused = true;
          keys = {};
        });
        c.addEventListener("pointerdown", () => {
          if (paused) paused = false;
        });
        const joy = $("joy"),
          knob = joy.firstElementChild;
        let ja = false;
        function jm(e) {
          const r = joy.getBoundingClientRect();
          let dx = (e.clientX - r.left - r.width / 2) / (r.width * 0.34),
            dy = (e.clientY - r.top - r.height / 2) / (r.height * 0.34);
          const m = Math.hypot(dx, dy);
          if (m > 1) {
            dx /= m;
            dy /= m;
          }
          knob.style.transform = `translate(${dx * 34}px,${dy * 34}px)`;
          keys.ArrowLeft = dx < -0.24;
          keys.ArrowRight = dx > 0.24;
          keys.ArrowUp = dy < -0.24;
          keys.ArrowDown = dy > 0.24;
        }
        joy.onpointerdown = (e) => {
          e.preventDefault();
          ac();
          ja = true;
          joy.setPointerCapture(e.pointerId);
          jm(e);
        };
        joy.onpointermove = (e) => {
          if (ja) jm(e);
        };
        joy.onpointerup = joy.onpointercancel = () => {
          ja = false;
          keys.ArrowLeft = keys.ArrowRight = keys.ArrowUp = keys.ArrowDown = 0;
          knob.style.transform = "";
        };
        $("mk").onpointerdown = (e) => {
          e.preventDefault();
          if (paused) paused = false;
          shoot(p1, false);
        };
        $("ml").onpointerdown = (e) => {
          e.preventDefault();
          shoot(p1, true);
        };
        $("mj").onpointerdown = (e) => {
          e.preventDefault();
          jump(p1);
        };
        $("seg").onclick = (e) => {
          const b = e.target.closest("button");
          if (!b) return;
          diff = +b.dataset.d;
          [...$("seg").children].forEach((x) =>
            x.classList.toggle("on", x === b),
          );
        };
        $("start").onclick = start;
        addEventListener("resize", resize);
        resize();
        reset(false);
        requestAnimationFrame(frame);
      })();
    
