export type CreatureStage = 'baby' | 'kid' | 'teen' | 'adult';
export type EvolutionBranch = 'starter' | 'water' | 'forest' | 'fire' | 'cuddly' | 'rainbow';
export type StatKey = 'water' | 'forest' | 'fire' | 'cuddly';
export type SkyMode = 'day' | 'sunset' | 'night';
export type CreatureMood = 'happy' | 'sleepy' | 'grumpy' | 'dirty' | 'sleeping' | 'chomp' | 'yawn';

export type FoodId =
  | 'kelp_roll'
  | 'pearl_berry'
  | 'honey_apple'
  | 'clover_salad'
  | 'chili_puff'
  | 'magma_pretzel';

export type AccessoryId =
  | 'none'
  | 'sun_hat'
  | 'polka_bow'
  | 'sunglasses'
  | 'star_shades'
  | 'cozy_scarf'
  | 'rainbow_scarf'
  | 'sailor_cap'
  | 'flower_crown'
  | 'gold_crown';

export type RoomItemType = 'wall' | 'rug' | 'plant' | 'window';

export interface CreatureSvgSpec {
  bodyShape: 'round' | 'pear' | 'chubby' | 'sleek' | 'cloud' | 'dino' | 'cat' | 'jelly';
  color1: string;
  color2: string;
  bellyColor: string;
  cheekColor: string;
  eyeStyle: 'cute' | 'sparkle' | 'happy' | 'starry';
  mouthStyle: 'smile' | 'open_happy' | 'cat_w';
  ears:
    | 'bear'
    | 'cat'
    | 'fox'
    | 'bunny'
    | 'floppy'
    | 'leaf_ears'
    | 'fern'
    | 'fin_ears'
    | 'axolotl_gills'
    | 'antennae'
    | 'horn'
    | 'none';
  tail:
    | 'fin'
    | 'vine'
    | 'bushy'
    | 'flame'
    | 'twin_flame'
    | 'fluffy'
    | 'ribbon'
    | 'dino'
    | 'otter'
    | 'none';
  crest:
    | 'sprout'
    | 'flower'
    | 'bubble_crest'
    | 'flame_crest'
    | 'spikes'
    | 'shell'
    | 'pom_pom'
    | 'halo'
    | 'rainbow_arc'
    | 'tuft'
    | 'none';
  wings: 'butterfly' | 'flame_wing' | 'tiny_wing' | 'prism_wing' | 'leaf_cape' | 'none';
  pattern: 'spots' | 'stripes' | 'hearts' | 'stars' | 'sparkles' | 'bubbles' | 'scales' | 'freckles';
  sizeScale: number;
}

export interface CreatureSpecies {
  id: string;
  name: string;
  stage: CreatureStage;
  branch: EvolutionBranch;
  svg: CreatureSvgSpec;
  description: string;
  hint: string;
  unlockRule: string;
}

export interface EggDef {
  id: string;
  name: string;
  babyId: string;
  color1: string;
  color2: string;
  pattern: 'waves' | 'spots' | 'stars';
  accent: string;
}

export interface FoodDef {
  id: FoodId;
  name: string;
  desc: string;
  hunger: number;
  energy: number;
  fun: number;
  clean: number;
  gp: number;
  stat: StatKey;
  statAmt: number;
  color: string;
}

export interface TreatRecipe {
  id: string;
  ingredients: readonly [FoodId, FoodId];
  name: string;
  desc: string;
  badge: string;
  color1: string;
  color2: string;
  iconStyle: 'bento' | 'pie' | 'smoothie' | 'parfait' | 'pop' | 'tart' | 'wrap' | 'sundae';
  hunger: number;
  energy: number;
  fun: number;
  clean: number;
  gp: number;
  stats: Partial<Record<StatKey, number>>;
}

export interface AccessoryDef {
  id: AccessoryId;
  name: string;
  price: number;
  slot: 'hat' | 'eyes' | 'neck';
  desc: string;
}

export interface RoomItemDef {
  id: string;
  type: RoomItemType;
  name: string;
  price: number;
  swatch: string;
}

export interface PetMeters {
  hunger: number;
  energy: number;
  fun: number;
  clean: number;
}

export interface PetStats {
  water: number;
  forest: number;
  fire: number;
  cuddly: number;
  baths: number;
  naps: number;
  races: number;
  games: number;
}

export interface PetInstance {
  uid: string;
  name: string;
  speciesId: string;
  growth: number;
  accessory: AccessoryId;
  meters: PetMeters;
  stats: PetStats;
  createdAt: number;
}

export interface RoomConfig {
  wall: string;
  rug: string;
  plant: string;
  window: string;
}

export interface SaveDataV2 {
  version: 2;
  coins: number;
  soundOn: boolean;
  fastGrowth: boolean;
  skyMode: SkyMode;
  room: RoomConfig;
  ownedAccessories: AccessoryId[];
  ownedRoom: string[];
  discovered: string[];
  discoveredRecipes: string[];
  creatures: PetInstance[];
  activeCreatureId: string | null;
  bestRaceSec: number | null;
  storagePersistRequested: boolean;
  updatedAt: number;
}
