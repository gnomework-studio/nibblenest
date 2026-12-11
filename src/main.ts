import './styles.css';
import type {
  CreatureMood,
  CreatureSpecies,
  EggDef,
  FoodDef,
  FoodId,
  PetInstance,
  SaveDataV2,
  SkyMode,
  StatKey,
  TreatRecipe,
} from './types';
import { PwaManager } from './core/PwaManager';
import { createFreshSave, MAX_CREATURES, SaveManager } from './core/SaveManager';
import { SoundEngine } from './audio/SoundEngine';
import { CREATURES, CREATURE_BY_ID } from './data/creatures';
import { ACCESSORIES, EGGS, FOODS, FOOD_BY_ID, RANDOM_NAMES, ROOM_ITEMS } from './data/items';
import { RECIPES } from './data/recipes';
import {
  applyTreatToPet,
  combineFoods,
  resolveNextSpecies,
  STAGE_THRESHOLDS,
} from './gameplay/combine';
import {
  launchBubbleGame,
  launchCatchGame,
  launchMemoryGame,
  launchRaceGame,
  type MiniGameHost,
  type MiniGameResult,
} from './gameplay/minigames';
import {
  renderCreatureSVG,
  renderEggSVG,
  renderFoodSVG,
  renderPlantSVG,
  renderRugSVG,
  renderTreatSVG,
  renderWindowSVG,
} from './rendering/svgRenderer';

const appRoot = document.getElementById('app')!;
appRoot.innerHTML = `
  <div class="game-shell">
    <header class="hud-bar">
      <div class="pet-id">
        <div class="pet-title-row">
          <span id="hud-name" class="pet-name">Pebble</span>
          <span id="hud-stage" class="stage-pill">Baby</span>
        </div>
        <div class="growth-row">
          <span>★ Growth</span>
          <div class="growth-track"><div id="hud-growth-fill" class="growth-fill"></div></div>
          <span id="hud-growth-text">0/300</span>
        </div>
      </div>
      <div class="hud-right">
        <div class="coin-badge" title="Coins">
          <span aria-hidden="true">🪙</span>
          <span id="hud-coins">0</span>
        </div>
        <button id="btn-sound" class="icon-btn" title="Toggle Sound" aria-label="Toggle Sound">🔊</button>
        <button id="btn-settings" class="icon-btn" title="Settings & Offline App" aria-label="Settings">⚙️</button>
      </div>
    </header>

    <main id="habitat" class="habitat-card wall-cream" aria-label="Creature Habitat">
      <div class="room-baseboard"></div>
      <div id="room-window" class="room-window" title="Tap to change sky!"></div>
      <div id="room-decor-left" class="room-decor-left"></div>
      <div id="room-rug" class="room-rug"></div>

      <div id="speech-bubble" class="speech-bubble" role="status" aria-live="polite">Hi friend! Tap me!</div>

      <div id="creature-stage" class="creature-stage" role="button" tabindex="0" aria-label="Pet your creature">
        <div id="creature-svg-wrap" class="creature-svg-wrap"></div>
      </div>

      <div id="particles-layer" class="particles-layer"></div>

      <div class="sleep-overlay"></div>
      <div class="sleep-banner">
        <span>🌙 Sweet dreams... Energy refilling!</span>
      </div>

      <div id="bath-layer" class="bath-layer">
        <div class="bath-banner">
          <span>🧼 Scrub with the sponge!</span>
          <button id="btn-bath-done" class="bath-done-btn">Done</button>
        </div>
        <div id="sponge-handle" class="sponge-handle" aria-label="Soap sponge">
          <svg viewBox="0 0 90 70" width="72" height="56">
            <rect x="6" y="12" width="78" height="48" rx="18" fill="#FFE066" stroke="#E0A82E" stroke-width="4"/>
            <rect x="10" y="16" width="70" height="16" rx="10" fill="#FFF2A8" opacity="0.7"/>
            <circle cx="24" cy="36" r="5" fill="#F0B73A"/>
            <circle cx="44" cy="44" r="6" fill="#F0B73A"/>
            <circle cx="64" cy="34" r="4.5" fill="#F0B73A"/>
            <circle cx="34" cy="24" r="3.5" fill="#F0B73A"/>
            <circle cx="56" cy="48" r="3.5" fill="#F0B73A"/>
            <circle cx="18" cy="14" r="8" fill="#FFFFFF" opacity="0.9"/>
            <circle cx="30" cy="10" r="6" fill="#D9F4FF" opacity="0.9"/>
            <circle cx="72" cy="15" r="7" fill="#FFFFFF" opacity="0.88"/>
          </svg>
        </div>
      </div>

      <button id="adult-hatch-cta" class="adult-hatch-cta">🥚 Raise a New Egg!</button>
    </main>

    <section class="controls-pane" aria-label="Creature Care and Navigation">
      <div class="meters-grid" aria-label="Creature Needs">
        <div id="meter-card-hunger" class="meter-card">
          <div class="meter-top"><span class="meter-icon">🍎</span><span>Hunger</span></div>
          <div class="meter-bar"><div id="bar-hunger" class="meter-fill fill-hunger" style="width:85%"></div></div>
        </div>
        <div id="meter-card-energy" class="meter-card">
          <div class="meter-top"><span class="meter-icon">⚡</span><span>Energy</span></div>
          <div class="meter-bar"><div id="bar-energy" class="meter-fill fill-energy" style="width:90%"></div></div>
        </div>
        <div id="meter-card-fun" class="meter-card">
          <div class="meter-top"><span class="meter-icon">⭐</span><span>Fun</span></div>
          <div class="meter-bar"><div id="bar-fun" class="meter-fill fill-fun" style="width:85%"></div></div>
        </div>
        <div id="meter-card-clean" class="meter-card">
          <div class="meter-top"><span class="meter-icon">🫧</span><span>Clean</span></div>
          <div class="meter-bar"><div id="bar-clean" class="meter-fill fill-clean" style="width:90%"></div></div>
        </div>
      </div>

      <nav class="care-dock" aria-label="Care Actions">
        <button id="act-feed" class="chunky-btn btn-feed"><span class="btn-ico">🍓</span><span>Feed</span></button>
        <button id="act-play" class="chunky-btn btn-play"><span class="btn-ico">🎮</span><span>Play</span></button>
        <button id="act-bath" class="chunky-btn btn-bath"><span class="btn-ico">🧼</span><span>Bath</span></button>
        <button id="act-sleep" class="chunky-btn btn-sleep"><span class="btn-ico">🌙</span><span id="sleep-btn-label">Sleep</span></button>
      </nav>

      <nav class="nav-dock" aria-label="Collection and Room">
        <button id="nav-book" class="nav-pill-btn">📖 Book <span id="book-count-pill" class="badge-count">0/37</span></button>
        <button id="nav-shop" class="nav-pill-btn">🎀 Shop</button>
        <button id="nav-friends" class="nav-pill-btn">🏡 Friends <span id="friends-count-pill" class="badge-count">0/6</span></button>
      </nav>
    </section>
  </div>

  <div id="egg-screen" class="egg-screen" role="dialog" aria-modal="true" aria-label="Pick an Egg">
    <div class="egg-panel">
      <h1 id="egg-title">🥚 Pick Your Cozy Egg!</h1>
      <p id="egg-sub" class="sub">Every egg hatches into a sweet baby creature ready to grow and evolve!</p>

      <div id="egg-pick-view">
        <div id="eggs-row" class="eggs-row"></div>
        <button id="btn-cancel-egg" class="secondary-cta" style="display:none; margin-top:8px;">← Back to My Room</button>
      </div>

      <div id="egg-hatch-view" class="egg-hatch-stage">
        <button id="big-egg-btn" class="big-egg-btn" aria-label="Tap egg to hatch"></button>
        <div id="hatch-dots" class="hatch-dots"></div>
        <p id="hatch-prompt" style="font-weight:800; color:var(--coral-dark); margin:4px 0 0;">Tap the egg to help it hatch!</p>
      </div>

      <div id="egg-name-view" class="name-stage">
        <div id="hatched-preview" style="width:165px; height:165px;"></div>
        <p id="hatched-species-msg" style="margin:0; font-weight:800; color:var(--ink-soft);"></p>
        <div class="name-input-row">
          <input id="pet-name-input" class="cozy-input" type="text" maxlength="16" placeholder="Type a cute name..." />
          <button id="btn-random-name" class="secondary-cta" title="Random Name">🎲</button>
        </div>
        <button id="btn-start-raising" class="primary-cta">Welcome Home! ✨</button>
      </div>
    </div>
  </div>

  <div id="modal-backdrop" class="modal-backdrop" role="dialog" aria-modal="true">
    <div class="modal-card">
      <div class="modal-header">
        <h2 id="modal-title" class="modal-title">Modal</h2>
        <button id="modal-close" class="close-btn" aria-label="Close">✕</button>
      </div>
      <div id="modal-body" class="modal-body"></div>
    </div>
  </div>

  <div id="evolve-overlay" class="evolve-overlay" role="dialog" aria-modal="true" aria-label="Evolution Celebration">
    <div class="evolve-rays"></div>
    <div class="evolve-card">
      <span id="evolve-badge" class="stage-pill">Evolution!</span>
      <h2 id="evolve-heading" style="margin:4px 0 0; font-size:1.35rem; font-weight:900;">✨ Evolution Time! ✨</h2>
      <div id="evolve-creature-box" class="evolve-creature-box"></div>
      <p id="evolve-desc" style="margin:0; font-size:0.9rem; font-weight:700; color:var(--ink-soft); line-height:1.4;"></p>
      <div style="font-size:0.8rem; font-weight:800; color:var(--mint-dark); background:#E7FFF2; padding:5px 12px; border-radius:999px;">📖 Added to Creature Book!</div>
      <button id="btn-evolve-done" class="primary-cta" style="margin-top:4px;">Hooray! 🎉</button>
    </div>
  </div>

  <div id="toast" class="toast" role="status" aria-live="polite"></div>
`;

