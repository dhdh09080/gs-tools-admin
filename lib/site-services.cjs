'use strict';
const allowedOrigins=new Set(['chrome-extension://ilolaggoolbeffkgfmaidhdnpknolpik','https://gs-tools-admin.vercel.app']);
function grid(latitude,longitude){
 if(!Number.isFinite(latitude)||!Number.isFinite(longitude)||latitude<33||latitude>39.5||longitude<124||longitude>132)throw Error('국내 현장 좌표를 확인해 주세요.');
 const rad=Math.PI/180,re=6371.00877/5,s1=30*rad,s2=60*rad,olon=126*rad,olat=38*rad,sn=Math.log(Math.cos(s1)/Math.cos(s2))/Math.log(Math.tan(Math.PI/4+s2/2)/Math.tan(Math.PI/4+s1/2)),sf=Math.pow(Math.tan(Math.PI/4+s1/2),sn)*Math.cos(s1)/sn,ro=re*sf/Math.pow(Math.tan(Math.PI/4+olat/2),sn),ra=re*sf/Math.pow(Math.tan(Math.PI/4+latitude*rad/2),sn),theta=(longitude*rad-olon)*sn;
 return [Math.floor(ra*Math.sin(theta)+43.5),Math.floor(ro-ra*Math.cos(theta)+136.5)];
}
const pad=n=>String(n).padStart(2,'0'),day=d=>d.getUTCFullYear()+pad(d.getUTCMonth()+1)+pad(d.getUTCDate()),hour=d=>pad(d.getUTCHours())+'00';
const label=d=>`${d.getUTCFullYear()}-${pad(d.getUTCMonth()+1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:00`;
function issueDates(now){const korea=new Date(now.getTime()+9*3600000),observation=new Date(korea.getTime()-45*60000);observation.setUTCMinutes(0,0,0);const available=new Date(korea.getTime()-15*60000),forecast=new Date(available);let h=[23,20,17,14,11,8,5,2].find(h=>available.getUTCHours()>=h);if(h===undefined){forecast.setUTCDate(forecast.getUTCDate()-1);h=23;}forecast.setUTCHours(h,0,0,0);const daily=new Date(korea);if(korea.getUTCHours()*60+korea.getUTCMinutes()>=135)daily.setUTCHours(2,0,0,0);else{daily.setUTCDate(daily.getUTCDate()-1);daily.setUTCHours(23,0,0,0);}return{korea,observation,forecast,daily};}
const number=(v,min,max)=>v!==''&&v!=null&&Number.isFinite(Number(v))&&Number(v)>=min&&Number(v)<=max?String(v):'';
// Only expose selected forecast values. Older morning forecasts fill elapsed hours.
function hours(dates, daily, latest) {
 const first=day(dates.korea), last=day(new Date(+dates.korea+86400000)), slots=new Map();
 const fields={
  TMP:['temperature',-80,70], WSD:['wind',0,150], REH:['humidity',0,100],
  SKY:['sky',1,4], PTY:['precipitationType',0,7], POP:['rainProbability',0,100]
 };
 for(const r of [...daily,...latest]){
  const date=String(r.fcstDate), time=String(r.fcstTime), raw=String(r.fcstValue??'').trim();
  if((date!==first&&date!==last)||!/^([01]\d|2[0-3])00$/.test(time)||!raw)continue;
  const key=date+time, slot=slots.get(key)||{date,hour:time.slice(0,2)};
  if(r.category==='PCP'){
   if(!/^(?:강수없음|없음|[0-9.]{1,6}(?:\s*~\s*[0-9.]{1,6})?(?:mm)?(?:\s*(?:미만|이상))?)$/.test(raw))continue;
   slot.precipitation=raw;
  }else{
   if(!Object.hasOwn(fields,r.category))continue;
   const [name,lo,hi]=fields[r.category];
   if(!number(raw,lo,hi))continue;
   slot[name]=Number(raw);
  }
  slots.set(key,slot);
 }
 return Array.from(slots.values()).filter(s=>s.temperature!=null).sort((a,b)=>(a.date+a.hour).localeCompare(b.date+b.hour));
}

