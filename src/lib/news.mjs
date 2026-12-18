import {execFileSync} from 'node:child_process'
import {existsSync,statSync} from 'node:fs'
import {playlists, ranks, topics, title} from './data.mjs'

const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
// Pages checks out a single commit. Read the original publication dates even on a fresh runner.
if(process.env.GITHUB_ACTIONS==='true' && git('rev-parse','--is-shallow-repository')==='true'){
 git('fetch','--unshallow','--no-tags','origin','main')
}
function published(file){
 if(existsSync('.git')){
  const seconds=git('log','-1','--diff-filter=A','--format=%ct','--',file)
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
 time:p.source?published(p.source):Date.parse(p.published+'T00:00:00+08:00')
})).sort((a,b)=>b.time-a.time)
export const features=[...mixes.slice(0,1),...collections]
const latest=Math.max(...features.map(f=>f.time))
export const edition=features.length?localDate(latest,{month:'long',year:'numeric'}):''
for(const f of features){
 f.date=localDate(f.time,{day:'numeric',month:'short',...(localDate(f.time,{year:'numeric'})===localDate(latest,{year:'numeric'})?{}:{year:'numeric'})})
}
