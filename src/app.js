const $ = s => document.querySelector(s)
const all = s => Array.from(document.querySelectorAll(s))
const pages = new Map(all('[data-page]').map(p=>[p.dataset.page,p]))
const memory = new Map()
let current
history.scrollRestoration='manual'
function dial(){
 const dt=new Date(Date.now()+8*3600000)
 const m=dt.getUTCMinutes()
 function hand(selector,angle,end,width){
   const radians=angle*Math.PI/180
   const x=Math.sin(radians), y=-Math.cos(radians)
   const start=Math.min(96/Math.abs(x),41/Math.abs(y),100)
   const el=$(selector)
   el.setAttribute('d','M'+start*x+' '+start*y+' L'+x*end+' '+y*end)
   el.setAttribute('stroke-width',width)
 }
 hand('.hour',dt.getUTCHours()*30+m/2,165,7)
 hand('.minute',m*6,211,3.4)
 $('.dial svg').setAttribute('aria-label',dt.toISOString().slice(11,16)+' Hong Kong time')
}
dial()
setInterval(dial,1000*10)
document.addEventListener('visibilitychange',dial)
const photos=all('[data-photo]')
const dialog=$('dialog')
let index=0
function showPhoto(i){
 index=(i+photos.length)%photos.length
 const source=photos[index].querySelector('img')
 const img=dialog.querySelector('img')
 img.src=source.src;img.alt=source.alt
 if(!dialog.open)dialog.showModal()
}
photos.forEach((p,i)=>p.onclick=()=>showPhoto(i))
$('.prev').onclick=()=>showPhoto(index-1)
$('.next').onclick=()=>showPhoto(index+1)
$('.close').onclick=()=>dialog.close()
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()})
dialog.addEventListener('keydown',e=>{
 if(e.key==='ArrowRight')showPhoto(index+1)
 if(e.key==='ArrowLeft')showPhoto(index-1)
})
function layout(parent,nodes,perRow,gap){
 const width=parent.clientWidth
 if(!width)return
 const lines=[]
 let items=[],sum=0
 for(const node of nodes){
   const ar=Number(node.style.getPropertyValue('--ar'))
   items.push(node);sum+=ar
   if(items.length>=perRow){lines.push([items,sum]);items=[];sum=0}
 }
 if(items.length)lines.push([items,sum])
 for(const [row,total] of lines){
   const height=Math.min((width-gap*(row.length-1))/total, row.length<perRow?width/perRow*(parent.classList.contains('gallery')?1.08:1.30):Infinity)
   for(const el of row)el.style.width=Math.floor(height*Number(el.style.getPropertyValue('--ar'))*100)/100+'px'
 }
}
function sizeGrid(){
 const el=pages.get(current)?.querySelector('.shelf,.gallery')
 if(el){
  layout(el,Array.from(el.querySelectorAll('a,button')),el.clientWidth<670?2:4,parseFloat(getComputedStyle(el).columnGap))
 }
}
window.addEventListener('resize',sizeGrid)
for(const b of all('[data-filter]')){
 b.onclick=()=>{
  const tag=b.dataset.filter
  all('[data-filter]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn===b)))
  all('[data-tags]').forEach(el=>el.hidden=tag!=='All'&&!JSON.parse(el.dataset.tags).includes(tag))
  window.scrollTo(0,0)
 }
}
// Keep the cover link on its own page. Only its visible label fades over the painting.
const indexPage=pages.get('index')
const stamp=$('.cover .stamp').cloneNode(true)
stamp.setAttribute('aria-hidden','true')
indexPage.prepend(stamp)
function route(){
 let key
 try{key=decodeURIComponent(location.hash.slice(1))}catch{}
 if(key==='bilibili')key='videos'
 const news=key==='news'
 if(!pages.has(key))key='cover'
 if(key==='cover'&&current===key){window.scrollTo(0,news?$('#headlines').offsetTop:0);return}
 if(current===key)return
 if(current)memory.set(current,scrollY)
 const entering=current==='cover'&&key==='index'
 indexPage.classList.toggle('arriving',entering)
 if(entering)dial()
 current=key
 dialog.close()
 for(const [id,el] of pages)el.hidden=key!==id
 const el=pages.get(key)
 $('.mast').hidden=el.matches('.full')
 const heading=key==='cover'?'Maggie Zheng':el.querySelector('h1')?.textContent
 document.title=(document.body.dataset.demo==='yes'?'Preview · ':'')+(heading|| (key==='index'?'Index':'Flowers in a Bowl'))
 sizeGrid()
 el.tabIndex=-1;el.focus({preventScroll:true})
 if(key==='cover')memory.set('cover',news?$('#headlines').offsetTop:0)
 window.scrollTo(0,memory.get(key)||0)
}
window.addEventListener('hashchange',route)
route()
document.fonts.ready.then(()=>{sizeGrid();if(memory.has(current))window.scrollTo(0,memory.get(current))})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!dialog.open){
   const target=pages.get(current).querySelector('.return,.back')
   if(target)target.click()
   else if(current!=='cover')location.hash=current==='index'?'cover':'index'
 }
 if(e.key==='Enter'&&current==='cover'&&scrollY<innerHeight*0.5&&!e.target.closest('button,a'))location.hash='index'
})
$('.index').addEventListener('click',e=>{if(!e.target.closest('a'))location.hash='cover'})

