import type { BrazilianKeys } from './brazilian'
import type { BulgarianKeys } from './bulgarian'
import type { CanadianFrenchKeys } from './canadian-french'
import type { CroatianKeys } from './croatian'
import type { CzechKeys } from './czech'
import type { DanishKeys } from './danish'
import type { EstonianKeys } from './estonian'
import type { FrenchKeys } from './french'
import type { GermanKeys } from './german'
import type { GreekKeys } from './greek'
import type { HebrewKeys } from './hebrew'
import type { HungarianKeys } from './hungarian'
import type { IcelandicKeys } from './icelandic'
import type { ItalianKeys } from './italian'
import type { LatinAmericanKeys } from './latin-american'
import type { LithuanianKeys } from './lithuanian'
import type { PortugueseKeys } from './portuguese'
import type { RomanianKeys } from './romanian'
import type { RussianKeys } from './russian'
import type { SlovakKeys } from './slovak'
import type { SpanishKeys } from './spanish'
import type { SwedishKeys } from './swedish'
import type { SwissGermanKeys } from './swiss'
import type { TurkishKeys } from './turkish'
import type { UkKeys } from './uk'
import type { UkrainianKeys } from './ukrainian'
import type { UsKeys } from './us'

/**
 * Every key of the built-in key sets. tests/key-sets.test.ts checks that it
 * lists every set.
 */
export type BuiltInLayoutKey =
  | UsKeys
  | UkKeys
  | GermanKeys
  | SwissGermanKeys
  | FrenchKeys
  | CanadianFrenchKeys
  | SpanishKeys
  | LatinAmericanKeys
  | PortugueseKeys
  | BrazilianKeys
  | ItalianKeys
  | DanishKeys
  | SwedishKeys
  | IcelandicKeys
  | CzechKeys
  | SlovakKeys
  | HungarianKeys
  | TurkishKeys
  | RomanianKeys
  | CroatianKeys
  | EstonianKeys
  | LithuanianKeys
  | GreekKeys
  | RussianKeys
  | UkrainianKeys
  | BulgarianKeys
  | HebrewKeys
