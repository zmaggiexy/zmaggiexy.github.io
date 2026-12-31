import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import YAML from 'yaml'
import {marked} from 'marked'
import math from 'marked-katex-extension'
marked.use(math({throwOnError:true}))
const read=p=>fs.readFileSync(p,'utf8').trim()
const list=p=>fs.existsSync(p)?fs.readdirSync(p).sort():[]
export const demo=process.env.SITE_DEMO==='1'
const root='content'
const data=YAML.parse(read('content/site.yml'))
const samples=demo && fs.existsSync('examples/site.yml') ? YAML.parse(read('examples/site.yml')) : {}
const obtain=key=>data[key]?.length ? data[key] : samples[key]||[]
export const topics=['books','films','music','gallery']
export const title=s=>s[0].toUpperCase()+s.slice(1)
export const marks=read('content/clock.csv').split(/\r?\n/).slice(1).map(r=>r.split(',').slice(2,4))
const profile=read('content/Profile.txt').split(/\r?\n/)
const details=profile.filter(x=>x.includes(' — ')).map(s=>s.split(' — ')[1])
export const person={name:profile[0],bio:profile[2],school:profile[5],degree:details[0],start:details[1],end:details[2],mail:details[3],linkedin:'https://'+details[4].replace(/^https?:\/\//,''),github:details[5]}
export const days=JSON.parse(read('content/activity.json'))
export const palette=['#E4C7C5','#AAB997','#77916B','#4D6A50','#263F36']
export const date=(s,monthOnly=false)=>new Date(s+'T00:00:00Z').toLocaleDateString('en-GB',{timeZone:'UTC',month:'short',...monthOnly?{}:{year:'numeric',day:'numeric'}})
export const projects=obtain('projects')
const feed=read('content/Videos.txt')
const cache=JSON.parse(read('content/videos.json'))
const linked=[...new Set(feed.match(/BV[a-zA-Z0-9]{10}/g)||[])].map(id=>cache[id]).filter(Boolean)
export const videos=linked.length?linked:obtain('videos')
export const channel=feed.match(/https:\/\/space\.bilibili\.com\/\d+/)?.[0]||data.bilibili||videos[0]?.owner
export const ranks=Object.fromEntries(topics.slice(0,3).map(t=>[t,obtain(t).slice(0,10)]))
// Keep the original playlist and its existing permalink.
export const playlist=data.playlist
const playlistDir='content/playlists'
const extraPlaylists=list(playlistDir).filter(f=>/\.txt$/i.test(f)).map(file=>{
 const title=path.parse(file).name.replace(/^Playlist\s+-\s+/i,'').trim()
 const id='playlist-'+title.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'')
 const tracks=[]
 for(const [i,line] of read(path.join(playlistDir,file)).split(/\r?\n/).entries()){
  if(!line.trim())continue
  const row=line.trim().replace(/^\d+[.)]\s+/,'')
  const match=row.match(/^(.+?)\s+[-–—]\s+(.+)$/u)
  if(!match)throw Error(file+' line '+(i+1)+' needs Song title - Artist')
  tracks.push({title:match[1].trim(),by:match[2].trim()})
 }
 if(!tracks.length||id==='playlist-')throw Error('Missing playlist name or tracks in '+file)
 return {id,title,tracks,source:path.join(playlistDir,file)}
})
export const playlists=[playlist,...extraPlaylists].filter(Boolean)
if(new Set(playlists.map(p=>p.id)).size!==playlists.length)throw Error('Duplicate playlist name')
const media=new Set()
const sizes=new Map()
const dir='public/media'
fs.mkdirSync(dir,{recursive:true})
const cover=item=>{if(item.cover)media.add(item.cover)}
for(const item of [...videos,...projects,...Object.values(ranks).flat(),playlist].filter(Boolean))cover(item)
for(const t of topics.slice(0,3))if(ranks[t].length)media.add(t+'.jpg')
function docs(type){
 function load(root){
  return list(root+'/'+type).filter(n=>n.endsWith('.md')).map(n=>{
   const source=read(root+'/'+type+'/'+n)
   const m=source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/)
   if(!m)throw Error('Missing front matter: '+n)
   const meta=YAML.parse(m[1])
   if(meta.draft!==false&&root==='content')return
   if(!meta.title||type==='reviews'&&!topics.slice(0,3).includes(meta.category))throw Error('Invalid metadata: '+n)
   cover(meta)
   const verse=type==='notes' && meta.tags?.includes('Poetry')
   const html=marked.parse(m[2],{breaks:!!verse}).replace(/<img src="([^"]+)"/g,(_,f)=>{
    if(f.startsWith('https://'))return _
    const name=decodeURIComponent(f)
    media.add(name)
    return '<img loading="lazy" src="./media/'+encodeURIComponent(name)+'"'
   })
   return {...meta,source:root+'/'+type+'/'+n,id:type+'-'+n.slice(0,-3),html,tags:meta.tags||[]}
  }).filter(Boolean)
 }
 const real=load(root)
 return !real.length&&demo ? load('examples') : real
}
// Group only published translations. Keep each file's original URL.
const groups=Map.groupBy(docs('notes'),n=>n.translationKey || n)
export const notes=Array.from(groups,([key,versions])=>{
 if(versions.length>1){
  const languages=versions.map(v=>v.lang?.split('-')[0])
  if(versions.length!==2 || !languages.includes('en') || !languages.includes('zh')){
   throw Error('Expected one English and one Chinese note for translationKey '+key)
  }
  if(languages[0]==='zh')versions.reverse()
 }
 const tags=[...new Set(versions.flatMap(v=>v.tags))]
 return {...versions[0],tags,versions}
})
export const notePages=notes.flatMap(({versions})=>versions.map(v=>({...v,versions})))
export const reviews=docs('reviews')
export const tags=[...new Set(['Math','CS','AI','Music','Poetry',...notes.flatMap(n=>n.tags)])].filter(t=>notes.some(n=>n.tags.includes(t)))
const colors=['#8ED8F8','#33BCAD','#F6ADCD','#FF9453','#C0ACF9','#FFEA93']
export const tagColor=t=>colors[tags.indexOf(t)%colors.length]
const photos=p=>list(p).filter(f=>/\.(png|jpe?g|webp|avif)$/i.test(f))
const folder=demo&&!photos('content/gallery').length?'examples/gallery':'content/gallery'
export const gallery=photos(folder).map(f=>{
 const label=folder+'/'+path.parse(f).name+'.txt'
 const name='gallery-'+f
 media.add(name)
 return {name,caption:fs.existsSync(label)?read(label):''}
})
for(const [i,file] of [...media].entries()){
 if(path.basename(file)!==file || !/^[^"'<>]+\.(svg|png|webp|jpe?g|avif)$/i.test(file))throw Error('Invalid media filename: '+file)
 let src=file.startsWith('gallery-')?folder+'/'+file.slice(8):'content/media/'+file
 if(!fs.existsSync(src)&&demo)src='examples/media/'+file
 const dst=dir+'/'+file
 if(file.endsWith('.svg'))fs.copyFileSync(src,dst)
 else {
   const raster=sharp(src).rotate().resize({width:1600,height:1600,fit:'inside',withoutEnlargement:true})
   if(file.endsWith('.png'))raster.png({palette:true,quality:94})
   await raster.toFile(dst)
 }
 const {width,height}=await sharp(dst).metadata()
 sizes.set(file,width/height)
}
for(const f of list(dir))if(!media.has(f))fs.unlinkSync(dir+'/'+f)
export const ratio=f=>sizes.get(f)||1