const saveManager = new SaveManager();
const sfx = new SoundEngine();
let state: SaveDataV2 = saveManager.load();
sfx.enabled = state.soundOn;

let isSleeping = false;
let isBathing = false;
let tempMood: CreatureMood | null = null;
let lastRoomKey = '';
let lastCreatureKey = '';
let lastPetGpTime = 0;
let activeGameCleanup: (() => void) | null = null;
let speechTimer: ReturnType<typeof setTimeout> | null = null;
let toastTimer: ReturnType<typeof setTimeout> | null = null;

const pwa = new PwaManager({
  onInstallAvailabilityChange: () => {
    // Re-render settings if open
  },
  onOfflineReady: () => {
    showToast('Offline mode ready! Play anywhere with no connection ✨');
  },
  onUpdateReady: () => {
    showToast('New NibbleNest update ready — reload to enjoy!');
  },
});

function saveState(): void {
  saveManager.save(state);
}

function getActivePet(): PetInstance | null {
  return (
    state.creatures.find((c) => c.uid === state.activeCreatureId) ?? state.creatures[0] ?? null
  );
}

function addDiscovered(speciesId: string): void {
  if (!state.discovered.includes(speciesId)) {
    state.discovered.push(speciesId);
  }
}

function showToast(msg: string): void {
  const el = document.getElementById('toast')!;
  el.textContent = msg;
  el.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2500);
}

function say(text: string, duration = 3400): void {
  const bubble = document.getElementById('speech-bubble')!;
  bubble.textContent = text;
  bubble.classList.add('show');
  if (speechTimer) clearTimeout(speechTimer);
  speechTimer = setTimeout(() => bubble.classList.remove('show'), duration);
}

function spawnParticle(
  text: string,
  xPct = 50,
  yPct = 48,
  color = '#FF6F91',
  size = '1.35rem',
): void {
  const layer = document.getElementById('particles-layer')!;
  const el = document.createElement('div');
  el.className = 'float-particle';
  el.textContent = text;
  el.style.left = `${xPct}%`;
  el.style.top = `${yPct}%`;
  el.style.color = color;
  el.style.fontSize = size;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 1300);
}

function getMood(pet: PetInstance): CreatureMood {
  if (isSleeping) return 'sleeping';
  if (tempMood) return tempMood;
  if (pet.meters.clean <= 22) return 'dirty';
  if (pet.meters.energy <= 20) return 'sleepy';
  if (pet.meters.hunger <= 20 || pet.meters.fun <= 20) return 'grumpy';
  return 'happy';
}

function renderAll(): void {
  const pet = getActivePet();
  document.getElementById('hud-coins')!.textContent = String(state.coins);
  document.getElementById('btn-sound')!.textContent = state.soundOn ? '🔊' : '🔇';
  document.getElementById('book-count-pill')!.textContent = `${state.discovered.length}/${CREATURES.length}`;
  document.getElementById('friends-count-pill')!.textContent = `${state.creatures.length}/${MAX_CREATURES}`;

  const hab = document.getElementById('habitat')!;
  hab.className =
    `habitat-card ${state.room.wall}` +
    (isSleeping ? ' is-sleeping' : '') +
    (isBathing ? ' is-bathing' : '');
  const skyForWindow: SkyMode = isSleeping ? 'night' : state.skyMode;
  const roomKey = `${state.room.window}|${skyForWindow}|${state.room.rug}|${state.room.plant}`;
  if (roomKey !== lastRoomKey) {
    lastRoomKey = roomKey;
    document.getElementById('room-window')!.innerHTML = renderWindowSVG(
      state.room.window,
      skyForWindow,
    );
    document.getElementById('room-rug')!.innerHTML = renderRugSVG(state.room.rug);
    document.getElementById('room-decor-left')!.innerHTML = renderPlantSVG(state.room.plant);
  }

  if (!pet) return;
  const species = CREATURE_BY_ID[pet.speciesId] ?? CREATURES[0];

  document.getElementById('hud-name')!.textContent = pet.name;
  const stageEl = document.getElementById('hud-stage')!;
  stageEl.textContent = `${species.stage} • ${species.name}`;
  stageEl.className = `stage-pill ${species.branch}`;

  const fill = document.getElementById('hud-growth-fill') as HTMLElement;
  const gText = document.getElementById('hud-growth-text')!;
  if (species.stage === 'adult') {
    fill.style.width = '100%';
    gText.textContent = 'MAX ★';
  } else {
    const needed = STAGE_THRESHOLDS[species.stage];
    const pct = Math.min(100, Math.round((pet.growth / needed) * 100));
    fill.style.width = `${pct}%`;
    gText.textContent = `${pet.growth}/${needed}`;
  }

  const adultCta = document.getElementById('adult-hatch-cta')!;
  adultCta.classList.toggle('show', species.stage === 'adult' && state.creatures.length < MAX_CREATURES);

  const wrap = document.getElementById('creature-svg-wrap')!;
  const mood = getMood(pet);
  const creatureKey = `${pet.speciesId}|${mood}|${pet.accessory}`;
  if (creatureKey !== lastCreatureKey) {
    lastCreatureKey = creatureKey;
    wrap.innerHTML = renderCreatureSVG(species, { size: 196, mood, accessory: pet.accessory });
  }
  wrap.classList.toggle('sleeping', isSleeping);

  (['hunger', 'energy', 'fun', 'clean'] as const).forEach((k) => {
    const val = Math.max(0, Math.min(100, Math.round(pet.meters[k])));
    (document.getElementById(`bar-${k}`) as HTMLElement).style.width = `${val}%`;
    document.getElementById(`meter-card-${k}`)!.classList.toggle('low', val <= 25);
  });

  document.getElementById('sleep-btn-label')!.textContent = isSleeping ? 'Wake' : 'Sleep';
  document.getElementById('act-sleep')!.classList.toggle('is-active', isSleeping);
  document.getElementById('act-bath')!.classList.toggle('is-active', isBathing);
}

