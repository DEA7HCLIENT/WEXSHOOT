(()=>{
const SERVER=''; // для APK: 'wss://адрес-вашего-сервера'
let ws,on1=0,foe=null,round=0,timer;
const say=t=>$('ns').textContent=t,send=m=>ws&&ws.readyState==1&&ws.send(JSON.stringify(m));
const OFF=['aim','trig','auto','silent','wall','nospread','norec','rapid','one','inf','god','noclip','fly','bring','aura','tpauto','lowg','box','hp','name','dist','lines','skel','arrows','chams','vmx'];
let saved=null;
function clean(){OFF.forEach(k=>M[k]=0);M.speed=M.big=1;CH.god=CH.noclip=CH.inf=CH.cheats=0;CH.ts=1;CH.grav=16}
addEventListener('keydown',e=>{if(on1&&['KeyM','Insert','Backquote','KeyG','KeyH','KeyJ'].includes(e.code))e.stopImmediatePropagation()},true);
function connect(then){if(ws&&ws.readyState==1)return then();
 let name,token;try{name=localStorage.getItem('nick');token=localStorage.getItem('token')}catch(e){}
 const box=$('nick');name=box.value.trim()||name;if(!name)return say('Введите ник');
 token=token||Math.random().toString(36).slice(2)+Date.now().toString(36);
 try{localStorage.setItem('nick',name);localStorage.setItem('token',token)}catch(e){}
 say('Подключение…');ws=new WebSocket(SERVER||(location.protocol=='https:'?'wss://':'ws://')+location.host);
 ws.onopen=()=>send({t:'hello',name,token});ws.onerror=()=>say('Сервер недоступен');ws.onclose=()=>{if(on1){stop();say('Связь потеряна')}};
 ws.onmessage=e=>{const q=JSON.parse(e.data);if(q.t=='ok'){say('Рейтинг: '+q.r);then()}else get(q)}}
function get(q){
 if(q.t=='err'){say(q.text);if(!on1)ws.close()}
 if(q.t=='wait')say(q.code?'Код комнаты: '+q.code:'Ищем соперника…');
 if(q.t=='start'){saved=Object.assign({},M);clean();on1=1;$('net').style.display=$('mm').style.display=$('mod').style.display='none';
  $('mbtn').style.display=$('rad').style.display='none';CON.open=0;$('con').style.display='none';
  setMap('poly','train');targets.forEach(b=>sc.remove(b));targets.length=hitM.length=0;
  foe=bot(0,-60,0);$('score').style.display='block';$('score').textContent=q.enemy+' ('+q.rating+')';foe.userData.n=q.enemy;
  timer=setInterval(()=>send({t:'pos',round,x:px,y:py,z:pz,yaw}),50);$('ov').onclick()}
 if(q.t=='spawn'){round=q.round;[px,,pz]=q.pos;yaw=q.yaw;pitch=py=vx=vy=vz=0;S.hp=100;
  for(const k in S.ammo){S.ammo[k].m=W[k].mag;S.ammo[k].r=W[k].res}
  $('score').textContent=`Вы ${q.score[0]} : ${q.score[1]} ${foe.userData.n}`}
 if(q.t=='enemy'){foe.position.set(...q.pos);foe.userData.x0=q.pos[0];foe.rotation.y=q.yaw+Math.PI}
 if(q.t=='fix'){[px,,pz]=q.pos}
 if(q.t=='hp'){S.hp=q.hp;dmT=now+.5}
 if(q.t=='hit'){$('hm').className=q.head?'h':'';hmT=now+.12}
 if(q.t=='end'){stop();$('net').style.display='block';say(`${q.win?'Победа':'Поражение'}! Рейтинг ${q.r} (${q.d>0?'+':''}${q.d})`);document.exitPointerLock&&document.exitPointerLock()}
 if(q.t=='top')say(q.list.map((u,i)=>`${i+1}. ${u[0]} — ${u[1]} (${u[2]}/${u[3]})`).join('\n'))}
function stop(){on1=0;clearInterval(timer);Object.assign(M,saved);sync();$('score').style.display='none';$('mbtn').style.display=$('rad').style.display='';
 setMap('poly','train');act(0);$('mm').style.display='flex'}
const strike9=strike;strike=(h,w,t)=>on1&&h&&h.object.userData.bot?true:strike9(h,w,t);
const shoot9=shoot;shoot=t=>{if(on1)clean();const f=S.fired,id=S.inv[S.slot];shoot9(t);if(on1&&(S.fired>f||S.swing==t))send({t:'shot',w:id,d:rc.ray.direction.toArray()})};
$('net').insertAdjacentHTML('afterbegin','<input id="nick" placeholder="Ваш ник" maxlength="16"><br><button id="nq">Быстрый матч</button>');
$('ns').style.whiteSpace='pre-line';
$('nick').addEventListener('keydown',e=>e.stopPropagation());
$('monl').onclick=()=>$('net').style.display='block';
$('nq').onclick=()=>connect(()=>send({t:'quick'}));
$('nh').onclick=()=>connect(()=>send({t:'create'}));
$('nj').onclick=()=>connect(()=>send({t:'join',code:$('nc').value.trim()}));
$('mrank').onclick=()=>{$('net').style.display='block';connect(()=>send({t:'top'}))};
$('nx').onclick=()=>{if(ws)ws.close();$('net').style.display='none'};
})();
