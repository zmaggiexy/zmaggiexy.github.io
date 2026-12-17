import fs from 'node:fs'
const file='dist/index.html'
let html=fs.readFileSync(file,'utf8').replace(/url\(\/(assets|_astro)\//g,'url(./$1/')
if(!html.includes('class="painting"')||!html.includes('url(./assets/italic.woff2)'))throw Error('Missing cover or font')
for(const [,url] of html.matchAll(/url\(\.\/([^\)]+)\)/g)){
 if(!fs.existsSync('dist/'+url))throw Error('Not bundled: '+url)
}
fs.writeFileSync(file,html)
fs.writeFileSync('dist/.nojekyll','')
