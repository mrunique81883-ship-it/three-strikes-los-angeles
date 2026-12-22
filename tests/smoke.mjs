import { chromium } from 'playwright';

const browser = await chromium.launch({
  headless: true,
  args: ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader']
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', error => errors.push(error.message));
page.on('console', message => {
  if (message.type() === 'error') errors.push(message.text());
});
try {
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle', timeout: 60000 });
  await page.getByRole('button', { name: 'ENTER THE CITY' }).click();
  await page.waitForFunction(() => typeof window.__THREE_STRIKES_DIAGNOSTICS__ === 'function', null, { timeout: 20000 });
  const diagnostics = await page.evaluate(() => window.__THREE_STRIKES_DIAGNOSTICS__());
  if (!diagnostics.rendererReady || !diagnostics.sceneReady || !diagnostics.vrEnabled) {
    throw new Error('3D renderer, scene, or WebXR initialization failed: ' + JSON.stringify(diagnostics));
  }
  if (diagnostics.npcs < 12) throw new Error('Expected populated streets, found only ' + diagnostics.npcs + ' NPCs.');
  if (diagnostics.interactiveObjects < 15) throw new Error('Expected interactive world objects, found ' + diagnostics.interactiveObjects + '.');
  await page.getByRole('button', { name: 'STATUS' }).click({ force: true });
  await page.getByText('Survival status').waitFor();
  await page.getByRole('button', { name: 'Close' }).click();
  const canvas = await page.locator('canvas').count();
  if (canvas < 1) throw new Error('Three.js canvas was not created.');
  if (errors.length) throw new Error('Browser errors: ' + errors.join(' | '));
  console.log('PASS: game starts, WebGL canvas exists, WebXR is enabled, ' + diagnostics.npcs + ' NPCs and ' + diagnostics.interactiveObjects + ' interactive objects load, status UI works.');
} finally {
  await browser.close();
}
