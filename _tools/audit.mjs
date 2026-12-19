import fs from 'node:fs'
import {load} from 'cheerio'

const read=file=>fs.readFileSync(file,'utf8')
const files=patterns=>fs.globSync(patterns).map(file=>file.replaceAll('\\','/'))
const origin='https://www.caydenlunt.com'
const pages=new Map(files(['*.html','blog/*.html','projects/*.html']).map(file=>[file,load(read(file))]))
for(const file of pages.keys()) {
  if(!fs.existsSync('_src/'+file.replace(/\.html$/,'.njk'))) { throw Error('Orphaned published page '+file) }
}
const assets=files(['images/**/*.*','scripts/*.js','styles/*.css','fonts/*.woff2'])
const references=new Set()
const classes=new Set()
const fail=message=>{ console.error(message); process.exitCode=1 }
function check(file,href) {
  const url=new URL(href,new URL(file,origin))
  if(url.origin!==origin) return
  const path=decodeURIComponent(url.pathname.slice(1).replace(/(^$|\/$)/,'$1index.html'))
  references.add(path)
  if(!fs.existsSync(path) || !fs.statSync(path).isFile()) fail(file+' missing '+href)
  if(url.hash && pages.has(path)){
    const $=pages.get(path)
    if(!$('[id]').toArray().some(node=>node.attribs.id===decodeURIComponent(url.hash.slice(1)))) fail(file+' missing fragment '+href)
  }
}
for(const [file,$] of pages){
  $('[href],[src],meta[property="og:image"],meta[name="twitter:image"]').each((_,node)=>{
    check(file,node.attribs.href??node.attribs.src??node.attribs.content)
  })
  $('[class]').each((_,node)=>node.attribs.class.split(/\s+/).forEach(name=>classes.add(name)))
  $('script[type="application/ld+json"]').each((_,node)=>JSON.parse($(node).html()))
}
for(const file of files('scripts/*.js')){
  for(const [,name] of read(file).matchAll(/classList\.\w+\(["']([\w-]+)/g)) classes.add(name)
}
const unused=new Set()
for(const file of files('styles/*.css')){
  const css=read(file).replace(/\/\*[\s\S]*?\*\//g,'')
  for(const [,url] of css.matchAll(/url\(["']?([^"')]+)/g)) check(file,url)
  for(const [,selector] of css.matchAll(/([^{}]+)\{/g)){
    for(const [,name] of selector.matchAll(/\.([a-zA-Z_-][\w-]*)/g)) if(!classes.has(name)) unused.add(name)
  }
}
for(const file of assets) if(!references.has(file)) fail('Unreferenced asset '+file)
if(unused.size) console.warn('Review unused CSS classes:',[...unused].join(', '))
for(const file of ['blog/feed.xml','sitemap.xml']){
  const $=load(read(file),{xmlMode:true})
  $('loc,link').each((_,node)=>check(file,$(node).text()))
}
console.log('Checked',pages.size,'pages and',assets.length,'assets')