const motion=()=>matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'
$('.down').onclick=()=>window.scrollTo({top:$('#headlines').offsetTop,behavior:motion()})
$('#toTop').onclick=()=>window.scrollTo({top:0,behavior:motion()})

$('#openNews').onclick=()=>{location.hash='news'}

// Keep wheel, keyboard and touch scrolling native. Only the cover yields and settles.
{
 const sheet=$('#headlines'), front=$('.front')
 const reduce=matchMedia('(prefers-reduced-motion:reduce)')
 let touched=false, timer, lastY=0, direction=1
 function settle(){
   if(current!=='cover'||reduce.matches||touched)return
   const h=sheet.offsetTop,y=scrollY
   if(y<=1||y>=h-1)return
   const threshold=Math.min(142,h*.17)
   const reveal=direction>0 ? y>=threshold : y>h-threshold
   window.scrollTo({top:reveal?h:0,behavior:'smooth'})
 }
 function paint(){
   clearTimeout(timer)
   if(current!=='cover'||reduce.matches)return
   const h=sheet.offsetTop,y=Math.max(0,scrollY)
   if(y!==lastY)direction=Math.sign(y-lastY)
   lastY=y
   const p=Math.min(1,y/h)
   // Slow the leading edge, then bring it level with the real document at News.
   const lag=.82*h*p*(1-p)**3
   sheet.style.setProperty('--lag',lag+'px')
   front.style.setProperty('--shade',String(.32*p))
   front.style.setProperty('--hint',String(Math.max(0,1-7*p)))
   if(!touched&&y>1&&y<h-1)timer=setTimeout(settle,150)
 }
 function release(){if(touched){touched=false;paint()}}
 window.addEventListener('pointerdown',()=>{touched=true;clearTimeout(timer)},{passive:true})
 window.addEventListener('pointerup',release,{passive:true})
 window.addEventListener('pointercancel',release,{passive:true})
 window.addEventListener('touchstart',()=>{touched=true;clearTimeout(timer)},{passive:true})
 window.addEventListener('touchmove',()=>{touched=true;clearTimeout(timer)},{passive:true})
 window.addEventListener('touchend',release,{passive:true})
 window.addEventListener('touchcancel',release,{passive:true})
 window.addEventListener('scroll',paint,{passive:true})
 window.addEventListener('resize',paint)
 window.addEventListener('hashchange',paint)
 reduce.addEventListener('change',paint)
 paint()
}
