import type { FoodId, PetInstance, StatKey } from '../types';
import { CREATURES, CREATURE_BY_ID } from '../data/creatures';
import { renderCreatureSVG, renderFoodSVG } from '../rendering/svgRenderer';
import type { SoundEngine } from '../audio/SoundEngine';

export interface MiniGameResult {
  title: string;
  coins: number;
  gp: number;
  stat: StatKey;
  statAmt: number;
  funGain: number;
  extraMsg?: string;
}

export interface MiniGameHost {
  pet: PetInstance;
  bestRaceSec: number | null;
  setBestRaceSec: (sec: number) => void;
  body: HTMLElement;
  setTitle: (title: string) => void;
  sfx: SoundEngine;
  onFinish: (result: MiniGameResult) => void;
}

export function launchCatchGame(host: MiniGameHost): () => void {
  const species = CREATURE_BY_ID[host.pet.speciesId] ?? CREATURES[0];
  host.setTitle('🍎 Garden Catch');
  host.body.innerHTML = `
    <div class="game-hud">
      <span>🍓 Caught: <b id="c-score">0</b> / 18</span>
      <button id="c-finish" class="secondary-cta compact-btn">Finish Now</button>
    </div>
    <div id="catch-arena" class="game-arena">
      <div id="catch-player" class="catch-player" style="left:50%;">
        ${renderCreatureSVG(species, { size: 78, accessory: host.pet.accessory })}
      </div>
    </div>
    <p class="game-tip">Drag your creature (or tilt phone / use ◀ ▶ keys) to catch snacks!</p>
  `;

  const arena = host.body.querySelector<HTMLElement>('#catch-arena')!;
  const playerEl = host.body.querySelector<HTMLElement>('#catch-player')!;
  const scoreEl = host.body.querySelector<HTMLElement>('#c-score')!;

  let playerX = 50;
  let caught = 0;
  let bonusCoins = 0;
  let rafId = 0;
  let lastSpawn = 0;
  let ended = false;
  let dragging = false;
  const keys = { left: false, right: false };

  interface FallingItem {
    el: HTMLDivElement;
    x: number;
    y: number;
    speed: number;
    gold: boolean;
  }
  const items: FallingItem[] = [];

  const snackPool: Array<{ foodId?: FoodId; gold: boolean }> = [
    { foodId: 'honey_apple', gold: false },
    { foodId: 'clover_salad', gold: false },
    { foodId: 'pearl_berry', gold: false },
    { gold: true },
  ];

  const setX = (pct: number) => {
    playerX = Math.max(10, Math.min(90, pct));
    playerEl.style.left = `${playerX}%`;
  };

  const onPointer = (e: PointerEvent) => {
    const rect = arena.getBoundingClientRect();
    if (rect.width > 0) setX(((e.clientX - rect.left) / rect.width) * 100);
  };
  const onPointerDown = (e: PointerEvent) => {
    dragging = true;
    onPointer(e);
  };
  const onPointerMove = (e: PointerEvent) => {
    if (dragging) onPointer(e);
  };
  const onPointerUp = () => {
    dragging = false;
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft' || e.key === 'a') keys.left = true;
    if (e.key === 'ArrowRight' || e.key === 'd') keys.right = true;
  };
  const onKeyUp = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft' || e.key === 'a') keys.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd') keys.right = false;
  };
  const onTilt = (e: DeviceOrientationEvent) => {
    if (typeof e.gamma === 'number' && Math.abs(e.gamma) > 3) {
      setX(playerX + e.gamma * 0.14);
    }
  };

  arena.addEventListener('pointerdown', onPointerDown);
  arena.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('deviceorientation', onTilt);

  const endRound = () => {
    if (ended) return;
    ended = true;
    cancelAnimationFrame(rafId);
    const coins = 12 + Math.min(25, caught) + bonusCoins;
    const gp = 26 + Math.min(28, caught * 2);
    host.onFinish({
      title: `Yum! Caught ${caught} Treats!`,
      coins,
      gp,
      stat: 'forest',
      statAmt: 16,
      funGain: 26,
    });
  };

  host.body.querySelector<HTMLButtonElement>('#c-finish')!.onclick = endRound;

  const loop = (ts: number) => {
    if (ended) return;
    if (keys.left) setX(playerX - 1.7);
    if (keys.right) setX(playerX + 1.7);

    if (ts - lastSpawn > 820) {
      lastSpawn = ts;
      const pick = snackPool[Math.floor(Math.random() * snackPool.length)];
      const el = document.createElement('div');
      el.className = 'falling-item';
      el.innerHTML = pick.gold
        ? `<svg viewBox="0 0 48 48" width="42" height="42"><polygon points="24,4 30,17 44,18 33,27 36,41 24,34 12,41 15,27 4,18 18,17" fill="#FFD166" stroke="#B57B0A" stroke-width="3" stroke-linejoin="round"/></svg>`
        : renderFoodSVG(pick.foodId!, 42);
      const x = 12 + Math.random() * 76;
      el.style.left = `${x}%`;
      el.style.top = '-10px';
      arena.appendChild(el);
      items.push({ el, x, y: -10, speed: 2.0 + Math.random() * 1.0, gold: pick.gold });
    }

    const h = arena.clientHeight || 280;
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      it.y += it.speed;
      it.el.style.top = `${it.y}px`;
      if (it.y > h - 86 && it.y < h - 14 && Math.abs(it.x - playerX) < 14) {
        it.el.remove();
        items.splice(i, 1);
        caught++;
        if (it.gold) {
          bonusCoins += 4;
          host.sfx.coin();
        } else {
          host.sfx.chomp();
        }
        scoreEl.textContent = String(caught);
        if (caught >= 18) {
          endRound();
          return;
        }
        continue;
      }
      if (it.y > h + 30) {
        it.el.remove();
        items.splice(i, 1);
      }
    }
    rafId = requestAnimationFrame(loop);
  };
  rafId = requestAnimationFrame(loop);

  return () => {
    ended = true;
    cancelAnimationFrame(rafId);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('deviceorientation', onTilt);
  };
}

