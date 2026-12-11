import type {
  AccessoryId,
  CreatureMood,
  CreatureSpecies,
  EggDef,
  FoodId,
  SkyMode,
  TreatRecipe,
} from '../types';

let svgUidCounter = 0;

export interface CreatureRenderOpts {
  mood?: CreatureMood;
  accessory?: AccessoryId;
  size?: number;
}

export function renderCreatureSVG(species: CreatureSpecies, opts: CreatureRenderOpts = {}): string {
  const uid = 'c' + ++svgUidCounter;
  const s = species.svg;
  const mood = opts.mood ?? 'happy';
  const acc = opts.accessory ?? 'none';
  const size = opts.size ?? 200;
  const scale = s.sizeScale || 1;
  const isRainbow = s.color1 === 'rainbow';

  const gradDef = isRainbow
    ? `<linearGradient id="${uid}-body" x1="0%" y1="0%" x2="100%" y2="100%">
         <stop offset="0%" stop-color="#FF9EBB"/>
         <stop offset="28%" stop-color="#FFE082"/>
         <stop offset="56%" stop-color="#8CE9B5"/>
         <stop offset="80%" stop-color="#89D2FF"/>
         <stop offset="100%" stop-color="#CFA8FF"/>
       </linearGradient>`
    : `<linearGradient id="${uid}-body" x1="20%" y1="5%" x2="80%" y2="95%">
         <stop offset="0%" stop-color="${s.color2}"/>
         <stop offset="55%" stop-color="${s.color1}"/>
         <stop offset="100%" stop-color="${s.color1}"/>
       </linearGradient>`;

  const accentFill = isRainbow ? '#9FE5FF' : s.color2;
  const mainFill = isRainbow ? '#FF9EBB' : s.color1;

  let tailSvg = '';
  if (s.tail === 'fin') {
    tailSvg = `<g class="tail-wag"><path d="M136 132 Q168 122 178 104 Q172 128 184 146 Q158 148 134 140 Z" fill="${accentFill}" stroke="#4A3728" stroke-width="3.5" stroke-linejoin="round"/></g>`;
  } else if (s.tail === 'vine') {
    tailSvg = `<g class="tail-wag"><path d="M136 136 Q165 136 170 112" fill="none" stroke="#3FA36C" stroke-width="6" stroke-linecap="round"/><path d="M170 112 Q162 94 179 94 Q186 108 170 112 Z" fill="#6BCB9B" stroke="#4A3728" stroke-width="2.5"/></g>`;
  } else if (s.tail === 'bushy') {
    tailSvg = `<g class="tail-wag"><path d="M135 138 Q174 134 176 98 Q162 88 150 100 Q156 120 132 128 Z" fill="${accentFill}" stroke="#4A3728" stroke-width="3.5" stroke-linejoin="round"/></g>`;
  } else if (s.tail === 'flame') {
    tailSvg = `<g class="tail-wag"><path d="M136 135 Q168 132 174 96 Q162 108 158 92 Q144 114 134 125 Z" fill="#FF6B42" stroke="#4A3728" stroke-width="3" stroke-linejoin="round"/><path d="M148 128 Q164 122 166 105 Q155 114 148 128 Z" fill="#FFE066"/></g>`;
  } else if (s.tail === 'twin_flame') {
    tailSvg = `<g class="tail-wag"><path d="M134 132 Q168 118 174 88 Q154 98 144 118 Z" fill="#FF785A" stroke="#4A3728" stroke-width="3"/><path d="M136 142 Q176 146 182 116 Q162 124 142 134 Z" fill="#FFD166" stroke="#4A3728" stroke-width="3"/></g>`;
  } else if (s.tail === 'fluffy') {
    tailSvg = `<g class="tail-wag"><circle cx="148" cy="134" r="16" fill="${s.bellyColor}" stroke="#4A3728" stroke-width="3.2"/><circle cx="158" cy="126" r="11" fill="${s.bellyColor}"/></g>`;
  } else if (s.tail === 'ribbon') {
    tailSvg = `<g class="tail-wag"><path d="M134 136 Q166 146 174 116 Q180 96 164 90" fill="none" stroke="url(#${uid}-body)" stroke-width="11" stroke-linecap="round"/><path d="M134 136 Q166 146 174 116 Q180 96 164 90" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-dasharray="4 6" stroke-linecap="round"/></g>`;
  } else if (s.tail === 'dino') {
    tailSvg = `<g class="tail-wag"><path d="M132 126 Q168 134 180 120 Q168 152 132 146 Z" fill="${mainFill}" stroke="#4A3728" stroke-width="3.5" stroke-linejoin="round"/></g>`;
  } else if (s.tail === 'otter') {
    tailSvg = `<g class="tail-wag"><path d="M134 134 Q170 144 178 132 Q166 154 130 146 Z" fill="${mainFill}" stroke="#4A3728" stroke-width="3.5"/></g>`;
  }

  let wingsSvg = '';
  if (s.wings === 'butterfly') {
    wingsSvg = `<g class="wing-flap">
      <ellipse cx="42" cy="96" rx="24" ry="18" transform="rotate(-24 42 96)" fill="${accentFill}" stroke="#4A3728" stroke-width="3"/>
      <ellipse cx="158" cy="96" rx="24" ry="18" transform="rotate(24 158 96)" fill="${accentFill}" stroke="#4A3728" stroke-width="3"/>
      <ellipse cx="48" cy="122" rx="16" ry="13" transform="rotate(18 48 122)" fill="${mainFill}" stroke="#4A3728" stroke-width="3"/>
      <ellipse cx="152" cy="122" rx="16" ry="13" transform="rotate(-18 152 122)" fill="${mainFill}" stroke="#4A3728" stroke-width="3"/>
    </g>`;
  } else if (s.wings === 'flame_wing') {
    wingsSvg = `<g class="wing-flap">
      <path d="M56 108 Q18 76 34 62 Q44 76 58 84 Q34 102 56 118 Z" fill="#FFAA4D" stroke="#4A3728" stroke-width="3" stroke-linejoin="round"/>
      <path d="M144 108 Q182 76 166 62 Q156 76 142 84 Q166 102 144 118 Z" fill="#FFAA4D" stroke="#4A3728" stroke-width="3" stroke-linejoin="round"/>
    </g>`;
  } else if (s.wings === 'tiny_wing') {
    wingsSvg = `<g class="wing-flap">
      <ellipse cx="48" cy="108" rx="15" ry="9" transform="rotate(-28 48 108)" fill="#FFFFFF" stroke="#4A3728" stroke-width="2.8"/>
      <ellipse cx="152" cy="108" rx="15" ry="9" transform="rotate(28 152 108)" fill="#FFFFFF" stroke="#4A3728" stroke-width="2.8"/>
    </g>`;
  } else if (s.wings === 'prism_wing') {
    wingsSvg = `<g class="wing-flap">
      <path d="M56 112 Q16 74 36 58 Q58 76 62 98 Z" fill="url(#${uid}-body)" stroke="#4A3728" stroke-width="3" stroke-linejoin="round"/>
      <path d="M144 112 Q184 74 164 58 Q142 76 138 98 Z" fill="url(#${uid}-body)" stroke="#4A3728" stroke-width="3" stroke-linejoin="round"/>
    </g>`;
  } else if (s.wings === 'leaf_cape') {
    wingsSvg = `<path d="M46 112 Q38 142 62 146 L138 146 Q162 142 154 112 Z" fill="#4BA865" stroke="#4A3728" stroke-width="3"/>`;
  }

  let earsSvg = '';
  if (s.ears === 'bear') {
    earsSvg = `
      <circle cx="64" cy="62" r="15" fill="${mainFill}" stroke="#4A3728" stroke-width="3.5"/>
      <circle cx="64" cy="63" r="8" fill="${s.bellyColor}"/>
      <circle cx="136" cy="62" r="15" fill="${mainFill}" stroke="#4A3728" stroke-width="3.5"/>
      <circle cx="136" cy="63" r="8" fill="${s.bellyColor}"/>`;
  } else if (s.ears === 'cat') {
    earsSvg = `
      <polygon points="56,74 64,42 84,64" fill="${mainFill}" stroke="#4A3728" stroke-width="3.5" stroke-linejoin="round"/>
      <polygon points="62,68 66,50 77,63" fill="${s.cheekColor}" opacity="0.6"/>
      <polygon points="144,74 136,42 116,64" fill="${mainFill}" stroke="#4A3728" stroke-width="3.5" stroke-linejoin="round"/>
      <polygon points="138,68 134,50 123,63" fill="${s.cheekColor}" opacity="0.6"/>`;
  } else if (s.ears === 'fox') {
    earsSvg = `
      <polygon points="54,76 52,32 86,62" fill="${mainFill}" stroke="#4A3728" stroke-width="3.5" stroke-linejoin="round"/>
      <polygon points="60,68 58,44 78,61" fill="${s.bellyColor}"/>
      <polygon points="146,76 148,32 114,62" fill="${mainFill}" stroke="#4A3728" stroke-width="3.5" stroke-linejoin="round"/>
      <polygon points="140,68 142,44 122,61" fill="${s.bellyColor}"/>`;
  } else if (s.ears === 'bunny') {
    earsSvg = `
      <ellipse cx="76" cy="40" rx="11" ry="28" transform="rotate(-12 76 40)" fill="${mainFill}" stroke="#4A3728" stroke-width="3.5"/>
      <ellipse cx="76" cy="42" rx="5.5" ry="18" transform="rotate(-12 76 42)" fill="${s.cheekColor}" opacity="0.55"/>
      <ellipse cx="124" cy="40" rx="11" ry="28" transform="rotate(12 124 40)" fill="${mainFill}" stroke="#4A3728" stroke-width="3.5"/>
      <ellipse cx="124" cy="42" rx="5.5" ry="18" transform="rotate(12 124 42)" fill="${s.cheekColor}" opacity="0.55"/>`;
  } else if (s.ears === 'floppy') {
    earsSvg = `
      <ellipse cx="52" cy="96" rx="12" ry="24" transform="rotate(24 52 96)" fill="${accentFill}" stroke="#4A3728" stroke-width="3.5"/>
      <ellipse cx="148" cy="96" rx="12" ry="24" transform="rotate(-24 148 96)" fill="${accentFill}" stroke="#4A3728" stroke-width="3.5"/>`;
  } else if (s.ears === 'leaf_ears') {
    earsSvg = `
      <path d="M62 66 Q38 42 54 34 Q72 44 74 62 Z" fill="#52C47B" stroke="#4A3728" stroke-width="3"/>
      <path d="M138 66 Q162 42 146 34 Q128 44 126 62 Z" fill="#52C47B" stroke="#4A3728" stroke-width="3"/>`;
  } else if (s.ears === 'fern') {
    earsSvg = `
      <path d="M68 62 Q48 24 68 20 Q84 36 80 60 Z" fill="#52C47B" stroke="#4A3728" stroke-width="3"/>
      <path d="M132 62 Q152 24 132 20 Q116 36 120 60 Z" fill="#52C47B" stroke="#4A3728" stroke-width="3"/>`;
  } else if (s.ears === 'fin_ears') {
    earsSvg = `
      <path d="M56 82 Q30 70 38 56 Q56 60 66 72 Z" fill="${accentFill}" stroke="#4A3728" stroke-width="3"/>
      <path d="M144 82 Q170 70 162 56 Q144 60 134 72 Z" fill="${accentFill}" stroke="#4A3728" stroke-width="3"/>`;
  } else if (s.ears === 'axolotl_gills') {
    earsSvg = `
      <g stroke="#4A3728" stroke-width="2.5" fill="#FF8AC2">
        <ellipse cx="44" cy="76" rx="14" ry="5.5" transform="rotate(-22 44 76)"/>
        <ellipse cx="40" cy="90" rx="14" ry="5.5" transform="rotate(-4 40 90)"/>
        <ellipse cx="46" cy="104" rx="13" ry="5" transform="rotate(18 46 104)"/>
        <ellipse cx="156" cy="76" rx="14" ry="5.5" transform="rotate(22 156 76)"/>
        <ellipse cx="160" cy="90" rx="14" ry="5.5" transform="rotate(4 160 90)"/>
        <ellipse cx="154" cy="104" rx="13" ry="5" transform="rotate(-18 154 104)"/>
      </g>`;
  } else if (s.ears === 'antennae') {
    earsSvg = `
      <path d="M84 62 Q74 36 62 36" fill="none" stroke="#4A3728" stroke-width="3.2" stroke-linecap="round"/>
      <circle cx="62" cy="36" r="6" fill="#FFE066" stroke="#4A3728" stroke-width="2.5"/>
      <path d="M116 62 Q126 36 138 36" fill="none" stroke="#4A3728" stroke-width="3.2" stroke-linecap="round"/>
      <circle cx="138" cy="36" r="6" fill="#FFE066" stroke="#4A3728" stroke-width="2.5"/>`;
  } else if (s.ears === 'horn') {
    earsSvg = `
      <polygon points="56,74 62,48 80,66" fill="#FFE3F1" stroke="#4A3728" stroke-width="3" stroke-linejoin="round"/>
      <polygon points="144,74 138,48 120,66" fill="#FFE3F1" stroke="#4A3728" stroke-width="3" stroke-linejoin="round"/>
      <polygon points="100,24 91,62 109,62" fill="#FFE680" stroke="#4A3728" stroke-width="3" stroke-linejoin="round"/>`;
  }

  let bodySvg = '';
  if (s.bodyShape === 'cloud') {
    bodySvg = `<path d="M62 146 C42 146 38 124 48 112 C42 94 56 76 74 76 C82 58 118 58 126 76 C144 76 158 94 152 112 C162 124 158 146 138 146 Z" fill="url(#${uid}-body)" stroke="#4A3728" stroke-width="4" stroke-linejoin="round"/>`;
  } else if (s.bodyShape === 'pear') {
    bodySvg = `<path d="M100 56 C126 56 142 78 146 106 C150 134 134 152 100 152 C66 152 50 134 54 106 C58 78 74 56 100 56 Z" fill="url(#${uid}-body)" stroke="#4A3728" stroke-width="4"/>`;
  } else if (s.bodyShape === 'chubby') {
    bodySvg = `<ellipse cx="100" cy="108" rx="52" ry="46" fill="url(#${uid}-body)" stroke="#4A3728" stroke-width="4"/>`;
  } else if (s.bodyShape === 'sleek' || s.bodyShape === 'dino' || s.bodyShape === 'cat') {
    bodySvg = `<path d="M100 58 C128 58 144 80 142 110 C140 138 124 150 100 150 C76 150 60 138 58 110 C56 80 72 58 100 58 Z" fill="url(#${uid}-body)" stroke="#4A3728" stroke-width="4"/>`;
  } else if (s.bodyShape === 'jelly') {
    bodySvg = `<path d="M52 116 C52 72 72 56 100 56 C128 56 148 72 148 116 C148 136 136 146 126 140 C118 148 108 148 100 141 C92 148 82 148 74 140 C64 146 52 136 52 116 Z" fill="url(#${uid}-body)" stroke="#4A3728" stroke-width="4" stroke-linejoin="round"/>`;
  } else {
    bodySvg = `<ellipse cx="100" cy="108" rx="48" ry="44" fill="url(#${uid}-body)" stroke="#4A3728" stroke-width="4"/>`;
  }

  const feetSvg =
    s.bodyShape === 'jelly'
      ? ''
      : `<ellipse cx="78" cy="150" rx="14" ry="8" fill="${mainFill}" stroke="#4A3728" stroke-width="3.5"/>
         <ellipse cx="122" cy="150" rx="14" ry="8" fill="${mainFill}" stroke="#4A3728" stroke-width="3.5"/>`;

  const bellySvg = `<ellipse cx="100" cy="124" rx="28" ry="20" fill="${s.bellyColor}" opacity="0.92"/>`;

  let patternSvg = '';
  if (s.pattern === 'spots') {
    patternSvg = `<circle cx="66" cy="96" r="5" fill="${accentFill}" opacity="0.65"/><circle cx="134" cy="94" r="6" fill="${accentFill}" opacity="0.65"/><circle cx="128" cy="124" r="4.5" fill="${accentFill}" opacity="0.6"/>`;
  } else if (s.pattern === 'stripes') {
    patternSvg = `<path d="M59 94 Q68 98 63 105" stroke="#B83E1D" stroke-width="4" fill="none" stroke-linecap="round" opacity="0.45"/><path d="M141 94 Q132 98 137 105" stroke="#B83E1D" stroke-width="4" fill="none" stroke-linecap="round" opacity="0.45"/><path d="M94 64 L100 72 L106 64" stroke="#B83E1D" stroke-width="3.5" fill="none" stroke-linecap="round" opacity="0.45"/>`;
  } else if (s.pattern === 'hearts') {
    patternSvg = `<path d="M100 129 C94 123 90 120 90 117 C90 114 93 112 96 114 C98 115 99 116 100 118 C101 116 102 115 104 114 C107 112 110 114 110 117 C110 120 106 123 100 129 Z" fill="${s.cheekColor}" opacity="0.65"/>`;
  } else if (s.pattern === 'stars' || s.pattern === 'sparkles') {
    patternSvg = `<text x="63" y="88" font-size="11" fill="#FFF9C4">✦</text><text x="129" y="86" font-size="10" fill="#FFF9C4">✦</text><text x="95" y="131" font-size="11" fill="#FFD166">★</text>`;
  } else if (s.pattern === 'bubbles') {
    patternSvg = `<circle cx="67" cy="118" r="5" fill="#FFF" opacity="0.55"/><circle cx="132" cy="116" r="4" fill="#FFF" opacity="0.55"/><circle cx="126" cy="84" r="3.5" fill="#FFF" opacity="0.55"/>`;
  } else if (s.pattern === 'scales') {
    patternSvg = `<path d="M88 126 Q94 132 100 126 Q106 132 112 126" fill="none" stroke="${mainFill}" stroke-width="2.5" opacity="0.55"/>`;
  } else if (s.pattern === 'freckles') {
    patternSvg = `<circle cx="72" cy="108" r="1.7" fill="#9C5A3C" opacity="0.5"/><circle cx="76" cy="111" r="1.7" fill="#9C5A3C" opacity="0.5"/><circle cx="128" cy="108" r="1.7" fill="#9C5A3C" opacity="0.5"/><circle cx="124" cy="111" r="1.7" fill="#9C5A3C" opacity="0.5"/>`;
  }

  let crestSvg = '';
  if (s.crest === 'sprout') {
    crestSvg = `<path d="M100 60 Q98 44 100 38" stroke="#3FA36C" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M100 44 Q84 32 82 44 Q90 52 100 44 Z" fill="#6BCB9B" stroke="#4A3728" stroke-width="2.5"/><path d="M100 42 Q116 28 118 42 Q110 50 100 42 Z" fill="#4FB583" stroke="#4A3728" stroke-width="2.5"/>`;
  } else if (s.crest === 'flower') {
    crestSvg = `<g transform="translate(100 54)">
      <circle cx="-10" cy="-3" r="7" fill="#FFF" stroke="#4A3728" stroke-width="2.2"/>
      <circle cx="10" cy="-3" r="7" fill="#FFF" stroke="#4A3728" stroke-width="2.2"/>
      <circle cx="0" cy="-11" r="7" fill="#FFF" stroke="#4A3728" stroke-width="2.2"/>
      <circle cx="-6" cy="6" r="7" fill="#FFF" stroke="#4A3728" stroke-width="2.2"/>
      <circle cx="6" cy="6" r="7" fill="#FFF" stroke="#4A3728" stroke-width="2.2"/>
      <circle cx="0" cy="-1" r="6.5" fill="#FFD166" stroke="#4A3728" stroke-width="2.2"/>
    </g>`;
  } else if (s.crest === 'bubble_crest') {
    crestSvg = `<circle cx="94" cy="52" r="8" fill="#B5F2FF" stroke="#4A3728" stroke-width="2.5"/><circle cx="108" cy="48" r="6" fill="#E3FAFF" stroke="#4A3728" stroke-width="2.5"/><circle cx="92" cy="50" r="2.2" fill="#FFF"/>`;
  } else if (s.crest === 'flame_crest') {
    crestSvg = `<path d="M88 60 Q92 34 100 44 Q108 26 112 58 Z" fill="#FF6B42" stroke="#4A3728" stroke-width="2.8" stroke-linejoin="round"/><path d="M95 57 Q101 40 106 57 Z" fill="#FFE066"/>`;
  } else if (s.crest === 'spikes') {
    crestSvg = `<polygon points="84,60 92,42 98,58" fill="#FFD166" stroke="#4A3728" stroke-width="2.5" stroke-linejoin="round"/><polygon points="96,58 104,38 112,58" fill="#FF8C42" stroke="#4A3728" stroke-width="2.5" stroke-linejoin="round"/>`;
  } else if (s.crest === 'shell') {
    crestSvg = `<path d="M88 58 Q100 36 112 58 Z" fill="#FFE4F2" stroke="#4A3728" stroke-width="2.8"/><line x1="100" y1="44" x2="100" y2="57" stroke="#E08FB6" stroke-width="2"/>`;
  } else if (s.crest === 'pom_pom') {
    crestSvg = `<circle cx="100" cy="52" r="10" fill="${s.bellyColor}" stroke="#4A3728" stroke-width="2.8"/><circle cx="91" cy="55" r="7" fill="${s.bellyColor}"/><circle cx="109" cy="55" r="7" fill="${s.bellyColor}"/>`;
  } else if (s.crest === 'halo') {
    crestSvg = `<ellipse cx="100" cy="38" rx="22" ry="6" fill="none" stroke="#FFD84D" stroke-width="4.5"/><ellipse cx="100" cy="38" rx="22" ry="6" fill="none" stroke="#FFF9C4" stroke-width="1.5"/>`;
  } else if (s.crest === 'rainbow_arc') {
    crestSvg = `<path d="M74 52 A26 26 0 0 1 126 52" fill="none" stroke="#FF85A1" stroke-width="5" stroke-linecap="round"/><path d="M79 52 A21 21 0 0 1 121 52" fill="none" stroke="#FFD166" stroke-width="4.5" stroke-linecap="round"/><path d="M84 52 A16 16 0 0 1 116 52" fill="none" stroke="#6CE0B3" stroke-width="4" stroke-linecap="round"/>`;
  } else if (s.crest === 'tuft') {
    crestSvg = `<path d="M94 60 Q98 44 106 54 Q108 46 110 60" fill="${accentFill}" stroke="#4A3728" stroke-width="2.8" stroke-linecap="round"/>`;
  }

  let eyesSvg = '';
  if (mood === 'sleeping') {
    eyesSvg = `<g class="eye-group no-blink" stroke="#4A3728" stroke-width="3.6" fill="none" stroke-linecap="round">
      <path d="M75 96 Q82 103 89 96"/>
      <path d="M111 96 Q118 103 125 96"/>
    </g>`;
  } else if (mood === 'yawn') {
    eyesSvg = `<g class="eye-group no-blink" stroke="#4A3728" stroke-width="3.5" fill="none" stroke-linecap="round">
      <path d="M75 97 Q82 91 89 97"/>
      <path d="M111 97 Q118 91 125 97"/>
    </g>`;
  } else if (mood === 'sleepy') {
    eyesSvg = `<g class="eye-group" fill="#4A3728">
      <circle cx="82" cy="97" r="6"/><circle cx="118" cy="97" r="6"/>
      <rect x="74" y="88" width="16" height="8" rx="3" fill="${mainFill}"/>
      <rect x="110" y="88" width="16" height="8" rx="3" fill="${mainFill}"/>
      <line x1="74" y1="96" x2="90" y2="96" stroke="#4A3728" stroke-width="2.8" stroke-linecap="round"/>
      <line x1="110" y1="96" x2="126" y2="96" stroke="#4A3728" stroke-width="2.8" stroke-linecap="round"/>
    </g>`;
  } else if (mood === 'grumpy') {
    eyesSvg = `<g class="eye-group" fill="#4A3728">
      <circle cx="82" cy="98" r="6.2"/><circle cx="118" cy="98" r="6.2"/>
      <circle cx="84" cy="96" r="2" fill="#FFF"/><circle cx="120" cy="96" r="2" fill="#FFF"/>
      <line x1="74" y1="88" x2="89" y2="92" stroke="#4A3728" stroke-width="3.2" stroke-linecap="round"/>
      <line x1="126" y1="88" x2="111" y2="92" stroke="#4A3728" stroke-width="3.2" stroke-linecap="round"/>
    </g>`;
  } else if (s.eyeStyle === 'starry') {
    eyesSvg = `<g class="eye-group"><g class="eye-look">
      <circle cx="82" cy="96" r="7.5" fill="#4A3728"/><circle cx="118" cy="96" r="7.5" fill="#4A3728"/>
      <text x="77.5" y="100" font-size="9.5" fill="#FFF7A8">★</text>
      <text x="113.5" y="100" font-size="9.5" fill="#FFF7A8">★</text>
    </g></g>`;
  } else if (s.eyeStyle === 'sparkle') {
    eyesSvg = `<g class="eye-group"><g class="eye-look">
      <circle cx="82" cy="96" r="7.5" fill="#4A3728"/><circle cx="118" cy="96" r="7.5" fill="#4A3728"/>
      <circle cx="84.5" cy="93.5" r="2.8" fill="#FFF"/><circle cx="120.5" cy="93.5" r="2.8" fill="#FFF"/>
      <circle cx="79.5" cy="99" r="1.4" fill="#FFF"/><circle cx="115.5" cy="99" r="1.4" fill="#FFF"/>
    </g></g>`;
  } else {
    eyesSvg = `<g class="eye-group"><g class="eye-look">
      <circle cx="82" cy="96" r="6.8" fill="#4A3728"/><circle cx="118" cy="96" r="6.8" fill="#4A3728"/>
      <circle cx="84" cy="94" r="2.4" fill="#FFF"/><circle cx="120" cy="94" r="2.4" fill="#FFF"/>
    </g></g>`;
  }

  const cheeksSvg = `
    <ellipse cx="68" cy="106" rx="7.5" ry="4.5" fill="${s.cheekColor}" opacity="0.55"/>
    <ellipse cx="132" cy="106" rx="7.5" ry="4.5" fill="${s.cheekColor}" opacity="0.55"/>`;

  let mouthSvg = '';
  if (mood === 'sleeping') {
    mouthSvg = `<circle cx="100" cy="108" r="3.8" fill="#FF85A1" stroke="#4A3728" stroke-width="2.4"/>`;
  } else if (mood === 'yawn') {
    mouthSvg = `<ellipse cx="100" cy="110" rx="7.5" ry="9" fill="#FF758F" stroke="#4A3728" stroke-width="2.8"/>`;
  } else if (mood === 'grumpy') {
    mouthSvg = `<path d="M92 111 Q100 105 108 111" fill="none" stroke="#4A3728" stroke-width="3.2" stroke-linecap="round"/>`;
  } else if (mood === 'chomp') {
    mouthSvg = `<ellipse cx="100" cy="109" rx="7" ry="6" fill="#FF6F88" stroke="#4A3728" stroke-width="2.8"/>`;
  } else if (s.mouthStyle === 'cat_w') {
    mouthSvg = `<path d="M90 106 Q95 112 100 107 Q105 112 110 106" fill="none" stroke="#4A3728" stroke-width="3.2" stroke-linecap="round"/>`;
  } else if (s.mouthStyle === 'open_happy') {
    mouthSvg = `<path d="M91 105 Q100 119 109 105 Z" fill="#FF758F" stroke="#4A3728" stroke-width="2.8" stroke-linejoin="round"/>`;
  } else {
    mouthSvg = `<path d="M92 106 Q100 114 108 106" fill="none" stroke="#4A3728" stroke-width="3.4" stroke-linecap="round"/>`;
  }

  const dirtySvg =
    mood === 'dirty'
      ? `<g opacity="0.72">
           <circle cx="62" cy="128" r="5" fill="#B59B82"/><circle cx="136" cy="126" r="6" fill="#B59B82"/>
           <circle cx="128" cy="74" r="4" fill="#B59B82"/>
         </g>`
      : '';

  let accSvg = '';
  if (acc === 'sun_hat') {
    accSvg = `<g transform="translate(100 56)">
      <ellipse cx="0" cy="4" rx="40" ry="10" fill="#F8D678" stroke="#4A3728" stroke-width="3"/>
      <path d="M-22 3 C-22 -18 22 -18 22 3 Z" fill="#F8D678" stroke="#4A3728" stroke-width="3"/>
      <path d="M-21 1 Q0 7 21 1" fill="none" stroke="#FF7B89" stroke-width="5"/>
    </g>`;
  } else if (acc === 'polka_bow') {
    accSvg = `<g transform="translate(124 62) rotate(14)">
      <path d="M0 0 L-18 -11 L-15 11 Z" fill="#FF6E9C" stroke="#4A3728" stroke-width="2.8" stroke-linejoin="round"/>
      <path d="M0 0 L18 -11 L15 11 Z" fill="#FF6E9C" stroke="#4A3728" stroke-width="2.8" stroke-linejoin="round"/>
      <circle cx="0" cy="0" r="5.5" fill="#FF94B6" stroke="#4A3728" stroke-width="2.5"/>
      <circle cx="-10" cy="-2" r="2" fill="#FFF"/><circle cx="10" cy="2" r="2" fill="#FFF"/>
    </g>`;
  } else if (acc === 'sunglasses') {
    accSvg = `<g>
      <rect x="65" y="87" width="30" height="18" rx="7" fill="#3B324A" stroke="#4A3728" stroke-width="3"/>
      <rect x="105" y="87" width="30" height="18" rx="7" fill="#3B324A" stroke="#4A3728" stroke-width="3"/>
      <line x1="95" y1="94" x2="105" y2="94" stroke="#4A3728" stroke-width="3.5"/>
      <line x1="71" y1="92" x2="79" y2="92" stroke="#FFF" stroke-width="2.5" stroke-linecap="round" opacity="0.65"/>
      <line x1="111" y1="92" x2="119" y2="92" stroke="#FFF" stroke-width="2.5" stroke-linecap="round" opacity="0.65"/>
    </g>`;
  } else if (acc === 'star_shades') {
    accSvg = `<g>
      <polygon points="80,82 84,91 94,91 86,97 89,106 80,101 71,106 74,97 66,91 76,91" fill="#FFD166" stroke="#4A3728" stroke-width="2.6" stroke-linejoin="round"/>
      <polygon points="120,82 124,91 134,91 126,97 129,106 120,101 111,106 114,97 106,91 116,91" fill="#FFD166" stroke="#4A3728" stroke-width="2.6" stroke-linejoin="round"/>
      <line x1="93" y1="93" x2="107" y2="93" stroke="#4A3728" stroke-width="3"/>
    </g>`;
  } else if (acc === 'cozy_scarf') {
    accSvg = `<g>
      <path d="M62 122 Q100 135 138 122 Q140 133 134 136 Q100 148 66 136 Q60 133 62 122 Z" fill="#FF758F" stroke="#4A3728" stroke-width="3"/>
      <rect x="112" y="131" width="14" height="22" rx="5" fill="#FF758F" stroke="#4A3728" stroke-width="3"/>
      <line x1="114" y1="145" x2="124" y2="145" stroke="#FFE066" stroke-width="3"/>
    </g>`;
  } else if (acc === 'rainbow_scarf') {
    accSvg = `<g>
      <path d="M62 122 Q100 135 138 122 Q140 133 134 136 Q100 148 66 136 Q60 133 62 122 Z" fill="#72C6FF" stroke="#4A3728" stroke-width="3"/>
      <path d="M70 128 Q100 138 130 128" fill="none" stroke="#FFE066" stroke-width="4"/>
      <path d="M74 133 Q100 142 126 133" fill="none" stroke="#FF85A1" stroke-width="3.5"/>
      <rect x="112" y="131" width="14" height="22" rx="5" fill="#6CE0B3" stroke="#4A3728" stroke-width="3"/>
    </g>`;
  } else if (acc === 'sailor_cap') {
    accSvg = `<g transform="translate(100 54)">
      <path d="M-24 4 C-22 -14 22 -14 24 4 Z" fill="#FFFFFF" stroke="#4A3728" stroke-width="3"/>
      <rect x="-26" y="0" width="52" height="9" rx="4.5" fill="#4BA3F2" stroke="#4A3728" stroke-width="2.8"/>
      <circle cx="0" cy="-4" r="3.5" fill="#FFD166"/>
    </g>`;
  } else if (acc === 'flower_crown') {
    accSvg = `<g transform="translate(100 60)">
      <path d="M-32 4 Q0 -4 32 4" fill="none" stroke="#52C47B" stroke-width="6" stroke-linecap="round"/>
      <circle cx="-22" cy="1" r="7" fill="#FF92B4" stroke="#4A3728" stroke-width="2"/><circle cx="-22" cy="1" r="2.6" fill="#FFE066"/>
      <circle cx="0" cy="-3" r="8" fill="#FFFFFF" stroke="#4A3728" stroke-width="2"/><circle cx="0" cy="-3" r="3" fill="#FFD166"/>
      <circle cx="22" cy="1" r="7" fill="#92D4FF" stroke="#4A3728" stroke-width="2"/><circle cx="22" cy="1" r="2.6" fill="#FFE066"/>
    </g>`;
  } else if (acc === 'gold_crown') {
    accSvg = `<g transform="translate(100 54)">
      <polygon points="-24,6 -28,-14 -10,-2 0,-18 10,-2 28,-14 24,6" fill="#FFD449" stroke="#4A3728" stroke-width="3" stroke-linejoin="round"/>
      <circle cx="0" cy="-4" r="3.5" fill="#FF6B8B"/>
      <circle cx="-14" cy="0" r="2.5" fill="#5EB4FF"/>
      <circle cx="14" cy="0" r="2.5" fill="#59C992"/>
    </g>`;
  }

  const armsSvg =
    s.bodyShape === 'jelly'
      ? ''
      : `<ellipse cx="56" cy="120" rx="10" ry="7" transform="rotate(-24 56 120)" fill="${mainFill}" stroke="#4A3728" stroke-width="3.2"/>
         <ellipse cx="144" cy="120" rx="10" ry="7" transform="rotate(24 144 120)" fill="${mainFill}" stroke="#4A3728" stroke-width="3.2"/>`;

  return `<svg viewBox="0 0 200 185" width="${size}" height="${size}" aria-hidden="true">
    <defs>${gradDef}</defs>
    <ellipse cx="100" cy="162" rx="${46 * scale}" ry="11" fill="rgba(96, 63, 36, 0.14)"/>
    <g transform="translate(100 154) scale(${scale}) translate(-100 -154)">
      ${wingsSvg}
      ${tailSvg}
      ${feetSvg}
      ${earsSvg}
      ${bodySvg}
      ${bellySvg}
      ${patternSvg}
      ${armsSvg}
      ${crestSvg}
      ${cheeksSvg}
      ${eyesSvg}
      ${mouthSvg}
      ${dirtySvg}
      ${accSvg}
    </g>
  </svg>`;
}

