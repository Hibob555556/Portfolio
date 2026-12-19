import { test, expect } from './fixture.mjs'
import AxeBuilder from '@axe-core/playwright'
import fs from 'node:fs'

for(const path of fs.globSync(['index.html','404.html','blog/*.html','projects/*.html'])) {
  test(path,async ({page})=>{
    const errors=[]
    page.on('pageerror',err=>errors.push(err.message))
    page.on('response',res=>{if(res.status()>=400) errors.push(res.url())})
    page.on('requestfailed',req=>errors.push(req.url()))
    await page.goto('/'+path.replaceAll('\\','/'))
    await page.evaluate(()=>document.fonts.ready)
    expect.soft(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1)
    await expect(page.locator('h1')).toBeVisible()
    await page.locator('img').evaluateAll(images=>Promise.all(images.map(image=>{
      image.loading='eager'
      return image.decode()
    })))
    const {violations}=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
    expect.soft(violations.map(v=>[v.id,v.nodes.map(n=>n.target.join()).slice(0,3)])).toEqual([])
    expect(errors).toEqual([])
  })
}
test('keyboard skip and navigation',async({page})=>{
  await page.goto('/')
  await page.keyboard.press('Tab')
  await expect(page.locator('.skip')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#content-start')).toBeFocused()
  await page.locator('nav').getByText('Blog').click()
  await expect(page).toHaveURL(/blog\/$/)
})
test.describe('static fallback',()=>{
  test.use({javaScriptEnabled:false})
  test('content and nested error paths',async({page})=>{
    await page.goto('/')
    await expect(page.locator('main [data-reveal]').first()).toHaveCSS('opacity','1')
    const response=await page.goto('/missing/nested/page')
    expect(response.status()).toBe(404)
    await expect(page.locator('body')).toHaveCSS('font-family', /Manrope/)
    await expect(page.locator('h1')).toHaveText('Page not found.')
    await page.getByText('Back to portfolio').click()
    await expect(page).toHaveURL('/')
  })
})
