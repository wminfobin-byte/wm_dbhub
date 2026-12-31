// 오후 분배 — 2026-12-02 wm_dash(오후 분배 탭)에서 이사.
// 계산·파일 읽기·현황표 수정본·CMS 분배방·톡이즈 15-14 요청 코드는 wm_dash 것을 그대로 옮겼다(af* 이름 유지).
// 이 파일 맨 위 「옮겨 온 공용 기능」만 목표 자동화에 맞게 새로 썼다:
//   · 공용폴더: 목표 자동화가 연결한 700_영업관리실(S.fsRoot) 아래 04_영업관리실 성과/09_WM_데일리 성과 RAW
//   · 공휴일: wm_dash 목록 + ⑤ 설정의 공휴일(cfg().holidays). 토·일은 휴일
//   · 끌어놓기: 이 탭 안에서 받은 파일은 document 처리기(ui-core)로 올려 보내지 않는다
// localStorage 키(af_*)는 wm_dash와 이름이 같지만 사이트(주소)가 달라 서로 섞이지 않는다.
// ═══ 옮겨 온 공용 기능 ═══
const AF_HOLIDAYS=new Set([
  '2025-01-01','2025-01-28','2025-01-29','2025-01-30','2025-03-01','2025-03-03',
  '2025-05-05','2025-05-06','2025-05-15','2025-06-06','2025-08-15',
  '2025-10-03','2025-10-05','2025-10-06','2025-10-07','2025-10-08','2025-10-09','2025-12-25',
  '2026-01-01','2026-02-16','2026-02-17','2026-02-18','2026-02-19',
  '2026-03-01','2026-03-02','2026-05-05','2026-05-24','2026-05-25',
  '2026-06-03','2026-06-06','2026-08-15','2026-08-17',
  '2026-09-24','2026-09-25','2026-09-26',
  '2026-10-03','2026-10-05','2026-10-09','2026-12-25',
  '2027-01-01','2027-02-06','2027-02-07','2027-02-08','2027-02-09',
  '2027-03-01','2027-05-05','2027-05-13','2027-06-06','2027-06-07',
  '2027-08-15','2027-08-16','2027-09-14','2027-09-15','2027-09-16',
  '2027-10-03','2027-10-04','2027-10-09','2027-10-11','2027-12-25',
]);
const AF_WORKDAYS=new Set(['2026-09-28']);
// 공용 공휴일 파일이 담고 있는 해는 공용 파일이 정답(2026-12-09): 그 해의 위 목록 날짜 중 공용에 없는 날은 뺀다(잘못 적힌 날 정리).
// ui-core의 syncApiHolidays가 공용 파일을 읽을 때 부르고, 지난번 받은 목록(localStorage)으로 시작할 때도 한 번 맞춘다
function afAdoptShared(ds){
  const want=new Set(ds),yrs=new Set(ds.map(d=>d.slice(0,4)));
  for(const d of [...AF_HOLIDAYS]) if(yrs.has(d.slice(0,4))&&!want.has(d)) AF_HOLIDAYS.delete(d);
  for(const d of ds) AF_HOLIDAYS.add(d);
}
try{const c=JSON.parse(localStorage.getItem('shared_holidays_v1')||'null');if(c&&Array.isArray(c.dates)&&c.dates.length)afAdoptShared(c.dates);}catch(e){}
function isHoliday(d){
  if(!d) return false;
  const day=d.getDay();
  if(day===0||day===6) return true;
  const key=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  if(AF_WORKDAYS.has(key)) return false;
  if(AF_HOLIDAYS.has(key)) return true;
  try{const h=(typeof cfg==='function'&&cfg().holidays)||[];if(h.includes(key))return true;}catch(e){}
  return false;
}
function spNormDay(v){
  if(v==null||v==='')return '';
  if(v instanceof Date){if(isNaN(v))return '';return `${v.getFullYear()}-${String(v.getMonth()+1).padStart(2,'0')}-${String(v.getDate()).padStart(2,'0')}`;}
  if(typeof v==='number'){const ms=Math.round((v-25569)*86400000);const d=new Date(ms);if(isNaN(d))return '';return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
  const s=String(v).trim();const m=s.match(/(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/);
  if(m)return `${m[1]}-${String(+m[2]).padStart(2,'0')}-${String(+m[3]).padStart(2,'0')}`;
  return '';
}
// 공용폴더 「09_WM_데일리 성과 RAW」 핸들 (wm_dash에서는 계열별성과 탭이 연결한 핸들이었다)
let spDirHandle=null;
const AF_RAW_PATH=['04_영업관리실 성과','09_WM_데일리 성과 RAW'];
async function spIdbGetHandle(){
  const root=(typeof S!=='undefined'&&S&&S.fsRoot)||null;
  if(!root)return null;
  try{let h=root;for(const n of AF_RAW_PATH)h=await h.getDirectoryHandle(n);return h;}catch(e){console.warn('오후 분배: RAW 폴더를 못 찾음',e);return null;}
}
async function spVerifyPerm(h,request){
  if(!h||!h.queryPermission)return false;
  try{
    if(await h.queryPermission({mode:'read'})==='granted')return true;
    if(request)return (await h.requestPermission({mode:'read'}))==='granted';
  }catch(e){}
  return false;
}
// 탭을 열 때마다 afOnShow (ui-core의 showTab은 건드리지 않는다)
window.AF_BOOT=()=>{
  const b=document.querySelector('#tabs button[data-tab="afternoon"]');
  if(b)b.addEventListener('click',()=>afOnShow());
};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',window.AF_BOOT);
// ═══ 여기부터 wm_dash 오후 분배 코드 (그대로) ═══
// ═══════════════════════════════════════════
//  오후 분배 (af*) — 오후 2시 추가 분배 (뇌새김 영어 분배 정책 개편_261126 6p)
//  점수 = 어제 실계약 ×1 + 오늘 오전 DB일계약(P열) ×2, 2점부터 점수 비례. 2점 미만은 0.
//  어제 성과 = 공용폴더 「15-7 일일성과」에서 기준일 직전 영업일(주말·공휴일 제외) 파일
//  오늘 오전 성과 = 화면에 끌어놓은 15-7 파일 / DB 분배 현황표 = 끌어놓으면 대상 열의 수량을 고쳐 다시 내려받는다
// ═══════════════════════════════════════════
const AF_MIN_SCORE=2, AF_W_YEST=1, AF_W_TODAY=2;
// 사업부별 대상 센터 — 이 센터만 다시 나누고 나머지(강동·당산 등)는 써놓은 값 그대로
const AF_POOLS={eng:{label:'영어',centers:['대전','유성']},tz:{label:'톡이즈',centers:['송내','인천','평촌']}};   // 평촌: 2026-12-14 신설
const afEl=id=>document.getElementById(id);
const afEsc=v=>String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
let afCrdY=null, afCrdT=null, afHol=null;   // 톡이즈: 1-2 신용정보 보류(어제·오늘), 휴일 근무자
let afHire=null;   // 근태보고 입사일 {names:{이름:'YYYY-MM-DD'}, src} — 톡이즈 신입 규칙용
let afInflow=null;   // 실제 유입 DB(DB수) 파일 건수 {fileName,eng,tz,other,n,from,to} — 건수만, 고객정보 없음
let afToday=null, afYest=null, afYestAuto=true, afFolderMsg='', afBusy=false, afBound=false;
let afSheet=null;     // 현황표 {fileName, buf, sheetName, sheetPath, rows:[{r,name,bare,center,pool,vals:{col:n},att}], cols:[{c,addr,label,pools}], tot:{col|pool:n}}
let afTotOv={};       // 사업부별 총 수량 직접 입력 {col|pool:n}

const afBare=s=>String(s||'').replace(/^\s*\([^)]*\)\s*/,'').trim();
const afCenter=s=>{const m=String(s||'').match(/^\s*\(R?_?([^)]*)\)/);return m?m[1].replace(/^R_/,''):'';};
const afNum=v=>{const n=parseFloat(String(v==null?'':v).replace(/[,\s]/g,''));return isNaN(n)?0:n;};
const afFmtD=d=>{if(!d)return '-';const w='일월화수목금토'[new Date(d+'T00:00:00').getDay()];return `${+d.slice(5,7)}/${+d.slice(8,10)}(${w})`;};
const afIsOff=d=>typeof isHoliday==='function'&&isHoliday(new Date(d+'T00:00:00'));
function afTodayISO(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
function afPoolOf(center){for(const k in AF_POOLS)if(AF_POOLS[k].centers.includes(center))return k;return null;}
// 목록에 없는 새 센터(2026-12-14 사용자 「새 센터도 자동으로」): 그 센터 사람들 그룹(톡이즈 → 톡이즈, A~D → 영어) 중 많은 쪽으로
function afAssignPools(rows){
  const cnt={};
  rows.forEach(r=>{if(r.pool)return;const b=/톡이즈/.test(r.grp)?'tz':/^[A-DWN]$/i.test(r.grp)?'eng':'';if(b)(cnt[r.center]=cnt[r.center]||{})[b]=(cnt[r.center][b]||0)+1;});
  rows.forEach(r=>{if(r.pool)return;const m=cnt[r.center];if(m)r.pool=Object.entries(m).sort((a,b)=>b[1]-a[1])[0][0];});
}
const afPoolCenters=pk=>[...new Set(AF_POOLS[pk].centers.concat(afSheet?afSheet.rows.filter(r=>r.pool===pk).map(r=>r.center):[]))];
// 열 이름 → 다시 나눌 사업부. 「오후」 = 영어·톡이즈 둘 다, 「(영)」 = 영어, 「(톡)」 = 톡이즈, 그 외(14(일) 등) = 손대지 않음
function afColPools(label){
  const s=String(label||'').replace(/\s+/g,'');
  if(/\(영\)$/.test(s))return ['eng'];
  if(/\(톡\)$/.test(s))return ['tz'];
  if(/^오후/.test(s)&&!/반차|결근|조퇴|지각|휴가|외출|연차/.test(s))return ['eng','tz'];
  return null;
}
function afExcludes(){let s='';try{s=localStorage.getItem('af_exclude')||'';}catch(e){}return s.split(/[\s,·]+/).map(x=>x.trim()).filter(Boolean);}
// 대상 그룹 = 현황표 「그룹」 열(I열) 값. 사업부별, 쉼표로 여러 개, 비우면 그룹 무관. 기본 영어 = A·W
//  0 그룹 = 무조건 0으로 쓰는 그룹(H). 대상도 0 그룹도 아닌 그룹(B·C·D 등)은 써놓은 값 그대로
const AF_DEFAULT_GROUPS={eng:'A, W',tz:''}, AF_ZERO_GROUPS=new Set(['H']);
// 영어 오후 분배 역할 (실제 유입 DB 파일이 있을 때): 현황표 I열 값 → W / N / H
const AF_DEFAULT_ROLES={w:'A, W',n:'B',h:'C, H'}, AF_DEFAULT_OPTS={hPer:10,base:false,baseN:2,wCap:35,wCapMon:40};
// 전담 센터(2026-12-21 사용자): 이 센터는 매체코드에 이 단어가 든 DB만 받는다. 그날 요청이 없는 코드는 수량과 상관없이 전부(재콜과 같은 규칙),
//   요청(코드별 「1인 n개 · 총 n개」)을 넣은 코드는 그 수량만 받고 나머지는 영어 쪽(W·H·N)으로. 1인만 넣으면 총 = 1인 × 출근 인원
//   (오후에 없는 사람은 빠지고, 오전 반차·오전 결근은 0.5명. 1인 개수도 그 사람은 절반)
//   2026-12-29 사용자: LG 그램(gram) 추가. 예전 기본값 그대로 저장된 화면은 새 기본값으로 바꿔 읽는다(사용자가 고친 값은 그대로)
//   2026-12-31 사용자: gram → gram2. CMS에서 「gram」으로 찾으면 instagram 코드까지 걸려(12/31 오전 tw 더위크가 성남으로 감) CMS 검색과 같은 단어로.
//     LG 그램 코드는 모두 gram26이라 gram2에 걸리고 instagram 코드에는 gram2가 없음(12/26~12/30 고객관리 매체코드로 확인)
const AF_DEFAULT_DEDI={center:'성남',codes:'galaxyB, ultra, gram2'};
const AF_OLD_DEDI_CODES=['galaxyB, ultra','galaxyB, ultra, gram'];
function afDedi(){let g={};try{g=JSON.parse(localStorage.getItem('af_dedi')||'{}')||{};}catch(e){}if(AF_OLD_DEDI_CODES.includes(g.codes))delete g.codes;const d=Object.assign({},AF_DEFAULT_DEDI,g);
  d.words=String(d.codes||'').split(/[,\s]+/).map(x=>x.trim().toLowerCase()).filter(Boolean);d.center=String(d.center||'').trim();return d;}
function afSetDedi(k,v){let g={};try{g=JSON.parse(localStorage.getItem('af_dedi')||'{}')||{};}catch(e){}g[k]=String(v||'').trim();try{localStorage.setItem('af_dedi',JSON.stringify(g));}catch(e){}afRenderResult();}
// 전담 센터 그날 요청 — 코드 단어별 {per, tot}, 그날만(날짜가 다르면 없음)
function afDediReq(){let g=null;try{g=JSON.parse(localStorage.getItem('af_dedi_req')||'null');}catch(e){}return g&&g.date===afBase()&&g.codes?g.codes:{};}
function afSetDediReq(w,k,v){const c=afDediReq();const n=String(v==null?'':v).trim()===''?null:Math.max(0,Math.round(+v)||0);
  c[w]=Object.assign({},c[w],{[k]:n});if(c[w].per==null&&c[w].tot==null)delete c[w];
  try{localStorage.setItem('af_dedi_req',JSON.stringify({date:afBase(),codes:c}));}catch(e){}afRenderResult();}
// 단어 찾기 전에 instagram을 지운다: gram(LG 그램)이 인스타그램 매체코드에 걸리지 않게(2026-12-29, 12월 인스타그램 코드 약 1만 7천 건)
const afCodeLow=code=>String(code||'').toLowerCase().replace(/instagram/g,'');
const afDediWord=(code,D)=>{if(!D||!D.center)return '';const c=afCodeLow(code);return D.words.find(w=>c.includes(w))||'';};
const afIsDedi=(code,D)=>!!afDediWord(code,D);
function afRoles(){let g={};try{g=JSON.parse(localStorage.getItem('af_roles')||'{}')||{};}catch(e){}return Object.assign({},AF_DEFAULT_ROLES,g);}
function afOpts(){let g={};try{g=JSON.parse(localStorage.getItem('af_opts')||'{}')||{};}catch(e){}return Object.assign({},AF_DEFAULT_OPTS,g);}
function afSetRole(k,v){const g=afRoles();g[k]=String(v||'').trim();try{localStorage.setItem('af_roles',JSON.stringify(g));}catch(e){}if(typeof wmSyncMarkDirty==='function')try{wmSyncMarkDirty();}catch(e){}afRenderResult();}
function afSetOpt(k,v){const g=afOpts();g[k]=k==='base'?!!v:Math.max(0,parseInt(v,10)||0);try{localStorage.setItem('af_opts',JSON.stringify(g));}catch(e){}if(typeof wmSyncMarkDirty==='function')try{wmSyncMarkDirty();}catch(e){}afRenderResult();}
function afGroups(){let g={};try{g=JSON.parse(localStorage.getItem('af_groups')||'{}')||{};}catch(e){}return Object.assign({},AF_DEFAULT_GROUPS,g);}
function afGroupSet(pk){const v=afGroups()[pk]||'';return new Set(v.split(/[,\s]+/).map(x=>x.trim().toUpperCase()).filter(Boolean));}
function afSetGroups(pk,v){const g=afGroups();g[pk]=String(v||'').trim();try{localStorage.setItem('af_groups',JSON.stringify(g));}catch(e){}if(typeof wmSyncMarkDirty==='function')try{wmSyncMarkDirty();}catch(e){}afRenderResult();}
// 톡이즈 손으로 정하기(2026-12-14 사용자): 1인 수량(비우면 1/n)과 사람별 수량. 그날만 쓰고 날짜가 바뀌면 비운다(이 PC에만)
function afTzMan(){let g=null;try{g=JSON.parse(localStorage.getItem('af_tz_manual')||'null');}catch(e){}
  if(!g||g.date!==afTodayISO())return {date:afTodayISO(),per:null,ov:{}};
  return {date:g.date,per:Number.isFinite(g.per)?g.per:null,ov:g.ov&&typeof g.ov==='object'?g.ov:{}};}
function afTzManSave(m){try{localStorage.setItem('af_tz_manual',JSON.stringify(m));}catch(e){}afRenderResult();}
function afSetTzPer(v){const m=afTzMan(),t=String(v==null?'':v).trim();m.per=t===''?null:Math.max(0,parseInt(t,10)||0);afTzManSave(m);}
function afSetTzOv(name,v){const m=afTzMan(),t=String(v==null?'':v).trim();if(t==='')delete m.ov[name];else m.ov[name]=Math.max(0,parseInt(t,10)||0);afTzManSave(m);}
function afClearTzOv(){const m=afTzMan();m.ov={};afTzManSave(m);}
function afSaveExcludes(txt){
  try{localStorage.setItem('af_exclude',txt.split(/[\s,·]+/).map(x=>x.trim()).filter(Boolean).join(' '));}catch(e){}
  if(typeof wmSyncMarkDirty==='function')try{wmSyncMarkDirty();}catch(e){}
  afRender();
}
function afLoadState(){
  try{const s=JSON.parse(localStorage.getItem('af_state')||'null');if(s){afToday=s.today||null;afInflow=s.inflow||null;afCrdT=s.crdT||null;afCrdY=s.crdY||null;{const T=afTodayISO();if(afToday&&afToday.date<T)afToday=null;if(afCrdT&&afCrdT.date<T)afCrdT=null;}if(s.yest&&!s.yestAuto){afYest=s.yest;afYestAuto=false;}}}catch(e){}
}
function afSaveState(){
  try{localStorage.setItem('af_state',JSON.stringify({today:afToday,inflow:afInflow,crdT:afCrdT,crdY:afCrdY&&afCrdY.src==='올림'?afCrdY:null,yest:afYestAuto?null:afYest,yestAuto:afYestAuto}));}catch(e){}
}

// ── 암호 걸린 엑셀(xlsx) 풀기 — 브라우저 안에서만 (ECMA-376 Agile 암호화 = 엑셀 2010 이후 '암호 설정') ──
//  파일·비밀번호 모두 PC 밖으로 나가지 않는다. 비밀번호는 코드에 넣지 않는다(사이트 소스 공개).
//  '이 PC에서 기억'을 켜면 이 브라우저 localStorage(wm_xlpw)에만 둔다 — 동기화 대상 아님, 로그아웃 때 지움.
const WM_XLPW_LS='wm_xlpw';
function wmXlIsEncrypted(buf){
  const b=new Uint8Array(buf,0,Math.min(8,buf.byteLength));
  if(!(b[0]===0xD0&&b[1]===0xCF&&b[2]===0x11&&b[3]===0xE0))return false;   // OLE 컨테이너 (일반 xlsx는 ZIP)
  try{const cfb=XLSX.CFB.read(new Uint8Array(buf),{type:'array'});return !!(XLSX.CFB.find(cfb,'EncryptionInfo')&&XLSX.CFB.find(cfb,'EncryptedPackage'));}catch(e){return false;}
}
function _xlU8(c){return c instanceof Uint8Array?c:new Uint8Array(c);}
function _xlCat(...a){let n=0;for(const x of a)n+=x.length;const o=new Uint8Array(n);let p=0;for(const x of a){o.set(x,p);p+=x.length;}return o;}
function _xlLe32(i){const b=new Uint8Array(4);new DataView(b.buffer).setUint32(0,i,true);return b;}
function _xlB64(s){const t=atob(s);const o=new Uint8Array(t.length);for(let i=0;i<t.length;i++)o[i]=t.charCodeAt(i);return o;}
function _xlFit(b,n,pad){if(b.length>=n)return b.slice(0,n);const o=new Uint8Array(n).fill(pad);o.set(b);return o;}
const _XL_HASH={'SHA512':'SHA-512','SHA-512':'SHA-512','SHA384':'SHA-384','SHA-384':'SHA-384','SHA256':'SHA-256','SHA-256':'SHA-256','SHA1':'SHA-1','SHA-1':'SHA-1'};
async function _xlH(alg,data){return new Uint8Array(await crypto.subtle.digest(alg,data));}
// AES-CBC 패딩 없는 복호화 (WebCrypto는 PKCS7 패딩을 요구 → 올바른 패딩 블록을 하나 만들어 붙인다)
async function _xlAesCbc(keyBytes,iv,ct){
  const key=await crypto.subtle.importKey('raw',keyBytes,{name:'AES-CBC'},false,['encrypt','decrypt']);
  const last=ct.slice(ct.length-16);
  const padBlk=new Uint8Array(await crypto.subtle.encrypt({name:'AES-CBC',iv:last},key,new Uint8Array(16).fill(16))).slice(0,16);
  return new Uint8Array(await crypto.subtle.decrypt({name:'AES-CBC',iv},key,_xlCat(ct,padBlk)));
}
// 비밀번호가 틀리면 Error('WRONG_PW'), 지원 안 하는 방식이면 Error('UNSUPPORTED')
async function wmXlDecrypt(buf,password){
  const cfb=XLSX.CFB.read(new Uint8Array(buf),{type:'array'});
  const info=_xlU8(XLSX.CFB.find(cfb,'EncryptionInfo').content),pkg=_xlU8(XLSX.CFB.find(cfb,'EncryptedPackage').content);
  const vMaj=info[0]|(info[1]<<8),vMin=info[2]|(info[3]<<8);
  if(!(vMaj===4&&vMin===4))throw new Error('UNSUPPORTED');
  const doc=new DOMParser().parseFromString(new TextDecoder('utf-8').decode(info.slice(8)),'application/xml');
  const kd=doc.getElementsByTagName('keyData')[0];
  const ek=[...doc.getElementsByTagName('*')].find(e=>e.localName==='encryptedKey'&&e.getAttribute('spinCount'));
  if(!kd||!ek)throw new Error('UNSUPPORTED');
  const pAlg=_XL_HASH[ek.getAttribute('hashAlgorithm')],dAlg=_XL_HASH[kd.getAttribute('hashAlgorithm')];
  if(!pAlg||!dAlg||!/AES/i.test(ek.getAttribute('cipherAlgorithm')||'AES'))throw new Error('UNSUPPORTED');
  const spin=+ek.getAttribute('spinCount'),pKeyLen=+ek.getAttribute('keyBits')/8,pBlk=+ek.getAttribute('blockSize')||16;
  const pSalt=_xlB64(ek.getAttribute('saltValue'));
  // 비밀번호 → 키 (spinCount번 해시 반복)
  const pw=new Uint8Array(password.length*2);for(let i=0;i<password.length;i++){const c=password.charCodeAt(i);pw[2*i]=c&255;pw[2*i+1]=c>>8;}
  let h=await _xlH(pAlg,_xlCat(pSalt,pw));
  const it=new Uint8Array(4+h.length),dv=new DataView(it.buffer);
  for(let i=0;i<spin;i++){dv.setUint32(0,i,true);it.set(h,4);h=await _xlH(pAlg,it);}
  const blockKey=async bk=>_xlFit(await _xlH(pAlg,_xlCat(h,new Uint8Array(bk))),pKeyLen,0x36);
  const iv=_xlFit(pSalt,pBlk,0x36);
  // 비밀번호 확인 (verifier)
  const vIn=(await _xlAesCbc(await blockKey([0xfe,0xa7,0xd2,0x76,0x3b,0x4b,0x9e,0x79]),iv,_xlB64(ek.getAttribute('encryptedVerifierHashInput')))).slice(0,pSalt.length);
  const vHash=await _xlAesCbc(await blockKey([0xd7,0xaa,0x0f,0x6d,0x30,0x61,0x34,0x4e]),iv,_xlB64(ek.getAttribute('encryptedVerifierHashValue')));
  const want=await _xlH(pAlg,vIn);
  for(let i=0;i<want.length;i++)if(want[i]!==vHash[i])throw new Error('WRONG_PW');
  const dKeyLen=+kd.getAttribute('keyBits')/8,dBlk=+kd.getAttribute('blockSize')||16,dSalt=_xlB64(kd.getAttribute('saltValue'));
  const secret=(await _xlAesCbc(await blockKey([0x14,0x6e,0x0b,0xe7,0xab,0xac,0xd0,0xd6]),iv,_xlB64(ek.getAttribute('encryptedKeyValue')))).slice(0,dKeyLen);
  // 본문: 4096바이트 구간마다 IV = H(salt + 구간번호)
  const size=new DataView(pkg.buffer,pkg.byteOffset,8).getUint32(0,true)+new DataView(pkg.buffer,pkg.byteOffset,8).getUint32(4,true)*4294967296;
  const out=new Uint8Array(size);let o=0;
  for(let seg=0,p=8;p<pkg.length&&o<size;seg++,p+=4096){
    let ct=pkg.slice(p,Math.min(p+4096,pkg.length));ct=ct.slice(0,ct.length-ct.length%16);if(!ct.length)break;
    const sIv=_xlFit(await _xlH(dAlg,_xlCat(dSalt,_xlLe32(seg))),dBlk,0x36);
    const pt=await _xlAesCbc(secret,sIv,ct);
    out.set(pt.slice(0,Math.min(pt.length,size-o)),o);o+=Math.min(pt.length,size-o);
  }
  return out.buffer;
}
// 비밀번호 입력창 — 확인 시 {pw,remember}, 취소 시 null
function wmXlAskPassword(fileName,wrong){
  return new Promise(res=>{
    const ov=document.createElement('div');
    ov.style.cssText='position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:100000;display:flex;align-items:center;justify-content:center';
    ov.innerHTML=`<div style="background:#fff;border-radius:12px;padding:22px 24px;width:min(420px,calc(100vw - 32px));box-shadow:0 12px 40px rgba(0,0,0,.25);font-size:14px;color:#1e293b">
      <div style="font-weight:700;font-size:16px;margin-bottom:6px">암호 걸린 파일입니다</div>
      <div style="color:#64748b;margin-bottom:12px;word-break:break-all">${String(fileName).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}</div>
      ${wrong?'<div style="color:#dc2626;margin-bottom:8px">비밀번호가 맞지 않습니다. 다시 입력해 주세요.</div>':''}
      <input type="password" autocomplete="off" placeholder="파일 비밀번호" style="width:100%;box-sizing:border-box;padding:9px 11px;border:1px solid #cbd5e1;border-radius:8px;font-size:14px">
      <label style="display:flex;gap:6px;align-items:center;margin:10px 0 4px;color:#475569;cursor:pointer"><input type="checkbox" checked> 이 PC에서 기억하기 (다음부터 묻지 않음)</label>
      <div style="color:#94a3b8;font-size:12px;margin-bottom:14px">파일과 비밀번호는 이 브라우저 밖으로 나가지 않습니다.</div>
      <div style="display:flex;gap:8px;justify-content:flex-end"><button data-x="0" style="padding:8px 14px;border:1px solid #cbd5e1;background:#fff;border-radius:8px;cursor:pointer">취소</button><button data-x="1" style="padding:8px 16px;border:0;background:#2563eb;color:#fff;border-radius:8px;cursor:pointer;font-weight:600">풀기</button></div></div>`;
    document.body.appendChild(ov);
    const inp=ov.querySelector('input[type=password]'),ck=ov.querySelector('input[type=checkbox]');
    const done=v=>{ov.remove();res(v);};
    ov.querySelector('[data-x="0"]').onclick=()=>done(null);
    ov.querySelector('[data-x="1"]').onclick=()=>{if(inp.value)done({pw:inp.value,remember:ck.checked});};
    inp.onkeydown=e=>{if(e.key==='Enter'&&inp.value)done({pw:inp.value,remember:ck.checked});else if(e.key==='Escape')done(null);};
    setTimeout(()=>inp.focus(),0);
  });
}
// 암호 파일이면 풀어서 돌려준다(아니면 그대로). 취소하면 Error('CANCEL')
async function wmXlUnlock(buf,fileName){
  if(!wmXlIsEncrypted(buf))return buf;
  let saved=null;try{saved=localStorage.getItem(WM_XLPW_LS);}catch(e){}
  if(saved){try{return await wmXlDecrypt(buf,saved);}catch(e){if(e.message!=='WRONG_PW')throw e;}}
  for(let wrong=!!saved;;wrong=true){
    const a=await wmXlAskPassword(fileName,wrong);
    if(!a)throw new Error('CANCEL');
    try{
      const out=await wmXlDecrypt(buf,a.pw);
      try{if(a.remember)localStorage.setItem(WM_XLPW_LS,a.pw);else localStorage.removeItem(WM_XLPW_LS);}catch(e){}
      return out;
    }catch(e){if(e.message!=='WRONG_PW')throw e;}
  }
}

// ── 파일 → AOA (일일성과는 HTML 형식 .xls) ──
async function afFileAoa(file,buf){
  buf=buf||await file.arrayBuffer();
  buf=await wmXlUnlock(buf,file.name);   // 암호 걸린 xlsx면 비밀번호로 풀어서 읽는다
  const head=new TextDecoder('utf-8').decode(buf.slice(0,400)).trim().toLowerCase();
  if(head.startsWith('<')){
    const doc=new DOMParser().parseFromString(new TextDecoder('utf-8').decode(buf),'text/html');
    return {buf,aoa:[...doc.querySelectorAll('tr')].map(tr=>[...tr.querySelectorAll('th,td')].map(td=>td.textContent.trim()))};
  }
  const wb=XLSX.read(buf,{type:'array'});
  return {wb,buf,aoa:XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,defval:'',raw:false})};
}
// 일일성과(15-7) — 머리글로 열을 찾는다(실계약 = O열, DB일계약 = P열). 아니면 null
function afParsePerf(aoa,fileName){
  const hi=aoa.findIndex(r=>r&&r.some(c=>String(c).trim()==='상담원')&&r.some(c=>String(c).trim()==='실계약'));
  if(hi<0)return null;
  const h=aoa[hi].map(c=>String(c).trim());
  const ci={d:h.indexOf('날짜'),n:h.indexOf('상담원'),c:h.indexOf('실계약'),dc:h.indexOf('DB일계약')};
  if(ci.dc<0)return null;
  const rows={};let date='';
  for(let i=hi+1;i<aoa.length;i++){
    const r=aoa[i];if(!r)continue;
    const raw=String(r[ci.n]||'').trim();
    if(!raw||raw===':'||/합\s*계/.test(String(r[0]||'')))continue;
    const m=String(r[ci.d]||'').match(/(\d{4})[-./](\d{1,2})[-./](\d{1,2})/);
    if(m&&!date)date=`${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`;
    const name=afBare(raw);if(!name)continue;
    const p=rows[name]||(rows[name]={center:afCenter(raw),c:0,dc:0});
    p.c+=afNum(r[ci.c]);p.dc+=afNum(r[ci.dc]);
  }
  if(!date){const m=String(fileName||'').match(/(\d{4})-(\d{2})-(\d{2})/);if(m)date=`${m[1]}-${m[2]}-${m[3]}`;}
  return {date,fileName,at:new Date().toISOString(),rows};
}
// DB 분배 현황표 — 코디 이름 열(「(R_센터)이름」)과 다시 나눌 열(머리글 「오후…」「…(영)」「…(톡)」)을 찾는다
function afParseSheet(wb,fileName,buf){
  for(const sn of wb.SheetNames){
    const ws=wb.Sheets[sn];if(!ws||!ws['!ref'])continue;
    const rg=XLSX.utils.decode_range(ws['!ref']);
    const aoa=XLSX.utils.sheet_to_json(ws,{header:1,defval:null,raw:true});
    // 이름 열 = 「(R_」로 시작하는 칸이 가장 많은 열
    const nameCnt={};
    aoa.forEach(r=>(r||[]).forEach((v,c)=>{if(typeof v==='string'&&/^\s*\(R_/.test(v))nameCnt[c]=(nameCnt[c]||0)+1;}));
    const nc=+Object.keys(nameCnt).sort((a,b)=>nameCnt[b]-nameCnt[a])[0];
    if(isNaN(nc)||nameCnt[nc]<5)continue;
    // 머리글 = 대상 열 이름이 가장 많이 나온 행 (현황표는 코디 표 아래 96행에 있다)
    let best=-1,bestN=0;
    aoa.forEach((r,i)=>{if((r||[]).some(v=>typeof v==='string'&&/^\s*\(R_/.test(v)))return;   // 코디 행(근태 값 '오후 반차' 등)은 머리글이 아니다
      const n=(r||[]).filter(v=>typeof v==='string'&&afColPools(v)).length;if(n>bestN){bestN=n;best=i;}});
    if(best<0)continue;
    // 그룹 열 = 「그룹」 머리글이 있는 열(현재 I열), 없으면 I열
    let gc=-1;
    for(let i=0;i<aoa.length&&gc<0;i++){const r=aoa[i]||[];for(let c=0;c<r.length;c++){if(typeof r[c]==='string'&&r[c].trim()==='그룹'){gc=c;break;}}}
    if(gc<0)gc=8-rg.s.c;
    // 오늘 근태 열 = 「근태」 머리글이 있는 첫 열(현재 G열). 못 찾으면 G열
    let ac=-1;
    for(let i=0;i<aoa.length&&ac<0;i++){const r=aoa[i]||[];if(r.some(v=>typeof v==='string'&&/^\s*\(R_/.test(v)))continue;for(let c=0;c<r.length;c++){if(typeof r[c]==='string'&&r[c].trim()==='근태'){ac=c;break;}}}
    if(ac<0)ac=6-rg.s.c;
    const cols=[];
    (aoa[best]||[]).forEach((v,c)=>{const pools=typeof v==='string'&&afColPools(v);if(pools)cols.push({c,label:String(v).trim(),pools,letter:XLSX.utils.encode_col(c+rg.s.c)});});
    const cats=[];const ocAll=(aoa[best]||[]).findIndex(v=>typeof v==='string'&&v.trim().startsWith('오후'));
    {const hr=aoa[best]||[],oc=ocAll;
     if(oc>=0)for(let c=oc+1;c<hr.length;c++){
       const v=String(hr[c]==null?'':hr[c]).replace(/\s+/g,' ').trim();let key='';
       if(v==='홈페이지')key='hp';else if(v==='브랜드 검색')key='br';else{const m=v.match(/^ML (\d)계열$/);if(m)key='ml'+m[1];}
       if(key&&!cats.some(x=>x.key===key))cats.push({key,c,label:v,letter:XLSX.utils.encode_col(c+rg.s.c)});
     }}
    const rows=[];
    aoa.forEach((r,i)=>{
      const raw=r&&r[nc];if(typeof raw!=='string'||!/^\s*\(R_/.test(raw))return;
      const center=afCenter(raw),pool=afPoolOf(center);
      const vals={};cols.forEach(col=>{vals[col.c]=afNum(r[col.c]);});
      // 근태 글자(2026-12-09, 조퇴는 12-11 출근으로): 오후 반차·결근·휴가·연차·공석은 오후 분배를 받지 않는다(off → 오후 칸 0). 오전 반차·지각·조퇴는 오후에 일하므로 출근과 같다
      // 오늘 근태는 첫 「근태」 머리글 열(G열)만 읽는다. 다음 근태 열(H열)은 어제·오늘 근태를 손으로 적어 패널티를 점검하는 칸이라 쓰지 않는다(사용자 설명)
      const attTxt=ac>=0?String(r[ac]==null?'':r[ac]).trim():'';
      const off=/오후\s*반차|결근|휴가|연차|공석/.test(attTxt);
      const att=!off&&(attTxt==='출근'||/오전\s*반차|지각|조퇴/.test(attTxt)||(ac<0&&(r||[]).some(v=>typeof v==='string'&&v.trim()==='출근')));
      const grp=String((r||[])[gc]==null?'':r[gc]).trim();
      const cv={};cats.forEach(x=>{cv[x.key]=afNum(r[x.c]);});
      let am=0;if(ocAll>gc)for(let c=gc+1;c<ocAll;c++){const v=r[c];if(typeof v==='number')am+=v;}   // 오전까지 받은 DB (2시 분배 전)
      rows.push({r:i+rg.s.r+1,raw:raw.trim(),bare:afBare(raw),center,pool,grp,vals,cv,am,att,off,attTxt,f:attTxt.startsWith('오전')?0.5:1});   // f: 오전 반차는 오후 분배 50%(영어·톡이즈, 2026-12-09 사용자 규칙)
    });
    afAssignPools(rows);
    // 시트 XML 경로 (내려받을 때 그 칸만 고쳐 쓴다)
    return {fileName,buf,sheetName:sn,headRow:best+rg.s.r+1,grpLetter:XLSX.utils.encode_col(gc+rg.s.c),cols,cats,rows};
  }
  return null;
}

// ── 공용폴더 「15-7 일일성과」에서 기준일 직전 영업일 파일 ──
// 실제 유입 DB(DB수) 파일 — 제품(코드)타입(R열)으로 사업부를 나눠 건수만 센다: 뇌새김 더위크·결합 = 영어, 톡이즈 = 톡이즈
function afParseInflow(wb,fileName){
  const ws=wb.Sheets[wb.SheetNames[0]];if(!ws)return null;
  const aoa=XLSX.utils.sheet_to_json(ws,{header:1,raw:true,defval:''});
  const hi=aoa.findIndex(r=>r&&r.some(c=>String(c).trim()==='제품(코드)타입')&&r.some(c=>String(c).trim()==='유입일'));
  if(hi<0)return null;
  const h=aoa[hi].map(c=>String(c).trim()),ti=h.indexOf('제품(코드)타입'),di=h.indexOf('유입일'),ci=h.indexOf('코드'),si=h.indexOf('ML계열');
  const cat={};   // 항목(hp·br·ml0~6)별 {w: W그룹 몫, o: 그 밖}
  const units={}; // 'W 우선순위(hp·br·tb·ml0·ml1·ml2·x)|항목 열(hp·br·ml0~6)' → 건수
  const tzcode={}; // 톡이즈 매체코드(소문자) → 건수 — 전량 로직(틱톡) 몫을 뺄 때(2026-12-21)
  const ucode={}; // 'W 우선순위|항목|매체코드(소문자)' → 건수 — 전담 센터 몫을 고를 때(2026-12-21). 코드만, 고객 정보 없음
  let eng=0,tz=0,other=0,from='',to='';const otherT={};
  // 영어 중 W그룹 몫 = 0~2계열 · 홈페이지 · 브랜드검색 · 타임보드 더위크 (하나라도 해당), 하위 = 그 밖의 5계열
  const w={n:0,se02:0,hp:0,brand:0,tbwk:0};let low5=0;
  for(let i=hi+1;i<aoa.length;i++){
    const r=aoa[i];if(!r||!r.some(c=>c!==''))continue;
    const t=String(r[ti]||'').trim(),code=ci>=0?String(r[ci]||'').toLowerCase():'';
    const isHp=/(^|[^a-z])hp2?_in/.test(code);   // 홈페이지(hp_in·hp2_in)는 제품(코드)타입이 공란 → 영어
    if(t.includes('톡이즈')){tz++;tzcode[code]=(tzcode[code]||0)+1;}else if(t.includes('뇌새김')||(!t&&isHp)){
      eng++;
      const sv=si>=0?String(r[si]).trim():'',se=sv===''?NaN:+sv;
      const f={se02:se<=2,hp:isHp,brand:code.includes('brand'),tbwk:/_tb(_|$)/.test(code)&&t.includes('더위크')};
      const isW=f.se02||f.hp||f.brand||f.tbwk;
      if(isW){w.n++;for(const k in f)if(f[k])w[k]++;}else if(se===5)low5++;
      const key=isHp?'hp':f.brand?'br':isNaN(se)?'ml5':'ml'+Math.min(6,Math.max(0,se));   // ML계열 빈값은 하위(5)로
      const o=cat[key]||(cat[key]={w:0,o:0});if(isW)o.w++;else o.o++;
      const pri=isHp?'hp':f.brand?'br':f.tbwk?'tb':se<=2?'ml'+se:'x';units[pri+'|'+key]=(units[pri+'|'+key]||0)+1;{const uk=pri+'|'+key+'|'+code;ucode[uk]=(ucode[uk]||0)+1;}
    }else{other++;otherT[t||'(빈값)']=(otherT[t||'(빈값)']||0)+1;}
    const v=r[di];let d='';
    if(typeof v==='number'){const x=new Date(Math.round((v-25569)*864e5));d=x.toISOString().slice(0,16).replace('T',' ');}else d=String(v).slice(0,16);
    if(d){if(!from||d<from)from=d;if(!to||d>to)to=d;}
  }
  return {fileName,eng,tz,other,otherT,n:eng+tz+other,from,to,w,low5,cat,units,ucode,tzcode};
}
// 톡이즈: 1-2 고객관리의 고객상태 「신용정보 보류」도 계약으로 센다 — OB담당자(H열)별 건수 + 고객키(신청자관리와 중복 제거)
function afParseCrd(wb,fileName,dateCol){   // dateCol: 날짜를 나눌 열 이름(기본 = 분배일 I열)
  const ws=wb.Sheets[wb.SheetNames[0]];if(!ws)return null;
  const aoa=XLSX.utils.sheet_to_json(ws,{header:1,raw:true,defval:''});
  const hi=aoa.findIndex(r=>r&&r.some(c=>String(c).trim()==='고객상태')&&r.some(c=>String(c).trim()==='고객키'));
  if(hi<0)return null;
  const h=aoa[hi].map(c=>String(c).trim()),col=(n,d)=>{const i=h.indexOf(n);return i>=0?i:d;};
  const ci={k:col('고객키',6),ob:7,d:dateCol?col(dateCol,8):8,st:col('고객상태',29)};
  const dayCnt={},rows={},byDate={};let n=0;
  for(let i=hi+1;i<aoa.length;i++){
    const r=aoa[i];if(!r)continue;
    const d=spNormDay(r[ci.d]);if(d)dayCnt[d]=(dayCnt[d]||0)+1;
    if(String(r[ci.st]||'').replace(/\s/g,'')!=='신용정보보류')continue;
    const name=afBare(String(r[ci.ob]||'').replace(/\(종료\)/g,''));if(!name)continue;
    const k=String(r[ci.k]||'').trim();
    (rows[name]=rows[name]||[]).push(k);n++;
    const b=byDate[d||'']||(byDate[d||'']={});(b[name]=b[name]||[]).push(k);
  }
  const date=Object.keys(dayCnt).sort((a,b)=>dayCnt[b]-dayCnt[a])[0]||'';
  return {date,fileName,rows,n,byDate,kind:'crd'};
}
async function afSubDir(test){
  if(!window.showDirectoryPicker)return null;
  if(typeof spIdb!=='undefined'&&!spIdb&&typeof spOpenIDB==='function')await spOpenIDB();
  spDirHandle=spDirHandle||await spIdbGetHandle();
  if(!spDirHandle||!await spVerifyPerm(spDirHandle,false))return null;
  for await(const [n,h] of spDirHandle.entries())if(h.kind==='directory'&&test(n))return h;
  return null;
}
// 1-2 고객관리 DB수/YYYY-MM/WM_고객관리_YYYY-MM-DD.xlsx
async function afFindCrd(iso){
  try{
    const dir=await afSubDir(n=>n.startsWith('1-2'));if(!dir)return null;
    const want=`WM_고객관리_${iso}.xlsx`;let fh=null;
    try{fh=await (await dir.getDirectoryHandle(iso.slice(0,7))).getFileHandle(want);}catch(e){}
    if(!fh)try{fh=await dir.getFileHandle(want);}catch(e){}
    if(!fh)return null;
    const p=afParseCrd(XLSX.read(await (await fh.getFile()).arrayBuffer(),{type:'array'}),want);
    if(p){p.src='공용폴더';if(!p.date)p.date=iso;}
    return p;
  }catch(e){console.warn('1-2 고객관리',e);return null;}
}
// 휴일 근무자: 2-8 그룹표기엑셀/WM_근태보고_그룹_YYYYMM.xls에서 직전 영업일과 기준일 사이 휴일(주말·공휴일)에 근무한 톡이즈 인원
const AF_NOWORK=/연차|휴가|결근|장기공석|경조/;
async function afFindHoliday(prevISO,baseISO){
  const days=[];
  for(let t=new Date(prevISO+'T00:00:00');;){t=new Date(t.getFullYear(),t.getMonth(),t.getDate()+1);const iso=`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}`;if(iso>=baseISO)break;days.push(iso);}
  const res={days,names:{},src:''};
  if(!days.length)return res;
  try{
    const dir=await afSubDir(n=>n.startsWith('2-8'));if(!dir)return null;
    const files=[];
    for(const ym of [...new Set(days.map(d=>d.slice(0,4)+d.slice(5,7)))]){
      let fh=null;for await(const [n,h] of dir.entries())if(h.kind==='file'&&n.includes('근태보고')&&n.includes(ym))fh=h;
      if(!fh)continue;files.push(fh.name);
      const wb=XLSX.read(await (await fh.getFile()).arrayBuffer(),{type:'array'});
      const aoa=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,defval:'',raw:false});
      const h=(aoa[0]||[]).map(c=>String(c).trim()),ni=h.indexOf('이름');
      for(const d of days.filter(d=>d.slice(0,4)+d.slice(5,7)===ym)){
        const j=h.findIndex(c=>c.startsWith(d.slice(5,7)+'/'+d.slice(8,10)));if(j<0)continue;
        for(const r of aoa.slice(1)){const v=String(r[j]||'').trim();if(!v||AF_NOWORK.test(v))continue;const b=afBare(String(r[ni>=0?ni:4]));if(b)(res.names[b]=res.names[b]||[]).push(d.slice(5));}
      }
    }
    res.src=files.join(', ');
  }catch(e){console.warn('근태',e);return null;}
  return res;
}
// 입사일: 2-8 그룹표기엑셀/WM_근태보고_그룹_YYYYMM.xls 「입사일」 열(기준일 달 파일, 없으면 그 전 달)
function afParseHireDate(v){
  if(typeof v==='number'&&v>20000){const d=new Date(Math.round((v-25569)*864e5));return d.toISOString().slice(0,10);}
  const s=String(v||'').trim();let m;
  if((m=s.match(/^(\d{4})[-./]\s*(\d{1,2})[-./]\s*(\d{1,2})/)))return `${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`;
  if((m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/))){const y=m[3].length===2?'20'+m[3]:m[3];return `${y}-${m[1].padStart(2,'0')}-${m[2].padStart(2,'0')}`;}
  return '';
}
async function afFindHires(baseISO){
  try{
    const dir=await afSubDir(n=>n.startsWith('2-8'));if(!dir)return null;
    const b=new Date(baseISO+'T00:00:00'),p=new Date(b.getFullYear(),b.getMonth()-1,1);
    const yms=[baseISO.slice(0,4)+baseISO.slice(5,7),`${p.getFullYear()}${String(p.getMonth()+1).padStart(2,'0')}`];
    for(const ym of yms){
      let fh=null;for await(const [n,h] of dir.entries())if(h.kind==='file'&&n.includes('근태보고')&&n.includes(ym))fh=h;
      if(!fh)continue;
      const wb=XLSX.read(await (await fh.getFile()).arrayBuffer(),{type:'array'});
      const aoa=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,defval:'',raw:true});
      const h=(aoa[0]||[]).map(c=>String(c).trim()),ni=h.indexOf('이름'),hi=h.indexOf('입사일');
      if(hi<0)continue;
      const names={};
      for(const r of aoa.slice(1)){const bn=afBare(String(r[ni>=0?ni:4]||''));const d=afParseHireDate(r[hi]);if(bn&&d)names[bn]=d;}
      return {names,src:fh.name};
    }
  }catch(e){console.warn('입사일',e);}
  return null;
}
// 톡이즈 분배조정 = 톡이즈 오전 분배 화면에서 고치는 설정 파일의 분배조정 줄(이름·기간·비율). 오후도 같은 비율 — 2026-12-17 사용자
//  경로는 오전 화면(TZM_SETTINGS_PATH)과 같은 공용폴더(700_영업관리실) 기준. 탭을 열 때마다 다시 읽는다
const AF_TZ_SETTINGS=['00_2023년 이전자료','10000_고객사업팀','00 DB_분배','_자동백업','톡이즈_오전분배_설정.json'];
let afTzAdj=null;   // {adjust:[{name,start,end,ratio,reason}]} | null(못 읽음)
async function afFindTzAdj(){
  const root=(typeof S!=='undefined'&&S&&S.fsRoot)||null;
  if(!root)return null;
  try{
    let h=root;for(const n of AF_TZ_SETTINGS.slice(0,-1))h=await h.getDirectoryHandle(n);
    const f=await (await h.getFileHandle(AF_TZ_SETTINGS[AF_TZ_SETTINGS.length-1])).getFile();
    const j=JSON.parse(await f.text());
    return {adjust:Array.isArray(j&&j.adjust)?j.adjust:[]};
  }catch(e){console.warn('톡이즈 분배조정',e);return null;}
}
// 톡이즈 근태 패널티 = 오전 분배와 같은 전 영업일 결근 50% (2026-12-17 사용자 「오후에도 근태 패널티」, 신입이 전일 결근이면 25%)
//  근태는 톡이즈 오전 분배 데이터(tz_morning_data.json의 people[].attPrev, 2-8 전 영업일)를 그대로 쓴다. 날짜가 오늘인 것만
//  지각 차감(1·2·3건)은 오전 수량에서 이미 뺀 개수라 오후에 다시 빼지 않는다
const AF_TZ_DATA=['04_영업관리실 성과','09_WM_데일리 성과 RAW','데일리 성과 메일 발송 자료','tz_morning_data.json'];
let afTzPrev=null;   // {date, prevDate, abs:Set(이름 키)} | null(못 읽음)
// 틱톡(전량 로직) 오후(12-22 사용자 정책 변경): 틱톡도 나눌 수량에 넣고, 대상자(김병준·조은혜·조수호) 중 계약이 있어 오늘 오후 수량이 있는 사람이
//  자기 오후 수량까지 틱톡을 먼저(똑같이 돌아가며, 오전 데이터의 대상자 순서), 남는 틱톡(solo.rest)은 다른 사람에게(15-14 「잔량」 로직).
//  solo.give = [{name, n}]
function afTzSolo(solo,elig){
  if(!solo)return solo;
  solo.give=[];solo.rest=solo.n||0;
  if(!(solo.n>0))return solo;
  const ppl=[];
  for(const m of solo.mem||[]){const k=afNameKey(m.name),p=elig.find(q=>afNameKey(q.raw||q.bare)===k||afNameKey(q.bare)===k);if(p&&p.total>0&&!ppl.includes(p))ppl.push(p);}
  const g=ppl.map(()=>0);let n=solo.n;
  for(let moved=true;n>0&&moved;){moved=false;ppl.forEach((p,i)=>{if(n>0&&g[i]<p.total){g[i]++;n--;moved=true;}});}
  solo.give=ppl.map((p,i)=>({name:p.raw||p.bare,n:g[i]}));solo.rest=n;
  return solo;
}
async function afFindTzPrev(){
  const root=(typeof S!=='undefined'&&S&&S.fsRoot)||null;
  if(!root)return null;
  try{
    let h=root;for(const n of AF_TZ_DATA.slice(0,-1))h=await h.getDirectoryHandle(n);
    const j=JSON.parse(await (await (await h.getFileHandle(AF_TZ_DATA[AF_TZ_DATA.length-1])).getFile()).text());
    const abs=new Set((Array.isArray(j&&j.people)?j.people:[]).filter(p=>p&&String(p.attPrev||'').includes('결근')).map(p=>afNameKey(p.name)).filter(Boolean));
    // 전량 로직(내부코드 조건 + ML계열 0~9 전부, 지금 「틱톡」, tzm-calc tzmIsSolo와 같은 모양)과 톡이즈4 출근자 — 오후에 그 DB는 계약자 몫에서 빼고 톡이즈4 한도로(2026-12-21)
    const soloL=(Array.isArray(j&&j.pre)?j.pre:[]).filter(l=>l&&String(l.inner||'').trim()&&[...'0123456789'].every(x=>(l.ml||[]).map(String).includes(x)));
    const solo=soloL.map(l=>({name:String(l.name||''),inner:String(l.inner||''),innerEx:String(l.innerEx||'')}));
    const t4=(Array.isArray(j&&j.people)?j.people:[]).filter(p=>p&&p.group==='톡이즈4'&&!/결근|휴가|연차|공석|오후\s*반차/.test(String(p.attToday||''))).map(p=>String(p.name));
    // 남을 때만 받는 사람(2026-12-21): 전량 로직 대상자에 톡이즈4가 있으면 톡이즈4가 아닌 대상자(조수호) — tzm-calc tzmSoloExtra와 같은 규칙
    const grp=new Map((Array.isArray(j&&j.people)?j.people:[]).filter(p=>p&&p.name).map(p=>[afNameKey(p.name),p.group]));
    const spill=soloL.filter(l=>Array.isArray(l.members)&&l.members.some(m=>grp.get(afNameKey(m))==='톡이즈4'))
      .map(l=>({seq:+l.seq||0,name:String(l.name||''),members:l.members.map(String).filter(m=>grp.has(afNameKey(m))&&grp.get(afNameKey(m))!=='톡이즈4')}))
      .filter(l=>l.members.length);
    const soloSeq=soloL.length===1&&+soloL[0].seq>0?+soloL[0].seq:0;   // 전량 로직이 하나일 때만 먼저 돌리기(둘 이상이면 예전처럼 순차 분배만)
    // 전량 로직 대상자 중 오늘 오후에 있는 사람(12-22): 톡이즈4 먼저, 그다음 다른 대상자(오전 계산과 같은 순서). f = 오전 반차 0.5
    const pp=Array.isArray(j&&j.people)?j.people:[],mem=[];
    for(const l of soloL){
      const ms=(Array.isArray(l.members)?l.members:[]).map(String),t=m=>grp.get(afNameKey(m))==='톡이즈4'?0:1;
      for(const m of ms.slice().sort((a,b)=>t(a)-t(b))){
        const p=pp.find(q=>q&&afNameKey(q.name)===afNameKey(m));
        if(!p||/결근|휴가|연차|공석|오후\s*반차/.test(String(p.attToday||''))||mem.some(x=>afNameKey(x.name)===afNameKey(m)))continue;
        mem.push({name:String(p.name),group:String(p.group||''),f:/오전\s*반차/.test(String(p.attToday||''))?0.5:1});
      }
    }
    return {date:String(j.date||''),prevDate:String(j.prevDate||''),abs,solo,t4,spill,soloSeq,mem};
  }catch(e){console.warn('톡이즈 전일 근태',e);return null;}
}
const afTzPrevOk=()=>!!(afTzPrev&&afTzPrev.date===afBase());
// 그날 기간 안에 드는 첫 줄(오전 계산과 같은 규칙). 이름은 센터 표시와 띄어쓰기를 빼고 맞춘다
const afNameKey=s=>afBare(s).replace(/\s+/g,'');
function afTzAdjOf(bare,iso){
  const k=afNameKey(bare);if(!k||!afTzAdj)return null;
  for(const a of afTzAdj.adjust||[]){
    if(!a||afNameKey(a.name)!==k||!a.start||!a.end||a.ratio==null||a.ratio==='')continue;
    const r=Number(a.ratio);if(!isFinite(r)||r<0)continue;
    if(iso>=a.start&&iso<=a.end)return {ratio:r,reason:String(a.reason||'')};
  }
  return null;
}
// 신입 = 입사일부터 1개월이 지나지 않은 사람(입사 11/13 → 12/13까지)
// 오후 톡이즈를 계약이 있을 때만 받는 사람(12-22 사용자·센터 요청) — 신입 50%(계약 없어도) 예외를 쓰지 않음
// 12-29 조수호 퇴사로 비움. 다시 필요하면 이름(괄호 센터 빼고)을 넣는다
const AF_TZ_CONTRACT_ONLY=[];
const afTzContractOnly=bare=>AF_TZ_CONTRACT_ONLY.some(n=>afNameKey(n)===afNameKey(afBare(bare)));
function afIsNewbie(bare,baseISO){
  const d=afHire&&afHire.names[bare];if(!d)return false;
  const t=new Date(d+'T00:00:00');const end=new Date(t.getFullYear(),t.getMonth()+1,t.getDate());
  const iso=`${end.getFullYear()}-${String(end.getMonth()+1).padStart(2,'0')}-${String(end.getDate()).padStart(2,'0')}`;
  return (baseISO||afBase())<=iso;
}
// 어제 계약 = 신청자관리(일마감) 담당자(N열)별 건수. 코드번호(R열)에 「IN」이 들어간 계약은 뺀다(IN·고객센터IN·고객지원_IN 등)
//  15-7 실계약에는 IN 계약이 섞여 있어 2026-12-01부터 이 파일로 바꿨다(사용자 지정)
function afParseCont(wb,fileName){
  const ws=wb.Sheets[wb.SheetNames[0]];if(!ws)return null;
  const aoa=XLSX.utils.sheet_to_json(ws,{header:1,raw:true,defval:''});
  const hi=aoa.findIndex(r=>r&&r.some(c=>String(c).trim()==='담당자')&&r.some(c=>String(c).trim()==='코드번호'));
  if(hi<0)return null;
  const h=aoa[hi].map(c=>String(c).trim()),col=(name,def)=>{const i=h.indexOf(name);return i>=0?i:def;};
  const ci={k:col('고객키',3),m:col('담당자',13),d:col('신청일',15),code:col('코드번호',17),dd:col('분배일',41)};
  const dayCnt={},recs=[];
  for(let i=hi+1;i<aoa.length;i++){
    const r=aoa[i];if(!r)continue;
    const mgr=String(r[ci.m]||'').trim();if(!mgr)continue;
    const d=spNormDay(r[ci.d]);if(d)dayCnt[d]=(dayCnt[d]||0)+1;
    recs.push({k:String(r[ci.k]||'').trim(),mgr,d,dd:spNormDay(r[ci.dd]),isIn:String(r[ci.code]||'').includes('IN'),isRc:String(r[ci.code]||'').includes('재콜')});
  }
  if(!recs.length)return null;
  const date=Object.keys(dayCnt).sort((a,b)=>dayCnt[b]-dayCnt[a])[0]||'';
  const rows={},seen=new Set(),keys=[];let nIn=0,nAll=0,nDay=0;
  for(const x of recs){
    if(date&&x.d&&x.d!==date)continue;          // 일마감 파일 = 그날 신청분 (다른 날짜 행은 섞여 들어온 것으로 보고 뺀다)
    if(x.k){if(seen.has(x.k))continue;seen.add(x.k);}
    nAll++;
    const name=afBare(x.mgr.replace(/\(종료\)/g,''));
    if(name){const q=rows[name]||(rows[name]={center:afCenter(x.mgr),c:0,dc:0,ci:0});q.ci=(q.ci||0)+(x.isIn?1:0);(q.ks=q.ks||[]).push([x.k,x.isIn?1:0,!x.isIn&&x.dd&&x.dd===x.d&&!x.isRc?1:0]);}   // ks = [고객키, IN, 일계약] — 파일 간 중복 제거용   // ci = IN 계약(톡이즈만 셈)
    if(x.k)keys.push(x.k);
    if(x.isIn){nIn++;continue;}
    if(!name)continue;
    const p=rows[name];
    p.c++;
    if(x.dd&&x.dd===x.d&&!x.isRc){p.dc++;nDay++;}   // 일계약 = 분배일(AP) = 신청일(P). 코드번호에 「재콜」이 있으면 분배일이 같아도 이전 계약(0점)
  }
  return {date,fileName,at:new Date().toISOString(),rows,nIn,nAll,nDay,keys,kind:'cont'};
}
async function afContDir(){
  if(!window.showDirectoryPicker)return null;
  if(typeof spIdb!=='undefined'&&!spIdb&&typeof spOpenIDB==='function')await spOpenIDB();
  spDirHandle=spDirHandle||await spIdbGetHandle();
  if(!spDirHandle)return null;
  if(!await spVerifyPerm(spDirHandle,false))return 'perm';
  try{return await spDirHandle.getDirectoryHandle('1-5 신청자관리(일마감)');}catch(e){}
  for await(const [n,h] of spDirHandle.entries())if(h.kind==='directory'&&n.includes('신청자관리')&&n.includes('일마감'))return h;
  return 'nodir';
}
// 기준일 직전 영업일(주말·공휴일 제외)의 신청자관리_YYMMDD.xlsx (월 폴더 YYYY-MM 아래)
async function afFindYest(base){
  afFolderMsg='';
  let dir;
  try{dir=await afContDir();}catch(e){console.warn('오후 분배 폴더',e);dir=null;}
  if(!dir){afFolderMsg='nohandle';return null;}
  if(dir==='perm'){afFolderMsg='perm';return null;}
  if(dir==='nodir'){afFolderMsg='nodir';return null;}
  let t=new Date(base+'T00:00:00');
  for(let tries=0;tries<10;tries++){
    t=new Date(t.getFullYear(),t.getMonth(),t.getDate()-1);
    const iso=`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}`;
    if(afIsOff(iso))continue;
    const want=`신청자관리_${iso.slice(2,4)}${iso.slice(5,7)}${iso.slice(8,10)}.xlsx`;
    let fh=null;
    try{const md=await dir.getDirectoryHandle(iso.slice(0,7));fh=await md.getFileHandle(want);}catch(e){}
    if(!fh)try{fh=await dir.getFileHandle(want);}catch(e){}
    if(!fh)continue;   // 그 영업일 파일이 없으면 하루 더 앞으로
    try{
      const wb=XLSX.read(await (await fh.getFile()).arrayBuffer(),{type:'array'});
      const p=afParseCont(wb,want);
      if(p){p.src='공용폴더';if(!p.date)p.date=iso;return p;}
    }catch(e){console.warn('신청자관리 읽기',want,e);}
  }
  afFolderMsg='nofile';return null;
}