export function renderEggSVG(egg: EggDef, cracks = 0, size = 104): string {
  let pat = '';
  if (egg.pattern === 'waves') {
    pat = `<path d="M26 74 Q40 64 54 74 T82 74" fill="none" stroke="${egg.accent}" stroke-width="7" stroke-linecap="round" opacity="0.85"/>
           <path d="M30 92 Q44 82 58 92 T80 92" fill="none" stroke="${egg.accent}" stroke-width="6" stroke-linecap="round" opacity="0.7"/>`;
  } else if (egg.pattern === 'spots') {
    pat = `<circle cx="40" cy="60" r="9" fill="${egg.accent}" opacity="0.85"/>
           <circle cx="69" cy="74" r="11" fill="${egg.accent}" opacity="0.8"/>
           <circle cx="46" cy="92" r="7.5" fill="${egg.accent}" opacity="0.8"/>`;
  } else {
    pat = `<text x="34" y="66" font-size="18" fill="${egg.accent}">★</text>
           <text x="58" y="86" font-size="22" fill="${egg.accent}">★</text>
           <text x="38" y="98" font-size="13" fill="#FFF">✦</text>`;
  }
  let crackSvg = '';
  if (cracks >= 1) crackSvg += `<path d="M54 44 L48 56 L58 62" fill="none" stroke="#4A3728" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`;
  if (cracks >= 2) crackSvg += `<path d="M58 62 L66 72 L55 80" fill="none" stroke="#4A3728" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`;
  if (cracks >= 3) crackSvg += `<path d="M48 56 L35 64 L40 74" fill="none" stroke="#4A3728" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`;
  if (cracks >= 4) crackSvg += `<path d="M66 72 L78 68" fill="none" stroke="#4A3728" stroke-width="3.4" stroke-linecap="round"/><circle cx="56" cy="66" r="16" fill="#FFF9C4" opacity="0.45"/>`;

  return `<svg viewBox="0 0 110 128" width="${size}" height="${Math.round(size * 1.15)}">
    <defs>
      <linearGradient id="egg-${egg.id}-${size}" x1="20%" y1="10%" x2="80%" y2="90%">
        <stop offset="0%" stop-color="${egg.color2}"/>
        <stop offset="100%" stop-color="${egg.color1}"/>
      </linearGradient>
    </defs>
    <ellipse cx="55" cy="116" rx="28" ry="7" fill="rgba(96, 63, 36, 0.14)"/>
    <path d="M55 14 C78 14 92 52 90 82 C88 104 74 114 55 114 C36 114 22 104 20 82 C18 52 32 14 55 14 Z" fill="url(#egg-${egg.id}-${size})" stroke="#4A3728" stroke-width="4"/>
    ${pat}
    <ellipse cx="42" cy="40" rx="6" ry="12" transform="rotate(-18 42 40)" fill="#FFFFFF" opacity="0.45"/>
    ${crackSvg}
  </svg>`;
}

