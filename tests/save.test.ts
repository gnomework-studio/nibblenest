import { describe, expect, it } from 'vitest';
import {
  createFreshSave,
  LEGACY_SAVE_KEY_V1,
  MAX_CREATURES,
  migrateSave,
  SAVE_STORAGE_KEY,
  SaveManager,
} from '../src/core/SaveManager';

class MemoryStorage implements Storage {
  private map = new Map<string, string>();
  get length(): number {
    return this.map.size;
  }
  clear(): void {
    this.map.clear();
  }
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  key(index: number): string | null {
    return Array.from(this.map.keys())[index] ?? null;
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

describe('Save migration (migrateSave & SaveManager)', () => {
  it('creates a valid fresh v2 save', () => {
    const fresh = createFreshSave();
    expect(fresh.version).toBe(2);
    expect(fresh.coins).toBe(40);
    expect(fresh.creatures).toEqual([]);
    expect(fresh.discoveredRecipes).toEqual([]);
    expect(fresh.storagePersistRequested).toBe(false);
  });

  it('migrates a legacy v1 single-file save to v2 without losing progress', () => {
    const legacyV1 = {
      version: 1,
      coins: 125,
      soundOn: false,
      fastGrowth: true,
      skyMode: 'sunset',
      room: {
        wall: 'wall-lagoon',
        rug: 'rug-rainbow',
        plant: 'plant-lantern',
        window: 'win-porthole',
      },
      ownedAccessories: ['none', 'gold_crown'],
      ownedRoom: ['wall-cream', 'wall-lagoon', 'rug-rainbow'],
      discovered: ['baby_pebble', 'kid_water', 'kid_water'],
      creatures: [
        {
          uid: 'pet_101',
          name: 'Mochi',
          speciesId: 'adult_coralfin',
          growth: 0,
          accessory: 'gold_crown',
          meters: { hunger: 72, energy: 88, fun: 95, clean: 64 },
          stats: { water: 55, forest: 4, fire: 2, cuddly: 12, baths: 3, naps: 1, races: 0, games: 4 },
          createdAt: 1700001234,
        },
      ],
      activeCreatureId: 'pet_101',
      bestRaceSec: 8.42,
    };

    const migrated = migrateSave(legacyV1);
    expect(migrated.version).toBe(2);
    expect(migrated.coins).toBe(125);
    expect(migrated.soundOn).toBe(false);
    expect(migrated.fastGrowth).toBe(true);
    expect(migrated.skyMode).toBe('sunset');
    expect(migrated.room.wall).toBe('wall-lagoon');
    expect(migrated.room.window).toBe('win-porthole');
    // Equipped room items are guaranteed to be in ownedRoom
    expect(migrated.ownedRoom).toContain('win-porthole');
    expect(migrated.ownedRoom).toContain('plant-lantern');
    expect(migrated.ownedAccessories).toEqual(['none', 'gold_crown']);
    // Deduplicated discovered + automatically includes owned creature species
    expect(migrated.discovered).toEqual(['baby_pebble', 'kid_water', 'adult_coralfin']);
    expect(migrated.discoveredRecipes).toEqual([]);
    expect(migrated.creatures).toHaveLength(1);
    expect(migrated.creatures[0].name).toBe('Mochi');
    expect(migrated.activeCreatureId).toBe('pet_101');
    expect(migrated.bestRaceSec).toBe(8.42);
  });

  it('sanitizes corrupt, partial, invalid, and out-of-bounds save payloads safely', () => {
    expect(migrateSave(null).version).toBe(2);
    expect(migrateSave('corrupt').coins).toBe(40);

    const messy = migrateSave({
      coins: -999,
      skyMode: 'lava_storm',
      room: { wall: 'invalid_wall', rug: 123 },
      ownedAccessories: ['fake_hat', 'sun_hat', 'sun_hat'],
      discovered: ['baby_pebble', 'ghost_creature'],
      discoveredRecipes: ['tidal_bento', 'not_a_recipe', 'tidal_bento'],
      bestRaceSec: -5,
      creatures: Array.from({ length: 10 }, (_, i) => ({
        uid: `p_${i}`,
        name: i === 0 ? '   ' : `Pal${i}`,
        speciesId: i === 0 ? 'nonexistent_species' : 'baby_sprout',
        growth: -20,
        accessory: 'laser_eyes',
        meters: { hunger: 999, energy: -40, fun: Number.NaN, clean: 55 },
        stats: { water: -5, forest: 10.9 },
      })),
      activeCreatureId: 'missing_uid',
    });

    expect(messy.coins).toBe(0);
    expect(messy.skyMode).toBe('day');
    expect(messy.room.wall).toBe('wall-cream');
    expect(messy.ownedAccessories).toEqual(['none', 'sun_hat']);
    expect(messy.discoveredRecipes).toEqual(['tidal_bento']);
    expect(messy.bestRaceSec).toBeNull();
    expect(messy.creatures).toHaveLength(MAX_CREATURES);
    expect(messy.creatures[0].name).toBe('Pebble');
    expect(messy.creatures[0].speciesId).toBe('baby_pebble');
    expect(messy.creatures[0].accessory).toBe('none');
    expect(messy.creatures[0].meters).toEqual({ hunger: 100, energy: 0, fun: 85, clean: 55 });
    expect(messy.creatures[0].stats.water).toBe(0);
    expect(messy.creatures[0].stats.forest).toBe(10);
    expect(messy.activeCreatureId).toBe('p_0');
  });

  it('SaveManager automatically upgrades stored v1 saves into v2 and round-trips cleanly', () => {
    const storage = new MemoryStorage();
    storage.setItem(
      LEGACY_SAVE_KEY_V1,
      JSON.stringify({
        version: 1,
        coins: 88,
        creatures: [{ uid: 'old_1', name: 'Pip', speciesId: 'baby_cloud' }],
        activeCreatureId: 'old_1',
      }),
    );

    const mgr = new SaveManager(storage);
    expect(mgr.hasSave()).toBe(true);

    const loaded = mgr.load();
    expect(loaded.version).toBe(2);
    expect(loaded.coins).toBe(88);
    expect(loaded.creatures[0].name).toBe('Pip');
    expect(storage.getItem(SAVE_STORAGE_KEY)).not.toBeNull();

    loaded.discoveredRecipes.push('meadow_pie');
    mgr.save(loaded);
    expect(mgr.load().discoveredRecipes).toEqual(['meadow_pie']);

    mgr.clear();
    expect(mgr.hasSave()).toBe(false);
  });
});
