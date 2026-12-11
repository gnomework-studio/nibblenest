import type {
  AccessoryId,
  PetInstance,
  RoomConfig,
  SaveDataV2,
  SkyMode,
} from '../types';
import { CREATURE_BY_ID } from '../data/creatures';
import { ACCESSORIES, ROOM_ITEMS } from '../data/items';
import { RECIPES } from '../data/recipes';

export const SAVE_STORAGE_KEY = 'pebblepals_save_v2';
export const LEGACY_SAVE_KEY_V1 = 'pebblepals_save_v1';
export const MAX_CREATURES = 6;

const VALID_ACCESSORIES = new Set<string>(ACCESSORIES.map((a) => a.id));
const VALID_ROOM_BY_TYPE: Record<keyof RoomConfig, Set<string>> = {
  wall: new Set(ROOM_ITEMS.filter((i) => i.type === 'wall').map((i) => i.id)),
  rug: new Set(ROOM_ITEMS.filter((i) => i.type === 'rug').map((i) => i.id)),
  plant: new Set(ROOM_ITEMS.filter((i) => i.type === 'plant').map((i) => i.id)),
  window: new Set(ROOM_ITEMS.filter((i) => i.type === 'window').map((i) => i.id)),
};
const VALID_ALL_ROOM = new Set<string>(ROOM_ITEMS.map((i) => i.id));
const VALID_RECIPES = new Set<string>(RECIPES.map((r) => r.id));
const VALID_SKIES = new Set<SkyMode>(['day', 'sunset', 'night']);

