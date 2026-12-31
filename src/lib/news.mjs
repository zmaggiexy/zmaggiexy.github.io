import {execFileSync} from 'node:child_process'
import {existsSync,statSync,readFileSync} from 'node:fs'
import {playlists, ranks, topics, title, notes, reviews} from './data.mjs'

import {parse} from 'yaml'

const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
// Pages checks out a single commit. Read the original publication dates even on a fresh runner.
if(process.env.GITHUB_ACTIONS==='true' && git('rev-parse','--is-shallow-repository')==='true'){
 git('fetch','--unshallow','--no-tags','origin','main')
}
function published(file){
 if(existsSync('.git')){
  // A saved draft can predate its first public version.
  const firstPublic=file.endsWith('.md') && git('log','--reverse','--format=%ct',
   '-G^draft:[[:space:]]*false','--',file).split('\n')[0]
  const seconds=firstPublic || git('log','-1','--diff-filter=A','--format=%ct','--',file)
  if(seconds)return Number(seconds)*1000
 }
 return statSync(file).mtimeMs
}
const localDate=(time,fields)=>new Date(time).toLocaleDateString('en-GB',{timeZone:'Asia/Hong_Kong',...fields})
const collections=topics.slice(0,3).filter(t=>ranks[t].length).map(t=>({
 label:title(t),headline:'My Top 10 '+(t==='music'?'Albums':title(t)),href:'#top-'+t,cover:t+'.jpg',
 time:published('content/media/'+t+'.jpg')
}))
const mixes=playlists.map(p=>({
 label:'Playlist',headline:p.title,href:p.url||'#'+p.id,cover:p.cover,
 time:p.source?published(p.source):Date.parse(p.published)
}))
const articles=[...notes,...reviews].map(item=>({
 label:item.id.startsWith('notes-')?'Note':title(item.category),
 headline:item.title,href:'#'+item.id,cover:item.cover,
 time:item.versions ? Math.min(...item.versions.map(v=>published(v.source))) : published(item.source)
}))
export const features=[...articles,...mixes,...collections].sort((a,b)=>b.time-a.time)
const updates=(parse(readFileSync('content/news.yml','utf8')) || []).map(({month,label,headline})=>{
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)||!label||!headline)throw Error('Invalid update in content/news.yml')
 const time=Date.parse(month+'-01T00:00:00+08:00')
 return {time,label,headline,date:localDate(time,{month:'short',year:'numeric'})}
})
export const rows=[...features.slice(4),...updates].sort((a,b)=>b.time-a.time)
const latest=Math.max(...features.concat(updates).map(f=>f.time))
export const edition=Number.isFinite(latest)?localDate(latest,{month:'long',year:'numeric'}):''
for(const f of features){
 f.date=localDate(f.time,{day:'numeric',month:'short',...(localDate(f.time,{year:'numeric'})===localDate(latest,{year:'numeric'})?{}:{year:'numeric'})})
}
