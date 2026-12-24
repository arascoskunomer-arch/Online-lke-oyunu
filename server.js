const http=require('http');
const fs=require('fs');
const path=require('path');
const WebSocket=require('ws');
const allCountries=require('world-countries');
const PORT=process.env.PORT||3000;
const BUILD=process.env.RENDER_GIT_COMMIT||process.env.COMMIT_REF||'local';
const SAVE=path.join(__dirname,'world-state.json');
const seed=[
['ABD','Uçgun',335,28500],['Çin','Toprak',1410,18500],['Brezilya','Mirza',213,2250],['Meksika','Selman',132,2050],['Japonya','Seyit',123,4250],['İran','Eyüp',92.4,425],['Türkiye','Ömer',85.5,1200],['Güney Afrika','Mustafa',75.3,395],['İngiltere','Furkan',68.5,3600],['İtalya','Kerem',58.9,2450],['Irak','Boşta / Komisyon',48,265],['Arjantin','Ediz',46,625],['Fas','Mert',38,152.5],['Kazakistan','Atakan',20,275],['Portekiz','Melih',10.5,300],['İsviçre','Aras',8.9,950],['İskoçya','Baran',5.5,260]
];
const playable=new Map(seed.map(x=>[x[0],x]));
const aliases={'United States':'ABD','United Kingdom':'İngiltere','Türkiye':'Türkiye','Turkey':'Türkiye','Iran':'İran','Iraq':'Irak','South Africa':'Güney Afrika','Switzerland':'İsviçre','Scotland':'İskoçya','China':'Çin','Japan':'Japonya','Brazil':'Brezilya','Mexico':'Meksika','Argentina':'Arjantin','Morocco':'Fas','Kazakhstan':'Kazakistan','Portugal':'Portekiz','Italy':'İtalya'};
function trName(c){return aliases[c.name.common]||c.translations?.tur?.common||c.name.common}
function countryList(){const list=allCountries.filter(c=>c.unMember||c.independent).map(c=>({name:trName(c),english:c.name.common,lat:c.latlng?.[0]??0,lon:c.latlng?.[1]??0,code:c.cca2,playable:playable.has(trName(c))})).filter(c=>c.name);const coords={'İskoçya':[56,-4],'İngiltere':[52,-1],'ABD':[39,-98],'Çin':[35,103],'Brezilya':[-10,-52],'Meksika':[23,-102],'Japonya':[36,138],'İran':[32,53],'Türkiye':[39,35],'Güney Afrika':[-29,24],'İtalya':[42,12],'Irak':[33,44],'Arjantin':[-34,-64],'Fas':[32,-6],'Kazakistan':[48,68],'Portekiz':[39,-8],'İsviçre':[47,8]};for(const p of seed){if(!list.some(c=>c.name===p[0])){const xy=coords[p[0]]||[0,0];list.push({name:p[0],english:p[0],lat:xy[0],lon:xy[1],code:'',playable:true})}}return list}
function fresh(){const countries={};for(const c of countryList()){const p=playable.get(c.name);countries[c.name]={name:c.name,english:c.english,lat:c.lat,lon:c.lon,code:c.code,pop:p?.[2]||1,gdp:p?.[3]||25,treasury:p?Math.max(20,Math.round(p[3]*.025*100)/100):20,leader:null,online:false,human:!!p,ai:!p,investment:0,research:0,relations:0,taxRate:15,welfare:1,industry:0,stability:70,pin:null}}return{day:1,hour:8,countries,chat:['UDB World sunucusu başlatıldı.'],events:['Dünya simülasyonu başladı.']}}
let world=fresh();try{if(fs.existsSync(SAVE)){const saved=JSON.parse(fs.readFileSync(SAVE,'utf8'));world={...world,...saved,countries:{...fresh().countries,...(saved.countries||{})}}}}catch(e){console.error('Kayıt okunamadı:',e.message)}
if((world.economyVersion||0)<4){
 for(const c of Object.values(world.countries)){
  const baseline=Math.max(20,c.gdp*.02);
  c.treasury=Math.round(Math.max(Number(c.treasury)||0,baseline)*100)/100;
 }
 world.economyVersion=4;persist()
}
for(const c of Object.values(world.countries)){
 if(!Number.isFinite(c.taxRate))c.taxRate=15;if(!Number.isFinite(c.welfare))c.welfare=1;if(!Number.isFinite(c.industry))c.industry=0;if(!Number.isFinite(c.stability))c.stability=70;
 if(typeof c.pin!=='string')c.pin=null;if(!Number.isFinite(c.investment))c.investment=0;if(!Number.isFinite(c.research))c.research=0;if(!Number.isFinite(c.relations))c.relations=0;if(!Number.isFinite(c.score))c.score=0;
 c.budget=c.budget||{defense:15,health:20,education:20,infrastructure:20,social:15,research:10};
 c.buildings=c.buildings||{farm:0,power:0,factory:0,port:0,hospital:0,university:0};
 c.financeHistory=Array.isArray(c.financeHistory)?c.financeHistory:[];
 c.taxes=c.taxes||{income:15,corporate:18,customs:5,vat:18};
 c.centralRate=Number.isFinite(c.centralRate)?c.centralRate:5;c.reserves=Number.isFinite(c.reserves)?c.reserves:Math.max(10,c.gdp*.08);
 c.inflation=Number.isFinite(c.inflation)?c.inflation:4;c.currencyIndex=Number.isFinite(c.currencyIndex)?c.currencyIndex:100;
 c.support=Number.isFinite(c.support)?c.support:60;c.militaryPower=Number.isFinite(c.militaryPower)?c.militaryPower:25;c.readiness=Number.isFinite(c.readiness)?c.readiness:20;c.cyberDefense=Number.isFinite(c.cyberDefense)?c.cyberDefense:10;c.activePersonnel=Number.isFinite(c.activePersonnel)?c.activePersonnel:Math.max(5000,Math.round(c.pop*180));c.reservePersonnel=Number.isFinite(c.reservePersonnel)?c.reservePersonnel:Math.max(10000,Math.round(c.pop*350));c.training=Number.isFinite(c.training)?c.training:20;c.equipmentIndex=Number.isFinite(c.equipmentIndex)?c.equipmentIndex:20;c.militaryUpkeep=Number.isFinite(c.militaryUpkeep)?c.militaryUpkeep:0;
 c.tech=c.tech||{defense:0,software:0,green:0,logistics:0,medicine:0};c.patents=Array.isArray(c.patents)?c.patents:[];
 c.zones=Array.isArray(c.zones)?c.zones:[];c.queue=Array.isArray(c.queue)?c.queue:[];c.notifications=Array.isArray(c.notifications)?c.notifications:[];
 c.electionAt=Number.isFinite(c.electionAt)?c.electionAt:world.day+30;
}
world.alliances=Array.isArray(world.alliances)?world.alliances:[];
world.wars=Array.isArray(world.wars)?world.wars:[];
world.loans=Array.isArray(world.loans)?world.loans:[];
world.proposals=Array.isArray(world.proposals)?world.proposals:[];
world.news=Array.isArray(world.news)?world.news:[];
world.history=Array.isArray(world.history)?world.history:[];
world.markets=world.markets||{
 oil:{price:82,supply:100,demand:100},gas:{price:36,supply:100,demand:100},food:{price:100,supply:100,demand:100},
 rareEarths:{price:145,supply:65,demand:100},chips:{price:220,supply:70,demand:100}
};
world.settings=world.settings||{season:1,startedAt:Date.now()};
world.minute=Number.isFinite(world.minute)?world.minute:0;
world.tradeRoutes=Array.isArray(world.tradeRoutes)?world.tradeRoutes:[];
world.privateInbox=world.privateInbox||{};
world.secretPacts=Array.isArray(world.secretPacts)?world.secretPacts:[];
world.commonFund=Number.isFinite(world.commonFund)?world.commonFund:500;
world.objectives=world.objectives||{};
const objectivePool=[
 {kind:'treasury',text:'5 oyun günü içinde hazineyi başlangıç seviyesinin üstünde tut.',reward:30},
 {kind:'stability',text:'Halk desteğini ve istikrarı 75 seviyesinin üzerine çıkar.',reward:25},
 {kind:'technology',text:'Bir teknoloji dalında en az 2 seviye ilerle.',reward:35},
 {kind:'diplomacy',text:'En az 2 diplomatik ilişki geliştir.',reward:20},
 {kind:'industry',text:'Sanayi seviyeni 2 artır.',reward:30}
];
for(const [name,c] of Object.entries(world.countries)){if(c.human&&!world.objectives[name]){const o=objectivePool[Math.floor(Math.random()*objectivePool.length)];world.objectives[name]={...o,goal:o.kind==='treasury'?c.treasury+Math.max(10,c.gdp*.0001):null,startDay:world.day,complete:false};}}
for(const c of Object.values(world.countries)){c.online=false;c.leader=null;}
const clients=new Map();
function persist(){try{fs.writeFileSync(SAVE,JSON.stringify(world,null,2))}catch(e){console.error('Kayıt yazılamadı:',e.message)}}
function publicState(viewerCountry=null){
 const visible=Object.fromEntries(Object.entries(world.countries).map(([name,c])=>{
  const {pin,treasury,reserves,research,tech,militaryPower,readiness,cyberDefense,activePersonnel,reservePersonnel,training,equipmentIndex,militaryUpkeep,budget,taxes,centralRate,inflation,currencyIndex,notifications,lastIncome,lastExpenses,lastNet,lastProjectIncome,financeHistory,...publicCountry}=c;
  return[name,{...publicCountry,securityIndex:Math.round((num(c.militaryPower)*.6+num(c.readiness)*.4)*10)/10}];
 }));
 if(viewerCountry&&world.countries[viewerCountry]){const {pin,...own}=world.countries[viewerCountry];visible[viewerCountry]=own;}
 return{type:'snapshot',build:BUILD,day:world.day,hour:world.hour,minute:world.minute,online:clients.size,countries:visible,chat:world.chat.slice(-50),events:world.events.slice(-30),news:world.news.slice(-15),markets:world.markets,tradeRoutes:world.tradeRoutes,commonFund:world.commonFund,alliances:world.alliances,wars:world.wars,loans:world.loans,proposals:world.proposals,history:world.history.slice(-30),season:world.settings.season,objective:viewerCountry?(world.objectives[viewerCountry]||null):null,activeLeaders:Object.values(world.countries).filter(c=>c.human&&c.online).length,playableCountries:[...playable.keys()]};
}
function broadcast(){for(const [ws,session] of clients.entries())if(ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify(publicState(session.country)))}
function event(message){world.events.push({day:world.day,hour:world.hour,message});world.events=world.events.slice(-50);persist();broadcast()}
function num(v,d=0){const n=Number(v);return Number.isFinite(n)?n:d}
function clamp(v,min,max){return Math.max(min,Math.min(max,num(v,min)))}
function notice(country,message){if(!country)return;const c=world.countries[country];if(!c)return;c.notifications.push({day:world.day,hour:world.hour,message});c.notifications=c.notifications.slice(-30)}
function addNews(headline,body){world.news.push({day:world.day,headline,body});world.news=world.news.slice(-60);world.events.push({day:world.day,hour:world.hour,message:headline+' — '+body});world.events=world.events.slice(-60)}
function snapshot(){world.history.push({day:world.day,treasury:Object.values(world.countries).filter(c=>c.human).reduce((a,c)=>a+c.treasury,0),gdp:Object.values(world.countries).filter(c=>c.human).reduce((a,c)=>a+c.gdp,0),wars:world.wars.filter(w=>w.status==='active').length,alliances:world.alliances.length});world.history=world.history.slice(-180)}
function marketTick(){for(const item of Object.values(world.markets)){const imbalance=(item.demand-item.supply)/Math.max(20,item.supply);item.price=Math.round(clamp(item.price*(1+imbalance*.025),10,1000)*100)/100;item.supply=clamp(item.supply+(Math.random()-.5)*2,20,180);item.demand=clamp(item.demand+(Math.random()-.5)*2,20,180)}}
function applyGlobalShock(){const shocks=[
 ['Enerji arzı daraldı','Enerji maliyetleri yükseldi.','oil',1.16],
 ['Kuraklık dalgası','Gıda arzı geriledi.','food',1.18],
 ['Teknoloji sıçraması','Yarı iletken talebi arttı.','chips',1.12],
 ['Finansal dalgalanma','Küresel talep ve piyasa güveni geriledi.','rareEarths',.92],
 ['Tedarik zinciri rahatladı','Enerji ve lojistik maliyetleri hafifledi.','gas',.90]
 ];const x=shocks[Math.floor(Math.random()*shocks.length)];world.markets[x[2]].price=Math.round(world.markets[x[2]].price*x[3]*100)/100;
 for(const c of Object.values(world.countries)){c.stability=clamp(c.stability+(x[3]>1?-1:1),0,100);notice(c.name,x[0]+': '+x[1])}
 addNews('KÜRESEL ŞOK: '+x[0],x[1]);}
