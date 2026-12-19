import { test as base, expect } from '@playwright/test'
import { addCoverageReport } from 'monocart-reporter'

export {expect}
export const test = base.extend({
  coverageReport:[async ({page,browserName,javaScriptEnabled},use,info)=>{
    if (javaScriptEnabled === false || process.env.COVERAGE !== '1' || browserName !== 'chromium') return use()
    await page.coverage.startJSCoverage({resetOnNavigation:false})
    await use()
    const entries = await page.coverage.stopJSCoverage()
    await addCoverageReport(entries.filter(entry=>entry.url.includes('/scripts/')),info)
  },{auto:true}]
})
