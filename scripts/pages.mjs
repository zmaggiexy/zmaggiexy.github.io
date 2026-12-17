import fs from 'node:fs'
const html=fs.readFileSync('dist/index.html','utf8')
if(!html.includes('data-demo="no"'))throw Error('Use the production build for Pages')
if(fs.existsSync('docs')&&!fs.existsSync('docs/.nojekyll'))throw Error('Unexpected contents in docs')
fs.rmSync('docs',{recursive:true,force:true})
fs.cpSync('dist','docs',{recursive:true})