function animateCreature(cls: string, ms = 600): void {
  const wrap = document.getElementById('creature-svg-wrap')!;
  wrap.classList.remove('giggle', 'chomp');
  void wrap.offsetWidth;
  wrap.classList.add(cls);
  setTimeout(() => wrap.classList.remove(cls), ms);
}

function grantGrowth(pet: PetInstance, amount: number, statKey?: StatKey, statAmt = 0): void {
  const mult = state.fastGrowth ? 5 : 1;
  const species = CREATURE_BY_ID[pet.speciesId] ?? CREATURES[0];
  if (statKey && statAmt > 0) {
    pet.stats[statKey] = (pet.stats[statKey] || 0) + statAmt;
  }
  if (species.stage === 'adult') {
    saveState();
    renderAll();
    return;
  }
  pet.growth += Math.round(amount * mult);
  const needed = STAGE_THRESHOLDS[species.stage];
  if (pet.growth >= needed) {
    pet.growth = 0;
    const oldSpecies = species;
    const nextId = resolveNextSpecies(pet);
    pet.speciesId = nextId;
    addDiscovered(nextId);
    saveState();
    renderAll();
    triggerEvolutionMoment(pet, oldSpecies, CREATURE_BY_ID[nextId] ?? CREATURES[0]);
    return;
  }
  saveState();
  renderAll();
}

function triggerEvolutionMoment(
  pet: PetInstance,
  oldSpecies: CreatureSpecies,
  newSpecies: CreatureSpecies,
): void {
  if (isSleeping) toggleSleep(false);
  if (isBathing) endBathMode();
  closeModal();

  const overlay = document.getElementById('evolve-overlay')!;
  const box = document.getElementById('evolve-creature-box')!;
  const badge = document.getElementById('evolve-badge')!;
  const heading = document.getElementById('evolve-heading')!;
  const desc = document.getElementById('evolve-desc')!;

  badge.className = `stage-pill ${newSpecies.branch}`;
  badge.textContent = `${newSpecies.stage.toUpperCase()} • ${newSpecies.branch.toUpperCase()}`;
  heading.textContent = `✨ ${pet.name} is evolving... ✨`;
  desc.textContent = 'Glowing with cozy energy!';
  box.className = 'evolve-creature-box glowing';
  box.innerHTML = renderCreatureSVG(oldSpecies, { size: 185, accessory: pet.accessory });

  overlay.classList.add('open');
  sfx.fanfare();

  const colors = ['#FF758F', '#FFD166', '#6BCB9B', '#5EB4FF', '#B692FF', '#FF9A62'];
  for (let i = 0; i < 36; i++) {
    const c = document.createElement('div');
    c.className = 'confetti-piece';
    c.style.left = `${Math.random() * 100}vw`;
    c.style.background = colors[i % colors.length];
    c.style.animationDelay = `${Math.random() * 1.1}s`;
    c.style.width = `${8 + Math.random() * 7}px`;
    c.style.height = `${10 + Math.random() * 9}px`;
    overlay.appendChild(c);
    setTimeout(() => c.remove(), 4000);
  }

  setTimeout(() => {
    box.innerHTML = renderCreatureSVG(newSpecies, { size: 190, accessory: pet.accessory });
    heading.textContent = `Your creature evolved into ${newSpecies.name}!`;
    desc.textContent = newSpecies.description;
    sfx.giggle();
  }, 900);
}

/* =========================================================================
   EGG SELECTION & HATCHING
   ========================================================================= */
let hatchingEgg: EggDef | null = null;
let hatchTaps = 0;
let newlyHatchedSpecies: CreatureSpecies | null = null;

function openEggScreen(allowCancel = false): void {
  const screen = document.getElementById('egg-screen')!;
  const pickView = document.getElementById('egg-pick-view')!;
  const hatchView = document.getElementById('egg-hatch-view')!;
  const nameView = document.getElementById('egg-name-view')!;
  const cancelBtn = document.getElementById('btn-cancel-egg') as HTMLButtonElement;

  document.getElementById('egg-title')!.textContent = '🥚 Pick Your Cozy Egg!';
  document.getElementById('egg-sub')!.textContent =
    'Choose an egg and tap it to hatch a brand-new baby creature!';
  pickView.style.display = 'block';
  hatchView.classList.remove('active');
  nameView.classList.remove('active');
  cancelBtn.style.display = allowCancel ? 'inline-block' : 'none';

  const row = document.getElementById('eggs-row')!;
  row.innerHTML = '';
  EGGS.forEach((egg) => {
    const btn = document.createElement('button');
    btn.className = 'egg-choice';
    btn.innerHTML = `${renderEggSVG(egg, 0, 82)}<span>${egg.name}</span>`;
    btn.onclick = () => startHatching(egg);
    row.appendChild(btn);
  });

  screen.classList.add('open');
}

function startHatching(egg: EggDef): void {
  hatchingEgg = egg;
  hatchTaps = 0;
  document.getElementById('egg-pick-view')!.style.display = 'none';
  document.getElementById('egg-hatch-view')!.classList.add('active');
  document.getElementById('egg-title')!.textContent = '✨ Tap to Hatch! ✨';
  document.getElementById('egg-sub')!.textContent = `Your ${egg.name} egg is wiggling!`;
  updateHatchVisual();
}

function updateHatchVisual(): void {
  if (!hatchingEgg) return;
  document.getElementById('big-egg-btn')!.innerHTML = renderEggSVG(hatchingEgg, hatchTaps, 136);
  const dots = document.getElementById('hatch-dots')!;
  dots.innerHTML = '';
  for (let i = 0; i < 5; i++) {
    const d = document.createElement('span');
    d.className = 'hatch-dot' + (i < hatchTaps ? ' filled' : '');
    dots.appendChild(d);
  }
  const prompts = [
    'Tap the egg to say hello!',
    'Ooh! It wiggled!',
    "Crack! Someone's inside!",
    'Almost there! Tap again!',
    'One more big tap!!',
  ];
  document.getElementById('hatch-prompt')!.textContent = prompts[Math.min(hatchTaps, 4)];
}

document.getElementById('big-egg-btn')!.onclick = () => {
  if (!hatchingEgg) return;
  hatchTaps++;
  sfx.crack();
  const btn = document.getElementById('big-egg-btn')!;
  btn.classList.remove('wobble');
  void btn.offsetWidth;
  btn.classList.add('wobble');

  if (hatchTaps >= 5) {
    sfx.fanfare();
    newlyHatchedSpecies = CREATURE_BY_ID[hatchingEgg.babyId] ?? CREATURES[0];
    document.getElementById('egg-hatch-view')!.classList.remove('active');
    document.getElementById('egg-name-view')!.classList.add('active');
    document.getElementById('egg-title')!.textContent = '🎉 It Hatched!!';
    document.getElementById('egg-sub')!.textContent = 'Give your brand-new baby creature a name!';
    document.getElementById('hatched-preview')!.innerHTML = renderCreatureSVG(newlyHatchedSpecies, {
      size: 165,
    });
    document.getElementById('hatched-species-msg')!.textContent =
      `A baby ${newlyHatchedSpecies.name} popped out!`;
    const input = document.getElementById('pet-name-input') as HTMLInputElement;
    input.value = RANDOM_NAMES[Math.floor(Math.random() * RANDOM_NAMES.length)];
    input.focus();
  } else {
    updateHatchVisual();
  }
};

document.getElementById('btn-random-name')!.onclick = () => {
  sfx.giggle();
  (document.getElementById('pet-name-input') as HTMLInputElement).value =
    RANDOM_NAMES[Math.floor(Math.random() * RANDOM_NAMES.length)];
};

document.getElementById('btn-cancel-egg')!.onclick = () => {
  document.getElementById('egg-screen')!.classList.remove('open');
};