function parseWarnings(value){
 if(typeof value!=='string'||!value.trim()||value.length>24000)return null;
 if(/^(?:현재\s*)?(?:발효\s*중인\s*)?(?:기상)?특보(?:가|는|사항)?\s*(?:없음|없습니다)\.?$/.test(value.trim()))return [];
 const lines=value.trim().split(/(?:\r?\n|\\n)+|(?=\s+[o○]\s+)/).map(s=>s.trim()).filter(Boolean);
 const result=[];
 for(const line of lines){
  const m=/^(?:[o○]\s*)?([가-힣]{1,8}(?:경보|주의보))\s*[:：]\s*([가-힣0-9ㆍ·,().\s\-]+)$/.exec(line);
  if(!m)return null;
  result.push({name:m[1],areas:m[2].trim()});
 }
 return result.length?result:null;
}
function createHandler({fetchImpl=fetch,env=process.env,now=()=>new Date()}={}){
 async function read(url,headers){try{const r=await fetchImpl(url,{headers,signal:AbortSignal.timeout(10000),redirect:'error'});if(!r.ok)throw Error();const text=await r.text();if(text.length>3*1024*1024)throw Error();return JSON.parse(text);}catch{throw Error('주소·날씨 제공 서비스에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.');}}
 return async function handler(req,res){
  res.setHeader('Vary','Origin');res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
  const origin=req.headers.origin;if(origin&&!allowedOrigins.has(origin)){res.statusCode=403;return res.end(JSON.stringify({error:'허용되지 않은 출처입니다.'}));}
  if(origin)res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Access-Control-Allow-Methods','GET, OPTIONS');res.setHeader('Content-Type','application/json; charset=utf-8');
  if(req.method==='OPTIONS'){res.statusCode=204;return res.end();}if(req.method!=='GET'){res.statusCode=405;res.setHeader('Allow','GET, OPTIONS');return res.end(JSON.stringify({error:'GET 요청만 지원합니다.'}));}
  const url=new URL(req.url,'https://gs-tools-admin.vercel.app'),action=url.searchParams.get('action');
  try{
   if(action==='status')return res.end(JSON.stringify({kakaoConfigured:!!env.KAKAO_REST_API_KEY,kmaConfigured:!!env.KMA_SERVICE_KEY}));
   if(action==='location'||action==='place'){
    const q=String(url.searchParams.get('q')||'').trim();if(!q||q.length>250||/[<>\x00-\x1f]/.test(q)){res.statusCode=400;return res.end(JSON.stringify({error:'현장 주소를 확인해 주세요.'}));}
    if(!env.KAKAO_REST_API_KEY){res.statusCode=503;return res.end(JSON.stringify({error:'공용 주소 서비스 준비 중입니다.'}));}
    const endpoint=action==='place'?'keyword':'address',data=await read('https://dapi.kakao.com/v2/local/search/'+endpoint+'.json?'+new URLSearchParams({query:q,size:'10'}),{Authorization:'KakaoAK '+env.KAKAO_REST_API_KEY});if(!Array.isArray(data.documents))throw Error('주소 검색 응답을 확인하지 못했습니다.');
    const results=data.documents.map(d=>({name:String(d.road_address?.address_name||d.road_address_name||d.address_name||'').slice(0,250),...(action==='place'?{place:String(d.place_name||'').slice(0,150)}:{}),latitude:String(d.y||''),longitude:String(d.x||'')})).filter(d=>d.name&&number(d.latitude,33,39.5)&&number(d.longitude,124,132));res.setHeader('Cache-Control','public, s-maxage=86400');return res.end(JSON.stringify({results}));
   }
   if(action!=='weather'){res.statusCode=400;return res.end(JSON.stringify({error:'지원하지 않는 요청입니다.'}));}
   const lat=url.searchParams.get('latitude'),lon=url.searchParams.get('longitude');if(!lat||!lon){res.statusCode=400;return res.end(JSON.stringify({error:'현장 좌표가 필요합니다.'}));}let xy;try{xy=grid(Number(lat),Number(lon));}catch{res.statusCode=400;return res.end(JSON.stringify({error:'국내 현장 좌표를 확인해 주세요.'}));}
   if(!env.KMA_SERVICE_KEY){res.statusCode=503;return res.end(JSON.stringify({error:'공용 날씨 서비스 준비 중입니다.'}));}
   let key=env.KMA_SERVICE_KEY;if(/%[0-9a-f]{2}/i.test(key)){try{key=decodeURIComponent(key);}catch{throw Error('공용 날씨 서비스 설정을 확인해 주세요.');}}
   const dates=issueDates(now());
   async function kma(method,date){const query=new URLSearchParams({serviceKey:key,pageNo:'1',numOfRows:'1000',dataType:'JSON',base_date:day(date),base_time:hour(date),nx:String(xy[0]),ny:String(xy[1])}),json=await read('https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/'+method+'?'+query);if(json.response?.header?.resultCode!=='00')throw Error('기상청 조회 결과를 확인하지 못했습니다. 서비스 승인과 발표 시간을 확인해 주세요.');const rows=json.response?.body?.items?.item;if(!Array.isArray(rows))throw Error('기상청 관측 자료가 없습니다.');return rows;}
   const detail=url.searchParams.get('detail')==='1';
   async function advisories(){
    try{
     const query=new URLSearchParams({serviceKey:key,pageNo:'1',numOfRows:'1',dataType:'JSON'});
     const json=await read('https://apis.data.go.kr/1360000/WthrWrnInfoService/getPwnStatus?'+query);
     if(json.response?.header?.resultCode==='00')return parseWarnings(json.response.body?.items?.item?.[0]?.t6);
    }catch{}
    return null;
   }
   const [obs,forecast,daily,warnings]=await Promise.all([kma('getUltraSrtNcst',dates.observation),kma('getVilageFcst',dates.forecast),kma('getVilageFcst',dates.daily),detail?advisories():null]),current=c=>obs.find(r=>r.category===c)?.obsrValue,next=c=>forecast.filter(r=>r.category===c&&String(r.fcstDate)+String(r.fcstTime)>=day(dates.korea)+pad(dates.korea.getUTCHours())+pad(dates.korea.getUTCMinutes())).sort((a,b)=>(a.fcstDate+a.fcstTime).localeCompare(b.fcstDate+b.fcstTime))[0]?.fcstValue,today=c=>daily.find(r=>r.category===c&&r.fcstDate===day(dates.korea))?.fcstValue;
   const temperature=number(current('T1H'),-80,70),wind=number(current('WSD'),0,150);if(!temperature||!wind)throw Error('기상청 현재 기온·풍속 자료가 없습니다.');
   res.setHeader('Cache-Control','public, s-maxage=600');return res.end(JSON.stringify({...(detail?{hourly:hours(dates,daily,forecast),warnings}:{}),temperature,wind,precipitationType:String(current('PTY')||'0'),sky:String(next('SKY')||''),high:number(today('TMX'),-80,70),low:number(today('TMN'),-80,70),rainProbability:number(next('POP'),0,100),observedAt:label(dates.observation),forecastAt:label(dates.forecast),fetchedAt:now().toISOString(),provider:'기상청'}));
  }catch(error){res.statusCode=502;res.end(JSON.stringify({error:error.message}));}
 };
}
module.exports={createHandler,grid,issueDates};