// ── 화면 진입·끌어놓기 ──
async function afOnShow(){
  if(!afBound)afBind();
  afPane(afPaneNow());
  if(!afToday&&!afYest)afLoadState();
  await afRefreshYest(false);
}
// 오늘 오전 계약 = 공용폴더 「오후분배 당일계약/당일계약_YYMMDD.xlsx」(cms_auto/afternoon.mjs가 매일 13:58에 CMS 1-5 당일~당일로 받음)
async function afFindTodayAuto(iso){
  try{
    const dir=await afSubDir(n=>n.startsWith('오후분배'));if(!dir)return null;
    const want=`당일계약_${iso.slice(2,4)}${iso.slice(5,7)}${iso.slice(8,10)}.xlsx`;
    let fh=null;try{fh=await dir.getFileHandle(want);}catch(e){return null;}
    const f=await fh.getFile();
    const p=afParseCont(XLSX.read(await f.arrayBuffer(),{type:'array'}),want);
    if(p){p.src=`CMS 자동 ${new Date(f.lastModified).toTimeString().slice(0,5)}`;if(!p.date)p.date=iso;}
    return p;
  }catch(e){console.warn('오후분배 당일계약',e);return null;}
}
// 톡이즈 신용정보 보류 = 공용폴더 「오후분배 당일계약/톡이즈_신용보류_YYMMDD.xlsx」(cms_auto/tz_credit.mjs가 매일 14:00에 1-2 오더일 직전 영업일~오늘로 받음)
//  오더일이 오늘이면 오늘 칸, 그 전이면 어제 칸. 파일이 있으면 공용폴더 DB수 파일보다 우선 (12-03)
async function afFindCrdAuto(iso){
  try{
    const dir=await afSubDir(n=>n.startsWith('오후분배'));if(!dir)return null;
    const want=`톡이즈_신용보류_${iso.slice(2,4)}${iso.slice(5,7)}${iso.slice(8,10)}.xlsx`;
    let fh=null;try{fh=await dir.getFileHandle(want);}catch(e){return null;}
    const f=await fh.getFile();
    const p=afParseCrd(XLSX.read(await f.arrayBuffer(),{type:'array'}),want,'오더일');if(!p)return null;
    const src=`CMS 자동 ${new Date(f.lastModified).toTimeString().slice(0,5)}`;
    const part=(test,date)=>{const rows={};let n=0;for(const d in p.byDate)if(test(d))for(const k in p.byDate[d]){(rows[k]=rows[k]||[]).push(...p.byDate[d][k]);n+=p.byDate[d][k].length;}return {date,fileName:want,rows,n,src,kind:'crd'};};
    return {y:part(d=>d<iso,(afYest&&afYest.date)||''),t:part(d=>d>=iso,iso)};
  }catch(e){console.warn('톡이즈 신용보류',e);return null;}
}
const afIsCrdAuto=x=>!!(x&&String(x.src||'').startsWith('CMS 자동'));
async function afLoadTodayAuto(){const t=await afFindTodayAuto(afBase());if(t){afToday=t;afSaveState();afRender();afToast&&afToast('CMS 당일 계약을 불러왔습니다');}else{afToast&&afToast('아직 오늘 파일이 없습니다 (매일 13:58 시작, 보통 14:05 전 저장)');}}
async function afRefreshYest(request){
  if(afBusy)return;
  if(request&&spDirHandle&&!await spVerifyPerm(spDirHandle,true)){afRender();return;}
  if(!afToday||!String(afToday.src||'').startsWith('끌어놓')){const t=await afFindTodayAuto(afBase());if(t){afToday=t;afSaveState();}}   // 직접 끌어놓은 파일이 우선
  {const ca=await afFindCrdAuto(afBase());if(ca){if(!afCrdT||afCrdT.src!=='올림')afCrdT=ca.t;if(!afCrdY||afCrdY.src!=='올림')afCrdY=ca.y;afSaveState();}}   // 직접 올린 파일이 우선
  if(!afHire)afHire=await afFindHires(afBase());
  {const a=await afFindTzAdj();if(a||!afTzAdj)afTzAdj=a;}
  {const a=await afFindTzPrev();if(a||!afTzPrev)afTzPrev=a;}   // 오전 분배 데이터의 전 영업일 근태   // 오전 화면에서 고친 분배조정을 탭 열 때마다 다시
  if(!afYestAuto&&afYest){afRender();return;}
  afBusy=true;afRender();
  try{
    afYest=await afFindYest(afBase());
    if(!afIsCrdAuto(afCrdY)&&(!afCrdY||afCrdY.src!=='올림'||!afYest||afCrdY.date!==afYest.date))afCrdY=afYest?await afFindCrd(afYest.date):null;   // 직접 올린 파일이 우선
    afHol=afYest?await afFindHoliday(afYest.date,afBase()):null;
    afHire=await afFindHires(afBase());
    if(!afIsCrdAuto(afCrdT)&&(!afCrdT||(afCrdT.src!=='올림'&&afCrdT.date!==afBase()))){const t=await afFindCrd(afBase());if(t)afCrdT=t;}
  }finally{afBusy=false;}
  afRender();
}
function afBase(){return afTodayISO();}   // 기준일 = 실제 오늘. 지난 날짜 파일이 남아 있어도 밀리지 않게
function afBind(){
  afBound=true;
  const pg=afEl('page-afternoon');
  let depth=0;
  pg.addEventListener('dragenter',e=>{if(![...(e.dataTransfer.types||[])].includes('Files'))return;depth++;pg.classList.add('af-drag');});
  pg.addEventListener('dragleave',()=>{depth=Math.max(0,depth-1);if(!depth)pg.classList.remove('af-drag');});
  pg.addEventListener('dragover',e=>{e.preventDefault();e.stopPropagation();if(e.dataTransfer)e.dataTransfer.dropEffect='copy';});
  pg.addEventListener('drop',async e=>{e.preventDefault();e.stopPropagation();depth=0;pg.classList.remove('af-drag');if(e.dataTransfer.files.length){if(afPaneNow()==='rooms')afRoomFile(e.dataTransfer.files[0]);else await afIngest([...e.dataTransfer.files]);}});
}
// 톡이즈 신용정보 보류(1-2) 파일 — 분배일이 어제면 어제 칸, 오늘(기준일)이면 오늘 칸. 한 파일에 둘 다 있으면 나눠 넣는다
function afApplyCrd(crd){
  const pick=(d)=>{const rows=crd.byDate&&crd.byDate[d];if(!rows)return null;let n=0;for(const k in rows)n+=rows[k].length;return {date:d,fileName:crd.fileName,rows,n,src:'올림',kind:'crd'};};
  const base=afBase(),yd=afYest&&afYest.date;
  const t=pick(base),y=yd?pick(yd):null,out=[];
  if(t){afCrdT=t;out.push(`오늘 ${t.n}건`);}
  if(y){afCrdY=y;out.push(`어제 ${y.n}건`);}
  if(!t&&!y){crd.src='올림';afCrdT=crd;out.push(`${crd.n}건(분배일 ${afFmtD(crd.date)} → 오늘로)`);}
  return `톡이즈 신용정보 보류: ${out.join(' · ')}`;
}
function afClearCrd(){afCrdT=null;afCrdY=null;afSaveState();afRefreshYest();}
// ── CMS 분배방 만들기 (2026-12-02) ── 현황표 열 = 방. 요청 파일을 공용폴더에 쓰면 cms_auto/rooms.mjs(PM2 cms-rooms)가 만든다
let afRoomPlan=null, afRoomPoll=0;
// 이 카드에 끌어놓은 파일 = 실제 분배 현황표 (페이지 전체 끌어놓기와 섞이지 않게 여기서 멈춘다)
function afRoomDrop(e){e.preventDefault();e.stopPropagation();const c=afEl('afRoomCard');if(c)c.classList.remove('af-room-drag');const pg=afEl('page-afternoon');if(pg)pg.classList.remove('af-drag');const f=e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0];if(f)afRoomFile(f);}
const AF_BRIDGE='데일리 성과 메일 발송 자료';
async function afRoomFile(f){
  if(!f)return;
  try{
    let buf=await f.arrayBuffer();buf=await wmXlUnlock(buf,f.name);
    const wb=XLSX.read(buf,{type:'array',cellStyles:true});   // cellStyles: 색칠한 회차 제목
    const ws=wb.Sheets['기준표']||wb.Sheets[wb.SheetNames[0]];
    const aoa=XLSX.utils.sheet_to_json(ws,{header:1,defval:null,raw:true});
    const isName=v=>typeof v==='string'&&/^\s*\(R_/.test(v);
    const cnt={};aoa.forEach(r=>(r||[]).forEach((v,j)=>{if(isName(v))cnt[j]=(cnt[j]||0)+1;}));
    const nc=+Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0];
    if(isNaN(nc))throw new Error('코디 이름 (R_…) 열을 못 찾았습니다');
    const people=aoa.filter(r=>r&&isName(r[nc]));
    let hr=-1,best=0;
    aoa.forEach((r,i)=>{if(!r||r.some(isName))return;const n=r.filter(v=>typeof v==='string'&&/계열|홈페이지|홈피|브검|타임보드|hp_in|japer|esper|frper|중국어/i.test(v)).length;if(n>best){best=n;hr=i;}});
    if(hr<0)throw new Error('방 이름 머리글 행을 못 찾았습니다');
    const sums={};for(const r of people)r.forEach((v,j)=>{if(typeof v==='number')sums[j]=(sums[j]||0)+v;});
    let tr=-1,tb=-1;
    for(let i=Math.max(0,hr-5);i<hr;i++){const r=aoa[i]||[];let m=0;for(const j in sums)if(sums[j]&&r[j]===sums[j])m++;if(m>tb){tb=m;tr=i;}}
    const head=aoa[hr],tot=aoa[tr]||[];
    // 구간 (2026-12-02 사용자 설명): J열부터 = 오전 일반 / 「N시 …」 열 = 그 시간 타임보드 방, 그 오른쪽 = 같은 시간 방들
    //  / 「오후 일반」 열 = 오후 합계 칸(방 아님), 그 오른쪽 = 오후 방들
    const date=afTodayISO(),md=`${+date.slice(5,7)}/${+date.slice(8,10)}`;
    const rooms=[],segs=[];
    let seg={key:'am',name:'오전 일반'};segs.push(seg);
    const num=v=>typeof v==='number'?v:0;
    const addRoom=(j,label,marker,bare)=>{
      const total=num(tot[j]);if(!total)return;
      // half: H열에 「50%」와 「결근」이 같이 적힌 사람(예: '[7] 50% 결근') = 전 영업일 결근으로 현황표에 이미 반으로 적은 사람 (2026-12-07)
      const ps=people.map(r=>{const h=String(r[7]??'');return {name:String(r[nc]).trim(),n:num(r[j]),...(/50\s*%/.test(h)&&/결근/.test(h)?{half:true}:{})};}).filter(p=>p.n>0);
      const title=marker?`${md} ${bare}`:`${md} ${seg.name} ${label}`;
      rooms.push({col:XLSX.utils.encode_col(j),label,seg:seg.key,segName:seg.name,marker,title,total,people:ps,sum:ps.reduce((a,p)=>a+p.n,0),on:false});
    };
    // 색칠한 머리글 칸 = 회차 제목 (2026-12-07 사용자 요청). 하나라도 있으면 글자 규칙 대신 이걸 쓴다.
    //  첫 색칠 칸 앞 = 오전 일반 / 색칠 칸부터 다음 색칠 칸 앞까지 = 그 회차, 방 제목 = 「날짜 회차 제목 열 이름」
    //  제목 칸 자체는 사람마다 값이 오른쪽 칸들 합과 같으면 합계 칸(방 아님), 아니면 그 칸도 방(「날짜 제목」)
    const rg=XLSX.utils.decode_range(ws['!ref']||'A1');
    const filled=j=>{const c=ws[XLSX.utils.encode_cell({r:hr+rg.s.r,c:j+rg.s.c})],st=c&&c.s;if(!st||st.patternType!=='solid'||!st.fgColor)return false;const fc=st.fgColor;if(fc.rgb)return !/^(FF)?FFFFFF$/i.test(fc.rgb);return !(fc.theme===0&&!fc.tint);};
    //  분배 칸은 「개인당 총계」 열 앞까지(그 오른쪽 성과표의 색칠 칸, 예: 총 광고비는 보지 않는다)
    let lim=head.length;for(const r of aoa){const x=(r||[]).findIndex(v=>typeof v==='string'&&v.replace(/\s/g,'')==='개인당총계');if(x>=0){lim=x;break;}}
    const isLab=j=>j>=9&&j<lim&&typeof head[j]==='string'&&!!head[j].trim();
    const pmText=j=>head[j].replace(/\s/g,'').includes('오후일반');
    //  색칠 칸이 있으면 예전 글자 규칙(「N시 …」·「오후 일반」)도 회차 제목으로 같이 본다 — 오후 일반을 안 칠하고 오후 2차만 칠해도 되게
    const colored=head.some((_,j)=>isLab(j)&&filled(j));
    const marks=colored?head.map((_,j)=>isLab(j)&&(filled(j)||pmText(j)||/^\d{1,2}\s*시/.test(head[j].trim().replace(/^\d{1,2}\s*\/\s*\d{1,2}\s*/,'')))?j:-1).filter(j=>j>=0):[];
    if(marks.length){
      head.forEach((lab,j)=>{
        if(!isLab(j))return;
        const label=lab.replace(/\s+/g,' ').trim(),bare=label.replace(/^\d{1,2}\s*\/\s*\d{1,2}\s*/,'');
        const k=marks.indexOf(j);
        if(k<0){addRoom(j,label,false,bare);return;}
        seg={key:'c'+j,name:bare};segs.push(seg);
        const end=k+1<marks.length?marks[k+1]:head.length,right=[];
        for(let x=j+1;x<end;x++)if(isLab(x))right.push(x);
        const rs=r=>right.reduce((a,x)=>a+num(r[x]),0);
        const isTotal=right.length>0&&people.some(r=>rs(r)>0)&&people.every(r=>num(r[j])===rs(r));
        if(!isTotal&&!(pmText(j)&&!right.length))addRoom(j,label,true,bare);   // 오른쪽 방 없는 「오후 일반」 칸은 예전처럼 방 아님
      });
    }else head.forEach((lab,j)=>{
      if(j<9||typeof lab!=='string'||!lab.trim())return;   // J열(9)부터
      const label=lab.replace(/\s+/g,' ').trim();
      let marker=false;
      // 「오후 일반」이 들어간 열(예: 「12시(영, 일) + 오후 일반」 — 12·13시 타임보드를 오후 일반과 함께 뿌리는 날) = 오후 합계 칸, 방 아님
      if(label.replace(/\s/g,'').includes('오후일반')){seg={key:'pm',name:label};segs.push(seg);return;}
      // 회차 제목 열: 「12시 …」 또는 날짜가 붙은 「12/2 12시(영, 일)」. 왼쪽에 이런 열이 없으면 오전 일반 (2026-12-02 사용자 확인)
      const bare=label.replace(/^\d{1,2}\s*\/\s*\d{1,2}\s*/,'');
      if(/^\d{1,2}\s*시/.test(bare)){seg={key:'h'+j,name:bare};segs.push(seg);marker=true;}
      addRoom(j,label,marker,bare);
    });
    const used=segs.filter(g=>rooms.some(r=>r.seg===g.key));
    const pick=!marks.length&&used.some(g=>g.key==='pm')?'pm':(used.length?used[used.length-1].key:'');   // 기본 = 오후 구간(색칠했거나 없으면 맨 뒤 구간)
    rooms.forEach(r=>r.batch=r.seg+'|'+(afBatchKey(r)||r.col));
    afRoomErr='';afPane('rooms');
    afRoomPlan={fileName:f.name,date,hr:hr+1,tr:tr+1,rooms,segs:used,seg:'',done:new Set()};
    afRoomSeg(pick);
    afRoomResume();
    return;
    afRenderRooms();
  }catch(e){afRoomPlan=null;afRoomErr=e.message;afRenderRooms();}
}
// 묶음 (2026-12-03 사용자 요청): 방을 한꺼번에 20개 만들면 헷갈리니 묶음 하나씩 만들고 확인 → 다음 묶음.
//  같은 구간 안에서 「○○ 상위」「○○ 하위」 = 한 묶음(방은 두 개), 「…계열」(ML 유무 무관) = 모두 한 묶음, 나머지(홈페이지·브검 등) = 방 하나가 한 묶음
function afBatchKey(r){
  if(r.marker)return '';
  if(/계열/.test(r.label))return 'ML';   // ML 0계열이든 그냥 2-5계열이든 계열 칸은 모두 한 묶음 (12-03)
  const m=r.label.match(/^(.*\S)\s*(상위|하위)$/);
  return m?'P:'+m[1]:'';
}
function afRoomBatch(i){const P=afRoomPlan;if(!P||!P.rooms[i])return;const b=P.rooms[i].batch;P.rooms.forEach(r=>r.on=r.batch===b&&r.sum===r.total);afRenderRooms();afRoomRequest(true);}
function afRoomSet(i,k,v){const r=afRoomPlan&&afRoomPlan.rooms[i];if(!r)return;r[k]=k==='on'?!!v:String(v);afRenderRooms();}
function afRoomAll(v){const P=afRoomPlan;if(!P)return;P.rooms.forEach(r=>r.on=!!v&&r.sum===r.total&&(!P.seg||P.seg==='*'||r.seg===P.seg));afRenderRooms();}
// 구간 고르기: 그 구간 방만 체크 (사람별 합계가 수량과 다른 방은 빼고)
function afRoomSeg(key){const P=afRoomPlan;if(!P)return;P.seg=key;P.rooms.forEach(r=>r.on=(key==='*'||r.seg===key)&&r.sum===r.total);afRenderRooms();}
// 화면 나누기 (2026-12-07): 「CMS 분배방 만들기」(하루 종일) / 「오후 수량 나누기」(오후 2시). 고른 쪽을 기억한다
function afPane(p){
  p=p==='calc'?'calc':'rooms';
  try{localStorage.setItem('af_pane',p);}catch(e){}
  const r=afEl('afPaneRooms'),c=afEl('afPaneCalc');
  if(r)r.style.display=p==='rooms'?'':'none';
  if(c)c.style.display=p==='calc'?'':'none';
  document.querySelectorAll('#page-afternoon .af-pane-btn').forEach(b=>b.classList.toggle('on',b.dataset.pane===p));
  if(p==='rooms')afRenderRooms();
  afRenderMedia();
}
function afPaneNow(){try{return localStorage.getItem('af_pane')==='calc'?'calc':'rooms';}catch(e){return 'rooms';}}
let afRoomErr='';
const afRoomPick=`<label class="pv-btn" style="cursor:pointer">파일 고르기<input type="file" accept=".xlsx" hidden onchange="afRoomFile(this.files[0]);this.value=''"></label>`;
// 칸은 맞았어도 저장하다 실패(error)한 방은 「확인 OK」가 아니다 (QA 12-11: 저장 시간 초과 방이 파란 확인 OK로 보였음)
function afRoomOk(x){return !!(x&&x.ok&&!x.error);}
// 진행 상황 한 줄(큰 띠): 차례로 만들기 중이면 몇 번째 묶음·무엇을 기다리는지 + [멈추기]
function afRoomBanner(st,onN){
  if(!st)return '';
  const res=st.results||[],n=k=>res.filter(k).length;
  if(st.state==='running'&&st.chain){
    const c=st.chain;
    return `<div class="af-banner af-run"><div><b>⏳ 차례로 만드는 중 — ${c.at}/${c.of} 묶음</b><div class="af-banner-sub">${c.step==='wait'?'CMS에서 분배완료 기다리는 중':'방 만드는 중'}: ${afEsc((c.titles||[]).join(', '))}</div></div><button class="pv-btn" onclick="afRoomStop()">멈추기</button></div>`;
  }
  if(st.state==='running')return `<div class="af-banner af-run"><b>⏳ 방 만드는 중 ${res.length}/${onN}</b></div>`;
  if(st.state==='error')return `<div class="af-banner af-bad"><div><b>멈췄습니다</b><div class="af-banner-sub">${afEsc(st.error||'')}</div></div></div>`;
  if(st.state==='done'){
    const bad=n(r=>!afRoomOk(r)&&!r.skip&&!r.saved);
    return `<div class="af-banner ${bad?'af-bad':'af-ok'}"><div><b>${bad?'끝났지만 문제 '+bad+'개':'✓ 끝'}</b><div class="af-banner-sub">저장 ${n(r=>r.saved)} · 확인 ${n(r=>afRoomOk(r)&&!r.saved)} · 건너뜀 ${n(r=>r.skip)}${bad?' — 아래 표의 빨간 줄을 확인해 주세요':''}</div></div></div>`;
  }
  return '';
}
function afRenderRooms(st){
  const el=afEl('afRooms');if(!el)return;
  if(!afRoomPlan){
    el.innerHTML=`<div class="tg-h2">CMS 분배방 만들기</div>${afRoomErr?`<div class="af-warn">⚠ ${afEsc(afRoomErr)}</div>`:''}
      <div class="af-drop"><b>오늘 분배 현황표를 여기에 끌어놓아 주세요</b><span>열 하나가 방 하나가 됩니다. 색칠한 머리글 칸이 회차 제목입니다.</span>${afRoomPick}</div>`;
    return;
  }
  const P=afRoomPlan;
  if(st)P.lastSt=st;else st=P.lastSt;
  if(st&&st.reqAt&&P.chainAt&&st.reqAt!==P.chainAt&&st.state!=='running')P.chainAt=0;
  const res={};(st&&st.results||[]).forEach(r=>res[r.title]=r);
  if(st)(st.results||[]).forEach(r=>{if(r.saved)P.done.add(r.title);});
  const busy=!!(st&&st.state==='running');
  const show=P.rooms.map((r,i)=>({r,i})).filter(({r})=>!P.seg||P.seg==='*'||r.seg===P.seg);
  const on=P.rooms.filter(r=>r.on);
  const doneN=show.filter(({r})=>P.done.has(r.title.trim())).length;
  // 다음 할 묶음 = 보이는 방 중 아직 안 끝난 첫 묶음
  const next=(show.find(({r})=>!P.rooms.filter(q=>q.batch===r.batch).every(q=>P.done.has(q.title.trim())))||{}).r;
  let h=`<div class="af-rhead"><div><div class="tg-h2" style="margin:0">CMS 분배방 만들기</div>
      <div class="af-file">📄 ${afEsc(P.fileName)} · ${afFmtD(P.date)} · 방 ${P.rooms.length}개</div></div>
    <div style="display:flex;gap:6px">${afRoomPick.replace('파일 고르기','다른 파일')}</div></div>`;
  h+=afRoomBanner(st,on.length);
  if(P.segs&&P.segs.length>1)h+=`<div class="af-segs">${P.segs.map(g=>{const rs=P.rooms.filter(r=>r.seg===g.key),d=rs.filter(r=>P.done.has(r.title.trim())).length;return `<button class="af-seg${P.seg===g.key?' on':''}" onclick="afRoomSeg('${g.key}')">${afEsc(g.name)} <span>${d}/${rs.length}</span></button>`;}).join('')}</div>`;
  h+=`<div class="af-prog">이 회차 <b>${doneN}/${show.length}</b>개 완료${next&&!busy?` · 다음: <b>${afEsc(next.title)}</b>${P.rooms.filter(q=>q.batch===next.batch).length>1?' 외':''}`:''}</div>`;
  const man=!!P.manual;
  h+=`<div class="tg-scroll"><table class="tg-tbl af-tbl af-rooms"><tr><th style="width:150px">만들기</th>${man?'<th></th>':''}<th>방 이름 (CMS)</th><th>수량</th><th>인원</th><th>상태</th></tr>`;
  show.forEach(({r,i},k)=>{
    const x=res[r.title],bad=r.sum!==r.total;
    const first=!k||show[k-1].r.batch!==r.batch,bs=P.rooms.filter(q=>q.batch===r.batch),bDone=bs.every(q=>P.done.has(q.title.trim()));
    const isNext=next&&r.batch===next.batch,dis=busy||bs.some(q=>q.sum!==q.total);
    const bCell=first?`<td class="af-batch${isNext&&!busy?' af-next':''}" rowspan="${bs.filter(q=>show.some(s=>s.r===q)).length}">${bDone?'<span class="af-done">✓ 완료</span>':
      `<button class="pv-btn tg-mini${isNext?' pv-dark':''}" ${dis?'disabled':''} onclick="afRoomBatch(${i})">방 ${bs.length}개 만들기</button><button class="pv-btn tg-mini af-chain" ${busy?'disabled':''} onclick="afRoomChain(${i})" title="이 묶음부터 이 회차 끝까지, 분배완료를 확인하며 차례로">여기부터 차례로</button>`}</td>`:'';
    const why=[];
    if(bad)why.push(`사람별 합계 ${r.sum} ≠ 수량 ${r.total} — 현황표를 고쳐 다시 올려 주세요`);
    let cls='',stTxt='';
    if(P.done.has(r.title.trim())||(x&&x.saved)){cls='af-row-ok';stTxt='<span class="af-done">저장됨</span>';}
    else if(x&&x.skip){stTxt=`<span class="tg-src">${afEsc(x.skip)}</span>`;}
    else if(afRoomOk(x)){stTxt=`<span style="color:#2563eb">확인 OK (CMS ${x.calc})</span>`;}
    else if(x){cls='af-row-bad';why.push(...[x.error,x.calc!=null&&x.calc!==r.total?'CMS '+x.calc+' / 현황표 '+r.total:'',x.missing&&x.missing.length?'CMS에 없는 이름: '+x.missing.join(', '):'',x.wrongN?'개인 수량 다름 '+x.wrongN+'명':'',x.noMark&&x.noMark.length?'CMS 전일 결근 차감인데 H열에 50% 결근 표시 없음: '+x.noMark.join(', ')+' — 현황표를 반으로 줄였는지 확인':''].filter(Boolean));}
    if(bad)cls='af-row-bad';
    if(x&&x.adjusted&&x.adjusted.length)stTxt+=` <span class="tg-src" title="${afEsc(x.adjusted.join(', '))}">결근 보정 ${x.adjusted.length}명</span>`;
    if(why.length)stTxt+=`<div class="af-why">${why.map(afEsc).join('<br>')}</div>`;
    h+=`<tr class="${cls}${man&&!r.on?' tg-off':''}">${bCell}${man?`<td><input type="checkbox" ${r.on?'checked':''} ${bad?'disabled':''} onchange="afRoomSet(${i},'on',this.checked)"></td>`:''}
      <td><input class="pv-input af-title" value="${afEsc(r.title)}" title="${afEsc(r.col+'열 · '+r.label)}" onchange="afRoomSet(${i},'title',this.value)"></td><td class="n">${r.total}</td><td class="n">${r.people.length}</td><td class="af-st">${stTxt}</td></tr>`;
  });
  h+='</table></div>';
  h+=`<details class="af-more" ${man?'open':''} ontoggle="if(afRoomPlan){afRoomPlan.manual=this.open;if(this.open!==${man})afRenderRooms();}"><summary>직접 골라 만들기 · 확인만 해 보기</summary>
    <div style="display:flex;gap:8px;margin-top:8px;align-items:center;flex-wrap:wrap">
      <button class="pv-btn tg-mini" onclick="afRoomAll(1)">이 회차 전체 선택</button><button class="pv-btn tg-mini" onclick="afRoomAll(0)">전체 해제</button>
      <span class="tg-src">${on.length}개 선택 · ${on.reduce((a,r)=>a+r.total,0).toLocaleString()}건</span>
      <button class="pv-btn" ${on.length&&!busy?'':'disabled'} onclick="afRoomRequest(false)">확인만 (저장 안 함)</button>
      <button class="pv-btn pv-dark" ${on.length&&!busy?'':'disabled'} onclick="afRoomRequest(true)">CMS에 방 ${on.length}개 만들기</button>
    </div></details>`;
  el.innerHTML=h;
}
async function afBridgeDir(){
  spDirHandle=spDirHandle||await spIdbGetHandle();
  if(!spDirHandle)throw new Error('공용폴더가 연결돼 있지 않습니다 (맨 위 [공용폴더 연결])');
  if(await spDirHandle.queryPermission({mode:'readwrite'})!=='granted'&&await spDirHandle.requestPermission({mode:'readwrite'})!=='granted')throw new Error('공용폴더 쓰기 허용이 필요합니다');
  return spDirHandle.getDirectoryHandle(AF_BRIDGE,{create:true});
}
// 실행 뒤 1-2 확인(감시 프로그램 check, 12-21): 계획보다 덜 받은 사람
function afTzCheckHtml(c){
  if(!c)return '';
  if(c.error)return `<div class="af-warn">⚠ 계획대로 나갔는지 확인하지 못했습니다: ${afEsc(c.error)}</div>`;
  if(c.unknown)return '';
  if(!c.short.length)return `<div class="af-sum">1-2 확인: 계획 ${c.plan}건 모두 나갔습니다(실제 ${c.actual}건)</div>`;
  return `<div class="af-warn">⚠ 1-2 확인: 계획 ${c.plan}건 중 ${c.actual}건 나감. 덜 받은 ${c.short.length}명 — ${c.short.map(x=>`${afEsc(afBare(x.name))} ${x.got}/${x.plan}`).join(' · ')} (중복 ${c.dup} · 불량 ${c.bad})</div>`;
}
// 오후 그룹 비중 맞추기 결과 한 줄. 못 맞췄으면 빨간 글, 그룹을 모르는 사람은 이름을 덧붙임
function afTzFitHtml(f){
  if(!f||!f.line)return '';
  const unknown=(f.unknown||[]).length?` · 그룹 모름 ${f.unknown.map(afBare).join(', ')}`:'';
  return `<div class="tg-help"${f.warn?' style="color:#dc2626"':''}>${afEsc(f.line+unknown)}</div>`;
}
let afTzPoll=0;
// 보낸 요청이 끝나기 전에는 다시 보내지 않는다(12-23: 버튼이 두 번 눌려 7초 뒤 두 번째 실행 → 13건 더 나감). 값 = 보낸 시각, 0 = 없음
let afTzBusy=0;
const AF_TZ_REPEAT_MS=10*60*1000;   // 감시 프로그램 tzRepeatBlock과 같은 10분
// 오늘 순차 분배가 10분 안에 끝났으면 그 상태(cms_tz_status.json), 아니면 null
async function afTzRecentRun(){
  try{
    const st=JSON.parse(await (await (await (await afBridgeDir()).getFileHandle('cms_tz_status.json')).getFile()).text());
    const at=st&&st.blocked?+st.lastAt:+(st&&st.updatedAt);   // 감시 프로그램이 막은 상태면 그 직전 실행 시각
    if(st&&st.date===afTodayISO()&&((st.state==='done'&&st.ran)||st.blocked)&&at&&Date.now()-at<AF_TZ_REPEAT_MS)return {...st,at};
  }catch(e){}
  return null;
}
async function afTzRequest(mode){   // 0 확인만, 2 저장 + 순차 분배 실행
  if(afTzBusy&&Date.now()-afTzBusy<AF_TZ_REPEAT_MS){afToast('앞서 보낸 15-14 요청이 아직 끝나지 않았습니다. 끝난 뒤 다시 눌러 주세요');return;}
  const a=afAllocate();const TP=a&&a.pools.tz;if(!TP)return;
  const people=TP.elig.filter(p=>p.total>0).map(p=>({name:p.raw||p.bare,n:p.total}));
  if(!people.length)return;
  const sg=TP.solo&&Array.isArray(TP.solo.give)?TP.solo.give.filter(x=>x.n>0):[];
  if(mode===2&&!confirm(`CMS 15-14 톡이즈: ${people.length}명에게 오후 ${people.reduce((x,p)=>x+p.n,0)}건을 더해 코디 관리를 저장하고(나머지 0), 순차 분배를 실행합니다.${sg.length?`
이 중 틱톡 ${sg.reduce((a,x)=>a+x.n,0)}건은 계약 있는 대상자(${sg.map(x=>afBare(x.name)+' '+x.n+'건').join(', ')})에게 순차 분배 전에 「${TP.solo.names[0]||'틱톡'}」 로직만 먼저 돌려 줍니다.${TP.solo.rest>0?` 남는 틱톡 ${TP.solo.rest}건은 다른 사람에게 갑니다.`:''}`:''}
실제로 DB가 나갑니다. 진행하시겠습니까?`))return;
  afTzBusy=Date.now();   // 확인 창을 닫자마자(기다리기 전에) 표시해야 두 번째 클릭이 막힌다
  let again=false;
  if(mode===2){
    const rr=await afTzRecentRun();
    if(rr){
      const min=Math.max(1,Math.floor((Date.now()-rr.at)/60000));
      if(!confirm(`${min}분 전에 오늘 톡이즈 순차 분배를 이미 실행했습니다.
한 번 더 실행하면 코디 관리 한도가 또 올라가고 남은 DB가 더 나갑니다.
버튼을 두 번 누른 것이면 「취소」를 눌러 주세요. 정말 한 번 더 분배하시겠습니까?`)){afTzBusy=0;return;}
      again=true;
    }
  }
  try{
    const dir=await afBridgeDir();
    const req={date:afTodayISO(),save:mode>0,run:mode===2,again,by:(typeof authUser!=='undefined'&&authUser&&authUser.id)||'',at:Date.now(),people};
    // 전량 로직(틱톡) 먼저(12-21): 순차 분배 전에 그 로직만, 계약 있는 대상자 몫대로(12-22). 틱톡 몫은 오후 수량 안이라 extra 아님 → 끝나면 한도 = 오후 계획
    if(TP.solo&&TP.solo.seq>0&&sg.length)req.solo=[{seq:TP.solo.seq,logic:TP.solo.names[0]||'',give:sg.map(x=>({name:x.name,n:x.n,extra:false}))}];
    const w=await (await dir.getFileHandle('cms_tz_request.json',{create:true})).createWritable();await w.write(JSON.stringify(req));await w.close();
    afToast(mode?'15-14 실행 요청을 보냈습니다':'15-14 확인 요청을 보냈습니다');
    const el=afEl('afTzStatus');if(el)el.innerHTML='<span class="tg-src">⏳ 요청 보냄 — 10초 안에 시작합니다</span>';
    clearInterval(afTzPoll);let n=0;
    afTzPoll=setInterval(async()=>{
      if(++n>150){clearInterval(afTzPoll);afTzBusy=0;return;}
      try{
        const st=JSON.parse(await (await (await (await afBridgeDir()).getFileHandle('cms_tz_status.json')).getFile()).text());
        if(st.reqAt!==req.at)return;
        const el=afEl('afTzStatus');if(!el)return;
        if(st.state==='running'){el.innerHTML='<span class="tg-src">⏳ CMS 작업 중…</span>';return;}
        clearInterval(afTzPoll);afTzBusy=0;
        const recv=(st.recv||[]).map(r=>`${afEsc(r.name)} ${r.before??'-'}${r.got!=null&&r.got>(r.before||0)?`(받음 ${r.got})`:''}→<b>${r.to}</b>`).join(' · ');   // 받음 = 재분배 등으로 오전 한도보다 많이 받아 그 수에 더한 사람
        el.innerHTML=(st.error?`<div class="af-warn">⚠ ${afEsc(st.error)}</div>`:'')+(st.warn?`<div class="af-warn">⚠ ${afEsc(st.warn)}</div>`:'')+
          `<div class="af-sum">${st.ran?'<b style="color:#16a34a">순차 분배 실행 완료</b>':st.saved?'<b>코디 관리 저장됨</b>':'확인 결과'} · 받는 사람 ${(st.recv||[]).length}명 · 0으로 바뀌는 사람 ${st.zeroed??'-'}명${st.cnt!=null?` · 분배수량 전체조회 ${st.cnt}`:''}${(st.solo||[]).map(l=>` · ${afEsc(l.logic)} 먼저 ${(l.give||[]).map(g=>`${afEsc(afBare(g.name))} ${g.got}건(계획 ${g.n})`).join(', ')}`).join('')}</div>${afTzCheckHtml(st.check)}${afTzFitHtml(st.fit)}<div class="tg-help">${recv}</div>`;
      }catch(e){}
    },4000);
  }catch(e){afTzBusy=0;alert('요청 실패: '+e.message);}
}
async function afRoomRequest(save,chain){
  const P=afRoomPlan;if(!P)return;
  const bOrder=[...new Set(P.rooms.map(r=>r.batch))];
  const rooms=P.rooms.filter(r=>r.on).map(r=>({title:r.title.trim(),total:r.total,people:r.people,batch:bOrder.indexOf(r.batch)}));
  if(!rooms.length)return;
  const nb=new Set(rooms.map(r=>r.batch)).size;
  if(chain&&!confirm(`CMS에 ${afFmtD(P.date)} 분배방을 묶음 ${nb}개(방 ${rooms.length}개)로 차례로 만듭니다.\n한 묶음을 만들고, 15-2 목록에서 그 방이 모두 「분배완료」가 되면 다음 묶음을 만듭니다.\n저장 못 한 방이 있거나 60분 넘게 분배완료가 안 되면 멈춥니다. 진행하시겠습니까?`))return;
  if(save&&!chain&&!confirm(`CMS에 ${afFmtD(P.date)} 분배방 ${rooms.length}개를 만듭니다 (합계 ${rooms.reduce((a,r)=>a+r.total,0)}건).\n수량이 맞는 방만 저장됩니다. 진행하시겠습니까?`))return;
  try{
    const dir=await afBridgeDir();
    const req={date:P.date,save:!!save,chain:!!chain,by:(typeof authUser!=='undefined'&&authUser&&authUser.id)||'',at:Date.now(),rooms};
    const w=await (await dir.getFileHandle('cms_rooms_request.json',{create:true})).createWritable();
    await w.write(JSON.stringify(req));await w.close();
    afToast(save?'방 만들기 요청을 보냈습니다 — 10초 안에 시작합니다':'확인 요청을 보냈습니다');
    P.chainAt=chain?req.at:0;
    afRoomWatch(req.at,chain);
  }catch(e){alert('요청 실패: '+e.message);}
}
// 이 묶음부터 같은 구간 끝까지 차례로 (이미 만든 묶음은 뺀다)
function afRoomChain(i){
  const P=afRoomPlan;if(!P||!P.rooms[i])return;const seg=P.rooms[i].seg;
  const pick=P.rooms.filter((r,j)=>j>=i&&r.seg===seg&&!P.done.has(r.title.trim()));
  const bad=pick.filter(r=>r.sum!==r.total);
  if(bad.length){alert('사람별 합계가 수량과 다른 방이 있습니다: '+bad.map(r=>r.title).join(', ')+'\n현황표를 고치고 다시 올려 주세요.');return;}
  P.rooms.forEach(r=>r.on=pick.includes(r));afRenderRooms();afRoomRequest(true,true);
}
async function afRoomStop(){
  const P=afRoomPlan;if(!P||!P.chainAt)return;
  try{const dir=await afBridgeDir();const w=await (await dir.getFileHandle('cms_rooms_cancel.json',{create:true})).createWritable();await w.write(JSON.stringify({reqAt:P.chainAt,at:Date.now()}));await w.close();afToast('멈추기 요청을 보냈습니다 — 지금 기다리는 묶음 다음은 만들지 않습니다');}catch(e){alert('요청 실패: '+e.message);}
}
// 파일을 새로 올리거나 새로고침해도 돌고 있는 작업(특히 차례로 만들기)의 상태 줄과 [멈추기]를 다시 붙인다 (12-03)
async function afRoomResume(){
  try{
    const dir=await afBridgeDir();
    const st=JSON.parse(await (await (await dir.getFileHandle('cms_rooms_status.json')).getFile()).text());
    if(!afRoomPlan||st.state!=='running')return;
    afRoomPlan.chainAt=st.chain?st.reqAt:0;
    afRenderRooms(st);afRoomWatch(st.reqAt,!!st.chain);
  }catch(e){}
}
function afRoomWatch(at,chain){
  clearInterval(afRoomPoll);let n=0;
  afRoomPoll=setInterval(async()=>{
    if(++n>(chain?5400:180)){clearInterval(afRoomPoll);return;}
    try{
      const dir=await afBridgeDir();
      const st=JSON.parse(await (await (await dir.getFileHandle('cms_rooms_status.json')).getFile()).text());
      if(st.reqAt!==at)return;
      afRenderRooms(st);
      if(st.state!=='running')clearInterval(afRoomPoll);
    }catch(e){}
  },4000);
}
async function afIngest(files){
  const msgs=[];
  for(const f of files){
    let buf,res;
    try{buf=await f.arrayBuffer();res=await afFileAoa(f,buf);buf=res.buf||buf;}
    catch(e){msgs.push(e.message==='CANCEL'?`${f.name}: 비밀번호 입력을 취소했습니다`:e.message==='UNSUPPORTED'?`${f.name}: 이 암호 방식은 풀 수 없습니다 — 엑셀에서 암호를 지운 사본을 올려 주세요`:`${f.name}: 읽을 수 없는 파일`);continue;}
    const p=afParsePerf(res.aoa,f.name);
    if(p){
      if(!p.date){msgs.push(`${f.name}: 날짜를 못 찾았습니다`);continue;}
      p.src='끌어놓음';
      if(p.date>=afTodayISO()){
        afToday=p;
        if(!afYestAuto&&afYest&&afYest.date>=p.date){afYestAuto=true;afYest=null;}
        msgs.push(`오늘 오전 성과: ${afFmtD(p.date)}`);
      }else msgs.push(`${f.name}: 어제 계약은 신청자관리(일마감)로 올려 주세요 — 지난 15-7 파일은 쓰지 않습니다`);
      continue;
    }
    const crd=res.wb&&afParseCrd(res.wb,f.name);
    if(crd){msgs.push(afApplyCrd(crd));continue;}
    const inf=res.wb&&afParseInflow(res.wb,f.name);
    if(inf){afInflow=inf;afTotOv={};msgs.push(`실제 유입 DB: 영어 ${inf.eng}건 · 톡이즈 ${inf.tz}건${inf.other?` · 기타 ${inf.other}건(안 나눔)`:''}`);continue;}
    const ct=res.wb&&afParseCont(res.wb,f.name);
    if(ct){
      if(!ct.date){msgs.push(`${f.name}: 신청일을 못 찾았습니다`);continue;}
      ct.src='끌어놓음';
      if(ct.date>=afTodayISO()){
        afToday=ct;
        if(!afYestAuto&&afYest&&afYest.date>=ct.date){afYestAuto=true;afYest=null;}
        msgs.push(`오늘 오전 일계약: ${afFmtD(ct.date)} 신청자관리 — 일계약 ${ct.nDay}건 (IN ${ct.nIn}건 제외)`);
      }else{afYest=ct;afYestAuto=false;msgs.push(`어제 계약(직접 지정): ${afFmtD(ct.date)} 신청자관리 — IN ${ct.nIn}건 제외`);}
      continue;
    }
    const sh=res.wb&&afParseSheet(res.wb,f.name,buf);
    if(sh){
      if(!sh.cols.length){msgs.push(`${f.name}: 「오후…」「…(영)」「…(톡)」 열을 못 찾았습니다`);continue;}
      afSheet=sh;afTotOv={};
      msgs.push(`분배 현황표: ${sh.cols.map(c=>c.letter+' '+c.label).join(', ')}`);continue;
    }
    msgs.push(`${f.name}: 15-7 일일성과·신청자관리·분배 현황표 중 어느 것도 아닙니다`);
  }
  afSaveState();
  afToast(msgs.join('\n'));
  if(afYestAuto)await afRefreshYest(false);else afRender();
}
function afToast(t){const el=afEl('afToast');if(!el||!t)return;el.textContent=t;el.classList.remove('hidden');clearTimeout(afToast._t);afToast._t=setTimeout(()=>el.classList.add('hidden'),4000);}
function afClearToday(){afToday=null;afSaveState();if(afYestAuto)afRefreshYest(false);else afRender();}
function afClearSheet(){afSheet=null;afTotOv={};afRender();}
function afClearInflow(){afInflow=null;afTotOv={};afSaveState();afRender();}
// ── [현황표 + 15-1 불러오기] (2026-12-09 사용자 요청, 12-15 먼저 [신규DB를 CMS로 가져오기]를 누르게 함) ──
// 현황표는 브라우저가 공용폴더 00 DB_분배의 오늘 날짜 폴더(261217, 261212_토요 …)에서 바로 읽는다 — 예전엔 감시 프로그램이
//  사용자 PC 바탕화면에서 복사해 와서 대무자가 누르면 남의 바탕화면 파일을 가져왔다(2026-12-17 사용자 「대무자들도 그 버튼 이용할 수 있게」).
// 15-1 랜딩DB관리 뇌새김·톡이즈 목록(고객 정보 칸은 뺀 것)과 15-14 근태는 브라우저가 CMS를 못 쓰므로 그대로 공용폴더 _자동백업에 요청을 남기고
//  감시 프로그램(cms_auto/inflow_fetch.mjs)이 받아 둔다. 화면을 복사해 엑셀로 올리던 일을 대신한다.
const afSheetName=n=>/^DB 분배 현황표_.*\.xlsx$/i.test(n)&&!n.startsWith('~$')&&!/광고비/.test(n);   // 같은 폴더의 「…_광고비_12월 누적」은 다른 파일
// dist = 00 DB_분배 폴더 핸들, iso = 오늘. → {file, where} | {err}
//  오늘 폴더 = 이름이 YYMMDD로 시작(뒤에 _토요 등 붙어도 됨), 폴더 밖 00 DB_분배에 오늘 이름 파일이 있어도 본다.
//  여러 개면 이름에 오늘 날짜(YYYY_MM_DD)가 든 것 → 가장 늦게 저장한 것. 오늘 것이 없으면 지난 파일을 쓰지 않는다
async function afFindDaySheet(dist,iso){
  const ymd=iso.slice(2).replace(/-/g,''),tag=iso.replace(/-/g,'_'),dayRe=new RegExp('^'+ymd+'(?!\\d)');
  const dirs=[],hits=[];
  for await(const [n,h] of dist.entries()){
    if(h.kind==='directory'&&dayRe.test(n))dirs.push([n,h]);
    else if(h.kind==='file'&&afSheetName(n)&&n.includes(tag))hits.push(['',n,h]);
  }
  for(const [dn,dh] of dirs)for await(const [n,h] of dh.entries())if(h.kind==='file'&&afSheetName(n))hits.push([dn,n,h]);
  if(!hits.length)return {err:dirs.length?`오늘 폴더(${dirs.map(d=>d[0]).join(', ')})에 DB 분배 현황표가 없습니다`:`00 DB_분배에 오늘 폴더(${ymd})가 없습니다`};
  const got=await Promise.all(hits.map(async([d,n,h])=>({d,n,f:await h.getFile()})));
  got.sort((a,b)=>(b.n.includes(tag)-a.n.includes(tag))||(b.f.lastModified-a.f.lastModified));
  const g=got[0];
  return {file:g.f,where:(g.d?g.d+'/':'')+g.n};
}
let afDeskBusy=false,afDeskMsg='';
// CMS 15-14 코디 관리 「당일 근태 현황」 {date, rows:[{name,att}]} — 불러오기 때 같이 받는다(2026-12-11 사용자 요청).
//  톡이즈는 여기서 오후 반차·결근·휴가·연차·공석이면 현황표 G열이 「출근」이어도 오후 0 (G열은 아침에 적어 오후 결근을 놓쳤음)
let afCmsAtt=null;
const AF_OFF_RE=/오후\s*반차|결근|휴가|연차|공석/;   // 조퇴 = 출근 (12-11 사용자)
function afWithCmsAtt(r){
  if(!afCmsAtt||afCmsAtt.date!==afTodayISO()||r.off)return r;
  const k=String(r.raw).replace(/\s+/g,''),hit=(afCmsAtt.rows||[]).find(x=>String(x.name).replace(/\s+/g,'')===k);
  if(!hit)return r;
  if(AF_OFF_RE.test(hit.att))return Object.assign({},r,{off:true,att:false,attTxt:'CMS '+hit.att});
  // 오전 반차는 G열 「오전 반차」와 똑같이 오후 분배 50% (2026-12-12 사용자)
  if(r.att&&/오전\s*반차/.test(hit.att)&&r.f!==0.5)return Object.assign({},r,{f:0.5,attTxt:'CMS '+hit.att});   // 받던 사람만 줄인다(G열이 빈 사람을 새로 넣지 않음, QA 12-12 I-1)
  return r;
}
// 불러오기 안내 글: 현황표 톡이즈 줄 중 CMS 근태 때문에 새로 0이 되는 사람만 (G열에 이미 적힌 사람은 빼고, QA 12-11 M-1)
function afCmsAttMsg(){
  if(!afCmsAtt||afCmsAtt.date!==afTodayISO())return '';
  if(!afSheet)return '15-14 근태 받음 — 현황표를 올리면 반영합니다';
  const ch=afSheet.rows.filter(r=>r.pool==='tz').map(r=>[r,afWithCmsAtt(r)]).filter(([a,b])=>b!==a);
  const txt=l=>l.map(([a,b])=>a.bare+'('+b.attTxt.replace(/^CMS /,'')+')').join(', ');
  const z=ch.filter(([,b])=>b.off),h=ch.filter(([,b])=>!b.off);
  const out=[z.length?'15-14 근태로 오후 0: '+txt(z):'',h.length?'15-14 근태로 오후 50%: '+txt(h):''].filter(Boolean);
  return out.length?out.join(' · '):'15-14 근태: 더 뺄 사람 없음';
}
async function afLoadDesk(){
  if(afDeskBusy)return;
  const root=(typeof S!=='undefined'&&S&&S.fsRoot)||null;
  if(!root){afDeskMsg='공용폴더를 먼저 연결해 주세요(맨 위 [공용폴더 연결])';afRender();return;}
  const dir=U.DIST_DIR+'/_자동백업/',msgs=[];
  afDeskBusy=true;afDeskMsg='공용폴더 오늘 폴더에서 현황표를 읽는 중…';afRender();
  try{
    // 1) 현황표: 브라우저가 공용폴더에서 바로 (감시 프로그램이 꺼져 있어도 들어온다)
    try{
      let dist=root;for(const n of U.DIST_DIR.split('/'))dist=await dist.getDirectoryHandle(n);
      const s=await afFindDaySheet(dist,afTodayISO());
      if(s.err)msgs.push('⚠️ '+s.err);
      else{const at=new Date(s.file.lastModified).toTimeString().slice(0,5);await afIngest([s.file]);if(afSheet)afSheet.from=s.where+' ('+at+' 저장)';msgs.push('현황표: '+s.where+' ('+at+' 저장)');}
    }catch(e){msgs.push('⚠️ 현황표: '+e.message);}
    try{await afRefreshYest(false);}catch(e){}   // ① 하나로 어제 계약·오늘 오전 계약·신용정보 보류도 다시 찾는다(2026-12-17 화면 정리)
    afDeskMsg=msgs.join(' / ')+' — 감시 프로그램에 맡겼습니다. 15-1 [신규DB를 CMS로 가져오기]를 누른 뒤 15-1 목록을 가져오는 중…';afRender();
    // 2) 15-1 목록 + 15-14 근태: 감시 프로그램
    if(!(await M.fsaccess.ensureWritable(root))){msgs.push('⚠️ 공용폴더에 쓸 권한이 없어 15-1은 못 불러왔습니다');return;}
    const id=Date.now().toString(36)+Math.random().toString(36).slice(2,6);
    // transfer: 15-1 [신규DB를 CMS로 가져오기]를 먼저 누르고 목록을 읽게 한다(2026-12-15 사용자 요청). sheet:false = 바탕화면 현황표는 안 가져와도 됨(12-17)
    await M.fsaccess.writeFile(root,dir+'유입DB_요청.json',new TextEncoder().encode(JSON.stringify({id,at:Date.now(),date:afTodayISO(),transfer:true,sheet:false})),{overwrite:true});
    let res=null;
    for(let i=0;i<100&&!res;i++){   // 최대 150초 (가져오기가 끝나야 목록을 읽으므로 넉넉히)
      await new Promise(r=>setTimeout(r,1500));
      try{const o=JSON.parse(new TextDecoder().decode(await M.fsaccess.readFile(root,dir+'유입DB_결과.json')));if(o&&o.id===id)res=o;}catch(e){}
    }
    if(!res){msgs.push('⚠️ 150초 안에 감시 프로그램 답이 없어 15-1은 못 불러왔습니다(담당자 PC의 감시 프로그램이 켜져 있는지 확인해 주세요)');return;}
    const hm=new Date(res.at).toTimeString().slice(0,5);
    if(res.transfer)msgs.push(`신규DB 가져옴: 정상 ${res.transfer.ok}건 · 불량 ${res.transfer.bad}건`);
    if(res.inflow&&res.inflow.aoa){
      const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(res.inflow.aoa),'15-1');
      const c=res.inflow.counts||{};
      const inf=afParseInflow(wb,'CMS 15-1 '+hm+' (뇌새김 '+(c['뇌새김']||0)+'·톡이즈 '+(c['톡이즈']||0)+'줄)');
      if(inf){afInflow=inf;afTotOv={};afSaveState();msgs.push(`실제 유입 DB: 영어 ${inf.eng}건 · 톡이즈 ${inf.tz}건${inf.other?` · 기타 ${inf.other}건(안 나눔)`:''}`);}
      else msgs.push('⚠️ 15-1 목록을 읽지 못했습니다');
    }
    if(res.att&&Array.isArray(res.att.rows)){afCmsAtt={date:res.att.date||afTodayISO(),rows:res.att.rows};}   // 안내 글은 afRenderSrc가 지금 현황표로 그때그때 붙인다(QA M-1)
    msgs.push(...(res.errors||[]).filter(e=>!/^바탕화면/.test(e)).map(e=>'⚠️ '+e));   // 예전 감시 프로그램이 sheet:false를 몰라 남기는 바탕화면 오류는 뺀다
  }catch(e){msgs.push('⚠️ 불러오기 오류: '+e.message);}
  finally{
    afDeskMsg=(msgs.some(m=>m.startsWith('⚠️'))?'':'✓ ')+new Date().toTimeString().slice(0,5)+' 불러옴 — '+msgs.join(' / ')+' (엑셀에서 저장하지 않은 고침은 안 들어갑니다)';
    afDeskBusy=false;afRender();
  }
}
const afDeskBtn=()=>`<button class="pv-btn pv-dark af-big" ${afDeskBusy?'disabled':''} onclick="afLoadDesk()">${afDeskBusy?'불러오는 중…':'현황표 + 15-1 불러오기'}</button>`;
function afUseAutoYest(){afYestAuto=true;afYest=null;afSaveState();afRefreshYest(false);}
function afSetTot(key,v){const s=String(v).trim();if(s==='')delete afTotOv[key];else afTotOv[key]=Math.max(0,Math.round(afNum(s)));afRenderResult();}

