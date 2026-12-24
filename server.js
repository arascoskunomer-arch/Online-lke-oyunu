const http=require('http');
const fs=require('fs');
const path=require('path');
const WebSocket=require('ws');
const PORT=process.env.PORT||3000;
const SAVE=path.join(__dirname,'world-state.json');
const seed=[
['ABD','Uçgun',335,28500],['Çin','Toprak',1410,18500],['Brezilya','Mirza',213,2250],['Meksika','Selman',132,2050],['Japonya','Seyit',123,4250],['İran','Eyüp',92.4,425],['Türkiye','Ömer',85.5,1200],['Güney Afrika','Mustafa',75.3,395],['İngiltere','Furkan',68.5,3600],['İtalya','Kerem',58.9,2450],['Irak','Boşta / Komisyon',48,265],['Arjantin','Ediz',46,625],['Fas','Mert',38,152.5],['Kazakistan','Atakan',20,275],['Portekiz','Melih',10.5,300],['İsviçre','Aras',8.9,950],['İskoçya','Baran',5.5,260]
];
function fresh(){const countries={};for(const [name,player,pop,gdp] of seed)countries[name]={name,player,pop,gdp,treasury:Math.round(gdp*.02*10)/10,leader:null,online:false,investment:0,research:0};return{day:1,hour:8,countries,chat:['UDB Online sunucusu başlatıldı.'],events:['Dünya simülasyonu başladı.']}}
let world=fresh();try{if(fs.existsSync(SAVE))world=JSON.parse(fs.readFileSync(SAVE,'utf8'))}catch(e){console.error('Kayıt okunamadı:',e.message)}
const clients=new Map();
function persist(){try{fs.writeFileSync(SAVE,JSON.stringify(world,null,2))}catch(e){console.error('Kayıt yazılamadı:',e.message)}}
function publicState(){const countries={};for(const [n,c] of Object.entries(world.countries))countries[n]={...c};return{type:'snapshot',day:world.day,hour:world.hour,online:clients.size,countries,chat:world.chat.slice(-30),events:world.events.slice(-20)}}
function broadcast(o=publicState()){const data=JSON.stringify(o);for(const ws of clients.keys())if(ws.readyState===WebSocket.OPEN)ws.send(data)}
function event(message){world.events.push(message);world.events=world.events.slice(-30);broadcast({type:'event',message});persist()}
const server=http.createServer((req,res)=>{if(req.url==='/health'){res.writeHead(200,{'content-type':'application/json'});return res.end(JSON.stringify({ok:true,game:'UDB Online',online:clients.size,day:world.day,hour:world.hour}))}if(req.url==='/'||req.url==='/index.html'){res.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store'});return fs.createReadStream(path.join(__dirname,'index.html')).pipe(res)}res.writeHead(404);res.end('Not found')});
const wss=new WebSocket.Server({server});
wss.on('connection',ws=>{clients.set(ws,{country:null});ws.send(JSON.stringify(publicState()));ws.on('message',raw=>{let m;try{m=JSON.parse(raw.toString())}catch{return ws.send(JSON.stringify({type:'error',message:'Geçersiz mesaj.'}))}const session=clients.get(ws);if(!session)return;
if(m.type==='join'){const c=world.countries[m.country];if(!c)return ws.send(JSON.stringify({type:'error',message:'Ülke bulunamadı.'}));if(c.online&&session.country!==m.country)return ws.send(JSON.stringify({type:'error',message:'Bu ülkenin lideri zaten çevrimiçi.'}));if(session.country&&world.countries[session.country]){world.countries[session.country].online=false;world.countries[session.country].leader=null}session.country=m.country;c.online=true;c.leader=c.player;ws.send(JSON.stringify({type:'joined',country:m.country}));world.chat.push('🟢 '+c.player+' ('+m.country+') dünyaya katıldı.');persist();broadcast();return}
if(m.type==='chat'){if(!session.country)return ws.send(JSON.stringify({type:'error',message:'Sohbet için önce ülkenle katıl.'}));const c=world.countries[session.country];const message=String(m.message||'').trim().slice(0,240);if(!message)return;const line='['+c.name+'] '+c.player+': '+message;world.chat.push(line);world.chat=world.chat.slice(-100);broadcast();persist();return}
if(m.type==='action'){if(!session.country)return ws.send(JSON.stringify({type:'error',message:'İşlem yapmak için önce ülkenle katıl.'}));const c=world.countries[session.country];const cost={investment:5,research:3,trade:2,diplomacy:1}[m.action];if(!cost)return;if(c.treasury<cost)return ws.send(JSON.stringify({type:'error',message:'Hazine yetersiz.'}));c.treasury=Math.round((c.treasury-cost)*10)/10;if(m.action==='investment')c.investment++;if(m.action==='research')c.research++;const labels={investment:'yatırım yaptı',research:'araştırma başlattı',trade:'ticaret işlemi başlattı',diplomacy:'diplomatik girişimde bulundu'};event(c.name+' ('+c.player+') '+labels[m.action]+'. Hazine: '+c.treasury+' milyar $.');return}
});ws.on('close',()=>{const s=clients.get(ws);if(s?.country){const c=world.countries[s.country];if(c){c.online=false;c.leader=null;world.chat.push('⚪ '+c.name+' liderinin bağlantısı kesildi.')}}clients.delete(ws);persist();broadcast()})});
setInterval(()=>{world.hour++;if(world.hour>=24){world.hour=0;world.day++;for(const c of Object.values(world.countries))c.treasury=Math.round((c.treasury+c.gdp*.00002)*10)/10;persist()}broadcast()},15000);
server.listen(PORT,()=>console.log('UDB Online server listening on '+PORT));