document.getElementById('btn-start-raising')!.onclick = () => {
  if (!newlyHatchedSpecies) return;
  const input = document.getElementById('pet-name-input') as HTMLInputElement;
  const name = input.value.trim() || 'Pebble';
  const newPet: PetInstance = {
    uid: `pet_${Date.now()}`,
    name,
    speciesId: newlyHatchedSpecies.id,
    growth: 0,
    accessory: 'none',
    meters: { hunger: 85, energy: 92, fun: 88, clean: 95 },
    stats: { water: 0, forest: 0, fire: 0, cuddly: 2, baths: 0, naps: 0, races: 0, games: 0 },
    createdAt: Date.now(),
  };
  state.creatures.push(newPet);
  state.activeCreatureId = newPet.uid;
  addDiscovered(newPet.speciesId);
  saveState();
  document.getElementById('egg-screen')!.classList.remove('open');
  sfx.giggle();
  renderAll();
  say(`Hi! I'm ${name}! Tap me to play! 💕`);
};

/* =========================================================================
   CARE ACTIONS + SNACK KITCHEN (RECIPES)
   ========================================================================= */
function petCreature(): void {
  const pet = getActivePet();
  if (!pet || isBathing) return;
  if (isSleeping) {
    say('Zzz... *soft snore* 🌙');
    spawnParticle('💤', 52, 34, '#D7E3FF', '1.25rem');
    return;
  }
  sfx.giggle();
  animateCreature('giggle', 560);
  pet.meters.fun = Math.min(100, pet.meters.fun + 6);
  const hearts = ['💖', '💕', '✨', '💛'];
  for (let i = 0; i < 3; i++) {
    spawnParticle(hearts[i % hearts.length], 40 + Math.random() * 22, 38 + Math.random() * 14);
  }

  const now = Date.now();
  if (now - lastPetGpTime > 3200) {
    lastPetGpTime = now;
    grantGrowth(pet, 6, 'cuddly', 5);
  } else {
    pet.stats.cuddly = (pet.stats.cuddly || 0) + 1;
    saveState();
    renderAll();
  }

  const lines = [
    'Hehe, that tickles! 💕',
    'Yay! Best friends forever!',
    '*happy wiggle* ✨',
    'Boop! Do that again!',
    "You're the best, friend!",
    pet.accessory !== 'none' ? 'Do you like my cool style? 😎' : "Let's mix a yummy snack!",
  ];
  say(lines[Math.floor(Math.random() * lines.length)]);
}

document.getElementById('creature-stage')!.addEventListener('click', petCreature);
document.getElementById('creature-stage')!.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    petCreature();
  }
});

document.getElementById('room-window')!.addEventListener('click', () => {
  const order: SkyMode[] = ['day', 'sunset', 'night'];
  state.skyMode = order[(order.indexOf(state.skyMode) + 1) % order.length];
  sfx.bubble(2);
  saveState();
  renderAll();
  const labels: Record<SkyMode, string> = {
    day: 'Sunny Day sky! ☀️',
    sunset: 'Cozy Sunset sky! 🌅',
    night: 'Starry Night sky! ✨',
  };
  say(labels[state.skyMode]);
});

let kitchenSlotA: FoodId | null = null;
let kitchenSlotB: FoodId | null = null;

function openFeedModal(tab: 'snacks' | 'mix' = 'snacks'): void {
  if (isSleeping) toggleSleep(false);
  if (isBathing) endBathMode();

  const body = document.getElementById('modal-body')!;
  body.innerHTML = `
    <div class="tab-strip">
      <button id="fd-snacks" class="tab-btn ${tab === 'snacks' ? 'active' : ''}">🍓 6 Snacks</button>
      <button id="fd-mix" class="tab-btn ${tab === 'mix' ? 'active' : ''}">🥣 Mix 2 Snacks (${state.discoveredRecipes.length}/${RECIPES.length})</button>
    </div>
    <div id="feed-pane"></div>
  `;
  body.querySelector<HTMLButtonElement>('#fd-snacks')!.onclick = () => openFeedModal('snacks');
  body.querySelector<HTMLButtonElement>('#fd-mix')!.onclick = () => openFeedModal('mix');

  const pane = body.querySelector<HTMLElement>('#feed-pane')!;
  if (tab === 'snacks') {
    pane.innerHTML = `<p style="margin:0 0 10px; font-size:0.84rem; font-weight:700; color:var(--ink-soft);">Pick a yummy snack! Different foods guide how your creature evolves.</p>
      <div class="food-grid" id="food-grid"></div>`;
    const grid = pane.querySelector('#food-grid')!;
    FOODS.forEach((f) => {
      const btn = document.createElement('button');
      btn.className = 'food-card';
      btn.innerHTML = `<div class="food-svg-box">${renderFoodSVG(f.id, 40)}</div>
        <div class="food-meta"><h4>${f.name}</h4><p>${f.desc}</p></div>`;
      btn.onclick = () => feedSingleFood(f);
      grid.appendChild(btn);
    });
  } else {
    renderKitchenMixer(pane);
  }
  openModal('🍓 Snack Time & Kitchen');
}

function renderKitchenMixer(pane: HTMLElement): void {
  const combined =
    kitchenSlotA && kitchenSlotB
      ? combineFoods(kitchenSlotA, kitchenSlotB, state.discoveredRecipes)
      : null;

  pane.innerHTML = `
    <div class="kitchen-bowl">
      <div style="font-size:0.82rem; font-weight:800; color:var(--ink-soft);">Tap any 2 snacks below to combine into a special treat!</div>
      <div class="bowl-slots">
        <button id="slot-a" class="bowl-slot" title="Tap to clear">${kitchenSlotA ? renderFoodSVG(kitchenSlotA, 44) : '1st'}</button>
        <span style="font-size:1.3rem; font-weight:900;">+</span>
        <button id="slot-b" class="bowl-slot" title="Tap to clear">${kitchenSlotB ? renderFoodSVG(kitchenSlotB, 44) : '2nd'}</button>
        <span style="font-size:1.3rem; font-weight:900;">=</span>
        <div class="bowl-slot" style="background:#FFF8E7; border-color:#F2CE66;">
          ${combined ? renderTreatSVG(combined.recipe, 46) : '?'}
        </div>
      </div>
      ${
        combined
          ? `<div class="bowl-result">
              <div style="flex:1;">
                <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                  <strong>${combined.recipe.name}</strong>
                  <span class="stage-pill">${combined.recipe.badge}</span>
                  ${combined.isNewDiscovery ? `<span class="stage-pill forest">NEW!</span>` : ''}
                </div>
                <div style="font-size:0.76rem; font-weight:700; color:var(--ink-soft); margin-top:2px;">${combined.recipe.desc}</div>
              </div>
              <button id="btn-cook-feed" class="primary-cta compact-btn">Cook & Feed! 🥄</button>
            </div>`
          : ''
      }
    </div>
    <div class="food-grid" id="mix-food-grid" style="margin-top:10px;"></div>
  `;

  pane.querySelector<HTMLButtonElement>('#slot-a')!.onclick = () => {
    kitchenSlotA = null;
    renderKitchenMixer(pane);
  };
  pane.querySelector<HTMLButtonElement>('#slot-b')!.onclick = () => {
    kitchenSlotB = null;
    renderKitchenMixer(pane);
  };

  if (combined) {
    pane.querySelector<HTMLButtonElement>('#btn-cook-feed')!.onclick = () => {
      feedCombinedTreat(combined.recipe, combined.isNewDiscovery);
    };
  }

  const grid = pane.querySelector('#mix-food-grid')!;
  FOODS.forEach((f) => {
    const selected = kitchenSlotA === f.id || kitchenSlotB === f.id;
    const btn = document.createElement('button');
    btn.className = 'food-card' + (selected ? ' selected' : '');
    btn.innerHTML = `<div class="food-svg-box">${renderFoodSVG(f.id, 38)}</div>
      <div class="food-meta"><h4>${f.name}</h4><p>${f.desc}</p></div>`;
    btn.onclick = () => {
      sfx.bubble(1);
      if (!kitchenSlotA) kitchenSlotA = f.id;
      else if (!kitchenSlotB) kitchenSlotB = f.id;
      else {
        kitchenSlotA = kitchenSlotB;
        kitchenSlotB = f.id;
      }
      renderKitchenMixer(pane);
    };
    grid.appendChild(btn);
  });
}