function clamp(n: unknown, min: number, max: number, fallback: number): number {
  if (typeof n !== 'number' || !Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function nonNegInt(n: unknown, fallback = 0): number {
  if (typeof n !== 'number' || !Number.isFinite(n)) return fallback;
  return Math.max(0, Math.floor(n));
}

export function createFreshSave(): SaveDataV2 {
  return {
    version: 2,
    coins: 40,
    soundOn: true,
    fastGrowth: false,
    skyMode: 'day',
    room: {
      wall: 'wall-cream',
      rug: 'rug-cream',
      plant: 'plant-fern',
      window: 'win-cottage',
    },
    ownedAccessories: ['none'],
    ownedRoom: ['wall-cream', 'rug-cream', 'plant-fern', 'win-cottage'],
    discovered: [],
    discoveredRecipes: [],
    creatures: [],
    activeCreatureId: null,
    bestRaceSec: null,
    storagePersistRequested: false,
    updatedAt: Date.now(),
  };
}

function migratePet(raw: unknown, idx: number): PetInstance | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const speciesId =
    typeof obj.speciesId === 'string' && CREATURE_BY_ID[obj.speciesId]
      ? obj.speciesId
      : 'baby_pebble';

  const rawName = typeof obj.name === 'string' ? obj.name.trim().slice(0, 16) : '';
  const name = rawName || 'Pebble';
  const uid =
    typeof obj.uid === 'string' && obj.uid.trim().length > 0
      ? obj.uid
      : `pet_migrated_${idx + 1}`;

  const accessory: AccessoryId =
    typeof obj.accessory === 'string' && VALID_ACCESSORIES.has(obj.accessory)
      ? (obj.accessory as AccessoryId)
      : 'none';

  const m =
    obj.meters && typeof obj.meters === 'object' ? (obj.meters as Record<string, unknown>) : {};
  const s =
    obj.stats && typeof obj.stats === 'object' ? (obj.stats as Record<string, unknown>) : {};

  return {
    uid,
    name,
    speciesId,
    growth: nonNegInt(obj.growth, 0),
    accessory,
    meters: {
      hunger: clamp(m.hunger, 0, 100, 85),
      energy: clamp(m.energy, 0, 100, 90),
      fun: clamp(m.fun, 0, 100, 85),
      clean: clamp(m.clean, 0, 100, 90),
    },
    stats: {
      water: nonNegInt(s.water, 0),
      forest: nonNegInt(s.forest, 0),
      fire: nonNegInt(s.fire, 0),
      cuddly: nonNegInt(s.cuddly, 0),
      baths: nonNegInt(s.baths, 0),
      naps: nonNegInt(s.naps, 0),
      races: nonNegInt(s.races, 0),
      games: nonNegInt(s.games, 0),
    },
    createdAt:
      typeof obj.createdAt === 'number' && Number.isFinite(obj.createdAt)
        ? obj.createdAt
        : Date.now(),
  };
}

/**
 * Gracefully migrates any v1 (single-file) or partial/corrupt save snapshot
 * into the v2 schema without losing creatures, coins, accessories, decor, or discoveries.
 */
export function migrateSave(raw: unknown): SaveDataV2 {
  const base = createFreshSave();
  if (!raw || typeof raw !== 'object') {
    return base;
  }
  const obj = raw as Record<string, unknown>;

  const rawRoom =
    obj.room && typeof obj.room === 'object' ? (obj.room as Record<string, unknown>) : {};

  const room: RoomConfig = {
    wall:
      typeof rawRoom.wall === 'string' && VALID_ROOM_BY_TYPE.wall.has(rawRoom.wall)
        ? rawRoom.wall
        : base.room.wall,
    rug:
      typeof rawRoom.rug === 'string' && VALID_ROOM_BY_TYPE.rug.has(rawRoom.rug)
        ? rawRoom.rug
        : base.room.rug,
    plant:
      typeof rawRoom.plant === 'string' && VALID_ROOM_BY_TYPE.plant.has(rawRoom.plant)
        ? rawRoom.plant
        : base.room.plant,
    window:
      typeof rawRoom.window === 'string' && VALID_ROOM_BY_TYPE.window.has(rawRoom.window)
        ? rawRoom.window
        : base.room.window,
  };

  const strArray = (v: unknown): string[] =>
    Array.isArray(v)
      ? Array.from(new Set(v.filter((x): x is string => typeof x === 'string')))
      : [];

  const ownedAccessories = Array.from(
    new Set<AccessoryId>([
      'none',
      ...strArray(obj.ownedAccessories).filter((a): a is AccessoryId => VALID_ACCESSORIES.has(a)),
    ]),
  );

  const ownedRoom = Array.from(
    new Set<string>([
      ...base.ownedRoom,
      room.wall,
      room.rug,
      room.plant,
      room.window,
      ...strArray(obj.ownedRoom).filter((r) => VALID_ALL_ROOM.has(r)),
    ]),
  );

  const rawCreatures = Array.isArray(obj.creatures) ? obj.creatures : [];
  const creatures: PetInstance[] = [];
  const seenUids = new Set<string>();
  for (let i = 0; i < rawCreatures.length && creatures.length < MAX_CREATURES; i++) {
    const pet = migratePet(rawCreatures[i], i);
    if (pet && !seenUids.has(pet.uid)) {
      seenUids.add(pet.uid);
      creatures.push(pet);
    }
  }

  // Ensure every owned creature's current species is also recorded in discovered
  const discovered = Array.from(
    new Set<string>([
      ...strArray(obj.discovered).filter((id) => Boolean(CREATURE_BY_ID[id])),
      ...creatures.map((c) => c.speciesId),
    ]),
  );

  const discoveredRecipes = strArray(obj.discoveredRecipes).filter((id) => VALID_RECIPES.has(id));

  const activeCreatureId =
    typeof obj.activeCreatureId === 'string' && creatures.some((c) => c.uid === obj.activeCreatureId)
      ? obj.activeCreatureId
      : creatures[0]?.uid ?? null;

  const skyMode: SkyMode =
    typeof obj.skyMode === 'string' && VALID_SKIES.has(obj.skyMode as SkyMode)
      ? (obj.skyMode as SkyMode)
      : 'day';

  const bestRaceSec =
    typeof obj.bestRaceSec === 'number' && Number.isFinite(obj.bestRaceSec) && obj.bestRaceSec > 0
      ? obj.bestRaceSec
      : null;

  return {
    version: 2,
    coins: nonNegInt(obj.coins, base.coins),
    soundOn: typeof obj.soundOn === 'boolean' ? obj.soundOn : true,
    fastGrowth: Boolean(obj.fastGrowth),
    skyMode,
    room,
    ownedAccessories,
    ownedRoom,
    discovered,
    discoveredRecipes,
    creatures,
    activeCreatureId,
    bestRaceSec,
    storagePersistRequested: Boolean(obj.storagePersistRequested),
    updatedAt:
      typeof obj.updatedAt === 'number' && Number.isFinite(obj.updatedAt)
        ? obj.updatedAt
        : Date.now(),
  };
}

export class SaveManager {
  private storage: Storage | undefined;

  constructor(storage?: Storage) {
    this.storage = storage ?? globalThis.localStorage;
  }

  hasSave(): boolean {
    try {
      return Boolean(
        this.storage?.getItem(SAVE_STORAGE_KEY) || this.storage?.getItem(LEGACY_SAVE_KEY_V1),
      );
    } catch {
      return false;
    }
  }

  load(): SaveDataV2 {
    try {
      const rawV2 = this.storage?.getItem(SAVE_STORAGE_KEY);
      if (rawV2) {
        return migrateSave(JSON.parse(rawV2));
      }
      const rawV1 = this.storage?.getItem(LEGACY_SAVE_KEY_V1);
      if (rawV1) {
        const migrated = migrateSave(JSON.parse(rawV1));
        this.save(migrated);
        return migrated;
      }
      return createFreshSave();
    } catch {
      return createFreshSave();
    }
  }

  save(data: SaveDataV2): void {
    try {
      const payload: SaveDataV2 = { ...data, version: 2, updatedAt: Date.now() };
      this.storage?.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Gracefully ignore storage restrictions
    }
  }

  clear(): void {
    try {
      this.storage?.removeItem(SAVE_STORAGE_KEY);
      this.storage?.removeItem(LEGACY_SAVE_KEY_V1);
    } catch {
      // Ignore
    }
  }
}
