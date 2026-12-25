// Builds all runtime art once at boot. No external images or fonts are loaded at runtime.
import { createTextures } from './art-textures.js';
import { createSprites } from './art-sprites.js';
import { createWeaponArt, buildTitleArt } from './art-weapons.js';

export function createArt() {
  return {
    textures: createTextures(),
    ...createSprites(),
    ...createWeaponArt(),
    title: buildTitleArt(),
  };
}