function feedSingleFood(food: FoodDef): void {
  const pet = getActivePet();
  if (!pet) return;
  closeModal();
  sfx.chomp();
  animateCreature('chomp', 900);
  pet.meters.hunger = Math.min(100, pet.meters.hunger + food.hunger);
  pet.meters.energy = Math.min(100, pet.meters.energy + food.energy);
  pet.meters.fun = Math.min(100, pet.meters.fun + food.fun);
  pet.meters.clean = Math.min(100, pet.meters.clean + food.clean);
  spawnParticle('✨', 44, 44, '#FF9E6D');
  spawnParticle('😋', 56, 38, '#FF758F');
  say(`Nom nom! ${food.name} is SO yummy!`);
  grantGrowth(pet, food.gp, food.stat, food.statAmt);
}

function feedCombinedTreat(recipe: TreatRecipe, isNew: boolean): void {
  const pet = getActivePet();
  if (!pet) return;
  kitchenSlotA = null;
  kitchenSlotB = null;
  if (isNew && !state.discoveredRecipes.includes(recipe.id)) {
    state.discoveredRecipes.push(recipe.id);
  }
  closeModal();
  sfx.combineChime();
  animateCreature('chomp', 950);
  applyTreatToPet(pet, recipe);
  spawnParticle('🌟', 42, 42, '#FFD166');
  spawnParticle('😋', 58, 36, '#FF758F');
  say(
    isNew
      ? `NEW RECIPE! ${recipe.name} is super delicious! 🌟`
      : `Mmm!! Homemade ${recipe.name}! 💕`,
  );
  if (isNew) showToast(`📖 Unlocked Recipe: ${recipe.name}!`);
  grantGrowth(pet, recipe.gp);
}

/* =========================================================================
   BATH & SLEEP
   ========================================================================= */
let spongeDragging = false;
let bathRubProgress = 0;

function startBathMode(): void {
  if (isSleeping) toggleSleep(false);
  isBathing = true;
  bathRubProgress = 0;
  document.getElementById('bath-layer')!.classList.add('active');
  const sp = document.getElementById('sponge-handle') as HTMLElement;
  sp.style.left = '78%';
  sp.style.top = '56%';
  renderAll();
  say('Ooh, bubble bath! Rub the sponge on me! 🫧');
}

function endBathMode(): void {
  isBathing = false;
  spongeDragging = false;
  document.getElementById('bath-layer')!.classList.remove('active');
  document.getElementById('creature-svg-wrap')!.classList.remove('scrub');
  renderAll();
}

(() => {
  const layer = document.getElementById('bath-layer')!;
  const sponge = document.getElementById('sponge-handle') as HTMLElement;
  let lastBubbleTime = 0;

  const moveSponge = (clientX: number, clientY: number) => {
    const rect = layer.getBoundingClientRect();
    const x = Math.max(24, Math.min(rect.width - 24, clientX - rect.left));
    const y = Math.max(52, Math.min(rect.height - 24, clientY - rect.top));
    sponge.style.left = `${x}px`;
    sponge.style.top = `${y}px`;

    const cx = rect.width * 0.5;
    const cy = rect.height - 120;
    const dist = Math.hypot(x - cx, y - cy);
    const wrap = document.getElementById('creature-svg-wrap')!;

    if (dist < 105) {
      wrap.classList.add('scrub');
      const now = Date.now();
      if (now - lastBubbleTime > 95) {
        lastBubbleTime = now;
        const pet = getActivePet();
        if (!pet) return;
        const b = document.createElement('div');
        b.className = 'soap-bubble';
        const sz = 14 + Math.random() * 18;
        b.style.width = `${sz}px`;
        b.style.height = `${sz}px`;
        b.style.left = `${x + (Math.random() - 0.5) * 42}px`;
        b.style.top = `${y + (Math.random() - 0.5) * 32}px`;
        layer.appendChild(b);
        setTimeout(() => b.remove(), 1300);

        sfx.bubble(Math.floor(bathRubProgress / 2));
        pet.meters.clean = Math.min(100, pet.meters.clean + 5);
        bathRubProgress++;
        (document.getElementById('bar-clean') as HTMLElement).style.width = `${Math.round(pet.meters.clean)}%`;
        document.getElementById('meter-card-clean')!.classList.toggle('low', pet.meters.clean <= 25);

        if (pet.meters.clean >= 100 && bathRubProgress >= 6) {
          pet.stats.baths = (pet.stats.baths || 0) + 1;
          state.coins += 8;
          sfx.fanfare();
          endBathMode();
          spawnParticle('✨', 46, 36, '#5EB4FF');
          spawnParticle('🫧', 58, 42, '#5EB4FF');
          say('Squeaky clean and sparkly!! +8 🪙');
          grantGrowth(pet, 18, 'water', 6);
        }
      }
    } else {
      wrap.classList.remove('scrub');
    }
  };

  layer.addEventListener('pointerdown', (e) => {
    if ((e.target as HTMLElement).id === 'btn-bath-done') return;
    spongeDragging = true;
    layer.setPointerCapture(e.pointerId);
    moveSponge(e.clientX, e.clientY);
  });
  layer.addEventListener('pointermove', (e) => {
    if (spongeDragging) moveSponge(e.clientX, e.clientY);
  });
  layer.addEventListener('pointerup', () => {
    spongeDragging = false;
    document.getElementById('creature-svg-wrap')!.classList.remove('scrub');
  });
  document.getElementById('btn-bath-done')!.onclick = () => {
    const pet = getActivePet();
    endBathMode();
    if (pet && bathRubProgress > 0) {
      grantGrowth(pet, 8, 'water', 3);
      say('Fresh and bubbly! 🫧');
    }
  };
})();

function toggleSleep(forceState: boolean | null = null): void {
  if (isBathing) endBathMode();
  isSleeping = forceState !== null ? forceState : !isSleeping;
  if (isSleeping) {
    sfx.lullaby();
    say('Nighty night... Zzz 🌙');
  } else {
    sfx.giggle();
    say('Good morning! I feel refreshed! ☀️');
  }
  renderAll();
}

/* =========================================================================
   MINI-GAMES HUB
   ========================================================================= */
function openPlayHub(): void {
  if (isSleeping) toggleSleep(false);
  if (isBathing) endBathMode();
  const pet = getActivePet();
  if (!pet) return;

  const body = document.getElementById('modal-body')!;
  body.innerHTML = `
    <p style="margin:0; font-size:0.84rem; font-weight:700; color:var(--ink-soft);">Every mini-game earns Growth Points ★ and Coins 🪙 — no losing, just fun!</p>
    <div class="games-grid">
      <button class="game-tile" id="gm-catch"><span class="g-ico">🍎</span><h4>Garden Catch</h4><p>Drag or tilt to catch treats! (Forest)</p></button>
      <button class="game-tile" id="gm-bubble"><span class="g-ico">🫧</span><h4>Bubble Pop</h4><p>Pop ocean bubbles in order! (Water)</p></button>
      <button class="game-tile" id="gm-memory"><span class="g-ico">🃏</span><h4>Memory Match</h4><p>Flip 4×3 creature cards! (Cuddly)</p></button>
      <button class="game-tile" id="gm-race"><span class="g-ico">🏁</span><h4>Sunbeam Race</h4><p>Tap fast & beat best time! (Fire)</p></button>
    </div>
  `;

  const makeHost = (): MiniGameHost => ({
    pet,
    bestRaceSec: state.bestRaceSec,
    setBestRaceSec: (sec) => {
      state.bestRaceSec = sec;
    },
    body,
    setTitle: (t) => {
      document.getElementById('modal-title')!.textContent = t;
    },
    sfx,
    onFinish: finishMiniGame,
  });

  body.querySelector<HTMLButtonElement>('#gm-catch')!.onclick = () => {
    activeGameCleanup = launchCatchGame(makeHost());
  };
  body.querySelector<HTMLButtonElement>('#gm-bubble')!.onclick = () => {
    activeGameCleanup = launchBubbleGame(makeHost());
  };
  body.querySelector<HTMLButtonElement>('#gm-memory')!.onclick = () => {
    activeGameCleanup = launchMemoryGame(makeHost());
  };
  body.querySelector<HTMLButtonElement>('#gm-race')!.onclick = () => {
    activeGameCleanup = launchRaceGame(makeHost());
  };

  openModal('🎮 Cozy Mini-Games');
}

