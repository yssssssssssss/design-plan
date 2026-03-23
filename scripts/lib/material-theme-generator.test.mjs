import { generateMaterialThemeFromSeed } from './material-theme-generator.mjs';

function getRole(theme, role) {
  return theme.rolePalettes.find((item) => item.role === role);
}

function getTone(theme, role, tone) {
  return getRole(theme, role)?.tones.find((item) => item.tone === tone)?.hex;
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function run() {
  const vividBlue = generateMaterialThemeFromSeed('#4666A8');
  const warmOrange = generateMaterialThemeFromSeed('#D97706');
  const mutedGray = generateMaterialThemeFromSeed('#7A8191');

  assert(getRole(vividBlue, 'secondary')?.tones.length === 13, 'secondary should expose full tone steps');
  assert(getRole(vividBlue, 'tertiary')?.tones.length === 13, 'tertiary should expose full tone steps');

  const blueNeutral40 = getTone(vividBlue, 'neutral', 40);
  const blueVariant40 = getTone(vividBlue, 'neutral-variant', 40);
  assert(blueNeutral40 !== blueVariant40, 'neutral and neutral-variant should remain distinct');

  const blueSecondary40 = getTone(vividBlue, 'secondary', 40);
  const bluePrimary40 = getTone(vividBlue, 'primary', 40);
  assert(blueSecondary40 !== bluePrimary40, 'secondary should no longer collapse to primary');

  const orangeTertiary40 = getTone(warmOrange, 'tertiary', 40);
  const orangeSecondary40 = getTone(warmOrange, 'secondary', 40);
  assert(orangeTertiary40 !== orangeSecondary40, 'tertiary should stay differentiated from secondary');

  const graySecondary40 = getTone(mutedGray, 'secondary', 40);
  const grayPrimary40 = getTone(mutedGray, 'primary', 40);
  assert(graySecondary40 !== grayPrimary40, 'muted seeds still need secondary differentiation');

  assert(vividBlue.lightScheme.primary === getTone(vividBlue, 'primary', 40), 'light scheme primary should align with primary tone 40');
  assert(vividBlue.darkScheme.primary === getTone(vividBlue, 'primary', 80), 'dark scheme primary should align with primary tone 80');
  assert(vividBlue.lightScheme.error === getTone(vividBlue, 'error', 40), 'error light scheme should align with error tone 40');

  console.log('material-theme-generator tests passed');
}

run();
