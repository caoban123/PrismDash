import { LUFFY } from './luffy';
import { ZENITSU } from './zenitsu';
import { TANJIRO } from './tanjiro';
import { NARUTO } from './naruto';
import { ZORO } from './zoro';
import { SAITAMA } from './saitama';
import { SUKUNA } from './sukuna';
import { ARMIN } from './armin';
import { JINWOO } from './jinwoo';
import { GOKU } from './goku';
import { LEVI } from './levi';
import { STEVE } from './steve';
import { MARIO } from './mario';
import { SASUKE } from './sasuke';
import { GOJO } from './gojo';

export const ULTIMATE_SHOWCASE = {
  gojo: { reach: GOJO.purple.reach, charge: GOJO.purple.charge },
  'plumber-hero': { reach: MARIO.shell.reach, radius: MARIO.shell.blast, charge: MARIO.shell.charge },
  'steve-miner': { reach: STEVE.tnt.reach, charge: STEVE.tnt.charge },
  vegeta: { reach: 78, radius: 3, charge: 0.65 },
  'dan-brawler': { reach: 9, radius: 4, charge: 0.32 },
  luffy: { reach: LUFFY.roc.reach, charge: LUFFY.roc.charge },
  'cyber-agent': { reach: 29, radius: 2, charge: 0.32 },
  zenitsu: { reach: ZENITSU.dragon.reach, charge: ZENITSU.dragon.charge },
  tanjiro: { reach: TANJIRO.dragon.reach, charge: TANJIRO.dragon.charge },
  naruto: { reach: NARUTO.wind.reach, charge: NARUTO.wind.charge },
  'shadow-ninja': { reach: 29, charge: 0.32 },
  zoro: { reach: ZORO.asura.reach, charge: ZORO.asura.charge },
  ichigo: { reach: 78, radius: 3, charge: 0.43 },
  sasuke: { reach: SASUKE.flame.reach, charge: 0 },
  'gold-knight': { reach: 76, radius: 2, charge: 0.42 },
  levi: { reach: LEVI.blitz.reach, charge: 0 },
  goku: { reach: GOKU.beam.reach, charge: GOKU.beam.charge },
  saitama: { reach: SAITAMA.serious.reach, charge: SAITAMA.serious.charge },
  sukuna: { reach: SUKUNA.fuga.reach, charge: SUKUNA.fuga.charge },
  eren: { reach: 9, height: 28, charge: 0.34 },
  armin: { reach: ARMIN.spear.reach, charge: ARMIN.spear.charge },
  jinwoo: { reach: JINWOO.authority.reach, charge: JINWOO.authority.charge },
  'prism-king': { reach: 78, charge: 0.42 },
} as const;

export type ShowcaseMaterial = 'void' | 'star' | 'embers' | 'meteor' | 'shards' | 'flash'
  | 'heat' | 'haki' | 'ion' | 'thunder' | 'sun' | 'wind' | 'steel' | 'jade' | 'ink'
  | 'indra' | 'gold' | 'cables' | 'genki' | 'pressure' | 'fuga' | 'rupture' | 'steam' | 'shadows' | 'prism'
  | 'rubber' | 'luffy-impact' | 'luffy-bounce' | 'luffy-gatling' | 'luffy-roc' | 'luffy-whip' | 'luffy-kaminari' | 'luffy-thunder'
  | 'tanjiro-wheel' | 'tanjiro-waltz' | 'tanjiro-water-dragon' | 'tanjiro-sun-dragon'
  | 'tanjiro-foam' | 'tanjiro-sunburst' | 'tanjiro-scorch' | 'tanjiro-mark'
  | 'naruto-clone' | 'naruto-massive' | 'naruto-smoke' | 'naruto-rasengan-burst'
  | 'naruto-wind' | 'naruto-vortex' | 'naruto-bomb' | 'naruto-bomb-blast' | 'naruto-fox'
  | 'zoro-cannon' | 'zoro-asura' | 'zoro-haki' | 'zoro-king'
  | 'saitama-combo' | 'saitama-serious' | 'saitama-serious-powered' | 'saitama-flip'
  | 'sukuna-sweep' | 'sukuna-world' | 'sukuna-arrow' | 'sukuna-hell-arrow'
  | 'sukuna-column' | 'sukuna-hell-column' | 'sukuna-scorch' | 'sukuna-shock'
  | 'armin-spear' | 'armin-spear-blast' | 'armin-sweep' | 'armin-steam'
  | 'jinwoo-daggers' | 'jinwoo-echo' | 'jinwoo-authority' | 'jinwoo-legion-beam'
  | 'goku-ki' | 'goku-kamehameha' | 'goku-instinct-beam' | 'goku-warp'
  | 'levi-spin' | 'levi-crescent'
  | 'steve-pickaxe' | 'steve-tnt' | 'steve-fuse' | 'steve-fill' | 'steve-summon' | 'steve-lightning'
  | 'mario-fire' | 'mario-rainbow-fire' | 'mario-shell' | 'mario-dive' | 'mario-wave' | 'mario-mega'
  | 'sasuke-spear' | 'sasuke-chain' | 'sasuke-gaze' | 'sasuke-amaterasu'
  | 'sasuke-crescent' | 'sasuke-arrow' | 'sasuke-voltage'
  | 'gojo-blue' | 'gojo-red' | 'gojo-reversal' | 'gojo-purple' | 'gojo-purple-max';

const ULTIMATE_ONLY = new Set(['vegeta', 'ichigo', 'gold-knight', 'prism-king']);
export const usesLegacyFireAndForm = (skinId: string): boolean => ULTIMATE_ONLY.has(skinId);

export function isUltimateShowcase(skinId: string): skinId is keyof typeof ULTIMATE_SHOWCASE {
  return Object.hasOwn(ULTIMATE_SHOWCASE, skinId);
}
