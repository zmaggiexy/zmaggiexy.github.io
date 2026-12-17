import fs from 'node:fs'
import assert from 'node:assert/strict'
const html=fs.readFileSync('dist/index.html','utf8')
const pages=new Set(Array.from(html.matchAll(/data-page="([^"]+)"/g),m=>m[1]))
for(const [,target] of html.matchAll(/<a [^>]*href="#([^"]+)"/g))assert(pages.has(target),target)
for(const [,url] of html.matchAll(/src="(\.\/[^"]+)"/g))assert(fs.existsSync('dist/'+decodeURIComponent(url)),url)
for(const [,id] of html.matchAll(/data-page="([^"]+)"/g))assert(!id.includes('template'))
assert(html.includes('class="painting"') && html.includes('italic.woff2'))
if(process.argv.includes('--production')){
 assert(!html.includes('data-demo="yes"'))
 assert(!html.includes('Guitar Physics Master'))
 assert(!html.includes('notes-newton'))
 assert(!fs.existsSync('dist/media/gallery-0.jpg'))
}
console.log('Checked',pages.size,'pages and all internal links.')
