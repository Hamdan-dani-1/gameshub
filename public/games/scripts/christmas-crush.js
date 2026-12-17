
      (() => {
        "use strict";
        const $ = (id) => document.getElementById(id),
          N = 8,
          icons = ["🍬", "🎄", "🔔", "⭐", "🎁", "🧦"],
          names = [
            "The Toy Workshop",
            "Candy Cane Lane",
            "Frosty Forest",
            "Reindeer Ridge",
            "Santa’s Skyway",
            "Christmas Eve",
          ];
        let board = [],
          selected = null,
          score = 0,
          moves = 24,
          level = 1,
          gifts = 0,
          busy = false,
          sound = true,
          dragStart = null;
        const targets = [450, 650, 850, 1050, 1300, 1600];
        function target() {
          return (
            targets[Math.min(level - 1, targets.length - 1)] +
            Math.max(0, level - 6) * 250
          );
        }
        function say(t) {
          $("speech").textContent = t;
        }
        function tone(f = 650) {
          if (!sound) return;
          try {
            const c = new (window.AudioContext || window.webkitAudioContext)(),
              o = c.createOscillator(),
              g = c.createGain();
            o.connect(g);
            g.connect(c.destination);
            o.frequency.value = f;
            g.gain.value = 0.045;
            o.start();
            o.stop(c.currentTime + 0.09);
            o.onended = () => c.close();
          } catch {}
        }
        function rand() {
          return (Math.random() * icons.length) | 0;
        }
        function initial() {
          board = Array.from({ length: N }, () => Array(N).fill(0));
          for (let r = 0; r < N; r++)
            for (let c = 0; c < N; c++) {
              let k;
              do {
                k = rand();
              } while (
                (c > 1 && board[r][c - 1] === k && board[r][c - 2] === k) ||
                (r > 1 && board[r - 1][c] === k && board[r - 2][c] === k)
              );
              board[r][c] = k;
            }
          draw();
        }
        function draw() {
          const root = $("board");
          root.innerHTML = "";
          for (let r = 0; r < N; r++)
            for (let c = 0; c < N; c++) {
              const b = document.createElement("button");
              b.className =
                "tile" +
                (selected && selected.r === r && selected.c === c
                  ? " selected"
                  : "");
              b.type = "button";
              b.dataset.r = r;
              b.dataset.c = c;
              b.setAttribute("role", "gridcell");
              b.setAttribute("aria-label", icons[board[r][c]]);
              b.textContent = icons[board[r][c]];
              b.addEventListener("click", () => pick(r, c));
              b.addEventListener("pointerdown", (e) => {
                dragStart = { r, c, x: e.clientX, y: e.clientY };
              });
              b.addEventListener("pointerup", (e) => {
                if (!dragStart) return;
                const dx = e.clientX - dragStart.x,
                  dy = e.clientY - dragStart.y;
                if (Math.max(Math.abs(dx), Math.abs(dy)) > 22) {
                  const rr =
                      dragStart.r +
                      (Math.abs(dy) > Math.abs(dx) ? Math.sign(dy) : 0),
                    cc =
                      dragStart.c +
                      (Math.abs(dx) >= Math.abs(dy) ? Math.sign(dx) : 0);
                  if (valid(rr, cc)) swap(dragStart.r, dragStart.c, rr, cc);
                }
                dragStart = null;
              });
              root.append(b);
            }
          updateHud();
        }
        function updateHud() {
          $("level").textContent = level;
          $("moves").textContent = moves;
          $("score").textContent = score.toLocaleString();
          $("target").textContent = target().toLocaleString();
          $("goalNum").textContent = target().toLocaleString();
          $("bar").style.width = Math.min(100, (score / target()) * 100) + "%";
          $("gifts").textContent = gifts + " 🎁";
          $("stageTitle").textContent =
            names[Math.min(level - 1, names.length - 1)] ||
            "North Pole Express";
        }
        function valid(r, c) {
          return r >= 0 && r < N && c >= 0 && c < N;
        }
        function pick(r, c) {
          if (busy) return;
          if (!selected) {
            selected = { r, c };
            draw();
            return;
          }
          if (selected.r === r && selected.c === c) {
            selected = null;
            draw();
            return;
          }
          if (Math.abs(selected.r - r) + Math.abs(selected.c - c) === 1) {
            swap(selected.r, selected.c, r, c);
          } else {
            selected = { r, c };
            draw();
          }
        }
        async function swap(r, c, rr, cc) {
          if (busy) return;
          busy = true;
          selected = null;
          [[board[r][c], board[rr][cc]]] = [[board[rr][cc], board[r][c]]];
          draw();
          await wait(130);
          let m = findMatches();
          if (!m.size) {
            [[board[r][c], board[rr][cc]]] = [[board[rr][cc], board[r][c]]];
            draw();
            busy = false;
            say("Those treats need a matching neighbor!");
            return;
          }
          moves--;
          tone(500);
          await resolve(m);
          busy = false;
          if (score >= target()) stageClear();
          else if (moves <= 0) gameOver();
        }
        function wait(ms) {
          return new Promise((r) => setTimeout(r, ms));
        }
        function findMatches() {
          const m = new Set();
          for (let r = 0; r < N; r++) {
            let c = 0;
            while (c < N) {
              let e = c + 1;
              while (e < N && board[r][e] === board[r][c]) e++;
              if (e - c >= 3) for (let j = c; j < e; j++) m.add(r * N + j);
              c = e;
            }
          }
          for (let c = 0; c < N; c++) {
            let r = 0;
            while (r < N) {
              let e = r + 1;
              while (e < N && board[e][c] === board[r][c]) e++;
              if (e - r >= 3) for (let j = r; j < e; j++) m.add(j * N + c);
              r = e;
            }
          }
          return m;
        }
        async function resolve(matches) {
          let chain = 0;
          while (matches.size) {
            chain++;
            let special = false;
            for (let r = 0; r < N; r++)
              for (let c = 0; c < N - 3; c++)
                if (
                  board[r][c] === board[r][c + 1] &&
                  board[r][c] === board[r][c + 2] &&
                  board[r][c] === board[r][c + 3] &&
                  [0, 1, 2, 3].every((n) => matches.has(r * N + c + n))
                ) {
                  special = true;
                  for (let x = 0; x < N; x++) matches.add(r * N + x);
                }
            for (let c = 0; c < N; c++)
              for (let r = 0; r < N - 3; r++)
                if (
                  board[r][c] === board[r + 1][c] &&
                  board[r][c] === board[r + 2][c] &&
                  board[r][c] === board[r + 3][c] &&
                  [0, 1, 2, 3].every((n) => matches.has((r + n) * N + c))
                ) {
                  special = true;
                  for (let y = 0; y < N; y++) matches.add(y * N + c);
                }
            let award = matches.size * 30 * chain;
            score += award;
            const cells = [...matches];
            cells.forEach((k) => {
              const el = $("board").children[k];
              if (el) el.classList.add("matched");
            });
            if (chain === 1)
              say(
                special
                  ? "Super candy! A whole line cleared!"
                  : award > 180
                    ? "Sugar rush! What a match!"
                    : "Yummy! Keep it going!",
              );
            tone(600 + chain * 120);
            await wait(210);
            const rows = new Map();
            for (const k of cells) {
              let r = (k / N) | 0,
                c = k % N;
              (rows.get(c) || rows.set(c, []).get(c)).push(r);
            }
            for (let c = 0; c < N; c++) {
              const gone = new Set(rows.get(c) || []),
                remain = [];
              for (let r = N - 1; r >= 0; r--)
                if (!gone.has(r)) remain.push(board[r][c]);
              while (remain.length < N) remain.push(rand());
              for (let r = N - 1; r >= 0; r--) board[r][c] = remain[N - 1 - r];
            }
            draw();
            await wait(170);
            matches = findMatches();
          }
          updateHud();
        }
        function stageClear() {
          gifts++;
          $("santa").classList.add("happy");
          say("You did it! Santa saved the day!");
          confetti();
          $("reward").textContent = ["🎁", "🧸", "🍭", "🛷", "✨"][
            Math.min(level - 1, 4)
          ];
          $("modalTitle").textContent = "Stage " + level + " cleared!";
          $("modalText").textContent = [
            "Santa packed a shiny gift for you!",
            "A special Christmas treat is yours!",
            "Your kindness made the North Pole sparkle!",
          ][level % 3];
          $("continue").textContent = "Open your gift";
          $("continue").onclick = () => {
            closeModal();
            level++;
            score = 0;
            moves = 24;
            initial();
            say("A new snowy stage awaits! Ho ho ho!");
          };
          $("overlay").classList.add("show");
          tone(880);
        }
        function gameOver() {
          $("reward").textContent = "🧣";
          $("modalTitle").textContent = "So close!";
          $("modalText").textContent =
            "Santa saved your progress. Try the stage again and make some matches!";
          $("continue").textContent = "Try again";
          $("continue").onclick = () => {
            closeModal();
            score = 0;
            moves = 24;
            initial();
            say("You’ve got this!");
          };
          $("overlay").classList.add("show");
        }
        function closeModal() {
          $("overlay").classList.remove("show");
          $("santa").classList.remove("happy");
        }
        function confetti() {
          const colors = [
            "#ef5360",
            "#ffda76",
            "#8ce2b0",
            "#f5f4e7",
            "#75c4ea",
          ];
          for (let i = 0; i < 85; i++) {
            const x = document.createElement("i");
            x.className = "confetti";
            x.style.left = Math.random() * 100 + "vw";
            x.style.background = colors[i % colors.length];
            x.style.animationDelay = Math.random() * 0.8 + "s";
            x.style.transform = `rotate(${Math.random() * 360}deg)`;
            document.body.append(x);
            setTimeout(() => x.remove(), 3500);
          }
        }
        function toast(t) {
          $("toast").textContent = t;
          $("toast").classList.add("on");
          setTimeout(() => $("toast").classList.remove("on"), 1400);
        }
        $("shuffle").onclick = () => {
          if (busy) return;
          initial();
          say("A fresh pile of Christmas treats!");
          toast("Board shuffled");
          tone(440);
        };
        $("newGame").onclick = () => {
          level = 1;
          score = 0;
          moves = 24;
          gifts = 0;
          selected = null;
          initial();
          say("Ho ho ho! Let’s fill the gift sack!");
          toast("A new Christmas adventure!");
        };
        $("sound").onclick = () => {
          sound = !sound;
          $("sound").textContent = sound ? "🔊 Sound" : "🔇 Sound";
          tone(700);
        };
        initial();
      })();
    
