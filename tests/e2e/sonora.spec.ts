import { expect, test, type Page } from '@playwright/test'

async function completeOnboarding(page: Page, callsign = 'Vega') {
  const modal = page.locator('.explorer-onboarding-card')
  await expect(modal).toBeVisible({ timeout: 15_000 })
  await page.locator('#explorer-callsign-input').fill(callsign)
  await page.locator('.onboarding-submit-btn').click()
  await expect(page.locator('.onboarding-established')).toBeVisible()
  await expect(modal).toBeHidden({ timeout: 8_000 })
}

test.describe('SONORA Release Candidate — Core End-to-End Suite', () => {
  test.beforeEach(async ({ page }) => {
    // Intercept Radio Browser external calls cleanly so CI tests never flake on third-party mirrors
    await page.route('https://*.api.radio-browser.info/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([]),
      })
    })
  })

  test('First-time onboarding, 100-avatar chamber, reload persistence, and returning recognition', async ({
    page,
  }) => {
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))

    await page.goto('/')
    await expect(page.locator('.explorer-onboarding-card')).toBeVisible()
    await expect(page.locator('.explorer-onboarding-card')).toContainText(
      'WELCOME, EXPLORER.',
    )

    // Open 100-Avatar Chamber
    await page.locator('.browse-all-avatars-btn').click()
    await expect(page.locator('.avatar-tile')).toHaveCount(100)

    // Category filter: Alien Species -> 15
    await page
      .locator('.avatar-cat-pill', { hasText: 'Alien Species' })
      .click()
    await expect(page.locator('.avatar-tile')).toHaveCount(15)

    // Search filter
    await page.locator('.avatar-search-box input').fill('Krystallis')
    await expect(page.locator('.avatar-tile')).toHaveCount(1)
    await page.locator('.avatar-tile').first().click()
    await page.locator('.avatar-confirm-btn').click()

    // Complete onboarding
    await page.locator('#explorer-callsign-input').fill('Vega')
    await page.locator('.onboarding-submit-btn').click()
    await expect(page.locator('.onboarding-established')).toContainText(
      'EXPLORER PROFILE ESTABLISHED.',
    )
    await expect(page.locator('.explorer-onboarding-card')).toBeHidden({
      timeout: 8_000,
    })

    // Reload -> must recognise returning visitor & never re-show onboarding
    await page.reload()
    await expect(page.locator('.explorer-onboarding-card')).toHaveCount(0)
    await expect(page.locator('.welcome-back-banner')).toContainText(
      'WELCOME BACK, EXPLORER VEGA.',
    )

    // Verify zero uncaught page errors
    expect(errors).toEqual([])
  })

  test('Station search, Explore drawer, favourites, player controls, and keyboard Escape', async ({
    page,
  }) => {
    await page.goto('/')
    await completeOnboarding(page, 'Orion')

    // Globe or 2D fallback canvas must be mounted
    await expect(page.locator('#sonora-main')).toBeVisible()

    // Search curated station ("FIP")
    const searchInput = page.locator('.search-pill input')
    await searchInput.fill('FIP')
    await expect(page.locator('.search-dropdown')).toBeVisible()
    await expect(page.locator('.search-dropdown')).toContainText('FIP')
    await page.locator('.search-result-row').first().click()

    // PlayerBar shows selected station & controls respond
    await expect(page.locator('.player-dock')).toContainText('FIP')
    const muteBtn = page.locator(
      '.player-dock button[aria-label*="Mute"], .player-dock button[aria-label*="Unmute"]',
    )
    if (await muteBtn.isVisible()) {
      await muteBtn.click()
    }

    // Open Explore drawer & favourite a station
    await page.locator('button[aria-label="Explore radio stations"]').click()
    await expect(page.locator('.explore-drawer')).toBeVisible()

    // Save favourite on first station row
    const favBtn = page.locator('.explore-drawer .row-fav-btn').first()
    await favBtn.click()

    // Switch to Saved tab and confirm favourite appears
    await page.locator('.explore-drawer .drawer-tab', { hasText: 'Saved' }).click()
    await expect(page.locator('.explore-drawer .station-row').first()).toBeVisible()

    // Escape closes drawer cleanly
    await page.keyboard.press('Escape')
    await expect(page.locator('.explore-drawer')).toBeHidden()
  })

  test('Explorer Profile Terminal editing, Guardian Centre consent controls, and profile deletion', async ({
    page,
  }) => {
    await page.goto('/')
    await completeOnboarding(page, 'Lyra')

    // Open Explorer Profile Terminal
    await page.locator('.explorer-hud-pill').click()
    await expect(page.locator('.explorer-terminal-window')).toContainText(
      'EXPLORER LYRA',
    )
    await expect(page.locator('.explorer-terminal-window')).toContainText(
      'ACTIVE EXPLORER',
    )

    // Edit Explorer callsign
    await page.locator('button[aria-label="Edit Explorer callsign"]').click()
    await page.locator('.inline-name-editor input').fill('Nova')
    await page
      .locator('.inline-name-editor button', { hasText: 'Save' })
      .click()
    await expect(page.locator('.explorer-terminal-window')).toContainText(
      'EXPLORER NOVA',
    )

    // Check Achievements tab (all 6 achievements rendered)
    await page
      .locator('.explorer-tab-btn', { hasText: 'Achievements' })
      .click()
    await expect(page.locator('.achievement-card')).toHaveCount(6)

    // Close via Escape
    await page.keyboard.press('Escape')
    await expect(page.locator('.explorer-terminal-window')).toBeHidden()

    // Open Guardian Centre
    await page.locator('.guardian-nav-btn').click()
    await expect(page.locator('.guardian-window')).toContainText(
      'SONORA GUARDIAN CENTRE',
    )

    // Analytics consent must be disabled by default
    const analyticsSwitch = page.locator('.guardian-switch').nth(1)
    await expect(analyticsSwitch).toHaveAttribute('aria-checked', 'false')
    await analyticsSwitch.click()
    await expect(analyticsSwitch).toHaveAttribute('aria-checked', 'true')
    await analyticsSwitch.click()
    await expect(analyticsSwitch).toHaveAttribute('aria-checked', 'false')

    // Cloud sync must honestly display NOT AVAILABLE
    await expect(page.locator('.guardian-window')).toContainText('NOT AVAILABLE')

    // Delete Explorer Profile with confirmation gate
    await page
      .locator('.explorer-tab-btn', { hasText: 'Explorer Data & Export' })
      .click()
    await page
      .locator('.guardian-window button', { hasText: 'Delete Explorer Profile' })
      .click()
    await expect(page.locator('.destructive-confirm-bar')).toBeVisible()
    await page
      .locator('.destructive-confirm-actions button', { hasText: 'Confirm' })
      .click()

    // Onboarding returns cleanly after permanent deletion
    await expect(page.locator('.explorer-onboarding-card')).toBeVisible()
  })

  test('Offline network banner appears when browser disconnects and clears when restored', async ({
    page,
    context,
  }) => {
    await page.goto('/')
    await completeOnboarding(page, 'Astra')

    await context.setOffline(true)
    await page.evaluate(() => window.dispatchEvent(new Event('offline')))
    await expect(page.locator('.network-offline-banner')).toBeVisible()

    await context.setOffline(false)
    await page.evaluate(() => window.dispatchEvent(new Event('online')))
    await expect(page.locator('.network-offline-banner')).toBeHidden()
  })

  test('SONORA-01 spacecraft boarding, welcome dismissal, Founding Crew, Mission Archives, and Return to Planet', async ({
    page,
  }) => {
    await page.goto('/')
    await completeOnboarding(page, 'Vega')

    // Check if WebGL 3D mode is active (skip gracefully if headless env fell back to 2D)
    const hasOrbitHook = await page.evaluate(
      () => typeof window.__SONORA_ORBIT__?.enterSatellite === 'function',
    )
    const is2D = await page.locator('.map2d-wrap').isVisible()
    test.skip(!hasOrbitHook || is2D, 'WebGL 3D unavailable in this headless runner')

    await page.evaluate(() => window.__SONORA_ORBIT__?.enterSatellite())
    await expect(page.locator('.cabin-shell')).toBeVisible({ timeout: 12_000 })

    // Dismiss welcome message (force handles gentle float animation on touch emulations)
    const dismissBtn = page.locator('button[aria-label="Dismiss welcome message"]')
    await expect(dismissBtn).toBeVisible()
    await dismissBtn.click({ force: true })
    await expect(page.locator('.holo-welcome-projection')).toBeHidden({
      timeout: 3_000,
    })

    // Founding Crew terminal
    await page
      .locator('.terminal-pedestal', { hasText: 'FOUNDING CREW' })
      .click()
    await expect(page.locator('.founding-crew-window')).toContainText(
      'GROGU STUDIOS',
    )
    await expect(page.locator('.founding-crew-window')).toContainText('ChatGPT')
    await expect(page.locator('.founding-crew-window')).toContainText(
      'Google Antigravity',
    )

    // Mission Archives terminal
    await page
      .locator('.terminal-pedestal', { hasText: 'MISSION ARCHIVES' })
      .click()
    await expect(page.locator('.mission-archives-window')).toContainText(
      'WHY WE BUILT SONORA',
    )

    // Close terminal -> welcome stays dismissed for rest of visit
    await page
      .locator('button[aria-label="Close Mission Archives terminal"]')
      .click()
    await expect(page.locator('.holo-welcome-projection')).toHaveCount(0)

    // Return to planet
    await page.locator('.return-planet-btn').click()
    await expect(page.locator('.cabin-shell')).toBeHidden({ timeout: 10_000 })
  })
})
