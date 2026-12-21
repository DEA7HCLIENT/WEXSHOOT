// Запуск: npm i && npm start, затем открыть http://localhost:3000
const http=require('http'),fs=require('fs'),{WebSocketServer}=require('ws');
const WIN=5,rooms={},online=new Set();let queue=null,db={};
try{db=JSON.parse(fs.readFileSync('ratings.json'))}catch(e){}
const W={glock:[30,400],deagle:[63,140],mp9:[26,857],p90:[26,750],ak:[36,600],m4:[33,666],ssg:[88,48],awp:[115,41],knife:[40,110]};
const BOX=[[-11.8,-9.8,1.4,-7,-5],[9.8,11.8,2.4,-15,-13],[-11.8,-9.8,1.4,-27,-25]];
const srv=http.createServer((q,r)=>{const f=q.url.split('?')[0]=='/net.js'?'net.js':'index.html';
 fs.readFile(f,(e,d)=>{r.writeHead(e?404:200,{'content-type':(f=='net.js'?'text/javascript':'text/html')+';charset=utf-8'});r.end(d)})});
const send=(p,m)=>p.readyState==1&&p.send(JSON.stringify(m));
const num=v=>Number.isFinite(v)?v:0;
// расстояние до пересечения луча с коробкой [x1,x2,высота,z1,z2]
function ray(o,d,b,y0=0){let a=0,z=150;const lo=[b[0],y0,b[3]],hi=[b[1],b[2],b[4]];
 for(let i=0;i<3;i++){let u=(lo[i]-o[i])/d[i],v=(hi[i]-o[i])/d[i];if(u>v)[u,v]=[v,u];a=Math.max(a,u);z=Math.min(z,v)}return a<=z?a:Infinity}
function spawn(m){m.round++;m.p.forEach((p,i)=>{p.pos=[0,0,i?-60:4];p.hp=100;p.seen=Date.now();
 send(p,{t:'spawn',pos:p.pos,yaw:i?Math.PI:0,round:m.round,score:[p.score,m.p[1-i].score]})})}
function start(a,b){const m={p:[a,b],round:0};m.p.forEach((p,i)=>{p.m=m;p.score=0;p.next=0;
 send(p,{t:'start',enemy:m.p[1-i].name,rating:db[m.p[1-i].key].r})});spawn(m)}
function finish(m,w){const l=m.p.find(p=>p!=w),A=db[w.key],B=db[l.key];
 const d=A===B?0:Math.round(32*(1-1/(1+10**((B.r-A.r)/400))));A.r+=d;B.r-=d;A.w++;B.l++;
 fs.writeFile('ratings.json',JSON.stringify(db),()=>{});
 send(w,{t:'end',win:1,r:A.r,d});send(l,{t:'end',win:0,r:B.r,d:-d});w.m=l.m=null}
function leave(p){if(queue==p)queue=null;if(p.code&&rooms[p.code]==p)delete rooms[p.code]}
new WebSocketServer({server:srv,maxPayload:2048}).on('connection',p=>{
 p.on('error',()=>{});
 p.on('close',()=>{leave(p);online.delete(p.key);if(p.m)finish(p.m,p.m.p.find(x=>x!=p))});
 p.on('message',raw=>{let q;try{q=JSON.parse(raw)}catch(e){return}if(!q)return;
  if(q.t=='hello'){if(p.key)return;const name=String(q.name).replace(/[^\p{L}\p{N}_ -]/gu,'').slice(0,16).trim(),key='u:'+name.toLowerCase(),token=String(q.token).slice(0,64);
   if(!name||online.has(key)||(db[key]&&db[key].token!=token))return send(p,{t:'err',text:'Это имя занято'});
   db[key]=db[key]||{name,token,r:1000,w:0,l:0};p.key=key;p.name=name;online.add(key);return send(p,{t:'ok',r:db[key].r})}
  if(!p.key)return;
  if(q.t=='top')return send(p,{t:'top',list:Object.values(db).sort((a,b)=>b.r-a.r).slice(0,10).map(u=>[u.name,u.r,u.w,u.l])});
  const m=p.m;
  if(!m){if(q.t=='quick'){leave(p);if(queue){const o=queue;queue=null;start(o,p)}else{queue=p;send(p,{t:'wait'})}}
   if(q.t=='create'){leave(p);do p.code=String(1000+Math.random()*9000|0);while(rooms[p.code]);rooms[p.code]=p;send(p,{t:'wait',code:p.code})}
   if(q.t=='join'){const o=rooms[q.code];if(!o||o==p)return send(p,{t:'err',text:'Комната не найдена'});leave(o);leave(p);start(o,p)}
   return}
  const e=m.p.find(x=>x!=p),now=Date.now();
  if(q.t=='pos'&&q.round==m.round){const x=num(q.x),y=Math.max(0,Math.min(1.5,num(q.y))),z=num(q.z),dt=Math.min(1,(now-p.seen)/1000);
   if(Math.hypot(x-p.pos[0],z-p.pos[2])>7*dt+1||Math.abs(x)>11||z<-66||z>6)return send(p,{t:'fix',pos:p.pos});
   p.pos=[x,y,z];p.seen=now;send(e,{t:'enemy',pos:p.pos,yaw:num(q.yaw)})}
  if(q.t=='shot'&&Object.hasOwn(W,q.w)&&Array.isArray(q.d)){const[dmg,rpm]=W[q.w];if(now<p.next)return;p.next=now+60000/rpm*.8;
   const d=q.d.slice(0,3).map(num),len=Math.hypot(...d);if(d.length<3||!len)return;d.forEach((v,i)=>d[i]=v/len);
   const o=[p.pos[0],1.7+p.pos[1],p.pos[2]],[x,y,z]=e.pos;
   // хитбоксы: множитель урона, полуширина, низ, верх
   let best=null;for(const[k,r,lo,hi]of[[4,.16,1.44,1.77],[1,.36,.8,1.44],[.75,.22,0,.8]]){
    const t=ray(o,d,[x-r,x+r,y+hi,z-r,z+r],y+lo);if(t<Infinity&&(!best||t<best[1]))best=[k,t]}
   if(!best||(q.w=='knife'&&best[1]>2.6)||BOX.some(b=>ray(o,d,b)<best[1]))return;
   e.hp-=Math.round(dmg*best[0]);send(p,{t:'hit',head:best[0]==4});
   if(e.hp>0)return send(e,{t:'hp',hp:e.hp});
   if(++p.score>=WIN)return finish(m,p);spawn(m)}
 })});
srv.listen(process.env.PORT||3000,()=>console.log('Сервер запущен'));