const server=http.createServer((req,res)=>{const pathname=(req.url||'/').split('?')[0];if(pathname==='/snapshot'){res.writeHead(200,{'content-type':'application/json; charset=utf-8','content-disposition':'attachment; filename="udb-world-public-snapshot.json"','cache-control':'no-store'});return res.end(JSON.stringify(publicState(),null,2))}if(pathname==='/health'){res.writeHead(200,{'content-type':'application/json'});return res.end(JSON.stringify({ok:true,game:'UDB World',countries:Object.keys(world.countries).length,online:clients.size,day:world.day,hour:world.hour,minute:world.minute,build:BUILD}))}const assets={'/':'index.html','/index.html':'index.html','/app.webmanifest':'app.webmanifest','/icon.svg':'icon.svg','/sw.js':'sw.js'};const file=assets[pathname];if(req.method==='GET'&&file){const types={'.html':'text/html; charset=utf-8','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.js':'text/javascript; charset=utf-8'};res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream','cache-control':file==='sw.js'?'no-cache':'no-store'});return fs.createReadStream(path.join(__dirname,file)).on('error',()=>{res.writeHead(500);res.end('UDB asset missing: '+file)}).pipe(res)}res.writeHead(404);res.end('Not found')});
const wss=new WebSocket.Server({server});
wss.on('connection',ws=>{clients.set(ws,{country:null});ws.send(JSON.stringify(publicState()));ws.on('message',raw=>{let m;try{m=JSON.parse(raw.toString())}catch{return ws.send(JSON.stringify({type:'error',message:'Geçersiz mesaj.'}))}const session=clients.get(ws);if(!session)return;
if(m.type==='request_snapshot'){ws.send(JSON.stringify(publicState(m.country)));return}
if(m.type==='join'){const c=world.countries[m.country];if(!c||!c.human)return ws.send(JSON.stringify({type:'error',message:'Yalnızca 17 oyuncu ülkesinden birini seçebilirsin.'}));const pin=String(m.pin||'').trim();if(!/^\d{4,8}$/.test(pin))return ws.send(JSON.stringify({type:'error',message:'4–8 haneli ülke PIN kodu gir.'}));if(c.pin&&c.pin!==pin)return ws.send(JSON.stringify({type:'error',message:'Bu ülkenin PIN kodu yanlış.'}));if(c.online&&session.country!==m.country)return ws.send(JSON.stringify({type:'error',message:'Bu ülkenin lideri zaten çevrimiçi.'}));if(!c.pin)c.pin=pin;if(session.country&&world.countries[session.country]&&session.country!==m.country){world.countries[session.country].online=false;world.countries[session.country].leader=null}session.country=m.country;c.online=true;c.leader=playable.get(m.country)[1];const inbox=world.privateInbox[m.country]||[];ws.send(JSON.stringify({type:'joined',country:m.country,objective:world.objectives[m.country]||null,inbox}));world.privateInbox[m.country]=[];world.chat.push('🟢 '+c.leader+' ('+m.country+') dünyaya katıldı.');persist();broadcast();ws.send(JSON.stringify(publicState()));return}
if(m.type==='chat'){if(!session.country)return ws.send(JSON.stringify({type:'error',message:'Sohbet için önce ülkenle katıl.'}));const c=world.countries[session.country];const message=String(m.message||'').trim().slice(0,240);if(!message)return;world.chat.push('['+c.name+'] '+c.leader+': '+message);world.chat=world.chat.slice(-100);persist();broadcast();return}
if(m.type==='action'){
 if(!session.country)return ws.send(JSON.stringify({type:'error',message:'İşlem yapmak için önce ülkenle katıl.'}));
 const c=world.countries[session.country],a=String(m.action||''),target=world.countries[String(m.target||'')],cost=num(m.cost,0);
 const charge=(n)=>{if(c.treasury<n)throw new Error('Hazine yetersiz.');c.treasury=Math.round((c.treasury-n)*100)/100};const costOf=(rate,min=.1)=>Math.max(min,c.gdp*rate);
 try{
  if(a==='investment'){charge(costOf(.00065,.25));c.investment++;c.gdp+=2;event(c.name+' altyapı yatırımı yaptı.')}
  else if(a==='research'){charge(costOf(.0005,.2));c.research++;c.gdp+=1;event(c.name+' araştırma bütçesini artırdı.')}
  else if(a==='trade'){const tradeCost=costOf(.0002,.1);charge(tradeCost);const returnValue=tradeCost*1.12;c.treasury+=returnValue;c.gdp+=Math.max(.02,c.gdp*.00001);event(c.name+' ticaret anlaşması yaptı; net gelir '+(returnValue-tradeCost).toFixed(2)+' Mr $.')}
  else if(a==='diplomacy'){charge(costOf(.00018,.1));c.relations++;c.stability=clamp(c.stability+1,0,100);event(c.name+' diplomatik temas kurdu.')}
  else if(a==='industry'){charge(costOf(.001,.4));c.industry++;c.gdp+=2.5;event(c.name+' sanayi kapasitesini büyüttü.')}
  else if(a==='welfare'){charge(costOf(.00028,.1));c.welfare++;c.stability=clamp(c.stability+5,0,100);c.support=clamp(c.support+2,0,100);event(c.name+' sosyal destek programını genişletti.')}
  else if(a==='tax_raise'){c.taxRate=clamp(c.taxRate+2,5,40);c.stability=clamp(c.stability-2,0,100);event(c.name+' genel vergi oranını artırdı.')}
  else if(a==='tax_lower'){c.taxRate=clamp(c.taxRate-2,5,40);c.stability=clamp(c.stability+2,0,100);event(c.name+' genel vergi oranını azalttı.')}
  else if(a==='budget'){const b=m.budget||{},keys=['defense','health','education','infrastructure','social','research'];const vals=keys.map(k=>clamp(b[k],0,100));if(Math.abs(vals.reduce((x,y)=>x+y,0)-100)>0.01)throw new Error('Bütçe yüzdelerinin toplamı 100 olmalı.');c.budget=Object.fromEntries(keys.map((k,i)=>[k,vals[i]]));event(c.name+' bütçe dağılımını değiştirdi.')}
  else if(a==='central_rate'){c.centralRate=clamp(m.rate,0,40);c.inflation=clamp(c.inflation+(c.centralRate>10?-.25:.15),0,80);event(c.name+' politika faizini %'+c.centralRate+' yaptı.')}
  else if(a==='print_money'){const amount=clamp(m.amount,1,Math.min(500,c.gdp*.03));c.treasury+=amount;c.inflation=clamp(c.inflation+amount/Math.max(50,c.gdp)*30,0,100);c.currencyIndex=clamp(c.currencyIndex-amount/Math.max(50,c.gdp)*80,10,150);event(c.name+' para arzını artırdı; enflasyon baskısı yükseldi.')}
  else if(a==='reserves'){const amount=clamp(m.amount,1,Math.min(300,c.treasury));charge(amount);c.reserves+=amount;c.currencyIndex=clamp(c.currencyIndex+amount/Math.max(10,c.gdp)*10,10,150);event(c.name+' rezervlerini güçlendirdi.')}
  else if(a==='tax_reform'){const k=String(m.kind||'income');if(!['income','corporate','customs','vat'].includes(k))throw new Error('Vergi türü geçersiz.');c.taxes[k]=clamp(m.rate,0,50);event(c.name+' '+k+' vergisini %'+c.taxes[k]+' olarak güncelledi.')}
  else if(a==='loan'){if(!target||target.name===c.name)throw new Error('Kredi veren ülkeyi seç.');const amount=clamp(m.amount,1,Math.min(1000,c.gdp*.05));if(target.treasury<amount)throw new Error('Karşı ülkenin hazinesi yetersiz.');target.treasury-=amount;c.treasury+=amount;world.loans.push({id:Date.now()+Math.random(),from:target.name,to:c.name,amount,remaining:amount,dueDay:world.day+clamp(m.days,1,60),interestRate:clamp(c.centralRate+2,1,30),status:'active'});notice(target.name,c.name+' ülkesine '+amount+' Mr $ kredi verildi.');event(c.name+', '+target.name+' ülkesinden vadeli kredi aldı.')}
  else if(a==='repay_loan'){const loan=world.loans.find(x=>x.to===c.name&&x.status==='active'&&String(x.id)===String(m.id));if(!loan)throw new Error('Aktif kredi bulunamadı.');const total=Math.round(loan.remaining*(1+(loan.interestRate||2)/100)*100)/100;charge(total);world.countries[loan.from].treasury+=total;loan.status='repaid';event(c.name+' kredi borcunu kapattı.')}
  else if(a==='alliance_create'){if(world.alliances.some(x=>x.members.includes(c.name)))throw new Error('Zaten bir ittifaktasın.');const name=String(m.name||'Yeni İttifak').slice(0,32);world.alliances.push({id:Date.now(),name,leader:c.name,members:[c.name],pending:[],createdDay:world.day});event(c.name+' "'+name+'" ittifakını kurdu.')}
  else if(a==='alliance_invite'){const al=world.alliances.find(x=>x.leader===c.name);if(!al)throw new Error('Yalnızca ittifak lideri davet gönderebilir.');if(!target||target.name===c.name||al.members.includes(target.name))throw new Error('Geçerli bir hedef ülke seç.');if(al.members.length>=5)throw new Error('İttifak en fazla 5 ülke olabilir.');al.pending=Array.from(new Set([...al.pending,target.name]));notice(target.name,c.name+' seni "'+al.name+'" ittifakına davet etti.');event(c.name+' ittifak daveti gönderdi.')}
  else if(a==='alliance_accept'){const al=world.alliances.find(x=>x.pending.includes(c.name));if(!al)throw new Error('Bekleyen ittifak daveti yok.');if(al.members.length>=5)throw new Error('İttifak dolu.');al.pending=al.pending.filter(x=>x!==c.name);al.members.push(c.name);event(c.name+' "'+al.name+'" ittifakına katıldı.')}
  else if(a==='alliance_leave'){const al=world.alliances.find(x=>x.members.includes(c.name));if(!al)throw new Error('Bir ittifakta değilsin.');al.members=al.members.filter(x=>x!==c.name);if(al.members.length<2)world.alliances=world.alliances.filter(x=>x.id!==al.id);event(c.name+' ittifaktan ayrıldı.')}
  else if(a==='proposal_create'){const kind=String(m.kind||'trade');if(!['trade','climate','common_fund','sanctions','relief'].includes(kind))throw new Error('Tasarı türü geçersiz.');world.proposals.push({id:Date.now()+Math.random(),kind,title:String(m.title||kind).slice(0,80),author:c.name,day:world.day,yes:[],no:[],status:'open'});event(c.name+' uluslararası kurulda yeni tasarı sundu.')}
  else if(a==='vote'){const p=world.proposals.find(x=>String(x.id)===String(m.id)&&x.status==='open');if(!p)throw new Error('Açık tasarı bulunamadı.');p.yes=p.yes.filter(x=>x!==c.name);p.no=p.no.filter(x=>x!==c.name);(m.vote==='yes'?p.yes:p.no).push(c.name);const votes=p.yes.length+p.no.length;const eligible=Math.max(1,Object.values(world.countries).filter(x=>x.human&&x.online).length);if(votes>=eligible){p.status=p.yes.length>p.no.length?'passed':'rejected';if(p.status==='passed'){if(p.kind==='common_fund'){world.commonFund+=250;for(const x of Object.values(world.countries))x.stability=clamp(x.stability+1,0,100);}if(p.kind==='climate')for(const x of Object.values(world.countries))x.gdp+=.05;if(p.kind==='sanctions'&&target)target.stability=clamp(target.stability-4,0,100)}}event(c.name+' tasarı için '+(m.vote==='yes'?'kabul':'ret')+' oyu kullandı.')}
  else if(a==='intel'){if(!target)throw new Error('İncelenecek ülkeyi seç.');charge(costOf(.00012,.1));ws.send(JSON.stringify({type:'intel_result',target:target.name,report:{treasury:target.treasury,gdp:target.gdp,stability:target.stability,research:target.research,militaryPower:target.militaryPower,day:world.day}}));event(c.name+' ülkesinin istihbarat raporu güncellendi.')}
  else if(a==='military_invest'){charge(costOf(.00055,.25));c.militaryPower=clamp(c.militaryPower+5,0,1000);c.equipmentIndex=clamp(c.equipmentIndex+3,0,100);c.budget.defense=clamp(c.budget.defense+1,0,100);event(c.name+' savunma kapasitesini geliştirdi.')}else if(a==='recruit'){const amount=clamp(m.amount,1000,100000);const cost=Math.max(.1,c.gdp*.000015*(amount/10000));charge(cost);c.activePersonnel+=amount;c.militaryPower=clamp(c.militaryPower+amount/25000,0,1000);c.militaryUpkeep=Math.max(0,c.militaryUpkeep)+amount/1000000*.01;event(c.name+' '+Math.round(amount).toLocaleString('tr-TR')+' personel göreve aldı.')}else if(a==='train'){const amount=clamp(m.amount,1000,50000);if(c.activePersonnel<amount)throw new Error('Eğitim için yeterli aktif personel yok.');charge(Math.max(.1,c.gdp*.000012*(amount/10000)));c.training=clamp(c.training+Math.max(2,amount/10000),0,100);c.readiness=clamp(c.readiness+Math.max(2,amount/10000),0,100);event(c.name+' personel eğitim seviyesini yükseltti.')}else if(a==='mobilize'){const amount=clamp(m.amount,1000,c.reservePersonnel);c.reservePersonnel-=amount;c.activePersonnel+=amount;c.readiness=clamp(c.readiness+3,0,100);event(c.name+' yedek personelin bir bölümünü aktif göreve çağırdı.')}else if(a==='demobilize'){const amount=clamp(m.amount,1000,Math.max(1000,c.activePersonnel-1000));c.activePersonnel-=amount;c.reservePersonnel+=amount;c.readiness=clamp(c.readiness-2,0,100);event(c.name+' personelin bir bölümünü yedek statüsüne aldı.')}else if(a==='battle'){if(!target||target.name===c.name)throw new Error('Hedef ülkeyi seç.');const w=world.wars.find(x=>x.status==='active'&&[x.a,x.b].includes(c.name)&&[x.a,x.b].includes(target.name));if(!w)throw new Error('Önce bu ülkeyle kriz/savaş başlat.');const ownScore=c.militaryPower+c.readiness*.7+c.training*.5+c.equipmentIndex*.5+c.activePersonnel/100000;const otherScore=target.militaryPower+target.readiness*.7+target.training*.5+target.equipmentIndex*.5+target.activePersonnel/100000;const advantage=ownScore-otherScore+(Math.random()-.5)*12;if(w.a===c.name)w.scoreA+=advantage;else w.scoreB+=advantage;charge(costOf(.00018,.1));c.readiness=clamp(c.readiness-4,0,100);target.readiness=clamp(target.readiness-2,0,100);event(c.name+' oyun içi çatışma simülasyonunda '+(advantage>=0?'avantaj sağladı':'beklenen sonucu alamadı')+'.');notice(target.name,c.name+' ile kriz simülasyonunda yeni bir gelişme yaşandı.');}
  else if(a==='cyber_defense'){charge(costOf(.00022,.1));c.cyberDefense=clamp(c.cyberDefense+8,0,100);c.tech.software++;event(c.name+' dijital güvenlik kapasitesini geliştirdi.')}
  else if(a==='declare_war'){if(!target||target.name===c.name)throw new Error('Geçerli hedef ülke seç.');if(world.wars.some(w=>w.status==='active'&&[w.a,w.b].includes(c.name)&&[w.a,w.b].includes(target.name)))throw new Error('Bu iki ülke arasında zaten aktif kriz var.');charge(costOf(.0006,.25));const war={id:Date.now(),a:c.name,b:target.name,stage:'kriz',status:'active',startedDay:world.day,scoreA:0,scoreB:0};world.wars.push(war);c.stability=clamp(c.stability-8,0,100);target.stability=clamp(target.stability-5,0,100);notice(target.name,c.name+' ile aranızda ciddi bir uluslararası kriz başladı.');event(c.name+', '+target.name+' ile oyun içi kriz başlattı.')}
  else if(a==='crisis_stage'){const w=world.wars.find(w=>w.status==='active'&&(w.a===c.name||w.b===c.name)&&[w.a,w.b].includes(String(m.target||'')));if(!w)throw new Error('Aktif kriz bulunamadı.');const stages=['gerilim','ekonomik baskı','sınır krizi'];const idx=stages.indexOf(w.stage);w.stage=stages[Math.min(stages.length-1,idx+1)];event(c.name+' kriz seviyesini güncelledi: '+w.stage+'.')}
  else if(a==='peace'){const w=world.wars.find(w=>w.status==='active'&&(w.a===c.name||w.b===c.name)&&[w.a,w.b].includes(String(m.target||'')));if(!w)throw new Error('Aktif kriz bulunamadı.');const amount=clamp(m.reparations,0,100);if(c.treasury<amount)throw new Error('Tazminat için hazine yetersiz.');charge(amount);const other=w.a===c.name?w.b:w.a;world.countries[other].treasury+=amount;w.status='ceasefire';w.endedDay=world.day;w.reparations={from:c.name,to:other,amount};c.stability=clamp(c.stability+4,0,100);world.countries[other].stability=clamp(world.countries[other].stability+4,0,100);event(c.name+' ve '+other+' ateşkes üzerinde anlaştı.')}
  else if(a==='election'){charge(costOf(.00015,.1));c.support=clamp(c.support+12,0,100);c.stability=clamp(c.stability+5,0,100);c.electionAt=world.day+30;event(c.name+' erken seçim yaptı; halk desteği güncellendi.')}
  else if(a==='patent'){const branch=String(m.branch||'software');if(!Object.prototype.hasOwnProperty.call(c.tech,branch))throw new Error('Teknoloji dalı geçersiz.');charge(costOf(.0003,.12));c.tech[branch]++;c.patents.push({branch,owner:c.name,day:world.day});event(c.name+' yeni bir teknoloji patenti geliştirdi.')}
  else if(a==='license'){if(!target)throw new Error('Lisans veren ülkeyi seç.');const branch=String(m.branch||'software');if(!target.tech[branch]||target.tech[branch]<1)throw new Error('Bu teknoloji henüz lisanslanabilir seviyede değil.');charge(costOf(.00022,.1));c.tech[branch]++;target.treasury+=10;event(c.name+', '+target.name+' ülkesinden teknoloji lisansı aldı.')}
  else if(a==='zone'){const kind=String(m.kind||'free_trade');if(!['port','free_trade','research','refinery'].includes(kind))throw new Error('Bölge türü geçersiz.');charge(costOf(.0008,.35));c.zones.push({kind,day:world.day,bonus:kind==='research'?'araştırma':kind==='port'?'ticaret':'üretim'});c.gdp+=1;event(c.name+' özel ekonomik bölge kurdu.')}
  else if(a==='build_project'){
   const kind=String(m.kind||'factory'),projects={farm:{rate:.00028,name:'Tarım tesisi'},power:{rate:.00038,name:'Enerji santrali'},factory:{rate:.00055,name:'Fabrika'},port:{rate:.0005,name:'Liman'},hospital:{rate:.00032,name:'Hastane'},university:{rate:.00034,name:'Üniversite'}};
   const project=projects[kind];if(!project)throw new Error('Proje türü geçersiz.');
   if((c.buildings[kind]||0)>=20)throw new Error('Bu proje türünde 20 tesis sınırına ulaştın.');
   const price=costOf(project.rate,.12);charge(price);c.buildings[kind]=(c.buildings[kind]||0)+1;
   if(kind==='factory')c.industry++;if(kind==='university'){c.research++;c.tech.software++}
   if(kind==='hospital'){c.stability=clamp(c.stability+1,0,100);c.support=clamp(c.support+1,0,100)}
   if(kind==='farm')world.markets.food.supply=clamp(world.markets.food.supply+2,20,180);
   if(kind==='power')world.markets.gas.demand=clamp(world.markets.gas.demand-1,20,180);
   c.gdp+=Math.max(.05,c.gdp*.00002);event(c.name+' yeni '+project.name.toLowerCase()+' inşa etti.');
  }
  else if(a==='trade_route_create'){
   if(!target||target.name===c.name)throw new Error('Ticaret ortağını seç.');
   const commodity=String(m.commodity||'food');if(!['oil','gas','food','rareEarths','chips'].includes(commodity))throw new Error('Emtia türü geçersiz.');
   const days=clamp(m.days,3,30),dailyValue=Math.max(.02,c.gdp*.000015);
   const route={id:Date.now()+Math.random(),from:c.name,to:target.name,commodity,dailyValue,daysRemaining:days,status:'pending',createdDay:world.day};
   world.tradeRoutes.push(route);notice(target.name,c.name+' ülkesi '+commodity+' ticaret rotası teklif etti.');event(c.name+' '+target.name+' ülkesine ticaret rotası teklif etti.');
  }
  else if(a==='trade_route_accept'){
   const route=world.tradeRoutes.find(x=>x.to===c.name&&x.status==='pending'&&String(x.id)===String(m.id));
   if(!route)throw new Error('Bekleyen ticaret rotası teklifi bulunamadı.');
   route.status='active';notice(route.from,c.name+' ticaret rotanı kabul etti.');event(c.name+' ve '+route.from+' arasında ticaret rotası başladı.');
  }
  else if(a==='queue_add'){const command=String(m.command||'investment');if(!['investment','research','welfare','tax_raise','tax_lower'].includes(command))throw new Error('Emir türü desteklenmiyor.');c.queue.push({command,executeDay:world.day+clamp(m.days,1,30),payload:m.payload||{},status:'queued'});event(c.name+' ülke yönetimi için emir kuyruğuna yeni görev ekledi.')}
  else if(a==='private_message'){if(!target)throw new Error('Mesaj göndereceğin ülkeyi seç.');const message=String(m.message||'').trim().slice(0,240);if(!message)throw new Error('Mesaj boş olamaz.');const note={day:world.day,from:c.name,type:'message',message};world.privateInbox[target.name]=[...(world.privateInbox[target.name]||[]),note].slice(-30);for(const [client,session] of clients){if(session.country===target.name&&client.readyState===WebSocket.OPEN)client.send(JSON.stringify({type:'private_note',note}))}notice(c.name,target.name+' ülkesine özel mesaj gönderildi.');}
  else if(a==='secret_pact'){if(!target||target.name===c.name)throw new Error('Anlaşma için başka ülke seç.');const kind=String(m.kind||'trade');if(!['trade','non_aggression','research','aid'].includes(kind))throw new Error('Gizli protokol türü geçersiz.');const pact={id:Date.now()+Math.random(),from:c.name,to:target.name,kind,status:'pending',day:world.day};world.secretPacts.push(pact);const note={day:world.day,from:c.name,type:'pact',pactId:pact.id,kind,message:'Gizli protokol teklifi'};world.privateInbox[target.name]=[...(world.privateInbox[target.name]||[]),note].slice(-30);for(const [client,session] of clients){if(session.country===target.name&&client.readyState===WebSocket.OPEN)client.send(JSON.stringify({type:'private_note',note}))}notice(c.name,target.name+' ülkesine özel protokol teklifi gönderildi.');}
  else if(a==='secret_pact_accept'){const pact=world.secretPacts.find(x=>x.to===c.name&&x.status==='pending'&&String(x.id)===String(m.id));if(!pact)throw new Error('Bekleyen gizli protokol bulunamadı.');pact.status='active';notice(pact.from,'Gizli protokol teklifin kabul edildi.');event(c.name+' gizli bir diplomatik protokolü kabul etti.');}
  else if(a==='veto'){const p=world.proposals.find(x=>String(x.id)===String(m.id)&&x.status==='open');if(!p)throw new Error('Açık tasarı bulunamadı.');p.status='vetoed';p.vetoBy=c.name;event(c.name+' uluslararası kurul tasarısını veto etti.');}
  else if(a==='embargo'){if(!target)throw new Error('Hedef ülke seç.');charge(costOf(.00008,.05));target.stability=clamp(target.stability-2,0,100);c.relations--;event(c.name+', '+target.name+' ülkesine ekonomik kısıtlama uyguladı.')}
  else throw new Error('Bilinmeyen işlem.');
  persist();broadcast();
 }catch(err){ws.send(JSON.stringify({type:'error',message:err.message||'İşlem başarısız.'}))}
 return
}
});ws.on('close',()=>{const s=clients.get(ws);if(s?.country){const c=world.countries[s.country];if(c){c.online=false;c.leader=null;world.chat.push('⚪ '+c.name+' liderinin bağlantısı kesildi.')}}clients.delete(ws);persist();broadcast()})});
setInterval(()=>{
 world.hour++;world.minute=0;if(world.hour>=24){world.hour=0;world.day++;snapshot();marketTick();for(const c of Object.values(world.countries)){
  const b=c.budget,spend=(b.defense+b.health+b.education+b.infrastructure+b.social+b.research)/100;
  const effectiveTax=(c.taxes.income*.4+c.taxes.corporate*.3+c.taxes.customs*.1+c.taxes.vat*.2);const taxFactor=(c.taxRate/15)*(effectiveTax/15);
  const buildings=c.buildings||{farm:0,power:0,factory:0,port:0,hospital:0,university:0};
  const projectIncome=c.gdp*((buildings.farm||0)*.000003+(buildings.power||0)*.000004+(buildings.factory||0)*.000009+(buildings.port||0)*.000008+(buildings.hospital||0)*.000002+(buildings.university||0)*.000003);
  const tradeIncome=world.tradeRoutes.filter(x=>x.status==='active'&&x.from===c.name).reduce((sum,x)=>sum+(x.dailyValue||0)*.75,0);
  const tradeExpense=world.tradeRoutes.filter(x=>x.status==='active'&&x.to===c.name).reduce((sum,x)=>sum+(x.dailyValue||0)*.55,0);
  c.lastProjectIncome=Math.round(projectIncome*100)/100;
  const income=Math.max(.02,c.gdp*.00018)*clamp(taxFactor,.45,1.8)*(1-c.inflation/250)+projectIncome+tradeIncome;
  const buildingCount=Object.values(buildings).reduce((sum,n)=>sum+num(n),0);
  const operating=c.gdp*(.000045+b.defense*.00000025+b.health*.00000018+b.education*.00000016+b.infrastructure*.0000002+b.social*.00000015+b.research*.0000002+buildingCount*.00000025);
  const militaryCost=c.activePersonnel/1000000*.002+c.militaryPower*.0001+c.militaryUpkeep;
  const net=income-operating-militaryCost-tradeExpense;
  c.lastIncome=Math.round(income*100)/100;c.lastExpenses=Math.round((operating+militaryCost+tradeExpense)*100)/100;c.lastNet=Math.round(net*100)/100;
  c.treasury=Math.round(Math.max(0,c.treasury+net)*100)/100;
  c.treasury=Math.min(c.treasury,Math.max(c.gdp*.15,20));
  c.financeHistory.push({day:world.day,income:c.lastIncome,expenses:c.lastExpenses,net:c.lastNet,treasury:c.treasury});c.financeHistory=c.financeHistory.slice(-30);
  c.stability=clamp(c.stability+(b.health+b.education+b.social>50?.15:-.08),0,100);
  c.support=clamp(c.support+(c.stability>65?.05:-.12),0,100);
  c.gdp=Math.max(1,c.gdp+c.gdp*((b.education*.000001)+(b.infrastructure*.000001)+(b.research*.000001)-(c.centralRate*.00000015)));
  c.pop=Math.max(.1,c.pop*(1+((b.health+b.education)/100)*.000002));
  c.inflation=clamp(c.inflation+(c.centralRate<3?.05:-.015),0,100);
  if(c.support<25){c.stability=clamp(c.stability-1,0,100);notice(c.name,'Hükümet desteği kritik seviyede; erken seçim gündeme gelebilir.');if(Math.random()<.08)addNews('TOPLUMSAL GERİLİM',c.name+' ülkesinde hükümet desteği düştü; erken seçim tartışılıyor.')}
 }
  for(const route of world.tradeRoutes.filter(x=>x.status==='active')){route.daysRemaining--;if(route.daysRemaining<=0){route.status='completed';addNews('TİCARET ROTASI TAMAMLANDI',route.from+' ve '+route.to+' arasındaki ticaret tamamlandı.')}}
  if(world.day%5===0)applyGlobalShock();if(world.day%30===0){world.settings.season++;addNews('YENİ SEZON','Sezon '+world.settings.season+' başladı. Liderlik puanları ve hedef kartları güncellendi.');for(const [name,c] of Object.entries(world.countries)){if(c.human){const o=objectivePool[Math.floor(Math.random()*objectivePool.length)];world.objectives[name]={...o,goal:o.kind==='treasury'?c.treasury+Math.max(10,c.gdp*.0001):null,startDay:world.day,complete:false};}}}
  for(const l of world.loans.filter(x=>x.status==='active'&&x.dueDay<=world.day)){const borrower=world.countries[l.to];const total=Math.round(l.remaining*(1+(l.interestRate||2)/100)*100)/100;if(borrower&&borrower.treasury>=total){borrower.treasury-=total;world.countries[l.from].treasury+=total;l.status='repaid';}else{l.status='defaulted';if(borrower)borrower.relations-=5;notice(l.from,l.to+' krediyi zamanında ödeyemedi.');notice(l.to,'Vadesi geçen kredi diplomatik itibarını düşürdü.');}}
  for(const w of world.wars.filter(x=>x.status==='active')){const A=world.countries[w.a],B=world.countries[w.b];w.scoreA+=Math.max(1,A.militaryPower*.02+A.readiness*.03+A.training*.02+A.activePersonnel/5000000);w.scoreB+=Math.max(1,B.militaryPower*.02+B.readiness*.03+B.training*.02+B.activePersonnel/5000000);if(world.day-w.startedDay>=7){w.status='ceasefire';w.endedDay=world.day;A.stability=clamp(A.stability+2,0,100);B.stability=clamp(B.stability+2,0,100);addNews('KRİZDE ATEŞKES',w.a+' ve '+w.b+' arasındaki oyun içi kriz sona erdi.');}}
  for(const c of Object.values(world.countries)){for(const q of c.queue.filter(x=>x.status==='queued'&&x.executeDay<=world.day)){const jobs={investment:{cost:35,run:()=>{c.investment++;c.gdp+=2}},research:{cost:28,run:()=>{c.research++;c.gdp+=1}},welfare:{cost:22,run:()=>{c.welfare++;c.stability=clamp(c.stability+4,0,100)}},tax_raise:{cost:0,run:()=>{c.taxRate=clamp(c.taxRate+2,5,40)}},tax_lower:{cost:0,run:()=>{c.taxRate=clamp(c.taxRate-2,5,40)}}};const job=jobs[q.command];if(job&&c.treasury>=job.cost){c.treasury-=job.cost;job.run();q.status='completed';notice(c.name,'Emir kuyruğu uygulandı: '+q.command)}else{q.status='failed';notice(c.name,'Emir kuyruğu başarısız: hazine yetersiz.')}}
  const obj=world.objectives[c.name];if(obj&&!obj.complete){const done=(obj.kind==='treasury'&&c.treasury>=obj.goal)||(obj.kind==='stability'&&c.support>=75&&c.stability>=75)||(obj.kind==='technology'&&Object.values(c.tech).some(v=>v>=2))||(obj.kind==='diplomacy'&&c.relations>=2)||(obj.kind==='industry'&&c.industry>=2);if(done){obj.complete=true;c.treasury+=obj.reward;c.score+=100;notice(c.name,'Gizli hedef tamamlandı. '+obj.reward+' Mr $ ödül kazandın.');addNews('GİZLİ HEDEF TAMAMLANDI',c.name+' ülkesinin lideri sezon hedefini tamamladı.')}}}
 }
 persist();broadcast()
},5000);
setInterval(()=>{
 const ai=Object.values(world.countries).filter(c=>c.ai);
 for(const c of ai){
  const choice=(world.day+world.hour+c.name.length)%6;
  const investmentCost=Math.max(.12,c.gdp*.00022);
  const researchCost=Math.max(.1,c.gdp*.00018);
  const buildingCost=Math.max(.12,c.gdp*.00028);
  if(choice===0&&c.treasury>investmentCost){c.treasury-=investmentCost;c.investment++;c.gdp+=Math.max(.05,c.gdp*.00002)}
  else if(choice===1&&c.treasury>researchCost){c.treasury-=researchCost;c.research++;const branch=['defense','software','green','logistics','medicine'][world.day%5];c.tech[branch]++}
  else if(choice===2&&c.treasury>buildingCost){c.treasury-=buildingCost;const kind=['farm','power','factory','port','hospital','university'][world.hour%6];c.buildings[kind]=(c.buildings[kind]||0)+1;if(kind==='factory')c.industry++;if(kind==='farm')world.markets.food.supply=clamp(world.markets.food.supply+.5,20,180);c.gdp+=Math.max(.02,c.gdp*.00001)}
  else if(choice===3){c.relations++;c.stability=clamp(c.stability+.15,0,100);c.support=clamp(c.support+.1,0,100);c.treasury+=Math.max(.02,c.gdp*.000001)}
  else if(choice===4){
   const players=Object.values(world.countries).filter(x=>x.human);
   const target=players[(world.day+c.name.length)%Math.max(1,players.length)];
   const already=world.tradeRoutes.some(x=>x.from===c.name&&x.to===target?.name&&['pending','active'].includes(x.status));
   if(target&&!already){const commodity=['food','oil','gas','rareEarths','chips'][c.name.length%5];const route={id:Date.now()+Math.random(),from:c.name,to:target.name,commodity,dailyValue:Math.max(.02,c.gdp*.000015),daysRemaining:10,status:'pending',createdDay:world.day};world.tradeRoutes.push(route);notice(target.name,c.name+' ülkesi sana '+commodity+' ticaret rotası teklif etti.')}
   else c.treasury+=Math.max(.02,c.gdp*.000001)
  }else c.treasury+=Math.max(.02,c.gdp*.000001);
  for(const route of world.tradeRoutes.filter(x=>x.to===c.name&&x.status==='pending')){route.status='active';notice(route.from,c.name+' ticaret rotanı otomatik kabul etti.');}
 }
 persist();broadcast()
},60000);
server.listen(PORT,()=>console.log('UDB World server listening on '+PORT));