function finishMiniGame(result: MiniGameResult): void {
  if (activeGameCleanup) {
    activeGameCleanup();
    activeGameCleanup = null;
  }
  const pet = getActivePet();
  state.coins += result.coins;
  if (pet) {
    pet.meters.fun = Math.min(100, pet.meters.fun + result.funGain);
    pet.meters.energy = Math.max(8, pet.meters.energy - 6);
    pet.stats.games = (pet.stats.games || 0) + 1;
  }
  sfx.fanfare();

  const body = document.getElementById('modal-body')!;
  body.innerHTML = `
    <div style="text-align:center; padding:10px 6px; display:flex; flex-direction:column; align-items:center; gap:9px;">
      <div style="font-size:2.8rem;">🎉</div>
      <h3 style="margin:0; font-size:1.28rem; font-weight:900;">${result.title}</h3>
      ${result.extraMsg ? `<p style="margin:0; font-weight:800; color:var(--coral-dark);">${result.extraMsg}</p>` : ''}
      <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">
        <span class="coin-badge">+${result.coins} 🪙 Coins</span>
        <span class="stage-pill" style="padding:7px 13px; font-size:0.84rem;">+${result.gp} ★ Growth</span>
      </div>
      <div style="display:flex; gap:10px; margin-top:6px;">
        <button id="btn-more-games" class="secondary-cta">Play Another</button>
        <button id="btn-back-room" class="primary-cta">Back to Room ✨</button>
      </div>
    </div>
  `;
  body.querySelector<HTMLButtonElement>('#btn-more-games')!.onclick = () => openPlayHub();
  body.querySelector<HTMLButtonElement>('#btn-back-room')!.onclick = () => {
    closeModal();
    say(`That was SO fun! We won ${result.coins} coins! 🎉`);
  };

  setTimeout(() => {
    if (pet) grantGrowth(pet, result.gp, result.stat, result.statAmt);
  }, 280);
}

/* =========================================================================
   CREATURE BOOK + RECIPE BOOK, SHOP & FRIENDS ROOM
   ========================================================================= */
function openCreatureBook(filter = 'all'): void {
  const adultIds = CREATURES.filter((c) => c.stage === 'adult').map((c) => c.id);
  const foundAdults = adultIds.filter((id) => state.discovered.includes(id)).length;

  const tabs = [
    { id: 'all', label: `All (${state.discovered.length}/${CREATURES.length})` },
    { id: 'adult', label: `Adults (${foundAdults}/${adultIds.length})` },
    { id: 'water', label: 'Water' },
    { id: 'forest', label: 'Forest' },
    { id: 'fire', label: 'Fire' },
    { id: 'cuddly', label: 'Cuddly' },
    { id: 'rainbow', label: 'Rainbow' },
    { id: 'recipes', label: `🥣 Recipes (${state.discoveredRecipes.length}/${RECIPES.length})` },
  ];

  const body = document.getElementById('modal-body')!;
  body.innerHTML = `<div class="tab-strip" id="book-tabs"></div><div class="book-grid" id="book-grid"></div>`;

  const tabWrap = body.querySelector('#book-tabs')!;
  tabs.forEach((t) => {
    const b = document.createElement('button');
    b.className = 'tab-btn' + (t.id === filter ? ' active' : '');
    b.textContent = t.label;
    b.onclick = () => openCreatureBook(t.id);
    tabWrap.appendChild(b);
  });

  const grid = body.querySelector('#book-grid')!;
  if (filter === 'recipes') {
    RECIPES.forEach((r) => {
      const known = state.discoveredRecipes.includes(r.id);
      const card = document.createElement('div');
      card.className = 'book-card' + (known ? '' : ' locked');
      const ingA = FOOD_BY_ID[r.ingredients[0]]?.name ?? r.ingredients[0];
      const ingB = FOOD_BY_ID[r.ingredients[1]]?.name ?? r.ingredients[1];
      card.innerHTML = `
        ${renderTreatSVG(r, 56)}
        <div class="book-name">${known ? r.name : '???'}</div>
        <div class="book-sub">${known ? `${ingA} + ${ingB}` : `Try mixing in the Kitchen!`}</div>
      `;
      grid.appendChild(card);
    });
  } else {
    const list = CREATURES.filter((c) => {
      if (filter === 'all') return true;
      if (filter === 'adult') return c.stage === 'adult';
      return c.branch === filter;
    });
    list.forEach((c) => {
      const known = state.discovered.includes(c.id);
      const card = document.createElement('div');
      card.className = 'book-card' + (known ? '' : ' locked');
      card.innerHTML = `
        ${renderCreatureSVG(c, { size: 74 })}
        <div class="book-name">${known ? c.name : '???'}</div>
        <div class="book-sub">${known ? `${c.stage} • ${c.branch}` : c.hint}</div>
      `;
      card.onclick = () => showBookDetail(c, known, filter);
      grid.appendChild(card);
    });
  }

  openModal('📖 Creature & Recipe Book');
}

function showBookDetail(c: CreatureSpecies, known: boolean, prevFilter: string): void {
  const body = document.getElementById('modal-body')!;
  body.innerHTML = `
    <div style="text-align:center; display:flex; flex-direction:column; align-items:center; gap:9px;">
      <div class="${known ? '' : 'book-card locked'}" style="border:none; background:transparent;">
        ${renderCreatureSVG(c, { size: 165 })}
      </div>
      <span class="stage-pill ${c.branch}">${c.stage} • ${c.branch}</span>
      <h3 style="margin:0; font-size:1.3rem; font-weight:900;">${known ? c.name : 'Undiscovered Friend'}</h3>
      <p style="margin:0; font-size:0.9rem; font-weight:700; color:var(--ink-soft); line-height:1.45;">
        ${known ? c.description : `Hint: ${c.hint}`}
      </p>
      ${known ? `<div style="font-size:0.78rem; font-weight:800; color:var(--mint-dark); background:#E8FFF1; padding:6px 12px; border-radius:999px;">Unlocked by: ${c.unlockRule}</div>` : ''}
      <button id="book-back" class="secondary-cta">← Back to Book</button>
    </div>
  `;
  body.querySelector<HTMLButtonElement>('#book-back')!.onclick = () => openCreatureBook(prevFilter);
}

