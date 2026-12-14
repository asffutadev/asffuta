/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Centralized seasonal Christmas configuration for ASF FUTA.
 * Set `enabled` to `false` after the festive season to cleanly disable
 * all seasonal decorations and animations without touching feature layouts.
 */
export const FESTIVE_CONFIG = {
  enabled: true,
  seasonName: 'Christmas Season',
  greetingSubtitle: 'Merry Christmas · Christ the Light of the World',
  heroSeasonNote: 'Christmas at ASF FUTA',
  footerSeasonalNote: 'Merry Christmas · Peace & Joy from ASF FUTA',
  palette: {
    champagneGold: '#D4AF37',
    warmGoldLight: '#F7D774',
    deepGold: '#9F7920',
    antiqueGold: '#B99A68',
    warmIvory: '#FFFBE9',
    sugarCookie: '#FFECC5',
    evergreenDark: '#063B27',
    evergreen: '#0E553A',
    evergreenMid: '#1B734E',
    evergreenHighlight: '#369469',
    crimsonDeep: '#7A0D1C',
    crimson: '#B81D2B',
    crimsonBright: '#DC3545',
    burgundy: '#5B0617',
    deepBurgundy: '#430411',
    berry: '#C42B3E',
    cocoaTrunk: '#562400',
  },
} as const;
