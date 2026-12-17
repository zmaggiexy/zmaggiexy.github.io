import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
const get=url=>execFileSync('curl',['-fsSL','--compressed','--max-time','18','-e','https://www.bilibili.com/',url],{maxBuffer:10*1024*1024})
const f='content/videos.json'
const cache=fs.existsSync(f)?JSON.parse(fs.readFileSync(f)):{}
const list=fs.readFileSync('content/Videos.txt','utf8').match(/BV[a-zA-Z0-9]{10}/g)||[]
for(const id of new Set(list)){
 try{
  const {data}=JSON.parse(get('https://api.bilibili.com/x/web-interface/view?bvid='+id))
  if(!data?.title||data.bvid!==id||!/^https?:\/\/i\d+\.hdslb\.com\//.test(data.pic))throw Error('No response')
  const cover=id+'.jpg'
  const img=get(data.pic.replace('http:','https:'))
  if(img.length<500)throw Error('Image unavailable')
  fs.writeFileSync('content/media/'+cover,img)
  cache[id]={title:data.title,cover,url:'https://www.bilibili.com/video/'+id+'/',owner:'https://space.bilibili.com/'+data.owner.mid}
  console.log(id,data.title)
 }catch{console.warn('Video refresh failed, using cache:',id)}
}
fs.writeFileSync(f,JSON.stringify(cache,null,2))