function openShopModal(tab: 'accessories' | 'room' = 'accessories'): void {
  const pet = getActivePet();
  const body = document.getElementById('modal-body')!;
  body.innerHTML = `
    <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
      <div class="tab-strip">
        <button id="sh-acc" class="tab-btn ${tab === 'accessories' ? 'active' : ''}">🎩 Accessories</button>
        <button id="sh-room" class="tab-btn ${tab === 'room' ? 'active' : ''}">🏠 Room Decor</button>
      </div>
      <span class="coin-badge">🪙 ${state.coins}</span>
    </div>
    <div class="shop-grid" id="shop-grid"></div>
  `;
  body.querySelector<HTMLButtonElement>('#sh-acc')!.onclick = () => openShopModal('accessories');
  body.querySelector<HTMLButtonElement>('#sh-room')!.onclick = () => openShopModal('room');

  const grid = body.querySelector('#shop-grid')!;
  if (tab === 'accessories') {
    const previewSpecies = (pet && CREATURE_BY_ID[pet.speciesId]) || CREATURES[0];
    ACCESSORIES.forEach((acc) => {
      const owned = state.ownedAccessories.includes(acc.id);
      const equipped = Boolean(pet && pet.accessory === acc.id);
      const card = document.createElement('div');
      card.className = 'shop-item' + (equipped ? ' equipped' : '');
      card.innerHTML = `
        ${renderCreatureSVG(previewSpecies, { size: 74, accessory: acc.id })}
        <h4>${acc.name}</h4>
        <div style="font-size:0.72rem; color:var(--ink-soft); font-weight:700;">${acc.desc}</div>
        <button class="shop-btn ${equipped ? 'active' : owned ? 'equip' : 'buy'}">
          ${equipped ? 'Wearing ✓' : owned ? 'Wear' : `Buy 🪙 ${acc.price}`}
        </button>
      `;
      card.querySelector<HTMLButtonElement>('button')!.onclick = () => {
        if (!pet) return;
        if (!owned) {
          if (state.coins < acc.price) {
            sfx.boing();
            showToast('Play a mini-game to earn more coins! 🪙');
            return;
          }
          state.coins -= acc.price;
          state.ownedAccessories.push(acc.id);
          sfx.coin();
          showToast(`Bought ${acc.name}!`);
        } else {
          sfx.giggle();
        }
        pet.accessory = acc.id;
        saveState();
        renderAll();
        openShopModal('accessories');
      };
      grid.appendChild(card);
    });
  } else {
    ROOM_ITEMS.forEach((item) => {
      const owned = state.ownedRoom.includes(item.id);
      const equipped = state.room[item.type] === item.id;
      const card = document.createElement('div');
      card.className = 'shop-item' + (equipped ? ' equipped' : '');
      let thumb = `<div style="width:50px; height:50px; border-radius:14px; background:${item.swatch}; border:3px solid #E5D2BC;"></div>`;
      if (item.type === 'plant') {
        thumb = `<div style="transform:scale(0.55); height:54px; display:flex; align-items:center;">${renderPlantSVG(item.id)}</div>`;
      } else if (item.type === 'window') {
        thumb = `<div style="transform:scale(0.56); height:54px; display:flex; align-items:center;">${renderWindowSVG(item.id, state.skyMode)}</div>`;
      }

      card.innerHTML = `
        ${thumb}
        <h4>${item.name}</h4>
        <div style="font-size:0.7rem; color:var(--ink-muted); font-weight:800; text-transform:uppercase;">${item.type}</div>
        <button class="shop-btn ${equipped ? 'active' : owned ? 'equip' : 'buy'}">
          ${equipped ? 'In Room ✓' : owned ? 'Use' : `Buy 🪙 ${item.price}`}
        </button>
      `;
      card.querySelector<HTMLButtonElement>('button')!.onclick = () => {
        if (!owned) {
          if (state.coins < item.price) {
            sfx.boing();
            showToast('Play a mini-game to earn more coins! 🪙');
            return;
          }
          state.coins -= item.price;
          state.ownedRoom.push(item.id);
          sfx.coin();
          showToast(`Unlocked ${item.name}!`);
        } else {
          sfx.bubble(3);
        }
        state.room[item.type] = item.id;
        saveState();
        renderAll();
        openShopModal('room');
      };
      grid.appendChild(card);
    });
  }
  openModal('🎀 Cozy Shop & Decor');
}

function openFriendsModal(): void {
  const pet = getActivePet();
  const canHatch =
    state.creatures.length < MAX_CREATURES &&
    (!pet || (CREATURE_BY_ID[pet.speciesId]?.stage ?? 'baby') === 'adult');

  const body = document.getElementById('modal-body')!;
  body.innerHTML = `
    <div class="friends-meadow" id="friends-meadow"></div>
    <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px;">
      <span style="font-weight:800; font-size:0.86rem; color:var(--ink-soft);">Saved Friends: ${state.creatures.length} / ${MAX_CREATURES}</span>
      <button id="btn-hatch-new" class="primary-cta compact-btn" style="padding:8px 14px;">🥚 Hatch New Egg</button>
    </div>
    <div class="friends-list" id="friends-list"></div>
  `;

  const meadow = body.querySelector('#friends-meadow')!;
  const list = body.querySelector('#friends-list')!;

  state.creatures.forEach((c) => {
    const sp = CREATURE_BY_ID[c.speciesId] ?? CREATURES[0];
    const mini = document.createElement('div');
    mini.className = 'friend-mini';
    mini.innerHTML = `${renderCreatureSVG(sp, { size: 74, accessory: c.accessory })}
      <span style="font-size:0.74rem; font-weight:800; background:rgba(255,255,255,0.85); padding:2px 8px; border-radius:999px;">${c.name}</span>`;
    mini.onclick = () => {
      sfx.giggle();
      showToast(`${c.name} waves hello! 💕`);
    };
    meadow.appendChild(mini);

    const isCurrent = Boolean(pet && c.uid === pet.uid);
    const card = document.createElement('div');
    card.className = 'friend-card' + (isCurrent ? ' current' : '');
    card.innerHTML = `
      <strong style="font-size:0.92rem;">${c.name}</strong>
      <span class="stage-pill ${sp.branch}">${sp.stage} • ${sp.name}</span>
      <button class="shop-btn ${isCurrent ? 'active' : 'equip'}" style="margin-top:4px;">${isCurrent ? 'In Main Room' : 'Visit Main Room'}</button>
    `;
    card.querySelector<HTMLButtonElement>('button')!.onclick = () => {
      if (!isCurrent) {
        state.activeCreatureId = c.uid;
        saveState();
        renderAll();
        closeModal();
        sfx.giggle();
        say(`Yay! ${c.name} is back in the main room! 💕`);
      }
    };
    list.appendChild(card);
  });

  const hatchBtn = body.querySelector<HTMLButtonElement>('#btn-hatch-new')!;
  if (!canHatch) {
    hatchBtn.style.opacity = '0.65';
    hatchBtn.onclick = () => {
      if (state.creatures.length >= MAX_CREATURES) {
        showToast('Your Friends Room is full (6/6)! Enjoy visiting all your pals!');
      } else {
        showToast('Raise your current pal to Adult first to hatch another egg! ★');
      }
    };
  } else {
    hatchBtn.onclick = () => {
      closeModal();
      openEggScreen(true);
    };
  }

  openModal('🏡 Friends Room');
}

/* =========================================================================
   SETTINGS & PWA INSTALL MODAL
   ========================================================================= */
