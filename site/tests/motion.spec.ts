import { expect, test } from '@playwright/test';

test('con «reducir movimiento» no se anima nada', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const running = await page.evaluate(() => document.getAnimations().length);
  expect(running).toBe(0);
});

test('sin preferencia, las líneas de montaje se animan', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const running = await page.evaluate(() => document.getAnimations().length);
  expect(running).toBeGreaterThan(0);
});

test('una animación en bucle se pausa al salir de la pantalla y vuelve al entrar', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const hero = page.locator('.pl-hero [data-loop]');
  await expect(hero).not.toHaveAttribute('data-off');

  await page.locator('#empezar').scrollIntoViewIfNeeded();
  await expect(hero).toHaveAttribute('data-off', '');

  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect(hero).not.toHaveAttribute('data-off');
});
