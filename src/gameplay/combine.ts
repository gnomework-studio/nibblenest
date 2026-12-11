import type {
  CreatureStage,
  EvolutionBranch,
  FoodId,
  PetInstance,
  PetStats,
  StatKey,
  TreatRecipe,
} from '../types';
import { RECIPES } from '../data/recipes';
import { CREATURE_BY_ID } from '../data/creatures';

export const STAGE_THRESHOLDS: Record<Exclude<CreatureStage, 'adult'>, number> = {
  baby: 300,
  kid: 400,
  teen: 500,
};

/**
 * Canonical order-independent lookup key for any 2 ingredients.
 */
export function makeRecipeKey(a: FoodId, b: FoodId): string {
  return a <= b ? `${a}+${b}` : `${b}+${a}`;
}

const RECIPE_MAP: Map<string, TreatRecipe> = new Map(
  RECIPES.map((r) => [makeRecipeKey(r.ingredients[0], r.ingredients[1]), r]),
);

const RECIPE_BY_ID: Map<string, TreatRecipe> = new Map(RECIPES.map((r) => [r.id, r]));

export interface CombineResult {
  recipe: TreatRecipe;
  isNewDiscovery: boolean;
}

/**
 * Fallback treat used only if an unknown ingredient pair is ever passed at runtime.
 */
export const FALLBACK_TREAT: TreatRecipe = {
  id: 'cozy_snack_mix',
  ingredients: ['honey_apple', 'pearl_berry'],
  name: 'Cozy Snack Mix',
  desc: 'A cheerful surprise snack bowl!',
  badge: 'Cozy',
  color1: '#FFB84D',
  color2: '#FF9E80',
  iconStyle: 'bento',
  hunger: 38,
  energy: 10,
  fun: 10,
  clean: 4,
  gp: 22,
  stats: { cuddly: 10 },
};

export function getRecipeById(id: string): TreatRecipe | undefined {
  return RECIPE_BY_ID.get(id);
}

/**
 * Order-independent combine function for two base snacks.
 * Always succeeds (no failing/wasting ingredients for kids) and tracks whether
 * the resulting recipe is newly discovered.
 */
export function combineFoods(
  a: FoodId,
  b: FoodId,
  discoveredRecipes: readonly string[] = [],
): CombineResult {
  const recipe = RECIPE_MAP.get(makeRecipeKey(a, b)) ?? FALLBACK_TREAT;
  const isNewDiscovery =
    recipe.id !== FALLBACK_TREAT.id && !discoveredRecipes.includes(recipe.id);
  return { recipe, isNewDiscovery };
}

/**
 * Applies a combined TreatRecipe's nutrition and evolution stat boosts to a pet.
 */
export function applyTreatToPet(pet: PetInstance, recipe: TreatRecipe): void {
  pet.meters.hunger = Math.min(100, pet.meters.hunger + recipe.hunger);
  pet.meters.energy = Math.min(100, pet.meters.energy + recipe.energy);
  pet.meters.fun = Math.min(100, pet.meters.fun + recipe.fun);
  pet.meters.clean = Math.min(100, pet.meters.clean + recipe.clean);

  const keys: StatKey[] = ['water', 'forest', 'fire', 'cuddly'];
  for (const key of keys) {
    const delta = recipe.stats[key];
    if (typeof delta === 'number' && delta > 0) {
      pet.stats[key] = (pet.stats[key] || 0) + delta;
    }
  }
}

export interface BranchResult {
  primary: Exclude<EvolutionBranch, 'starter'>;
  secondary: StatKey;
  secondVal: number;
}

/**
 * Determines evolution branch from hidden care stats.
 * Balanced care across all 4 stats unlocks the rare Rainbow branch!
 */
export function pickBranch(stats: Pick<PetStats, StatKey>): BranchResult {
  const entries: Array<[StatKey, number]> = [
    ['water', stats.water || 0],
    ['forest', stats.forest || 0],
    ['fire', stats.fire || 0],
    ['cuddly', stats.cuddly || 0],
  ];
  entries.sort((a, b) => b[1] - a[1]);

  const total = entries.reduce((sum, e) => sum + e[1], 0);
  const [topKey, topVal] = entries[0];
  const [, minVal] = entries[3];

  if (total >= 32 && minVal >= 5 && topVal - minVal <= Math.max(10, total * 0.16)) {
    return { primary: 'rainbow', secondary: topKey, secondVal: entries[1][1] };
  }
  if (total === 0) {
    return { primary: 'cuddly', secondary: 'forest', secondVal: 0 };
  }
  return { primary: topKey, secondary: entries[1][0], secondVal: entries[1][1] };
}

/**
 * Resolves the next stage species ID for a pet when it crosses its growth threshold.
 */
export function resolveNextSpecies(pet: PetInstance): string {
  const species = CREATURE_BY_ID[pet.speciesId];
  if (!species) return 'kid_cuddly';
  const { primary, secondary, secondVal } = pickBranch(pet.stats);

  if (species.stage === 'baby') return `kid_${primary}`;
  if (species.stage === 'kid') return `teen_${primary}`;

  if (species.stage === 'teen') {
    if (primary === 'water') {
      if (secondary === 'forest' && secondVal >= 10) return 'adult_kelpdrake';
      if (secondary === 'cuddly' && secondVal >= 10) return 'adult_pearlwhisk';
      if (secondary === 'fire' && secondVal >= 10) return 'adult_abyssglow';
      return (pet.stats.baths || 0) >= 3 || pet.meters.clean >= 96
        ? 'adult_tidepuff'
        : 'adult_coralfin';
    }
    if (primary === 'forest') {
      if (secondary === 'fire' && secondVal >= 10) return 'adult_fernhop';
      if (secondary === 'cuddly' && secondVal >= 10) return 'adult_bramblebark';
      if (secondary === 'water' && secondVal >= 10) return 'adult_petalwing';
      if (pet.meters.energy >= 85 && (pet.stats.naps || 0) >= 1) return 'adult_canopykit';
      return 'adult_mossbloom';
    }
    if (primary === 'fire') {
      if (secondary === 'cuddly' && secondVal >= 10) return 'adult_cinderfox';
      if (secondary === 'forest' && secondVal >= 10) return 'adult_volcanub';
      if (secondary === 'water' && secondVal >= 10) return 'adult_emberwing';
      if ((pet.stats.races || 0) >= 2) return 'adult_zipflare';
      return 'adult_blazepaw';
    }
    if (primary === 'cuddly') {
      if (secondary === 'forest' && secondVal >= 10) return 'adult_mochibun';
      if (secondary === 'fire' && secondVal >= 10) return 'adult_puddingpaw';
      if (secondary === 'water' && secondVal >= 10) return 'adult_starfluff';
      if ((pet.stats.games || 0) >= 3) return 'adult_snugglebug';
      return 'adult_cloudmuff';
    }
    // Rainbow adults (4 rare forms)
    if (secondary === 'water') return 'adult_aurorakit';
    if (secondary === 'forest' || secondary === 'fire') return 'adult_sunshower';
    if (secondary === 'cuddly') return 'adult_celestibloom';
    return 'adult_prismapuff';
  }
  return pet.speciesId;
}
