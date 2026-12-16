// 자동 생성 파일 — 고치지 말 것. tools/extract-forecast.cjs가 옛 wmdbpick/index.html 함수 원문을 그대로 옮긴다.
// 이 파일이 하는 일: 옛 대시보드 근무현황 화면 HTML·버튼을(를) 전역 없이 돌린다. makeEngine(env) → 옛 함수들.
//   env = 옛 전역 이름 그대로의 데이터·설정 + today, document(가짜 화면), Chart(설정을 받아 둘 생성자), Date(테스트에서 고정).
// 읽고 쓰는 저장소 키: IDB는 직접 안 씀(idbPut → env.onPut, 허브 쓰기 모듈이 씀).
//   localStorage·fetch: 쓰지 않음. 네트워크는 엑셀 라이브러리 받기(env.loadScript·env.loadStyleXlsx)만.
// 부르는 감시 프로그램 파일: 없음
/* eslint-disable */
export const ENGINE_FUNCTIONS = ["classifyStaffGroup","formatDate","hideLoading","hwAddSheet","hwAtt","hwBook","hwByCenter","hwCell","hwCellText","hwColL","hwColN","hwCopyCell","hwEsc","hwFinish","hwFirstTab","hwIndiv","hwParseRows","hwPeopleOfMonth","hwPerf","hwPrepUpload","hwRowXml","hwSST","hwSave","hwSetViews","hwSheetName","hwSheetShell","hwShiftF","hwStyle","hwTxtDates","hwUnesc","idbPut","markDirty","processAttendanceFile","saveAttendance","showLoading","updateLoading","wsActiveCenters","wsAllPeople","wsApplyMgrs","wsApplyPaste","wsArchiveCurrent","wsAttendanceUpload","wsBuild","wsCellToggle","wsClearOverrides","wsClosePaste","wsCol","wsCopyReport","wsCountOne","wsDateHdrF","wsDirGet","wsDirLines","wsDisp","wsDownloadExcel","wsEligibleCenters","wsEsc","wsExtractMgrs","wsFileDate","wsFileDs","wsFindCenters","wsGroupOf","wsHdr","wsHistAdd","wsHistAt","wsHistSync","wsHoliCandidates","wsHsCalc","wsHsDays","wsHsDownloadWorkers","wsHsHTML","wsHsPeople","wsHsPick","wsHsPickIf","wsHsSetMode","wsHsTable","wsHsWorkers","wsIsHoliday","wsJoinDs","wsLoadLibs","wsLoadScript","wsMatchNames","wsMgrHTML","wsMgrLabel","wsMgrName","wsMgrSlotKey","wsModelHTML","wsModelSchedule","wsModelSummary","wsMonth","wsName","wsOpenDir","wsOvListHTML","wsParseMgrChunk","wsParsePaste","wsParseVal","wsPasteMode","wsPersist","wsPreviewPaste","wsRC","wsRememberMgr","wsRender","wsReportDays","wsReportDefault","wsReportHTML","wsReportSetDs","wsReportText","wsRetiredNote","wsRosterKey","wsSaveDir","wsSerial","wsSetMgr","wsSetOverride","wsSetViewMonth","wsSumF","wsSumNum","wsSumRow","wsToSheet","wsToggleCenter","wsToggleHoliday","wsToggleOvList","wsTypeCols","wsUndoOverride","wsUpdateRoster","wsViewFile","wsViewFileDate","wsViewMonths","wsViewPeople","wsViewSelHTML","wsViewYm","wsXStyle","ysSerial"];
export const ENGINE_STATE = ["KR_HOLI_SET","attendanceData","attendanceFiles","attendanceMonth","wsAttArchive","wsCenters","wsHist","wsHoliExtra","wsManagers","wsMgrDir","wsOverrides","wsRoster"];
export const ENGINE_PURE = [];
export function makeEngine(env) {
  var window = { _wkTodayOverride: env.today, scrollY: 0, scrollTo: function () {} }; // 옛 근무현황은 다시 그릴 때 스크롤을 지킨다(허브 화면이 따로 함)
  var document = env.document;
  var Date = env.Date || globalThis.Date;
  var Chart = env.Chart;
  var ChartDataLabels = env.ChartDataLabels;
  function __g(n) { var v = globalThis[n]; return typeof v === 'function' && /^[a-z]/.test(n) ? v.bind(globalThis) : v; }
  var fetch = env.fetch !== undefined ? env.fetch : __g('fetch');
  var localStorage = env.localStorage !== undefined ? env.localStorage : __g('localStorage');
  var confirm = env.confirm !== undefined ? env.confirm : __g('confirm');
  var alert = env.alert !== undefined ? env.alert : __g('alert');
  var prompt = env.prompt !== undefined ? env.prompt : __g('prompt');
  var XLSX = env.XLSX !== undefined ? env.XLSX : __g('XLSX');
  var ExcelJS = env.ExcelJS !== undefined ? env.ExcelJS : __g('ExcelJS');
  var FileReader = env.FileReader !== undefined ? env.FileReader : __g('FileReader');
  var html2canvas = env.html2canvas !== undefined ? env.html2canvas : __g('html2canvas');
  var JSZip = env.JSZip !== undefined ? env.JSZip : __g('JSZip');
  var KR_HOLI_SET = env.KR_HOLI_SET !== undefined ? env.KR_HOLI_SET : new Set(["2024-01-01","2024-02-09","2024-02-10","2024-02-11","2024-02-12","2024-03-01","2024-04-10","2024-05-01","2024-05-05","2024-05-06","2024-05-15","2024-06-06","2024-08-15","2024-09-16","2024-09-17","2024-09-18","2024-10-01","2024-10-03","2024-10-09","2024-12-25","2025-01-01","2025-01-27","2025-01-28","2025-01-29","2025-01-30","2025-03-01","2025-03-03","2025-05-01","2025-05-05","2025-05-06","2025-06-03","2025-06-06","2025-08-15","2025-10-03","2025-10-05","2025-10-06","2025-10-07","2025-10-08","2025-10-09","2025-12-25","2026-01-01","2026-02-16","2026-02-17","2026-02-18","2026-03-01","2026-03-02","2026-05-01","2026-05-05","2026-05-24","2026-05-25","2026-06-03","2026-06-06","2026-07-17","2026-08-15","2026-08-17","2026-09-24","2026-09-25","2026-09-26","2026-10-03","2026-10-05","2026-10-09","2026-12-25","2027-01-01","2027-02-05","2027-02-06","2027-02-07","2027-02-08","2027-03-01","2027-05-01","2027-05-05","2027-05-13","2027-06-06","2027-07-17","2027-08-15","2027-08-16","2027-09-14","2027-09-15","2027-09-16","2027-10-03","2027-10-04","2027-10-09","2027-10-11","2027-12-25","2027-12-27"]);
  var attendanceData = env.attendanceData !== undefined ? env.attendanceData : [];
  var attendanceFiles = env.attendanceFiles !== undefined ? env.attendanceFiles : [];
  var attendanceMonth = env.attendanceMonth !== undefined ? env.attendanceMonth : "";
  var wsAttArchive = env.wsAttArchive !== undefined ? env.wsAttArchive : {};
  var wsCenters = env.wsCenters !== undefined ? env.wsCenters : null;
  var wsHist = env.wsHist !== undefined ? env.wsHist : {"people":{},"max":""};
  var wsHoliExtra = env.wsHoliExtra !== undefined ? env.wsHoliExtra : {};
  var wsManagers = env.wsManagers !== undefined ? env.wsManagers : {};
  var wsMgrDir = env.wsMgrDir !== undefined ? env.wsMgrDir : {};
  var wsOverrides = env.wsOverrides !== undefined ? env.wsOverrides : {};
  var wsRoster = env.wsRoster !== undefined ? env.wsRoster : {"month":"","people":{}};
  var _wsHsDs = "";
  var _wsHsMode = "work";
  var _wsLast = null;
  var _wsOvOpen = false;
  var _wsPasteSegs = [];
  var _wsReportDs = "";
  var HW_DOW_CP949 = ["c0cf","bff9","c8ad","bcf6","b8f1","b1dd","c5e4"];
  var HW_GROUP_ORDER = ["영어","제2외국어","톡이즈"];
  var WS_BLUE = ["연차","휴가","경조","공가","장기공석"];
  var WS_C = {"hdr":"203864","gray":"AFABAB","hol":"DAE3F3","sat":"F8CBAD","wkS":"44546A","wkG":"7F7F7F","dcol":"333F50","green":"E2F0D9","yellow":"FFFF00","total":"8FAADC","half":"C5E0B4","halfAbs":"FFC000","blue":"00B0F0","red":"FF0000","purple":"C39BE1","white":"FFFFFF"};
  var WS_CENTERS_DEFAULT = ["당산","강동","대전","유성","송내","인천"];
  var WS_DOW = ["일","월","화","수","목","금","토"];
  var WS_FMT = {"n1":"_-* #,##0.0_-;\\-* #,##0.0_-;_-* \"-\"_-;_-@_-","n0":"_-* #,##0_-;\\-* #,##0_-;_-* \"-\"_-;_-@_-","d":"dd(aaa)"};
  var WS_KIND_FILL = {"half":"C5E0B4","halfAbs":"FFC000","blue":"00B0F0","yellow":"FFFF00","red":"FF0000","purple":"C39BE1"};
  var WS_MGR_DIR_DEFAULT = {"김태연":{"title":"책임"},"박미정":{"title":"책임"},"이영주":{"title":"상무"},"한지우":{"title":"과장"},"조찬기":{"title":"과장"},"박하늘":{"title":"대리"},"정보빈":{"title":"사원","self":true}};
  var WS_MGR_SLOTS = [{"k":"sudo","i":0,"a":"매니저","b":"수도권","lab":"수도권 매니저"},{"k":"jung","i":0,"b":"중부","lab":"중부 매니저"},{"k":"head","i":0,"a":"센터장","lab":"센터장"},{"k":"dist","i":0,"a":"분배자","lab":"분배 담당자"}];
  var WS_REGION_ALIAS = {"충청":["대전","유성"],"중부":["대전","유성"],"수도권":["당산","강동","송내","인천"],"서울":["당산","강동"]};
  var WS_REGION_JUNG = ["대전","유성"];
  var WS_SUBS = {"제2외국어":["e","N","b","h"],"영어":["E","N","H"]};
  var WS_SUBS_BY_CENTER = {"강동":["e","N","b"]};
  var WS_TITLES = ["상무","전무","부사장","사장","대표","이사","본부장","실장","센터장","팀장","파트장","부장","차장","과장","대리","주임","사원","수석","책임","선임","매니저"];
function classifyStaffGroup(p){var g=(p.group||'').trim().toUpperCase();if(!g)return null;if(g.includes('H'))return'H';if(g.includes('A'))return'A';if(g.includes('B'))return'B';if(g.includes('C'))return'C';if(g.includes('D'))return'D';if(g.includes('N'))return'C';return null;}
function formatDate(d){if(!d)return'';return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function hideLoading(){document.getElementById('loadingOverlay').classList.remove('active');}
async function hwAddSheet(zip,B,name,xml){
    var used={};B.sheets.forEach(function(s){used[s.name]=1;});
    var nm=name,k=2;while(used[nm])nm=name+' ('+(k++)+')';
    var n=1;while(zip.file('xl/worksheets/sheet'+n+'.xml'))n++;
    var path='xl/worksheets/sheet'+n+'.xml',rid='rIdHw'+n,sid=Math.max.apply(null,B.sheets.map(function(s){return s.id;}))+1;
    // 다른 시트의 '선택됨' 표시 해제 (안 하면 여러 시트가 묶여 선택된 상태로 열림)
    for(var i=0;i<B.sheets.length;i++){var f=zip.file(B.sheets[i].path);if(!f)continue;var x=await f.async('string');if(/tabSelected="1"/.test(x))zip.file(B.sheets[i].path,x.replace(/\s*tabSelected="1"/g,''));}
    zip.file(path,xml);
    B.wb=B.wb.replace('</sheets>','<sheet name="'+hwEsc(nm)+'" sheetId="'+sid+'" r:id="'+rid+'"/></sheets>');
    B.wb=B.wb.replace(/(<workbookView[^>]*?)\s*activeTab="\d+"/,'$1').replace(/<workbookView/,'<workbookView activeTab="'+B.sheets.length+'"');
    B.rels=B.rels.replace('</Relationships>','<Relationship Id="'+rid+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet'+n+'.xml"/></Relationships>');
    var ct=await zip.file('[Content_Types].xml').async('string');
    zip.file('[Content_Types].xml',ct.replace('</Types>','<Override PartName="/'+path+'" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'));
    var ap=zip.file('docProps/app.xml');
    if(ap){var a=await ap.async('string');var m=a.match(/<TitlesOfParts><vt:vector size="(\d+)"/);
        if(m){a=a.replace(/<TitlesOfParts><vt:vector size="\d+"/,'<TitlesOfParts><vt:vector size="'+(+m[1]+1)+'"').replace(/<\/vt:vector><\/TitlesOfParts>/,'<vt:lpstr>'+hwEsc(nm)+'</vt:lpstr></vt:vector></TitlesOfParts>');
            a=a.replace(/(<vt:lpstr>(?:워크시트|Worksheets)<\/vt:lpstr><\/vt:variant><vt:variant><vt:i4>)(\d+)/,function(x,p,c){return p+(+c+1);});zip.file('docProps/app.xml',a);}}
    B.sheets.push({name:nm,path:path,id:sid,rid:rid});
    return nm;
}
async function hwAtt(zip,B,d){
    var vis=B.sheets.filter(function(s){return !s.hidden;}),T=vis[vis.length-1];
    var x=await zip.file(T.path).async('string'),P=hwParseRows(x);
    var find=function(re){var hit=null;P.order.some(function(r){var c=P.rows[r].cells.find(function(z){return re.test(hwCellText(z,B.sst).replace(/\s/g,''));});if(c){hit={r:r,c:c};return true;}return false;});return hit;};
    var head=find(/^당산$/);if(!head)throw new Error('근태보고 마지막 시트('+T.name+')에서 센터 머리글(당산…)을 찾지 못했습니다');
    var cenCol={};P.rows[head.r].cells.forEach(function(c){var t=hwCellText(c,B.sst).trim();if(WS_CENTERS_DEFAULT.indexOf(t)>=0)cenCol[t]=c.col;});
    var R=wsHsCalc(d,'work'),set={}; // set['G9']=['n',값] 등
    var put=function(ref,kind,v){set[ref]=[kind,v];};
    // 날짜 (mm/dd (aaa) 서식 칸)
    var dc=find(/세일즈마케팅실근태|근태현황/);var dateRef=null;
    P.order.some(function(r){return P.rows[r].cells.some(function(c){if(/<v>\d{5}<\/v>/.test(c.inner)&&!c.f&&r<head.r){dateRef=c.col+r;return true;}return false;});});
    if(dateRef)put(dateRef,'n',ysSerial(d.ds));
    // 총원 = 근태파일 전체 인원, 이름의 (R_센터) 기준 (담당 공란 포함)
    var tot=find(/^총원$/),ppl=hwPeopleOfMonth(d).filter(function(p){return !p._retired;});
    if(tot)Object.keys(cenCol).forEach(function(c){put(cenCol[c]+tot.r,'n',ppl.filter(function(p){return wsRC(p.name)===c;}).length);});
    // 그룹별 신청 = 근무일정(특근) 출근, 출근 칸은 비움 (당일 담당자가 입력)
    [['영어','영어'],['제2외국어','제2외국어'],['톡이즈','톡이즈']].forEach(function(g){
        var a=find(new RegExp('^'+g[0]+'신청$')),b=find(new RegExp('^'+g[0]+'출근$'));
        Object.keys(cenCol).forEach(function(c){
            if(a){var n=R.plan.p[g[1]][c].length;put(cenCol[c]+a.r,n?'n':'e',n);}
            if(b)put(cenCol[c]+b.r,'e');
        });
    });
    // 특이사항 = 매니저 출근 (휴일 담당자의 수도권·중부 매니저)
    var sp=find(/^특이사항$/);
    if(sp){
        var ms=['sudo','jung'].map(function(k){var n=wsMgrName(d.ds,{k:k});if(!n)return'';var e=wsDirGet(n);return(e.center?e.center+' ':'')+n;}).filter(Boolean);
        // 값 칸 = '특이사항' 병합(E:F) 바로 오른쪽 칸
        var endC=sp.c.cn;(P.post.match(/<mergeCell ref="[^"]+"/g)||[]).forEach(function(m){var g=m.match(/"([A-Z]+)(\d+):([A-Z]+)(\d+)"/);if(g&&g[1]===sp.c.col&&+g[2]===sp.r)endC=hwColN(g[3]);});
        var col=hwColL(endC+1);
        put(col+sp.r,'s','* 매니저 출근 : '+ms.join(', '));
    }
    var xmlRows=P.order.map(function(r){
        var Rw=P.rows[r],cells=Rw.cells.map(function(c){var ref=c.col+r,s=set[ref];if(s){delete set[ref];return{cn:c.cn,x:hwCell(ref,hwStyle(c),s[0],s[1])};}return{cn:c.cn,x:hwCopyCell(c,ref)};});
        Object.keys(set).forEach(function(ref){var m=ref.match(/([A-Z]+)(\d+)/);if(+m[2]===r){cells.push({cn:hwColN(m[1]),x:hwCell(ref,null,set[ref][0],set[ref][1])});delete set[ref];}});
        return hwRowXml(r,Rw.attrs,cells);
    });
    var dim=(P.pre.match(/<dimension ref="([^"]*)"\/>/)||[])[1]||'A1';
    var sh=hwSheetShell(P.pre,P.post,dim);
    var nm=await hwAddSheet(zip,B,hwSheetName(d),sh.pre+'<sheetData>'+xmlRows.join('')+'</sheetData>'+sh.post);B.active=nm;
    var sum=function(g){return Object.keys(cenCol).reduce(function(a,c){return a+R.plan.p[g][c].length;},0);};
    return ['새 시트 '+nm+' (본보기 '+T.name+') · 신청 영어 '+sum('영어')+' / 제2외국어 '+sum('제2외국어')+' / 톡이즈 '+sum('톡이즈')+(sp?'':' · 특이사항 칸 없음')];
}
async function hwBook(zip){
    var wb=await zip.file('xl/workbook.xml').async('string'),rels=await zip.file('xl/_rels/workbook.xml.rels').async('string');
    var sheets=[],re=/<sheet ([^>]*?)\/>/g,m;
    while((m=re.exec(wb))){
        var at=m[1],name=hwUnesc(at.match(/name="([^"]*)"/)[1]),rid=at.match(/r:id="([^"]+)"/)[1];
        var rm=rels.match(new RegExp('<Relationship [^>]*Id="'+rid+'"[^>]*>'))[0],tgt=rm.match(/Target="([^"]+)"/)[1];
        sheets.push({name:name,rid:rid,id:+at.match(/sheetId="(\d+)"/)[1],path:tgt.charAt(0)==='/'?tgt.slice(1):'xl/'+tgt,hidden:/state="(hidden|veryHidden)"/.test(at)});
    }
    var sf=zip.file('xl/sharedStrings.xml');
    return {wb:wb,rels:rels,sheets:sheets,sst:hwSST(sf?await sf.async('string'):'')};
}
function hwByCenter(d,order){
    var W=wsHsWorkers(d),cen=(order||[]).slice();
    WS_CENTERS_DEFAULT.forEach(function(c){if(cen.indexOf(c)<0)cen.push(c);});
    return cen.map(function(c){
        var l=W.filter(function(x){return x[1]===c;});
        l.sort(function(a,b){return HW_GROUP_ORDER.indexOf(a[0])-HW_GROUP_ORDER.indexOf(b[0]);}); // 안정 정렬: 그룹 안은 이름순 유지
        return {c:c,list:l};
    }).filter(function(b){return b.list.length;});
}
function hwCell(ref,s,kind,v){ // kind: 'e' 빈칸 / 's' 문자 / 'n' 숫자 / 'f' 수식
    var a='<c r="'+ref+'"'+(s!=null?' s="'+s+'"':'');
    if(kind==='s')return a+' t="inlineStr"><is><t xml:space="preserve">'+hwEsc(v)+'</t></is></c>';
    if(kind==='n')return a+'><v>'+v+'</v></c>';
    if(kind==='f')return a+'><f>'+hwEsc(v)+'</f></c>';
    return a+'/>';
}
function hwCellText(c,sst){
    if(!c)return'';
    if(/t="s"/.test(c.attrs)){var v=c.inner.match(/<v>(\d+)<\/v>/);return v?sst[+v[1]]||'':'';}
    if(/t="inlineStr"/.test(c.attrs))return hwUnesc((c.inner.match(/<t[^>]*>([^<]*)<\/t>/)||[])[1]||'');
    var v2=c.inner.match(/<v>([^<]*)<\/v>/);return v2?hwUnesc(v2[1]):'';
}
function hwColL(n){var s='';while(n>0){var m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=(n-m-1)/26;}return s;}
function hwColN(c){var n=0;for(var i=0;i<c.length;i++)n=n*26+(c.charCodeAt(i)-64);return n;}
function hwCopyCell(c,ref){
    var s=hwStyle(c);
    if(c.f!==null&&c.f!==undefined)return hwCell(ref,s,'f',c.f);
    if(/<f/.test(c.inner))return hwCell(ref,s,'e');
    return '<c '+c.attrs.replace(/\br="[A-Z]+\d+"/,'r="'+ref+'"')+(c.inner?'>'+c.inner+'</c>':'/>');
}
function hwEsc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
async function hwFinish(zip,B){
    var wb=B.wb.replace(/<calcPr([^>]*?)\s*fullCalcOnLoad="[^"]*"/,'<calcPr$1');
    wb=/<calcPr/.test(wb)?wb.replace(/<calcPr/,'<calcPr fullCalcOnLoad="1"'):wb.replace('</workbook>','<calcPr fullCalcOnLoad="1"/></workbook>');
    zip.file('xl/workbook.xml',wb);
    if(zip.file('xl/calcChain.xml')){
        zip.remove('xl/calcChain.xml');
        zip.file('xl/_rels/workbook.xml.rels',B.rels.replace(/<Relationship [^>]*calcChain[^>]*\/>/,''));
        var ct=await zip.file('[Content_Types].xml').async('string');zip.file('[Content_Types].xml',ct.replace(/<Override [^>]*calcChain[^>]*\/>/,''));
    }else zip.file('xl/_rels/workbook.xml.rels',B.rels);
}
function hwFirstTab(B,act){var f=act,k=0;for(var i=act-1;i>=0&&k<4;i--){if(B.sheets[i].hidden)continue;f=i;k++;}return f<0?0:f;}
async function hwIndiv(zip,B,d){
    var vis=B.sheets.filter(function(s){return !s.hidden;}),T=vis[vis.length-1];
    var x=await zip.file(T.path).async('string'),P=hwParseRows(x),txt=function(r,col){var R=P.rows[r];return R?hwCellText(R.cells.find(function(c){return c.col===col;}),B.sst):'';};
    // 본보기: 사람 행(5), 소계 행(첫 SUM 행), 총계 행('총 n 건' 있는 행)
    var sub=P.order.find(function(r){return r>=5&&P.rows[r].cells.some(function(c){return c.col==='E'&&c.f&&/^SUM\(/i.test(c.f);});});
    var tot=P.order.find(function(r){return P.rows[r].cells.some(function(c){return c.col==='K'&&/총/.test(hwCellText(c,B.sst));});});
    if(!sub||!tot)throw new Error('개인별 성과 마지막 시트('+T.name+')에서 소계·총계 줄을 찾지 못했습니다');
    var order=[];P.order.forEach(function(r){if(r>=5&&r<tot){var c=txt(r,'C');if(c&&order.indexOf(c)<0&&WS_CENTERS_DEFAULT.indexOf(c)>=0)order.push(c);}});
    var TW=P.rows[5],TS=P.rows[sub],TT=P.rows[tot],LC=12; // L열(12)부터 오른쪽 표는 그대로 둔다
    var right={};P.order.forEach(function(r){var cs=P.rows[r].cells.filter(function(c){return c.cn>=LC;});if(cs.length)right[r]=cs;});
    var blocks=hwByCenter(d,order),rows={},subs=[],r=5;
    var put=function(rr,T,cells){rows[rr]={T:T,cells:cells};};
    var sty=function(T,col){var c=T.cells.find(function(z){return z.col===col;});return c?hwStyle(c):null;};
    blocks.forEach(function(b){
        var s0=r;
        b.list.forEach(function(x){
            put(r,TW,['B','C','D','E','F','G','H','I','J'].map(function(col){var v={B:x[0],C:x[1],D:x[2]}[col];return{cn:hwColN(col),x:v!==undefined?hwCell(col+r,sty(TW,col),'s',v):hwCell(col+r,sty(TW,col),'e')};}));r++;
        });
        var e0=r-1,cs=[];
        ['B','C','D'].forEach(function(col){cs.push({cn:hwColN(col),x:hwCell(col+r,sty(TS,col),'e')});});
        ['E','F','H','I'].forEach(function(col){cs.push({cn:hwColN(col),x:hwCell(col+r,sty(TS,col),'f','SUM('+col+s0+':'+col+e0+')')});});
        cs.push({cn:7,x:hwCell('G'+r,sty(TS,'G'),'f','F'+r+'/E'+r)});cs.push({cn:10,x:hwCell('J'+r,sty(TS,'J'),'f','I'+r+'/E'+r)});
        put(r,TS,cs);subs.push(r);r++;
    });
    var tr=r,tc=[];
    ['B','C','D'].forEach(function(col){tc.push({cn:hwColN(col),x:hwCell(col+tr,sty(TT,col),'e')});});
    ['E','F','H','I'].forEach(function(col){tc.push({cn:hwColN(col),x:hwCell(col+tr,sty(TT,col),'f',subs.map(function(s){return col+s;}).join('+')||'0')});});
    tc.push({cn:7,x:hwCell('G'+tr,sty(TT,'G'),'f','F'+tr+'/E'+tr)});tc.push({cn:10,x:hwCell('J'+tr,sty(TT,'J'),'f','I'+tr+'/E'+tr)});
    tc.push({cn:11,x:hwCell('K'+tr,sty(TT,'K'),'s','총 n 건')});
    put(tr,TT,tc);
    // 1~4행은 그대로, 오른쪽 표(L열~)는 같은 행에 그대로
    var maxR=Math.max(tr,Math.max.apply(null,Object.keys(right).map(Number).concat([0]))),xmlRows=[];
    for(var rr=1;rr<=maxR;rr++){
        var cells=[],attrs=null;
        if(rr<5&&P.rows[rr]){attrs=P.rows[rr].attrs;P.rows[rr].cells.forEach(function(c){if(c.cn<LC)cells.push({cn:c.cn,x:c.col==='B'&&rr===2?hwCell('B2',hwStyle(c),'s','  * '+d.mon+'/'+d.dom+'('+WS_DOW[d.dow]+') 휴일근무 개인별성과'):hwCopyCell(c,c.col+rr)});});}
        else if(rows[rr]){attrs=rows[rr].T.attrs;cells=rows[rr].cells;}
        (right[rr]||[]).forEach(function(c){cells.push({cn:c.cn,x:hwCopyCell(c,c.col+rr)});});
        if(!attrs&&cells.length)attrs=(P.rows[rr]||TW).attrs;
        if(attrs)xmlRows.push(hwRowXml(rr,attrs,cells));
    }
    var sh=hwSheetShell(P.pre,P.post,'B1:'+hwColL(Math.max(11,Math.max.apply(null,P.order.map(function(q){return Math.max.apply(null,P.rows[q].cells.map(function(c){return c.cn;}).concat([0]));})))) +maxR);
    var post=sh.post;
    // 병합: 머리글(1~4행)·오른쪽 표 병합은 유지, 총계 B:D 병합은 새 위치로
    post=post.replace(/<mergeCells[^>]*>([\s\S]*?)<\/mergeCells>/,function(m,inner){
        var refs=(inner.match(/ref="[^"]+"/g)||[]).map(function(a){return a.slice(5,-1);}).filter(function(rg){var a=rg.split(':')[0].match(/([A-Z]+)(\d+)/);return +a[2]<5||hwColN(a[1])>=LC;});
        refs.push('B'+tr+':D'+tr);
        return '<mergeCells count="'+refs.length+'">'+refs.map(function(rg){return'<mergeCell ref="'+rg+'"/>';}).join('')+'</mergeCells>';
    });
    // 조건부 서식: 이름(D) 중복 표시는 새 명단 범위 하나로
    var dx=(post.match(/<conditionalFormatting sqref="D[^"]*"><cfRule type="duplicateValues" dxfId="(\d+)"/)||[])[1];
    post=post.replace(/<conditionalFormatting sqref="D[^"]*">[\s\S]*?<\/conditionalFormatting>/g,'');
    // 엑셀 XML 순서: mergeCells → phoneticPr → conditionalFormatting → dataValidations → hyperlinks → printOptions → pageMargins
    if(dx&&tr>5)post=post.replace(/<dataValidations|<hyperlinks|<printOptions|<pageMargins|<pageSetup|<\/worksheet>/,function(m){return'<conditionalFormatting sqref="D5:D'+(tr-1)+'"><cfRule type="duplicateValues" dxfId="'+dx+'" priority="1"/></conditionalFormatting>'+m;});
    var nm=await hwAddSheet(zip,B,hwSheetName(d),sh.pre+'<sheetData>'+xmlRows.join('')+'</sheetData>'+post);B.active=nm;
    return ['새 시트 '+nm+' (본보기 '+T.name+') · '+blocks.map(function(b){return b.c+' '+b.list.length;}).join(', ')+' · 총계 '+tr+'행'];
}
function hwParseRows(xml){
    var sd=xml.match(/<sheetData>([\s\S]*?)<\/sheetData>|<sheetData\/>/),rows={},order=[];
    var body=sd?(sd[1]||''):'';
    var re=/<row ([^>]*?)(\/>|>([\s\S]*?)<\/row>)/g,m;
    while((m=re.exec(body))){
        var r=+m[1].match(/\br="(\d+)"/)[1],cells=[],cre=/<c ([^>]*?)(\/>|>([\s\S]*?)<\/c>)/g,cm,inner=m[3]||'';
        while((cm=cre.exec(inner))){
            var at=cm[1],ref=at.match(/\br="([A-Z]+)(\d+)"/);
            cells.push({col:ref[1],cn:hwColN(ref[1]),attrs:at,inner:cm[3]||''});
        }
        rows[r]={r:r,attrs:m[1],cells:cells};order.push(r);
    }
    // 공유 수식: 마스터 찾기
    var masters={};
    order.forEach(function(r){rows[r].cells.forEach(function(c){var fm=c.inner.match(/<f([^>]*)>([^<]*)<\/f>/);if(fm&&/t="shared"/.test(fm[1])){var si=fm[1].match(/si="(\d+)"/)[1];masters[si]={r:r,cn:c.cn,f:hwUnesc(fm[2])};}});});
    order.forEach(function(r){rows[r].cells.forEach(function(c){
        var fm=c.inner.match(/<f([^>]*)>([^<]*)<\/f>|<f([^>]*)\/>/);if(!fm){c.f=null;return;}
        var at=fm[1]||fm[3]||'';
        if(/t="shared"/.test(at)){var si=at.match(/si="(\d+)"/)[1],M=masters[si];c.f=M?hwShiftF(M.f,r-M.r,c.cn-M.cn):null;}
        else if(/t="array"/.test(at))c.f=null; // 배열 수식은 그대로 둘 수 없어 값만 (현재 양식엔 없음)
        else c.f=hwUnesc(fm[2]||'');
    });});
    return {rows:rows,order:order,pre:xml.slice(0,sd?sd.index:0),post:xml.slice(sd?sd.index+sd[0].length:0)};
}
function hwPeopleOfMonth(d){ // 그날이 속한 달 근태파일의 전체 인원 (보관된 퇴사자 제외)
    if(d.ym===attendanceMonth)return attendanceData;
    var a=wsAttArchive[d.ym];return a&&a.people?a.people:[];
}
async function hwPerf(zip,B,d){
    var S=function(n){return B.sheets.find(function(s){return s.name===n;});},log=[];
    // db수·계약수: 2행까지만 남김
    for(var nm of ['db수','계약수']){
        var sh=S(nm);if(!sh)continue;var x=await zip.file(sh.path).async('string'),P=hwParseRows(x),cnt=0;
        var body=P.order.filter(function(r){if(r>2){cnt++;return false;}return true;}).map(function(r){var R=P.rows[r];return hwRowXml(r,R.attrs,R.cells.map(function(c){return{cn:c.cn,x:hwCopyCell(c,c.col+r)};}));}).join('');
        var lastC=0;P.order.forEach(function(r){if(r<=2)P.rows[r].cells.forEach(function(c){lastC=Math.max(lastC,c.cn);});});
        zip.file(sh.path,P.pre.replace(/<dimension ref="[^"]*"\/>/,'<dimension ref="A1:'+hwColL(Math.max(1,lastC))+'2"/>')+'<sheetData>'+body+'</sheetData>'+P.post);
        log.push(nm+' '+cnt+'행 삭제');
    }
    // 센터별·그룹별: 블록마다 머리 B열(B2·B14·… )에 있는 날짜 칸 전부 = 이 날짜 (숫자 serial, 수식·문자 칸은 제외)
    for(var nm2 of ['센터별','그룹별']){
        var s2=S(nm2);if(!s2)continue;var x2=await zip.file(s2.path).async('string'),nd=0,refs=[];
        x2=x2.replace(/<c r="(B\d+)"([^>]*?)(\/>|>([\s\S]*?)<\/c>)/g,function(m,ref,at,_e,inner){
            inner=inner||'';if(/\bt="(s|str|inlineStr|b|e)"/.test(at)||/<f[\s>\/]/.test(inner))return m;
            var v=(inner.match(/<v>([^<]*)<\/v>/)||[])[1];if(!v||!/^\d{5}(\.0+)?$/.test(v))return m;
            nd++;refs.push(ref);return hwCell(ref,(at.match(/\bs="(\d+)"/)||[])[1],'n',ysSerial(d.ds));
        });
        if(nd){zip.file(s2.path,x2);log.push(nm2+' 날짜 '+nd+'곳 ('+refs.join(',')+')');}else log.push(nm2+' 날짜 칸 없음');
    }
    B.active='db수';
    // 그룹: 근태파일 전체 명단 (C=이름, D=담당 DB)
    var sg=S('그룹');
    if(sg&&!hwPeopleOfMonth(d).length)log.push('그룹: 그 달 근태파일이 없어 건드리지 않음');
    else if(sg){
        var xg=await zip.file(sg.path).async('string'),PG=hwParseRows(xg),T=PG.rows[4]||PG.rows[PG.order.find(function(r){return r>3;})];
        var stOf=function(col){var c=T&&T.cells.find(function(z){return z.col===col;});return c?hwStyle(c):null;};
        var ppl=hwPeopleOfMonth(d).filter(function(p){return !p._retired&&wsGroupOf(p);});
        var bodyG=PG.order.filter(function(r){return r<=3;}).map(function(r){var R=PG.rows[r];return hwRowXml(r,R.attrs,R.cells.map(function(c){return{cn:c.cn,x:hwCopyCell(c,c.col+r)};}));}).join('');
        ppl.forEach(function(p,i){
            var r=4+i,g=wsGroupOf(p);
            bodyG+=hwRowXml(r,T?T.attrs:'r="'+r+'"',[
                {cn:1,x:hwCell('A'+r,stOf('A'),'f','F'+r)},{cn:2,x:hwCell('B'+r,stOf('B'),'f','D'+r)},
                {cn:3,x:hwCell('C'+r,stOf('C'),'s',String(p.name||'').trim())},{cn:4,x:hwCell('D'+r,stOf('D'),'s',g)},
                {cn:5,x:hwCell('E'+r,stOf('E'),'f','B'+r)},{cn:6,x:hwCell('F'+r,stOf('F'),'f','MID(C'+r+',4,2)')}]);
        });
        var last=3+ppl.length;
        var postG=PG.post.replace(/<autoFilter ref="[^"]*"/,'<autoFilter ref="A3:F'+last+'"');
        zip.file(sg.path,PG.pre.replace(/<dimension ref="[^"]*"\/>/,'<dimension ref="A1:F'+last+'"/>')+'<sheetData>'+bodyG+'</sheetData>'+postG);
        var gi=B.sheets.indexOf(sg);
        B.wb=B.wb.replace(new RegExp('(<definedName name="_xlnm._FilterDatabase" localSheetId="'+gi+'"[^>]*>)[^<]*'),function(m,p1){return p1+'그룹!$A$3:$F$'+last;});
        log.push('그룹 '+ppl.length+'명');
    }
    // 개인별: E6~ 센터 블록 (출근자 + 여유 3행 + ▲ 센터), 남는 행은 빈 수식 행
    var sp=S('개인별');
    if(sp){
        var xp=await zip.file(sp.path).async('string'),PP=hwParseRows(xp),txt=function(r,col){var R=PP.rows[r];return R?hwCellText(R.cells.find(function(c){return c.col===col;}),B.sst):'';};
        var tri=[],order=[];PP.order.forEach(function(r){var t=txt(r,'E');if(r>=6&&/^▲/.test(t)){tri.push(r);order.push(t.replace(/^▲\s*/,'').trim());}});
        if(!tri.length)throw new Error('개인별 시트에서 "▲ 센터" 줄을 찾지 못했습니다');
        var END=106;for(var r0=tri[tri.length-1]+1;r0<200;r0++){if(!PP.rows[r0]||!PP.rows[r0].cells.some(function(c){return c.f;}))break;END=r0;} // 마지막 빈 수식 행
        var wRow=null;for(var r1=6;r1<tri[0];r1++){if(txt(r1,'G')){wRow=r1;if(r1>6)break;}} // 사람 행 본보기 (블록 둘째 줄 우선)
        var eRow=null;for(var r2=6;r2<tri[0];r2++){if(!txt(r2,'G')&&PP.rows[r2]){eRow=r2;break;}}if(!eRow)eRow=END;
        var TW=PP.rows[wRow],TE=PP.rows[eRow],TT=PP.rows[tri[0]];
        var blocks=hwByCenter(d,order),need=blocks.reduce(function(a,b){return a+b.list.length+1;},0),cap=END-6+1;
        var pad=Math.max(0,Math.min(3,Math.floor((cap-need)/Math.max(1,blocks.length))));
        if(need>cap)throw new Error('개인별 시트 자리가 모자랍니다 (출근자 '+need+'행 > '+cap+'행)');
        var mk=function(T,r,vals){ // 본보기 행 T를 r행으로: 수식은 행 이동, E/F/G는 vals
            return hwRowXml(r,T.attrs,T.cells.map(function(c){
                var ref=c.col+r;
                if(vals&&vals[c.col]!==undefined)return{cn:c.cn,x:vals[c.col]===''?hwCell(ref,hwStyle(c),'e'):hwCell(ref,hwStyle(c),'s',vals[c.col])};
                if(c.f)return{cn:c.cn,x:hwCell(ref,hwStyle(c),'f',hwShiftF(c.f,r-T.r,0))};
                return{cn:c.cn,x:/<f/.test(c.inner)||/t="s"|inlineStr/.test(c.attrs)||/<v>/.test(c.inner)?hwCell(ref,hwStyle(c),'e'):hwCopyCell(c,ref)};
            }));
        };
        var out=[],r=6;
        blocks.forEach(function(b){
            b.list.forEach(function(x){out.push(mk(TW,r,{E:x[0],F:x[1],G:x[2]}));r++;});
            for(var k=0;k<pad;k++){out.push(mk(TE,r,{E:'',F:'',G:''}));r++;}
            out.push(mk(TT,r,{E:'▲ '+b.c}));r++;
        });
        while(r<=END){out.push(mk(TE,r,{E:'',F:'',G:''}));r++;}
        var keep=PP.order.filter(function(x){return x<6||x>END;}).map(function(x){var R=PP.rows[x];return{r:x,xml:hwRowXml(x,R.attrs,R.cells.map(function(c){return{cn:c.cn,x:hwCopyCell(c,c.col+x)};}))};});
        var all=keep.filter(function(k){return k.r<6;}).map(function(k){return k.xml;}).concat(out).concat(keep.filter(function(k){return k.r>END;}).map(function(k){return k.xml;}));
        zip.file(sp.path,PP.pre+'<sheetData>'+all.join('')+'</sheetData>'+PP.post);
        log.push('개인별 '+blocks.map(function(b){return b.c+' '+b.list.length;}).join(', '));
    }
    return log;
}
async function hwPrepUpload(input){ // input = 파일 선택 칸 또는 끌어놓은 파일 배열
    var dropped=Array.isArray(input),files=dropped?input:Array.prototype.slice.call(input.files||[]);if(!dropped)input.value='';
    files=files.filter(function(f){return /\.(xlsx|txt)$/i.test(f.name);});
    if(!files.length){if(dropped)alert('엑셀(.xlsx) 또는 성과보고 양식(.txt) 파일만 올릴 수 있습니다');return;}
    var d=wsHsDays().find(function(x){return x.ds===_wsHsDs;});if(!d){alert('근무 통계에서 날짜를 먼저 고르세요');return;}
    if(files.some(function(f){return /\.xlsx$/i.test(f.name);})){try{if(!window.JSZip)await wsLoadScript('https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js');}catch(e){alert('엑셀 처리 도구를 불러오지 못했습니다');return;}}
    var msgs=[];
    for(var f of files){
        try{
            if(/\.txt$/i.test(f.name)){
                var tr=hwTxtDates(new Uint8Array(await f.arrayBuffer()),d);
                hwSave(new Blob([tr.bytes],{type:'text/plain'}),f.name);
                msgs.push('✓ '+f.name+'\n   날짜 '+tr.n+'곳 → '+d.mon+'/'+d.dom+'('+WS_DOW[d.dow]+')'+(tr.n?'':' (바꿀 날짜를 못 찾음)'));
                await new Promise(function(res){setTimeout(res,400);});
                continue;
            }
            var zip=await JSZip.loadAsync(await f.arrayBuffer()),B=await hwBook(zip),names=B.sheets.map(function(s){return s.name;}),log;
            if(names.indexOf('개인별')>=0&&names.indexOf('db수')>=0)log=await hwPerf(zip,B,d);
            else if(names.indexOf('근태보고')>=0)log=await hwAtt(zip,B,d);
            else if(B.sheets.some(function(s){return /^\d{4,6}$/.test(s.name);}))log=await hwIndiv(zip,B,d);
            else{msgs.push('✗ '+f.name+' : 어떤 파일인지 알 수 없습니다');continue;}
            await hwSetViews(zip,B);await hwFinish(zip,B);
            var blob=await zip.generateAsync({type:'blob',compression:'DEFLATE',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
            hwSave(blob,f.name);
            msgs.push('✓ '+f.name+'\n   '+log.join('\n   '));
            await new Promise(function(res){setTimeout(res,400);}); // 연속 다운로드 간격
        }catch(e){console.error(e);msgs.push('✗ '+f.name+' : '+e.message);}
    }
    alert(d.mon+'/'+d.dom+'('+WS_DOW[d.dow]+') 기준으로 만들었습니다\n\n'+msgs.join('\n\n'));
}
function hwRowXml(r,attrs,cells){
    attrs=attrs.replace(/\br="\d+"/,'r="'+r+'"').replace(/\s*spans="[^"]*"/,'');
    cells.sort(function(a,b){return a.cn-b.cn;});
    return '<row '+attrs+'>'+cells.map(function(c){return c.x;}).join('')+'</row>';
}
function hwSST(xml){var out=[];if(!xml)return out;(xml.match(/<si>[\s\S]*?<\/si>/g)||[]).forEach(function(si){out.push(hwUnesc((si.match(/<t[^>]*>[^<]*<\/t>/g)||[]).map(function(t){return t.replace(/<[^>]+>/g,'');}).join('')));});return out;}
function hwSave(blob,name){
    var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();
    setTimeout(function(u,el){return function(){URL.revokeObjectURL(u);el.remove&&el.remove();};}(a.href,a),2000);
}
async function hwSetViews(zip,B){
    var act=B.sheets.findIndex(function(s){return s.name===B.active;});
    for(var i=0;i<B.sheets.length;i++){
        var f=zip.file(B.sheets[i].path);if(!f)continue;var x=await f.async('string'),hasPane=false;
        x=x.replace(/<pane\b([^>]*?)\/>/g,function(m,at){
            hasPane=true;var xs=+((at.match(/\bxSplit="([\d.]+)"/)||[])[1]||0),ys=+((at.match(/\bySplit="([\d.]+)"/)||[])[1]||0);
            at=at.replace(/\s*activePane="[^"]*"/,'')+' activePane="topLeft"';
            if(/state="frozen/.test(at))at=at.replace(/\s*topLeftCell="[^"]*"/,'')+' topLeftCell="'+hwColL(Math.round(xs)+1)+(Math.round(ys)+1)+'"';
            return'<pane'+at+'/>';
        });
        // XML 순서: <sheetView> 안에 pane → selection
        var sel='<selection'+(hasPane?' pane="topLeft"':'')+' activeCell="A1" sqref="A1"/>';
        x=x.replace(/<selection\b[^>]*?\/>/g,'').replace(/<sheetView\b([^>]*?)(\/>|>)/g,function(m,at,end){
            at=at.replace(/\s*(tabSelected|topLeftCell)="[^"]*"/g,'');if(i===act)at=' tabSelected="1"'+at;
            return'<sheetView'+at+'>'+(hasPane?'':sel)+(end==='/>'?'</sheetView>':'');
        });
        if(hasPane)x=x.replace(/(<pane\b[^>]*\/>)/,'$1'+sel);
        zip.file(B.sheets[i].path,x);
    }
    if(act>=0)B.wb=B.wb.replace(/(<workbookView[^>]*?)\s*(activeTab|firstSheet)="\d+"/g,'$1').replace(/(<workbookView[^>]*?)\s*(activeTab|firstSheet)="\d+"/g,'$1').replace(/<workbookView/,'<workbookView firstSheet="'+hwFirstTab(B,act)+'" activeTab="'+act+'"');
}
function hwSheetName(d){return d.ds.slice(2,4)+d.ds.slice(5,7)+d.ds.slice(8,10);}
function hwSheetShell(pre,post,dim){
    pre=pre.replace(/<dimension ref="[^"]*"\/>/,'<dimension ref="'+dim+'"/>').replace(/\s*tabSelected="\d"/g,'').replace(/<sheetView /,'<sheetView tabSelected="1" ').replace(/<selection [^>]*\/>/g,'');
    post=post.replace(/\s*r:id="[^"]*"/g,'').replace(/<drawing\/>|<legacyDrawing\/>|<legacyDrawingHF\/>|<picture\/>/g,'').replace(/<tableParts[\s\S]*?<\/tableParts>/,'');
    return {pre:pre,post:post};
}
function hwShiftF(f,dr,dc){
    if(!dr&&!dc)return f;
    return f.split('"').map(function(part,i){
        if(i%2)return part;
        return part.replace(/(^|[^A-Za-z0-9_.])(\$?)([A-Z]{1,3})(\$?)(\d+)(?![\d(A-Za-z_])/g,function(m,p,d1,col,d2,row){
            var c=d1?col:hwColL(hwColN(col)+dc),r=d2?row:String(+row+dr);
            return p+d1+c+d2+r;
        });
    }).join('"');
}
function hwStyle(c){var m=c&&c.attrs.match(/\bs="(\d+)"/);return m?m[1]:null;}
function hwTxtDates(u8,d){
    var nd=d.mon+'/'+d.dom,n=0,utf8=true;
    try{new TextDecoder('utf-8',{fatal:true}).decode(u8);}catch(e){utf8=false;}
    if(utf8){
        var s=new TextDecoder('utf-8').decode(u8).replace(/\d{1,2}\/\d{1,2}\(([일월화수목금토])\)/g,function(){n++;return nd+'('+WS_DOW[d.dow]+')';});
        return{bytes:new TextEncoder().encode(s),n:n};
    }
    var bin='';for(var i=0;i<u8.length;i++)bin+=String.fromCharCode(u8[i]);
    var dowSet={};HW_DOW_CP949.forEach(function(h){dowSet[String.fromCharCode(parseInt(h.slice(0,2),16),parseInt(h.slice(2),16))]=1;});
    var h=HW_DOW_CP949[d.dow],nw=String.fromCharCode(parseInt(h.slice(0,2),16),parseInt(h.slice(2),16));
    bin=bin.replace(/\d{1,2}\/\d{1,2}\(([\x80-\xff]{2})\)/g,function(m,w){if(!dowSet[w])return m;n++;return nd+'('+nw+')';});
    var out=new Uint8Array(bin.length);for(var j=0;j<bin.length;j++)out[j]=bin.charCodeAt(j);
    return{bytes:out,n:n};
}
function hwUnesc(s){return String(s).replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,'&');}
function idbPut(key,val){if(env.onPut)env.onPut(key,val);return Promise.resolve();}
function markDirty(){}
function processAttendanceFile(file){return new Promise(function(res,rej){var r=new FileReader();r.onload=function(e){try{var wb=XLSX.read(e.target.result,{type:'array',cellDates:true});var ws=wb.Sheets[wb.SheetNames[0]];var rows=XLSX.utils.sheet_to_json(ws,{header:1,defval:''});var ppl=[];for(var i=1;i<rows.length;i++){var row=rows[i];if(!row||row.length<7)continue;var nm=row[4]?String(row[4]).trim():'';if(!nm)continue;var dl={};for(var d=6;d<row.length;d++)dl[d-5]=row[d];ppl.push({department:row[0]?String(row[0]).trim():'',group:row[1]?String(row[1]).trim():'',center:row[2]?String(row[2]).trim():'',team:row[3]?String(row[3]).trim():'',name:nm,joinDate:row[5]||'',daily:dl});}var m=file.name.match(/(\d{4})(\d{2})(\d{2})/);res({fileName:file.name,people:ppl,month:m?m[1]+'-'+m[2]:'',head:rows[0]||[]});}catch(err){rej(err);}};r.onerror=rej;r.readAsArrayBuffer(file);});}
async function saveAttendance(){
    markDirty();
    try{
        await idbPut('attendData',attendanceData);
        await idbPut('attendFiles',attendanceFiles);
        await idbPut('attendMonth',attendanceMonth);
    }catch(e){}
}
function showLoading(title){document.getElementById('loadingTitle').textContent=title||'데이터 처리 중...';document.getElementById('loadingBar').style.width='0%';document.getElementById('loadingStatus').textContent='준비 중...';document.getElementById('loadingOverlay').classList.add('active');}
function updateLoading(pct,status){document.getElementById('loadingBar').style.width=pct+'%';document.getElementById('loadingStatus').textContent=status||'';}
function wsActiveCenters(){
    var all=wsEligibleCenters(),sel=(wsCenters&&wsCenters.length)?wsCenters:WS_CENTERS_DEFAULT;
    return sel.filter(function(c){return all.indexOf(c)>=0;});
}
function wsAllPeople(){
    wsUpdateRoster();
    if(wsRoster.month!==attendanceMonth)return attendanceData;
    var have={},fd=wsFileDate();
    attendanceData.forEach(function(p){have[wsRosterKey(p)]=1;});
    var out=attendanceData.slice();
    Object.keys(wsRoster.people).forEach(function(k){
        if(have[k])return;
        var e=wsRoster.people[k],daily=Object.assign({},e.p.daily||{});
        var y=+attendanceMonth.slice(0,4),m=+attendanceMonth.slice(5,7),last=new Date(y,m,0).getDate();
        for(var dd=1;dd<=last;dd++){
            var ds=attendanceMonth+'-'+String(dd).padStart(2,'0');
            if(ds>e.seen&&(!fd||ds<=fd))daily[dd]='퇴사';
        }
        out.push(Object.assign({},e.p,{daily:daily,_retired:e.seen}));
    });
    return out;
}
function wsApplyMgrs(s,mode){
    var e=wsManagers[s.ds]||(wsManagers[s.ds]={});
    s.mgrs.forEach(function(g){
        var k=wsMgrSlotKey(g,s);
        if(mode==='remove'){if(wsMgrName(s.ds,{k:k})===g.name)e[k]=[''];return;}
        e[k]=[g.name];
        if(g.title==='매니저'&&wsDirGet(g.name).title)g=Object.assign({},g,{title:''});
        wsRememberMgr(g);
    });
}
function wsApplyPaste(){
    wsPreviewPaste();
    if(!_wsPasteSegs.length){alert('적용할 명단이 없습니다.');return;}
    var mode=wsPasteMode(),n=0;
    _wsPasteSegs.forEach(function(s){
        if(mode==='replace'&&!s.cen.length){alert('교체 모드는 센터명이 있어야 합니다 ('+s.ds+'). 출근 체크로 적용하거나 센터명을 포함해 주세요.');return;}
        s.found.forEach(function(pp){wsSetOverride(s.ds,pp.name,mode==='remove'?'':1);n++;});
        if(mode==='replace')s.pool.forEach(function(pp){if(s.found.indexOf(pp)<0&&pp.cells[s.ds]&&pp.cells[s.ds].v===1){wsSetOverride(s.ds,pp.name,'');n++;}});
        if(s.mgrs.length)wsApplyMgrs(s,mode);
    });
    wsPersist('wsOverrides',wsOverrides);
    wsPersist('wsManagers',wsManagers);
    wsClosePaste();wsRender();
}
function wsArchiveCurrent(){
    if(!attendanceMonth||!attendanceData.length)return;
    var f=attendanceFiles[0]||'',cur=wsAttArchive[attendanceMonth];
    wsHistSync();
    var ppl=wsAllPeople();
    if(cur&&cur.file===f&&cur.people&&cur.people.length===ppl.length)return;
    if(cur&&cur.file&&f&&cur.file>f)return; // 같은 달 더 옛날 파일이면 덮어쓰지 않음
    wsAttArchive[attendanceMonth]={file:f,people:ppl.map(function(p){return{department:p.department,group:p.group,center:p.center,name:p.name,joinDate:p.joinDate||'',daily:p.daily,_retired:p._retired||''};})};
    var ks=Object.keys(wsAttArchive).sort();while(ks.length>3)delete wsAttArchive[ks.shift()];
    wsPersist('wsAttArchive',wsAttArchive);
}
async function wsAttendanceUpload(x){var file=x&&x.files?x.files[0]:Array.isArray(x)?x[0]:x;if(!file)return false;try{var r=await processAttendanceFile(file);var six=String(file.name||'').match(/^WM_근태보고_그룹_(\d{6})(\.xlsx?)$/);if(!r.month&&six&&file.lastModified){r.fileName='WM_근태보고_그룹_'+six[1]+'_'+formatDate(new Date(file.lastModified)).replace(/-/g,'')+six[2];r.month=six[1].slice(0,4)+'-'+six[1].slice(4);}var hd=(r.head||[]).map(function(v){return String(v).trim();});if(hd[0]!=='담당'||hd[2]!=='센터'||hd[4]!=='이름')throw new Error('근태보고 파일이 아닙니다(첫 줄이 담당·그룹·센터·팀·이름·입사일인 WM_근태보고_그룹 파일을 올려 주세요)');if(!r.people.length)throw new Error('이름이 있는 사람 줄을 찾지 못했습니다(근태보고 파일이 맞는지 확인)');if(!r.month)throw new Error('파일 이름에서 날짜를 찾지 못했습니다(WM_근태보고_그룹_YYYYMMDD.xls 또는 공용폴더의 WM_근태보고_그룹_YYYYMM.xls 이름 그대로 올려 주세요)');wsUpdateRoster();attendanceData=r.people;attendanceMonth=r.month;attendanceFiles=[r.fileName];await saveAttendance();wsUpdateRoster();wsArchiveCurrent();wsRender();return true;}catch(err){alert('근태 파일 오류: '+err.message);return false;}}
function wsBuild(){
    var M=wsMonth();if(!M)return null;
    var centers=wsActiveCenters(),people=[],days=[],src=wsViewPeople();
    M.weeks.forEach(function(w){w.days.forEach(function(d){days.push(d);});});
    centers.forEach(function(c){
        src.forEach(function(p){
            if(String(p.center||'').trim()!==c)return;
            var g=wsGroupOf(p);if(!g)return;
            people.push({raw:p,name:wsName(p.name),center:c,group:g,retired:p._retired||''});
        });
    });
    people.forEach(function(pp){
        pp.cells={};
        days.forEach(function(d){
            if(!d.inM){pp.cells[d.ds]={v:'',k:''};return;}
            var c=wsParseVal(pp.raw.daily?pp.raw.daily[d.dom]:'');
            var ov=wsOverrides[d.ds];
            if(ov&&Object.prototype.hasOwnProperty.call(ov,pp.name)){c=ov[pp.name]===1?{v:1,k:''}:{v:'',k:''};c.ov=true;}
            pp.cells[d.ds]=c;
        });
        var t={wk:0,sat:0,hol:0};
        days.forEach(function(d){
            if(!d.inM)return;var v=pp.cells[d.ds].v;if(typeof v!=='number')return;
            if(d.type==='wk')t.wk+=v;else if(d.type==='sat')t.sat+=v;else t.hol+=v; // 평일 공휴일은 일요(휴일)로 집계
        });
        pp.tot=t;
    });
    var workCnt={};
    days.forEach(function(d){var n=0;people.forEach(function(pp){var v=pp.cells[d.ds].v;if(typeof v==='number')n+=v;});workCnt[d.ds]=n;});
    // 열 색: 평일 흰색, 평일 공휴일 연파랑, 일요일 회색, 토요일 살구색(공휴일이거나 지난 토요일인데 근무자 0명이면 회색)
    days.forEach(function(d){
        d.fill=d.type==='wk'?'':d.type==='hol'?WS_C.hol:d.type==='sun'?WS_C.gray:
            ((d.hol||(d.inM&&M.fileDate&&d.ds<=M.fileDate&&!workCnt[d.ds]))?WS_C.gray:WS_C.sat);
    });
    return{M:M,people:people,centers:centers,days:days,workCnt:workCnt};
}
function wsCellToggle(ds,nm){if(!_wsLast)return;var pp=_wsLast.people.find(function(p){return p.name===nm;});if(!pp)return;var cur=pp.cells[ds];wsSetOverride(ds,nm,cur.v===1?'':1);wsPersist('wsOverrides',wsOverrides);wsRender();}
function wsClearOverrides(){
    if(!confirm(attendanceMonth+' 수동 변경(붙여넣기·클릭)을 모두 지우고 근태파일 값으로 되돌릴까요?'))return;
    Object.keys(wsOverrides).forEach(function(ds){if(ds.slice(0,7)===attendanceMonth)delete wsOverrides[ds];});
    wsPersist('wsOverrides',wsOverrides);wsRender();
}
function wsClosePaste(){document.getElementById('wsPasteModal').classList.remove('active');}
function wsCol(i){return XLSX.utils.encode_col(i);}
function wsCopyReport(){
    var el=document.getElementById('wsReportText');if(!el)return;
    var done=function(){var m=document.getElementById('wsReportMsg');if(m){m.textContent='복사했습니다';setTimeout(function(){m.textContent='';},1500);}};
    var fb=function(){el.select();try{document.execCommand('copy');}catch(e){}done();};
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(el.value).then(done,fb);else fb();
}
function wsCountOne(list,ds){var n=0;list.forEach(function(pp){if(pp.cells[ds].v===1)n++;});return n;}
function wsDateHdrF(h,B,base){
    var prev=-1;
    B.M.weeks.forEach(function(w,wi){w.days.forEach(function(d,k){var ci=base+wi*8+k;if(!d.inM)return;if(prev>=0)h[ci].f=wsCol(prev)+'2+1';prev=ci;});});
}
function wsDirGet(name){
    var e=Object.assign({},WS_MGR_DIR_DEFAULT[name]||{},wsMgrDir[name]||{});
    if(e.removed)e={};
    if(!e.center){ // 센터는 근태파일(담당 공란인 팀장·매니저 포함)에서 찾는다
        var hit=attendanceData.find(function(p){return wsName(p.name)===name;});
        if(hit&&hit.center)e.center=String(hit.center).trim();
    }
    return e;
}
function wsDirLines(){
    var names={};Object.keys(WS_MGR_DIR_DEFAULT).forEach(function(n){names[n]=1;});Object.keys(wsMgrDir).forEach(function(n){names[n]=1;});
    return Object.keys(names).map(function(n){var e=Object.assign({},WS_MGR_DIR_DEFAULT[n]||{},wsMgrDir[n]||{});if(e.removed)return'';return n+(e.title?' '+e.title:'')+(e.center?' '+e.center:'')+(e.self?' 본인':'');}).filter(Boolean).join('\n');
}
function wsDisp(sp){
    if(sp.disp!==undefined)return sp.disp;
    var v=sp.v;
    if(v===''||v===null||v===undefined)return'';
    if(typeof v==='number'){
        if(sp.fmt==='n1')return v===0?'-':(Math.round(v*10)/10).toFixed(1);
        if(sp.fmt==='n0')return v===0?'-':Math.round(v).toLocaleString();
        return String(v);
    }
    return v;
}
async function wsDownloadExcel(){
    var B=wsBuild();if(!B){alert('근태 파일이 없습니다.');return;}
    try{
        showLoading('엑셀 생성 중...');updateLoading(30,'라이브러리 로드 중...');
        var XS=await wsLoadLibs();
        updateLoading(60,'시트 작성 중...');
        var wb=XS.utils.book_new();
        XS.utils.book_append_sheet(wb,wsToSheet(XS,wsModelSummary(B)),'종합현황');
        XS.utils.book_append_sheet(wb,wsToSheet(XS,wsModelSchedule(B)),'근무일정');
        var buf=XS.write(wb,{bookType:'xlsx',type:'array',bookSST:true});
        var zip=await JSZip.loadAsync(buf);
        for(var p of Object.keys(zip.files)){
            if(p.indexOf('xl/worksheets/sheet')===0&&/\.xml$/.test(p)){
                var xml=await zip.file(p).async('string');
                xml=/<sheetView /.test(xml)?xml.replace(/<sheetView /g,'<sheetView showGridLines="0" '):xml.replace(/<sheetViews>\s*<sheetView/,'<sheetViews><sheetView showGridLines="0"');
                if(!/<sheetViews>/.test(xml))xml=xml.replace(/(<dimension[^>]*\/>)/,'$1<sheetViews><sheetView showGridLines="0" workbookViewId="0"/></sheetViews>');
                zip.file(p,xml);
            }
        }
        var blob=await zip.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
        var fd=B.M.fileDate?B.M.fileDate.slice(5,7)+B.M.fileDate.slice(8,10):'';
        var a=document.createElement('a');a.href=URL.createObjectURL(blob);
        a.download='뇌새김 '+B.M.m+'월 근무현황파일'+(fd?'_'+fd:'')+'_종합_v6.xlsx';
        document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},1000);
        updateLoading(100,'완료!');
    }catch(err){alert('엑셀 생성 오류: '+err.message);console.error(err);}
    hideLoading();
}
function wsEligibleCenters(){
    var seen=[];
    attendanceData.forEach(function(p){if(!wsGroupOf(p))return;var c=String(p.center||'').trim();if(c&&seen.indexOf(c)<0)seen.push(c);});
    return seen;
}
function wsEsc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function wsExtractMgrs(body){
    var list=[],blank=function(s){return Array(s.length+1).join(' ');};
    var roleRe=/(수도권|충청권?|중부권?)?[ \t]*(센터장|분배[ \t]*담당자?|분배자|매니저)[ \t]*님?[ \t]*[:：]/g;
    var regionOf=function(r){return!r?'':/수도/.test(r)?'sudo':'jung';};
    var roleOf=function(r){return/센터장/.test(r)?'head':/분배/.test(r)?'dist':'mgr';};
    var lines=body.split('\n').map(function(line){
        var ms=[],m;roleRe.lastIndex=0;
        while((m=roleRe.exec(line)))ms.push({i:m.index,end:roleRe.lastIndex,region:regionOf(m[1]),role:roleOf(m[2])});
        if(!ms.length)return line;
        ms.forEach(function(mk,j){
            var seg=line.slice(mk.end,j+1<ms.length?ms[j+1].i:line.length);
            seg.split(/[,，、\/·;]+/).forEach(function(ch){var o=wsParseMgrChunk(ch);if(o)list.push(Object.assign(o,{role:mk.role,region:mk.region}));});
        });
        return line.slice(0,ms[0].i)+blank(line.slice(ms[0].i));
    });
    var t=lines.join('\n');
    t=t.replace(/(^|[^가-힣])([가-힣]{2,4}[A-Za-z]?)[ \t]*(매니저|센터장)(님)?/g,function(all,pre,nm,role){
        list.push({role:role==='센터장'?'head':'mgr',region:'',name:nm,title:role==='매니저'?'매니저':'',center:''});return pre+blank(all.slice(pre.length));
    });
    return{list:list,rest:t};
}
function wsFileDate(){var f=(attendanceFiles&&attendanceFiles[0])||'';var m=f.match(/(\d{4})(\d{2})(\d{2})/);return m?m[1]+'-'+m[2]+'-'+m[3]:'';}
function wsFileDs(f){var m=String(f||'').match(/(\d{4})(\d{2})(\d{2})/);return m?m[1]+'-'+m[2]+'-'+m[3]:'';}
function wsFindCenters(body,centers){
    var out=centers.filter(function(c){return body.indexOf(c)>=0;});
    if(!out.length)Object.keys(WS_REGION_ALIAS).forEach(function(k){
        if(body.indexOf(k)<0)return;
        WS_REGION_ALIAS[k].forEach(function(c){if(centers.indexOf(c)>=0&&out.indexOf(c)<0)out.push(c);});
    });
    return out;
}
function wsGroupOf(p){
    var d=String(p.department||'');
    // 근태보고 '담당' 열 기준: 뇌새김(영어) → 영어, 제2외국어 → 제2외국어, 톡이즈 → 톡이즈. 담당 공란(팀장·매니저)은 제외
    if(d.indexOf('톡이즈')>=0)return'톡이즈';
    if(d.indexOf('제2외국어')>=0)return'제2외국어';
    if(d.indexOf('뇌새김')>=0||d.indexOf('영어')>=0)return'영어';
    return null;
}
function wsHdr(v,pos,extra){return Object.assign({v:v,fill:WS_C.hdr,bold:true,color:WS_C.white,bd:pos||'hdrM',wrap:true},extra||{});}
function wsHistAdd(people,fd){
    if(!fd||!people||!people.length)return false;
    var ch=false;if(!wsHist.people)wsHist={people:{},max:''};
    people.forEach(function(p){
        if(p._retired)return;
        var nm=wsName(p.name);if(!nm)return;
        var join=wsJoinDs(p.joinDate),key=nm,e=wsHist.people[key]; // CMS 이름은 동명이인이 B 등으로 구분돼 있어 이름이 키
        var a={department:String(p.department||'').trim(),group:String(p.group||'').trim(),center:String(p.center||'').trim(),rc:wsRC(p.name)};
        if(!e){e=wsHist.people[key]={name:nm,join:join,first:fd,last:fd,segs:[]};ch=true;}
        if(join&&e.join!==join){e.join=join;ch=true;}
        if(fd>e.last){e.last=fd;ch=true;}
        if(fd<e.first){e.first=fd;ch=true;}
        // 마지막 근태 기록일 (주말 출근은 미리 등록되므로 파일 날짜보다 뒤일 수 있음) → 퇴사 후에도 그날까지는 재적
        var ym=fd.slice(0,7),ld=new Date(+ym.slice(0,4),+ym.slice(5,7),0).getDate(),act='';
        Object.keys(p.daily||{}).forEach(function(k){var dd=+k,v=String(p.daily[k]==null?'':p.daily[k]).trim();if(!(dd>=1&&dd<=ld)||!v||v==='-'||/퇴사/.test(v))return;var x=ym+'-'+String(dd).padStart(2,'0');if(x>act)act=x;});
        if(act>(e.act||'')){e.act=act;ch=true;}
        var at=null;e.segs.forEach(function(s){if(s.from<=fd)at=s;});
        var eq=function(x,y){return x.department===y.department&&x.group===y.group&&x.center===y.center&&x.rc===y.rc;};
        if(!at||!eq(at,a)){ // 센터·담당·등급이 바뀐 날부터 새 구간
            e.segs=e.segs.filter(function(s){return s.from!==fd;});
            e.segs.push(Object.assign({from:fd},a));e.segs.sort(function(x,y){return x.from<y.from?-1:1;});
            e.segs=e.segs.filter(function(s,i,arr){return i===0||!eq(arr[i-1],s);});
            ch=true;
        }
    });
    if(fd>(wsHist.max||'')){wsHist.max=fd;ch=true;}
    return ch;
}
function wsHistAt(ds){
    var out=[],mx=wsHist.max||'';
    Object.keys(wsHist.people||{}).forEach(function(k){
        var e=wsHist.people[k];
        if(e.join&&e.join>ds)return; // 그날 이후 입사
        var lastIn=e.act&&e.act>e.last?e.act:e.last;
        if(e.last!==mx&&lastIn<ds)return; // 그날 전에 파일에서 빠짐(퇴사)
        var s=e.segs[0];e.segs.forEach(function(x){if(x.from<=ds)s=x;});
        if(s)out.push({name:e.name,department:s.department,group:s.group,center:s.center,rc:s.rc});
    });
    return out;
}
function wsHistSync(){
    var ch=false;
    if(wsHist.people&&Object.keys(wsHist.people).some(function(k){return k.indexOf('|')>=0;})){wsHist={people:{},max:''};ch=true;} // 구버전 키(이름|입사일) 중복 정리 → 다시 쌓기
    if(!wsHist.people||!Object.keys(wsHist.people).length){ // 처음: 보관된 달 파일로 먼저 채움
        Object.keys(wsAttArchive).sort().forEach(function(ym){var a=wsAttArchive[ym];if(a&&a.people)ch=wsHistAdd(a.people,wsFileDs(a.file))||ch;});
    }
    if(attendanceData.length)ch=wsHistAdd(attendanceData,wsFileDate())||ch;
    if(ch)wsPersist('wsHist',wsHist);
}
function wsHoliCandidates(B){
    var n=B.people.length;if(n<5)return[];
    return B.days.filter(function(d){
        if(!d.inM||d.type!=='wk'||(B.M.fileDate&&d.ds>B.M.fileDate))return false;
        if(Object.prototype.hasOwnProperty.call(wsHoliExtra,d.ds))return false;
        return(B.workCnt[d.ds]||0)<n*0.2;
    });
}
function wsHsCalc(d,mode){
    var cen=WS_CENTERS_DEFAULT,ov=wsOverrides[d.ds]||{},grades=['A','B','C','D'];
    var mk=function(rows){var t={};rows.forEach(function(r){t[r]={};cen.forEach(function(c){t[r][c]=[];});});return t;};
    var R={plan:{g:mk(grades.concat(['제2외국어','톡이즈'])),p:mk(['영어','제2외국어','톡이즈'])},cms:{g:mk(grades.concat(['제2외국어','톡이즈'])),p:mk(['영어','제2외국어','톡이즈'])},enr:{}};
    cen.forEach(function(c){R.enr[c]=[];});
    var daily={};wsHsPeople(d.ym).forEach(function(p){daily[wsName(p.name)]=p.daily||{};});
    wsHistAt(d.ds).forEach(function(p){
        if(R.enr[p.rc]&&p.department)R.enr[p.rc].push(p.name); // 재적: (R_센터) 표시가 있고 담당이 있는 인원 (담당 공란은 제외)
        var c=p.center,g=wsGroupOf(p);if(!g||cen.indexOf(c)<0)return;
        var nm=p.name,raw=(daily[nm]||{})[d.dom];
        if(mode==='off'&&/퇴사/.test(String(raw||'')))return; // 퇴사자는 휴무 인원에서 제외
        var cms=wsParseVal(raw).v===1,plan=Object.prototype.hasOwnProperty.call(ov,nm)?ov[nm]===1:cms;
        if(mode==='off'){cms=!cms;plan=!plan;}
        var gr=g==='영어'?classifyStaffGroup(p):g;
        [['plan',plan],['cms',cms]].forEach(function(x){
            if(!x[1])return;
            if(R[x[0]].g[gr])R[x[0]].g[gr][c].push(nm);
            R[x[0]].p[g][c].push(nm);
        });
    });
    return R;
}
function wsHsDays(){
    var out=[];
    Object.keys(wsAttArchive).concat(attendanceMonth?[attendanceMonth]:[]).filter(function(v,i,a){return v&&a.indexOf(v)===i;}).sort().forEach(function(ym){
        var y=+ym.slice(0,4),m=+ym.slice(5,7),last=new Date(y,m,0).getDate();
        for(var dd=1;dd<=last;dd++){
            var dt=new Date(y,m-1,dd),ds=formatDate(dt),dow=dt.getDay();
            var hol=dow===0||dow===6||wsIsHoliday(ds);
            out.push({ds:ds,ym:ym,dom:dd,mon:m,dow:dow,hol:hol,wkHol:hol&&dow!==0&&dow!==6,wkDay:dow!==0&&dow!==6});
        }
    });
    return out;
}
function wsHsDownloadWorkers(){
    var d=wsHsDays().find(function(x){return x.ds===_wsHsDs;});if(!d){alert('날짜를 먼저 고르세요');return;}
    var rows=wsHsWorkers(d);if(!rows.length){alert(d.mon+'/'+d.dom+' 출근자가 없습니다');return;}
    var ws=XLSX.utils.aoa_to_sheet([['담당 DB','센터','이름']].concat(rows));
    ws['!cols']=[{wch:12},{wch:8},{wch:18}];ws['!autofilter']={ref:'A1:C'+(rows.length+1)};
    var wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'출근자');
    XLSX.writeFile(wb,'출근자 리스트_'+d.mon+'월 '+d.dom+'일('+WS_DOW[d.dow]+').xlsx');
}
function wsHsHTML(){
    var days=wsHsDays();if(!days.length)return'';
    var today=formatDate(new Date());
    if(!_wsHsDs||!days.some(function(d){return d.ds===_wsHsDs;})){var hd=days.filter(function(d){return d.hol;}),up=hd.filter(function(d){return d.ds>=today;});_wsHsDs=(up.length?up[0]:(hd.length?hd[hd.length-1]:days[days.length-1])).ds;_wsHsMode='work';}
    var d=days.find(function(x){return x.ds===_wsHsDs;}),mode=d.wkDay?_wsHsMode:'work',R=wsHsCalc(d,mode);
    var lab=function(x){return x.mon+'/'+x.dom+'('+WS_DOW[x.dow]+')'+(x.wkHol?' 공휴일':(x.hol?' 휴일':' 평일'));};
    var months=Object.keys(wsAttArchive).concat([attendanceMonth]).filter(function(v,i,a){return v&&a.indexOf(v)===i;}).sort();
    var h='<div class="ws-card"><h3>근무 통계 (휴일·평일)</h3><p class="ws-sub">날짜를 고르면 그날 통계가 나옵니다 · 평일은 기본으로 <b>휴무 인원</b>(출근 1.0이 아닌 사람: 연차·휴가·반차 등, 퇴사 제외) · 근무일정(특근: 근태 + 붙여넣기·클릭 변경)과 CMS 근태를 등급·그룹 × 센터로 비교합니다 · <b>재적</b> = 이름에 (R_센터) 표시가 있고 담당이 있는 인원(괄호 안 센터 기준) · 모든 숫자는 <b>고른 날짜 기준</b> (그날 이후 입사자 제외, 그날 이후 퇴사자 포함) · <b style="color:#dc2626;">빨간 칸</b> = 두 표 숫자가 다름 (칸에 마우스를 올리면 해당 이름) · <b>복사</b>: 엑셀처럼 칸을 드래그(또는 클릭 후 Shift+클릭)로 선택 → Ctrl+C → 엑셀에 붙여넣기 · 보관된 달: '+months.map(function(m){return(+m.slice(5,7))+'월';}).join(', ')+' (근태파일을 올린 달은 최근 3개월까지 보관)</p>';
    h+='<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px;"><input type="date" value="'+_wsHsDs+'" min="'+days[0].ds+'" max="'+days[days.length-1].ds+'" onchange="if(this.value)wsHsPick(this.value);" style="padding:4px 8px;border:1px solid var(--gray-300);border-radius:6px;">';
    h+='<span style="font-size:0.85rem;color:var(--gray-600);">'+lab(d)+'</span>';
    h+='<button class="btn btn-primary" style="font-size:0.76rem;padding:4px 10px;" onclick="wsHsDownloadWorkers()">출근자 리스트 다운로드</button>';
    h+='<label class="btn hw-drop" style="font-size:0.76rem;padding:4px 10px;background:#f97316;color:#fff;cursor:pointer;border:2px dashed rgba(255,255,255,0.7);" title="시간대별 성과 · 휴무 개인별 성과 · 휴일근무 근태보고 · 성과보고 양식(.txt) 파일을 한꺼번에 선택하거나 여기에 끌어다 놓으면 이 날짜 기준으로 채워서 같은 이름으로 다시 받습니다">휴일 파일 준비 (4종 클릭 또는 끌어놓기)<input type="file" accept=".xlsx,.txt" multiple style="display:none;" onchange="hwPrepUpload(this)"></label>';
    if(d.wkDay){
        [['work','출근 인원'+(d.wkHol?' (평일공휴일출근)':'')],['off','휴무 인원'+(d.wkHol?' (평일공휴일휴무)':'')]].forEach(function(m){h+='<button class="btn" style="font-size:0.76rem;padding:4px 10px;'+(mode===m[0]?'background:var(--navy);color:#fff;':'background:#eee;color:#333;')+'" onclick="_wsHsMode=\''+m[0]+'\';var y=window.scrollY;wsRender();window.scrollTo(0,y);">'+m[1]+'</button>';});
    }
    h+='</div>';
    var what=mode==='off'?'휴무':'출근';
    h+='<div class="ws-hs-grid">';
    h+='<div><div class="ws-hs-cap">근무일정 (특근) · '+what+'</div>'+wsHsTable('등급',R.plan.g,R.cms.g,'',R.enr)+'</div>';
    h+='<div><div class="ws-hs-cap">CMS 근태 · '+what+'</div>'+wsHsTable('등급',R.cms.g,R.plan.g,'',R.enr)+'</div>';
    h+='<div><div class="ws-hs-cap">근무일정 (특근) · '+what+'</div>'+wsHsTable('그룹',R.plan.p,R.cms.p,'',R.enr)+'</div>';
    h+='<div><div class="ws-hs-cap">CMS 근태 · '+what+'</div>'+wsHsTable('그룹',R.cms.p,R.plan.p,'',R.enr)+'</div>';
    h+='</div></div>';
    return h;
}
function wsHsPeople(ym){
    if(ym===attendanceMonth)return wsAllPeople();
    var a=wsAttArchive[ym];return a?a.people:[];
}
function wsHsPick(ds){var d=wsHsDays().find(function(x){return x.ds===ds;});if(!d){alert('근태파일이 보관된 달의 날짜만 볼 수 있습니다');wsRender();return;}_wsHsDs=ds;window._wsViewYm=d.ym;_wsHsMode=d.wkDay&&!d.hol?'off':'work';var y=window.scrollY;wsRender();window.scrollTo(0,y);}
function wsHsPickIf(v){if(v)wsHsPick(v);}
function wsHsSetMode(m){_wsHsMode=m;wsRender();}
function wsHsTable(title,t,o,cls,enr){
    var cen=WS_CENTERS_DEFAULT,rows=Object.keys(t),tot={},h='<table class="ws-mgr ws-hs '+cls+'"><thead><tr><th>'+title+'</th>';
    cen.forEach(function(c){h+='<th>'+c+'</th>';tot[c]=0;});h+='<th>합계</th></tr></thead><tbody>';
    if(enr){var es=0;h+='<tr class="ws-hs-enr"><th>재적</th>';cen.forEach(function(c){es+=enr[c].length;h+='<td title="'+wsEsc(enr[c].join(', '))+'">'+enr[c].length+'</td>';});h+='<td>'+es+'</td></tr>';}

    rows.forEach(function(r){
        var s=0;h+='<tr><th>'+r+'</th>';
        cen.forEach(function(c){
            var a=t[r][c],b=o[r][c],n=a.length;s+=n;tot[c]+=n;
            var only=a.filter(function(x){return b.indexOf(x)<0;}),miss=b.filter(function(x){return a.indexOf(x)<0;});
            var diff=only.length||miss.length;
            var tip=diff?(only.length?'이 표에만: '+only.join(', '):'')+(only.length&&miss.length?' / ':'')+(miss.length?'반대 표에만: '+miss.join(', '):''):a.join(', ');
            h+='<td class="'+(diff?'ws-hs-diff':'')+(n?'':' ws-hs-0')+'" title="'+wsEsc(tip)+'">'+n+'</td>';
        });
        h+='<td><b>'+s+'</b></td></tr>';
    });
    var gs=0;h+='<tr class="ws-hs-tot"><th>합계</th>';cen.forEach(function(c){gs+=tot[c];h+='<td>'+tot[c]+'</td>';});
    return h+'<td>'+gs+'</td></tr></tbody></table>';
}
function wsHsWorkers(d){
    var R=wsHsCalc(d,'work'),cen=WS_CENTERS_DEFAULT,raw={},info={};
    wsHsPeople(d.ym).forEach(function(p){raw[wsName(p.name)]=String(p.name||'').trim();});
    wsHistAt(d.ds).forEach(function(p){info[p.name]=p;});
    var out=[];
    ['영어','제2외국어','톡이즈'].forEach(function(g){
        cen.forEach(function(c){
            R.plan.p[g][c].slice().sort(function(a,b){return a.localeCompare(b,'ko');}).forEach(function(nm){
                var p=info[nm]||{},full=raw[nm]||(p.rc?'(R_'+p.rc+')':'')+nm;
                out.push([g,c,full]); // 담당 DB = 영어(근태 '뇌새김영어')·제2외국어·톡이즈
            });
        });
    });
    return out;
}
function wsIsHoliday(ds){return Object.prototype.hasOwnProperty.call(wsHoliExtra,ds)?!!wsHoliExtra[ds]:KR_HOLI_SET.has(ds);}
function wsJoinDs(v){
    if(v===null||v===undefined||v==='')return'';
    var d;
    if(typeof v==='number')d=new Date(Date.UTC(1899,11,30)+v*864e5);
    else d=new Date(v instanceof Date?v.getTime():v);
    if(isNaN(d.getTime()))return'';
    return formatDate(new Date(d.getTime()+12*36e5)); // 엑셀 날짜의 시간대 오차 보정
}
async function wsLoadLibs(){return env.loadStyleXlsx();}
function wsLoadScript(src){return env.loadScript?env.loadScript(src):Promise.reject(new Error('스크립트를 받을 수 없음: '+src));}
function wsMatchNames(text,pool){
    var found=[],amb=[],t=text,ambSeen={};
    // 동명이인(센터 미지정으로 여러 센터에서 찾을 때): 자동 체크하지 않고 알려준다
    var cnt={};pool.forEach(function(pp){cnt[pp.name]=(cnt[pp.name]||0)+1;});
    var sorted=pool.slice().sort(function(a,b){return b.name.length-a.name.length;});
    sorted.forEach(function(pp){
        if(cnt[pp.name]>1){
            if(ambSeen[pp.name])return;
            var ix=t.indexOf(pp.name);
            if(ix>=0&&(ix===0||!/[가-힣]/.test(t.charAt(ix-1)))){ambSeen[pp.name]=1;amb.push(pp.name+'('+pool.filter(function(q){return q.name===pp.name;}).map(function(q){return q.center;}).join('/')+')');t=t.slice(0,ix)+Array(pp.name.length+1).join(' ')+t.slice(ix+pp.name.length);}
            return;
        }
        var cands=[pp.name],base=pp.name.replace(/[A-Za-z]+$/,'');
        if(base!==pp.name&&base.length>=2&&pool.filter(function(q){return q.name.replace(/[A-Za-z]+$/,'')===base;}).length===1)cands.push(base);
        for(var ci=0;ci<cands.length;ci++){
            var nm=cands[ci],from=0,idx;
            while((idx=t.indexOf(nm,from))>=0){if(idx===0||!/[가-힣]/.test(t.charAt(idx-1)))break;from=idx+1;}
            if(idx>=0){found.push(pp);t=t.slice(0,idx)+Array(nm.length+1).join(' ')+t.slice(idx+nm.length);break;}
        }
    });
    var stop=/센터|명단|근무|신청|휴무|휴일|주말|총|입니다|팀$|오전|오후|일본어|중국어|영어|외국어|스페인|프랑스|출근|요일|명$|감사|부탁|드립니다|확인|안녕|토|일$|현황|지원|인원|충청|중부|수도권|서울|매니저|센터장|뇌새김|톡이즈|분배|담당|상무|전무|이사|부장|차장|과장|대리|주임|책임|선임|수석|본부장|팀장|실장|참석|제외|추가|변경|공유|드려요|합니다|있습니다|아래|이상|최종/;
    var bad=t.split(/[\s,，·、\/:;()\[\]*.~\-]+/).map(function(w){return w.replace(/님$/,'');}).filter(function(w){return/^[가-힣]{2,4}[A-Za-z]?$/.test(w)&&!stop.test(w)&&WS_CENTERS_DEFAULT.indexOf(w)<0&&!pool.some(function(pp){return pp.center===w;});});
    return{found:found,bad:bad,amb:amb};
}
function wsMgrHTML(B){
    var off=B.days.filter(function(d){return d.inM&&d.type!=='wk';});
    if(!off.length)return'<p class="ws-sub">이번 달에는 주말·공휴일이 없습니다.</p>';
    var h='<div class="table-wrap" style="margin-bottom:0;"><table class="ws-mgr"><thead><tr><th>구분</th>';
    off.forEach(function(d){var n=B.workCnt[d.ds]||0;h+='<th class="'+(n?'':'ws-off')+'" style="background:#'+(d.fill||'fff')+'">'+d.mon+'/'+d.dom+'('+WS_DOW[d.dow]+')<br><span style="font-weight:500;font-size:0.68rem;">근무 '+(Math.round(n*10)/10)+'명</span></th>';});
    h+='</tr></thead><tbody>';
    WS_MGR_SLOTS.forEach(function(slot){
        h+='<tr><th style="text-align:left;">'+slot.lab+'</th>';
        off.forEach(function(d){var nm=wsMgrName(d.ds,slot);h+='<td><input type="text" value="'+wsEsc(wsMgrLabel(nm,slot.k==='sudo'||slot.k==='jung'))+'" data-ds="'+d.ds+'" data-k="'+slot.k+'" onchange="wsSetMgr(this)"></td>';});
        h+='</tr>';
    });
    return h+'</tbody></table></div>';
}
function wsMgrLabel(name,withCenter){
    if(!name)return'';var e=wsDirGet(name),title=e.title||(withCenter?'매니저':'');
    var c=withCenter&&e.center?e.center+' ':'';
    if(e.self)return c+name;
    return c+name+(title?' '+title+'님':'');
}
function wsMgrName(ds,slot){var e=wsManagers[ds];if(!e||!e[slot.k])return'';var a=e[slot.k];for(var i=0;i<a.length;i++)if(a[i])return a[i];return'';}
function wsMgrSlotKey(g,s){
    if(g.role==='head'||g.role==='dist')return g.role;
    if(g.region)return g.region;
    var c=g.center||wsDirGet(g.name).center;
    if(c)return WS_REGION_JUNG.indexOf(c)>=0?'jung':'sudo';
    return s.region;
}
function wsModelHTML(model){return env.onModel?env.onModel(model):'';}
function wsModelSchedule(B){
    var cols=[{w:5.75},{w:10},{w:8.5},{w:11.125}],rows=[];
    B.M.weeks.forEach(function(w,wi){for(var k=0;k<7;k++)cols.push({w:7,hidden:!w.used});cols.push({w:wi===0?6.375:6.625,hidden:!w.used});});
    cols.push({w:8.5},{w:8.5},{w:8.5},{w:11.5});
    var nC=cols.length;
    // 1행: 범례
    var r1=[{v:0.5,fill:WS_C.half,fmt:'n1'},{v:'연차',fill:WS_C.blue},{v:'대체휴무',fill:WS_C.yellow},{v:'결근',fill:WS_C.red}];
    while(r1.length<nC)r1.push({v:'',bd:'none'});
    rows.push({cells:r1,ht:12});
    // 2행: 헤더
    var h=[wsHdr('센터','hdrL'),wsHdr('성명'),wsHdr('그룹'),wsHdr('휴일근무 횟수','hdrR')];
    B.M.weeks.forEach(function(w,wi){
        w.days.forEach(function(d){h.push(d.inM?wsHdr(d.serial,'hdrM',{fmt:'d',disp:String(d.dom).padStart(2,'0')+'('+WS_DOW[d.dow]+')',hd:(d.dow>=1&&d.dow<=5)?d.ds:''}):wsHdr('','hdrM'));});
        h.push(wsHdr((wi+1)+'주차','hdrR'));
    });
    h.push(wsHdr('평일','hdrL'),wsHdr('토요'),wsHdr('일요'),wsHdr('총근무일','hdrR'));
    wsDateHdrF(h,B,4);
    rows.push({cells:h,ht:12,hdr:true});
    // 3행~: 상담원
    var TC=wsTypeCols(B,4),cT=4+48; // 평일·토요·일요·총근무일 열 (BA~BD)
    B.people.forEach(function(pp){
        var c=[{v:pp.center,bold:true,h:'center'},{v:pp.name,bold:true,fill:WS_C.white},{v:pp.group,bold:true},
            {v:pp.tot.sat+pp.tot.hol,fill:WS_C.dcol,bold:true,color:WS_C.white,fmt:'n1'}];
        B.M.weeks.forEach(function(w){
            var s=0;
            w.days.forEach(function(d){
                var cell=pp.cells[d.ds],fill=WS_KIND_FILL[cell.k]||d.fill;
                if(typeof cell.v==='number')s+=cell.v;
                var sp={v:cell.v,fill:fill,fmt:'n1'};
                if(d.inM&&d.type!=='wk')sp.attrs={ds:d.ds,nm:pp.name};
                if(cell.ov)sp.ov=true;
                c.push(sp);
            });
            c.push({v:s,fill:WS_C.wkG,bold:true,color:WS_C.white,fmt:'n1'});
        });
        c.push({v:pp.tot.wk,bold:true,fmt:'n1'},{v:pp.tot.sat,bold:true,fmt:'n1'},{v:pp.tot.hol,bold:true,fmt:'n1'},{v:pp.tot.wk+pp.tot.sat+pp.tot.hol,bold:true,fmt:'n1'});
        var R=rows.length+1;
        c[3].f=wsCol(cT+1)+R+'+'+wsCol(cT+2)+R; // 휴일근무 횟수 = 토요+일요
        for(var wi=0;wi<6;wi++)c[4+wi*8+7].f='SUM('+wsCol(4+wi*8)+R+':'+wsCol(4+wi*8+6)+R+')';
        c[cT].f=wsSumF(TC.wk,R);c[cT+1].f=wsSumF(TC.sat,R);c[cT+2].f=wsSumF(TC.hol,R);
        c[cT+3].f='SUM('+wsCol(cT)+R+':'+wsCol(cT+2)+R+')';
        rows.push({cells:c,ht:12});
    });
    return{name:'근무일정',cols:cols,rows:rows,autofilter:'A2:'+XLSX.utils.encode_col(nC-1)+(rows.length),stickyCols:4};
}
function wsModelSummary(B){
    var cols=[{w:8.375}],rows=[];
    B.M.weeks.forEach(function(w,wi){for(var k=0;k<7;k++)cols.push({w:wi===0?6:5.75,hidden:!w.used});cols.push({w:5.375,hidden:!w.used});});
    cols.push({w:7.5},{w:7.5},{w:7.5},{w:7.5});
    var nC=cols.length;
    function blank(n){var a=[];for(var i=0;i<n;i++)a.push({v:'',bd:'none'});return a;}
    // kind: grp(일반) | tot(계, 파랑) | blk(센터 블록 계, 노랑)
    function countRow(label,S,kind,o){
        o=o||{};
        var fillAll=kind==='tot'?WS_C.total:kind==='blk'?WS_C.yellow:'';
        var c=[{v:label,bold:true,h:'center',fill:kind==='tot'?WS_C.total:''}];
        B.M.weeks.forEach(function(w,wi){
            w.days.forEach(function(d){c.push({v:S.days[d.ds],bold:true,fmt:'n0',fill:fillAll||d.fill});});
            c.push(kind==='blk'?{v:S.weeks[wi],bold:true,fmt:'n0',fill:WS_C.yellow,color:WS_C.red}:{v:S.weeks[wi],bold:true,fmt:'n0',fill:WS_C.wkS,color:WS_C.white});
        });
        var sf=fillAll||WS_C.green;
        c.push({v:S.wk,bold:true,fmt:'n0',fill:sf,h:''},{v:S.sat,bold:true,fmt:'n0',fill:sf,h:''},{v:S.hol,bold:true,fmt:'n0',fill:sf,h:''},{v:S.wk+S.sat+S.hol,bold:true,fmt:'n0',fill:fillAll||WS_C.yellow,h:''});
        // 수식: 일자 칸(o.fx: 근무일정 참조 / o.sum: 위 행들 합계), 주차 = 주 합계, 평일·토요·휴일 = 그 달 날짜 유형별 합계
        var R=rows.length+1;
        B.M.weeks.forEach(function(w,wi){
            w.days.forEach(function(d,k){
                var ci=1+wi*8+k,sc=wsCol(4+wi*8+k),col=wsCol(ci);
                if(o.fx)c[ci].f=o.fx(sc);
                else if(o.sum)c[ci].f='SUM('+col+o.sum[0]+':'+col+o.sum[1]+')';
            });
            c[1+wi*8+7].f='SUM('+wsCol(1+wi*8)+R+':'+wsCol(1+wi*8+6)+R+')';
        });
        if(o.fx||o.sum){
            c[sT].f=wsSumF(TC.wk,R);c[sT+1].f=wsSumF(TC.sat,R);c[sT+2].f=wsSumF(TC.hol,R);
            c[sT+3].f='SUM('+wsCol(sT)+R+':'+wsCol(sT+2)+R+')';
        }
        return{cells:c,ht:o.ht||15,hidden:!!o.hidden};
    }
    // 근무일정 시트 참조 범위
    var TC=wsTypeCols(B,1),sT=1+48,LR=Math.max(3,2+B.people.length);
    function rg(col){return'근무일정!'+col+'$3:'+col+'$'+LR;}
    var RA='근무일정!$A$3:$A$'+LR,RC='근무일정!$C$3:$C$'+LR;
    function fxGrp(g){return function(sc){return'COUNTIFS('+RC+',"'+g+'",'+rg(sc)+',"1")';};}
    function fxCen(cn){return function(sc){return'SUMIF('+RA+',"'+cn+'",'+rg(sc)+')';};}
    function fxBlk(cn,g){return function(sc){return'COUNTIFS('+RA+',"'+cn+'",'+RC+',"'+g+'",'+rg(sc)+',"1")';};}
    var zero=function(){return 0;};
    rows.push({cells:blank(nC)});
    var h=[wsHdr('그룹별','hdrL')];
    B.M.weeks.forEach(function(w,wi){
        w.days.forEach(function(d){h.push(d.inM?wsHdr(d.serial,'hdrM',{fmt:'d',disp:String(d.dom).padStart(2,'0')+'('+WS_DOW[d.dow]+')',hd:(d.dow>=1&&d.dow<=5)?d.ds:''}):wsHdr('','hdrM'));});
        h.push(wsHdr((wi+1)+'주차','hdrR'));
    });
    h.push(wsHdr('평일','hdrL'),wsHdr('토요'),wsHdr('휴일'),wsHdr('총근무','hdrR'));
    wsDateHdrF(h,B,1);
    rows.push({cells:h,ht:17.25,hdr:true});
    // 그룹별 (온전한 1.0 근무만 카운트 — 원본 COUNTIFS "1")
    function grpList(g){return B.people.filter(function(pp){return pp.group===g;});}
    var eng=grpList('영어'),sec=grpList('제2외국어'),tk=grpList('톡이즈');
    rows.push(countRow('영어',wsSumRow(B,function(d){return wsCountOne(eng,d.ds);}),'grp',{fx:fxGrp('영어')}));
    rows.push(countRow('E',wsSumRow(B,zero),'grp',{hidden:true,fx:fxGrp('e')}));
    rows.push(countRow('N',wsSumRow(B,zero),'grp',{hidden:true,fx:fxGrp('N')}));
    rows.push(countRow('제2외국어',wsSumRow(B,function(d){return wsCountOne(sec,d.ds);}),'grp',{fx:fxGrp('제2외국어')}));
    if(tk.length)rows.push(countRow('톡이즈',wsSumRow(B,function(d){return wsCountOne(tk,d.ds);}),'grp',{fx:fxGrp('톡이즈')}));
    rows.push({cells:blank(nC),ht:5.1});
    // 센터별 (반차 0.5 포함 합계 — 원본 SUMIF)
    var centerS=B.centers.map(function(c){var l=B.people.filter(function(pp){return pp.center===c;});return wsSumRow(B,function(d){return wsSumNum(l,d.ds);});});
    var cen0=rows.length+1;
    centerS.forEach(function(S,i){rows.push(countRow(B.centers[i],S,'grp',{fx:fxCen(B.centers[i])}));});
    rows.push(countRow('계',wsSumRow(B,function(d){var n=0;centerS.forEach(function(S){n+=S.days[d.ds];});return n;}),'tot',centerS.length?{sum:[cen0,cen0+centerS.length-1]}:{}));
    rows.push({cells:blank(nC),ht:5.1});
    // 휴일 담당 매니저 / 센터장
    var mon1In=B.M.weeks[0].days[0].inM;
    WS_MGR_SLOTS.forEach(function(slot){
        var aLabel=slot.a||'';if(slot.b&&mon1In)aLabel=(aLabel?aLabel+' ':'')+slot.b;
        var c=[{v:aLabel,bold:true,h:'center'}];
        B.M.weeks.forEach(function(w,wi){
            w.days.forEach(function(d,di){
                if(wi===0&&di===0&&slot.b&&!mon1In){c.push({v:slot.b,bold:true});return;}
                if(d.inM&&d.type!=='wk')c.push({v:wsMgrName(d.ds,slot),bold:true,fill:d.fill});
                else c.push({v:'',bold:true,fill:d.type==='wk'?'':d.fill});
            });
            c.push({v:'',bold:true});
        });
        c.push({v:'',bold:true},{v:'',bold:true},{v:'',bold:true},{v:'',bold:true});
        rows.push({cells:c,ht:12});
    });
    rows.push({cells:blank(nC),ht:12});
    // 센터 블록
    B.centers.forEach(function(cn){
        var l=B.people.filter(function(pp){return pp.center===cn;});
        // 센터 안 그룹(영어/제2외국어/톡이즈)을 인원 많은 순으로 한 행씩
        var gs=['영어','제2외국어','톡이즈'].map(function(g){return{g:g,l:l.filter(function(pp){return pp.group===g;})};}).filter(function(x){return x.l.length;});
        gs.sort(function(a,b){return b.l.length-a.l.length;});
        var prim=gs.length?gs[0].g:'영어';
        var t=blank(nC);t[0]={v:cn,bold:true,sz:11,bd:'none',h:''};
        rows.push({cells:t,ht:12});
        var b0=rows.length+1,parts=[];
        gs.forEach(function(x){var S=wsSumRow(B,function(d){return wsCountOne(x.l,d.ds);});parts.push(S);rows.push(countRow(x.g,S,'grp',{ht:12,fx:fxBlk(cn,x.g)}));});
        (WS_SUBS_BY_CENTER[cn]||WS_SUBS[prim]||[]).forEach(function(sg){rows.push(countRow(sg,wsSumRow(B,zero),'grp',{ht:12,hidden:true,fx:fxBlk(cn,sg)}));});
        var blk=countRow('계',wsSumRow(B,function(d){var n=0;parts.forEach(function(S){n+=S.days[d.ds];});return n;}),'blk',{ht:12,sum:[b0,rows.length]});
        blk.cells[0].fill='';
        rows.push(blk);
        rows.push({cells:blank(nC),ht:12});
    });
    return{name:'종합현황',cols:cols,rows:rows,stickyCols:1};
}
function wsMonth(){
    if(!attendanceMonth||!attendanceData.length)return null;
    var VY=wsViewYm(),y=+VY.slice(0,4),m=+VY.slice(5,7);
    var first=new Date(y,m-1,1),off=(first.getDay()+6)%7,weeks=[];
    for(var w=0;w<6;w++){
        var days=[];
        for(var k=0;k<7;k++){
            var dt=new Date(y,m-1,1-off+w*7+k),ds=formatDate(dt),dow=dt.getDay(),hol=wsIsHoliday(ds);
            days.push({ds:ds,dom:dt.getDate(),mon:dt.getMonth()+1,dow:dow,inM:dt.getMonth()===m-1,hol:hol,
                type:dow===6?'sat':dow===0?'sun':(hol?'hol':'wk'),serial:wsSerial(dt)});
        }
        weeks.push({days:days,used:days.some(function(d){return d.inM;})});
    }
    return{y:y,m:m,weeks:weeks,fileDate:wsViewFileDate()};
}
function wsName(n){return String(n||'').replace(/^\s*\([^)]*\)\s*/,'').trim();}
function wsOpenDir(){var w=document.getElementById('wsDirBox');if(!w)return;w.style.display=w.style.display==='none'?'':'none';}
function wsOvListHTML(B){
    var rows=[],dl=function(ds){var d=new Date(ds+'T00:00:00');return(d.getMonth()+1)+'/'+d.getDate()+'('+WS_DOW[d.getDay()]+')';};
    Object.keys(wsOverrides).filter(function(ds){return ds.slice(0,7)===attendanceMonth;}).sort().forEach(function(ds){
        var dom=+ds.slice(8,10);
        Object.keys(wsOverrides[ds]).forEach(function(nm){
            var pp=B.people.find(function(x){return x.name===nm;});
            var orig=pp?wsParseVal(pp.raw.daily?pp.raw.daily[dom]:''):null;
            var raw=pp&&pp.raw.daily?String(pp.raw.daily[dom]||'').trim():'';
            rows.push({ds:ds,nm:nm,pp:pp,raw:raw,orig:orig,val:wsOverrides[ds][nm]});
        });
    });
    var h='<div class="ws-card"><h3>수동 변경 목록 ('+rows.length+'건)</h3><p class="ws-sub">붙여넣기·근무일정 칸 클릭으로 바꾼 내역입니다 (근무일정에서 보라색 테두리 칸) · [되돌리기]를 누르면 근태파일 값으로 돌아갑니다</p>';
    h+='<div class="table-wrap" style="margin-bottom:0;"><table class="ws-mgr"><thead><tr><th>날짜</th><th>센터</th><th>성명</th><th>그룹</th><th>근태파일 값</th><th>변경 후</th><th></th></tr></thead><tbody>';
    rows.forEach(function(r){
        var same=r.orig&&((r.val===1&&r.orig.v===1)||(r.val!==1&&r.orig.v===''));
        h+='<tr><td>'+dl(r.ds)+'</td><td>'+wsEsc(r.pp?r.pp.center:'')+'</td><td>'+wsEsc(r.nm)+'</td><td>'+wsEsc(r.pp?r.pp.group:'')+'</td>';
        h+='<td>'+(r.pp?wsEsc(r.raw||'(빈칸)'):'<span style="color:var(--slate-light);">명단에 없음</span>')+'</td>';
        h+='<td style="color:#7c3aed;font-weight:600;">'+(r.val===1?'출근':'출근 해제')+(same?' <span style="color:var(--slate-light);font-weight:400;">(파일과 같음)</span>':'')+'</td>';
        h+='<td><button class="btn" style="background:#eee;color:#333;font-size:0.72rem;padding:2px 8px;" data-ds="'+r.ds+'" data-nm="'+wsEsc(r.nm)+'" onclick="wsUndoOverride(this.dataset.ds,this.dataset.nm)">되돌리기</button></td></tr>';
    });
    return h+'</tbody></table></div></div>';
}
function wsParseMgrChunk(chunk){
    var o={name:'',title:'',center:''},cens=WS_CENTERS_DEFAULT.concat(wsEligibleCenters());
    String(chunk||'').replace(/님/g,' ').split(/[\s()]+/).forEach(function(w){
        if(!w)return;
        if(cens.indexOf(w)>=0){o.center=w;return;}
        if(WS_TITLES.indexOf(w)>=0){if(!o.title)o.title=w;return;}
        for(var i=0;i<WS_TITLES.length;i++){var t=WS_TITLES[i];if(w.length>t.length+1&&w.slice(-t.length)===t&&/^[가-힣]{2,4}$/.test(w.slice(0,-t.length))){if(!o.name)o.name=w.slice(0,-t.length);if(!o.title)o.title=t;return;}}
        if(!o.name&&/^[가-힣]{2,4}[A-Za-z]?$/.test(w))o.name=w;
    });
    return o.name?o:null;
}
function wsParsePaste(text){
    var B=wsBuild();if(!B)return{err:'근태 파일이 아직 없습니다.'};
    var re=/(\d{1,2})\s*월\s*(\d{1,2})\s*일|(\d{1,2})\s*\/\s*(\d{1,2})(?![\d:])/g,m,marks=[];
    while((m=re.exec(text))){var mo=+(m[1]||m[3]),dd=+(m[2]||m[4]);if(mo>=1&&mo<=12&&dd>=1&&dd<=31)marks.push({i:m.index,end:re.lastIndex,mo:mo,dd:dd});}
    if(!marks.length)return{err:'날짜를 찾지 못했습니다. "10월 31일" 또는 "10/31" 형식이 필요합니다.'};
    // 한 줄에 날짜가 여러 개면 첫 날짜만 구간 시작으로 사용
    var lineStart=function(i){return text.lastIndexOf('\n',i-1)+1;};
    marks=marks.filter(function(mk,j){return j===0||lineStart(mk.i)!==lineStart(marks[j-1].i);});
    var segs=[];
    marks.forEach(function(mk,j){
        var y=B.M.y;if(B.M.m===12&&mk.mo===1)y++;if(B.M.m===1&&mk.mo===12)y--;
        var ds=y+'-'+String(mk.mo).padStart(2,'0')+'-'+String(mk.dd).padStart(2,'0');
        var st=j===0?0:lineStart(mk.i),en=j+1<marks.length?lineStart(marks[j+1].i):text.length;
        var body=text.slice(st,en).replace(re,' ');
        var cen=wsFindCenters(body,B.centers);
        var mg=wsExtractMgrs(body);body=mg.rest;
        var pool=cen.length?B.people.filter(function(pp){return cen.indexOf(pp.center)>=0;}):B.people;
        var r=wsMatchNames(body,pool);
        var prev=segs.find(function(s){return s.ds===ds&&s.cen.join()===cen.join();});
        if(prev){r.found.forEach(function(pp){if(prev.found.indexOf(pp)<0)prev.found.push(pp);});prev.bad=prev.bad.concat(r.bad);prev.amb=prev.amb.concat(r.amb);prev.mgrs=prev.mgrs.concat(mg.list);}
        else segs.push({ds:ds,cen:cen,pool:pool,found:r.found,bad:r.bad,amb:r.amb,mgrs:mg.list});
    });
    // 매니저 칸(수도권/중부): 센터 → 없으면 찾은 사람들의 센터로 판단
    segs.forEach(function(s){
        var cs=s.cen.length?s.cen:s.found.map(function(pp){return pp.center;});
        var jung=cs.filter(function(c){return WS_REGION_JUNG.indexOf(c)>=0;}).length,sudo=cs.length-jung;
        s.region=jung>sudo?'jung':'sudo';
    });
    return{segs:segs,B:B};
}
function wsParseVal(raw){
    if(raw===null||raw===undefined)return{v:'',k:''};
    if(typeof raw==='number')return{v:raw,k:raw===0.5?'half':''};
    var s=String(raw).trim();
    if(!s||s==='-')return{v:'',k:''};
    if(/^\d+(\.\d+)?$/.test(s)){var n=parseFloat(s);return{v:n,k:n===0.5?'half':''};}
    if(/반차/.test(s))return{v:0.5,k:'half'};
    if(/(오전|오후)\s*결근/.test(s))return{v:0.5,k:'halfAbs'};
    if(/결근|퇴사/.test(s))return{v:s,k:'red'};
    if(/대체\s*휴무/.test(s))return{v:s,k:'yellow'};
    for(var i=0;i<WS_BLUE.length;i++)if(s.indexOf(WS_BLUE[i])>=0)return{v:s,k:'blue'};
    if(/톡이즈/.test(s))return{v:s,k:'purple'};
    if(/출근|지각|조퇴/.test(s))return{v:1,k:''}; // 지각 10분·20분·20분 초과, 조퇴도 출근 1.0
    return{v:s,k:''};
}
function wsPasteMode(){var e=document.getElementById('wsPasteMode');return e&&e.value?e.value:'add';}
function wsPersist(key,val){idbPut(key,val);}
function wsPreviewPaste(){
    var el=document.getElementById('wsPastePreview'),txt=document.getElementById('wsPasteText').value;
    if(!txt.trim()){el.innerHTML='';_wsPasteSegs=[];return;}
    var r=wsParsePaste(txt);
    if(r.err){el.innerHTML='<p style="color:var(--red);">'+r.err+'</p>';_wsPasteSegs=[];return;}
    _wsPasteSegs=r.segs;
    var mode=wsPasteMode(),modeTxt={add:'출근 체크',replace:'명단으로 교체',remove:'출근 삭제'}[mode];
    var h='';
    r.segs.forEach(function(s){
        var d=new Date(s.ds+'T00:00:00'),inM=s.ds.slice(0,7)===wsViewYm();
        h+='<div class="ws-pv-seg"><div class="ws-pv-h">'+(d.getMonth()+1)+'/'+d.getDate()+'('+WS_DOW[d.getDay()]+') · '+(s.cen.length?s.cen.join(', ')+'센터':'센터 미지정(전체에서 검색)')+' · '+modeTxt+' '+s.found.length+'명</div>';
        if(!inM)h+='<div style="color:var(--red);">⚠ 보고 있는 달('+wsViewYm()+')과 다른 날짜입니다. 저장은 되지만 그 달을 볼 때 반영됩니다(그 달 근태파일이 있어야 함).</div>';
        h+=s.found.map(function(pp){return'<span class="ws-pv-name">'+wsEsc(pp.name)+(s.cen.length?'':' <small>'+wsEsc(pp.center)+'</small>')+'</span>';}).join('');
        if(mode==='replace'&&s.cen.length){
            var off=s.pool.filter(function(pp){return s.found.indexOf(pp)<0&&pp.cells[s.ds]&&pp.cells[s.ds].v===1;});
            if(off.length)h+='<div style="margin-top:3px;color:var(--slate);">해제: '+off.map(function(pp){return wsEsc(pp.name);}).join(', ')+'</div>';
        }
        if(s.mgrs.length)h+='<div style="margin-top:3px;color:#1d4ed8;">담당 '+(mode==='remove'?'삭제':'입력')+': '+s.mgrs.map(function(g){return wsEsc(g.name+(g.title?' '+g.title:''))+' <small>('+({head:'센터장',dist:'분배 담당자',sudo:'수도권 매니저',jung:'중부 매니저'}[wsMgrSlotKey(g,s)])+')</small>';}).join(', ')+'</div>';
        if(s.amb.length)h+='<div style="margin-top:3px;color:#b45309;">⚠ 동명이인이라 체크하지 않음 (센터명을 넣어 다시 붙여넣기): '+s.amb.map(wsEsc).join(', ')+'</div>';
        if(s.bad.length)h+='<div style="margin-top:3px;">명단에서 못 찾은 이름:'+s.bad.map(function(w){return'<span class="ws-pv-name ws-pv-bad">'+wsEsc(w)+'</span>';}).join('')+'</div>';
        h+='</div>';
    });
    el.innerHTML=h;
}
function wsRC(name){var m=String(name||'').match(/^\s*\(\s*R_([^)]+?)\s*\)/);return m?m[1].trim():'';}
function wsRememberMgr(o){
    if(!o||!o.name||(!o.title&&!o.center))return;
    var e=Object.assign({},wsMgrDir[o.name]||{});delete e.removed;
    if(o.title)e.title=o.title;if(o.center)e.center=o.center;
    wsMgrDir[o.name]=e;wsPersist('wsMgrDir',wsMgrDir);
}
function wsRender(){
    var root=document.getElementById('wsRoot');if(!root)return;
    var tab=document.getElementById('tab-workstatus');
    if(!tab||!tab.classList.contains('active')){_wsLast=null;return;}
    var B=wsBuild();
    if(B)wsArchiveCurrent();
    if(!B){root.innerHTML='<div class="empty-state" style="display:block;"><div style="font-size:3rem;">&#128197;</div><p>우측 상단 [데이터 업로드] → <b>근태보고</b> 파일을 올리면 종합현황·근무일정이 표시됩니다</p></div>';return;}
    var ovCnt=0;Object.keys(wsOverrides).forEach(function(ds){if(ds.slice(0,7)===wsViewYm())ovCnt+=Object.keys(wsOverrides[ds]).length;});
    var elig=wsEligibleCenters(),act=B.centers;
    var h='<div class="ws-bar"><div class="ws-meta">'+wsViewSelHTML(B)+' 근무현황 · 근태파일 <b>'+wsEsc(wsViewFile())+'</b> · 대상 '+B.people.length+'명'+wsRetiredNote(B)+(ovCnt?' · <a href="javascript:void(0)" onclick="wsToggleOvList()" style="color:#7c3aed;font-weight:600;text-decoration:underline;">수동 변경 '+ovCnt+'건 '+(_wsOvOpen?'▲':'▼')+'</a>':'')+'</div>';
    h+='<div class="ws-btns"><button class="btn" style="background:#ede9fe;color:#5b21b6;" onclick="wsOpenPaste()">휴일근무 명단 붙여넣기</button>';
    if(ovCnt)h+='<button class="btn" style="background:#eee;color:#333;" onclick="wsClearOverrides()">수동 변경 초기화</button>';
    h+='<button class="btn btn-primary" onclick="wsDownloadExcel()">엑셀 다운로드</button></div></div>';
    if(ovCnt&&_wsOvOpen)h+=wsOvListHTML(B);
    h+='<div class="ws-card"><div class="ws-centers"><b style="color:var(--navy);">대상 센터</b>';
    elig.forEach(function(c){h+='<label><input type="checkbox" '+(act.indexOf(c)>=0?'checked':'')+' onchange="wsToggleCenter(\''+wsEsc(c)+'\',this.checked)"> '+wsEsc(c)+'</label>';});
    h+='<span style="color:var(--slate-light);">근태파일의 영어·제2외국어 인원 중 선택한 센터만 집계합니다</span></div></div>';
    var cand=wsHoliCandidates(B),man=Object.keys(wsHoliExtra).filter(function(ds){return ds.slice(0,7)===wsViewYm();}).sort();
    var dl=function(ds){var d=new Date(ds+'T00:00:00');return(d.getMonth()+1)+'/'+d.getDate()+'('+WS_DOW[d.getDay()]+')';};
    if(cand.length)h+='<div class="ws-holi"><b>⚠ 평일인데 출근자가 거의 없는 날이 있습니다.</b> 임시공휴일·대체공휴일이면 휴일로 지정하세요:'+cand.map(function(d){return'<button onclick="wsToggleHoliday(\''+d.ds+'\')">'+dl(d.ds)+' 근무 '+(Math.round((B.workCnt[d.ds]||0)*10)/10)+'명 → 휴일 지정</button>';}).join('')+'</div>';
    h+='<p class="ws-sub" style="margin:-4px 0 10px;">평일 공휴일은 공휴일 목록(대체공휴일 포함)으로 자동 판단합니다. 목록에 없는 임시공휴일·회사 휴무는 <b>표의 날짜 칸을 클릭</b>해 휴일로 지정/해제하세요.'+(man.length?' · 수동 지정: '+man.map(function(ds){return'<b>'+dl(ds)+' '+(wsHoliExtra[ds]?'휴일':'평일')+'</b>';}).join(', '):'')+'</p>';
    h+='<div class="ws-card"><h3>휴일 담당자</h3><p class="ws-sub">토·일·공휴일별로 입력하면 종합현황·엑셀·보고 문구에 표시됩니다 (입력 즉시 저장) · <b>"강동 강지연 매니저", "이영주 상무"</b>처럼 센터·직급을 한 번 같이 쓰면 기억해서 다음부터는 이름만 써도 됩니다</p>'+wsMgrHTML(B)+'<div style="margin-top:8px;"><button class="btn" style="background:#eef2ff;color:#3730a3;font-size:0.76rem;padding:4px 10px;" onclick="wsOpenDir()">담당자 명부 (직급) 보기·수정</button></div><div id="wsDirBox" style="display:none;margin-top:8px;"><p class="ws-sub">한 줄에 한 명: <b>이름 직급 [센터] [본인]</b> · 예) 김태연 책임 / 이영주 상무 / 정보빈 사원 본인 · 직급이 바뀌면 여기서 고치고 [저장] (동기화됨). 매니저 칸에서 직급이 없으면 \'매니저\'로 표시, 센터는 근태파일에서 자동으로 찾습니다</p><textarea id="wsDirText" rows="8" style="width:100%;max-width:420px;padding:8px;border:1px solid var(--gray-300);border-radius:8px;font-size:0.8rem;font-family:inherit;">'+wsEsc(wsDirLines())+'</textarea><div><button class="btn btn-primary" style="font-size:0.78rem;padding:4px 12px;" onclick="wsSaveDir()">저장</button></div></div></div>';
    h+=wsReportHTML(B);
    h+=wsHsHTML();
    h+='<div class="ws-card"><h3>종합현황</h3><p class="ws-sub">그룹별·센터 블록은 1.0 근무만, 센터별 합계는 반차(0.5) 포함 · 평일 공휴일은 휴일로 집계</p><div class="ws-scroll">'+wsModelHTML(wsModelSummary(B))+'</div></div>';
    h+='<div class="ws-card"><h3>근무일정</h3><p class="ws-sub">토·일·공휴일 칸을 클릭하면 출근(1.0) ↔ 해제를 바꿀 수 있습니다 (보라 테두리 = 수동 변경)</p>';
    h+='<div class="ws-legend"><span><i style="background:#'+WS_C.half+'"></i>반차 0.5</span><span><i style="background:#'+WS_C.halfAbs+'"></i>오전/오후 결근 0.5</span><span><i style="background:#'+WS_C.blue+'"></i>연차·휴가·경조·공가·장기공석</span><span><i style="background:#'+WS_C.yellow+'"></i>대체휴무</span><span><i style="background:#'+WS_C.red+'"></i>결근·퇴사</span><span><i style="background:#'+WS_C.sat+'"></i>토요일</span><span><i style="background:#'+WS_C.hol+'"></i>평일 공휴일</span><span><i style="background:#'+WS_C.gray+'"></i>휴무</span></div>';
    h+='<div class="ws-scroll" id="wsSchedWrap">'+wsModelHTML(wsModelSchedule(B))+'</div></div>';
    root.innerHTML=h;
    _wsLast=B;
}
function wsReportDays(B){return B.days.filter(function(d){return d.inM&&d.type!=='wk';});}
function wsReportDefault(B){
    var off=wsReportDays(B);if(!off.length)return'';
    var fd=B.M.fileDate||'',has=function(d){return B.workCnt[d.ds]>0;};
    var up=off.filter(function(d){return d.ds>fd&&has(d);});if(up.length)return up[0].ds;
    var w=off.filter(has);if(w.length)return w[w.length-1].ds;
    var nx=off.filter(function(d){return d.ds>fd;});return(nx.length?nx[0]:off[off.length-1]).ds;
}
function wsReportHTML(B){
    var off=wsReportDays(B);if(!off.length)return'';
    if(!_wsReportDs||!off.some(function(d){return d.ds===_wsReportDs;}))_wsReportDs=wsReportDefault(B);
    var h='<div class="ws-card"><h3>주말근무 보고 문구</h3><p class="ws-sub">근무일정(출근 체크)과 휴일 담당자 입력으로 자동 생성됩니다 · 반차(0.5) 근무도 1명으로 셉니다</p>';
    h+='<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:6px;"><select onchange="_wsReportDs=this.value;var y=window.scrollY;wsRender();window.scrollTo(0,y);" style="padding:4px 8px;border:1px solid var(--gray-300);border-radius:6px;">';
    off.forEach(function(d){h+='<option value="'+d.ds+'"'+(d.ds===_wsReportDs?' selected':'')+'>'+d.mon+'/'+d.dom+'('+WS_DOW[d.dow]+') · 근무 '+(Math.round((B.workCnt[d.ds]||0)*10)/10)+'명</option>';});
    h+='</select><button class="btn btn-primary" onclick="wsCopyReport()">문구 복사</button><span id="wsReportMsg" style="font-size:0.75rem;color:var(--green);"></span></div>';
    h+='<textarea id="wsReportText" rows="11" readonly style="width:100%;max-width:520px;padding:10px;border:1px solid var(--gray-300);border-radius:8px;font-size:0.82rem;font-family:inherit;">'+wsEsc(wsReportText(B,_wsReportDs))+'</textarea></div>';
    return h;
}
function wsReportSetDs(v){_wsReportDs=v;wsRender();}
function wsReportText(B,ds){
    var d=B.days.find(function(x){return x.ds===ds;});if(!d)return'';
    var lab={'영어':'뇌새김 영어','제2외국어':'제2외국어','톡이즈':'톡이즈'},tot=0,lines=[];
    ['영어','제2외국어','톡이즈'].forEach(function(g){
        var l=B.people.filter(function(pp){return pp.group===g;});if(!l.length)return;
        var n=l.filter(function(pp){var v=pp.cells[ds]&&pp.cells[ds].v;return typeof v==='number'&&v>0;}).length;
        tot+=n;lines.push('# '+lab[g]+' '+n+'명');
    });
    var nm=function(k){return wsMgrName(ds,{k:k});};
    var t='['+d.mon+'/'+d.dom+'('+WS_DOW[d.dow]+') 휴일근무 신청인원]\n'+lines.join('\n')+'\n\n총 '+tot+'명\n\n';
    t+='센터장 : '+wsMgrLabel(nm('head'))+'\n';
    t+='분배 담당자 : '+wsMgrLabel(nm('dist'))+'\n';
    t+='수도권 매니저 : '+wsMgrLabel(nm('sudo'),true)+'\n';
    t+='충청권 매니저 : '+wsMgrLabel(nm('jung'),true);
    return t;
}
function wsRetiredNote(B){
    var rt=B.people.filter(function(pp){return pp.retired;});
    if(!rt.length)return'';
    return' · <span style="color:#dc2626;" title="'+wsEsc(rt.map(function(pp){return pp.name+'('+pp.center+')';}).join(', '))+'">새 파일에서 빠진 인원 '+rt.length+'명 (명단 유지, 이후 퇴사 처리)</span>';
}
function wsRosterKey(p){return String(p.center||'').trim()+'|'+wsName(p.name);}
function wsSaveDir(){
    var el=document.getElementById('wsDirText');if(!el)return;
    var next={},seen={};
    el.value.split('\n').forEach(function(line){
        var self=/본인|님\s*생략|님\s*빼/.test(line);
        var o=wsParseMgrChunk(line.replace(/본인|님\s*생략|님\s*빼기?/g,' '));if(!o)return;
        seen[o.name]=1;next[o.name]={title:o.title||'',center:o.center||''};if(self)next[o.name].self=true;
        if(!o.center)delete next[o.name].center;
    });
    Object.keys(WS_MGR_DIR_DEFAULT).forEach(function(n){if(!seen[n])next[n]={removed:true};});
    wsMgrDir=next;wsPersist('wsMgrDir',wsMgrDir);
    var y=window.scrollY;wsRender();window.scrollTo(0,y);
}
function wsSerial(dt){return Math.round((Date.UTC(dt.getFullYear(),dt.getMonth(),dt.getDate())-Date.UTC(1899,11,30))/86400000);}
function wsSetMgr(el){
    var ds=el.dataset.ds,k=el.dataset.k,o=wsParseMgrChunk(el.value.trim());
    if(!wsManagers[ds])wsManagers[ds]={};
    wsManagers[ds][k]=[o?o.name:''];
    if(o)wsRememberMgr(o);
    wsPersist('wsManagers',wsManagers);
    var y=window.scrollY;wsRender();window.scrollTo(0,y);
}
function wsSetOverride(ds,name,val){
    if(!wsOverrides[ds])wsOverrides[ds]={};
    wsOverrides[ds][name]=val;
}
function wsSetViewMonth(v){window._wsViewYm=v||'';var ym=wsViewYm();if(String(_wsHsDs).slice(0,7)!==ym){var hd=wsHsDays().filter(function(d){return d.ym===ym&&d.hol;});_wsHsDs=ym===attendanceMonth||!hd.length?'':hd[hd.length-1].ds;}wsRender();}
function wsSumF(idxs,R){
    if(!idxs.length)return'0';
    idxs=idxs.slice().sort(function(a,b){return a-b;});
    var parts=[],s=idxs[0],p=idxs[0];
    for(var i=1;i<=idxs.length;i++){
        if(i<idxs.length&&idxs[i]===p+1){p=idxs[i];continue;}
        parts.push(s===p?wsCol(s)+R:wsCol(s)+R+':'+wsCol(p)+R);
        if(i<idxs.length){s=p=idxs[i];}
    }
    return'SUM('+parts.join(',')+')';
}
function wsSumNum(list,ds){var n=0;list.forEach(function(pp){var v=pp.cells[ds].v;if(typeof v==='number')n+=v;});return n;}
function wsSumRow(B,valFn){
    var out={days:{},weeks:[],wk:0,sat:0,hol:0};
    B.M.weeks.forEach(function(w){
        var s=0;
        w.days.forEach(function(d){
            var v=d.inM?(valFn(d)||0):0;out.days[d.ds]=v;s+=v;
            if(!d.inM)return;
            if(d.type==='wk')out.wk+=v;else if(d.type==='sat')out.sat+=v;else out.hol+=v;
        });
        out.weeks.push(s);
    });
    return out;
}
function wsToSheet(XS,model){
    var ws={},R=model.rows.length,nC=model.cols.length;
    model.rows.forEach(function(row,r){
        for(var c=0;c<nC;c++){
            var sp=row.cells[c];if(!sp)continue;
            if((sp.v===''||sp.v==null)&&sp.bd==='none'&&!sp.fill)continue;
            var cell=typeof sp.v==='number'?{t:'n',v:sp.v}:{t:'s',v:sp.v==null?'':String(sp.v)};
            if(sp.f)cell.f=sp.f;
            cell.s=wsXStyle(sp);if(cell.s.numFmt)cell.z=cell.s.numFmt;
            ws[XS.utils.encode_cell({r:r,c:c})]=cell;
        }
    });
    ws['!ref']=XS.utils.encode_range({s:{r:0,c:0},e:{r:R-1,c:nC-1}});
    ws['!cols']=model.cols.map(function(c){var o={wch:Math.max(1,c.w-0.63)};if(c.hidden)o.hidden=true;return o;});
    ws['!rows']=model.rows.map(function(r){var o={};if(r.ht)o.hpt=r.ht;if(r.hidden)o.hidden=true;return o;});
    if(model.autofilter)ws['!autofilter']={ref:model.autofilter};
    return ws;
}
function wsToggleCenter(c,on){
    var cur=wsActiveCenters().slice();
    if(on&&cur.indexOf(c)<0)cur.push(c);
    if(!on)cur=cur.filter(function(x){return x!==c;});
    var order=WS_CENTERS_DEFAULT.concat(wsEligibleCenters());
    cur.sort(function(a,b){return order.indexOf(a)-order.indexOf(b);});
    wsCenters=cur;wsPersist('wsCenters',wsCenters);wsRender();
}
function wsToggleHoliday(ds){
    var d=new Date(ds+'T00:00:00'),dow=d.getDay();if(dow===0||dow===6)return;
    var now=wsIsHoliday(ds),lab=(d.getMonth()+1)+'/'+d.getDate()+'('+WS_DOW[dow]+')';
    if(!confirm(lab+'을(를) '+(now?'평일로 되돌릴까요?':'휴일(공휴일)로 지정할까요?\n평일 합계가 아니라 휴일 합계로 집계되고, 휴일 담당 입력·붙여넣기 대상이 됩니다.')))return;
    var def=KR_HOLI_SET.has(ds);
    if(!now===def)delete wsHoliExtra[ds];else wsHoliExtra[ds]=!now;
    wsPersist('wsHoliExtra',wsHoliExtra);
    var y=window.scrollY;wsRender();window.scrollTo(0,y);
}
function wsToggleOvList(){_wsOvOpen=!_wsOvOpen;var y=window.scrollY;wsRender();window.scrollTo(0,y);}
function wsTypeCols(B,base){
    var o={wk:[],sat:[],hol:[]};
    B.M.weeks.forEach(function(w,wi){w.days.forEach(function(d,k){if(!d.inM)return;o[d.type==='wk'?'wk':d.type==='sat'?'sat':'hol'].push(base+wi*8+k);});});
    return o;
}
function wsUndoOverride(ds,nm){
    if(!wsOverrides[ds])return;delete wsOverrides[ds][nm];
    if(!Object.keys(wsOverrides[ds]).length)delete wsOverrides[ds];
    wsPersist('wsOverrides',wsOverrides);var y=window.scrollY;wsRender();window.scrollTo(0,y);
}
function wsUpdateRoster(){
    if(!attendanceMonth||!attendanceData.length)return false;
    var fd=wsFileDate()||(attendanceMonth+'-31'),ch=false;
    if(wsRoster.month!==attendanceMonth){wsRoster={month:attendanceMonth,people:{}};ch=true;}
    attendanceData.forEach(function(p){
        if(!wsGroupOf(p))return;
        var k=wsRosterKey(p),e=wsRoster.people[k];
        if(e&&e.seen>fd)return; // 더 옛날 파일을 올린 경우 덮어쓰지 않음
        if(e&&e.seen===fd)return;
        wsRoster.people[k]={p:{department:p.department,group:p.group,center:p.center,team:p.team,name:p.name,daily:p.daily},seen:fd};ch=true;
    });
    if(ch)wsPersist('wsRoster',wsRoster);
    return ch;
}
function wsViewFile(){var v=wsViewYm();return v===attendanceMonth?(attendanceFiles[0]||''):(wsAttArchive[v].file||'');}
function wsViewFileDate(){return wsViewYm()===attendanceMonth?wsFileDate():wsFileDs(wsViewFile());}
function wsViewMonths(){return Object.keys(wsAttArchive).filter(function(k){var a=wsAttArchive[k];return a&&a.people&&a.people.length;}).concat(attendanceMonth?[attendanceMonth]:[]).filter(function(v,i,a){return v&&a.indexOf(v)===i;}).sort();}
function wsViewPeople(){var v=wsViewYm();return v===attendanceMonth?wsAllPeople():wsAttArchive[v].people;}
function wsViewSelHTML(B){var ms=wsViewMonths(),cur=wsViewYm();if(ms.length<2)return'<b>'+B.M.y+'년 '+B.M.m+'월</b>';var h='<select class="ws-in" onchange="wsSetViewMonth(this.value)">';ms.slice().reverse().forEach(function(ym){h+='<option value="'+ym+'"'+(ym===cur?' selected':'')+'>'+ym.slice(0,4)+'년 '+(+ym.slice(5,7))+'월'+(ym===attendanceMonth?' (최근 근태파일)':'')+'</option>';});return h+'</select>'+(cur!==attendanceMonth?' <b>지난 달 보는 중</b>':'');}
function wsViewYm(){var v=window._wsViewYm;return v&&v!==attendanceMonth&&wsViewMonths().indexOf(v)>=0?v:attendanceMonth;}
function wsXStyle(sp){
    var th={style:'thin',color:{rgb:'000000'}},hr={style:'hair',color:{rgb:'000000'}};
    var h=sp.h===undefined?'center':sp.h;
    var s={font:{name:'맑은 고딕',sz:sp.sz||9,bold:!!sp.bold,color:{rgb:sp.color||'000000'}},alignment:{vertical:'center'}};
    if(h)s.alignment.horizontal=h;
    if(sp.wrap)s.alignment.wrapText=true;
    if(sp.fill)s.fill={patternType:'solid',fgColor:{rgb:sp.fill}};
    if(sp.bd==='hdrL')s.border={top:th,left:th,right:hr};
    else if(sp.bd==='hdrM')s.border={top:th,left:hr,right:hr};
    else if(sp.bd==='hdrR')s.border={top:th,left:hr,right:th};
    else if(sp.bd!=='none')s.border={top:th,bottom:th,left:th,right:th};
    if(sp.fmt)s.numFmt=WS_FMT[sp.fmt];
    return s;
}
function ysSerial(ds){var p=ds.split('-');return(Date.UTC(+p[0],+p[1]-1,+p[2])-Date.UTC(1899,11,30))/86400000;}
  return { classifyStaffGroup, formatDate, hideLoading, hwAddSheet, hwAtt, hwBook, hwByCenter, hwCell, hwCellText, hwColL, hwColN, hwCopyCell, hwEsc, hwFinish, hwFirstTab, hwIndiv, hwParseRows, hwPeopleOfMonth, hwPerf, hwPrepUpload, hwRowXml, hwSST, hwSave, hwSetViews, hwSheetName, hwSheetShell, hwShiftF, hwStyle, hwTxtDates, hwUnesc, idbPut, markDirty, processAttendanceFile, saveAttendance, showLoading, updateLoading, wsActiveCenters, wsAllPeople, wsApplyMgrs, wsApplyPaste, wsArchiveCurrent, wsAttendanceUpload, wsBuild, wsCellToggle, wsClearOverrides, wsClosePaste, wsCol, wsCopyReport, wsCountOne, wsDateHdrF, wsDirGet, wsDirLines, wsDisp, wsDownloadExcel, wsEligibleCenters, wsEsc, wsExtractMgrs, wsFileDate, wsFileDs, wsFindCenters, wsGroupOf, wsHdr, wsHistAdd, wsHistAt, wsHistSync, wsHoliCandidates, wsHsCalc, wsHsDays, wsHsDownloadWorkers, wsHsHTML, wsHsPeople, wsHsPick, wsHsPickIf, wsHsSetMode, wsHsTable, wsHsWorkers, wsIsHoliday, wsJoinDs, wsLoadLibs, wsLoadScript, wsMatchNames, wsMgrHTML, wsMgrLabel, wsMgrName, wsMgrSlotKey, wsModelHTML, wsModelSchedule, wsModelSummary, wsMonth, wsName, wsOpenDir, wsOvListHTML, wsParseMgrChunk, wsParsePaste, wsParseVal, wsPasteMode, wsPersist, wsPreviewPaste, wsRC, wsRememberMgr, wsRender, wsReportDays, wsReportDefault, wsReportHTML, wsReportSetDs, wsReportText, wsRetiredNote, wsRosterKey, wsSaveDir, wsSerial, wsSetMgr, wsSetOverride, wsSetViewMonth, wsSumF, wsSumNum, wsSumRow, wsToSheet, wsToggleCenter, wsToggleHoliday, wsToggleOvList, wsTypeCols, wsUndoOverride, wsUpdateRoster, wsViewFile, wsViewFileDate, wsViewMonths, wsViewPeople, wsViewSelHTML, wsViewYm, wsXStyle, ysSerial, __vars: function () { return { _wsHsMode: _wsHsMode, _wsHsDs: _wsHsDs, _wsReportDs: _wsReportDs, KR_HOLI_SET: KR_HOLI_SET, attendanceData: attendanceData, attendanceFiles: attendanceFiles, attendanceMonth: attendanceMonth, wsAttArchive: wsAttArchive, wsCenters: wsCenters, wsHist: wsHist, wsHoliExtra: wsHoliExtra, wsManagers: wsManagers, wsMgrDir: wsMgrDir, wsOverrides: wsOverrides, wsRoster: wsRoster }; } };
}
