import fs from 'node:fs'
import path from 'node:path'
const types={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',svg:'image/svg+xml',avif:'image/avif',ttf:'font/ttf',woff:'font/woff',woff2:'font/woff2'}
function inline(src){
 const file=decodeURIComponent(src.replace(/^\.?\//,''))
 const mime=types[path.extname(file).slice(1).toLowerCase()]
 if(!mime||!fs.existsSync('dist/'+file))throw Error('Missing '+file)
 return 'data:'+mime+';base64,'+fs.readFileSync('dist/'+file,'base64')
}
let html=fs.readFileSync('dist/index.html','utf8')
html=html.replace(/src="(\.\/(?:media|assets)\/[^"]+)"/g,(_,src)=>'src="'+inline(src)+'"')
 .replace(/url\((\.?\/(?:_astro|assets)\/[^)]+)\)/g,(_,src)=>'url('+inline(src)+')')
fs.writeFileSync('Preview.html',html)
