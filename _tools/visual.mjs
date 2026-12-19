import {chromium} from '@playwright/test'
import fs from 'node:fs'
import httpServer from 'http-server'
import sharp from 'sharp'
import pixelmatch from 'pixelmatch'

const dir='visual-results'
const baseline=process.env.VISUAL_BASE || '_reference'
if (!fs.existsSync(baseline+'/index.html')) throw Error('Provide a base checkout in _reference or set VISUAL_BASE')
fs.mkdirSync(dir,{recursive:true})
const browser=await chromium.launch()
const servers=[]
async function serve(root) {
  const server=httpServer.createServer({root,showDir:false,cache:-1})
  await new Promise((resolve,reject)=>{
    server.server.once('error',reject)
    server.listen(0,'127.0.0.1',resolve)
  })
  servers.push(server)
  return 'http://127.0.0.1:'+server.server.address().port
}
async function capture(origin,path,width,label) {
  const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'})
  await page.route('**/*',route=>route.request().url().startsWith(origin+'/') ? route.continue() : route.abort())
  const response=await page.goto(origin+path)
  if (!response.ok()) throw Error('Could not render '+path)
  await page.evaluate(async()=>{
    await document.fonts.ready
    await Promise.all([...document.images].map(img=>{img.loading='eager';return img.decode()}))
  })
  await page.locator('h1').waitFor()
  await page.addStyleTag({content:'[data-reveal]{opacity:1!important;transform:none!important} #loader{display:none!important}'})
  const png=await page.screenshot({path:dir+'/'+label+'.png',animations:'disabled',fullPage:true})
  await page.close()
  return sharp(png).ensureAlpha().raw().toBuffer({resolveWithObject:true})
}
const summary=['| Screen | Changed pixels |','|---|---:|']
try {
  const base=await serve(baseline)
  const current=await serve('.')
  for(const width of [375,1280]){
    for(const [name,path] of Object.entries({home:'/',blog:'/blog/',demo:'/projects/arkendriver-demo.html'})){
      const label=name+'-'+width
      const [before,after]=await Promise.all([capture(base,path,width,label+'-base'),capture(current,path,width,label+'-current')])
      const w=Math.max(before.info.width,after.info.width)
      const h=Math.max(before.info.height,after.info.height)
      const pad=({data,info})=>sharp(data,{raw:info}).extend({right:w-info.width,bottom:h-info.height}).raw().toBuffer()
      const diff=Buffer.alloc(w*h*4)
      const changed=pixelmatch(await pad(before),await pad(after),diff,w,h,{threshold:0.12})
      const percent=100*changed/(w*h)
      if(changed) await sharp(diff,{raw:{width:w,height:h,channels:4}}).png().toFile(dir+'/'+label+'-diff.png')
      if(percent>0.2) console.warn('::warning::Review '+label+' in visual-comparison')
      summary.push('| '+label+' | '+percent.toFixed(3)+'% |')
    }
  }
  console.log(summary.join('\n'))
  fs.writeFileSync(dir+'/report.md',summary.join('\n'))
  if(process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,summary.join('\n')+'\n')
} finally {
  await browser.close()
  servers.forEach(server=>server.close())
}
