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
// Each note is listed once in Notes and News, with translations reachable in both directions.
const listed=Array.from(html.matchAll(/<a class="noterow"[^>]+href="#([^"]+)"/g),m=>m[1])
const editions=new Map(Array.from(html.matchAll(/<article [^>]*data-page="(notes-[^"]+)"[^>]*>([\s\S]*?)<\/article>/g),
 ([,id,body])=>[id,Array.from(body.matchAll(/<a href="#([^"]+)"[^>]*hreflang="([^"]+)"/g),m=>[m[1],m[2]])]))
for(const id of pages){
 if(/^(reviews-|playlist($|-))/.test(id))assert(links.includes('#'+id),id)
 if(!id.startsWith('notes-'))continue
 const versions=editions.get(id)
 assert(versions,id)
 if(versions.length){
  assert.deepEqual(versions.map(([,lang])=>lang.split('-')[0]),['en','zh'],id)
  assert(versions.some(([target])=>target===id),id)
  for(const [target] of versions)assert.deepEqual(editions.get(target),versions,id)
 }
 const expected=(!versions.length || versions[0][0]===id) ? 1 : 0
 assert.equal(listed.filter(target=>target===id).length,expected,'Notes: '+id)
 assert.equal(links.filter(target=>target==='#'+id).length,expected,'News: '+id)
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
