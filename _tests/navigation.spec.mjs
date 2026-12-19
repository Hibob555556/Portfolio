import {test, expect} from './fixture.mjs'

test('primary navigation reaches each homepage section from an article', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/blog/tic-tac-toe-meets-math.html')
  for (const [name,id] of Object.entries({
    Projects:'work', Experience:'experience', Certifications:'certifications',
    Stack:'stack', About:'about', Contact:'contact', Overview:'top'
  })) {
    await page.getByRole('navigation').getByRole('link',{name,exact:true}).click()
    await expect(page).toHaveURL('/#'+id)
    await expect(page.locator('#'+id)).toBeInViewport()
  }
})

test('sticky header responds to scrolling in both directions', async ({page}) => {
  await page.goto('/')
  const header = page.locator('.site-header')
  await expect(header).not.toHaveClass(/is-scrolled/)
  await page.evaluate(()=>window.scrollTo({top:500,behavior:'instant'}))
  await expect(header).toHaveClass(/is-scrolled/)
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}))
  await expect(header).not.toHaveClass(/is-scrolled/)
})

test('reduced motion leaves below-fold content readable without entrance animations', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/')
  await page.locator('#contact').scrollIntoViewIfNeeded()
  await expect(page.locator('#contact [data-reveal]')).toHaveCSS('opacity','1')
  await expect(page.locator('html')).toHaveCSS('scroll-behavior','auto')
  await expect(page.locator('.enter-view')).toHaveCount(0)
})

test('blocked scripts leave blog navigation and typeset equations usable', async ({page}) => {
  await page.route('**/*.js', route=>route.abort())
  await page.goto('/blog/')
  await page.locator('main a[href$="tic-tac-toe-meets-math.html"]').first().click()
  await expect(page.locator('main math').first()).toBeVisible()
  await expect(page.locator('main [data-reveal]').first()).toHaveCSS('opacity','1')
  await page.getByRole('navigation').getByText('Projects').click()
  await expect(page.locator('#work')).toBeInViewport()
})

test('navigation fits narrow screens and both sides of the desktop breakpoint', async ({page}) => {
  await page.goto('/')
  await page.evaluate(()=>document.fonts.ready)
  for (const width of [320, 767, 768, 1024]) {
    await page.setViewportSize({width,height:800})
    const clipped = await page.locator('nav a').evaluateAll(links=>links.filter(link=>{
      const rect=link.getBoundingClientRect()
      return rect.left < -1 || rect.right > innerWidth+1 || rect.width===0
    }).map(link=>link.textContent))
    expect.soft(clipped, 'Navigation at '+width).toEqual([])
    expect.soft(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth), 'Overflow at '+width).toBeLessThanOrEqual(1)
  }
})

test('keyboard users can reach and scroll wide source code', async ({page}) => {
  await page.setViewportSize({width:360,height:800})
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/projects/hello-assembly.html')
  await page.evaluate(()=>document.fonts.ready)
  const blocks = page.locator('pre')
  const index = await blocks.evaluateAll(nodes=>nodes.findIndex(node=>node.scrollWidth>node.clientWidth))
  expect(index).toBeGreaterThanOrEqual(0)
  const code = blocks.nth(index)
  for (let i=0; i<40; i++) {
    await page.keyboard.press('Tab')
    if (await code.evaluate(node=>node===document.activeElement)) break
  }
  await expect(code).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect.poll(()=>code.evaluate(node=>node.scrollLeft)).toBeGreaterThan(0)
})
