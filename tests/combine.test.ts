import { describe, expect, it } from 'vitest';
import { RECIPES } from '../src/data/recipes';
import { FOODS } from '../src/data/items';
import { CREATURES } from '../src/data/creatures';
import {
  applyTreatToPet,
  combineFoods,
  FALLBACK_TREAT,
  getRecipeById,
  makeRecipeKey,
  pickBranch,
  resolveNextSpecies,
} from '../src/gameplay/combine';
import type { FoodId, PetInstance } from '../src/types';

function makePet(overrides: Partial<PetInstance> = {}): PetInstance {
  return {
    uid: 'pet_test_1',
    name: 'Mochi',
    speciesId: 'baby_pebble',
    growth: 0,
    accessory: 'none',
    meters: { hunger: 50, energy: 60, fun: 70, clean: 80 },
    stats: { water: 0, forest: 0, fire: 0, cuddly: 0, baths: 0, naps: 0, races: 0, games: 0 },
    createdAt: 1700000000000,
    ...overrides,
  };
}

describe('RECIPES table & combine logic', () => {
  it('covers every unordered pair of the 6 base foods with unique IDs and keys', () => {
    const foodIds = FOODS.map((f) => f.id);
    expect(foodIds).toHaveLength(6);

    const expectedPairCount = (foodIds.length * (foodIds.length + 1)) / 2;
    expect(RECIPES).toHaveLength(expectedPairCount);

    const ids = new Set(RECIPES.map((r) => r.id));
    expect(ids.size).toBe(RECIPES.length);

    const keys = new Set(RECIPES.map((r) => makeRecipeKey(r.ingredients[0], r.ingredients[1])));
    expect(keys.size).toBe(expectedPairCount);

    for (const a of foodIds) {
      for (const b of foodIds) {
        const res = combineFoods(a, b);
        expect(res.recipe.id).not.toBe(FALLBACK_TREAT.id);
      }
    }
  });

  it('combines snacks order-independently (A + B === B + A)', () => {
    for (const recipe of RECIPES) {
      const [a, b] = recipe.ingredients;
      const forward = combineFoods(a, b);
      const reverse = combineFoods(b, a);
      expect(forward.recipe.id).toBe(recipe.id);
      expect(reverse.recipe.id).toBe(recipe.id);
      expect(getRecipeById(recipe.id)?.name).toBe(recipe.name);
    }
  });

  it('marks newly discovered recipes and recognizes already-discovered ones', () => {
    const first = combineFoods('kelp_roll', 'pearl_berry', []);
    expect(first.recipe.id).toBe('tidal_bento');
    expect(first.isNewDiscovery).toBe(true);

    const repeat = combineFoods('pearl_berry', 'kelp_roll', ['tidal_bento']);
    expect(repeat.recipe.id).toBe('tidal_bento');
    expect(repeat.isNewDiscovery).toBe(false);
  });

  it('returns the cozy fallback treat for unknown runtime ingredient IDs without throwing', () => {
    const res = combineFoods('unknown_a' as FoodId, 'unknown_b' as FoodId, []);
    expect(res.recipe.id).toBe(FALLBACK_TREAT.id);
    expect(res.isNewDiscovery).toBe(false);
  });

  it('applies treat nutrition (clamped to 100) and multi-stat boosts to a pet', () => {
    const pet = makePet({
      meters: { hunger: 80, energy: 95, fun: 92, clean: 96 },
    });
    const { recipe } = combineFoods('pearl_berry', 'magma_pretzel');
    expect(recipe.id).toBe('starlight_sundae');

    applyTreatToPet(pet, recipe);
    expect(pet.meters.hunger).toBe(100);
    expect(pet.meters.energy).toBe(100);
    expect(pet.meters.fun).toBe(100);
    expect(pet.meters.clean).toBe(100);
    expect(pet.stats.water).toBe(7);
    expect(pet.stats.forest).toBe(7);
    expect(pet.stats.fire).toBe(7);
    expect(pet.stats.cuddly).toBe(7);
  });
});

describe('CREATURES table & evolution branching', () => {
  it('defines at least 20 unique adult forms in CREATURES', () => {
    const adults = CREATURES.filter((c) => c.stage === 'adult');
    expect(adults.length).toBeGreaterThanOrEqual(20);
    expect(new Set(CREATURES.map((c) => c.id)).size).toBe(CREATURES.length);
  });

  it('selects dominant branch for focused care and rare rainbow for balanced care', () => {
    expect(pickBranch({ water: 40, forest: 5, fire: 0, cuddly: 5 }).primary).toBe('water');
    expect(pickBranch({ water: 5, forest: 45, fire: 5, cuddly: 5 }).primary).toBe('forest');
    expect(pickBranch({ water: 0, forest: 5, fire: 42, cuddly: 5 }).primary).toBe('fire');
    expect(pickBranch({ water: 0, forest: 0, fire: 0, cuddly: 35 }).primary).toBe('cuddly');
    expect(pickBranch({ water: 12, forest: 11, fire: 10, cuddly: 12 }).primary).toBe('rainbow');
  });

  it('evolves across stages and unlocks hybrid & rainbow adult forms', () => {
    const waterBaby = makePet({
      speciesId: 'baby_pebble',
      stats: { water: 30, forest: 0, fire: 0, cuddly: 2, baths: 0, naps: 0, races: 0, games: 0 },
    });
    expect(resolveNextSpecies(waterBaby)).toBe('kid_water');

    const waterForestTeen = makePet({
      speciesId: 'teen_water',
      stats: { water: 45, forest: 16, fire: 0, cuddly: 4, baths: 1, naps: 0, races: 0, games: 1 },
    });
    expect(resolveNextSpecies(waterForestTeen)).toBe('adult_kelpdrake');

    const rainbowTeen = makePet({
      speciesId: 'teen_rainbow',
      stats: { water: 15, forest: 14, fire: 14, cuddly: 16, baths: 1, naps: 1, races: 1, games: 2 },
    });
    expect(resolveNextSpecies(rainbowTeen)).toBe('adult_celestibloom');
  });
});