// ── 계산 ──
let afCntMemo=null;
function afCounts(){
  const sig=[afYest,afToday,afCrdY,afCrdT];
  if(afCntMemo&&afCntMemo.sig.every((x,i)=>x===sig[i]))return afCntMemo.v;
  const seen=new Set(),v={},get=n=>v[n]||(v[n]={y:0,yIn:0,t:0,tIn:0,tDay:0,crdY:0,crdT:0});
  const cont=(f,yt)=>{if(!f)return;
    for(const n in f.rows){const r=f.rows[n],g=get(n);
      if(r.ks)for(const [k,isIn,isDay] of r.ks){if(k){if(seen.has(k))continue;seen.add(k);}
        if(yt==='y'){if(isIn)g.yIn++;else g.y++;}else{if(isIn)g.tIn++;else{g.t++;if(isDay)g.tDay++;}}}
      else if(yt==='y'){g.y+=r.c;g.yIn+=r.ci||0;}else{g.t+=r.c;g.tIn+=r.ci||0;g.tDay+=r.dc;}   // 옛 저장본(고객키 없음)
    }
    (f.keys||[]).forEach(k=>k&&seen.add(k));};
  const crd=(f,key)=>{if(!f)return;for(const n in f.rows)for(const k of f.rows[n]){if(k){if(seen.has(k))continue;seen.add(k);}get(n)[key]++;}};
  cont(afYest,'y');crd(afCrdY,'crdY');cont(afToday,'t');crd(afCrdT,'crdT');
  afCntMemo={sig,v};return v;
}
function afScoreTz(bare){
  const y=afYest&&afYest.rows[bare],t=afToday&&afToday.rows[bare],g=afCounts()[bare]||{};
  const yc=(g.y||0)+(g.yIn||0)+(g.crdY||0),td=(g.t||0)+(g.tIn||0)+(g.crdT||0);
  const hol=!!(afHol&&afHol.names[bare]);
  let score=yc+td;if(hol&&score<1)score=1;
  return {yc,td,score,hol,found:!!(y||t)};
}
function afMinScore(pk){return pk==='tz'?1:AF_MIN_SCORE;}
function afScoreOf(bare){
  const y=afYest&&afYest.rows[bare], t=afToday&&afToday.rows[bare], g=afCounts()[bare]||{};
  const yc=g.y||0, td=g.tDay||0;   // 영어: IN 제외, 오늘은 일계약만 — 어제·오늘 파일에 같은 고객키가 있으면 어제 쪽에서만 센다
  return {yc,td,score:yc*AF_W_YEST+td*AF_W_TODAY,found:!!(y||t)};
}
// 최대 잔여법 — 합계가 정확히 total. 동률은 점수 높은 순 → 이름순. cap이 있으면 넘지 않는다
function afLRM(total,items,wKey,cap){
  const W=items.reduce((s,x)=>s+x[wKey],0);
  if(!W||!total)return items.map(()=>0);
  const raw=items.map(x=>total*x[wKey]/W);
  const out=raw.map(Math.floor);
  let left=total-out.reduce((s,v)=>s+v,0);
  const ord=items.map((x,i)=>i).sort((a,b)=>(raw[b]-Math.floor(raw[b]))-(raw[a]-Math.floor(raw[a]))||items[b].score-items[a].score||items[a].bare.localeCompare(items[b].bare,'ko'));
  for(let k=0;left>0&&k<ord.length*3;k++){const i=ord[k%ord.length];if(cap&&out[i]>=cap[i])continue;out[i]++;left--;}
  return out;
}
// 영어 + 실제 유입 DB: ① W그룹 = 0~2계열·홈페이지·브랜드검색·타임보드 더위크 전부를 균등 ② H그룹 = 5계열 1인 N개
//  ③ N그룹 = 나머지 — (켜면) N그룹 모두에게 기본 N개를 깔고, 남은 수량을 2점 이상자에게 점수 비례. 「오후」 열만 고친다
function afAllocRoles(pk,cols,all,ex,out){
  const ci=Math.max(0,cols.findIndex(c=>c.label.includes('오후'))),col=cols[ci];
  const R=afRoles(),O=afOpts(),set=v=>new Set(String(v).toUpperCase().split(/[,\s]+/).filter(Boolean));
  const ws=set(R.w),hs=set(R.h),ns=set(R.n);
  const roleOf=g=>{g=String(g).toUpperCase();return ws.has(g)?'W':hs.has(g)?'H':ns.has(g)?'N':'';};
  const D=afDedi(),isD=r=>!!D.center&&r.center===D.center;
  const ppl=all.filter(r=>!ex.has(r.bare)&&!r.off&&(isD(r)||roleOf(r.grp))&&(r.att||r.vals[col.c]>0)).map(r=>Object.assign({},r,afScoreOf(r.bare),{role:isD(r)?'D':roleOf(r.grp),amt:0,cat:{},how:''}));
  const Dp=ppl.filter(p=>p.role==='D');
  const W=ppl.filter(p=>p.role==='W'),H=ppl.filter(p=>p.role==='H'),N=ppl.filter(p=>p.role==='N');
  const cats=afSheet.cats||[],have=new Set(cats.map(x=>x.key)),colOf=c=>!have.size||have.has(c)?c:'ml5';
  // 남은 DB 'W우선순위|항목' → 건수. 전담 센터 코드 DB는 'W우선순위|항목|D'로 따로(전담이 먼저 가져가고 남으면 W·H·N이 그대로 받는다)
  const U={};
  if(afInflow.ucode){for(const k in afInflow.ucode){const [pri,cat,...cd]=k.split('|');const dw=afDediWord(cd.join('|'),D),uk=pri+'|'+cat+(dw?'|D:'+dw:'');U[uk]=(U[uk]||0)+afInflow.ucode[k];}}
  else Object.assign(U,afInflow.units);   // 코드를 모르는 옛 저장본: 전담 몫 없음
  const give=(p,k)=>{const c=colOf(k.split('|')[1]);p.cat[c]=(p.cat[c]||0)+1;p.amt++;U[k]--;};
  const E=Object.values(U).reduce((a,b)=>a+b,0);
  // ⓪ 전담 센터 = 코드 단어가 든 DB를 오전 포함 하루 받은 수가 고르게(오전 반차는 절반 비율). 출근자가 없으면 그 DB는 아래 W·H·N으로(화면에 경고)
  //   그날 요청이 있는 코드: 1인 per개(오전 반차·오전 결근은 절반)까지, 총 tot개까지(비우면 per × 출근 인원, 오전 반차·오전 결근 0.5명). 넘는 몫은 W·H·N으로
  //   요청이 없는 코드: 수량과 상관없이 전부
  const dwOf=k=>{const x=k.split('|')[2]||'';return x.startsWith('D:')?x.slice(2):'';};
  const dKeys=Object.keys(U).filter(dwOf).sort(),dWant=dKeys.reduce((x,k)=>x+U[k],0);
  const RQ=afDediReq(),dReq=[],dHead=Dp.reduce((x,p)=>x+p.f,0);
  Dp.forEach(p=>{p.how=D.center+' 전담';p.dc={};});
  const dLoad=p=>((p.am||0)+p.amt)/p.f;
  const pickD=ok=>Dp.filter(ok).sort((a,b)=>dLoad(a)-dLoad(b)||b.score-a.score||a.bare.localeCompare(b.bare,'ko'))[0];
  const giveD=(p,k)=>{const w=dwOf(k);p.dc[w]=(p.dc[w]||0)+1;give(p,k);};
  for(const w of D.words){const q=RQ[w];if(!q||(q.per==null&&q.tot==null))continue;
    const ks=dKeys.filter(k=>dwOf(k)===w),have=ks.reduce((x,k)=>x+U[k],0);
    const auto=q.tot==null&&q.per!=null?Math.round(q.per*dHead):null,tot=q.tot!=null?q.tot:auto!=null?auto:Infinity;
    const capOf=p=>q.per==null?Infinity:Math.round(q.per*p.f);
    let n=0;if(Dp.length)for(const k of ks)while(U[k]>0&&n<tot){const p=pickD(p=>(p.dc[w]||0)<capOf(p));if(!p)break;giveD(p,k);n++;}
    dReq.push({w,label:(String(D.codes||'').split(/[,\s]+/).find(x=>x.toLowerCase()===w)||w),per:q.per??null,tot:q.tot??null,auto,have,n});}
  const reqW=new Set(dReq.map(x=>x.w));
  if(Dp.length)for(const k of dKeys){if(reqW.has(dwOf(k)))continue;while(U[k]>0)giveD(pickD(()=>true),k);}
  const dTot=Dp.reduce((x,p)=>x+p.amt,0);
  // ① W그룹 = 홈페이지 → 브랜드검색 → 타임보드 더위크 → ML0 → ML1 → ML2 순으로, 하루 상한(오전 포함 35개·월요일 40개)까지 고르게
  const isMon=new Date(afBase()+'T00:00:00').getDay()===1,wCap=isMon?O.wCapMon:O.wCap;
  W.forEach(p=>{p.cap=Math.max(0,wCap-(p.am||0));p.how='W';});
  const WPRI=['hp','br','tb','ml0','ml1','ml2'];
  let wWant=0;for(const k in U)if(WPRI.includes(k.split('|')[0]))wWant+=U[k];
  for(const pri of WPRI)for(const k of Object.keys(U).filter(k=>k.split('|')[0]===pri).sort())
    while(U[k]>0){const p=W.filter(p=>p.amt<p.cap).sort((a,b)=>a.amt/a.f-b.amt/b.f||b.score-a.score||a.bare.localeCompare(b.bare,'ko'))[0];if(!p)break;give(p,k);}
  const wTot=W.reduce((x,p)=>x+p.amt,0);
  // ② H그룹 = ML5계열 1인 hPer개
  for(let i=0;i<O.hPer;i++)for(const p of H){if(i>=Math.round(O.hPer*p.f))continue;const k=Object.keys(U).find(k=>k.split('|')[1]==='ml5'&&U[k]>0);if(!k)break;give(p,k);p.how='5계열';}
  const hTot=H.reduce((x,p)=>x+p.amt,0),hLack=H.reduce((x,p)=>x+Math.round(O.hPer*p.f),0)-hTot;
  // ③ N그룹 = 남은 DB를 모두 섞어(무작위) — (켰을 때) 모두에게 기본 b개, 나머지는 2점 이상자에게 점수 비례
  //   2026-12-07 사용자 결정: 0점자만 깔면 낮은 점수자가 0점자보다 적게 받을 수 있어 2점 이상자에게도 같은 기본을 깐다.
  //   모자라면 b를 모두에게 똑같이 줄인다(점수 있는 사람이 0점자보다 적게 받는 일이 없게)
  const N0=N.filter(p=>p.score<AF_MIN_SCORE),N2=N.filter(p=>p.score>=AF_MIN_SCORE).sort((a,b)=>b.score-a.score||a.bare.localeCompare(b.bare,'ko'));
  const bag=[];for(const k in U)for(let i=0;i<U[k];i++)bag.push(k);
  let seed=0;for(const ch of afBase()+'|'+bag.length)seed=(seed*31+ch.charCodeAt(0))>>>0;   // 같은 날·같은 파일이면 같은 결과
  const rnd=()=>{seed=(seed+0x6D2B79F5)>>>0;let t=seed;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};
  for(let i=bag.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];}
  const q=new Map();
  let rest=bag.length;
  let b=0;
  if(O.base&&N.length){b=Math.min(O.baseN,Math.floor(rest/N.length));N.forEach(p=>{const n=Math.round(b*p.f);q.set(p,n);rest-=n;});}
  if(N2.length){N2.forEach(p=>p.w=p.score*p.f);const a=afLRM(rest,N2,'w');N2.forEach((p,i)=>q.set(p,(q.get(p)||0)+a[i]));rest=0;}
  let bi=0;
  for(const p of N2.concat(N0)){const n=q.get(p)||0;for(let i=0;i<n&&bi<bag.length;i++)give(p,bag[bi++]);p.how=p.amt?(p.score>=AF_MIN_SCORE?'점수':'기본'):'';}
  ppl.forEach(p=>{if(p.f<1&&p.how)p.how+=' · 오전 반차 50%';});
  const bTot=N0.reduce((x,p)=>x+p.amt,0),nTot=N2.reduce((x,p)=>x+p.amt,0),left=bag.length-bi;
  // 현황표에 쓰기: 「오후 일반」 한 칸에 합계 (2026-12-11 사용자 요청 — 항목 열 이름이 날마다 달라 항목별로 쓰면 빠졌다). 항목별 수량은 화면에만 보인다
  ppl.forEach(p=>out.changes.set(col.letter+p.r,{old:p.vals[col.c],nw:p.amt}));
  const ord={D:-1,W:0,H:1,N:2};
  const list=ppl.sort((a,b)=>ord[a.role]-ord[b.role]||b.score-a.score||a.bare.localeCompare(b.bare,'ko'));
  list.forEach(p=>{p.total=p.amt;p.by={[col.c]:p.amt};});
  return {roleMode:true,catMode:!!cats.length,cats,infCol:0,infN:E,cols:[col],colTot:[E],total:E,elig:list,rest:[],S:N2.reduce((s,p)=>s+p.score,0),zero:[],notFound:[],
    parts:{D:Dp.length,dHead,dTot,dWant,dReq,dRest:E-dTot,dCenter:D.center,dCodes:D.codes,dInSheet:all.some(isD),W:W.length,wTot,wWant,wCap,isMon,H:H.length,hTot,hLack,low5:afInflow.low5,N0:N0.length,bTot,b,N2:N2.length,nTot,left,miss:0}};
}
// 사업부마다: ① 대상 열 수량을 모두 합쳐 사람별 총 개수를 점수 비례로 ② 열별로는 남은 몫에 비례해 채운다
// 오후 분배에서 50%를 받는 사람 이름(CMS·G열 오전 반차, 톡이즈 신입·전일 결근, 분배조정 100%가 아닌 사람) — 분배 현황 보고가 정상 평균에서 뺀다(2026-12-12 사용자)
function afHalfNames(){
  if(!afSheet||(!afYest&&!afToday))return [];
  try{
    const a=afAllocate(),s=new Set();
    for(const pk in a.pools)(a.pools[pk].elig||[]).forEach(p=>{if(p.f<1||(p.half&&p.adj==null)||(p.adj!=null&&p.adj!==1)||p.prevAbs)s.add(p.raw||p.bare);});   // 센터 붙은 이름(QA M-2)
    return [...s].sort();
  }catch(e){return [];}   // 계산이 실패해도 보고·화면 그리기는 막지 않는다(QA M-3)
}
window.afHalfNames=afHalfNames;
let afHalfKey='';
function afHalfNotify(){const k=afHalfNames().join('|');if(k===afHalfKey)return;afHalfKey=k;if(typeof window.dispatchEvent==='function')window.dispatchEvent(new Event('af-half'));}
function afAllocate(){
  if(!afSheet)return null;
  const ex=new Set(afExcludes());
  const out={pools:{},changes:new Map()};   // changes: 'r|c' → {old,new}
  for(const pk in AF_POOLS){
    const cols=afSheet.cols.filter(c=>c.pools.includes(pk));
    if(!cols.length)continue;
    // 전담 센터 사람은 그룹 칸과 상관없이 영어 쪽(전담 몫만 받음, 2026-12-21). 실제 유입 DB가 없으면 코드를 몰라 써놓은 값 그대로 둔다
    const dc=afDedi().center,isD=r=>!!dc&&r.center===dc;
    const all=afSheet.rows.filter(r=>isD(r)?pk==='eng':r.pool===pk).map(r=>pk==='tz'?afWithCmsAtt(r):r);
    // 받을 수 있는 사람 = 대상 그룹(I열) · 써놓은 값이 있거나 근태 「출근」 · 제외 명단 아님. H그룹은 무조건 0
    const gs=afGroupSet(pk);
    const zero=all.filter(r=>(AF_ZERO_GROUPS.has(r.grp.toUpperCase())||r.off)&&!ex.has(r.bare));   // H그룹과 오후에 없는 사람(오후 반차 등)은 무조건 0
    zero.forEach(r=>cols.forEach(c=>out.changes.set(c.letter+r.r,{old:r.vals[c.c],nw:0})));
    const cand=all.filter(r=>!isD(r)&&!AF_ZERO_GROUPS.has(r.grp.toUpperCase())&&!r.off&&!ex.has(r.bare)&&(!gs.size||gs.has(r.grp.toUpperCase()))&&(r.att||cols.some(c=>r.vals[c.c]>0))).map(r=>Object.assign({},r,pk==='tz'?afScoreTz(r.bare):afScoreOf(r.bare)));
    const MS=afMinScore(pk);
    // 틱톡(전량 로직) 건수: 오늘 오전 계산 기록이 있으면 그 전량 로직 조건과 대상자, 없으면 매체코드 tiktok만(12-21).
    //   12-22 사용자 정책 변경: 틱톡도 나눌 수량에 넣는다(예전엔 뺐음). 대상자 중 계약이 있는 사람이 자기 오후 수량까지 틱톡을 먼저, 남는 틱톡은 다른 사람에게
    let solo=null;
    if(pk==='tz'&&afInflow&&afInflow.tzcode){
      const prevOk=!!(afTzPrevOk()&&afTzPrev.solo&&afTzPrev.solo.length);
      const rules=prevOk?afTzPrev.solo:[{name:'틱톡',inner:'tiktok',innerEx:''}];
      const L=s=>String(s||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);
      let n=0;for(const [code,c] of Object.entries(afInflow.tzcode))if(rules.some(l=>L(l.inner).some(w=>code.includes(w))&&!L(l.innerEx).some(w=>code.includes(w))))n+=c;
      if(prevOk||n>0)solo={n,seq:prevOk?(afTzPrev.soloSeq||0):0,names:rules.map(l=>l.name),noPrev:!prevOk,mem:prevOk&&Array.isArray(afTzPrev.mem)?afTzPrev.mem:[],give:[],rest:n};
    }
    // 대상자가 톡이즈 후보에 없으면 넣는다(현황표 그룹 칸이 달라 빠졌거나 현황표 밖). 받을지는 다른 사람처럼 계약으로. H그룹·오후에 없는 사람·제외 명단은 그대로 뺌
    if(solo)for(const m of solo.mem){
      const k=afNameKey(m.name),same=r=>afNameKey(r.raw||r.bare)===k||afNameKey(r.bare)===k;
      if(cand.some(same))continue;
      const row=all.find(same);
      if(row){if(!zero.includes(row)&&!ex.has(row.bare)&&!isD(row))cand.push(Object.assign({},row,afScoreTz(row.bare)));continue;}
      const bare=afBare(m.name);
      if(ex.has(bare))continue;
      const vals={};cols.forEach(c=>{vals[c.c]=0;});
      cand.push(Object.assign({r:null,bare,raw:m.name,center:(String(m.name).match(/\(R_([^)]+)\)/)||[])[1]||'',grp:m.group||'',vals,f:m.f||1,outside:true},afScoreTz(bare)));
    }
    // 톡이즈 신입(입사 1개월 이내): 계약이 있어 대상이면 1/n 100%, 계약이 없어도 대상에 넣고 1/n의 50% (사용자 지정 2026-12-02)
    if(pk==='tz')cand.forEach(p=>{p.newbie=afIsNewbie(p.bare);p.cOnly=afTzContractOnly(p.bare);p.half=p.newbie&&!p.cOnly&&p.score<MS;
      const a=afTzAdjOf(p.bare,afBase());if(a){p.adj=a.ratio;p.adjWhy=a.reason;}
      p.prevAbs=afTzPrevOk()&&afTzPrev.abs.has(afNameKey(p.bare));});   // 분배조정: 받을지는 점수·신입 규칙 그대로, 수량만 비율
    const elig=cand.filter(p=>p.score>=MS||p.half).sort((a,b)=>(a.half-b.half)||b.score-a.score||a.bare.localeCompare(b.bare,'ko'));
    // 톡이즈 사람별 수량을 손으로 넣었으면 그 값 그대로(점수가 모자라도 받는 사람으로) — 2026-12-14 사용자
    const man=pk==='tz'?afTzMan():null;
    if(man)cand.forEach(p=>{if(Object.prototype.hasOwnProperty.call(man.ov,p.bare)){p.ov=man.ov[p.bare];if(!elig.includes(p))elig.push(p);}});
    // 나눌 수량 = 이번에 다시 쓰는 사람(대상 후보 + H그룹)에게 써놓은 값의 합 — 그대로 두는 사람 몫은 건드리지 않는다
    const touched=new Set(cand.map(p=>p.r).concat(zero.map(r=>r.r)));
    if(pk==='eng'&&afInflow&&afInflow.eng>0&&afInflow.units){out.pools[pk]=afAllocRoles(pk,cols,all,ex,out);continue;}
    const infN=afInflow?afInflow[pk]:0;
    const infCol=infN>0?Math.max(0,cols.findIndex(c=>c.label.includes('오후'))):-1;   // 유입 DB는 구분 없이 「오후」 열(없으면 첫 대상 열)로
    let colTot=cols.map((c,ci)=>{const k=c.c+'|'+pk;return k in afTotOv?afTotOv[k]:ci===infCol?infN:all.filter(r=>touched.has(r.r)).reduce((s,r)=>s+r.vals[c.c],0);});
    let total=colTot.reduce((a,b)=>a+b,0);
    elig.forEach(p=>{p.one=(p.adj!=null?p.adj:p.half?0.5:1)*p.f*(p.prevAbs?0.5:1);p.w=p.score*p.f;});   // 오전 반차: 영어는 점수 몫의 50%, 톡이즈는 1/n의 50%(신입 50%와 겹치면 25%). 톡이즈 분배조정은 신입 50% 대신 그 비율(겹쳐 곱하지 않음), 전일 결근 50%는 모두에 곱함(신입 + 전일 결근 = 25%)
    // 톡이즈 휴일 근무자는 최소 1개 — 0개면 가장 많이 받은 사람(모두 1개면 휴일 근무 아닌 최저점자)에게서 1개 가져온다(합계 유지)
    const holMin=(L,T)=>L.forEach((p,i)=>{if(!p.hol||T[i]>0||p.adj===0)return;let m=-1;T.forEach((v,j)=>{if(v>1&&(m<0||v>T[m]))m=j;});
      if(m<0)for(let j=L.length-1;j>=0;j--)if(T[j]>0&&!L[j].hol){m=j;break;}   // 모두 1개뿐이면 휴일 근무가 아닌 사람 중 점수 낮은 사람에게서
      if(m>=0){T[m]--;T[i]=1;}});
    // 톡이즈 1/n은 내림한 수량만(12-22 사용자: 1인 수량이 정해지면 그 수량만 나가고 남는 건 남김 — 예전엔 계약 많은 사람 순으로 1개씩 더 줬음).
    //   휴일 근무자 최소 1개는 남는 수량에서 먼저, 모자라면 holMin(다른 사람에게서)
    const tzFloor=(T,L)=>{const W=L.reduce((s,p)=>s+p.one,0);const out=L.map(p=>W>0&&T>0?Math.floor(T*p.one/W):0);
      let lf=T-out.reduce((a,b)=>a+b,0);L.forEach((p,i)=>{if(lf>0&&p.hol&&out[i]===0&&p.adj!==0){out[i]=1;lf--;}});holMin(L,out);return out;};
    let tot,manInfo=null,tzLeft=0;
    if(man&&(man.per!=null||elig.some(p=>p.ov!=null))){
      // 손으로 정한 값: 1인 수량이면 받는 사람마다 그 수(반차·신입 50%는 반올림), 아니면 남은 수량을 나머지끼리 1/n(내림)
      const auto=elig.filter(p=>p.ov==null),ovSum=elig.reduce((s,p)=>s+(p.ov!=null?p.ov:0),0);
      let at;
      if(man.per!=null)at=auto.map(p=>Math.round(man.per*p.one));
      else at=tzFloor(Math.max(0,total-ovSum),auto);
      const am=new Map(auto.map((p,i)=>[p,at[i]]));
      tot=elig.map(p=>p.ov!=null?p.ov:am.get(p));
      const nt=tot.reduce((a,b)=>a+b,0);
      manInfo={per:man.per,base:total,ovN:elig.filter(p=>p.ov!=null).length};
      if(nt!==total){   // 열 합계를 새 총수량에 맞춘다(열 비율대로, 모두 0이면 유입 열 또는 첫 열에)
        const ws=colTot.some(v=>v>0)?colTot:cols.map((c,i)=>i===Math.max(0,infCol)?1:0);
        colTot=afLRM(nt,ws.map((v,i)=>({w:v,score:0,bare:String(i)})),'w');total=nt;
      }
    }else{
      // 톡이즈는 받을지만 점수로 정하고 수량은 1/n (사용자 지정 2026-12-02), 내림한 수량만(12-22)
      tot=pk==='tz'?tzFloor(total,elig):afLRM(total,elig,'w');
      if(pk==='tz'){
        tzLeft=Math.max(0,total-tot.reduce((a,b)=>a+b,0));
        // 남는 수량은 실제 유입(오후) 열에서 먼저 뺀다 — 열 합계 = 나갈 수량
        let lf=tzLeft;const ord=[infCol,...cols.map((c,i)=>i).filter(i=>i!==infCol).reverse()].filter(i=>i>=0);
        colTot=colTot.slice();for(const i of ord){if(!lf)break;const d=Math.min(lf,colTot[i]);colTot[i]-=d;lf-=d;}
        total-=tzLeft;
      }
    }
    const rem=tot.slice();
    const by=elig.map(()=>({}));
    cols.forEach((c,ci)=>{
      const w=elig.map((p,i)=>({bare:p.bare,score:p.score,r:rem[i]}));
      const a=afLRM(colTot[ci],w,'r',rem);
      a.forEach((v,i)=>{by[i][c.c]=v;rem[i]-=v;});
    });
    elig.forEach((p,i)=>{p.total=tot[i];p.by=by[i];});
    if(solo)afTzSolo(solo,elig);
    cand.filter(p=>!elig.includes(p)).forEach(p=>{p.total=0;p.by={};cols.forEach(c=>p.by[c.c]=0);});
    cand.forEach(p=>{if(p.r==null)return;cols.forEach(c=>out.changes.set(c.letter+p.r,{old:p.vals[c.c],nw:p.by[c.c]}));});   // 현황표 밖 대상자는 쓸 칸 없음(CMS 요청에만)
    const notFound=cand.filter(p=>!p.found).map(p=>p.bare);
    out.pools[pk]={solo,manInfo,tzLeft,infCol,infN,zero:zero.filter(r=>cols.some(c=>r.vals[c.c]>0)),cols,colTot,total,elig,MS,rest:cand.filter(p=>!elig.includes(p)).sort((a,b)=>b.score-a.score||a.bare.localeCompare(b.bare,'ko')),S:elig.reduce((s,p)=>s+p.score,0),notFound};
  }
  return out;
}

