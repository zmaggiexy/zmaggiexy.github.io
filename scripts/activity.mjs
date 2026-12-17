import fs from 'node:fs'
const store='content/activity.json'
try {
 let page
 if(process.argv[2]) page=fs.readFileSync(process.argv[2],'utf8')
 else {
  const url=fs.readFileSync('content/Profile.txt','utf8').match(/github\.com\/([\w-]+)/)[1]
  const r=await fetch('https://github.com/users/'+url+'/contributions',{signal:AbortSignal.timeout(16000),headers:{'Accept-Language':'en'}})
  if(!r.ok) throw Error('GitHub '+r.status)
  page=await r.text()
 }
 const counts=new Map([...page.matchAll(/for="contribution-day-component-(\d+-\d+)"[^>]*>(No|[\d,]+) contributions? on/gi)].map(m=>[m[1],Number(m[2].replaceAll(',',''))||0]))
 const days=[...page.matchAll(/data-date="([\d-]+)"[^>]*?id="contribution-day-component-(\d+)-(\d+)"[^>]*?data-level="([0-4])"/g)].map(([,date,r,w,l])=>[date,+r,+w,+l,counts.get(r+'-'+w)]).sort((a,b)=>a[0].localeCompare(b[0]))
 if(days.length<360||days.some(d=>d[4]==null)) throw Error('Invalid calendar')
 fs.writeFileSync(store,JSON.stringify(days))
 console.log('Activity through',days.at(-1)[0],days.reduce((a,b)=>a+b[4],0))
} catch(err) {
 console.warn('Using saved activity.',err.message)
 if(!fs.existsSync(store)) process.exitCode=1
}