export function launchBubbleGame(host: MiniGameHost): () => void {
  const species = CREATURE_BY_ID[host.pet.speciesId] ?? CREATURES[0];
  host.setTitle('🫧 Ocean Bubble Pop');

  const palette = [
    { id: 'coral', color: '#FF7B7B', sym: '★', label: 'Coral' },
    { id: 'sun', color: '#FFB838', sym: '☀', label: 'Sunny' },
    { id: 'mint', color: '#4CC98D', sym: '✿', label: 'Mint' },
    { id: 'sky', color: '#4BA3F2', sym: '💧', label: 'Sky' },
    { id: 'berry', color: '#B87BFF', sym: '♥', label: 'Berry' },
  ];

  let round = 1;
  const totalRounds = 4;
  let pops = 0;
  let sequence = palette.slice(0, 4);
  let stepIdx = 0;

  host.body.innerHTML = `
    <div class="game-hud">
      <span>🌊 Wave <b id="b-round">1</b> / ${totalRounds}</span>
      <span>🫧 Popped: <b id="b-pops">0</b></span>
    </div>
    <div id="b-order" class="bubble-order-strip"></div>
    <div id="bubble-arena" class="game-arena bubble-arena">
      <div class="bubble-swimmer">
        ${renderCreatureSVG(species, { size: 74, accessory: host.pet.accessory })}
      </div>
    </div>
    <p class="game-tip">Pop bubbles in the color order above! Wrong ones just go *boing*.</p>
  `;

  const arena = host.body.querySelector<HTMLElement>('#bubble-arena')!;
  const orderEl = host.body.querySelector<HTMLElement>('#b-order')!;

  const renderOrderStrip = () => {
    orderEl.innerHTML =
      `<span>Pop next:</span>` +
      sequence
        .map((item, idx) => {
          const cls = idx < stepIdx ? 'done' : idx === stepIdx ? 'current' : '';
          return `<span class="order-chip ${cls}" style="background:${item.color};" title="${item.label}">${item.sym}</span>`;
        })
        .join('');
  };

  const spawnWave = () => {
    host.body.querySelector<HTMLElement>('#b-round')!.textContent = String(round);
    arena.querySelectorAll('.game-bubble').forEach((b) => b.remove());
    const count = Math.min(palette.length, 3 + round);
    sequence = [...palette].sort(() => Math.random() - 0.5).slice(0, count);
    stepIdx = 0;
    renderOrderStrip();

    const spots = [
      { x: 20, y: 26 },
      { x: 50, y: 24 },
      { x: 80, y: 28 },
      { x: 26, y: 58 },
      { x: 74, y: 56 },
      { x: 50, y: 48 },
    ].sort(() => Math.random() - 0.5);

    sequence.forEach((item, i) => {
      const b = document.createElement('button');
      b.className = 'game-bubble';
      b.style.background = `radial-gradient(circle at 30% 30%, #FFFFFF88, ${item.color} 55%)`;
      b.style.left = `${spots[i].x}%`;
      b.style.top = `${spots[i].y}%`;
      b.textContent = item.sym;
      b.setAttribute('aria-label', `${item.label} bubble`);

      b.onclick = () => {
        if (sequence[stepIdx].id === item.id) {
          host.sfx.bubble(stepIdx);
          b.style.transform = 'translate(-50%, -50%) scale(1.45)';
          b.style.opacity = '0';
          setTimeout(() => b.remove(), 140);
          stepIdx++;
          pops++;
          host.body.querySelector<HTMLElement>('#b-pops')!.textContent = String(pops);
          renderOrderStrip();

          if (stepIdx >= sequence.length) {
            if (round >= totalRounds) {
              host.onFinish({
                title: 'Splashy Bubble Master! 🫧',
                coins: 16 + pops,
                gp: 42,
                stat: 'water',
                statAmt: 18,
                funGain: 28,
              });
            } else {
              round++;
              setTimeout(spawnWave, 360);
            }
          }
        } else {
          host.sfx.boing();
          b.style.transform = 'translate(-50%, -50%) scale(1.18)';
          setTimeout(() => {
            b.style.transform = 'translate(-50%, -50%) scale(1)';
          }, 160);
        }
      };
      arena.appendChild(b);
    });
  };

  spawnWave();
  return () => {};
}

