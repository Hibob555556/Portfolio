import assert from 'node:assert/strict'
import {setTimeout as delay} from 'node:timers/promises'

const origin = 'https://www.caydenlunt.com'
const targets = [
  ['/', /<h1[^>]*>Cayden Lunt/i],
  ['/blog/', /<h1[\s>]/i],
  ['/projects/arkendriver-demo.html', /data-demo-run/],
  ['/styles/main.css', /\.site-header/],
  ['/scripts/main.js', /querySelector/],
  ['/blog/feed.xml', /<item>/],
  ['/sitemap.xml', /<loc>https:\/\/www\.caydenlunt\.com\/<\/loc>/],
  ['/missing/portfolio-smoke-test', /Page not found/i, 404]
]
for (const [path, pattern, status=200] of targets) {
  for (let attempt=1; ; attempt++) {
    try {
      const res=await fetch(origin+path,{signal:AbortSignal.timeout(12000)})
      assert.equal(res.url,origin+path)
      assert.equal(res.status,status)
      assert.match(await res.text(),pattern)
      console.log(status,path)
      break
    } catch (err) {
      console.warn(path,attempt,err.message.slice(0,140))
      if(attempt===3) throw err
      await delay(5000*attempt)
    }
  }
}
