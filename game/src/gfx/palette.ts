import type { RGB } from './pixel';

// One shared 16-bit-style palette for the whole game.
export const OUTLINE: RGB = [38, 28, 36];
export const GRASS: RGB[] = [[58, 104, 48], [74, 124, 52], [92, 146, 58], [116, 168, 66], [146, 190, 80]];
export const FOREST_FLOOR: RGB[] = [[30, 52, 34], [40, 64, 38], [52, 78, 42], [72, 74, 40]];
export const DIRT: RGB[] = [[122, 90, 60], [150, 114, 74], [174, 138, 92], [196, 162, 112]];
export const COB: RGB[] = [[92, 88, 92], [124, 120, 120], [150, 146, 140], [176, 172, 162]];
export const WATER: RGB[] = [[36, 70, 132], [48, 92, 162], [62, 118, 188], [96, 156, 214], [168, 214, 238], [226, 244, 250]];
export const SOIL: RGB[] = [[92, 62, 44], [112, 78, 52], [134, 96, 62]];
export const WHEAT: RGB[] = [[178, 136, 52], [214, 174, 72], [238, 206, 104], [250, 230, 150]];
export const CABB: RGB[] = [[52, 112, 60], [84, 150, 70], [130, 186, 88]];
export const ROOF_GREEN: RGB[] = [[126, 172, 96], [92, 138, 76], [66, 104, 60], [46, 76, 48]];
export const ROOF_PINK: RGB[] = [[244, 170, 176], [222, 128, 142], [178, 90, 108], [128, 60, 78]];
export const ROOF_AMBER: RGB[] = [[244, 196, 104], [218, 156, 66], [172, 112, 48], [120, 76, 40]];
export const PLASTER: RGB[] = [[236, 224, 192], [204, 188, 156], [170, 152, 124]];
export const TIMBER: RGB[] = [[98, 64, 42], [72, 46, 32]];
export const STONE: RGB[] = [[196, 192, 180], [164, 160, 152], [130, 126, 124], [100, 96, 100]];
export const ROOF_RED: RGB[] = [[214, 102, 68], [180, 70, 50], [142, 50, 42], [106, 36, 36]];
export const ROOF_BLUE: RGB[] = [[108, 140, 198], [76, 102, 160], [56, 74, 124], [40, 52, 92]];
export const ROOF_SLATE: RGB[] = [[132, 136, 156], [100, 104, 126], [76, 78, 100], [56, 56, 76]];
export const ROOF_PURPLE: RGB[] = [[150, 110, 200], [116, 80, 170], [86, 58, 132], [60, 40, 96]];
export const THATCH: RGB[] = [[226, 192, 112], [196, 158, 86], [160, 122, 62], [124, 92, 50]];
export const WOOD: RGB[] = [[176, 124, 74], [140, 94, 56], [104, 68, 42], [76, 50, 34]];
export const LEAF: RGB[] = [[30, 70, 44], [44, 98, 52], [66, 128, 58], [98, 160, 70], [142, 194, 90]];
export const PINE: RGB[] = [[24, 60, 48], [36, 86, 62], [54, 114, 74], [82, 142, 88]];
export const GLASS: RGB[] = [[40, 48, 78], [90, 120, 170], [250, 226, 140]];
export const SKIN: RGB = [236, 188, 148];
export const GOLD: RGB[] = [[150, 100, 30], [214, 160, 40], [240, 196, 60], [255, 240, 160]];
export const MAGIC: RGB[] = [[120, 220, 255], [200, 160, 255], [255, 240, 180]];
export const FLOWERS: RGB[] = [[250, 246, 230], [250, 214, 90], [232, 120, 160], [170, 160, 240], [230, 80, 80]];
export const SHIRTS: RGB[] = [
  [180, 60, 60], [60, 90, 170], [200, 170, 60], [120, 60, 140], [60, 130, 80], [180, 100, 50], [90, 140, 160], [150, 150, 170],
];
export const HAIR: RGB[] = [[70, 44, 30], [200, 150, 70], [40, 30, 30], [150, 70, 40]];

// UI colours (also used by CSS through variables)
export const UI = {
  ink: '#2a1c16',
  wood: '#54362a',
  woodDark: '#3b261d',
  woodLight: '#7a5038',
  gold: '#d9a441',
  goldLight: '#f4d27a',
  parchment: '#ead9b0',
  parchmentDark: '#d4bd8a',
  text: '#fbf0d2',
  textDark: '#3a2618',
  red: '#c8463c',
  green: '#5d9a43',
};