function openSettingsModal(): void {
  const persisted = pwa.isStoragePersisted();
  const persistLabel =
    persisted === true
      ? 'Protected persistent storage active ✓'
      : 'Local offline storage active';

  const body = document.getElementById('modal-body')!;
  body.innerHTML = `
    <div class="setting-row">
      <div>
        <h4>🔊 Cozy Sound Effects</h4>
        <p>100% offline synthesized chimes & giggles.</p>
      </div>
      <button id="set-sound" class="toggle-pill ${state.soundOn ? 'on' : ''}">${state.soundOn ? 'ON' : 'OFF'}</button>
    </div>

    <div class="setting-row">
      <div>
        <h4>⚡ Turbo Growth (5× Faster)</h4>
        <p>Default is ~20–30 min per stage. Turn ON to explore evolutions faster!</p>
      </div>
      <button id="set-fast" class="toggle-pill ${state.fastGrowth ? 'on' : ''}">${state.fastGrowth ? 'ON' : 'OFF'}</button>
    </div>

    <div class="setting-row" style="flex-direction:column; align-items:stretch;">
      <div>
        <h4>📱 Offline App (PWA)</h4>
        <p style="margin-top:3px;">${pwa.isStandalone() ? 'Installed on Home Screen ✓' : 'Add to Home Screen to launch offline anytime!'}</p>
        <p style="margin-top:2px;">💾 ${persistLabel}</p>
        <p id="pwa-build-info" style="margin-top:5px; font-family:ui-monospace, SFMono-Regular, Menlo, monospace; font-size:0.74rem; color:var(--ink-soft); background:var(--bg-soft); padding:4px 8px; border-radius:8px; display:inline-block;">
          Build v${__APP_VERSION__} • SW cache: ${pwa.getCacheHash() ?? 'checking…'}
        </p>
      </div>
      ${pwa.canInstall() ? `<button id="btn-pwa-install" class="primary-cta compact-btn" style="align-self:flex-start; margin-top:6px;">📲 Install NibbleNest</button>` : ''}
    </div>

    <div class="setting-row">
      <div>
        <h4>🔄 Start Fresh</h4>
        <p>Reset all saved creatures, recipes, and coins.</p>
      </div>
      <button id="btn-reset-save" class="secondary-cta compact-btn" style="color:#C2412D; border-color:#F2B8AD;">Reset</button>
    </div>
  `;

  void pwa.refreshCacheHash().then((hash) => {
    const infoEl = document.getElementById('pwa-build-info');
    if (infoEl) {
      infoEl.textContent = `Build v${__APP_VERSION__} • SW cache: ${hash ?? (import.meta.env.PROD ? 'not cached yet' : 'dev mode')}`;
    }
  });

  body.querySelector<HTMLButtonElement>('#set-sound')!.onclick = () => {
    state.soundOn = !state.soundOn;
    sfx.enabled = state.soundOn;
    saveState();
    renderAll();
    openSettingsModal();
  };
  body.querySelector<HTMLButtonElement>('#set-fast')!.onclick = () => {
    state.fastGrowth = !state.fastGrowth;
    saveState();
    showToast(state.fastGrowth ? 'Turbo Growth ON (5× faster)!' : 'Normal Cozy Growth restored!');
    openSettingsModal();
  };
  const installBtn = body.querySelector<HTMLButtonElement>('#btn-pwa-install');
  if (installBtn) {
    installBtn.onclick = async () => {
      await pwa.promptInstall();
      openSettingsModal();
    };
  }
  body.querySelector<HTMLButtonElement>('#btn-reset-save')!.onclick = () => {
    if (confirm('Start a brand-new NibbleNest adventure? Your saved creatures will be cleared.')) {
      saveManager.clear();
      state = createFreshSave();
      isSleeping = false;
      isBathing = false;
      lastCreatureKey = '';
      lastRoomKey = '';
      closeModal();
      renderAll();
      openEggScreen(false);
    }
  };

  openModal('⚙️ Settings & Offline App');
}

/* =========================================================================
   MODALS, LOOPS & BOOTSTRAP
   ========================================================================= */
function openModal(title: string): void {
  document.getElementById('modal-title')!.textContent = title;
  document.getElementById('modal-backdrop')!.classList.add('open');
}

function closeModal(): void {
  if (activeGameCleanup) {
    activeGameCleanup();
    activeGameCleanup = null;
  }
  document.getElementById('modal-backdrop')!.classList.remove('open');
}

document.getElementById('modal-close')!.onclick = closeModal;
document.getElementById('modal-backdrop')!.addEventListener('click', (e) => {
  if ((e.target as HTMLElement).id === 'modal-backdrop') closeModal();
});

document.getElementById('btn-evolve-done')!.onclick = () => {
  document.getElementById('evolve-overlay')!.classList.remove('open');
  const pet = getActivePet();
  if (pet) {
    const sp = CREATURE_BY_ID[pet.speciesId] ?? CREATURES[0];
    say(`Whoa!! I'm a ${sp.name} now!! ✨`);
  }
};

document.getElementById('act-feed')!.onclick = () => openFeedModal('snacks');
document.getElementById('act-play')!.onclick = openPlayHub;
document.getElementById('act-bath')!.onclick = () => (isBathing ? endBathMode() : startBathMode());
document.getElementById('act-sleep')!.onclick = () => toggleSleep();
document.getElementById('nav-book')!.onclick = () => openCreatureBook('all');
document.getElementById('nav-shop')!.onclick = () => openShopModal('accessories');
document.getElementById('nav-friends')!.onclick = openFriendsModal;
document.getElementById('adult-hatch-cta')!.onclick = () => openEggScreen(true);
document.getElementById('btn-settings')!.onclick = openSettingsModal;
document.getElementById('btn-sound')!.onclick = () => {
  state.soundOn = !state.soundOn;
  sfx.enabled = state.soundOn;
  if (state.soundOn) sfx.giggle();
  saveState();
  renderAll();
};

// Gentle meter drain ONLY while game is open & visible (never offline)
setInterval(() => {
  if (document.visibilityState !== 'visible') return;
  const pet = getActivePet();
  if (!pet) return;
  const modalOpen = document.getElementById('modal-backdrop')!.classList.contains('open');
  const eggOpen = document.getElementById('egg-screen')!.classList.contains('open');
  if (eggOpen) return;

  if (isSleeping) {
    pet.meters.energy = Math.min(100, pet.meters.energy + 8);
    spawnParticle('💤', 56 + (Math.random() - 0.5) * 8, 34, '#D7E3FF', '1.15rem');
    if (pet.meters.energy >= 100) {
      pet.stats.naps = (pet.stats.naps || 0) + 1;
      toggleSleep(false);
      grantGrowth(pet, 12, 'cuddly', 3);
      say("Best nap ever! I'm full of energy! ⚡");
    } else {
      saveState();
      renderAll();
    }
    return;
  }

  if (!modalOpen && !isBathing) {
    pet.meters.hunger = Math.max(0, pet.meters.hunger - 0.35);
    pet.meters.energy = Math.max(0, pet.meters.energy - 0.28);
    pet.meters.fun = Math.max(0, pet.meters.fun - 0.32);
    pet.meters.clean = Math.max(0, pet.meters.clean - 0.24);
    saveState();
    renderAll();
  }
}, 1000);

// Idle chatter & visual yawning
setInterval(() => {
  if (document.visibilityState !== 'visible' || isSleeping || isBathing) return;
  if (document.getElementById('modal-backdrop')!.classList.contains('open')) return;
  if (document.getElementById('egg-screen')!.classList.contains('open')) return;
  const pet = getActivePet();
  if (!pet) return;

  if (pet.meters.hunger <= 25) {
    say('Mmm... my tummy is grumbling for a snack! 🍓');
  } else if (pet.meters.energy <= 25) {
    tempMood = 'yawn';
    renderAll();
    setTimeout(() => {
      tempMood = null;
      renderAll();
    }, 1800);
    say('*big yawn* Maybe a cozy nap soon? 🌙');
  } else if (pet.meters.clean <= 25) {
    say('A bubble bath sounds super fun right now! 🫧');
  } else if (pet.meters.fun <= 25) {
    say('Wanna play a mini-game together? 🎮');
  } else if (Math.random() < 0.25) {
    tempMood = 'yawn';
    renderAll();
    setTimeout(() => {
      tempMood = null;
      renderAll();
    }, 1600);
    say('*cute little yawn* So cozy in here! ✨', 2600);
  } else {
    const idleLines = [
      'What a cozy room! 🏡',
      'Try mixing 2 snacks in the Kitchen! 🥣',
      'Tap the window to change the sky! 🌤️',
      "I wonder what I'll evolve into next? ✨",
      '*looks around curiously* 👀',
      'Tap me for giggles! 💕',
    ];
    say(idleLines[Math.floor(Math.random() * idleLines.length)], 3000);
  }
}, 11500);

// Bootstrap PWA: Service Worker + navigator.storage.persist() on first launch
pwa.registerServiceWorker();
if (!state.storagePersistRequested) {
  state.storagePersistRequested = true;
  saveState();
  void pwa.requestPersistentStorage();
} else {
  void pwa.requestPersistentStorage();
}

renderAll();
if (state.creatures.length === 0) {
  openEggScreen(false);
} else {
  const pet = getActivePet()!;
  say(`Welcome back! ${pet.name} missed you! 💕`);
}
