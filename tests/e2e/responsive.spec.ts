import { expect, test } from '@playwright/test'

const VIEWPORTS: Array<{ name: string; width: number; height: number }> = [
  { name: 'Small mobile (320x568)', width: 320, height: 568 },
  { name: 'Standard mobile (375x812)', width: 375, height: 812 },
  { name: 'Large mobile (430x932)', width: 430, height: 932 },
  { name: 'Mobile landscape (667x375)', width: 667, height: 375 },
  { name: 'Small tablet (768x1024)', width: 768, height: 1024 },
  { name: 'Large tablet (1024x1366)', width: 1024, height: 1366 },
  { name: 'Laptop (1366x768)', width: 1366, height: 768 },
  { name: 'Desktop (1920x1080)', width: 1920, height: 1080 },
  { name: 'QHD desktop (2560x1440)', width: 2560, height: 1440 },
  { name: '4K desktop (3840x2160)', width: 3840, height: 2160 },
]

test.describe('SONORA Responsive Viewport Matrix (320px to 4K)', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('https://*.api.radio-browser.info/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([]),
      })
    })
  })

  for (const vp of VIEWPORTS) {
    test(`Zero horizontal overflow and usable controls at ${vp.name}`, async ({
      page,
      browserName,
    }, testInfo) => {
      // Run full 10-viewport matrix on Desktop Chromium project to avoid duplicating 70 runs across fixed-device mobile projects
      test.skip(
        testInfo.project.name !== 'chromium' && browserName !== 'chromium',
        'Full 10-viewport resize matrix runs on Chromium project; mobile projects test their native device metrics',
      )
      test.skip(
        testInfo.project.name.startsWith('mobile-'),
        'Mobile emulation projects use fixed device metrics',
      )

      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto('/')

      // Onboarding modal fits cleanly without horizontal scroll
      await expect(page.locator('.explorer-onboarding-card')).toBeVisible()
      const overflowOnboard = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      )
      expect(overflowOnboard).toBe(false)

      await page.locator('#explorer-callsign-input').fill('Nova')
      await page.locator('.onboarding-submit-btn').click()
      await expect(page.locator('.explorer-onboarding-card')).toBeHidden({
        timeout: 8_000,
      })

      // Main HUD + Player visible without horizontal scroll
      await expect(page.locator('.brand-pill')).toBeVisible()
      await expect(page.locator('.player-dock')).toBeVisible()
      const overflowMain = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      )
      expect(overflowMain).toBe(false)

      // Open Explorer Profile Terminal -> no horizontal overflow
      await page.locator('.explorer-hud-pill').click()
      await expect(page.locator('.explorer-terminal-window')).toBeVisible()
      const overflowProfile = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      )
      expect(overflowProfile).toBe(false)
    })
  }
})
