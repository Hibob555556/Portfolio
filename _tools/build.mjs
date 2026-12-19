import katex from 'katex'
import {dirname} from 'node:path'
import fs from 'node:fs'
import Eleventy from '@11ty/eleventy'
import sharp from 'sharp'
import {load} from 'cheerio'

const write = (file, text) => fs.writeFileSync(file, text.trim() + '\n')
fs.mkdirSync('fonts', {recursive:true})
for (const font of ['manrope','space-grotesk']) {
  const base = 'node_modules/@fontsource-variable/' + font
  fs.copyFileSync(base+'/files/'+font+'-latin-wght-normal.woff2','fonts/'+font+'.woff2')
  fs.copyFileSync(base+'/LICENSE','fonts/'+font+'.txt')
}
for (const [name,dir] of [['PgSearchHero','images/'],['IronCanvas_Hero','images/blog/']]) {
  await sharp('_artwork/'+name+'.png').resize({width:1440,withoutEnlargement:true})
    .webp({quality:85}).toFile(dir+name+'.webp')
}

// Some WebKit builds cannot decode AVIF. Use WebP for inline images.
for (const name of ['smokestack_ops_hero','hero']) {
  const path = 'images/blog/'+name
  await sharp(path+'.avif').webp({quality:88}).toFile(path+'.webp')
}

const site = new Eleventy('_src','_site',{quietMode:true,config: config => {
  config.setTemplateFormats(['njk'])
}})
const pages = await site.toJSON()
const origin = 'https://www.caydenlunt.com'
const articles = []
const entries = []
const xml = text => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
for (const page of pages) {
  const path = page.inputPath.replace(/^\.?[/\\]?_src[/\\]/,'').replace(/\.njk$/,'.html').replaceAll('\\','/')
  if (!/^(blog\/|projects\/)?[\w-]+\.html$/.test(path)) throw Error(path)
  const url = origin+'/'+path.replace(/index\.html$/,'')
  let html = page.content.replaceAll('<pre>', '<pre tabindex="0">')
  if(path==='blog/tic-tac-toe-meets-math.html') {
    html=html.replace(/\\\[([\s\S]*?)\\\]|\\\((.*?)\\\)/g, (_,block,inline) =>
      katex.renderToString(block??inline,{displayMode:block!==undefined,output:'mathml'}))
  }
  for (const [tag,src] of html.matchAll(/<img\s[^>]*?src="([^"]+)"[^>]*>/g)) {
    if (!src.includes('images/')) continue
    const {width,height} = await sharp(new URL(src,url).pathname.slice(1)).metadata()
    const attrs = {width,height}
    if (!src.endsWith('.svg')) attrs.loading='lazy'
    const extra = Object.entries(attrs).filter(([key])=>!tag.includes(key+'=')).map(([k,v])=>k+'="'+v+'"').join(' ')
    if(extra) html=html.replace(tag,'<img '+extra+tag.slice(4))
  }
  fs.mkdirSync(dirname(path),{recursive:true})
  write(path,html)
  if(path==='404.html') continue
  const $=load(html)
  const meta = key => $('meta[property="'+key+'"]').attr('content')
  const published = meta('article:published_time')
  const modified = meta('article:modified_time') || published
  entries.push('<url><loc>'+url+'</loc>'+(modified?'<lastmod>'+modified+'</lastmod>':'')+'</url>')
  if(path.startsWith('blog/') && path!=='blog/index.html') {
    const date=new Date(published)
    const title=$('h1').first().text().trim()
    const desc=$('meta[name=description]').attr('content')
    if(!title || !desc || !Number.isFinite(+date)) throw Error('Missing metadata for '+path)
    articles.push({date,item:'<item>\n      <title>'+xml(title)+'</title>\n      <link>'+url+'</link>\n      <guid>'+url+'</guid>\n      <pubDate>'+date.toUTCString()+'</pubDate>\n      <description>'+xml(desc)+'</description>\n    </item>'})
  }
}
articles.sort((a,b)=>b.date-a.date)
const declaration='<?xml version="1.0" encoding="UTF-8"?>\n'
write('sitemap.xml',declaration+'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  '+entries.sort().join('\n  ')+'\n</urlset>')
write('blog/feed.xml',declaration+'<rss version="2.0">\n  <channel>\n    <title>Cayden Lunt Blog</title>\n    <link>'+origin+'/blog/</link>\n    <description>Software engineering notes, technical milestones, and lessons learned from Cayden Lunt.</description>\n    <language>en-us</language>\n    <lastBuildDate>'+articles[0].date.toUTCString()+'</lastBuildDate>\n    <ttl>1440</ttl>\n    '+articles.map(a=>a.item).join('\n    ')+'\n  </channel>\n</rss>')
console.log(pages.length,'pages and',articles.length,'articles')