// ── 렌더 ──
function afRender(){afRenderSrc();afRenderResult();afRenderEx();afRenderMedia();}

// ── 갤럭시북·애플워치·LG 그램 계열 수량(2026-12-21 사용자, 그램은 12-29): 지금 15-1 목록에서 매체코드 단어별 계열 건수 → 공유용 글 ──
//  [지금 15-1에서 세기] = 감시 프로그램(cms_auto/inflow_fetch.mjs runMediaSeries)이 15-1 목록만 읽는다(신규DB 가져오기 안 누름, 오후 계산 자료 안 바꿈)
const AF_MEDIA=[{w:'galaxyb',label:'갤럭시북'},{w:'ultra',label:'애플워치'},{w:'gram2',label:'LG 그램'}];
const AF_MEDIA_EXCLUDE=['brand'];   // 매체코드에 brand가 든 줄은 세지 않는다(2026-12-29 사용자)
const AF_MEDIA_COL='s';   // 계열 칸: 's' = 15-1 「계열」, 'ml' = 「ML계열」
let afMedia={res:null,busy:false,msg:''};
// 글: 합계 → 매체별. 0~5계열은 늘 적고, 그 밖(6계열·계열 없음)은 있을 때만
function afMediaText(res,col){
  if(!res||!res.counts)return '';
  col=col||AF_MEDIA_COL;
  const block=(label,m)=>{const L=[label];for(let i=0;i<=5;i++)L.push(i+'계열 '+(m[String(i)]||0)+'개');
    Object.keys(m).filter(k=>!/^[0-5]$/.test(k)&&m[k]).sort().forEach(k=>L.push((k==='없음'?'계열 없음':k+'계열')+' '+m[k]+'개'));
    L.push('총 '+Object.values(m).reduce((a,b)=>a+b,0)+'개');return L.join('\n');};
  const sum={};const parts=AF_MEDIA.map(x=>{const m=(res.counts[x.w]||{})[col]||{};for(const k in m)sum[k]=(sum[k]||0)+m[k];return block(x.label,m);});
  return [block('합계',sum)].concat(parts).join('\n\n');
}
// 뺀 brand 코드 수 안내(예전 결과처럼 cut이 없으면 빈 글)
function afMediaCutText(res){
  if(!res||!res.counts)return '';
  const p=AF_MEDIA.map(x=>{const c=(res.counts[x.w]||{}).cut;return c?x.label+' '+c+'개':'';}).filter(Boolean);
  return p.length?' · brand 코드 뺌: '+p.join(', '):'';
}
function afRenderMedia(){
  const el=afEl('afMedia');if(!el)return;
  const r=afMedia.res,txt=afMediaText(r),hm=r?new Date(r.at).toTimeString().slice(0,5):'';
  el.innerHTML=`<div class="pv-head"><div class="tg-h2">갤럭시북·애플워치·LG 그램 계열 수량 <span class="tg-src">(15-1 매체코드 galaxyB·ultra·gram2, brand 코드 뺌)</span></div><div style="display:flex;gap:6px;flex-wrap:wrap"><button class="pv-btn pv-dark" onclick="afMediaFetch()"${afMedia.busy?' disabled':''}>${afMedia.busy?'세는 중…':'지금 15-1에서 세기'}</button>${txt?'<button class="pv-btn" onclick="afMediaCopy()">복사</button>':''}</div></div>`
    +(afMedia.msg?`<div class="${/^⚠/.test(afMedia.msg)?'af-warn':'tg-help'}">${afEsc(afMedia.msg)}</div>`:'')
    +(txt?`<div class="tg-help">${hm} 15-1 기준(목록 ${r.total}줄)${afMediaCutText(r)}</div><textarea class="pv-input" readonly style="width:100%;height:220px;padding:8px 10px;box-sizing:border-box;font-family:inherit">${afEsc(txt)}</textarea>`
      :'<div class="tg-help">버튼을 누르면 지금 15-1 목록에서 galaxyB(갤럭시북)·ultra(애플워치)·gram2(LG 그램)를 계열별로 세어(매체코드에 brand가 든 줄은 빼고, instagram 코드에는 걸리지 않게 셈) 붙여 넣을 글을 만듭니다. 신규DB 가져오기는 누르지 않고, 위 오후 수량 계산에도 영향이 없습니다.</div>');
}
async function afMediaFetch(){
  if(afMedia.busy)return;
  const root=(typeof S!=='undefined'&&S&&S.fsRoot)||null;
  if(!root){afMedia.msg='⚠ 공용폴더를 먼저 연결해 주세요(맨 위 [공용폴더 연결])';afRenderMedia();return;}
  if(!(await M.fsaccess.ensureWritable(root))){afMedia.msg='⚠ 공용폴더에 쓸 권한이 없습니다';afRenderMedia();return;}
  const dir=U.DIST_DIR+'/_자동백업/',id=Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  afMedia.busy=true;afMedia.msg='감시 프로그램이 15-1 목록을 읽는 중…';afRenderMedia();
  try{
    await M.fsaccess.writeFile(root,dir+'매체계열_요청.json',new TextEncoder().encode(JSON.stringify({id,at:Date.now(),words:AF_MEDIA.map(x=>x.w),exclude:AF_MEDIA_EXCLUDE})),{overwrite:true});
    let res=null;
    for(let i=0;i<60&&!res;i++){   // 최대 90초
      await new Promise(r=>setTimeout(r,1500));
      try{const o=JSON.parse(new TextDecoder().decode(await M.fsaccess.readFile(root,dir+'매체계열_결과.json')));if(o&&o.id===id)res=o;}catch(e){}
    }
    if(!res)afMedia.msg='⚠ 90초 안에 감시 프로그램 답이 없습니다(담당자 PC의 감시 프로그램이 켜져 있는지 확인해 주세요)';
    else if(!res.counts)afMedia.msg='⚠ '+((res.errors||[]).join(' / ')||'15-1을 읽지 못했습니다');
    else{afMedia.res=res;afMedia.msg=(res.errors||[]).length?'⚠ '+res.errors.join(' / '):'';}
  }catch(e){afMedia.msg='⚠ '+e.message;}
  finally{afMedia.busy=false;afRenderMedia();}
}
async function afMediaCopy(){
  const t=afMediaText(afMedia.res);if(!t)return;
  try{await navigator.clipboard.writeText(t);afToast('복사했습니다');}catch(e){alert('복사 실패: '+e.message);}
}
let afManOpen=false;   // 「직접 파일 올리기」 펼침 (다시 그려도 유지)
// ② 자료 확인 줄: st ok(들어옴)·wait(아직, 언제 들어오는지)·bad(무엇을 하면 되는지), how 버튼(①)·자동
function afSrcRows(yMsg){
  const T=afTodayISO(),tag=T.replace(/-/g,'_'),nw=new Date(),hm=nw.getHours()*100+nw.getMinutes(),early=hm<1410;
  const rows=[],R=(st,name,how,txt)=>rows.push({st,name,how,txt});
  const sh=afSheet,inf=afInflow;
  if(sh){const d=(String(sh.fileName).match(/\d{4}_\d{2}_\d{2}/)||[])[0],old=!!d&&d!==tag;
    R(old?'bad':'ok','DB 분배 현황표','버튼',afEsc(sh.from||sh.fileName)+(old?' — 오늘 파일이 아닙니다. ①을 다시 눌러 주세요':''));}
  else R('wait','DB 분배 현황표','버튼','아직 없음 — ①을 누르면 공용폴더 00 DB_분배의 오늘 날짜 폴더에서 가져옵니다');
  if(inf){const d=String(inf.to||inf.from||'').slice(0,10),old=/^\d{4}-\d{2}-\d{2}$/.test(d)&&d<T;
    R(old?'bad':'ok','실제 유입 DB','버튼',`영어 ${inf.eng}건 · 톡이즈 ${inf.tz}건 <span class="af-chk-f">${afEsc(inf.fileName||'')}</span>`+(old?` — 오늘 것이 아닙니다(${afFmtD(d)}). ①을 다시 눌러 주세요`:''));}
  else R('wait','실제 유입 DB','버튼','아직 없음 — ①을 누르면 CMS 15-1에서 가져옵니다(없으면 현황표에 써 놓은 값 합계로 나눕니다)');
  if(afBusy)R('wait','어제 계약','자동','공용폴더 확인 중…');
  else if(afYest){const off=afIsOff(afYest.date),late=!!(afToday&&afYest.date>=afToday.date);
    R(off||late?'bad':'ok','어제 계약',afYestAuto?'자동':'직접 올림',`${afFmtD(afYest.date)}${afYest.kind==='cont'?` 계약 ${(afYest.nAll-afYest.nIn).toLocaleString()}건`:''}`+(off?' — 주말·공휴일 파일입니다':'')+(late?' — 오늘 오전 파일보다 날짜가 늦거나 같습니다':''));}
  else R('bad','어제 계약','자동',(yMsg||'못 찾았습니다')+(afFolderMsg==='perm'?` <button class="pv-btn pv-dark tg-mini" onclick="afRefreshYest(true)">공용폴더 허용</button>`:''));
  if(afToday){const old=afToday.date!==T;
    R(old?'bad':'ok','오늘 오전 계약',String(afToday.src||'').startsWith('끌어놓')?'직접 올림':'자동',`${afFmtD(afToday.date)} · ${afEsc(afToday.src||'')}`+(old?' — 오늘 파일이 아닙니다':''));}
  else R(early?'wait':'bad','오늘 오전 계약','자동',early?'13:58부터 CMS에서 받아 저절로 들어옵니다(보통 14:05 전). 그 전에는 어제 계약만으로 계산합니다':'아직 없음 — ①을 눌러 다시 찾거나 아래 「직접 파일 올리기」로 올려 주세요. 지금은 어제 계약만으로 계산합니다');
  const cy=afCrdY,ct=afCrdT,up=x=>x&&x.src==='올림';
  if(ct)R('ok','신용정보 보류',up(ct)||up(cy)?'직접 올림':'자동',`어제 ${cy?cy.n+'건':'-'} · 오늘 ${ct.n}건`);
  else R(early?'wait':'bad','신용정보 보류','자동',(early?'14:00에 CMS 1-2에서 저절로 들어옵니다':'오늘 것이 아직 없음 — ①을 눌러 다시 찾거나 아래 「직접 파일 올리기」로 올려 주세요')+(cy?` (어제 ${cy.n}건은 있음)`:''));
  return rows;
}
function afRenderSrc(){
  const el=afEl('afSrc');if(!el)return;
  const base=afBase();
  const yMsg={nohandle:'공용폴더가 연결돼 있지 않습니다. 맨 위 <b>[공용폴더 연결]</b>로 Y: 드라이브의 700_영업관리실 폴더를 연결하거나, 어제 파일을 여기에 끌어놓아 주세요.',perm:'공용폴더 접근 허용이 필요합니다.',nodir:'공용폴더에서 「1-5 신청자관리(일마감)」 폴더를 못 찾았습니다.',nofile:`「1-5 신청자관리(일마감)」에 ${afFmtD(base)} 이전 영업일 파일이 없습니다.`}[afFolderMsg]||'';
  const box=(ttl,p,extra,empty)=>`<div class="af-src${p?'':' af-src-empty'}"><div class="af-src-t">${ttl}</div>${p?`<div class="af-src-d">${afFmtD(p.date)}</div><div class="af-src-f">${p.src} · ${afEsc(p.fileName||'')}</div>${p.kind==='cont'?`<div class="af-src-f">계약 ${(p.nAll-p.nIn).toLocaleString()}건 · IN ${p.nIn}건 제외</div>`:''}`:`<div class="af-src-f">${empty}</div>`}${extra||''}</div>`;
  const yExtra=afBusy?'<div class="af-src-f">⏳ 공용폴더 확인 중…</div>':
    (!afYestAuto?`<button class="pv-btn tg-mini" onclick="afUseAutoYest()">공용폴더 파일로 되돌리기</button>`:
     (afFolderMsg==='perm'?`<button class="pv-btn pv-dark tg-mini" onclick="afRefreshYest(true)">공용폴더 허용</button>`:
      `<button class="pv-btn tg-mini" onclick="afRefreshYest(true)">다시 찾기</button>`));
  const sh=afSheet,inf=afInflow;
  const infBox=`<div class="af-src${inf?'':' af-src-empty'}"><div class="af-src-t">실제 유입 DB (나눌 수량)</div>${inf?`<div class="af-src-d" style="font-size:15px">영어 ${inf.eng}건 · 톡이즈 ${inf.tz}건</div><div class="af-src-f">${afEsc(inf.fileName)} · 유입 ${afEsc(inf.from.slice(5))} ~ ${afEsc(inf.to.slice(11))}${inf.other?` · 기타 ${inf.other}건 제외`:''}</div><button class="pv-btn tg-mini" onclick="afClearInflow()">지우기</button>`:'<div class="af-src-f">DB수 파일<br>CMS 15-1 뇌새김+톡이즈 목록의 제품(코드)타입 뇌새김 → 영어, 톡이즈 → 톡이즈 건수를 「오후」 열 수량으로 씁니다. 없으면 현황표에 써놓은 값 합계</div>'}</div>`;
  const cy=afCrdY,ct=afCrdT,crdUp=!!((cy&&cy.src==='올림')||(ct&&ct.src==='올림'));
  const crdBox=`<div class="af-src${cy||ct?'':' af-src-empty'}"><div class="af-src-t">톡이즈 신용정보 보류 (1-2)</div>
    <div class="af-src-d" style="font-size:15px">어제 ${cy?cy.n+'건':'-'} · 오늘 ${ct?ct.n+'건':'-'}</div>
    <div class="af-src-f">${[cy,ct].filter(Boolean).map(x=>`${x.src==='올림'?'올림':afIsCrdAuto(x)?afEsc(x.src):'공용폴더'} · ${afEsc(x.fileName||'')}`).filter((v,i,a)=>a.indexOf(v)===i).join('<br>')||'1-2 고객관리 파일 (고객상태 「신용정보 보류」만 셈)'}</div>
    ${crdUp?`<button class="pv-btn tg-mini" onclick="afClearCrd()">지우기</button>`:''}</div>`;
  // 2026-12-17 사용자: 대무자가 처음 보면 파일을 다 직접 올려야 하는 줄 안다 → ① 버튼 하나, ② 자료 5개 상태(버튼/자동), 직접 올리기는 접어 둠
  //  [현황표 + 15-1 불러오기]는 파일 칸 밖에 한 번만, 안내 글 줄은 늘 둔다(2026-12-11 칸이 움직이던 문제)
  const deskBar=`<div class="af-desk-bar">${afDeskBtn()}<span style="color:${/⚠️|오류|없어요|없습니다|못/.test(afDeskMsg)?'#c0392b':'#1e7e45'}">${afEsc(afDeskMsg||'')}</span>${afCmsAttMsg()?`<span style="color:#334155">${afEsc(afCmsAttMsg())}</span>`:''}</div>`;
  const step1=`<div class="af-step"><div class="af-step-t">① 이 버튼 하나만 누르세요</div>${deskBar}<div class="af-step-s">DB 분배 현황표(공용폴더 00 DB_분배 오늘 날짜 폴더)와 실제 유입 DB(CMS 15-1)를 가져오고, 나머지 자료도 다시 찾습니다. 현황표는 공용폴더에 저장한 뒤 눌러 주세요.</div></div>`;
  const chk=afSrcRows(yMsg);
  const okN=chk.filter(r=>r.st==='ok').length;
  const step2=`<div class="af-step"><div class="af-step-t">② 자료 확인 — ${okN===chk.length?'<span class="af-ready">준비 끝. 아래 코디별 수량을 확인하세요</span>':`${chk.length}개 중 ${okN}개 준비됨`}</div>
    <div class="af-chk">${chk.map(r=>`<div class="af-chk-r af-st-${r.st}"><span class="af-chk-i">${{ok:'✓',wait:'…',bad:'⚠'}[r.st]}</span><span class="af-chk-n">${r.name}</span><span class="af-chk-x">${r.txt}</span><span class="af-chk-h${r.how==='버튼'?' af-btn':''}">${r.how}</span></div>`).join('')}</div></div>`;
  const man=`<details class="af-man"${afManOpen?' open':''} ontoggle="afManOpen=this.open"><summary>직접 파일 올리기 (자동이 안 될 때만)</summary>
    <div class="af-man-top"><label class="pv-btn pv-dark tg-mini" style="cursor:pointer">파일 올리기<input type="file" accept=".xlsx,.xls" multiple hidden onchange="afIngest([...this.files]);this.value=''"></label><span class="af-src-f">파일 종류는 저절로 알아봅니다(신청자관리 일마감, DB 분배 현황표, DB수, 1-2 고객관리). 화면 아무 곳에나 끌어놓아도 됩니다. 직접 올린 파일이 자동 파일보다 먼저 쓰입니다.</span></div>
    <div class="af-man-grid">`+box('어제 계약 (×1점)',afYest,yExtra,yMsg||'파일 없음')+
    box('오늘 오전 일계약 (×2점)',afToday,(afToday?`<button class="pv-btn tg-mini" onclick="afClearToday()">지우기</button> `:'')+`<button class="pv-btn tg-mini" onclick="afLoadTodayAuto()">CMS 파일 다시 찾기</button>`,'오늘 신청자관리(일마감) 파일<br>분배일 = 오늘인 계약만 2점 (IN·재콜 제외)')+
    `<div class="af-src${sh?'':' af-src-empty'}"><div class="af-src-t">DB 분배 현황표</div>${sh?`<div class="af-src-d" style="font-size:15px">${afEsc(sh.fileName)}</div><div class="af-src-f">${afEsc(sh.sheetName)} 시트 · 대상 열 ${sh.cols.map(c=>`<b>${c.letter}</b> ${afEsc(c.label)}`).join(', ')}</div><button class="pv-btn tg-mini" onclick="afClearSheet()">지우기</button>`:'<div class="af-src-f">현황표 엑셀<br>「오후…」「…(영)」「…(톡)」 열만 다시 나눕니다</div>'}</div>`+infBox+crdBox+`</div></details>`;
  el.innerHTML=step1+step2+man;
  const w=[];   // 날짜가 다른 파일·아직 없는 파일 안내는 ② 자료 확인 줄로 옮김 (2026-12-17)
  const warn=afEl('afWarn');warn.innerHTML=w.map(x=>`<div>⚠ ${x}</div>`).join('');warn.classList.toggle('hidden',!w.length);
}
function afRenderResult(){
  afHalfNotify();   // 50% 명단이 바뀌면 분배 현황 보고를 다시 그리게 알린다
  const el=afEl('afResult');if(!el)return;
  const btns=['afSheetBtn','afExcelBtn','afCopyBtn'];
  const dis=v=>btns.forEach(id=>{const b=afEl(id);if(b)b.disabled=v;});
  if(!afSheet){el.innerHTML='<div class="tg-none">위 ① [현황표 + 15-1 불러오기]를 누르면 대상자별 수량이 나옵니다.</div>';dis(true);return;}
  if(!afYest&&!afToday){el.innerHTML='<div class="tg-none">어제·오늘 성과 파일이 있어야 계산할 수 있습니다.</div>';dis(true);return;}
  const a=afAllocate();
  let h='';
  for(const pk in a.pools){
    const P=a.pools[pk];
    const multi=P.cols.length>1;
    h+=`<div class="tg-h3" style="margin-top:6px">${AF_POOLS[pk].label} <span class="tg-src">(${afPoolCenters(pk).join('·')})</span><label class="af-tot" style="margin-left:14px"><span class="tg-src">대상 그룹(${afSheet.grpLetter}열)</span><input class="pv-input tg-in" style="width:70px" value="${afEsc(afGroups()[pk])}" placeholder="전체" onchange="afSetGroups('${pk}',this.value)"></label></div>`;
    h+=`<div class="af-tots">${P.cols.map((c,i)=>{const k=c.c+'|'+pk;const ov=k in afTotOv;return `<label class="af-tot"><span>${c.letter} ${afEsc(c.label)}</span><input class="pv-input tg-in" type="number" min="0" style="width:80px;text-align:right${ov?';border-color:#4361ee':''}" value="${P.colTot[i]}" onchange="afSetTot('${k}',this.value)"> 건${!ov&&i===P.infCol?' <span class="tg-src">← 실제 유입 DB</span>':''}${ov?` <button class="pv-btn tg-x" title="현황표 합계로" onclick="afSetTot('${k}','')">↺</button>`:''}</label>`;}).join('')}</div>`;
    if(pk==='tz'){
      const hs=afHol?Object.keys(afHol.names):[];
      h+=`<div class="tg-help">톡이즈 점수 = 어제(직전 영업일) 계약 + 오늘 오전 계약(신규·이전 DB 모두, IN 포함) + 1-2 고객관리 「신용정보 보류」, 합계 1건 이상이면 건수 비례. 신용정보 보류: 어제 ${afCrdY?afCrdY.n+'건':'<b>파일 없음</b>'} · 오늘 ${afCrdT?afCrdT.n+'건':'<b>파일 없음 — 오늘 1-2 고객관리를 끌어놓아 주세요</b>'}${afHol&&afHol.days.length?` · 휴일(${afHol.days.map(d=>d.slice(5)).join(', ')}) 근무 ${hs.length}명은 최소 1건으로 대상 포함`:''} · 신입(근태보고 입사일부터 1개월)은 계약이 있으면 1/n, 없어도 1/n의 50%${afHire?'':' <b>— 근태보고 입사일을 못 읽었습니다</b>'}${AF_TZ_CONTRACT_ONLY.length?` · ${AF_TZ_CONTRACT_ONLY.join('·')}은(는) 계약이 있을 때만 받습니다(센터 요청)`:''} · 톡이즈 오전 분배의 분배조정에 오늘이 기간 안인 사람은 1/n에 그 비율을 곱합니다(신입 50% 대신)${afTzAdj?` — 오늘 ${(P.elig||[]).filter(p=>p.adj!=null).length}명`:' <b>— 분배조정 설정 파일을 못 읽었습니다</b>'} · 근태 패널티: 전 영업일 결근은 1/n의 50%(신입·분배조정과 곱함)${afTzPrevOk()?` — 전 영업일 ${afFmtD(afTzPrev.prevDate)} 결근 ${(P.elig||[]).filter(p=>p.prevAbs).length}명`:' <b>— 오늘 톡이즈 오전 분배 데이터가 없어 전일 결근을 반영하지 못했습니다</b>'}</div>`;
      if(P.solo&&P.solo.n){const gv=P.solo.give.filter(x=>x.n),gs=gv.reduce((a,x)=>a+x.n,0),nm=afEsc(P.solo.names.join('·'));
        h+=P.solo.noPrev?`<div class="af-warn">⚠ 오늘 톡이즈 오전 분배 기록이 없어 틱톡 대상자를 모릅니다. 틱톡 ${P.solo.n}건은 다른 DB와 같이 나눕니다(15-14 「잔량」 로직으로 나감).</div>`
          :gv.length?`<div class="af-sum">틱톡(${nm}) <b>${P.solo.n}건</b> 중 <b>${gs}건</b>은 계약 있는 대상자에게 오후 수량까지 먼저: ${gv.map(x=>afEsc(afBare(x.name))+' '+x.n).join(' · ')}${P.solo.rest>0?` · 남는 ${P.solo.rest}건은 다른 사람에게(15-14 「잔량」 로직)`:''}</div>`
          :`<div class="af-sum">틱톡(${nm}) ${P.solo.n}건은 대상자 중 오늘 계약이 있는 사람이 없어 다른 사람에게 갑니다(15-14 「잔량」 로직).</div>`;}
      const M=afTzMan(),ovN=Object.keys(M.ov).length;
      h+=`<div class="af-tots"><label class="af-tot"><span>1인 수량</span><input class="pv-input tg-in" type="number" min="0" style="width:60px;text-align:right${M.per!=null?';border-color:#4361ee':''}" value="${M.per!=null?M.per:''}" placeholder="1/n" onchange="afSetTzPer(this.value)"> 개${M.per!=null?' <button class="pv-btn tg-x" title="1/n으로" onclick="afSetTzPer(\'\')">↺</button>':' <span class="tg-src">비우면 나눌 수량을 1/n</span>'}</label>`
        +(ovN?`<span class="af-tot"><span class="tg-src">사람별로 고친 ${ovN}명</span><button class="pv-btn tg-mini" onclick="afClearTzOv()">모두 되돌리기</button></span>`:'')
        +`<span class="tg-src" style="align-self:center">아래 표 수량 칸에서 사람별로 고칠 수 있습니다(오늘만)</span></div>`;
    }
    if(P.roleMode){
      const R=afRoles(),O=afOpts(),Q=P.parts,wi=afInflow.w,inp=(k,v,w)=>`<input class="pv-input tg-in" style="width:${w||60}px" value="${afEsc(v)}" onchange="afSetRole('${k}',this.value)">`;
      h+=`<div class="af-tots"><label class="af-tot"><span>W그룹(I열)</span>${inp('w',R.w)}</label><label class="af-tot"><span>N그룹</span>${inp('n',R.n)}</label><label class="af-tot"><span>H그룹</span>${inp('h',R.h)}</label>
        <label class="af-tot"><span>W 하루 최대</span><input class="pv-input tg-in" type="number" min="0" style="width:55px;text-align:right" value="${O.wCap}" onchange="afSetOpt('wCap',this.value)"> 개 <span class="tg-src">월요일</span><input class="pv-input tg-in" type="number" min="0" style="width:55px;text-align:right" value="${O.wCapMon}" onchange="afSetOpt('wCapMon',this.value)"> 개</label>
        <label class="af-tot"><span>전담 센터</span><input class="pv-input tg-in" style="width:55px" value="${afEsc(afDedi().center)}" placeholder="없음" onchange="afSetDedi('center',this.value)"><span class="tg-src">코드</span><input class="pv-input tg-in" style="width:110px" value="${afEsc(afDedi().codes)}" onchange="afSetDedi('codes',this.value)"><span class="tg-src">요청 없으면 DB 전부</span></label>
        <label class="af-tot"><span>H 1인당</span><input class="pv-input tg-in" type="number" min="0" style="width:60px;text-align:right" value="${O.hPer}" onchange="afSetOpt('hPer',this.value)"> 개</label>
        <label class="af-tot"><input type="checkbox" ${O.base?'checked':''} onchange="afSetOpt('base',this.checked)"><span title="N그룹 모두(0점자 포함)에게 먼저 깔고, 남은 수량은 2점 이상자에게 점수 비례">N 모두 기본</span><input class="pv-input tg-in" type="number" min="0" style="width:50px;text-align:right" value="${O.baseN}" onchange="afSetOpt('baseN',this.value)"> 개씩</label></div>`;
      const dLbl=afEsc(Q.dCenter)+' 전담',dCd=afEsc(String(Q.dCodes||'').split(/[,\s]+/).filter(Boolean).join('·'));
      if(Q.dCenter){
        const RQ=afDediReq(),DD=afDedi(),lab=w=>String(DD.codes||'').split(/[,\s]+/).find(x=>x.toLowerCase()===w)||w,hd=Math.round(Q.dHead*10)/10;
        h+=`<div class="af-tots"><span class="af-tot" style="align-self:center"><b>${dLbl} 오늘 요청</b></span>${DD.words.map(w=>{const q=RQ[w]||{},auto=q.tot==null&&q.per!=null?Math.round(q.per*Q.dHead):null,
            num=(k,v,a)=>`<input class="pv-input tg-in" type="number" min="0" style="width:50px;text-align:right${v!=null?';border-color:#4361ee':a!=null?';color:#64748b':''}" value="${v!=null?v:a!=null?a:''}"${a!=null&&v==null?` title="자동: 1인 ${q.per}개 × 출근 ${hd}명"`:''} onchange="afSetDediReq('${afEsc(w)}','${k}',this.value)">`;
          return `<label class="af-tot"><span>${afEsc(lab(w))}</span>1인 ${num('per',q.per)} 개 · 총 ${num('tot',q.tot,auto)} 개</label>`;}).join('')}<span class="tg-src" style="align-self:center">요청이 온 코드만 넣으면 그 수량만 ${afEsc(Q.dCenter)}에, 나머지는 영어 쪽으로 나눕니다(오늘만). 1인만 넣으면 총 = 1인 × 출근 ${hd}명(오전 반차·오전 결근 0.5명, 오후에 없는 사람 제외). 비운 코드는 ${afEsc(Q.dCenter)}이 전부 받습니다</span></div>`;
        const reqTxt=(Q.dReq||[]).map(x=>{const t=x.tot!=null?x.tot:x.auto;return `${afEsc(x.label)} ${x.n}건${x.per!=null?` (1인 ${x.per}개`:' ('}${t!=null?`${x.per!=null?' · ':''}총 ${t}개${x.auto!=null&&x.tot==null?'(자동)':''}`:''} 요청)${t!=null&&x.have<t?` <b style="color:#dc2626">— 15-1에 ${x.have}건뿐</b>`:''}`;}).join(' · ');
        const noReq=DD.words.filter(w=>!(Q.dReq||[]).some(x=>x.w===w)).map(lab);
        h+=`<div class="af-sum">${dLbl} <b>${Q.D}명 · ${Q.dTot}건</b>${reqTxt?' — '+reqTxt:''} <span class="tg-src">(${dCd} ${Q.dWant}건 중${noReq.length?` · 요청 없는 ${afEsc(noReq.join('·'))}는 전부`:''}${Q.dWant>Q.dTot?` · 요청을 넘는 ${Q.dWant-Q.dTot}건은 영어 쪽(W·H·N)으로`:''})</span>
          · 나머지 인원(W·H·N)이 나눌 수량 <b>${Q.dRest}건</b> <span class="tg-src">= 유입 ${Q.dRest+Q.dTot} − ${afEsc(Q.dCenter)} ${Q.dTot}</span></div>`;
      }
      if(Q.dCenter&&!Q.dInSheet)h+=`<div class="af-warn">⚠ 현황표에 ${afEsc(Q.dCenter)} 사람이 없어 ${dCd} ${Q.dWant}건을 다른 상담원에게 나눴습니다. 기준표에 「(R_${afEsc(Q.dCenter)})이름」 줄을 넣어 주세요.</div>`;
      else if(Q.dCenter&&!Q.D&&Q.dWant)h+=`<div class="af-warn">⚠ ${dLbl} 출근자가 없어 ${dCd} ${Q.dWant}건을 다른 상담원에게 나눴습니다.</div>`;
      h+=`<div class="af-sum">W <b>${Q.W}명 · ${Q.wTot}건</b> <span class="tg-src">(대상 ${Q.wWant}건: 홈페이지 ${wi.hp} · 브랜드검색 ${wi.brand} · 타임보드 더위크 ${wi.tbwk} · ML0~2 나머지, 하루 ${Q.wCap}개까지)</span>
        · H <b>${Q.H}명 · ${Q.hTot}건</b> <span class="tg-src">(5계열 ${Q.low5}건 중)</span>
        · N <b>${Q.N0+Q.N2}명 · ${Q.bTot+Q.nTot}건</b> <span class="tg-src">(0점 ${Q.N0}명 ${Q.bTot} + 2점 이상 ${Q.N2}명 ${Q.nTot}${Q.b?' — 모두 기본 '+Q.b+'개씩 포함':''} · ${P.S}점)</span></div>`;
      if(Q.W&&Q.wTot<Q.wWant)h+=`<div class="tg-help">W그룹은 오전 포함 하루 ${Q.wCap}개${Q.isMon?'(월요일)':''}까지라 W 몫 ${Q.wWant}건 중 ${Q.wWant-Q.wTot}건을 N그룹으로 돌렸습니다.</div>`;
      if(!Q.W&&Q.wWant)h+=`<div class="af-warn">⚠ W그룹 인원이 없어 W 몫 ${Q.wWant}건을 N그룹 점수 분배로 돌렸습니다.</div>`;
      if(Q.hLack>0)h+=`<div class="af-warn">⚠ ML5계열이 모자라 H그룹에 ${Q.hLack}건을 덜 주었습니다.</div>`;
      if(Q.left>0)h+=`<div class="af-warn">⚠ 2점 이상인 N그룹이 없어 ${Q.left}건이 나눠지지 않습니다.</div>`;
      if(P.catMode)h+=`<div class="tg-help">현황표에는 영어 대상자의 「${afEsc(P.cols[0].label)}」 한 칸에 합계로 씁니다(항목별 수량은 아래 표에만 보입니다). 전담 센터 = 매체코드에 정한 단어가 든 DB를 전부(그날 요청을 넣은 코드는 그 수량만, 넘는 몫은 아래로), W = 홈페이지 → 브랜드검색 → 타임보드 더위크 → ML0 → ML1 → ML2 순으로 하루 상한까지, H = ML5계열, N = 남은 DB를 모두 섞어 무작위(같은 날·같은 파일이면 같은 결과).</div>`;
      if(Q.miss)h+=`<div class="af-warn">⚠ 항목 수량이 모자라 ${Q.miss}건을 항목 열에 못 썼습니다.</div>`;
    }else
    {const mi=P.manInfo,d=mi?P.total-mi.base:0;
    h+=`<div class="af-sum">대상 <b>${P.elig.length}명</b> · 총 <b>${P.S}점</b> · 나눌 수량 <b>${P.total.toLocaleString()}건</b>${P.tzLeft>0?` <span class="tg-src">(1/n 내림, 남김 ${P.tzLeft}건)</span>`:''}${mi?` <span class="tg-src">(${mi.per!=null?'1인 '+mi.per+'개':'1/n'}${mi.ovN?' · 사람별 '+mi.ovN+'명 고침':''}${d?` · ${P.infN>0&&mi.base===P.infN?'실제 유입':'원래 수량'} ${mi.base}건보다 ${Math.abs(d)}건 ${d<0?'적음':'많음'}`:''})</span>`:P.S&&P.total?` · 1점당 <b>${(P.total/P.S).toFixed(2)}건</b>`:''}</div>`;}
    if(P.total&&!P.elig.length)h+=`<div class="af-warn">⚠ 2점 이상인 사람이 없어 ${P.total}건이 나눠지지 않습니다.</div>`;
    const list=P.elig.concat(P.rest);
    if(list.length){
      h+=`<div class="tg-scroll"><table class="tg-tbl af-tbl"><tr><th>코디명</th><th>센터</th><th>그룹</th><th>어제 계약</th><th>${pk==='tz'?'오늘 오전<br>계약':'오늘 오전<br>일계약'}</th><th>점수</th>${P.cols.map(c=>`<th>${c.letter} ${afEsc(c.label)}<br><span class="tg-src">써놓은 값 → 변경</span></th>`).join('')}${multi?'<th>합계</th>':''}</tr>`;
      h+=`<tr class="tg-sum"><td>합계</td><td></td><td></td><td class="n">${list.reduce((s,p)=>s+p.yc,0)}</td><td class="n">${list.reduce((s,p)=>s+p.td,0)}</td><td class="n">${P.S}</td>${P.cols.map((c,i)=>`<td class="n">${list.reduce((s,p)=>s+p.vals[c.c],0)} → ${P.colTot[i]}</td>`).join('')}${multi?`<td class="n">${P.total}</td>`:''}</tr>`;
      for(const p of list){
        const off=P.roleMode?!p.amt:!P.elig.includes(p);
        const ovIn=pk==='tz'?`<input class="pv-input tg-in" type="number" min="0" style="width:52px;text-align:right${p.ov!=null?';border-color:#4361ee':''}" value="${p.total||0}" data-n="${afEsc(p.bare)}" title="이 사람 수량 고치기(오늘만, 비우면 계산대로)" onchange="afSetTzOv(this.dataset.n,this.value)">${p.ov!=null?`<button class="pv-btn tg-x" title="계산대로" data-n="${afEsc(p.bare)}" onclick="afSetTzOv(this.dataset.n,'')">↺</button>`:''}`:'';
        const dcTxt=p.role==='D'&&p.dc?Object.entries(p.dc).filter(([,n])=>n).map(([w,n])=>`${afEsc(String(afDedi().codes||'').split(/[,\s]+/).find(x=>x.toLowerCase()===w)||w)} ${n}`).join(' · '):'';
        const catTxt=dcTxt||P.catMode&&p.cat?dcTxt||P.cats.filter(x=>p.cat[x.key]).map(x=>`${x.label.replace('계열','')} ${p.cat[x.key]}`).join(' · '):'';
        h+=`<tr class="${off?'tg-off':''}"><td><b>${afEsc(p.raw||p.bare)}</b>${p.hol?' <span class="tg-tag">휴일근무</span>':''}${p.newbie?` <span class="tg-tag">신입${p.half&&p.adj==null?' 50%':''}</span>`:''}${p.adj!=null?` <span class="tg-tag" title="${afEsc(p.adjWhy||'톡이즈 오전 분배 분배조정')}">분배조정 ${Math.round(p.adj*100)}%</span>`:''}${p.prevAbs?' <span class="tg-tag">전일 결근 50%</span>':''}${p.f<1?' <span class="tg-tag">오전 반차 50%</span>':''}${p.outside?' <span class="tg-tag" title="분배 현황표 톡이즈 명단에 없어 CMS 한도만 바꿉니다">현황표 밖</span>':''}</td><td>${afEsc(p.center)}</td><td style="text-align:center">${afEsc(p.grp)}${p.role==='W'||p.role==='D'?` <span class="tg-src">오전 ${p.am}</span>`:''}${p.role?` <span class="tg-src">${p.role}${p.how?'·'+p.how:''}</span>`:''}</td><td class="n">${p.yc}</td><td class="n">${p.td}</td><td class="n"><b>${p.score}</b></td>${P.cols.map(c=>{const o=p.vals[c.c],n=p.by[c.c];return `<td class="n${n?' af-db':''}"><span class="tg-src">${o}</span> → ${ovIn&&!multi?ovIn:`<b>${n}</b>`}${catTxt?`<div class="tg-src" style="white-space:nowrap">${catTxt}</div>`:''}</td>`;}).join('')}${multi?`<td class="n af-db">${ovIn||p.total}</td>`:''}</tr>`;
      }
      h+='</table></div>';
    }
    if(P.zero.length)h+=`<div class="tg-help">0으로 (H그룹·오후에 없는 사람): ${P.zero.map(r=>afEsc(r.bare)+(r.off?' '+afEsc(r.attTxt):'')+' ('+P.cols.map(c=>r.vals[c.c]).join('/')+' → 0)').join(', ')}</div>`;
  }
  if(a.pools.tz){const TP=a.pools.tz,rec=TP.elig.filter(p=>p.total>0);
    h+=`<div class="pv-card" style="margin-top:12px;background:#f8fafc"><div class="tg-h3">톡이즈 → CMS 15-14 DB분배 자동화 (그룹 2026-08-19~ 톡이즈)</div>
      <div class="tg-help">코디 관리에서 <b>받는 사람 ${rec.length}명 = 지금 「당일 최대 DB 분배 수량」과 오늘 1-2에서 실제 받은 수(재분배 포함) 중 큰 쪽 + 오후 개수</b>, 나머지는 전부 0으로 저장 → 분배수량 전체조회 → 순차 분배 실행. 이 PC의 cms_auto가 합니다(10초 안에 시작). <b>순차 분배 실행은 실제로 DB를 나눠 줍니다.</b></div>
      <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap"><button class="pv-btn" ${rec.length?'':'disabled'} onclick="afTzRequest(0)">확인만 (저장 안 함)</button><button class="pv-btn pv-dark" ${rec.length?'':'disabled'} onclick="afTzRequest(2)">코디 관리 저장 + 순차 분배 실행</button></div>
      <div id="afTzStatus" style="margin-top:8px"></div></div>`;}
  const untouched=afSheet.rows.filter(r=>!r.pool).length;
  h+=`<div class="tg-help" style="margin-top:12px">다른 센터(강동·당산 등) ${untouched}명, 대상 그룹이 아닌 사람, 제외 명단, 대상이 아닌 열은 현황표에 써놓은 값 그대로 둡니다.</div>`;
  el.innerHTML=h;
  dis(false);
}
function afRenderEx(){
  const ex=afExcludes();
  const t=afEl('afExCnt');if(t)t.textContent=ex.length;
  const ta=afEl('afExText');if(ta&&document.activeElement!==ta)ta.value=ex.join(' ');
}

// ── 내보내기 ──
// ① 현황표 수정본: 원본 xlsx의 그 칸 값만 바꾼다(서식·수식·다른 시트 그대로). 열면 엑셀이 수식을 다시 계산
async function afDownloadSheet(){
  const a=afAllocate();if(!a)return;
  const zip=await JSZip.loadAsync(afSheet.buf);
  const wbx=await zip.file('xl/workbook.xml').async('string');
  const rels=await zip.file('xl/_rels/workbook.xml.rels').async('string');
  const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const sm=wbx.match(new RegExp('<sheet[^>]*name="'+esc(afSheet.sheetName.replace(/&/g,'&amp;'))+'"[^>]*r:id="([^"]+)"'))||wbx.match(new RegExp('<sheet[^>]*r:id="([^"]+)"[^>]*name="'+esc(afSheet.sheetName)+'"'));
  if(!sm){alert('현황표 시트를 찾지 못했습니다');return;}
  const tm=rels.match(new RegExp('<Relationship[^>]*Id="'+esc(sm[1])+'"[^>]*Target="([^"]+)"'))||rels.match(new RegExp('<Relationship[^>]*Target="([^"]+)"[^>]*Id="'+esc(sm[1])+'"'));
  const path=('xl/'+tm[1].replace(/^\/?xl\//,'')).replace(/\/\.\//g,'/');
  let xml=await zip.file(path).async('string');
  let n=0;
  for(const [key,ch] of a.changes){
    if(ch.old===ch.nw)continue;
    xml=afSetCell(xml,key,+key.replace(/^[A-Z]+/,''),ch.nw);n++;
  }
  zip.file(path,xml);
  zip.file('xl/workbook.xml',/<calcPr\b/.test(wbx)?wbx.replace(/<calcPr\b([^>]*?)\s*\/?>/,(m,at)=>`<calcPr${at.replace(/\s*fullCalcOnLoad="[^"]*"/,'')} fullCalcOnLoad="1"/>`):wbx.replace('</workbook>','<calcPr fullCalcOnLoad="1"/></workbook>'));
  const blob=await zip.generateAsync({type:'blob',compression:'DEFLATE',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
  const nm=afSheet.fileName.replace(/\.xlsx?$/i,'')+'_오후분배.xlsx';
  const l=document.createElement('a');l.href=URL.createObjectURL(blob);l.download=nm;l.click();setTimeout(()=>URL.revokeObjectURL(l.href),3000);
  afToast(`${n}칸을 고쳐 내려받았습니다`);
}
// 시트 XML에서 한 칸을 숫자로 바꾼다(스타일 유지·수식 제거). 칸이 없으면 행 안 열 순서에 맞게 넣는다
function afSetCell(xml,ref,row,val){
  const re=new RegExp('<c r="'+ref+'"([^>]*?)(?:/>|>[\\s\\S]*?</c>)');
  const m=xml.match(re);
  if(m){const s=(m[1].match(/\ss="\d+"/)||[''])[0];return xml.replace(re,`<c r="${ref}"${s}><v>${val}</v></c>`);}
  const rr=new RegExp('(<row r="'+row+'"[^>]*?)(/>|>([\\s\\S]*?)</row>)');
  const rm=xml.match(rr);
  const cell=`<c r="${ref}"><v>${val}</v></c>`;
  if(!rm)return xml;   // 행 자체가 없으면 건드리지 않는다(현황표 대상 행은 항상 있음)
  if(rm[2]==='/>')return xml.replace(rr,`${rm[1]}>${cell}</row>`);
  const col=XLSX.utils.decode_col(ref.replace(/\d+$/,''));
  let inner=rm[3],placed=false;
  inner=inner.replace(/<c r="([A-Z]+)\d+"/g,(t,cl)=>{if(!placed&&XLSX.utils.decode_col(cl)>col){placed=true;return cell+t;}return t;});
  if(!placed)inner+=cell;
  return xml.replace(rr,`${rm[1]}>${inner}</row>`);
}
// ② 코디명 | DB개수 (대상 열 합계, 받는 사람만)
function afOutRows(){
  const a=afAllocate();
  const head=['코디명','DB개수'],rows=[];
  for(const pk in a.pools){const P=a.pools[pk];P.elig.filter(p=>p.total>0).forEach(p=>rows.push([p.raw||p.bare,p.total]));}
  return {head,rows};
}
async function afCopy(){
  const {head,rows}=afOutRows();
  try{await navigator.clipboard.writeText([head,...rows].map(r=>r.join('\t')).join('\n'));afToast('복사했습니다 — 엑셀에 붙여넣어 주세요');}catch(e){alert('복사 실패: '+e.message);}
}
async function afDownloadExcel(){
  const {head,rows}=afOutRows();if(!rows.length)return;
  const aoa=[head,...rows,['합계',rows.reduce((s,r)=>s+r[1],0)]];
  const ws=XLSX.utils.aoa_to_sheet(aoa);
  const bd={top:{style:'thin',color:{rgb:'D0D5DD'}},bottom:{style:'thin',color:{rgb:'D0D5DD'}},left:{style:'thin',color:{rgb:'D0D5DD'}},right:{style:'thin',color:{rgb:'D0D5DD'}}};
  for(let R=0;R<aoa.length;R++)for(let C=0;C<2;C++){
    const ad=XLSX.utils.encode_cell({r:R,c:C});if(!ws[ad])continue;
    const top=R===0,sum=R===aoa.length-1;
    ws[ad].s={font:{bold:top||sum,color:{rgb:top?'FFFFFF':'1F2937'},name:'맑은 고딕',sz:10},fill:top?{fgColor:{rgb:'2D3748'}}:sum?{fgColor:{rgb:'EEF1FE'}}:undefined,alignment:{horizontal:C===0&&!top?'left':'center',vertical:'center'},border:bd};
  }
  ws['!cols']=[{wch:12},{wch:10}];
  const wb=XLSX.utils.book_new();const d=afBase().slice(2).replace(/-/g,'');
  XLSX.utils.book_append_sheet(wb,ws,'오후분배_'+d);
  const zip=await JSZip.loadAsync(XLSX.write(wb,{bookType:'xlsx',type:'array',bookSST:true}));
  for(const p of Object.keys(zip.files)){if(p.startsWith('xl/worksheets/sheet')&&p.endsWith('.xml')){const x=await zip.file(p).async('string');zip.file(p,x.replace(/<sheetView(?=[\s>])/g,'<sheetView showGridLines="0"'));}}
  const blob=await zip.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
  const l=document.createElement('a');l.href=URL.createObjectURL(blob);l.download=`오후분배_${d}.xlsx`;l.click();setTimeout(()=>URL.revokeObjectURL(l.href),2000);
}
