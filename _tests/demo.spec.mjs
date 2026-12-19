import {test, expect} from './fixture.mjs'

const session = '/session/7f3b-arken-demo'
const steps = [
  ['Start session', '/session', 'idle'],
  ['Navigate', session + '/url', 'idle'],
  ['Find element', session + '/element', 'found'],
  ['Send keys', session + '/element/email-input/value', 'filled'],
  ['Click', session + '/element/submit-button/click', 'clicked'],
  ['Quit', session, 'idle']
]

async function checkStep(page, index) {
  const [title, endpoint, state] = steps[index]
  const demo = key => page.locator('[data-demo-' + key + ']')
  await expect(demo('step-title')).toHaveText(title)
  await expect(demo('method')).toHaveText(index === 5 ? 'DELETE' : 'POST')
  await expect(demo('endpoint')).toHaveText(endpoint)
  await expect(demo('page')).toHaveAttribute('data-demo-state', state)
  await expect(demo('url')).toHaveText(index === 0 || index === 5 ? 'about:blank' : 'https://example.test/login')
  await expect(demo('email')).toHaveValue([3,4].includes(index) ? 'cayden@example.test' : '')
  await expect(demo('button')).toHaveText(index === 4 ? 'Submitted' : 'Submit')
  await expect(page.locator('[data-demo-timeline].is-active')).toHaveText(title)
  await expect(page.locator('[data-demo-timeline].is-complete')).toHaveCount(index)
  const payload = JSON.parse(await demo('request').innerText())
  if (index === 1) expect(payload.url).toBe(await demo('url').innerText())
  if (index === 3) expect(payload.text).toBe(await demo('email').inputValue())
}

test.beforeEach(async ({page}) => {
  // Freeze the clock before any intervals start so slow CI workers cannot skip steps.
  await page.clock.install({time:new Date('2026-01-01T12:00:00Z')})
  await page.clock.pauseAt(new Date('2026-01-01T12:01:00Z'))
  await page.goto('/projects/arkendriver-demo.html')
})

test('manual steps synchronize request, preview and timeline, then wrap', async ({page}) => {
  await checkStep(page, 0)
  for (let i=1; i<=steps.length; i++) {
    await page.locator('[data-demo-next]').click()
    await checkStep(page, i % steps.length)
  }
})

test('automatic run stops at Quit and can restart', async ({page}) => {
  const run = page.locator('[data-demo-run]')
  await run.click()
  await expect(run).toHaveText('Pause')
  for (let i=1; i<steps.length; i++) {
    await page.clock.runFor(1200)
    await checkStep(page, i)
  }
  await page.clock.runFor(3600)
  await expect(run).toHaveText('Run flow')
  await checkStep(page, 5)
  await run.click()
  await checkStep(page, 0)
})

for (const [control, expected] of [['run',1], ['reset',0], ['next',2], ['timeline',4]]) {
  test(control + ' interrupts playback without a stale timer', async ({page}) => {
    await page.locator('[data-demo-run]').click()
    await page.clock.runFor(1200)
    const target = page.locator('[data-demo-' + control + ']')
    await (control === 'timeline' ? target.nth(expected) : target).click()
    await page.clock.runFor(4800)
    await expect(page.locator('[data-demo-run]')).toHaveText('Run flow')
    await checkStep(page, expected)
  })
}