export function renderFoodSVG(foodId: FoodId, size = 44): string {
  const map: Record<FoodId, string> = {
    kelp_roll: `<svg viewBox="0 0 64 64" width="${size}" height="${size}"><rect x="10" y="20" width="44" height="26" rx="12" fill="#2E9E75" stroke="#4A3728" stroke-width="3"/><circle cx="32" cy="33" r="10" fill="#FFF7E6" stroke="#4A3728" stroke-width="2.5"/><circle cx="32" cy="33" r="5" fill="#FF8566"/></svg>`,
    pearl_berry: `<svg viewBox="0 0 64 64" width="${size}" height="${size}"><circle cx="32" cy="36" r="17" fill="#5CC8F5" stroke="#4A3728" stroke-width="3"/><circle cx="26" cy="30" r="4.5" fill="#FFFFFF" opacity="0.8"/><path d="M32 19 Q24 10 18 16 Q24 22 32 19 Z" fill="#59C992" stroke="#4A3728" stroke-width="2.5"/><path d="M32 19 Q40 10 46 16 Q40 22 32 19 Z" fill="#46B07B" stroke="#4A3728" stroke-width="2.5"/></svg>`,
    honey_apple: `<svg viewBox="0 0 64 64" width="${size}" height="${size}"><path d="M32 22 C20 18 12 28 14 40 C16 52 26 56 32 52 C38 56 48 52 50 40 C52 28 44 18 32 22 Z" fill="#FF6B6B" stroke="#4A3728" stroke-width="3"/><path d="M32 22 L34 12" stroke="#6B4423" stroke-width="3.5" stroke-linecap="round"/><path d="M34 15 Q44 10 46 18 Q38 22 34 15 Z" fill="#6BCB77" stroke="#4A3728" stroke-width="2.2"/><ellipse cx="23" cy="32" rx="3.5" ry="6" transform="rotate(-15 23 32)" fill="#FFF" opacity="0.5"/></svg>`,
    clover_salad: `<svg viewBox="0 0 64 64" width="${size}" height="${size}"><path d="M12 34 Q32 58 52 34 Z" fill="#FFE0A3" stroke="#4A3728" stroke-width="3"/><circle cx="24" cy="28" r="9" fill="#6BCB77" stroke="#4A3728" stroke-width="2.5"/><circle cx="38" cy="26" r="10" fill="#52B788" stroke="#4A3728" stroke-width="2.5"/><circle cx="32" cy="32" r="5" fill="#FF758F"/></svg>`,
    chili_puff: `<svg viewBox="0 0 64 64" width="${size}" height="${size}"><path d="M18 46 C18 28 32 18 48 20 C48 36 38 50 18 46 Z" fill="#FF6347" stroke="#4A3728" stroke-width="3" stroke-linejoin="round"/><path d="M46 20 Q52 14 54 18" stroke="#52B788" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="34" cy="30" r="3" fill="#FFE066"/></svg>`,
    magma_pretzel: `<svg viewBox="0 0 64 64" width="${size}" height="${size}"><path d="M18 38 C12 22 28 14 32 28 C36 14 52 22 46 38 C42 48 22 48 18 38 Z" fill="none" stroke="#D97B38" stroke-width="9" stroke-linecap="round"/><path d="M18 38 C12 22 28 14 32 28 C36 14 52 22 46 38 C42 48 22 48 18 38 Z" fill="none" stroke="#F7B267" stroke-width="4" stroke-linecap="round"/><circle cx="24" cy="26" r="2" fill="#FFF"/><circle cx="40" cy="26" r="2" fill="#FFF"/><circle cx="32" cy="42" r="2" fill="#FFF"/></svg>`,
  };
  return map[foodId];
}

