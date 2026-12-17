
      (() => {
        "use strict";
        const $ = (id) => document.getElementById(id);
        const P = [
          ["Pink", "#fa7394", "#ffc0cd", "#fb7897", "#b74261"],
          ["Mint", "#65d7ae", "#b7f5df", "#69dbb3", "#329676"],
          ["Yellow", "#ffc844", "#fff0a2", "#ffcc4b", "#b67c21"],
          ["Blue", "#5e9ef4", "#addaff", "#5b9cf3", "#3154a8"],
          ["Purple", "#b276ed", "#e4bdff", "#b37af3", "#7541b1"],
          ["Orange", "#ec874e", "#ffc69a", "#f18b4c", "#ad4d2d"],
          ["Lime", "#8bc94d", "#c9f393", "#8bc744", "#4c7e29"],
          ["Rose", "#db68c5", "#ffb7f1", "#e16acb", "#923d91"],
        ];
        let stage = 1,
          score = 0,
          best = 1,
          cap = 4,
          goal = 3,
          tubes = [],
          sel = -1,
          moves = 0,
          hist = [],
          busy = false,
          paused = false;
        try {
          best = Math.max(1, +localStorage.getItem("nutsort-best") || 1);
          score = +localStorage.getItem("nutsort-score") || 0;
        } catch {}
        $("best").textContent = best;
        $("score").textContent = score;
        const ncol = () => Math.min(8, 2 + stage);
        function make() {
          const n = ncol();
          goal = stage >= 9 ? 4 : 3;
          cap = 2 ** (goal - 1);
          const a = Array.from({ length: n + 1 }, () => []);
          for (let c = 0; c < n; c++) a[c].push({ color: c, level: goal });
          let g = 0;
          while (g++ < n * cap * 4) {
            const s = a
              .map((t, i) => (t.length && t[t.length - 1].level > 1 ? i : -1))
              .filter((i) => i >= 0);
            if (!s.length) break;
            const src = s[(Math.random() * s.length) | 0],
              d = a
                .map((t, i) => (i !== src && t.length < cap ? i : -1))
                .filter((i) => i >= 0);
            if (!d.length) break;
            const p = a[src].pop(),
              ch = { color: p.color, level: p.level - 1 };
            a[src].push({ ...ch });
            a[d[(Math.random() * d.length) | 0]].push({ ...ch });
          }
          return a;
        }
        function load() {
          tubes = make();
          sel = -1;
          moves = 0;
          hist = [];
          busy = paused = false;
          $("level").textContent = "STAGE " + stage;
          $("moves").textContent = "MOVES 0";
          $("challenge").textContent = `${ncol()} COLORS · ×${cap}`;
          $("mission").innerHTML =
            "Merge matching nuts into <em>Master Nuts</em>";
          render(true);
          prog();
        }
        function mk(n, d) {
          const e = document.createElement("i");
          e.className =
            "nut" +
            (n.level === goal ? " master" : "") +
            (d >= 0 ? " drop" : "");
          const p = P[n.color];
          e.style.cssText =
            `--a:${p[2]};--b:${p[3]};--c:${p[4]}` +
            (d >= 0 ? `;animation-delay:${d}ms` : "");
          const s = document.createElement("span");
          s.textContent = n.level > 1 ? "×" + 2 ** (n.level - 1) : "";
          e.append(s);
          return e;
        }
        function render(anim) {
          const r = $("board");
          r.innerHTML = "";
          r.style.setProperty("--cap", cap);
          r.classList.toggle("mega", cap > 4);
          r.style.gridTemplateColumns = `repeat(${innerWidth < 700 ? 3 : Math.min(5, tubes.length)},minmax(60px,1fr))`;
          tubes.forEach((t, i) => {
            const b = document.createElement("button");
            b.className = "bolt";
            b.type = "button";
            b.setAttribute("aria-label", `Bolt ${i + 1}, ${t.length} nuts`);
            const s = document.createElement("span");
            s.className = "stack";
            t.forEach((n, k) => s.append(mk(n, anim ? (i * 3 + k) * 50 : -1)));
            const bs = document.createElement("i");
            bs.className = "base";
            b.append(s, bs);
            b.onclick = () => tap(i);
            r.append(b);
          });
        }
        const bolts = () => $("board").children,
          topEl = (i) => bolts()[i].querySelector(".stack").lastElementChild;
        function setSel(i) {
          document
            .querySelectorAll(".lift")
            .forEach((e) => e.classList.remove("lift"));
          document
            .querySelectorAll(".sel")
            .forEach((e) => e.classList.remove("sel"));
          sel = i;
          if (i >= 0) {
            bolts()[i].classList.add("sel");
            topEl(i).classList.add("lift");
          }
        }
        const isM = (t) => t.length === 1 && t[0].level === goal,
          won = () =>
            tubes.every((t) => !t.length || isM(t)) &&
            tubes.filter(isM).length === ncol();
        function prog() {
          const tot = ncol() * cap,
            cur = tubes.reduce((s, t) => s + t.length, 0);
          $("progress").style.width =
            Math.min(100, ((tot - cur) / (ncol() * (cap - 1))) * 100) + "%";
        }
        const top = (t) => t[t.length - 1];
        function valid(a, b) {
          if (a === b || !tubes[a].length || tubes[b].length >= cap)
            return false;
          const f = top(tubes[a]),
            t = top(tubes[b]);
          return !t || t.color === f.color;
        }
        function shake(i) {
          const b = bolts()[i];
          b.classList.remove("shake");
          void b.offsetWidth;
          b.classList.add("shake");
          buzz(12);
        }
        function tap(i) {
          if (busy || paused) return;
          ac();
          if (sel < 0) {
            if (!tubes[i].length) {
              toast("That bolt is empty");
              shake(i);
              return;
            }
            setSel(i);
            tone(300, 0.09, "triangle", 0.05);
            buzz(8);
            return;
          }
          if (sel === i) {
            setSel(-1);
            tone(240, 0.07, "triangle", 0.04);
            return;
          }
          if (!valid(sel, i)) {
            toast(
              tubes[i].length >= cap
                ? "That bolt is full"
                : "Pick a matching color or empty bolt",
            );
            shake(i);
            tone(120, 0.15, "sawtooth", 0.04);
            return;
          }
          move(sel, i);
        }
        function move(a, b) {
          hist.push({
            tubes: tubes.map((t) => t.map((n) => ({ ...n }))),
            score,
          });
          busy = true;
          const sEl = topEl(a),
            r0 = sEl.getBoundingClientRect(),
            nut = tubes[a].pop(),
            tp = top(tubes[b]),
            merged = !!tp && tp.level === nut.level && tp.level < goal;
          const dEl = bolts()[b].querySelector(".stack").lastElementChild,
            oldLbl = dEl ? dEl.textContent : "";
          let r1;
          if (merged) r1 = dEl.getBoundingClientRect();
          if (merged) {
            tp.level++;
            score += 20 * tp.level;
          } else tubes[b].push(nut);
          score += 2;
          moves++;
          $("moves").textContent = "MOVES " + moves;
          sel = -1;
          render();
          prog();
          let tEl;
          if (merged) {
            tEl = topEl(b);
            tEl.firstChild.textContent = oldLbl;
            tEl.classList.remove("master");
          } else {
            tEl = topEl(b);
            tEl.style.visibility = "hidden";
            r1 = tEl.getBoundingClientRect();
          }
          const f = mk(nut, -1);
          f.classList.add("fly");
          Object.assign(f.style, {
            left: r0.left + "px",
            top: r0.top + "px",
            width: r0.width + "px",
            height: r0.height + "px",
          });
          document.body.append(f);
          const dx = r1.left - r0.left,
            dy = r1.top - r0.top,
            ly = Math.min(0, dy) - 70,
            dist = Math.hypot(dx, dy),
            dur = 520 + Math.min(300, dist * 0.4),
            sk = Math.max(-12, Math.min(12, dx / 30));
          const T = (x, y, sx = 1, sy = 1, r = 0) =>
            `translate(${x}px,${y}px) rotate(${r}deg) scale(${sx},${sy})`;
          const an = f.animate(
            [
              { transform: T(0, 0), offset: 0 },
              {
                transform: T(0, ly, 0.9, 1.12),
                offset: 0.24,
                easing: "cubic-bezier(.3,0,.5,1)",
              },
              {
                transform: T(dx, ly, 1, 1, sk),
                offset: 0.62,
                easing: "cubic-bezier(.55,0,1,.6)",
              },
              { transform: T(dx, dy, 1.14, 0.8), offset: 0.84 },
              {
                transform: T(dx, dy - 12, 0.96, 1.06),
                offset: 0.92,
                easing: "ease-in",
              },
              { transform: T(dx, dy, 1, 1), offset: 1 },
            ],
            { duration: dur },
          );
          tone(420, 0.12, "sine", 0.05);
          setTimeout(() => tone(260, 0.08, "triangle", 0.05), dur * 0.84);
          an.onfinish = () => {
            f.remove();
            tEl.style.visibility = "";
            const cx = r1.left + r1.width / 2,
              cy = r1.top + r1.height - 4,
              col = P[nut.color][1];
            const bo = bolts()[b];
            bo.classList.add("thud");
            setTimeout(() => bo.classList.remove("thud"), 320);
            buzz(15);
            if (merged) {
              const tl = tp.level;
              tEl.firstChild.textContent = "×" + 2 ** (tl - 1);
              if (tl === goal) tEl.classList.add("master");
              tEl.classList.add("pop");
              burst(cx, cy - r1.height / 2, col, tl * 10 + 10, 420, true);
              burst(cx, cy - r1.height / 2, "#fff6c2", 8, 300);
              [0, 4, 7].forEach((s, k) =>
                setTimeout(
                  () =>
                    tone(
                      520 * 2 ** ((s + tl * 2) / 12),
                      0.22,
                      "triangle",
                      0.06,
                    ),
                  k * 70,
                ),
              );
              toast(`MERGE! ${P[nut.color][0]} ×${2 ** (tl - 1)}`);
              if (tl === goal) burst(cx, cy, "#ffd56b", 34, 520, true);
            } else burst(cx, cy, col, 7, 160);
            $("score").textContent = score;
            bump("score");
            save();
            busy = false;
            if (won()) win();
          };
        }
        function bump(id) {
          const e = $(id);
          e.classList.remove("bump");
          void e.offsetWidth;
          e.classList.add("bump");
        }
        function win() {
          busy = true;
          score += 150 + Math.max(0, 220 - moves * 2);
          $("score").textContent = score;
          bump("score");
          save();
          confetti();
          [523, 659, 784, 1047].forEach((f, k) =>
            setTimeout(() => tone(f, 0.3, "triangle", 0.07), k * 110),
          );
          setTimeout(
            () =>
              modal(
                "MASTER MERGE!",
                `Stage ${stage} complete in ${moves} moves! Next stage brings more colors and bigger merges.`,
                "NEXT STAGE",
                () => {
                  stage++;
                  best = Math.max(best, stage);
                  try {
                    localStorage.setItem("nutsort-best", best);
                  } catch {}
                  $("best").textContent = best;
                  load();
                  hide();
                },
              ),
            1300,
          );
        }
        function undo() {
          if (busy || paused || !hist.length) {
            toast("No move to undo");
            return;
          }
          const l = hist.pop();
          tubes = l.tubes;
          score = l.score;
          moves = Math.max(0, moves - 1);
          sel = -1;
          $("moves").textContent = "MOVES " + moves;
          $("score").textContent = score;
          save();
          render();
          prog();
          tone(330, 0.1, "triangle", 0.05);
        }
        function hint() {
          if (busy || paused) return;
          let best = null,
            sc = -1;
          for (let i = 0; i < tubes.length; i++)
            for (let j = 0; j < tubes.length; j++)
              if (valid(i, j)) {
                const f = top(tubes[i]),
                  t = top(tubes[j]);
                if (!t && tubes[i].length === 1) continue;
                const s = t ? (t.level === f.level ? 3 : 2) : 1;
                if (s > sc) {
                  sc = s;
                  best = [i, j];
                }
              }
          if (!best) {
            toast("No useful moves — restart");
            return;
          }
          setSel(best[0]);
          const b = bolts()[best[1]];
          b.classList.add("hint");
          setTimeout(() => b.classList.remove("hint"), 1600);
          toast(
            `Move ${P[top(tubes[best[0]]).color][0]} to bolt ${best[1] + 1}`,
          );
        }
        function save() {
          try {
            localStorage.setItem("nutsort-score", score);
          } catch {}
        }
        let A;
        function ac() {
          try {
            A = A || new AudioContext();
            if (A.state === "suspended") A.resume();
          } catch {}
        }
        function tone(f, d = 0.1, type = "sine", v = 0.04) {
          if (!A) return;
          try {
            const o = A.createOscillator(),
              g = A.createGain(),
              t = A.currentTime;
            o.type = type;
            o.frequency.value = f;
            g.gain.setValueAtTime(v, t);
            g.gain.exponentialRampToValueAtTime(0.0001, t + d);
            o.connect(g).connect(A.destination);
            o.start(t);
            o.stop(t + d);
          } catch {}
        }
        function buzz(n) {
          try {
            if (navigator.vibrate) navigator.vibrate(n);
          } catch {}
        }
        let tt;
        function toast(s) {
          const e = $("toast");
          e.textContent = s;
          e.classList.add("show");
          clearTimeout(tt);
          tt = setTimeout(() => e.classList.remove("show"), 1400);
        }
        function modal(t, c, l, fn) {
          $("mt").textContent = t;
          $("mc").textContent = c;
          $("mb").textContent = l;
          $("mb").onclick = fn;
          $("overlay").classList.add("show");
        }
        function hide() {
          $("overlay").classList.remove("show");
        }
        function pause() {
          if (busy) return;
          paused = !paused;
          if (paused)
            modal(
              "PAUSED",
              "Take a breather. Your bolts are waiting.",
              "RESUME",
              () => {
                paused = false;
                hide();
              },
            );
          else hide();
        }
        /* physics particles */
        const cv = $("fx"),
          cx = cv.getContext("2d");
        let W,
          H,
          ps = [],
          raf = 0,
          last = 0;
        function size() {
          const d = Math.min(2, devicePixelRatio || 1);
          W = innerWidth;
          H = innerHeight;
          cv.width = W * d;
          cv.height = H * d;
          cx.setTransform(d, 0, 0, d, 0, 0);
        }
        size();
        addEventListener("resize", () => {
          size();
          if (!busy) render();
        });
        function emit(p) {
          p.l = 0;
          ps.push(p);
          if (!raf) {
            last = performance.now();
            raf = requestAnimationFrame(loop);
          }
        }
        function burst(x, y, c, n, s, ring) {
          for (let i = 0; i < n; i++) {
            const a = Math.random() * 6.283,
              v = s * (0.35 + Math.random() * 0.75);
            emit({
              t: "s",
              x,
              y,
              vx: Math.cos(a) * v,
              vy: Math.sin(a) * v - s * 0.35,
              m: 0.5 + Math.random() * 0.5,
              z: 2 + Math.random() * 3,
              c,
            });
          }
          if (ring) emit({ t: "r", x, y, m: 0.5, c });
        }
        function confetti() {
          const cs = P.map((p) => p[1]).concat("#fff");
          for (let i = 0; i < 120; i++) {
            const L = i % 2;
            emit({
              t: "c",
              x: L ? W : 0,
              y: H,
              vx: (L ? -1 : 1) * (300 + Math.random() * 700),
              vy: -(900 + Math.random() * 900),
              m: 3 + Math.random() * 1.5,
              z: 6 + Math.random() * 6,
              c: cs[i % cs.length],
              rot: Math.random() * 6,
              vr: (Math.random() - 0.5) * 14,
              ph: Math.random() * 6,
            });
          }
        }
        function loop(t) {
          const dt = Math.min(0.033, (t - last) / 1000);
          last = t;
          cx.clearRect(0, 0, W, H);
          ps = ps.filter((p) => {
            p.l += dt;
            if (p.l >= p.m) return false;
            const k = 1 - p.l / p.m;
            if (p.t === "r") {
              cx.globalAlpha = k * 0.8;
              cx.strokeStyle = p.c;
              cx.lineWidth = 5 * k;
              cx.beginPath();
              cx.arc(p.x, p.y, 10 + (1 - k) * 80, 0, 6.283);
              cx.stroke();
              return true;
            }
            p.vy += (p.t === "c" ? 700 : 1600) * dt;
            const dr = Math.exp(-(p.t === "c" ? 1.8 : 2.2) * dt);
            p.vx *= dr;
            if (p.t === "c") p.vy *= dr;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            cx.fillStyle = cx.strokeStyle = p.c;
            if (p.t === "c") {
              p.rot += p.vr * dt;
              cx.globalAlpha = Math.min(1, k * 3);
              cx.save();
              cx.translate(p.x, p.y);
              cx.rotate(p.rot);
              cx.scale(1, Math.cos(p.l * 9 + p.ph));
              cx.fillRect(-p.z / 2, -p.z / 3, p.z, p.z * 0.6);
              cx.restore();
            } else {
              cx.globalAlpha = k;
              cx.lineWidth = p.z * k + 0.5;
              cx.lineCap = "round";
              cx.beginPath();
              cx.moveTo(p.x, p.y);
              cx.lineTo(p.x - p.vx * 0.025, p.y - p.vy * 0.025);
              cx.stroke();
            }
            return true;
          });
          cx.globalAlpha = 1;
          if (ps.length) raf = requestAnimationFrame(loop);
          else {
            raf = 0;
            cx.clearRect(0, 0, W, H);
          }
        }
        $("undo").onclick = undo;
        $("hint").onclick = hint;
        $("restart").onclick = () => {
          if (!busy) {
            load();
            toast("Stage restarted");
          }
        };
        $("pause").onclick = pause;
        $("mb").onclick = () => {
          ac();
          load();
          hide();
        };
        addEventListener("keydown", (e) => {
          if (e.code === "KeyZ") {
            undo();
            e.preventDefault();
          }
          if (e.code === "KeyH") {
            hint();
            e.preventDefault();
          }
          if (e.code === "Escape") pause();
        });
        tubes = make();
        render();
      })();
    
