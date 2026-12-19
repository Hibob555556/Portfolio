import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {load} from 'cheerio'

const read = path => fs.readFileSync(path,'utf8')
const origin = 'https://' + read('CNAME').trim()
const files = fs.globSync(['index.html','blog/*.html','projects/*.html'])
const pages = new Map(files.map(file => {
  const path = file.replaceAll('\\','/').replace(/index\.html$/, '')
  return [new URL(path,origin).href, load(read(file))]
}))
const blog = origin + '/blog/'
const articles = [...pages.keys()].filter(url => url.startsWith(blog) && url !== blog)
const feed = load(read('blog/feed.xml'),{xmlMode:true})
const items = feed('channel > item').toArray()

test('the sitemap covers every published page exactly once and excludes errors', () => {
  const sitemap = load(read('sitemap.xml'),{xmlMode:true})
  const urls = sitemap('urlset > url > loc').toArray().map(node=>sitemap(node).text())
  assert.deepEqual(urls.sort(), [...pages.keys()].sort())
  assert.ok(read('robots.txt').includes('Sitemap: '+origin+'/sitemap.xml'))
  assert.match(load(read('404.html'))('meta[name=robots]').attr('content'), /noindex/)
})

test('canonical and social URLs match the domain and published paths', () => {
  for (const [url,$] of pages) {
    for (const [selector,attr] of [['link[rel=canonical]','href'],['meta[property="og:url"]','content']]) {
      assert.equal($(selector).length,1,url+' '+selector)
      assert.equal($(selector).attr(attr),url)
    }
  }
})

test('all articles are discoverable from the blog and RSS feed', () => {
  const $ = pages.get(blog)
  const links = $('main a[href]').toArray().map(node=>new URL(node.attribs.href,blog).href)
  for (const url of articles) assert.ok(links.includes(url),url)
  const urls = items.map(item=>feed(item).find('link').text())
  assert.deepEqual(urls.sort(), [...articles].sort())
  for (const url of [origin+'/',blog]) {
    const href = pages.get(url)('link[type="application/rss+xml"]').attr('href')
    assert.equal(new URL(href,url).href,blog+'feed.xml')
  }
})

test('RSS metadata matches rendered articles in newest-first order', () => {
  let previous = Infinity
  assert.ok(items.length)
  for (const item of items) {
    const value = key => feed(item).find(key).text()
    const url = value('link')
    const $ = pages.get(url)
    assert.equal(value('guid'),url)
    assert.equal(value('title'),$('h1').text().trim())
    assert.equal(value('description'),$('meta[name=description]').attr('content'))
    const date = Date.parse(value('pubDate'))
    assert.equal(date,Date.parse($('meta[property="article:published_time"]').attr('content')))
    assert.ok(date<=previous,url)
    previous=date
  }
  assert.equal(feed('lastBuildDate').text(),feed(items[0]).find('pubDate').text())
})