export function launchMemoryGame(host: MiniGameHost): () => void {
  host.setTitle('🃏 Creature Memory Match');

  const pool = CREATURES.filter((c) => c.stage === 'adult' || c.stage === 'baby');
  const chosen = [...pool].sort(() => Math.random() - 0.5).slice(0, 6);
  const deck = [...chosen, ...chosen]
    .map((c, idx) => ({ key: c.id, species: c, uid: idx }))
    .sort(() => Math.random() - 0.5);

  let flipped: Array<{ btn: HTMLButtonElement; key: string }> = [];
  let matched = 0;
  let moves = 0;
  let lock = false;

  host.body.innerHTML = `
    <div class="game-hud">
      <span>✨ Pairs: <b id="m-pairs">0</b> / 6</span>
      <span>Flips: <b id="m-moves">0</b></span>
    </div>
    <div id="memory-grid" class="memory-grid"></div>
    <p class="game-tip">Take your time and match all 6 cozy creature pairs!</p>
  `;

  const grid = host.body.querySelector<HTMLElement>('#memory-grid')!;
  deck.forEach((card) => {
    const btn = document.createElement('button');
    btn.className = 'mem-card';
    btn.setAttribute('aria-label', 'Flip card');
    btn.innerHTML = `<div class="mem-inner">
      <div class="mem-face mem-back">★</div>
      <div class="mem-face mem-front">${renderCreatureSVG(card.species, { size: 68 })}</div>
    </div>`;

    btn.onclick = () => {
      if (lock || btn.classList.contains('flipped') || btn.classList.contains('matched')) return;
      host.sfx.bubble(2);
      btn.classList.add('flipped');
      flipped.push({ btn, key: card.key });

      if (flipped.length === 2) {
        moves++;
        host.body.querySelector<HTMLElement>('#m-moves')!.textContent = String(moves);
        const [a, b] = flipped;
        if (a.key === b.key) {
          host.sfx.coin();
          a.btn.classList.add('matched');
          b.btn.classList.add('matched');
          flipped = [];
          matched++;
          host.body.querySelector<HTMLElement>('#m-pairs')!.textContent = String(matched);
          if (matched === 6) {
            setTimeout(() => {
              host.onFinish({
                title: 'Super Memory Match! 🌟',
                coins: 22 + Math.max(0, 14 - Math.floor(moves / 2)),
                gp: 42,
                stat: 'cuddly',
                statAmt: 18,
                funGain: 28,
                extraMsg: `Matched all 6 pairs in ${moves} tries!`,
              });
            }, 380);
          }
        } else {
          lock = true;
          setTimeout(() => {
            a.btn.classList.remove('flipped');
            b.btn.classList.remove('flipped');
            flipped = [];
            lock = false;
          }, 700);
        }
      }
    };
    grid.appendChild(btn);
  });

  return () => {};
}

