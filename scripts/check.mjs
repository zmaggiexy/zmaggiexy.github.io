import fs from 'node:fs'
import assert from 'node:assert/strict'
const html=fs.readFileSync('dist/index.html','utf8')
const pages=new Set(Array.from(html.matchAll(/data-page="([^"]+)"/g),m=>m[1]))
for(const [,target] of html.matchAll(/<a [^>]*href="#([^"]+)"/g))assert(pages.has(target),target)
for(const [,url] of html.matchAll(/src="(\.\/[^"]+)"/g))assert(fs.existsSync('dist/'+decodeURIComponent(url)),url)
for(const [,id] of html.matchAll(/data-page="([^"]+)"/g))assert(!id.includes('template'))
assert(html.includes('class="painting"') && html.includes('italic.woff2'))
const news=html.split('id="headlines"')[1].split('class="colophon"')[0]
const links=[...news.matchAll(/href="([^"]+)"/g)].map(m=>m[1])
assert(!links.some(link=>['#gallery','#projects','#videos'].includes(link)||link.includes('bilibili.com/')))
for(const id of pages){
 if(/^(notes-|reviews-|playlist($|-))/.test(id))assert(links.includes('#'+id),id)
}
if(process.argv.includes('--production')){
 assert(!html.includes('data-demo="yes"'))
 assert(!html.includes('Guitar Physics Master'))
 assert(!html.includes('notes-newton'))
 const photos=fs.readdirSync('content/gallery').filter(name=>/\.(png|jpe?g|webp|avif)$/i.test(name))
 const rendered=Array.from(html.matchAll(/data-photo="\d+"/g))
 assert.equal(rendered.length,photos.length,'Gallery photo count differs from content/gallery')
 for(const file of photos){
   assert(html.includes('src="./media/'+encodeURIComponent('gallery-'+file)+'"'),file)
 }
}
console.log('Checked',pages.size,'pages and all internal links.')