export function renderTreatSVG(recipe: TreatRecipe, size = 50): string {
  const { color1, color2, iconStyle } = recipe;
  if (iconStyle === 'sundae' || iconStyle === 'parfait') {
    return `<svg viewBox="0 0 64 64" width="${size}" height="${size}">
      <path d="M18 34 L46 34 L40 54 L24 54 Z" fill="#FFF4E0" stroke="#4A3728" stroke-width="3" stroke-linejoin="round"/>
      <circle cx="26" cy="28" r="10" fill="${color1}" stroke="#4A3728" stroke-width="2.6"/>
      <circle cx="38" cy="28" r="10" fill="${color2}" stroke="#4A3728" stroke-width="2.6"/>
      <circle cx="32" cy="18" r="9" fill="#FFFDF8" stroke="#4A3728" stroke-width="2.6"/>
      <text x="27" y="21" font-size="11" fill="#FFD166">★</text>
    </svg>`;
  }
  if (iconStyle === 'smoothie') {
    return `<svg viewBox="0 0 64 64" width="${size}" height="${size}">
      <line x1="36" y1="10" x2="32" y2="24" stroke="#FF758F" stroke-width="4" stroke-linecap="round"/>
      <path d="M18 22 L46 22 L42 54 L22 54 Z" fill="${color1}" stroke="#4A3728" stroke-width="3" stroke-linejoin="round"/>
      <path d="M20 34 Q32 40 44 34 L42 54 L22 54 Z" fill="${color2}" opacity="0.85"/>
      <ellipse cx="32" cy="22" rx="14" ry="4.5" fill="#FFF" stroke="#4A3728" stroke-width="2.5"/>
    </svg>`;
  }
  if (iconStyle === 'pie' || iconStyle === 'tart') {
    return `<svg viewBox="0 0 64 64" width="${size}" height="${size}">
      <ellipse cx="32" cy="38" rx="22" ry="13" fill="#F2BE74" stroke="#4A3728" stroke-width="3"/>
      <ellipse cx="32" cy="34" rx="17" ry="9" fill="${color1}" stroke="#4A3728" stroke-width="2.5"/>
      <path d="M20 33 L44 33 M26 27 L38 41" stroke="${color2}" stroke-width="3.5" stroke-linecap="round"/>
    </svg>`;
  }
  if (iconStyle === 'pop') {
    return `<svg viewBox="0 0 64 64" width="${size}" height="${size}">
      <line x1="32" y1="38" x2="32" y2="56" stroke="#C99B6B" stroke-width="5" stroke-linecap="round"/>
      <circle cx="32" cy="26" r="16" fill="${color1}" stroke="#4A3728" stroke-width="3"/>
      <path d="M22 26 Q32 16 42 26 Q32 36 22 26 Z" fill="${color2}"/>
      <circle cx="26" cy="20" r="3" fill="#FFF" opacity="0.7"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 64 64" width="${size}" height="${size}">
    <rect x="10" y="18" width="44" height="32" rx="12" fill="#FFF3D9" stroke="#4A3728" stroke-width="3"/>
    <circle cx="24" cy="34" r="9" fill="${color1}" stroke="#4A3728" stroke-width="2.4"/>
    <circle cx="40" cy="34" r="9" fill="${color2}" stroke="#4A3728" stroke-width="2.4"/>
    <text x="28" y="29" font-size="11" fill="#FFD166">✦</text>
  </svg>`;
}

export function renderWindowSVG(winStyle: string, skyMode: SkyMode): string {
  let skyBg = '#8FD8FF';
  let skyArt = `<circle cx="64" cy="34" r="13" fill="#FFE066"/><ellipse cx="32" cy="48" rx="16" ry="8" fill="#FFF" opacity="0.9"/><ellipse cx="42" cy="46" rx="11" ry="7" fill="#FFF" opacity="0.9"/>`;
  if (skyMode === 'sunset') {
    skyBg = '#FFB58A';
    skyArt = `<rect x="0" y="54" width="96" height="54" fill="#FFD384" opacity="0.65"/><circle cx="48" cy="54" r="14" fill="#FF7E6B"/><ellipse cx="28" cy="32" rx="14" ry="6" fill="#FFE8D6" opacity="0.8"/>`;
  } else if (skyMode === 'night') {
    skyBg = '#2D366E';
    skyArt = `<path d="M62 24 A13 13 0 1 0 74 42 A10 10 0 1 1 62 24 Z" fill="#FFF2A6"/><circle cx="26" cy="28" r="2" fill="#FFF"/><circle cx="38" cy="44" r="1.8" fill="#FFE680"/><circle cx="24" cy="60" r="1.6" fill="#FFF"/><circle cx="68" cy="64" r="2" fill="#FFF"/>`;
  }

  if (winStyle === 'win-porthole') {
    return `<svg viewBox="0 0 96 96" width="88" height="88">
      <defs><clipPath id="clip-port"><circle cx="48" cy="48" r="36"/></clipPath></defs>
      <circle cx="48" cy="48" r="42" fill="#E3A869" stroke="#8C592B" stroke-width="4"/>
      <g clip-path="url(#clip-port)"><rect width="96" height="96" fill="${skyBg}"/>${skyArt}</g>
      <circle cx="48" cy="48" r="36" fill="none" stroke="#FFF3DF" stroke-width="4"/>
      <circle cx="48" cy="10" r="2.5" fill="#8C592B"/><circle cx="48" cy="86" r="2.5" fill="#8C592B"/>
      <circle cx="10" cy="48" r="2.5" fill="#8C592B"/><circle cx="86" cy="48" r="2.5" fill="#8C592B"/>
    </svg>`;
  }
  if (winStyle === 'win-arch') {
    return `<svg viewBox="0 0 96 108" width="88" height="98">
      <defs><clipPath id="clip-arch"><path d="M12 100 L12 48 A36 36 0 0 1 84 48 L84 100 Z"/></clipPath></defs>
      <g clip-path="url(#clip-arch)"><rect width="96" height="108" fill="${skyBg}"/>${skyArt}</g>
      <path d="M12 100 L12 48 A36 36 0 0 1 84 48 L84 100 Z" fill="none" stroke="#FFF6EA" stroke-width="7"/>
      <path d="M12 100 L12 48 A36 36 0 0 1 84 48 L84 100 Z" fill="none" stroke="#C49A6C" stroke-width="2.5"/>
      <line x1="48" y1="14" x2="48" y2="100" stroke="#FFF6EA" stroke-width="4"/>
      <line x1="12" y1="58" x2="84" y2="58" stroke="#FFF6EA" stroke-width="4"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 96 104" width="88" height="96">
    <defs><clipPath id="clip-cot"><rect x="10" y="10" width="76" height="82" rx="12"/></clipPath></defs>
    <g clip-path="url(#clip-cot)"><rect width="96" height="104" fill="${skyBg}"/>${skyArt}</g>
    <rect x="10" y="10" width="76" height="82" rx="12" fill="none" stroke="#FFF7EB" stroke-width="7"/>
    <rect x="10" y="10" width="76" height="82" rx="12" fill="none" stroke="#CCA77E" stroke-width="2.5"/>
    <line x1="48" y1="12" x2="48" y2="90" stroke="#FFF7EB" stroke-width="4.5"/>
    <line x1="12" y1="52" x2="84" y2="52" stroke="#FFF7EB" stroke-width="4.5"/>
    <rect x="4" y="88" width="88" height="10" rx="5" fill="#F2D7B6" stroke="#C49A6C" stroke-width="2"/>
  </svg>`;
}

export function renderRugSVG(rugId: string): string {
  if (rugId === 'rug-daisy') {
    return `<svg viewBox="0 0 270 78" width="250" height="72">
      <ellipse cx="135" cy="40" rx="126" ry="32" fill="#9CE3A8" stroke="#6AC27C" stroke-width="4"/>
      <ellipse cx="135" cy="40" rx="102" ry="23" fill="#B8F0C0" stroke="#FFFFFF" stroke-width="3" stroke-dasharray="10 8"/>
      <circle cx="52" cy="40" r="8" fill="#FFF"/><circle cx="52" cy="40" r="3.5" fill="#FFD166"/>
      <circle cx="218" cy="40" r="8" fill="#FFF"/><circle cx="218" cy="40" r="3.5" fill="#FFD166"/>
    </svg>`;
  }
  if (rugId === 'rug-star') {
    return `<svg viewBox="0 0 270 78" width="250" height="72">
      <ellipse cx="135" cy="40" rx="126" ry="32" fill="#A6D8FF" stroke="#6EB4F0" stroke-width="4"/>
      <ellipse cx="135" cy="40" rx="104" ry="24" fill="#CBE8FF"/>
      <text x="42" y="45" font-size="16" fill="#FFE066">★</text>
      <text x="212" y="45" font-size="16" fill="#FFE066">★</text>
      <text x="128" y="64" font-size="13" fill="#FFF">✦</text>
    </svg>`;
  }
  if (rugId === 'rug-rainbow') {
    return `<svg viewBox="0 0 270 78" width="250" height="72">
      <ellipse cx="135" cy="40" rx="126" ry="32" fill="#FF9EBB"/>
      <ellipse cx="135" cy="40" rx="108" ry="27" fill="#FFE082"/>
      <ellipse cx="135" cy="40" rx="90" ry="22" fill="#8CE9B5"/>
      <ellipse cx="135" cy="40" rx="72" ry="17" fill="#89D2FF"/>
      <ellipse cx="135" cy="40" rx="54" ry="12" fill="#E3C8FF"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 270 78" width="250" height="72">
    <ellipse cx="135" cy="40" rx="124" ry="31" fill="#F8DDB4" stroke="#E0BA86" stroke-width="4"/>
    <ellipse cx="135" cy="40" rx="102" ry="23" fill="none" stroke="#FFF4E3" stroke-width="3" stroke-dasharray="10 7"/>
  </svg>`;
}

export function renderPlantSVG(plantId: string): string {
  if (plantId === 'plant-monstera') {
    return `<svg viewBox="0 0 92 112" width="84" height="102">
      <path d="M46 72 Q22 46 18 28 Q42 30 46 56 Z" fill="#3FA36C" stroke="#2B704A" stroke-width="2.5"/>
      <path d="M46 72 Q70 42 78 24 Q52 28 46 54 Z" fill="#52C47B" stroke="#2B704A" stroke-width="2.5"/>
      <path d="M46 72 Q46 34 48 16 Q60 36 46 66 Z" fill="#6AD692" stroke="#2B704A" stroke-width="2.5"/>
      <path d="M24 70 L68 70 L62 104 L30 104 Z" fill="#E58B65" stroke="#9C5133" stroke-width="3" stroke-linejoin="round"/>
      <rect x="20" y="64" width="52" height="10" rx="5" fill="#F29E79" stroke="#9C5133" stroke-width="2.5"/>
    </svg>`;
  }
  if (plantId === 'plant-flowers') {
    return `<svg viewBox="0 0 92 112" width="84" height="102">
      <line x1="34" y1="70" x2="30" y2="38" stroke="#4BA865" stroke-width="4"/>
      <line x1="48" y1="70" x2="48" y2="30" stroke="#4BA865" stroke-width="4"/>
      <line x1="60" y1="70" x2="64" y2="40" stroke="#4BA865" stroke-width="4"/>
      <circle cx="30" cy="34" r="10" fill="#FF85A1" stroke="#4A3728" stroke-width="2.2"/>
      <circle cx="48" cy="26" r="11" fill="#FFD166" stroke="#4A3728" stroke-width="2.2"/>
      <circle cx="64" cy="36" r="10" fill="#92D4FF" stroke="#4A3728" stroke-width="2.2"/>
      <path d="M22 68 L70 68 L64 104 L28 104 Z" fill="#E2B27A" stroke="#9C6E3B" stroke-width="3" stroke-linejoin="round"/>
    </svg>`;
  }
  if (plantId === 'plant-lantern') {
    return `<svg viewBox="0 0 92 112" width="84" height="102">
      <circle cx="46" cy="56" r="30" fill="#FFF2A8" opacity="0.35"/>
      <rect x="28" y="34" width="36" height="46" rx="12" fill="#FFF4B8" stroke="#9C6E3B" stroke-width="3.5"/>
      <circle cx="40" cy="52" r="4" fill="#FFE066"/><circle cx="53" cy="62" r="3.5" fill="#FFAE42"/>
      <path d="M36 34 Q46 18 56 34" fill="none" stroke="#9C6E3B" stroke-width="3.5"/>
      <rect x="24" y="80" width="44" height="24" rx="8" fill="#D9A875" stroke="#8C5D30" stroke-width="3"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 92 112" width="84" height="102">
    <path d="M46 72 Q28 50 26 38 Q42 42 46 62 Z" fill="#6BCB9B" stroke="#367A57" stroke-width="2.5"/>
    <path d="M46 72 Q64 46 68 34 Q52 40 46 62 Z" fill="#52B788" stroke="#367A57" stroke-width="2.5"/>
    <path d="M28 70 L64 70 L59 102 L33 102 Z" fill="#E89A74" stroke="#9C5A3C" stroke-width="3" stroke-linejoin="round"/>
    <rect x="24" y="65" width="44" height="9" rx="4.5" fill="#F5AF8C" stroke="#9C5A3C" stroke-width="2.5"/>
  </svg>`;
}