export function launchRaceGame(host: MiniGameHost): () => void {
  const species = CREATURE_BY_ID[host.pet.speciesId] ?? CREATURES[0];
  host.setTitle('🏁 Sunbeam Sprint!');

  const bestText = host.bestRaceSec ? `${host.bestRaceSec.toFixed(2)}s` : 'First Race!';
  host.body.innerHTML = `
    <div class="game-hud">
      <span>⏱ Time: <b id="r-time">0.00s</b></span>
      <span>🏆 Best: <b id="r-best">${bestText}</b></span>
    </div>
    <div class="race-track" id="race-track">
      <div class="race-dist-label">Distance: <span id="r-dist">0</span> / 100m</div>
      <div class="race-finish-line"></div>
      <div id="race-runner" class="race-runner">
        ${renderCreatureSVG(species, { size: 76, accessory: host.pet.accessory })}
      </div>
    </div>
    <button id="race-tap-btn" class="race-tap-btn">⚡ TAP FAST TO RUN! ⚡</button>
    <p class="game-tip">Tap fast (or press Spacebar) to beat your best time!</p>
  `;

  let dist = 0;
  let startTs: number | null = null;
  let timerInt: ReturnType<typeof setInterval> | null = null;
  let finished = false;

  const runner = host.body.querySelector<HTMLElement>('#race-runner')!;
  const distEl = host.body.querySelector<HTMLElement>('#r-dist')!;
  const timeEl = host.body.querySelector<HTMLElement>('#r-time')!;

  const stepRun = () => {
    if (finished) return;
    if (startTs === null) {
      startTs = performance.now();
      timerInt = setInterval(() => {
        if (!finished && startTs !== null) {
          timeEl.textContent = `${((performance.now() - startTs) / 1000).toFixed(2)}s`;
        }
      }, 50);
    }
    host.sfx.step();
    dist = Math.min(100, dist + 3.5);
    distEl.textContent = String(Math.round(dist));
    runner.style.left = `${6 + dist * 0.72}%`;
    runner.style.transform =
      dist % 7 < 3.5 ? 'translateY(-6px) rotate(4deg)' : 'translateY(0) rotate(-3deg)';

    if (dist >= 100) {
      finished = true;
      if (timerInt) clearInterval(timerInt);
      const sec = (performance.now() - startTs) / 1000;
      timeEl.textContent = `${sec.toFixed(2)}s`;
      let recordMsg = `Finished in ${sec.toFixed(2)} seconds!`;
      let bonus = 0;
      if (!host.bestRaceSec || sec < host.bestRaceSec) {
        host.setBestRaceSec(sec);
        recordMsg = `🏆 NEW BEST TIME: ${sec.toFixed(2)}s! (+10 bonus coins!)`;
        bonus = 10;
      }
      host.pet.stats.races = (host.pet.stats.races || 0) + 1;
      setTimeout(() => {
        host.onFinish({
          title: 'Zoomy Finish! 🏁',
          coins: 20 + bonus,
          gp: 42,
          stat: 'fire',
          statAmt: 18,
          funGain: 26,
          extraMsg: recordMsg,
        });
      }, 260);
    }
  };

  host.body.querySelector<HTMLButtonElement>('#race-tap-btn')!.onclick = stepRun;
  host.body.querySelector<HTMLElement>('#race-track')!.onclick = stepRun;
  const onKey = (e: KeyboardEvent) => {
    if (e.code === 'Space') {
      e.preventDefault();
      stepRun();
    }
  };
  window.addEventListener('keydown', onKey);

  return () => {
    finished = true;
    if (timerInt) clearInterval(timerInt);
    window.removeEventListener('keydown', onKey);
  };
}
