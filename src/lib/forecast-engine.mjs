// 자동 생성 파일 — 고치지 말 것. tools/extract-forecast.cjs가 옛 wmdbpick/index.html 함수 원문을 그대로 옮긴다.
// 이 파일이 하는 일: 옛 대시보드 계산·DB 예상 화면 HTML을 전역 없이 돌린다. makeEngine(env) → 옛 함수들.
//   env = 옛 전역 이름 그대로의 데이터·설정 + today, document(가짜 화면), Chart(설정을 받아 둘 생성자), Date(테스트에서 고정).
// 읽고 쓰는 저장소 키: 없음(저장 함수는 빈 함수)
// 부르는 감시 프로그램 파일: 없음
/* eslint-disable */
export const ENGINE_FUNCTIONS = ["PTH","_aggClone","_aggMemoGet","_aggSeries","_countStaffOnDate","_raw_getBatchDOWDateCounts","_raw_getDOWAverageByType","_raw_getDowLangMediaByWeek","_raw_getGlobalDOWDateCounts","_raw_getMediaDOWTable","_raw_getMediaDOWTableByPeriod","_raw_getSmartMediaDOWTable","_raw_getSmartMediaDOWTableByPeriod","applyCarryover","applyManualAdjust","buildActualGroupDist","buildActualInflowTables","buildPackageMediaWS","buildPredRow","buildPredSection","buildScheduleTooltips","buildScheduleTooltipsByDBType","buildScheduleTooltipsByGroup","classifyAgeGroup","classifyDBGroup","classifyMedia","classifyMediaForAnalysis","classifyPackage","classifyStaffDB","classifyStaffGroup","downloadPackageMediaExcel","effDow","ensureAgg","extractPackage","fn","fnd","formatDate","formatHour","formatWeekRangeLabel","getActiveSchedules","getActualInflowSummary","getAdjustDayRatios","getAdjustDayRatiosMulti","getAgeDailyTable","getBatchDOWDateCounts","getDBTypeBreakdown","getDOWAverageByType","getDailyForecast","getDailySummary","getDowLangMediaByWeek","getGlobalDOWDateCounts","getLastInflowDateStr","getMediaDOWTable","getMediaDOWTableByPeriod","getMediaDOWTotal","getMediaGroupBreakdown","getNextWeekDates","getNextWeekRange","getOverlapDateHours","getPackageMediaBreakdown","getPredDateLabels","getPredictionForDates","getRecentWeekRange","getScheduleDistDate","getScheduleOrigWeekIdx","getScheduleWeekIdx","getSmartMediaDOWTable","getSmartMediaDOWTableByPeriod","getSmartMediaDOWTableByPeriodForGroup","getSmartMediaDOWTableForGroup","getSpecialTimeAverage","getWeekStart","getWorkingSecStaffForDate","getWorkingStaffByGroupForDate","getWorkingStaffForDate","hasAnyAdjust","hasGroupAdjust","hasTableData","isOverlap","isPredHoliday","isTimeboard","isWeekdayHoliday","isWorkDay","isWorkingStatus","makeTH","offDispFactor","predFullLastDs","predWeekAnchor","recBatchHoli","recInflowHoli","refreshPredictions","removeOutliers","renderChart","renderDiffCell","renderShareCharts","round5","smartMediaDOW","smartMediaDOWByPeriod","smartPredict","updateAdjustBadge","updateShareTab","updateTierPrediction","updateTotalPrediction","wkInfo","wkOverride","wkToday","wsAllPeople","wsFileDate","wsGroupOf","wsHistAt","wsHsCalc","wsHsDays","wsHsPeople","wsIsHoliday","wsName","wsParseVal","wsPersist","wsRosterKey","wsUpdateRoster","ysAllocate","ysBuildPlan","ysInputs","ysIsHol","ysLearnQty","ysShares","ysStaffing","ysSum"];
export const ENGINE_STATE = ["KR_HOLI_SET","actualInflowData","allData","allDataFull","attendanceData","attendanceFiles","attendanceMonth","holidayClosed","manualAdjust","predCutoff","predDropLast","predMode","schedules","tierConfig","weekAdj","workingDayToggle","wsAttArchive","wsHist","wsHoliExtra","wsOverrides","wsRoster","yesangLearn"];
export const ENGINE_PURE = ["_aggClone","_aggMemoGet","_raw_getBatchDOWDateCounts","_raw_getDOWAverageByType","_raw_getDowLangMediaByWeek","_raw_getGlobalDOWDateCounts","_raw_getMediaDOWTable","_raw_getMediaDOWTableByPeriod","buildPackageMediaWS","classifyDBGroup","classifyMedia","classifyMediaForAnalysis","classifyPackage","downloadPackageMediaExcel","extractPackage","fn","formatDate","formatWeekRangeLabel","getBatchDOWDateCounts","getDBTypeBreakdown","getDOWAverageByType","getDailyForecast","getDailySummary","getDowLangMediaByWeek","getGlobalDOWDateCounts","getMediaDOWTable","getMediaDOWTableByPeriod","getMediaGroupBreakdown","getOverlapDateHours","getPackageMediaBreakdown","getRecentWeekRange","getSpecialTimeAverage","getWeekStart","hasTableData","isOverlap","isTimeboard","recBatchHoli","recInflowHoli","removeOutliers","round5","smartPredict"];
export function makeEngine(env) {
  var window = { _wkTodayOverride: env.today };
  var document = env.document;
  var Date = env.Date || globalThis.Date;
  var Chart = env.Chart;
  var ChartDataLabels = env.ChartDataLabels;
  var KR_HOLI_SET = env.KR_HOLI_SET !== undefined ? env.KR_HOLI_SET : new Set(["2024-01-01","2024-02-09","2024-02-10","2024-02-11","2024-02-12","2024-03-01","2024-04-10","2024-05-01","2024-05-05","2024-05-06","2024-05-15","2024-06-06","2024-08-15","2024-09-16","2024-09-17","2024-09-18","2024-10-01","2024-10-03","2024-10-09","2024-12-25","2025-01-01","2025-01-27","2025-01-28","2025-01-29","2025-01-30","2025-03-01","2025-03-03","2025-05-01","2025-05-05","2025-05-06","2025-06-03","2025-06-06","2025-08-15","2025-10-03","2025-10-05","2025-10-06","2025-10-07","2025-10-08","2025-10-09","2025-12-25","2026-01-01","2026-02-16","2026-02-17","2026-02-18","2026-03-01","2026-03-02","2026-05-01","2026-05-05","2026-05-24","2026-05-25","2026-06-03","2026-06-06","2026-07-17","2026-08-15","2026-08-17","2026-09-24","2026-09-25","2026-09-26","2026-10-03","2026-10-05","2026-10-09","2026-12-25","2027-01-01","2027-02-05","2027-02-06","2027-02-07","2027-02-08","2027-03-01","2027-05-01","2027-05-05","2027-05-13","2027-06-06","2027-07-17","2027-08-15","2027-08-16","2027-09-14","2027-09-15","2027-09-16","2027-10-03","2027-10-04","2027-10-09","2027-10-11","2027-12-25","2027-12-27"]);
  var actualInflowData = env.actualInflowData !== undefined ? env.actualInflowData : [];
  var allData = env.allData !== undefined ? env.allData : [];
  var allDataFull = env.allDataFull !== undefined ? env.allDataFull : [];
  var attendanceData = env.attendanceData !== undefined ? env.attendanceData : [];
  var attendanceFiles = env.attendanceFiles !== undefined ? env.attendanceFiles : [];
  var attendanceMonth = env.attendanceMonth !== undefined ? env.attendanceMonth : "";
  var holidayClosed = env.holidayClosed !== undefined ? env.holidayClosed : {};
  var manualAdjust = env.manualAdjust !== undefined ? env.manualAdjust : {"영어":{"level":0,"offset":0},"일본어":{"level":0,"offset":0},"중국어":{"level":0,"offset":0},"스페인어":{"level":0,"offset":0},"프랑스어":{"level":0,"offset":0},"톡이즈":{"level":0,"offset":0}};
  var predCutoff = env.predCutoff !== undefined ? env.predCutoff : "";
  var predDropLast = env.predDropLast !== undefined ? env.predDropLast : false;
  var predMode = env.predMode !== undefined ? env.predMode : "next";
  var schedules = env.schedules !== undefined ? env.schedules : [];
  var tierConfig = env.tierConfig !== undefined ? env.tierConfig : {"weights":[1.78,5.67,13.69,28.18,14.69,35.98],"groups":{"A":{"tiers":[0,1,2,3,4,5],"basis":[4,7,13,18,0,0]},"B":{"tiers":[0,1,2,3,4,5],"basis":[0,4,11,22,3,0]},"C":{"tiers":[0,1,2,3,4,5],"basis":[0,0,0,4,12,34]},"D":{"tiers":[0,1,2,3,4,5],"basis":[0,0,0,0,0,0]}},"secUpper":20,"secLower":25,"secWeightUpper":46,"secWeightLower":54};
  var weekAdj = env.weekAdj !== undefined ? env.weekAdj : {"ratioOn":true,"strength":50,"hold":{}};
  var workingDayToggle = env.workingDayToggle !== undefined ? env.workingDayToggle : [true,false,true,true,true,true,true];
  var wsAttArchive = env.wsAttArchive !== undefined ? env.wsAttArchive : {};
  var wsHist = env.wsHist !== undefined ? env.wsHist : {"people":{},"max":""};
  var wsHoliExtra = env.wsHoliExtra !== undefined ? env.wsHoliExtra : {};
  var wsOverrides = env.wsOverrides !== undefined ? env.wsOverrides : {};
  var wsRoster = env.wsRoster !== undefined ? env.wsRoster : {"month":"","people":{}};
  var yesangLearn = env.yesangLearn !== undefined ? env.yesangLearn : null;
  var _aggMemo = {};
  var _barDL = {"datalabels":{"display":function(ctx){return ctx.dataset.data[ctx.dataIndex]>0;},"color":"#fff","font":{"size":10,"weight":"bold"},"anchor":"center","align":"center","formatter":function(v){return v?v.toLocaleString():'';}}};
  var _dlAvail = true;
  var _nwCacheKey = "";
  var _nwdCache = null;
  var _pieDL = {"datalabels":{"display":function(ctx){return ctx.dataset.data[ctx.dataIndex]>0;},"color":"#fff","font":{"size":11,"weight":"bold"},"formatter":function(v){return v?v.toLocaleString():'';}}};
  var _wkCache = null;
  var ADJUST_CATS = ["영어","일본어","중국어","스페인어","프랑스어","톡이즈"];
  var ADJUST_LEVELS = [{"v":-2,"label":"매우 감소","pct":"-30%","color":"#c62828"},{"v":-1,"label":"감소","pct":"-15%","color":"#ef6c00"},{"v":0,"label":"보통","pct":"0%","color":"#616161"},{"v":1,"label":"증가","pct":"+15%","color":"#1565c0"},{"v":2,"label":"매우 증가","pct":"+30%","color":"#2e7d32"}];
  var ADJUST_PCT_MAP = {"0":1,"1":1.15,"2":1.3,"-2":0.7,"-1":0.85};
  var AGE_GROUPS = ["00대","10대","20대","30대","40대","50대","60대 이상","미상"];
  var aggCache = null;
  var aggDirty = true;
  var ANALYSIS_LANGS = ["영어","제2외국어","톡이즈"];
  var ANALYSIS_LANGS_SUB = ["일본어","중국어","스페인어","프랑스어"];
  var ANALYSIS_MEDIA = ["GFA","카카오","메타","GDN","당근","일반"];
  var charts = {};
  var COLORS = {"영어":"#2563eb","일본어":"#0d9488","중국어":"#0891b2","스페인어":"#06b6d4","프랑스어":"#67e8f9","톡이즈":"#8b5cf6","제2외국어":"#0d9488","타임보드":"#f59e0b","스페셜":"#f97316"};
  var DAY_NAMES = ["일","월","화","수","목","금","토"];
  var DB_TYPES = ["영어","일본어","중국어","스페인어","프랑스어","톡이즈"];
  var DIST_CUTOFF_HOUR = 17;
  var doughnutCenterPlugin = {"id":"doughnutCenter","beforeDraw":function(chart){
        if(chart.config.type!=='doughnut')return;
        var total=0;chart.data.datasets[0].data.forEach(function(v){total+=v;});
        var ctx=chart.ctx;ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
        var cx=(chart.chartArea.left+chart.chartArea.right)/2;
        var cy=(chart.chartArea.top+chart.chartArea.bottom)/2;
        ctx.font='bold 14px Inter,sans-serif';ctx.fillStyle='#0f172a';
        ctx.fillText(total.toLocaleString(),cx,cy-8);
        ctx.font='500 10px Inter,sans-serif';ctx.fillStyle='#94a3b8';
        ctx.fillText('전체',cx,cy+10);
        ctx.restore();
    }};
  var GROUP_WEIGHT = {"A":1,"B":1,"C":1,"D":0.7};
  var lastPredData = {};
  var MEDIA_COLORS = {"GFA":"#10b981","카카오":"#f59e0b","메타":"#6366f1","GDN":"#ef4444","당근":"#14b8a6","일반":"#94a3b8"};
  var MEDIA_TYPES = ["GFA","카카오","메타","GDN","당근","일반"];
  var PKG_COLS = ["더위크","결합","일본어","중국어","스페인어","프랑스어","톡이즈"];
  var PKG_MEDIA_ROWS = ["GFA","카카오","메타","GDN","당근"];
  var SEC_LANG_TYPES = ["일본어","중국어","스페인어","프랑스어"];
  var stackTotalPlugin = {"id":"stackTotal","afterDatasetsDraw":function(chart){
        if(chart.config.type!=='bar')return;
        var ctx=chart.ctx;ctx.save();
        ctx.font='bold 11px Inter,sans-serif';ctx.fillStyle='#0f172a';ctx.textAlign='center';ctx.textBaseline='bottom';
        chart.data.labels.forEach(function(_,i){
            var total=0;
            chart.data.datasets.forEach(function(ds,di){if(!chart.getDatasetMeta(di).hidden)total+=(ds.data[i]||0);});
            if(total===0)return;
            var topY=null;
            for(var di=chart.data.datasets.length-1;di>=0;di--){
                var m=chart.getDatasetMeta(di);if(m.hidden)continue;
                var bar=m.data[i];if(bar&&bar.y!==undefined){topY=bar.y;break;}
            }
            if(topY!==null)ctx.fillText(total.toLocaleString(),chart.getDatasetMeta(0).data[i].x,topY-4);
        });
        ctx.restore();
    }};
  var TIERS = ["0계열","1계열","2계열","3계열","4계열","5계열"];
  var WEEK_ORDER = [6,0,1,2,3,4,5];
  var WS_BLUE = ["연차","휴가","경조","공가","장기공석"];
  var WS_CENTERS_DEFAULT = ["당산","강동","대전","유성","송내","인천"];
  var YS_ELIG = {"wk":{"A":[0,1,2,3,4,5],"B":[1,2,3,4,5],"C":[3,4,5],"D":[4,5]},"hol":{"A":[0,1,2,3,4,5],"B":[1,2,3,4,5],"C":[2,3,4,5],"D":[2,3,4,5]}};
  var YS_GRADES = ["A","B","C","D"];
  var YS_LANGS = ["영어","일본어","중국어","스페인어","프랑스어"];
  var YS_SHARE_DEFAULT = {"A":[8.7,6.2,25.9,26.5,13,19.7],"B":[0,3.8,24.6,37.7,14,19.9],"C":[0,0,0,11,26.9,62.1],"D":[0,0,0,0,30.2,69.8]};
function PTH(){return makeTH('매체',getPredDateLabels());}
function _aggClone(o){if(o===null||typeof o!=='object')return o;if(Array.isArray(o))return o.map(_aggClone);if(o instanceof Date)return new Date(o.getTime());var r={};for(var k in o)if(Object.prototype.hasOwnProperty.call(o,k))r[k]=_aggClone(o[k]);return r;}
function _aggMemoGet(key,fn,noClone){if(!Object.prototype.hasOwnProperty.call(_aggMemo,key))_aggMemo[key]=fn();return noClone?_aggMemo[key]:_aggClone(_aggMemo[key]);}
function _aggSeries(b){if(!b)return [];return Object.keys(b).sort().map(function(w){return b[w];});}
function _countStaffOnDate(ds,predicate){
    if(!attendanceData.length)return null;
    var ym=ds.slice(0,7),dom=new Date(ds+'T00:00:00').getDate();
    var sameMonth=attendanceMonth===ym;
    var cnt=0;
    attendanceData.forEach(function(p){
        if(!predicate(p))return;
        if(sameMonth&&!isWorkingStatus(p.daily[dom]))return;
        cnt++;
    });
    return cnt;
}
function _raw_getBatchDOWDateCounts(p){var c={};WEEK_ORDER.forEach(function(d){c[d]={};});allData.forEach(function(d){if(d.isTimeboard||d.isSpecial||d.batchPeriod!==p||recBatchHoli(d))return;c[d.batchDayOfWeek][d.batchDate]=true;});var r={};WEEK_ORDER.forEach(function(d){r[d]=Math.max(Object.keys(c[d]).length,1);});return r;}
function _raw_getDOWAverageByType(){var gc=getGlobalDOWDateCounts(),s={};DB_TYPES.forEach(function(dt){s[dt]={};WEEK_ORDER.forEach(function(d){s[dt][d]=0;});});allData.forEach(function(d){if(!d.isTimeboard&&!d.isSpecial&&!recInflowHoli(d))s[d.dbType][d.dayOfWeek]++;});var r={};DB_TYPES.forEach(function(dt){r[dt]={};WEEK_ORDER.forEach(function(d){r[dt][d]=Math.round(s[dt][d]/gc[d]);});});return r;}
function _raw_getDowLangMediaByWeek(){
    var data={'전체':{},'오전':{},'오후':{}};
    var allLangKeys=ANALYSIS_LANGS.concat(ANALYSIS_LANGS_SUB);
    function ensureCell(bucket,wk,dow){
        if(!bucket[wk])bucket[wk]={};
        if(!bucket[wk][dow]){
            bucket[wk][dow]={};
            allLangKeys.forEach(function(l){
                bucket[wk][dow][l]={};
                ANALYSIS_MEDIA.forEach(function(m){bucket[wk][dow][l][m]=0;});
            });
        }
    }
    allData.forEach(function(d){
        if(d.isTimeboard||d.isSpecial)return;
        var media=classifyMediaForAnalysis(d.mediaCode);
        if(!media)return;
        var lang=classifyDBGroup(d.dbType);
        if(ANALYSIS_LANGS.indexOf(lang)<0)return;
        var wk=getWeekStart(d.dateStr);
        var dow=new Date(d.dateStr+'T00:00:00').getDay();
        ensureCell(data['전체'],wk,dow);
        data['전체'][wk][dow][lang][media]++;
        if(lang==='제2외국어'&&ANALYSIS_LANGS_SUB.indexOf(d.dbType)>=0)data['전체'][wk][dow][d.dbType][media]++;
        var p=d.batchPeriod;
        if(p==='오전'||p==='오후'){
            ensureCell(data[p],wk,dow);
            data[p][wk][dow][lang][media]++;
            if(lang==='제2외국어'&&ANALYSIS_LANGS_SUB.indexOf(d.dbType)>=0)data[p][wk][dow][d.dbType][media]++;
        }
    });
    return data;
}
function _raw_getGlobalDOWDateCounts(){var c={};WEEK_ORDER.forEach(function(d){c[d]={};});allData.forEach(function(d){if(!d.isTimeboard&&!d.isSpecial&&!recInflowHoli(d))c[d.dayOfWeek][d.dateStr]=true;});var r={};WEEK_ORDER.forEach(function(d){r[d]=Math.max(Object.keys(c[d]).length,1);});return r;}
function _raw_getMediaDOWTable(f){var gc=getGlobalDOWDateCounts(),s={};MEDIA_TYPES.forEach(function(m){s[m]={};WEEK_ORDER.forEach(function(d){s[m][d]=0;});});allData.forEach(function(d){if(d.isTimeboard||d.isSpecial||d.dbType!==f||recInflowHoli(d))return;if(s[d.media])s[d.media][d.dayOfWeek]++;});var r={};MEDIA_TYPES.forEach(function(m){r[m]={};WEEK_ORDER.forEach(function(d){r[m][d]=Math.round(s[m][d]/gc[d]);});});return r;}
function _raw_getMediaDOWTableByPeriod(f,p){var gc=getBatchDOWDateCounts(p),s={};MEDIA_TYPES.forEach(function(m){s[m]={};WEEK_ORDER.forEach(function(d){s[m][d]=0;});});allData.forEach(function(d){if(d.isTimeboard||d.isSpecial||d.dbType!==f||d.batchPeriod!==p||recBatchHoli(d))return;if(s[d.media])s[d.media][d.batchDayOfWeek]++;});var r={};MEDIA_TYPES.forEach(function(m){r[m]={};WEEK_ORDER.forEach(function(d){r[m][d]=Math.round(s[m][d]/gc[d]);});});return r;}
function _raw_getSmartMediaDOWTable(f){ensureAgg();var plain=getMediaDOWTable(f);var r={};MEDIA_TYPES.forEach(function(m){r[m]={};WEEK_ORDER.forEach(function(d,i){if(!workingDayToggle[i]){r[m][d]=plain[m][d];return;}var b=aggCache.byDtMedia[f]&&aggCache.byDtMedia[f][m]&&aggCache.byDtMedia[f][m][d];r[m][d]=smartPredict(_aggSeries(b));});[1,2,3,4,5].forEach(function(d){r[m]['H'+d]=r[m][d]*0.5;});});return r;}
function _raw_getSmartMediaDOWTableByPeriod(f,p){ensureAgg();var plain=getMediaDOWTableByPeriod(f,p);var r={};MEDIA_TYPES.forEach(function(m){r[m]={};WEEK_ORDER.forEach(function(d,i){if(!workingDayToggle[i]){r[m][d]=plain[m][d];return;}var b=aggCache.byDtMediaPeriod[f]&&aggCache.byDtMediaPeriod[f][m]&&aggCache.byDtMediaPeriod[f][m][p]&&aggCache.byDtMediaPeriod[f][m][p][d];r[m][d]=smartPredict(_aggSeries(b));});[1,2,3,4,5].forEach(function(d){r[m]['H'+d]=r[m][d]*0.5;});});return r;}
function applyCarryover(dailyVals){
    var result=dailyVals.slice();
    var carry=0;
    for(var i=0;i<7;i++){
        if(!isWorkDay(i)){
            // 평일 공휴일(휴무)은 base가 이미 'H' 컬럼(그 요일 평일 예상의 50%)이므로
            // 추가 감소 없이 전액 이월(단독·연속 무관). 그 외(주말 등) OFF는 연속이면 광고 축소로 50% 감소.
            var consecutive=!isWeekdayHoliday(i)&&((i>0&&!isWorkDay(i-1))||(i<6&&!isWorkDay(i+1)));
            if(consecutive){
                // 연속 OFF: 광고 축소로 유입 50% 감소
                result[i]=round5(result[i]*0.5);
                carry+=result[i];
            }else{
                // 단독 OFF(또는 휴무 공휴일): base 그대로 100% 이월
                carry+=result[i];
            }
            result[i]=0;
        }else{
            result[i]+=carry;
            carry=0;
        }
    }
    return result;
}
function applyManualAdjust(dailyVals,cat){
    var adj=manualAdjust[cat];
    if(!adj)return dailyVals.slice();
    var pct=ADJUST_PCT_MAP[String(adj.level)]||1.0;
    var offset=Number(adj.offset)||0;
    if(pct===1.0&&offset===0)return dailyVals.slice();
    var scaled=dailyVals.map(function(v){return v*pct;});
    if(offset!==0){
        var workingSum=0;
        scaled.forEach(function(v,i){if(isWorkDay(i))workingSum+=v;});
        if(workingSum>0){
            scaled=scaled.map(function(v,i){
                if(!isWorkDay(i))return v;
                return v+offset*(v/workingSum);
            });
        }else{
            var wCount=0;for(var wi=0;wi<7;wi++){if(isWorkDay(wi))wCount++;}wCount=wCount||1;
            scaled=scaled.map(function(v,i){
                if(!isWorkDay(i))return v;
                return v+offset/wCount;
            });
        }
    }
    return scaled.map(function(v){return Math.max(0,round5(v));});
}
function buildActualGroupDist(acS,todayStr){
    var gh='';
    var engTotal=acS.byLang['영어']||0;
    var secTotal=acS.byLang['제2외국어']||0;
    var talkTotal=acS.byLang['톡이즈']||0;
    // 영어 그룹별 분배
    if(engTotal>0){
        var groupKeys=YS_GRADES;
        var weightedTotal=0;
        groupKeys.forEach(function(g){weightedTotal+=(getWorkingStaffByGroupForDate(todayStr,g)||0)*(GROUP_WEIGHT[g]||1);});
        if(weightedTotal>0){
            gh+='<h4>등급별 실제 유입 분배</h4>';
            // 계열 비중: 평일 = 학습한 등급별 비중, 휴일 = 받는 계열 안 균등 (주간 예상표 규칙과 동일)
            var _td=new Date(todayStr+'T00:00:00'),_hol=_td.getDay()===0||_td.getDay()===6||KR_HOLI_SET.has(todayStr),_el=YS_ELIG[_hol?'hol':'wk'],_sh=ysShares();
            gh+='<table class="share-table"><thead><tr><th>등급</th><th>계열</th><th>1인당 분배 가능 수량</th></tr></thead><tbody>';
            groupKeys.forEach(function(g){
                var myStaff=getWorkingStaffByGroupForDate(todayStr,g)||0;
                var ppTotal=myStaff>0?Math.round((engTotal/weightedTotal)*(GROUP_WEIGHT[g]||1)):0;
                var grpTotal=0,isFirst=true,_den=ysSum(_el[g].map(function(t){return _sh[g][t];}))||1;
                _el[g].forEach(function(ti){
                    var basisRatio=_hol?1/_el[g].length:_sh[g][ti]/_den;
                    var pp=Math.round(ppTotal*basisRatio);
                    grpTotal+=pp;
                    gh+='<tr><td>'+(isFirst?'<strong style="color:#1a237e;">'+g+'등급</strong><br><span style="font-size:0.72rem;color:#999;">근무 '+myStaff+'명</span>':'')+'</td>';
                    gh+='<td style="color:#666;font-size:0.82rem;">'+TIERS[ti]+'</td>';
                    gh+='<td>'+fnd(pp)+'</td></tr>';
                    isFirst=false;
                });
                gh+='<tr style="background:#e8eaf6;font-weight:700;"><td></td><td style="color:#1a237e;">합계</td><td style="color:#1a237e;">'+fn(grpTotal)+'</td></tr>';
            });
            gh+='</tbody></table>';
        }
    }
    // 제2외국어 분배
    if(secTotal>0){
        var secStaff=getWorkingSecStaffForDate(todayStr)||0;
        if(secStaff>0){
            var secWU=tierConfig.secWeightUpper||46,secWL=tierConfig.secWeightLower||54;
            var secUpper=Math.round(secTotal*secWU/100),secLower=Math.round(secTotal*secWL/100);
            var secPPUpper=Math.round(secUpper/secStaff),secPPLower=Math.round(secLower/secStaff);
            gh+='<table class="share-table" style="margin-top:12px;"><thead><tr><th>등급</th><th>구분</th><th>1인당 분배 가능 수량</th></tr></thead><tbody>';
            gh+='<tr><td><strong style="color:#2e7d32;">제2외국어</strong><br><span style="font-size:0.72rem;color:#999;">근무 '+secStaff+'명</span></td>';
            gh+='<td style="font-size:0.82rem;">상위 (0~2계열)</td><td>'+fn(secPPUpper)+'</td></tr>';
            gh+='<tr><td></td><td style="font-size:0.82rem;">하위 (3~5계열)</td><td>'+fn(secPPLower)+'</td></tr>';
            gh+='<tr style="background:#e8f5e9;font-weight:700;"><td></td><td style="color:#2e7d32;">합계</td><td style="color:#2e7d32;">'+fn(Math.round(secTotal/secStaff))+'</td></tr>';
            gh+='</tbody></table>';
        }
    }
    // 톡이즈 분배
    if(talkTotal>0){
        var talkStaff=getWorkingStaffForDate(todayStr,'톡이즈')||0;
        if(talkStaff>0){
            gh+='<table class="share-table" style="margin-top:12px;"><thead><tr><th>등급</th><th>구분</th><th>1인당 분배 가능 수량</th></tr></thead><tbody>';
            gh+='<tr><td><strong style="color:#7b1fa2;">톡이즈</strong><br><span style="font-size:0.72rem;color:#999;">근무 '+talkStaff+'명</span></td>';
            gh+='<td style="font-size:0.82rem;">1인 분배</td><td><strong>'+fn(Math.round(talkTotal/talkStaff))+'</strong></td></tr>';
            gh+='</tbody></table>';
        }
    }
    return gh;
}
function buildActualInflowTables(prefix,showCompare){
    var acS=getActualInflowSummary();
    if(!acS)return'';
    var ah='';
    var actualDates={};
    actualInflowData.forEach(function(d){if(d.inflowDate)actualDates[d.inflowDate]=true;});
    var dateList=Object.keys(actualDates).sort();
    var pred=showCompare?getPredictionForDates(dateList):null;
    // 날짜 범위 표시
    if(showCompare&&pred){
        var weekDates=getNextWeekDates();
        var overlap=dateList.filter(function(d){return weekDates.indexOf(d)>=0;});
        if(!overlap.length)ah+='<p style="font-size:0.78rem;color:var(--red);margin-bottom:8px;">실제 유입 날짜가 예상 기간과 겹치지 않아 비교가 불가능합니다.</p>';
        else ah+='<p style="font-size:0.78rem;color:var(--slate);margin-bottom:8px;">비교 대상 날짜: '+overlap.join(', ')+' ('+overlap.length+'일)</p>';
    }
    // 언어별 수량
    ah+='<h4>언어별 수량</h4>';
    if(showCompare&&pred){
        ah+='<table class="share-table"><thead><tr><th>구분</th><th>실제</th><th>예상</th><th>차이</th><th>비율</th></tr></thead><tbody>';
        ANALYSIS_LANGS.forEach(function(lang){
            var actual=acS.byLang[lang];
            var expected=pred.byLang[lang];
            var diff=actual-expected;
            var diffCls=diff>=0?'diff-positive':'diff-negative';
            var diffSign=diff>=0?'+':'';
            var pct=acS.total?(actual/acS.total*100).toFixed(1):'0';
            ah+='<tr><td>'+lang+'</td><td>'+fn(actual)+'</td><td>'+fn(expected)+'</td>';
            ah+='<td class="'+diffCls+'">'+diffSign+fn(diff)+'</td>';
            ah+='<td>'+pct+'%</td></tr>';
        });
        var totalDiff=acS.total-pred.total;
        var totalDiffCls=totalDiff>=0?'diff-positive':'diff-negative';
        ah+='<tr class="row-total"><td>합계</td><td>'+fn(acS.total)+'</td><td>'+fn(pred.total)+'</td>';
        ah+='<td class="'+totalDiffCls+'">'+(totalDiff>=0?'+':'')+fn(totalDiff)+'</td>';
        ah+='<td>100%</td></tr>';
    }else{
        ah+='<table class="share-table"><thead><tr><th>구분</th><th>수량</th><th>비율</th></tr></thead><tbody>';
        ANALYSIS_LANGS.forEach(function(lang){
            var cnt=acS.byLang[lang];var pct=acS.total?(cnt/acS.total*100).toFixed(1):'0';
            ah+='<tr><td>'+lang+'</td><td>'+fn(cnt)+'</td><td>'+pct+'%</td></tr>';
        });
        ah+='<tr class="row-total"><td>합계</td><td>'+fn(acS.total)+'</td><td>100%</td></tr>';
    }
    ah+='</tbody></table>';
    // 매체별 수량
    ah+='<h4>매체별 수량</h4>';
    if(showCompare&&pred&&pred.byLangMedia){
        ah+='<table class="share-table"><thead><tr><th rowspan="2">매체</th><th colspan="3" style="text-align:center;background:#e3f2fd;">영어</th><th colspan="3" style="text-align:center;background:#e8f5e9;">제2외국어</th><th colspan="3" style="text-align:center;background:#f3e5f5;">톡이즈</th><th rowspan="2">합계</th></tr>';
        ah+='<tr><th style="background:#e3f2fd;">실제</th><th style="background:#e3f2fd;">예상</th><th style="background:#e3f2fd;">차이</th><th style="background:#e8f5e9;">실제</th><th style="background:#e8f5e9;">예상</th><th style="background:#e8f5e9;">차이</th><th style="background:#f3e5f5;">실제</th><th style="background:#f3e5f5;">예상</th><th style="background:#f3e5f5;">차이</th></tr></thead><tbody>';
        var allMedias=Object.keys(acS.byMedia).sort(function(a,b){return acS.byMedia[b]-acS.byMedia[a];});
        var predMediaTotal={'영어':0,'제2외국어':0,'톡이즈':0};
        allMedias.forEach(function(m){
            var ae=acS.byLangMedia['영어'][m]||0,pe=pred.byLangMedia['영어'][m]||0,de=ae-pe;
            var as2=acS.byLangMedia['제2외국어'][m]||0,ps=pred.byLangMedia['제2외국어'][m]||0,ds=as2-ps;
            var at=acS.byLangMedia['톡이즈'][m]||0,pt=pred.byLangMedia['톡이즈'][m]||0,dt2=at-pt;
            predMediaTotal['영어']+=pe;predMediaTotal['제2외국어']+=ps;predMediaTotal['톡이즈']+=pt;
            ah+='<tr><td>'+m+'</td><td>'+fn(ae)+'</td><td>'+fn(pe)+'</td>'+renderDiffCell(de)+'<td>'+fn(as2)+'</td><td>'+fn(ps)+'</td>'+renderDiffCell(ds)+'<td>'+fn(at)+'</td><td>'+fn(pt)+'</td>'+renderDiffCell(dt2)+'<td><strong>'+fn(acS.byMedia[m])+'</strong></td></tr>';
        });
        var tde=acS.byLang['영어']-predMediaTotal['영어'],tds=acS.byLang['제2외국어']-predMediaTotal['제2외국어'],tdt=acS.byLang['톡이즈']-predMediaTotal['톡이즈'];
        ah+='<tr class="row-total"><td>합계</td><td>'+fn(acS.byLang['영어'])+'</td><td>'+fn(predMediaTotal['영어'])+'</td>'+renderDiffCell(tde)+'<td>'+fn(acS.byLang['제2외국어'])+'</td><td>'+fn(predMediaTotal['제2외국어'])+'</td>'+renderDiffCell(tds)+'<td>'+fn(acS.byLang['톡이즈'])+'</td><td>'+fn(predMediaTotal['톡이즈'])+'</td>'+renderDiffCell(tdt)+'<td><strong>'+fn(acS.total)+'</strong></td></tr>';
    }else{
        ah+='<table class="share-table"><thead><tr><th>매체</th><th>영어</th><th>제2외국어</th><th>톡이즈</th><th>합계</th></tr></thead><tbody>';
        var allMedias=Object.keys(acS.byMedia).sort(function(a,b){return acS.byMedia[b]-acS.byMedia[a];});
        allMedias.forEach(function(m){
            var e=acS.byLangMedia['영어'][m]||0;
            var s=acS.byLangMedia['제2외국어'][m]||0;
            var t=acS.byLangMedia['톡이즈'][m]||0;
            ah+='<tr><td>'+m+'</td><td>'+fn(e)+'</td><td>'+fn(s)+'</td><td>'+fn(t)+'</td><td><strong>'+fn(acS.byMedia[m])+'</strong></td></tr>';
        });
        ah+='<tr class="row-total"><td>합계</td><td>'+fn(acS.byLang['영어'])+'</td><td>'+fn(acS.byLang['제2외국어'])+'</td><td>'+fn(acS.byLang['톡이즈'])+'</td><td><strong>'+fn(acS.total)+'</strong></td></tr>';
    }
    ah+='</tbody></table>';
    // 1인당 분배
    if(attendanceData.length){
        ah+='<h4>1인당 실제 유입 분배 가능 수량</h4>';
        ah+='<table class="share-table"><thead><tr><th>구분</th><th>실제 유입</th><th>근무 인원</th><th>1인당</th></tr></thead><tbody>';
        var todayStr=formatDate(new Date());
        ANALYSIS_LANGS.forEach(function(cat){
            var cnt=acS.byLang[cat]||0;
            var staff=getWorkingStaffForDate(todayStr,cat);
            var pp=(staff&&staff>0)?Math.round(cnt/staff):'-';
            ah+='<tr><td>'+cat+'</td><td>'+fn(cnt)+'</td><td>'+fn(staff||'-')+'</td><td><strong>'+fn(pp)+'</strong></td></tr>';
        });
        ah+='</tbody></table>';
        // 그룹별 실제 분배 테이블
        ah+=buildActualGroupDist(acS,todayStr);
    }
    return ah;
}
function buildPackageMediaWS(){
    var bd=getPackageMediaBreakdown();
    if(!bd)return null;
    var c=bd.counts,r=bd.range,colSum={},grandTotal=0;
    PKG_COLS.forEach(function(p){colSum[p]=0;});
    PKG_MEDIA_ROWS.forEach(function(m){PKG_COLS.forEach(function(p){colSum[p]+=c[m][p];grandTotal+=c[m][p];});});
    if(!grandTotal)return null;
    var aoa=[];
    aoa.push(['최근 한주간 패키지별 매체별 DB 유입 ('+r.startStr+' ~ '+r.endStr+')']);
    aoa.push([]);
    aoa.push(['[DB수]']);
    aoa.push(['매체'].concat(PKG_COLS).concat(['합계']));
    PKG_MEDIA_ROWS.forEach(function(m){
        var rowSum=0,row=[m];
        PKG_COLS.forEach(function(p){var v=c[m][p];rowSum+=v;row.push(v);});
        row.push(rowSum);aoa.push(row);
    });
    aoa.push(['합계'].concat(PKG_COLS.map(function(p){return colSum[p];})).concat([grandTotal]));
    aoa.push([]);
    aoa.push(['[비중 - 패키지별 100%]']);
    aoa.push(['매체'].concat(PKG_COLS));
    var pctStart=aoa.length;
    PKG_MEDIA_ROWS.forEach(function(m){
        var row=[m];
        PKG_COLS.forEach(function(p){var v=c[m][p];row.push(colSum[p]>0?(v/colSum[p]):0);});
        aoa.push(row);
    });
    aoa.push(['합계'].concat(PKG_COLS.map(function(p){return colSum[p]>0?1:0;})));
    var pctEnd=aoa.length-1;
    var tw=colSum['더위크']||0,gh=colSum['결합']||0,tgTotal=tw+gh,ratioStart=-1;
    if(tgTotal>0){
        aoa.push([]);
        aoa.push(['[더위크 : 결합 비율]']);
        aoa.push(['구분','건수','비중']);
        ratioStart=aoa.length;
        aoa.push(['더위크',tw,tw/tgTotal]);
        aoa.push(['결합',gh,gh/tgTotal]);
    }
    var ws=XLSX.utils.aoa_to_sheet(aoa);
    var range=XLSX.utils.decode_range(ws['!ref']);
    for(var R=range.s.r;R<=range.e.r;R++){
        for(var C=range.s.c;C<=range.e.c;C++){
            var addr=XLSX.utils.encode_cell({r:R,c:C}),cell=ws[addr];
            if(cell&&typeof cell.v==='number'&&!isNaN(cell.v)){cell.t='n';cell.z='#,##0';}
        }
    }
    for(var R=pctStart;R<=pctEnd;R++){
        for(var C=1;C<=PKG_COLS.length;C++){
            var addr=XLSX.utils.encode_cell({r:R,c:C}),cell=ws[addr];
            if(cell&&typeof cell.v==='number'){cell.z='0.0%';}
        }
    }
    if(ratioStart>=0){
        for(var R=ratioStart;R<ratioStart+2;R++){
            var addr=XLSX.utils.encode_cell({r:R,c:2}),cell=ws[addr];
            if(cell&&typeof cell.v==='number'){cell.z='0.0%';}
        }
    }
    ws['!cols']=[{wch:14}].concat(PKG_COLS.map(function(){return{wch:12};})).concat([{wch:12}]);
    return{ws:ws,range:r};
}
function buildPredRow(l,vs,hl){var rt=vs.reduce(function(a,b){return a+b;},0);return'<tr'+(hl?' class="highlight-row"':'')+'><td>'+l+'</td>'+vs.map(function(v){return'<td class="num">'+fnd(v)+'</td>';}).join('')+'<td class="num"><strong>'+fn(rt)+'</strong></td></tr>';}
function buildPredSection(title,dts,adjustCat){
    dts=Array.isArray(dts)?dts:[dts];
    var tAM=smartMediaDOWByPeriod(dts,'오전');
    var tPM=smartMediaDOWByPeriod(dts,'오후');
    var tAll=smartMediaDOW(dts);
    if(!hasTableData(tAll))return'';
    var ratios=dts.length>1?getAdjustDayRatiosMulti(dts):getAdjustDayRatios(dts,adjustCat);
    var hasAdj=dts.length>1?hasGroupAdjust(dts):(adjustCat&&manualAdjust[adjustCat]&&(manualAdjust[adjustCat].level!==0||(Number(manualAdjust[adjustCat].offset)||0)!==0));
    var adjNote=hasAdj?' <span style="font-size:0.72rem;background:#fff3e0;color:#e65100;padding:2px 6px;border-radius:10px;font-weight:600;vertical-align:middle;">수동 조정 반영</span>':'';
    var h='<div class="section"><h3>'+title+' - 차주 매체별 예상'+adjNote+'</h3>';
    var bh='',am=WEEK_ORDER.map(function(){return 0;}),pm=WEEK_ORDER.map(function(){return 0;});
    // 셀별로 round5 후 합산 → 합계가 표시된 셀들의 정확한 합 (오전 합계 5인데 매체별 0 같은 불일치 방지)
    MEDIA_TYPES.forEach(function(m){var vs=WEEK_ORDER.map(function(d,i){var r=ratios[i],ed=effDow(i);var raw=!isWorkDay(i)?tAll[m][ed]*r*offDispFactor(i):tAM[m][ed]*r;var v=round5(raw);am[i]+=v;return v;});var rt=vs.reduce(function(a,b){return a+b;},0);bh+='<tr><td>'+m+'</td>'+vs.map(function(v){return'<td class="num">'+fn(v)+'</td>';}).join('')+'<td class="num"><strong>'+fn(rt)+'</strong></td></tr>';});
    bh+='<tr class="highlight-row" style="background:#e3f2fd !important;"><td><strong>오전 합계</strong></td>'+am.map(function(v){return'<td class="num"><strong>'+fn(v)+'</strong></td>';}).join('')+'<td class="num"><strong>'+fn(am.reduce(function(a,b){return a+b;},0))+'</strong></td></tr>';
    MEDIA_TYPES.forEach(function(m){WEEK_ORDER.forEach(function(d,i){if(isWorkDay(i))pm[i]+=round5(tPM[m][effDow(i)]*ratios[i]);});});
    bh+='<tr style="background:#fff8e1;"><td><strong>오후 추가</strong></td>'+pm.map(function(v){return'<td class="num">'+fnd(v)+'</td>';}).join('')+'<td class="num"><strong>'+fn(pm.reduce(function(a,b){return a+b;},0))+'</strong></td></tr>';
    var tv=WEEK_ORDER.map(function(_,i){return am[i]+pm[i];});
    bh+=buildPredRow('총 합계',tv,true);
    h+='<div class="table-wrap"><table>'+PTH()+'<tbody>'+bh+'</tbody></table></div></div>';
    return h;
}
function buildScheduleTooltips(type){
    var pdl=getPredDateLabels(),tips={};
    for(var i=0;i<7;i++)tips[i]=[];
    var dayCost={};for(var i=0;i<7;i++)dayCost[i]=0;
    getActiveSchedules().forEach(function(s){
        if(type&&s.type!==type)return;
        var idx=getScheduleWeekIdx(s);
        if(idx===-1)return;
        var dayLabel=pdl[idx];
        var bdParts=[];if(s.breakdown){DB_TYPES.forEach(function(dt){if(s.breakdown[dt]>0)bdParts.push(dt+fn(s.breakdown[dt]));});}
        var tipText=dayLabel+' '+formatHour(s.hour)+' '+fn(s.totalPredicted)+'건';
        if(bdParts.length>1)tipText+=' ('+bdParts.join(' ')+')';
        if(s.adCost)tipText+=' | 광고비 '+s.adCost.toLocaleString()+'만';
        tips[idx].push(tipText);
        if(s.adCost)dayCost[idx]+=s.adCost;
    });
    for(var i=0;i<7;i++){if(dayCost[i]>0&&tips[i].length)tips[i].push('━ 일 합계 광고비: '+dayCost[i].toLocaleString()+'만원');}
    return tips;
}
function buildScheduleTooltipsByDBType(schedType, dbType){
    var pdl=getPredDateLabels(),tips={};
    for(var i=0;i<7;i++)tips[i]=[];
    var dayCost={},dayTotal={};for(var i=0;i<7;i++){dayCost[i]=0;dayTotal[i]=0;}
    getActiveSchedules().forEach(function(s){
        if(schedType&&s.type!==schedType)return;
        var idx=getScheduleWeekIdx(s);
        if(idx===-1)return;
        var v=s.breakdown&&s.breakdown[dbType]?s.breakdown[dbType]:0;
        if(v<=0)return;
        var dayLabel=pdl[idx];
        var tipText=dayLabel+' '+dbType+' '+formatHour(s.hour)+' '+fn(v)+'건';
        if(s.adCost)tipText+=' | 광고비 '+s.adCost.toLocaleString()+'만';
        tips[idx].push(tipText);
        dayTotal[idx]+=v;
        if(s.adCost)dayCost[idx]+=s.adCost;
    });
    for(var i=0;i<7;i++){if(tips[i].length){var summary=[];if(dayTotal[i])summary.push(dbType+' 일합계: '+fn(dayTotal[i])+'건');if(dayCost[i])summary.push('광고비 합계: '+dayCost[i].toLocaleString()+'만원');if(summary.length)tips[i].push('━ '+summary.join(' | '));}}
    return tips;
}
function buildScheduleTooltipsByGroup(schedType, dbTypes){
    var pdl=getPredDateLabels(),tips={};
    for(var i=0;i<7;i++)tips[i]=[];
    var dayCost={},dayTotal={};for(var i=0;i<7;i++){dayCost[i]=0;dayTotal[i]=0;}
    getActiveSchedules().forEach(function(s){
        if(schedType&&s.type!==schedType)return;
        var idx=getScheduleWeekIdx(s);
        if(idx===-1)return;
        var v=0;
        var parts=[];
        dbTypes.forEach(function(dt){var dv=s.breakdown&&s.breakdown[dt]?s.breakdown[dt]:0;v+=dv;if(dv>0)parts.push(dt+' '+fn(dv));});
        if(v<=0)return;
        var dayLabel=pdl[idx];
        var tipText=dayLabel+' '+formatHour(s.hour)+' '+fn(v)+'건'+(parts.length>1?' ('+parts.join(' ')+')':'');
        if(s.adCost)tipText+=' | 광고비 '+s.adCost.toLocaleString()+'만';
        tips[idx].push(tipText);
        dayTotal[idx]+=v;
        if(s.adCost)dayCost[idx]+=s.adCost;
    });
    for(var i=0;i<7;i++){if(tips[i].length){var summary=[];if(dayTotal[i])summary.push('일합계: '+fn(dayTotal[i])+'건');if(dayCost[i])summary.push('광고비 합계: '+dayCost[i].toLocaleString()+'만원');if(summary.length)tips[i].push('━ '+summary.join(' | '));}}
    return tips;
}
function classifyAgeGroup(raw){
    if(raw===null||raw===undefined||raw==='')return'미상';
    var s=String(raw).trim();
    if(s==='')return'미상';
    var n=parseInt(s);
    if(isNaN(n))return'미상';
    if(n>=60)return'60대 이상';
    if(n>=50)return'50대';
    if(n>=40)return'40대';
    if(n>=30)return'30대';
    if(n>=20)return'20대';
    if(n>=10)return'10대';
    return'00대';
}
function classifyDBGroup(dt){if(dt==='톡이즈')return'톡이즈';if(SEC_LANG_TYPES.indexOf(dt)>=0)return'제2외국어';return'영어';}
function classifyMedia(mc){if(!mc)return'일반';var c=mc.toLowerCase();if(c.includes('naver_tb'))return'타임보드';if(c.includes('naver_sp'))return'스페셜';if(c.includes('gfa'))return'GFA';if(c.includes('kakao'))return'카카오';if(c.includes('facebook')||c.includes('insta')||c.includes('meta'))return'메타';if(c.includes('gdn'))return'GDN';if(c.includes('daan'))return'당근';return'일반';}
function classifyMediaForAnalysis(mc){
    var m=classifyMedia(mc);
    return(m==='타임보드'||m==='스페셜')?null:m;
}
function classifyPackage(mc,dbType){
    if(dbType==='톡이즈')return'톡이즈';
    if(mc&&/(^|_)tw/i.test(mc))return'더위크';
    if(SEC_LANG_TYPES.indexOf(dbType)>=0)return dbType;
    return'결합';
}
function classifyStaffDB(p){var d=(p.department||'').trim();if(d.includes('제2외국어'))return'제2외국어';if(d.includes('톡이즈'))return'톡이즈';if(d.includes('뇌새김')){var g=(p.group||'').trim();if(g.includes('톡이즈'))return'톡이즈';if(g.includes('제2')||g.includes('2외')||g.includes('일본')||g.includes('중국'))return'제2외국어';var sg=classifyStaffGroup(p);if(sg==='H')return null;if(sg)return'영어';}return null;}
function classifyStaffGroup(p){var g=(p.group||'').trim().toUpperCase();if(!g)return null;if(g.includes('H'))return'H';if(g.includes('A'))return'A';if(g.includes('B'))return'B';if(g.includes('C'))return'C';if(g.includes('D'))return'D';if(g.includes('N'))return'C';return null;}
function downloadPackageMediaExcel(){
    var pm=buildPackageMediaWS();
    if(!pm){alert('집계할 데이터가 없습니다.');return;}
    var wb=XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb,pm.ws,'패키지별 매체별 DB 유입');
    XLSX.writeFile(wb,'패키지별_매체별_DB유입_'+pm.range.startStr+'_'+pm.range.endStr+'.xlsx');
}
function effDow(i){
    return isWeekdayHoliday(i)?('H'+WEEK_ORDER[i]):WEEK_ORDER[i];
}
function ensureAgg(){
    if(!aggDirty&&aggCache)return;
    var byDt={},byDtMedia={},byDtMediaPeriod={};
    var weekStartCache={};
    function ws(ds){if(weekStartCache[ds])return weekStartCache[ds];var w=getWeekStart(ds);weekStartCache[ds]=w;return w;}
    allData.forEach(function(d){
        if(d.isTimeboard||d.isSpecial)return;
        var dt=d.dbType,m=d.media,dow=d.dayOfWeek;
        // 평일 공휴일 레코드는 요일 평균에서 제외 (공휴일은 별도 50% 로직 적용)
        if(!recInflowHoli(d)){
            var ows=ws(d.dateStr);
            if(!byDt[dt])byDt[dt]={};
            if(!byDt[dt][dow])byDt[dt][dow]={};
            byDt[dt][dow][ows]=(byDt[dt][dow][ows]||0)+1;
            if(!byDtMedia[dt])byDtMedia[dt]={};
            if(!byDtMedia[dt][m])byDtMedia[dt][m]={};
            if(!byDtMedia[dt][m][dow])byDtMedia[dt][m][dow]={};
            byDtMedia[dt][m][dow][ows]=(byDtMedia[dt][m][dow][ows]||0)+1;
        }
        // 기간(오전/오후)별 (배치일 기준) — 평일 공휴일 제외
        if(!recBatchHoli(d)){
            var bws=ws(d.batchDate),bdow=d.batchDayOfWeek,p=d.batchPeriod;
            if(!byDtMediaPeriod[dt])byDtMediaPeriod[dt]={};
            if(!byDtMediaPeriod[dt][m])byDtMediaPeriod[dt][m]={};
            if(!byDtMediaPeriod[dt][m][p])byDtMediaPeriod[dt][m][p]={};
            if(!byDtMediaPeriod[dt][m][p][bdow])byDtMediaPeriod[dt][m][p][bdow]={};
            byDtMediaPeriod[dt][m][p][bdow][bws]=(byDtMediaPeriod[dt][m][p][bdow][bws]||0)+1;
        }
    });
    aggCache={byDt:byDt,byDtMedia:byDtMedia,byDtMediaPeriod:byDtMediaPeriod};
    aggDirty=false;
}
function extractPackage(mc){
    if(!mc)return'unknown';
    var c=mc.toLowerCase();
    // naver_tb_ 또는 naver_sp_ 뒤의 첫 번째 세그먼트(브랜드명)만 추출
    var m=c.match(/naver_(?:tb|sp)_([^_]+)/i);
    if(m)return m[1];
    return c.split('_')[0]||'unknown';
}
function fn(v){return typeof v==='number'&&!isNaN(v)?v.toLocaleString():v;}
function fnd(v){return(v==null||v===''||v===0)?'-':(typeof v==='number'?v.toLocaleString():v);}
function formatDate(d){if(!d)return'';return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function formatHour(h){if(h===null||h===undefined)return'미상';var p=h<12?'AM':'PM';var d=h===0?12:h>12?h-12:h;return d+p;}
function formatWeekRangeLabel(satStr){
    var s=new Date(satStr+'T00:00:00'),f=new Date(s);f.setDate(s.getDate()+6);
    function md(d){return(d.getMonth()+1)+'/'+String(d.getDate()).padStart(2,'0');}
    return md(s)+'(토)~'+md(f)+'(금)';
}
function getActiveSchedules(){var wd=getNextWeekDates(),from=predMode==='week'?wkToday():'';return schedules.filter(function(s){var dd=getScheduleDistDate(s);return dd&&wd.indexOf(dd)>=0&&dd>=from;});}
function getActualInflowSummary(){
    if(!actualInflowData.length)return null;
    var byLang={'영어':0,'제2외국어':0,'톡이즈':0};
    var byMedia={};
    var byLangMedia={'영어':{},'제2외국어':{},'톡이즈':{}};
    actualInflowData.forEach(function(d){
        var lang=d.dbGroup==='영어'?'영어':d.dbGroup==='톡이즈'?'톡이즈':'제2외국어';
        byLang[lang]++;
        if(!byMedia[d.media])byMedia[d.media]=0;
        byMedia[d.media]++;
        if(!byLangMedia[lang][d.media])byLangMedia[lang][d.media]=0;
        byLangMedia[lang][d.media]++;
    });
    return{byLang:byLang,byMedia:byMedia,byLangMedia:byLangMedia,total:actualInflowData.length};
}
function getAdjustDayRatios(dts,cat){
    if(!cat||!manualAdjust[cat])return WEEK_ORDER.map(function(){return 1;});
    var raw=getMediaDOWTotal(dts);
    var adjusted=applyManualAdjust(raw,cat);
    return raw.map(function(v,i){return v>0?adjusted[i]/v:1;});
}
function getAdjustDayRatiosMulti(dts){
    var raw=WEEK_ORDER.map(function(){return 0;}),adj=WEEK_ORDER.map(function(){return 0;});
    dts.forEach(function(dt){
        var r=getMediaDOWTotal(dt),a=manualAdjust[dt]?applyManualAdjust(r,dt):r.slice();
        for(var i=0;i<7;i++){raw[i]+=r[i];adj[i]+=a[i];}
    });
    return raw.map(function(v,i){return v>0?adj[i]/v:1;});
}
function getAgeDailyTable(){
    // 최근 1주(토~금) 범위 계산
    var allDates={};
    allData.forEach(function(d){if(!d.isTimeboard&&!d.isSpecial)allDates[d.dateStr]=true;});
    var sorted=Object.keys(allDates).sort();
    if(!sorted.length)return{dates:[],table:{}};
    // 마지막 날짜에서 해당 주의 토요일 찾기
    var last=new Date(sorted[sorted.length-1]+'T00:00:00');
    var dow=last.getDay();
    var satOffset=(dow>=6)?dow-6:(dow+1); // 현재 요일에서 토요일까지 거리
    var sat=new Date(last);sat.setDate(last.getDate()-satOffset);
    var fri=new Date(sat);fri.setDate(sat.getDate()+6);
    var satStr=formatDate(sat),friStr=formatDate(fri);
    // 해당 주의 날짜만 필터
    var dates=sorted.filter(function(ds){return ds>=satStr&&ds<=friStr;});
    var table={};
    AGE_GROUPS.forEach(function(ag){table[ag]={};dates.forEach(function(ds){table[ag][ds]=0;});});
    allData.forEach(function(d){
        if(d.isTimeboard||d.isSpecial)return;
        if(d.dateStr<satStr||d.dateStr>friStr)return;
        var ag=classifyAgeGroup(d.age);
        if(table[ag]&&table[ag].hasOwnProperty(d.dateStr))table[ag][d.dateStr]++;
    });
    return{dates:dates,table:table};
}
function getBatchDOWDateCounts(p){return _aggMemoGet('bdc|'+p,function(){return _raw_getBatchDOWDateCounts(p);});}
function getDBTypeBreakdown(){var m={};DB_TYPES.forEach(function(t){m[t]=0;});allData.forEach(function(d){if(!d.isTimeboard&&!d.isSpecial)m[d.dbType]++;});return m;}
function getDOWAverageByType(){return _aggMemoGet('dowAvg',_raw_getDOWAverageByType);}
function getDailyForecast(periodData,sortedKeys,selectedWk,dow,lang,media){
    var idx=sortedKeys.indexOf(selectedWk);
    if(idx<=0)return null;
    var prior=[];
    for(var i=0;i<idx;i++){
        var w=sortedKeys[i];
        if(periodData[w]&&periodData[w][dow])prior.push(periodData[w][dow][lang][media]);
    }
    if(!prior.length)return null;
    return smartPredict(prior);
}
function getDailySummary(){var m={};allData.forEach(function(d){if(!m[d.dateStr]){m[d.dateStr]={date:d.inflowDate,dateStr:d.dateStr,total:0};DB_TYPES.forEach(function(t){m[d.dateStr][t]=0;});m[d.dateStr]['타임보드']=0;m[d.dateStr]['스페셜']=0;}var r=m[d.dateStr];if(d.isTimeboard)r['타임보드']++;else if(d.isSpecial)r['스페셜']++;else r[d.dbType]++;r.total++;});return Object.values(m).sort(function(a,b){return a.date-b.date;});}
function getDowLangMediaByWeek(){return _aggMemoGet('dlmw',_raw_getDowLangMediaByWeek,true);}
function getGlobalDOWDateCounts(){return _aggMemoGet('gdc',_raw_getGlobalDOWDateCounts);}
function getLastInflowDateStr(){return _aggMemoGet('lastDs',function(){var mx='';for(var i=0;i<allData.length;i++){var s=allData[i].dateStr;if(s&&s>mx&&/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(s))mx=s;}return mx;});}
function getMediaDOWTable(f){return _aggMemoGet('mdt|'+f,function(){return _raw_getMediaDOWTable(f);});}
function getMediaDOWTableByPeriod(f,p){return _aggMemoGet('mdtp|'+f+'|'+p,function(){return _raw_getMediaDOWTableByPeriod(f,p);});}
function getMediaDOWTotal(dts){
    dts=Array.isArray(dts)?dts:[dts];
    var tAM=smartMediaDOWByPeriod(dts,'오전');
    var tPM=smartMediaDOWByPeriod(dts,'오후');
    var tAll=smartMediaDOW(dts);
    return WEEK_ORDER.map(function(d,i){
        var s=0,ed=effDow(i);
        if(!isWorkDay(i)){MEDIA_TYPES.forEach(function(m){s+=tAll[m][ed];});}
        else{MEDIA_TYPES.forEach(function(m){s+=tAM[m][ed]+tPM[m][ed];});}
        return s;
    });
}
function getMediaGroupBreakdown(){var m={};MEDIA_TYPES.forEach(function(t){m[t]=0;});allData.forEach(function(d){if(!d.isTimeboard&&!d.isSpecial&&m.hasOwnProperty(d.media))m[d.media]++;});return m;}
function getNextWeekDates(){
    var key=allData.length+'_'+(allData.length?allData[allData.length-1].dateStr:'');
    if(_nwdCache&&_nwCacheKey===key)return _nwdCache;
    var r=getNextWeekRange(),d=[];for(var i=0;i<7;i++){var x=new Date(r.start);x.setDate(x.getDate()+i);d.push(formatDate(x));}
    _nwdCache=d;_nwCacheKey=key;return d;
}
function getNextWeekRange(){
    // 이번 주 일일 보정 모드: 오늘이 들어 있는 토~금
    if(predMode==='week'){var ws0=new Date(getWeekStart(wkToday())+'T00:00:00'),we0=new Date(ws0);we0.setDate(ws0.getDate()+6);return{start:ws0,end:we0};}
    // 데이터의 마지막 유입일 기준, 그 다음날부터 바로 돌아오는 토~금
    var lastDate=null;
    var lastDs=predDropLast?predWeekAnchor():(allData.length?getLastInflowDateStr():'');
    if(lastDs)lastDate=new Date(lastDs+'T00:00:00');
    if(!lastDate){lastDate=new Date();lastDate.setHours(0,0,0,0);}
    // lastDate 다음날부터 가장 가까운 토요일 찾기
    var after=new Date(lastDate);after.setDate(after.getDate()+1);
    var dw=after.getDay();
    var ds=(6-dw+7)%7; // 토요일까지 남은 일수 (이미 토요일이면 0)
    var ns=new Date(after);ns.setDate(after.getDate()+ds);
    var nf=new Date(ns);nf.setDate(ns.getDate()+6);
    return{start:ns,end:nf};
}
function getOverlapDateHours(type){
    var fn=type==='timeboard'?function(d){return d.isTimeboard;}:function(d){return d.isSpecial;};
    var pkgMap1={};
    allData.filter(fn).forEach(function(d){
        var hr=d.broadcastHour!==null?d.broadcastHour:'unknown';
        var k=d.dateStr+'|'+hr;
        var pkg=extractPackage(d.mediaCode);
        if(!pkgMap1[k])pkgMap1[k]={};
        pkgMap1[k][pkg]=true;
    });
    var exclude={};
    Object.keys(pkgMap1).forEach(function(k){
        if(Object.keys(pkgMap1[k]).length>=2)exclude[k]=true;
    });
    return exclude;
}
function getPackageMediaBreakdown(){
    var range=getRecentWeekRange();if(!range)return null;
    var counts={};
    PKG_MEDIA_ROWS.forEach(function(m){counts[m]={};PKG_COLS.forEach(function(p){counts[m][p]=0;});});
    allData.forEach(function(d){
        if(d.isTimeboard||d.isSpecial)return;
        if(PKG_MEDIA_ROWS.indexOf(d.media)<0)return;
        if(d.dateStr<range.startStr||d.dateStr>range.endStr)return;
        var pkg=classifyPackage(d.mediaCode,d.dbType);
        counts[d.media][pkg]++;
    });
    return{range:range,counts:counts};
}
function getPredDateLabels(){
    var nw=getNextWeekRange(),labels=[];
    for(var i=0;i<7;i++){var d=new Date(nw.start);d.setDate(d.getDate()+i);labels.push((d.getMonth()+1)+'/'+d.getDate()+'('+DAY_NAMES[d.getDay()]+')');}
    return labels;
}
function getPredictionForDates(dates){
    if(!lastPredData||!lastPredData.regularData)return null;
    var rd=lastPredData.regularData;
    var weekDates=getNextWeekDates();
    var result={byLang:{'영어':0,'제2외국어':0,'톡이즈':0},total:0,byLangMedia:{'영어':{},'제2외국어':{},'톡이즈':{}}};
    var tbG=lastPredData.tbByGroup||{},spG=lastPredData.spByGroup||{};
    // 매체별 예상 수량 계산
    var engMedia=getSmartMediaDOWTable('영어');
    var secMediaAll=getSmartMediaDOWTableForGroup(SEC_LANG_TYPES);
    var talkMedia=getSmartMediaDOWTable('톡이즈');
    dates.forEach(function(dateStr){
        var idx=weekDates.indexOf(dateStr);
        if(idx===-1)return;
        var dow=WEEK_ORDER[idx];
        var eng=(rd['영어']||[])[idx]||0;
        var sec=(rd['제2외국어']||[])[idx]||0;
        var talk=(rd['톡이즈']||[])[idx]||0;
        eng+=((tbG['영어']||[])[idx]||0)+((spG['영어']||[])[idx]||0);
        sec+=((tbG['제2외국어']||[])[idx]||0)+((spG['제2외국어']||[])[idx]||0);
        talk+=((tbG['톡이즈']||[])[idx]||0)+((spG['톡이즈']||[])[idx]||0);
        result.byLang['영어']+=eng;
        result.byLang['제2외국어']+=sec;
        result.byLang['톡이즈']+=talk;
        result.total+=eng+sec+talk;
        // 매체별 누적
        MEDIA_TYPES.forEach(function(m){
            if(!result.byLangMedia['영어'][m])result.byLangMedia['영어'][m]=0;
            if(!result.byLangMedia['제2외국어'][m])result.byLangMedia['제2외국어'][m]=0;
            if(!result.byLangMedia['톡이즈'][m])result.byLangMedia['톡이즈'][m]=0;
            result.byLangMedia['영어'][m]+=(engMedia[m]||{})[dow]||0;
            result.byLangMedia['제2외국어'][m]+=(secMediaAll[m]||{})[dow]||0;
            result.byLangMedia['톡이즈'][m]+=(talkMedia[m]||{})[dow]||0;
        });
    });
    return result;
}
function getRecentWeekRange(){
    var lastDate=null;
    allData.forEach(function(d){if(d.dateStr){var dd=new Date(d.dateStr+'T00:00:00');if(!lastDate||dd>lastDate)lastDate=dd;}});
    if(!lastDate)return null;
    var startDate=new Date(lastDate);startDate.setDate(startDate.getDate()-6);
    return{start:startDate,end:lastDate,startStr:formatDate(startDate),endStr:formatDate(lastDate)};
}
function getScheduleDistDate(s){if(!s.schedDate)return null;if(s.hour!==null&&s.hour>=DIST_CUTOFF_HOUR){var d=new Date(s.schedDate+'T00:00:00');d.setDate(d.getDate()+1);return formatDate(d);}return s.schedDate;}
function getScheduleOrigWeekIdx(s){var wd=getNextWeekDates();return s.schedDate?wd.indexOf(s.schedDate):-1;}
function getScheduleWeekIdx(s){var wd=getNextWeekDates();var dd=getScheduleDistDate(s);return dd?wd.indexOf(dd):-1;}
function getSmartMediaDOWTable(f){return wkOverride(_aggMemoGet('smdt|'+f+'|'+workingDayToggle.join(','),function(){return _raw_getSmartMediaDOWTable(f);}),f,'');}
function getSmartMediaDOWTableByPeriod(f,p){return wkOverride(_aggMemoGet('smdtp|'+f+'|'+p+'|'+workingDayToggle.join(','),function(){return _raw_getSmartMediaDOWTableByPeriod(f,p);}),f,p);}
function getSmartMediaDOWTableByPeriodForGroup(dts,p){var r={};MEDIA_TYPES.forEach(function(m){r[m]={};WEEK_ORDER.forEach(function(d){r[m][d]=0;});[1,2,3,4,5].forEach(function(d){r[m]['H'+d]=0;});});dts.forEach(function(dt){var t=getSmartMediaDOWTableByPeriod(dt,p);MEDIA_TYPES.forEach(function(m){WEEK_ORDER.forEach(function(d){r[m][d]+=t[m][d];});[1,2,3,4,5].forEach(function(d){r[m]['H'+d]+=t[m]['H'+d];});});});return r;}
function getSmartMediaDOWTableForGroup(dts){var r={};MEDIA_TYPES.forEach(function(m){r[m]={};WEEK_ORDER.forEach(function(d){r[m][d]=0;});[1,2,3,4,5].forEach(function(d){r[m]['H'+d]=0;});});dts.forEach(function(dt){var t=getSmartMediaDOWTable(dt);MEDIA_TYPES.forEach(function(m){WEEK_ORDER.forEach(function(d){r[m][d]+=t[m][d];});[1,2,3,4,5].forEach(function(d){r[m]['H'+d]+=t[m]['H'+d];});});});return r;}
function getSpecialTimeAverage(type){var fn=type==='timeboard'?function(d){return d.isTimeboard;}:function(d){return d.isSpecial;};var overlap=getOverlapDateHours(type);var hm={},dh={},perDate={};allData.filter(fn).forEach(function(d){var k=d.broadcastHour!==null?d.broadcastHour:'unknown';if(isOverlap(overlap,d.dateStr,k))return;if(!hm[k]){hm[k]=0;dh[k]={};perDate[k]={};}hm[k]++;dh[k][d.dateStr]=true;if(!perDate[k][d.dateStr])perDate[k][d.dateStr]=0;perDate[k][d.dateStr]++;});var r={};Object.keys(hm).forEach(function(k){var dates=Object.keys(dh[k]);var validDates=dates.filter(function(ds){return perDate[k][ds]>3;});if(!validDates.length)validDates=dates;var validSum=validDates.reduce(function(s,ds){return s+perDate[k][ds];},0);r[k]=Math.round(validSum/validDates.length);});return r;}
function getWeekStart(ds){var d=new Date(ds+'T00:00:00'),dw=d.getDay(),df=(dw===6)?0:(dw+1);var s=new Date(d);s.setDate(d.getDate()-df);return formatDate(s);}
function getWorkingSecStaffForDate(ds){return getWorkingStaffForDate(ds,'제2외국어');}
function getWorkingStaffByGroupForDate(ds,grp){return _countStaffOnDate(ds,function(p){return classifyStaffGroup(p)===grp&&classifyStaffDB(p)==='영어';});}
function getWorkingStaffForDate(ds,cat){return _countStaffOnDate(ds,function(p){return classifyStaffDB(p)===cat;});}
function hasAnyAdjust(){
    for(var i=0;i<ADJUST_CATS.length;i++){
        var a=manualAdjust[ADJUST_CATS[i]];
        if(a&&(a.level!==0||(Number(a.offset)||0)!==0))return true;
    }
    return false;
}
function hasGroupAdjust(dts){return dts.some(function(dt){var a=manualAdjust[dt];return a&&(a.level!==0||(Number(a.offset)||0)!==0);});}
function hasTableData(td){return MEDIA_TYPES.some(function(m){return WEEK_ORDER.some(function(d){return td[m][d]>0;});});}
function isOverlap(overlap,dateStr,hr){return overlap[dateStr+'|'+hr];}
function isPredHoliday(i){
    var wd=getNextWeekDates();
    return !!(wd&&wd[i]&&KR_HOLI_SET.has(wd[i]));
}
function isTimeboard(mc){return mc&&mc.toLowerCase().includes('naver_tb');}
function isWeekdayHoliday(i){
    return i>=2&&i<=6&&isPredHoliday(i);
}
function isWorkDay(i){
    if(isWeekdayHoliday(i)){
        var wd=getNextWeekDates();
        return !holidayClosed[wd[i]];
    }
    return !!workingDayToggle[i];
}
function isWorkingStatus(v){if(v===null||v===undefined)return false;var s=String(v).trim();if(s===''||s==='-')return false;if(/^(연|휴|공|병|경|무|파견|교육|출장)/.test(s))return false;return true;}
function makeTH(firstCol,labels){return'<thead><tr><th>'+firstCol+'</th>'+labels.map(function(l){return'<th class="num">'+l+'</th>';}).join('')+'<th class="num">합계</th></tr></thead>';}
function offDispFactor(i){
    if(!isWorkDay(i)&&!isWeekdayHoliday(i)){
        var consecutive=(i>0&&!isWorkDay(i-1))||(i<6&&!isWorkDay(i+1));
        if(consecutive)return 0.5;
    }
    return 1;
}
function predFullLastDs(){var mx='';for(var i=0;i<allDataFull.length;i++){var s=allDataFull[i].dateStr;if(s>mx)mx=s;}return mx;}
function predWeekAnchor(){var L=predFullLastDs();return predCutoff&&predCutoff<L?predCutoff:L;}
function recBatchHoli(d){return d.batchDayOfWeek>=1&&d.batchDayOfWeek<=5&&KR_HOLI_SET.has(d.batchDate);}
function recInflowHoli(d){return d.dayOfWeek>=1&&d.dayOfWeek<=5&&KR_HOLI_SET.has(d.dateStr);}
function refreshPredictions(){
    updateTotalPrediction();updateTierPrediction();updateShareTab();
}
function removeOutliers(arr){
    if(arr.length<3)return arr;
    var sorted=arr.slice().sort(function(a,b){return a-b;});
    var median=sorted[Math.floor(sorted.length/2)];
    if(median===0)return arr;
    var filtered=arr.filter(function(v){return v>=median*0.5;});
    return filtered.length>=2?filtered:arr;
}
function renderChart(id,type,data,extra,localPlugins){if(charts[id])charts[id].destroy();var el=document.getElementById(id);if(!el)return;var opts={responsive:true,maintainAspectRatio:true,plugins:{legend:{position:type==='doughnut'?'right':'top',labels:{font:{size:11}}}}};if(extra)Object.keys(extra).forEach(function(k){if(k==='plugins'){Object.keys(extra.plugins).forEach(function(pk){opts.plugins[pk]=extra.plugins[pk];});}else{opts[k]=extra[k];}});var cfg={type:type,data:data,options:opts};if(localPlugins)cfg.plugins=localPlugins;charts[id]=new Chart(el.getContext('2d'),cfg);}
function renderDiffCell(v){var cls=v>=0?'diff-positive':'diff-negative';return'<td class="'+cls+'">'+(v>=0?'+':'')+fn(v)+'</td>';}
function renderShareCharts(){
    if(!lastPredData.regularData)return;
    var rd=lastPredData.regularData,pdl=getPredDateLabels();
    var barPlugins=_dlAvail?[ChartDataLabels,stackTotalPlugin]:[stackTotalPlugin];
    var piePlugins=_dlAvail?[ChartDataLabels,doughnutCenterPlugin]:[doughnutCenterPlugin];
    var stackOpts={scales:{x:{stacked:true},y:{stacked:true}},plugins:{legend:{position:'bottom',labels:{font:{size:11}}},datalabels:_barDL.datalabels}};
    var pieOpts={plugins:{legend:{position:'bottom',labels:{font:{size:11}}},datalabels:_pieDL.datalabels}};

    // ===== 종합 탭 차트 =====
    renderChart('shareStackChart','bar',{
        labels:pdl,
        datasets:[
            {label:'영어',data:rd['영어'],backgroundColor:COLORS['영어']},
            {label:'제2외국어',data:rd['제2외국어'],backgroundColor:COLORS['제2외국어']},
            {label:'톡이즈',data:rd['톡이즈']||WEEK_ORDER.map(function(){return 0;}),backgroundColor:COLORS['톡이즈']},
            {label:'타임보드',data:lastPredData.tbByDay,backgroundColor:COLORS['타임보드']},
            {label:'스페셜',data:lastPredData.spByDay,backgroundColor:COLORS['스페셜']}
        ]
    },stackOpts,barPlugins);

    var engT=rd['영어'].reduce(function(a,b){return a+b;},0);
    var secT=rd['제2외국어'].reduce(function(a,b){return a+b;},0);
    var talkT=(rd['톡이즈']||[]).reduce(function(a,b){return a+b;},0);
    var tbT=lastPredData.tbByDay.reduce(function(a,b){return a+b;},0);
    var spT=lastPredData.spByDay.reduce(function(a,b){return a+b;},0);
    var pieData=[engT,secT,talkT,tbT,spT].filter(function(v){return v>0;});
    var pieLabels=['영어','제2외국어','톡이즈','타임보드','스페셜'].filter(function(_,i){return[engT,secT,talkT,tbT,spT][i]>0;});
    var pieColors=[COLORS['영어'],COLORS['제2외국어'],COLORS['톡이즈'],COLORS['타임보드'],COLORS['스페셜']].filter(function(_,i){return[engT,secT,talkT,tbT,spT][i]>0;});
    renderChart('sharePieChart','doughnut',{labels:pieLabels,datasets:[{data:pieData,backgroundColor:pieColors}]},pieOpts,piePlugins);

    // ===== 영어+제2외 탭 차트 =====
    if(document.getElementById('shareBrainStackChart')){
        renderChart('shareBrainStackChart','bar',{
            labels:pdl,
            datasets:[
                {label:'영어',data:rd['영어'],backgroundColor:COLORS['영어']},
                {label:'제2외국어',data:rd['제2외국어'],backgroundColor:COLORS['제2외국어']}
            ]
        },stackOpts,barPlugins);
        renderChart('shareBrainPieChart','doughnut',{
            labels:['영어','제2외국어'].filter(function(_,i){return[engT,secT][i]>0;}),
            datasets:[{data:[engT,secT].filter(function(v){return v>0;}),backgroundColor:[COLORS['영어'],COLORS['제2외국어']].filter(function(_,i){return[engT,secT][i]>0;})}]
        },pieOpts,piePlugins);
    }

    // ===== 톡이즈 탭 차트 =====
    if(document.getElementById('shareTalkizChart')){
        renderChart('shareTalkizChart','bar',{
            labels:pdl,
            datasets:[{label:'톡이즈',data:rd['톡이즈']||WEEK_ORDER.map(function(){return 0;}),backgroundColor:COLORS['톡이즈']}]
        },{plugins:{legend:{position:'bottom',labels:{font:{size:11}}},datalabels:_barDL.datalabels}},barPlugins);
        // 톡이즈 매체 파이 차트
        var talkMedia=getSmartMediaDOWTable('톡이즈');
        var tmLabels=[],tmData=[],tmColors=[];
        MEDIA_TYPES.forEach(function(m){
            var total=WEEK_ORDER.reduce(function(s,d){return s+talkMedia[m][d];},0);
            if(total>0){tmLabels.push(m);tmData.push(total);tmColors.push(MEDIA_COLORS[m]);}
        });
        if(tmData.length)renderChart('shareTalkizPieChart','doughnut',{labels:tmLabels,datasets:[{data:tmData,backgroundColor:tmColors}]},pieOpts,piePlugins);
    }
}
function round5(v){return Math.round(v/5)*5;}
function smartMediaDOW(dts){var arr=typeof dts==='string'?[dts]:dts;return arr.length===1?getSmartMediaDOWTable(arr[0]):getSmartMediaDOWTableForGroup(arr);}
function smartMediaDOWByPeriod(dts,p){var arr=typeof dts==='string'?[dts]:dts;return arr.length===1?getSmartMediaDOWTableByPeriod(arr[0],p):getSmartMediaDOWTableByPeriodForGroup(arr,p);}
function smartPredict(wv){wv=removeOutliers(wv);if(!wv.length)return 0;if(wv.length===1)return round5(wv[0]);var n=wv.length,a=0.35,ew=wv[0];for(var i=1;i<n;i++)ew=a*wv[i]+(1-a)*ew;var sx=0,sy=0,sxy=0,sx2=0;for(var i=0;i<n;i++){sx+=i;sy+=wv[i];sxy+=i*wv[i];sx2+=i*i;}var dn=n*sx2-sx*sx,sl=dn?((n*sxy-sx*sy)/dn):0;return Math.max(0,round5(0.6*ew+0.4*(ew+sl)));}
function updateAdjustBadge(){
    var el=document.getElementById('adjustBadge');
    if(!el)return;
    if(!hasAnyAdjust()){el.style.display='none';el.textContent='';return;}
    var parts=[];
    ADJUST_CATS.forEach(function(cat){
        var a=manualAdjust[cat]||{level:0,offset:0};
        if(a.level===0&&!a.offset)return;
        var seg=cat+' ';
        if(a.level!==0){var L=ADJUST_LEVELS.find(function(x){return x.v===a.level;});if(L)seg+=L.pct;}
        if(a.offset){seg+=(a.level!==0?' ':'')+(a.offset>0?'+':'')+a.offset+'개';}
        parts.push(seg);
    });
    el.textContent='⚡ 수동 조정 반영: '+parts.join(' / ');
    el.style.display='';
}
function updateShareTab(){
    if(!allData.length||!lastPredData.regularData)return;
    var nw=getNextWeekRange(),rd=lastPredData.regularData,pdl=getPredDateLabels();
    var startStr=formatDate(nw.start),endStr=formatDate(nw.end);
    var startD=nw.start,endD=nw.end;

    // KPI calculations
    var engWeek=rd['영어'].reduce(function(a,b){return a+b;},0);
    var secWeek=rd['제2외국어'].reduce(function(a,b){return a+b;},0);
    var talkWeek=rd['톡이즈']?rd['톡이즈'].reduce(function(a,b){return a+b;},0):0;
    var tbWeek=lastPredData.tbByDay.reduce(function(a,b){return a+b;},0);
    var spWeek=lastPredData.spByDay.reduce(function(a,b){return a+b;},0);
    var totalWeek=lastPredData.grandTotal;
    var totalWeekday=WEEK_ORDER.slice(2,7).map(function(_,i){return lastPredData.totals[i+2];});
    var totalWeekdayAvg=totalWeekday.length?Math.round(totalWeekday.reduce(function(a,b){return a+b;},0)/totalWeekday.length):0;
    // KPI 합계/평일 일평균 (TB+SP 포함, 주요 테이블 "영어 합계" 행과 동일 기준)
    var _kz7=WEEK_ORDER.map(function(){return 0;});
    var _kTbG=lastPredData.tbByGroup||{},_kSpG=lastPredData.spByGroup||{};
    function _kArr(key){return (rd[key]||_kz7).map(function(v,i){return v+((_kTbG[key]||_kz7)[i]||0)+((_kSpG[key]||_kz7)[i]||0);});}
    var engTotArr=_kArr('영어'),secTotArr=_kArr('제2외국어'),talkTotArr=_kArr('톡이즈');
    function _kSum(a){return a.reduce(function(s,v){return s+v;},0);}
    var engTotalWeek=_kSum(engTotArr),secTotalWeek=_kSum(secTotArr),talkTotalWeek=_kSum(talkTotArr);
    var engWeekdayAvg=Math.round(_kSum(engTotArr.slice(2,7))/5);
    var secWeekdayAvg=Math.round(_kSum(secTotArr.slice(2,7))/5);
    var talkWeekdayAvgK=Math.round(_kSum(talkTotArr.slice(2,7))/5);

    var tbTips2=buildScheduleTooltips('timeboard'),spTips2=buildScheduleTooltips('special');
    var tbTips2Eng=buildScheduleTooltipsByDBType('timeboard','영어'),spTips2Eng=buildScheduleTooltipsByDBType('special','영어');
    var tbTips2Sec=buildScheduleTooltipsByGroup('timeboard',SEC_LANG_TYPES),spTips2Sec=buildScheduleTooltipsByGroup('special',SEC_LANG_TYPES);
    var tbTips2Talk=buildScheduleTooltipsByDBType('timeboard','톡이즈'),spTips2Talk=buildScheduleTooltipsByDBType('special','톡이즈');
    function shareRow(label,vals,cls,tips){
        var rt=vals.reduce(function(a,b){return a+b;},0);
        return'<tr'+(cls?' class="'+cls+'"':'')+'><td>'+label+'</td>'+vals.map(function(v,i){
            if(tips&&tips[i]&&tips[i].length){return'<td class="has-tip">'+(v?v.toLocaleString():'-')+'<div class="tip-box">'+tips[i].join('<br>')+'</div></td>';}
            return'<td>'+(v?v.toLocaleString():'-')+'</td>';
        }).join('')+'<td>'+rt.toLocaleString()+'</td></tr>';
    }

    // ========== Helper: 공통 배너/KPI/퀵버튼 ==========
    function buildBanner(){
        var startDow=DAY_NAMES[nw.start.getDay()],endDow=DAY_NAMES[nw.end.getDay()];
        var bh='<div class="share-banner">';
        bh+='<div><h2>'+startStr+' ('+startDow+') ~ '+endStr+' ('+endDow+') DB 유입 예상</h2>';
        bh+='<div class="date-badge">AI 추세 분석 기반 | 작성일 '+formatDate(new Date())+'</div></div>';
        bh+='<div class="banner-logo"><img src="logo.png" alt="WM"></div>';
        bh+='</div>';
        return bh;
    }
    function buildKPIs(){
        var kh='<div class="share-kpis" style="grid-template-columns:repeat(4,1fr);">';
        kh+='<div class="share-kpi accent-red"><div class="kpi-label">주간 총 예상</div><div class="kpi-value">'+totalWeek.toLocaleString()+'</div><div class="kpi-sub">전체 DB 합계</div></div>';
        kh+='<div class="share-kpi"><div class="kpi-label">영어</div><div class="kpi-value">'+engTotalWeek.toLocaleString()+'</div><div class="kpi-sub">주간 합계</div></div>';
        kh+='<div class="share-kpi accent-green"><div class="kpi-label">제2외국어</div><div class="kpi-value">'+secTotalWeek.toLocaleString()+'</div><div class="kpi-sub">주간 합계</div></div>';
        kh+='<div class="share-kpi accent-purple"><div class="kpi-label">톡이즈</div><div class="kpi-value">'+talkTotalWeek.toLocaleString()+'</div><div class="kpi-sub">주간 합계</div></div>';
        kh+='<div class="share-kpi accent-teal"><div class="kpi-label">평일 일평균</div><div class="kpi-value">'+totalWeekdayAvg.toLocaleString()+'</div><div class="kpi-sub">월~금 평균</div></div>';
        kh+='<div class="share-kpi"><div class="kpi-label">평일 영어 일평균</div><div class="kpi-value">'+engWeekdayAvg.toLocaleString()+'</div><div class="kpi-sub">월~금 평균</div></div>';
        kh+='<div class="share-kpi accent-green"><div class="kpi-label">평일 제2외국어 일평균</div><div class="kpi-value">'+secWeekdayAvg.toLocaleString()+'</div><div class="kpi-sub">월~금 평균</div></div>';
        kh+='<div class="share-kpi accent-purple"><div class="kpi-label">평일 톡이즈 일평균</div><div class="kpi-value">'+talkWeekdayAvgK.toLocaleString()+'</div><div class="kpi-sub">월~금 평균</div></div>';
        kh+='</div>';
        return kh;
    }
    function buildQuickNav(prefix){
        var qh='<div class="quick-nav">';
        var dailyLabel=prefix==='brain-'?'일별 영어+제2외 예상':prefix==='talkiz-'?'일별 톡이즈 예상':'일별 종합 예상';
        qh+='<div class="quick-btn" onclick="scrollToSection(\''+prefix+'sec-daily\')">'+dailyLabel+'</div>';
        if(getActiveSchedules().length&&prefix!=='talkiz-')qh+='<div class="quick-btn" onclick="scrollToSection(\''+prefix+'sec-schedule\')">타임보드/스페셜 집행계획</div>';
        qh+='<div class="quick-btn" onclick="scrollToSection(\''+prefix+'sec-media\')">매체별 예상 요약</div>';
        var groupLabel=prefix==='talkiz-'?'톡이즈 1인 분배':'등급별 1인 예상 분배';
        if(attendanceData.length)qh+='<div class="quick-btn" onclick="scrollToSection(\''+prefix+'sec-group\')">'+groupLabel+'</div>';
        if(prefix!=='talkiz-'&&lastPredData.tierDailyEng)qh+='<div class="quick-btn" onclick="scrollToSection(\'share-sec-tier\')">계열별 예상 유입</div>';
        if(actualInflowData.length)qh+='<div class="quick-btn" onclick="scrollToSection(\''+prefix+'sec-actual\')">실제 유입 분석</div>';
        qh+='</div>';
        return qh;
    }

    // ========== Helper: 시간표 빌더 ==========
    function buildTimetable(){
        var th='<div class="share-section" id="total-sec-schedule">';
        th+='<h3>타임보드 / 스페셜 집행 계획</h3>';
        th+='<div style="display:flex;gap:12px;margin-bottom:12px;font-size:0.78rem;color:#666;">';
        th+='<span><span class="tt-tb" style="display:inline-block;background:#e3f2fd;color:#1565c0;padding:2px 6px;border-radius:6px;font-size:0.7rem;font-weight:700;">TB</span> 타임보드</span>';
        th+='<span><span class="tt-sp" style="display:inline-block;background:#e8f5e9;color:#2e7d32;padding:2px 6px;border-radius:6px;font-size:0.7rem;font-weight:700;">SP</span> 스페셜</span>';
        th+='<span style="color:#e53935;">--- 5PM 컷오프</span></div>';
        var grid={};
        var activeScheds=getActiveSchedules();
        activeScheds.forEach(function(s){var hr=s.hour!==null?s.hour:0;var di=getScheduleOrigWeekIdx(s);if(di===-1)return;if(!grid[hr])grid[hr]={};if(!grid[hr][di])grid[hr][di]=[];grid[hr][di].push({type:s.type,count:s.totalPredicted,breakdown:s.breakdown,dayType:s.dayType||'',adCost:s.adCost||0});});
        th+='<table class="timetable"><thead><tr><th>시간</th>';pdl.forEach(function(l){th+='<th>'+l+'</th>';});th+='</tr></thead><tbody>';
        for(var hr=0;hr<=23;hr++){var isCutoff=hr===DIST_CUTOFF_HOUR;th+='<tr'+(isCutoff?' class="tt-cutoff"':'')+'>';th+='<td class="hour-cell">'+formatHour(hr)+(isCutoff?' <span style="color:var(--red);font-size:0.65rem;">CUT</span>':'')+'</td>';
            for(var di=0;di<7;di++){var items=grid[hr]&&grid[hr][di]?grid[hr][di]:[];if(!items.length){th+='<td class="tt-empty">-</td>';}else{var hasBoth=items.length>1;th+='<td'+(hasBoth?' class="tt-both"':'')+'>';items.forEach(function(it){var cls=it.type==='timeboard'?'tt-tb':'tt-sp';var label=it.type==='timeboard'?'TB':'SP';var tipAttr=it.adCost?' data-cost="광고비: '+it.adCost.toLocaleString()+'만원"':'';if(it.breakdown){DB_TYPES.forEach(function(dt){var v=it.breakdown[dt]||0;if(v>0)th+='<span class="'+cls+'"'+tipAttr+'>'+label+' '+dt+' '+fn(v)+'</span>';});}else{th+='<span class="'+cls+'"'+tipAttr+'>'+label+' '+fn(it.count)+'</span>';}});th+='</td>';}}th+='</tr>';}
        th+='<tr style="font-weight:700;background:#f5f6fa;"><td class="hour-cell">합계</td>';
        for(var di=0;di<7;di++){var dayTotal=0;activeScheds.forEach(function(s){if(getScheduleWeekIdx(s)===di)dayTotal+=s.totalPredicted;});th+='<td>'+fnd(dayTotal)+'</td>';}
        th+='</tr>';
        // 광고비 합계 행
        var hasAnyCost=activeScheds.some(function(s){return s.adCost>0;});
        if(hasAnyCost){
            th+='<tr style="font-weight:600;background:#fff3e0;color:#e65100;"><td class="hour-cell">광고비</td>';
            for(var di=0;di<7;di++){var dayCostSum=0;activeScheds.forEach(function(s){if(getScheduleWeekIdx(s)===di&&s.adCost)dayCostSum+=s.adCost;});th+='<td>'+(dayCostSum?dayCostSum.toLocaleString()+'만':'-')+'</td>';}
            th+='</tr>';
        }
        th+='</tbody></table></div>';
        return th;
    }

    // ========== Helper: 매체별 예상 요약 + 연령대별 유입량 ==========
    // 차주예상 탭 buildPredSection 과 동일 규칙: AM/PM 별 round5 후 합산, 수동 조정 비율 반영
    function buildMediaSummary(items,prefix){
        var mh='<div class="share-section" id="'+prefix+'sec-media">';
        mh+='<h3>매체별 예상 요약</h3>';
        items.forEach(function(item){
            var dts=item.d;
            var tAM=smartMediaDOWByPeriod(dts,'오전');
            var tPM=smartMediaDOWByPeriod(dts,'오후');
            var tAll=smartMediaDOW(dts);
            if(!hasTableData(tAll))return;
            var ratios=dts.length>1?getAdjustDayRatiosMulti(dts):getAdjustDayRatios(dts,item.cat||dts[0]);
            mh+='<h4>'+item.t+'</h4>';
            mh+='<table class="share-table"><thead><tr><th>매체</th>';pdl.forEach(function(l){mh+='<th>'+l+'</th>';});mh+='<th>합계</th></tr></thead><tbody>';
            var totals=WEEK_ORDER.map(function(){return 0;});
            MEDIA_TYPES.forEach(function(m){
                // 종합 예상 표와 동일하게 OFF일은 이월: 토·일 0, 50%는 다음 영업일로 캐리오버.
                var raw=WEEK_ORDER.map(function(d,i){
                    var r=ratios[i],ed=effDow(i);
                    return isWorkDay(i)?(round5(tAM[m][ed]*r)+round5(tPM[m][ed]*r)):round5(tAll[m][ed]*r);
                });
                var vs=applyCarryover(raw);
                vs.forEach(function(v,i){totals[i]+=v;});
                var rt=vs.reduce(function(a,b){return a+b;},0);
                if(rt>0)mh+=shareRow(m,vs);
            });
            mh+=shareRow('합계',totals,'row-total');
            mh+='</tbody></table>';
        });
        mh+='</div>';
        // 연령대별 유입량 (별도 섹션)
        var ageData=getAgeDailyTable();
        var hasRealAge=AGE_GROUPS.some(function(ag){if(ag==='미상')return false;return ageData.dates.some(function(ds){return ageData.table[ag][ds]>0;});});
        if(ageData.dates.length){
            mh+='<div class="share-section">';
            mh+='<h3>전주 연령대별 유입량</h3>';
            if(!hasRealAge)mh+='<p style="font-size:0.78rem;color:#e65100;margin-bottom:8px;">연령대 데이터가 없습니다. DB수 파일을 삭제 후 다시 업로드하면 연령대가 반영됩니다.</p>';
            mh+='<div style="overflow-x:auto;"><table class="age-table"><thead><tr><th>연령대</th>';
            ageData.dates.forEach(function(ds){
                var dd=new Date(ds+'T00:00:00');
                var mm=dd.getMonth()+1,day=dd.getDate(),dow=DAY_NAMES[dd.getDay()];
                mh+='<th>'+mm+'/'+day+'('+dow+')</th>';
            });
            mh+='<th>합계</th></tr></thead><tbody>';
            var colTotals=ageData.dates.map(function(){return 0;});
            AGE_GROUPS.forEach(function(ag){
                var rowSum=0;var hasData=false;
                var cells=ageData.dates.map(function(ds,ci){var v=ageData.table[ag][ds]||0;rowSum+=v;colTotals[ci]+=v;if(v>0)hasData=true;return v;});
                if(!hasData)return;
                mh+='<tr><td>'+ag+'</td>'+cells.map(function(v){return'<td>'+(v?v.toLocaleString():'-')+'</td>';}).join('')+'<td><strong>'+rowSum.toLocaleString()+'</strong></td></tr>';
            });
            var grandTotal=colTotals.reduce(function(a,b){return a+b;},0);
            mh+='<tr class="row-total"><td>합계</td>'+colTotals.map(function(v){return'<td>'+v.toLocaleString()+'</td>';}).join('')+'<td><strong>'+grandTotal.toLocaleString()+'</strong></td></tr>';
            mh+='</tbody></table></div>';
            mh+='</div>';
        }
        return mh;
    }

    // ========== Helper: 그룹별 1인 분배 ==========
    function buildGroupDist(prefix){
        if(!attendanceData.length||!lastPredData.tierDailyEng)return'';
        var gh='<div class="share-section" id="'+prefix+'sec-group">';
        gh+='<h3>등급별 1인 예상 분배 DB수</h3>';
        var wd=getNextWeekDates();
        var ys=lastPredData.ys||ysBuildPlan();
        YS_GRADES.forEach(function(g,gi){
            var staffPD=ys.st.n[g],grpTotal=WEEK_ORDER.map(function(){return 0;}),isFirst=true;
            gh+='<table class="share-table"'+(gi>0?' style="margin-top:12px;"':'')+'><thead><tr><th>등급</th><th>계열</th>';
            pdl.forEach(function(l,i){gh+='<th>'+l.replace(/\)$/,', '+staffPD[i]+'명)')+'</th>';});
            gh+='<th>합계</th></tr></thead><tbody>';
            [0,1,2,3,4,5].filter(function(ti){return YS_ELIG.wk[g].indexOf(ti)>=0||YS_ELIG.hol[g].indexOf(ti)>=0;}).forEach(function(ti){
                var ppVals=ys.pp[g][ti].slice();ppVals.forEach(function(v,di){grpTotal[di]+=v;});
                gh+='<tr><td>'+(isFirst?'<strong style="color:#1a237e;">'+g+'등급</strong>':'')+'</td><td style="color:#666;font-size:0.82rem;">'+TIERS[ti]+'</td>'+ppVals.map(function(v){return'<td>'+fnd(v)+'</td>';}).join('')+'<td>'+fn(ppVals.reduce(function(a,b){return a+b;},0))+'</td></tr>';isFirst=false;
            });
            gh+='<tr style="background:#e8eaf6;font-weight:700;"><td></td><td style="color:#1a237e;">합계</td>'+grpTotal.map(function(v){return'<td style="color:#1a237e;">'+fn(v)+'</td>';}).join('')+'<td style="color:#1a237e;"><strong>'+fn(grpTotal.reduce(function(a,b){return a+b;},0))+'</strong></td></tr>';
            gh+='</tbody></table>';
        });
        // 제2외국어
        var secStaff=ys.st.n['제2외국어'];
        gh+='<table class="share-table" style="margin-top:12px;"><thead><tr><th>등급</th><th>구분</th>';
        pdl.forEach(function(l,i){gh+='<th>'+l.replace(/\)$/,', '+secStaff[i]+'명)')+'</th>';});
        gh+='<th>합계</th></tr></thead><tbody>';
        var secFirst=true;
        ['상위 (0~2계열)','하위 (3~5계열)'].forEach(function(tier,ti){
            var ppVals=(ti===0?ys.sec.up:ys.sec.low).slice();
            gh+='<tr><td>'+(secFirst?'<strong style="color:#2e7d32;">제2외국어</strong>':'')+'</td><td style="color:#666;font-size:0.82rem;">'+tier+'</td>'+ppVals.map(function(v){return'<td>'+fnd(v)+'</td>';}).join('')+'<td>'+fn(ppVals.reduce(function(a,b){return a+b;},0))+'</td></tr>';secFirst=false;
        });
        var secPPT=WEEK_ORDER.map(function(_,di){return ys.sec.up[di]+ys.sec.low[di];});
        gh+='<tr style="background:#e8f5e9;font-weight:700;"><td></td><td style="color:#2e7d32;">합계</td>'+secPPT.map(function(v){return'<td style="color:#2e7d32;">'+fn(v)+'</td>';}).join('')+'<td style="color:#2e7d32;"><strong>'+fn(secPPT.reduce(function(a,b){return a+b;},0))+'</strong></td></tr>';
        gh+='</tbody></table>';
        // 톡이즈
        var talkStaff2=wd.map(function(ds){return getWorkingStaffForDate(ds,'톡이즈')||0;});
        var talkEff=lastPredData.talkEffective||WEEK_ORDER.map(function(){return 0;});
        gh+='<table class="share-table" style="margin-top:12px;"><thead><tr><th>등급</th><th>구분</th>';
        pdl.forEach(function(l,i){gh+='<th>'+l.replace(/\)$/,', '+talkStaff2[i]+'명)')+'</th>';});
        gh+='<th>합계</th></tr></thead><tbody>';
        var talkPP=WEEK_ORDER.map(function(_,di){return(talkStaff2[di]&&talkStaff2[di]>0)?Math.round(talkEff[di]/talkStaff2[di]):0;});
        gh+='<tr><td><strong style="color:#7b1fa2;">톡이즈</strong></td><td style="color:#666;font-size:0.82rem;">1인 분배</td>'+talkPP.map(function(v){return'<td>'+fnd(v)+'</td>';}).join('')+'<td>'+fn(talkPP.reduce(function(a,b){return a+b;},0))+'</td></tr>';
        gh+='</tbody></table></div>';
        return gh;
    }

    // ========== Helper: 실제 유입 분석 섹션 ==========
    function buildActualInflowSection(prefix){
        if(!actualInflowData.length)return'';
        var ah='<div class="share-section" id="'+prefix+'sec-actual">';
        ah+='<h3>실제 유입 분석</h3>';
        ah+='<div id="'+prefix+'actualTables">';
        ah+=buildActualInflowTables(prefix,true);
        ah+='</div>';
        ah+='</div>';
        return ah;
    }

    // ========== Helper: 계열별 예상 유입 ==========
    function buildTierSection(){
        if(!lastPredData.tierDailyEng)return'';
        var th='<div class="share-section" id="share-sec-tier">';
        th+='<h3>계열별 예상 유입 수량</h3>';
        // 영어
        th+='<h4>영어</h4>';
        th+='<table class="share-table tier-aligned"><thead><tr><th>계열</th><th>비중</th>';pdl.forEach(function(l){th+='<th>'+l+'</th>';});th+='<th>합계</th></tr></thead><tbody>';
        var wSum=tierConfig.weights.reduce(function(a,b){return a+b;},0)||1;
        TIERS.forEach(function(t,i){var vs=lastPredData.tierDailyEng[i];var w=tierConfig.weights[i];th+='<tr><td>'+t+'</td><td>'+w.toFixed(1)+'%</td>'+vs.map(function(v){return'<td>'+(v?v.toLocaleString():'-')+'</td>';}).join('')+'<td>'+vs.reduce(function(a,b){return a+b;},0).toLocaleString()+'</td></tr>';});
        var engEff=lastPredData.engEffective;
        th+='<tr class="row-total"><td>합계</td><td>100%</td>'+engEff.map(function(v){return'<td>'+v.toLocaleString()+'</td>';}).join('')+'<td>'+engEff.reduce(function(a,b){return a+b;},0).toLocaleString()+'</td></tr>';
        th+='</tbody></table>';
        // 제2외국어
        var _secUP=tierConfig.secWeightUpper||46,_secLP=tierConfig.secWeightLower||54;
        var secEff=lastPredData.secEffective||WEEK_ORDER.map(function(){return 0;});
        var _secUV=secEff.map(function(v){return round5(v*_secUP/100);});
        var _secLV=secEff.map(function(v){return round5(v*_secLP/100);});
        th+='<h4>제2외국어</h4>';
        th+='<table class="share-table tier-aligned"><thead><tr><th>구분</th><th>비중</th>';pdl.forEach(function(l){th+='<th>'+l+'</th>';});th+='<th>합계</th></tr></thead><tbody>';
        th+='<tr><td>상위<br>(0~2계열)</td><td>'+_secUP+'%</td>'+_secUV.map(function(v){return'<td>'+(v?v.toLocaleString():'-')+'</td>';}).join('')+'<td>'+_secUV.reduce(function(a,b){return a+b;},0).toLocaleString()+'</td></tr>';
        th+='<tr><td>하위<br>(3~5계열)</td><td>'+_secLP+'%</td>'+_secLV.map(function(v){return'<td>'+(v?v.toLocaleString():'-')+'</td>';}).join('')+'<td>'+_secLV.reduce(function(a,b){return a+b;},0).toLocaleString()+'</td></tr>';
        th+='<tr class="row-total"><td>합계</td><td>100%</td>'+secEff.map(function(v){return'<td>'+v.toLocaleString()+'</td>';}).join('')+'<td>'+secEff.reduce(function(a,b){return a+b;},0).toLocaleString()+'</td></tr>';
        th+='</tbody></table>';
        th+='</div>';
        return th;
    }

    // =====================================================
    // ========== 종합 탭 ==========
    // =====================================================
    var h='';
    h+=buildBanner();
    h+=buildKPIs();
    h+=buildQuickNav('total-');

    // 일별 종합 예상
    h+='<div class="share-section" id="total-sec-daily">';
    h+='<h3>일별 종합 예상</h3>';
    h+='<div class="share-chart-grid">';
    h+='<div class="share-chart-box"><h4>일별 유입 예상 (Stacked)</h4><canvas id="shareStackChart"></canvas></div>';
    h+='<div class="share-chart-box"><h4>DB 종류별 비중</h4><canvas id="sharePieChart"></canvas></div></div>';
    h+='<table class="share-table"><thead><tr><th>구분</th>';pdl.forEach(function(l){h+='<th>'+l+'</th>';});h+='<th>합계</th></tr></thead><tbody>';
    var _tbG=lastPredData.tbByGroup||{},_spG=lastPredData.spByGroup||{},_tbT=lastPredData.tbByType||{},_spT=lastPredData.spByType||{};
    function _addA(a,b){return a.map(function(v,i){return v+(b[i]||0);});}
    function _z7(){return WEEK_ORDER.map(function(){return 0;});}
    // 영어
    var _engTot=_addA(_addA(rd['영어'],_tbG['영어']||_z7()),_spG['영어']||_z7());
    h+=shareRow('영어 합계',_engTot,'row-total');
    h+=shareRow('&nbsp;&nbsp;영어 일반',rd['영어'],'row-sub');
    h+=shareRow('&nbsp;&nbsp;영어 타임보드',_tbG['영어']||_z7(),'row-sub',tbTips2Eng);
    h+=shareRow('&nbsp;&nbsp;영어 스페셜',_spG['영어']||_z7(),'row-sub',spTips2Eng);
    // 제2외국어
    var _secTot=_addA(_addA(rd['제2외국어'],_tbG['제2외국어']||_z7()),_spG['제2외국어']||_z7());
    h+=shareRow('제2외국어 합계',_secTot,'row-total');
    h+=shareRow('&nbsp;&nbsp;제2외국어 일반',rd['제2외국어'],'row-sub');
    h+=shareRow('&nbsp;&nbsp;제2외국어 타임보드',_tbG['제2외국어']||_z7(),'row-sub',tbTips2Sec);
    h+=shareRow('&nbsp;&nbsp;제2외국어 스페셜',_spG['제2외국어']||_z7(),'row-sub',spTips2Sec);
    SEC_LANG_TYPES.forEach(function(dt){
        var _dtTb=_tbT[dt]||_z7(),_dtSp=_spT[dt]||_z7();
        var _dtTot=_addA(_addA(rd[dt],_dtTb),_dtSp);
        var _dtTbTips=buildScheduleTooltipsByDBType('timeboard',dt),_dtSpTips=buildScheduleTooltipsByDBType('special',dt);
        h+=shareRow('&nbsp;&nbsp;&nbsp;&nbsp;'+dt+' 합계',_dtTot,'row-highlight');
        h+=shareRow('&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;일반',rd[dt],'row-sub');
        if(_dtTb.reduce(function(a,b){return a+b;},0)>0)h+=shareRow('&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;타임보드',_dtTb,'row-sub',_dtTbTips);
        if(_dtSp.reduce(function(a,b){return a+b;},0)>0)h+=shareRow('&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;스페셜',_dtSp,'row-sub',_dtSpTips);
    });
    // 톡이즈
    var _talkTot=_addA(_addA(rd['톡이즈'],_tbG['톡이즈']||_z7()),_spG['톡이즈']||_z7());
    h+=shareRow('톡이즈 합계',_talkTot,'row-total');
    h+=shareRow('&nbsp;&nbsp;톡이즈 일반',rd['톡이즈'],'row-sub');
    h+=shareRow('&nbsp;&nbsp;톡이즈 타임보드',_tbG['톡이즈']||_z7(),'row-sub',tbTips2Talk);
    h+=shareRow('&nbsp;&nbsp;톡이즈 스페셜',_spG['톡이즈']||_z7(),'row-sub',spTips2Talk);
    // 총 합계
    h+=shareRow('총 합계',lastPredData.totals,'row-total');
    h+='</tbody></table></div>';

    // 타임보드/스페셜 시간표
    if(getActiveSchedules().length)h+=buildTimetable();

    // 매체별 예상 요약 + 연령대
    h+=buildMediaSummary([{t:'영어',d:['영어']},{t:'제2외국어',d:SEC_LANG_TYPES},{t:'톡이즈',d:['톡이즈']}],'total-');

    // 그룹별 1인 분배
    h+=buildGroupDist('total-');

    // 계열별 예상 유입
    h+=buildTierSection();

    // 실제 유입 분석
    h+=buildActualInflowSection('total-');

    h+='<div class="share-footer">Generated by WM DB 유입 예상 대시보드 | AI 추세 분석 기반 예측</div>';
    document.getElementById('shareBody').innerHTML=h;

    // =====================================================
    // ========== 영어+제2외국어 탭 ==========
    // =====================================================
    var bh='';
    bh+=buildBanner();
    // 영어+제2외 KPI (3열 × 2행: 합계 / 평일 일평균)
    var brainTotal=engTotalWeek+secTotalWeek;
    var brainWeekdayAvg=Math.round((_kSum(engTotArr.slice(2,7))+_kSum(secTotArr.slice(2,7)))/5);
    bh+='<div class="share-kpis" style="grid-template-columns:repeat(3,1fr);">';
    bh+='<div class="share-kpi accent-red"><div class="kpi-label">영어+제2외국어 합계</div><div class="kpi-value">'+brainTotal.toLocaleString()+'</div><div class="kpi-sub">주간 합계</div></div>';
    bh+='<div class="share-kpi"><div class="kpi-label">영어</div><div class="kpi-value">'+engTotalWeek.toLocaleString()+'</div><div class="kpi-sub">주간 합계</div></div>';
    bh+='<div class="share-kpi accent-green"><div class="kpi-label">제2외국어</div><div class="kpi-value">'+secTotalWeek.toLocaleString()+'</div><div class="kpi-sub">주간 합계</div></div>';
    bh+='<div class="share-kpi accent-teal"><div class="kpi-label">영어+제2외국어 평일 일평균</div><div class="kpi-value">'+brainWeekdayAvg.toLocaleString()+'</div><div class="kpi-sub">월~금 평균</div></div>';
    bh+='<div class="share-kpi"><div class="kpi-label">영어 평일 일평균</div><div class="kpi-value">'+engWeekdayAvg.toLocaleString()+'</div><div class="kpi-sub">월~금 평균</div></div>';
    bh+='<div class="share-kpi accent-green"><div class="kpi-label">제2외국어 평일 일평균</div><div class="kpi-value">'+secWeekdayAvg.toLocaleString()+'</div><div class="kpi-sub">월~금 평균</div></div>';
    bh+='</div>';
    bh+=buildQuickNav('brain-');

    // 일별 영어+제2외 예상
    bh+='<div class="share-section" id="brain-sec-daily">';
    bh+='<h3>일별 영어+제2외 예상</h3>';
    bh+='<div class="share-chart-grid">';
    bh+='<div class="share-chart-box"><h4>일별 유입 예상</h4><canvas id="shareBrainStackChart"></canvas></div>';
    bh+='<div class="share-chart-box"><h4>영어 vs 제2외국어</h4><canvas id="shareBrainPieChart"></canvas></div></div>';
    bh+='<table class="share-table"><thead><tr><th>구분</th>';pdl.forEach(function(l){bh+='<th>'+l+'</th>';});bh+='<th>합계</th></tr></thead><tbody>';
    // 영어 상세
    var _bTbG=lastPredData.tbByGroup||{},_bSpG=lastPredData.spByGroup||{},_bTbT=lastPredData.tbByType||{},_bSpT=lastPredData.spByType||{};
    var _bEngTot=_addA(_addA(rd['영어'],_bTbG['영어']||_z7()),_bSpG['영어']||_z7());
    bh+=shareRow('영어 합계',_bEngTot,'row-total');
    bh+=shareRow('&nbsp;&nbsp;영어 일반',rd['영어'],'row-sub');
    if((_bTbG['영어']||_z7()).reduce(function(a,b){return a+b;},0)>0)bh+=shareRow('&nbsp;&nbsp;영어 타임보드',_bTbG['영어'],'row-sub',buildScheduleTooltipsByDBType('timeboard','영어'));
    if((_bSpG['영어']||_z7()).reduce(function(a,b){return a+b;},0)>0)bh+=shareRow('&nbsp;&nbsp;영어 스페셜',_bSpG['영어'],'row-sub',buildScheduleTooltipsByDBType('special','영어'));
    // 제2외국어 상세
    var _bSecTot=_addA(_addA(rd['제2외국어'],_bTbG['제2외국어']||_z7()),_bSpG['제2외국어']||_z7());
    bh+=shareRow('제2외국어 합계',_bSecTot,'row-total');
    bh+=shareRow('&nbsp;&nbsp;제2외국어 일반',rd['제2외국어'],'row-sub');
    if((_bTbG['제2외국어']||_z7()).reduce(function(a,b){return a+b;},0)>0)bh+=shareRow('&nbsp;&nbsp;제2외국어 타임보드',_bTbG['제2외국어'],'row-sub',buildScheduleTooltipsByGroup('timeboard',SEC_LANG_TYPES));
    if((_bSpG['제2외국어']||_z7()).reduce(function(a,b){return a+b;},0)>0)bh+=shareRow('&nbsp;&nbsp;제2외국어 스페셜',_bSpG['제2외국어'],'row-sub',buildScheduleTooltipsByGroup('special',SEC_LANG_TYPES));
    SEC_LANG_TYPES.forEach(function(dt){
        var _dtTb=_bTbT[dt]||_z7(),_dtSp=_bSpT[dt]||_z7();
        var _dtTot=_addA(_addA(rd[dt],_dtTb),_dtSp);
        bh+=shareRow('&nbsp;&nbsp;&nbsp;&nbsp;'+dt+' 합계',_dtTot,'row-highlight');
        bh+=shareRow('&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;일반',rd[dt],'row-sub');
        if(_dtTb.reduce(function(a,b){return a+b;},0)>0)bh+=shareRow('&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;타임보드',_dtTb,'row-sub',buildScheduleTooltipsByDBType('timeboard',dt));
        if(_dtSp.reduce(function(a,b){return a+b;},0)>0)bh+=shareRow('&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;스페셜',_dtSp,'row-sub',buildScheduleTooltipsByDBType('special',dt));
    });
    var brainTotals=WEEK_ORDER.map(function(_,i){return _bEngTot[i]+_bSecTot[i];});
    bh+=shareRow('총 합계',brainTotals,'row-total');
    bh+='</tbody></table></div>';

    if(getActiveSchedules().length)bh+=buildTimetable().replace('id="total-sec-schedule"','id="brain-sec-schedule"');
    bh+=buildMediaSummary([{t:'영어',d:['영어']},{t:'제2외국어',d:SEC_LANG_TYPES}],'brain-');
    bh+=buildGroupDist('brain-');
    bh+=buildTierSection();
    bh+=buildActualInflowSection('brain-');
    bh+='<div class="share-footer">Generated by WM DB 유입 예상 대시보드 | 영어 + 제2외국어</div>';
    document.getElementById('shareBodyBrain').innerHTML=bh;

    // =====================================================
    // ========== 톡이즈 탭 ==========
    // =====================================================
    var tkh='';
    tkh+=buildBanner();
    tkh+='<div class="share-kpis">';
    tkh+='<div class="share-kpi accent-purple"><div class="kpi-label">톡이즈 주간</div><div class="kpi-value">'+talkWeek.toLocaleString()+'</div><div class="kpi-sub">주간 합계</div></div>';
    var talkWeekdayVals=rd['톡이즈']?rd['톡이즈'].slice(2,7):[];
    var talkWeekdayAvg=talkWeekdayVals.length?Math.round(talkWeekdayVals.reduce(function(a,b){return a+b;},0)/talkWeekdayVals.length):0;
    tkh+='<div class="share-kpi accent-teal"><div class="kpi-label">평일 일평균</div><div class="kpi-value">'+talkWeekdayAvg.toLocaleString()+'</div><div class="kpi-sub">월~금 평균</div></div>';
    tkh+='</div>';
    tkh+=buildQuickNav('talkiz-');

    // 일별 톡이즈 예상
    tkh+='<div class="share-section" id="talkiz-sec-daily">';
    tkh+='<h3>일별 톡이즈 예상</h3>';
    tkh+='<div class="share-chart-grid">';
    tkh+='<div class="share-chart-box"><h4>일별 유입 예상</h4><canvas id="shareTalkizChart"></canvas></div>';
    tkh+='<div class="share-chart-box"><h4>매체 비중</h4><canvas id="shareTalkizPieChart"></canvas></div></div>';
    tkh+='<table class="share-table"><thead><tr><th>구분</th>';pdl.forEach(function(l){tkh+='<th>'+l+'</th>';});tkh+='<th>합계</th></tr></thead><tbody>';
    var _tTbG=lastPredData.tbByGroup||{},_tSpG=lastPredData.spByGroup||{};
    var _tTalkTot=_addA(_addA(rd['톡이즈']||_z7(),_tTbG['톡이즈']||_z7()),_tSpG['톡이즈']||_z7());
    tkh+=shareRow('톡이즈 합계',_tTalkTot,'row-total');
    tkh+=shareRow('&nbsp;&nbsp;톡이즈 일반',rd['톡이즈']||_z7(),'row-sub');
    if((_tTbG['톡이즈']||_z7()).reduce(function(a,b){return a+b;},0)>0)tkh+=shareRow('&nbsp;&nbsp;톡이즈 타임보드',_tTbG['톡이즈'],'row-sub',buildScheduleTooltipsByDBType('timeboard','톡이즈'));
    if((_tSpG['톡이즈']||_z7()).reduce(function(a,b){return a+b;},0)>0)tkh+=shareRow('&nbsp;&nbsp;톡이즈 스페셜',_tSpG['톡이즈'],'row-sub',buildScheduleTooltipsByDBType('special','톡이즈'));
    tkh+='</tbody></table></div>';

    tkh+=buildMediaSummary([{t:'톡이즈',d:['톡이즈']}],'talkiz-');
    // 톡이즈 1인 분배
    if(attendanceData.length&&lastPredData.talkEffective){
        var wd3=getNextWeekDates();
        var tkStaff=wd3.map(function(ds){return getWorkingStaffForDate(ds,'톡이즈')||0;});
        var tkEff=lastPredData.talkEffective;
        tkh+='<div class="share-section" id="talkiz-sec-group">';
        tkh+='<h3>톡이즈 1인 예상 분배 DB수</h3>';
        tkh+='<table class="share-table"><thead><tr><th>구분</th>';pdl.forEach(function(l){tkh+='<th>'+l+'</th>';});tkh+='<th>합계</th></tr></thead><tbody>';
        tkh+=shareRow('톡이즈 총량',tkEff);
        var tkPP=WEEK_ORDER.map(function(_,di){return(tkStaff[di]&&tkStaff[di]>0)?Math.round(tkEff[di]/tkStaff[di]):0;});
        tkh+='<tr><td>근무 인원</td>'+tkStaff.map(function(s){return'<td>'+fnd(s)+'</td>';}).join('')+'<td>-</td></tr>';
        tkh+='<tr class="row-total"><td>1인 분배</td>'+tkPP.map(function(v){return'<td>'+fnd(v)+'</td>';}).join('')+'<td>-</td></tr>';
        tkh+='</tbody></table></div>';
    }
    tkh+=buildActualInflowSection('talkiz-');
    tkh+='<div class="share-footer">Generated by WM DB 유입 예상 대시보드 | 톡이즈</div>';
    document.getElementById('shareBodyTalkiz').innerHTML=tkh;

    // Render share charts
    renderShareCharts();
}
function updateTierPrediction(){
    if(!allData.length||!lastPredData.regularData)return;
    var pdl=getPredDateLabels();
    // 종합 예상과 동일한 base 사용 (캐리오버 적용, 스케줄 별도)
    var rd=lastPredData.regularData;
    var tbG=lastPredData.tbByGroup||{},spG=lastPredData.spByGroup||{};
    // 매체별 합계 + TB/SP = 계열별 base
    var engEffective=rd['영어'].map(function(v,i){return v+(tbG['영어']?tbG['영어'][i]:0)+(spG['영어']?spG['영어'][i]:0);});
    var secEffective=rd['제2외국어'].map(function(v,i){return v+(tbG['제2외국어']?tbG['제2외국어'][i]:0)+(spG['제2외국어']?spG['제2외국어'][i]:0);});
    var wd=getNextWeekDates();

    // --- 계열별 예상 유입 수량 ---
    var wSum=tierConfig.weights.reduce(function(a,b){return a+b;},0)||1;
    var tierPredHtml='<div class="tier-table-grid">';
    tierPredHtml+='<div><p class="section-sub">영어</p><div class="table-wrap"><table><thead><tr><th>계열</th><th class="num">비중</th>';
    pdl.forEach(function(l){tierPredHtml+='<th class="num">'+l+'</th>';});
    tierPredHtml+='<th class="num">합계</th></tr></thead><tbody>';
    var tierDailyEng=[];
    TIERS.forEach(function(t,i){
        var w=tierConfig.weights[i]/wSum;
        var vals=engEffective.map(function(v){return round5(v*w);});
        tierDailyEng.push(vals);
        tierPredHtml+='<tr><td>'+t+'</td><td class="num">'+tierConfig.weights[i].toFixed(1)+'%</td>'+vals.map(function(v){return'<td class="num">'+fnd(v)+'</td>';}).join('')+'<td class="num"><strong>'+fn(vals.reduce(function(a,b){return a+b;},0))+'</strong></td></tr>';
    });
    tierPredHtml+='<tr class="highlight-row"><td>합계</td><td class="num">100%</td>'+engEffective.map(function(v){return'<td class="num">'+fn(v)+'</td>';}).join('')+'<td class="num"><strong>'+fn(engEffective.reduce(function(a,b){return a+b;},0))+'</strong></td></tr>';
    tierPredHtml+='</tbody></table></div></div>';

    // 제2외국어 상위/하위 비중
    var secUpperPct=tierConfig.secWeightUpper||46,secLowerPct=tierConfig.secWeightLower||54;
    tierPredHtml+='<div><p class="section-sub">제2외국어</p><div class="table-wrap"><table><thead><tr><th>구분</th><th class="num">비중</th>';
    pdl.forEach(function(l){tierPredHtml+='<th class="num">'+l+'</th>';});
    tierPredHtml+='<th class="num">합계</th></tr></thead><tbody>';
    var secUpperVals=secEffective.map(function(v){return round5(v*secUpperPct/100);});
    var secLowerVals=secEffective.map(function(v){return round5(v*secLowerPct/100);});
    tierPredHtml+='<tr><td>상위<br>(0~2계열)</td><td class="num">'+secUpperPct+'%</td>'+secUpperVals.map(function(v){return'<td class="num">'+fnd(v)+'</td>';}).join('')+'<td class="num"><strong>'+fn(secUpperVals.reduce(function(a,b){return a+b;},0))+'</strong></td></tr>';
    tierPredHtml+='<tr><td>하위<br>(3~5계열)</td><td class="num">'+secLowerPct+'%</td>'+secLowerVals.map(function(v){return'<td class="num">'+fnd(v)+'</td>';}).join('')+'<td class="num"><strong>'+fn(secLowerVals.reduce(function(a,b){return a+b;},0))+'</strong></td></tr>';
    tierPredHtml+='<tr class="highlight-row"><td>합계</td><td class="num">100%</td>'+secEffective.map(function(v){return'<td class="num">'+fn(v)+'</td>';}).join('')+'<td class="num"><strong>'+fn(secEffective.reduce(function(a,b){return a+b;},0))+'</strong></td></tr>';
    tierPredHtml+='</tbody></table></div></div>';

    // 톡이즈 (매체별 합계 + TB/SP)
    var talkEffective=rd['톡이즈'].map(function(v,i){return v+(tbG['톡이즈']?tbG['톡이즈'][i]:0)+(spG['톡이즈']?spG['톡이즈'][i]:0);});

    tierPredHtml+='<div><p class="section-sub">톡이즈</p><div class="table-wrap"><table><thead><tr><th>구분</th><th class="num">비중</th>';
    pdl.forEach(function(l){tierPredHtml+='<th class="num">'+l+'</th>';});
    tierPredHtml+='<th class="num">합계</th></tr></thead><tbody>';
    tierPredHtml+='<tr class="highlight-row"><td>톡이즈 합계</td><td class="num">100%</td>'+talkEffective.map(function(v){return'<td class="num">'+fn(v)+'</td>';}).join('')+'<td class="num"><strong>'+fn(talkEffective.reduce(function(a,b){return a+b;},0))+'</strong></td></tr>';
    tierPredHtml+='</tbody></table></div></div></div>';

    document.getElementById('tierPredTables').innerHTML=tierPredHtml;
    document.getElementById('tierPredSection').style.display='block';

    // Store for Excel — 근태 유무와 무관하게 계열별 데이터는 항상 저장 (아래 early return보다 먼저)
    lastPredData.tierDailyEng=tierDailyEng;lastPredData.engEffective=engEffective;lastPredData.secEffective=secEffective;lastPredData.secUpperVals=secUpperVals;lastPredData.secLowerVals=secLowerVals;lastPredData.talkEffective=talkEffective;

    // --- 그룹별/계열별 1인 분배 (계열별 예상 DB 기준 비례 배분) ---
    if(!attendanceData.length){document.getElementById('groupDistSection').style.display='none';return;}
    document.getElementById('groupDistSection').style.display='block';
    // 학습 규칙 기반 1인 분배 (주간 예상표 엑셀과 같은 값)
    var ys=lastPredData.ys=ysBuildPlan();
    var gdHtml='<p style="font-size:0.8rem;color:#666;margin-bottom:8px;">인원 = 근무 통계의 근무일정(특근) 기준 (토·일 출근 / 평일 기준인원 − 휴무) · 1인 총량 A·B·C 동일, D는 70% · 일요일·휴무일 유입은 다음 근무일로'+(ys.st.missing.length?' · <b style="color:#dc2626;">근태파일에 없는 날짜('+ys.st.missing.join(', ')+')는 근태 출근 인원으로 대체</b>':'')+'</p>';
    YS_GRADES.forEach(function(g){
        gdHtml+='<p class="section-sub">'+g+'등급</p>';
        gdHtml+='<div class="table-wrap"><table><thead><tr><th>계열</th>';
        pdl.forEach(function(l,i){gdHtml+='<th class="num">'+l.replace(/\)$/,', '+ys.st.n[g][i]+'명)')+'</th>';});
        gdHtml+='<th class="num">합계</th></tr></thead><tbody>';
        var tot=WEEK_ORDER.map(function(){return 0;});
        ys.pp[g].forEach(function(row,s){
            if(YS_ELIG.wk[g].indexOf(s)<0&&YS_ELIG.hol[g].indexOf(s)<0)return;
            row.forEach(function(v,i){tot[i]+=v;});
            gdHtml+='<tr><td>'+TIERS[s]+'</td>'+row.map(function(v){return'<td class="num">'+fnd(v)+'</td>';}).join('')+'<td class="num">'+fn(ysSum(row))+'</td></tr>';
        });
        gdHtml+='<tr class="highlight-row"><td>합계</td>'+tot.map(function(v){return'<td class="num">'+fn(v)+'</td>';}).join('')+'<td class="num"><strong>'+fn(ysSum(tot))+'</strong></td></tr>';
        gdHtml+='</tbody></table></div>';
    });

    // 제2외국어 1인 분배
    var secStaff=ys.st.n['제2외국어'];
    gdHtml+='<p class="section-sub">제2외국어</p>';
    gdHtml+='<div class="table-wrap"><table><thead><tr><th>구분</th>';
    pdl.forEach(function(l,i){gdHtml+='<th class="num">'+l.replace(/\)$/,', '+secStaff[i]+'명)')+'</th>';});
    gdHtml+='<th class="num">합계</th></tr></thead><tbody>';
    [['상위 (0~2계열)',ys.sec.up],['하위 (3~5계열)',ys.sec.low]].forEach(function(x){
        gdHtml+='<tr><td>'+x[0]+'</td>'+x[1].map(function(v){return'<td class="num">'+fnd(v)+'</td>';}).join('')+'<td class="num">'+fn(ysSum(x[1]))+'</td></tr>';
    });
    var secPPTotal=WEEK_ORDER.map(function(_,i){return ys.sec.up[i]+ys.sec.low[i];});
    gdHtml+='<tr class="highlight-row"><td>합계</td>'+secPPTotal.map(function(v){return'<td class="num">'+fn(v)+'</td>';}).join('')+'<td class="num"><strong>'+fn(ysSum(secPPTotal))+'</strong></td></tr>';
    gdHtml+='</tbody></table></div>';

    // 톡이즈 1인 분배
    var talkStaff=wd.map(function(ds){return getWorkingStaffForDate(ds,'톡이즈');});
    gdHtml+='<p class="section-sub">톡이즈</p>';
    gdHtml+='<div class="table-wrap"><table><thead><tr><th>구분</th>';
    pdl.forEach(function(l,i){var s=talkStaff[i];var n=(s==null?'?':String(s));gdHtml+='<th class="num">'+l.replace(/\)$/,', '+n+'명)')+'</th>';});
    gdHtml+='<th class="num">합계</th></tr></thead><tbody>';
    var talkPPVals=WEEK_ORDER.map(function(_,di){var st=talkStaff[di];return(st&&st>0)?Math.round(talkEffective[di]/st):0;});
    gdHtml+='<tr class="highlight-row"><td>톡이즈 1인</td>'+talkPPVals.map(function(v){return'<td class="num">'+fnd(v)+'</td>';}).join('')+'<td class="num"><strong>'+fn(talkPPVals.reduce(function(a,b){return a+b;},0))+'</strong></td></tr>';
    gdHtml+='</tbody></table></div>';

    document.getElementById('groupDistTables').innerHTML=gdHtml;
}
function updateTotalPrediction(){
    if(!allData.length)return;
    var pdl=getPredDateLabels();
    document.getElementById('totalPredHead').innerHTML='<tr><th>구분</th>'+pdl.map(function(l){return'<th class="num">'+l+'</th>';}).join('')+'<th class="num">합계</th></tr>';
    var tb=document.querySelector('#totalPredTable tbody');
    // 매체별 예상 합산 → carryover 적용 (종합/계열별/1인분배 공통 base)
    var rd={};
    rd['영어']=applyCarryover(getMediaDOWTotal('영어'));
    rd['제2외국어']=applyCarryover(getMediaDOWTotal(SEC_LANG_TYPES));
    rd['톡이즈']=applyCarryover(getMediaDOWTotal('톡이즈'));
    SEC_LANG_TYPES.forEach(function(dt){rd[dt]=applyCarryover(getMediaDOWTotal(dt));});
    // 수동 조정 (퍼센트 → 오프셋, 요일 패턴 유지). 제2외국어는 하위 언어 개별 적용 후 합산.
    rd['영어']=applyManualAdjust(rd['영어'],'영어');
    rd['톡이즈']=applyManualAdjust(rd['톡이즈'],'톡이즈');
    SEC_LANG_TYPES.forEach(function(dt){rd[dt]=applyManualAdjust(rd[dt],dt);});
    rd['제2외국어']=WEEK_ORDER.map(function(_,i){return SEC_LANG_TYPES.reduce(function(s,dt){return s+rd[dt][i];},0);});
    updateAdjustBadge();
    var tbD=WEEK_ORDER.map(function(){return 0;}),spD=WEEK_ORDER.map(function(){return 0;});
    var sc={'영어':WEEK_ORDER.map(function(){return 0;}),'제2외국어':WEEK_ORDER.map(function(){return 0;}),'톡이즈':WEEK_ORDER.map(function(){return 0;})};
    // Per-DB-type timeboard/special breakdown
    var tbByType={},spByType={};
    DB_TYPES.forEach(function(dt){tbByType[dt]=WEEK_ORDER.map(function(){return 0;});spByType[dt]=WEEK_ORDER.map(function(){return 0;});});
    getActiveSchedules().forEach(function(s){var idx=getScheduleWeekIdx(s);if(idx===-1)return;var tot=s.totalPredicted||0;if(s.type==='timeboard')tbD[idx]+=tot;else spD[idx]+=tot;if(s.breakdown){DB_TYPES.forEach(function(dt){var v=s.breakdown[dt]||0;if(s.type==='timeboard')tbByType[dt][idx]+=v;else spByType[dt][idx]+=v;});sc['영어'][idx]+=(s.breakdown['영어']||0);sc['제2외국어'][idx]+=SEC_LANG_TYPES.reduce(function(sum,dt){return sum+(s.breakdown[dt]||0);},0);sc['톡이즈'][idx]+=(s.breakdown['톡이즈']||0);}});
    // Aggregate TB/SP by group
    var tbByGroup={'영어':tbByType['영어'],'제2외국어':WEEK_ORDER.map(function(_,i){return SEC_LANG_TYPES.reduce(function(s,dt){return s+tbByType[dt][i];},0);}),'톡이즈':tbByType['톡이즈']};
    var spByGroup={'영어':spByType['영어'],'제2외국어':WEEK_ORDER.map(function(_,i){return SEC_LANG_TYPES.reduce(function(s,dt){return s+spByType[dt][i];},0);}),'톡이즈':spByType['톡이즈']};
    var rows='';
    var tbTips=buildScheduleTooltips('timeboard'),spTips=buildScheduleTooltips('special'),allTips=buildScheduleTooltips(null);
    var tbTipsEng=buildScheduleTooltipsByDBType('timeboard','영어'),spTipsEng=buildScheduleTooltipsByDBType('special','영어');
    var tbTipsSec=buildScheduleTooltipsByGroup('timeboard',SEC_LANG_TYPES),spTipsSec=buildScheduleTooltipsByGroup('special',SEC_LANG_TYPES);
    var tbTipsTalk=buildScheduleTooltipsByDBType('timeboard','톡이즈'),spTipsTalk=buildScheduleTooltipsByDBType('special','톡이즈');
    function sumArr(a){return a.reduce(function(s,v){return s+v;},0);}
    function addArr(a,b){return a.map(function(v,i){return v+b[i];});}
    function tipCell(v,tips,i){var dv=typeof v==='number'?fn(v):v;if(tips&&tips[i]&&tips[i].length)return'<td class="num has-tip">'+dv+'<div class="tip-box">'+tips[i].join('<br>')+'</div></td>';return'<td class="num">'+dv+'</td>';}
    function totalRow(l,vs,cls){var rt=sumArr(vs);return'<tr class="'+(cls||'highlight-row')+'"><td><strong>'+l+'</strong></td>'+vs.map(function(v){return'<td class="num"><strong>'+fn(v)+'</strong></td>';}).join('')+'<td class="num"><strong>'+fn(rt)+'</strong></td></tr>';}
    function subRow(l,vs,tips){var rt=sumArr(vs);return'<tr class="sub-row"><td>'+l+'</td>'+vs.map(function(v,i){return tipCell(v||'-',tips,i);}).join('')+'<td class="num">'+fn(rt)+'</td></tr>';}
    // 영어
    var engTotal=addArr(addArr(rd['영어'],tbByGroup['영어']),spByGroup['영어']);
    rows+=totalRow('영어 합계',engTotal);
    rows+=subRow('&nbsp;&nbsp;영어 일반',rd['영어']);
    rows+=subRow('&nbsp;&nbsp;영어 타임보드',tbByGroup['영어'],tbTipsEng);
    rows+=subRow('&nbsp;&nbsp;영어 스페셜',spByGroup['영어'],spTipsEng);
    // 제2외국어
    var secTotal=addArr(addArr(rd['제2외국어'],tbByGroup['제2외국어']),spByGroup['제2외국어']);
    rows+=totalRow('제2외국어 합계',secTotal);
    rows+=subRow('&nbsp;&nbsp;제2외국어 일반',rd['제2외국어']);
    rows+=subRow('&nbsp;&nbsp;제2외국어 타임보드',tbByGroup['제2외국어'],tbTipsSec);
    rows+=subRow('&nbsp;&nbsp;제2외국어 스페셜',spByGroup['제2외국어'],spTipsSec);
    // 제2외국어 하위 언어별
    SEC_LANG_TYPES.forEach(function(dt){
        var dtTb=tbByType[dt],dtSp=spByType[dt];
        var dtTotal=addArr(addArr(rd[dt],dtTb),dtSp);
        var dtTbTips=buildScheduleTooltipsByDBType('timeboard',dt),dtSpTips=buildScheduleTooltipsByDBType('special',dt);
        rows+='<tr style="background:#f0fdf4;"><td style="padding-left:28px;font-weight:600;">'+dt+' 합계</td>'+dtTotal.map(function(v){return'<td class="num" style="font-weight:600;">'+fnd(v)+'</td>';}).join('')+'<td class="num" style="font-weight:600;">'+fn(sumArr(dtTotal))+'</td></tr>';
        rows+='<tr class="sub-row"><td style="padding-left:42px;">일반</td>'+rd[dt].map(function(v){return'<td class="num">'+fnd(v)+'</td>';}).join('')+'<td class="num">'+fn(sumArr(rd[dt]))+'</td></tr>';
        if(sumArr(dtTb)>0)rows+='<tr class="sub-row"><td style="padding-left:42px;">타임보드</td>'+dtTb.map(function(v,i){return tipCell(v||'-',dtTbTips,i);}).join('')+'<td class="num">'+fn(sumArr(dtTb))+'</td></tr>';
        if(sumArr(dtSp)>0)rows+='<tr class="sub-row"><td style="padding-left:42px;">스페셜</td>'+dtSp.map(function(v,i){return tipCell(v||'-',dtSpTips,i);}).join('')+'<td class="num">'+fn(sumArr(dtSp))+'</td></tr>';
    });
    // 톡이즈
    var talkTotal=addArr(addArr(rd['톡이즈'],tbByGroup['톡이즈']),spByGroup['톡이즈']);
    rows+=totalRow('톡이즈 합계',talkTotal);
    rows+=subRow('&nbsp;&nbsp;톡이즈 일반',rd['톡이즈']);
    rows+=subRow('&nbsp;&nbsp;톡이즈 타임보드',tbByGroup['톡이즈'],tbTipsTalk);
    rows+=subRow('&nbsp;&nbsp;톡이즈 스페셜',spByGroup['톡이즈'],spTipsTalk);
    // 총 합계
    var totals=addArr(addArr(engTotal,secTotal),talkTotal);
    var gt=sumArr(totals);
    rows+=totalRow('총 합계',totals);
    if(attendanceData.length){
        var wd=getNextWeekDates();
        rows+='<tr><td colspan="9" style="background:#f3e5f5;padding:6px 12px;font-weight:600;font-size:0.85rem;color:#7b1fa2;">1인 분배 예상 (근태 기반)</td></tr>';
        ANALYSIS_LANGS.forEach(function(cat){
            // 1인 분배는 carryover 적용 (OFF일 DB는 다음 ON일에 분배)
            var cr=applyCarryover(rd[cat].map(function(v,i){return v+sc[cat][i];}));
            var pp=WEEK_ORDER.map(function(d,i){var t=cr[i],s=getWorkingStaffForDate(wd[i],cat);return(s===null||s===0)?'-':Math.round(t/s);});
            rows+='<tr class="per-person-row"><td>'+cat+' 1인</td>'+pp.map(function(v){return'<td class="num">'+fn(v)+'</td>';}).join('')+'<td class="num">-</td></tr>';
        });
    }
    tb.innerHTML=rows;
    lastPredData={regularData:rd,tbByDay:tbD,spByDay:spD,totals:totals,grandTotal:gt,schedByCategory:sc,tbByType:tbByType,spByType:spByType,tbByGroup:tbByGroup,spByGroup:spByGroup};
    var ds=[{label:'영어',data:rd['영어'],backgroundColor:COLORS['영어']},{label:'제2외국어',data:rd['제2외국어'],backgroundColor:COLORS['제2외국어']},{label:'톡이즈',data:rd['톡이즈'],backgroundColor:COLORS['톡이즈']},{label:'타임보드',data:tbD,backgroundColor:COLORS['타임보드']},{label:'스페셜',data:spD,backgroundColor:COLORS['스페셜']}];
    renderChart('predChart','bar',{labels:pdl,datasets:ds},{scales:{x:{stacked:true},y:{stacked:true}}});
}
function wkInfo(){
    if(predMode!=='week')return null;
    var today=wkToday(),key=today+'|'+allDataFull.length+'|'+weekAdj.strength+'|'+weekAdj.ratioOn+'|'+workingDayToggle.join(',')+'|'+JSON.stringify(weekAdj.hold[today]||{});
    if(_wkCache&&_wkCache.key===key)return _wkCache;
    var wd=getNextWeekDates(),ti=wd.indexOf(today),fri=(function(){var d=new Date(wd[0]+'T00:00:00');d.setDate(d.getDate()-1);return formatDate(d);})();
    // 실적: act[dt][m][batchDate|오전/오후]
    var act={},has={};
    allDataFull.forEach(function(d){
        if(d.isTimeboard||d.isSpecial||d.batchDate<wd[0]||d.batchDate>wd[6])return;
        var k=d.batchDate+'|'+d.batchPeriod;
        ((act[d.dbType]=act[d.dbType]||{})[d.media]=act[d.dbType][d.media]||{})[k]=(act[d.dbType][d.media][k]||0)+1;
        has[k]=(has[k]||0)+1;
    });
    // 금요일 예상: 주 시작 전날까지 데이터로 smart 표를 다시 계산 (전역 상태를 잠깐 바꿨다가 되돌림)
    var base={},sv={a:allData,c:aggCache,dty:aggDirty,m:_aggMemo};
    try{
        allData=allDataFull.filter(function(d){return d.dateStr<=fri;});_aggMemo={};aggDirty=true;aggCache=null;
        DB_TYPES.forEach(function(f){base[f]={'오전':_raw_getSmartMediaDOWTableByPeriod(f,'오전'),'오후':_raw_getSmartMediaDOWTableByPeriod(f,'오후')};});
    }finally{allData=sv.a;aggCache=sv.c;aggDirty=sv.dty;_aggMemo=sv.m;}
    // 비율: 지난 날(실적 있는 배치) + 오늘 오전(실적 있으면)
    var ratio={},detail={};
    DB_TYPES.forEach(function(f){
        var a=0,b=0;
        for(var i=0;i<7&&i<=ti;i++){
            ['오전','오후'].forEach(function(p){
                if(i===ti&&p==='오후')return;
                var k=wd[i]+'|'+p;if(!has[k])return;
                var ed=WEEK_ORDER[i];
                MEDIA_TYPES.forEach(function(m){a+=(act[f]&&act[f][m]&&act[f][m][k])||0;b+=(base[f][p][m]&&base[f][p][m][ed])||0;});
            });
        }
        // 오늘 보류 DB도 실제 유입이므로 실적에 포함 (DB수 파일엔 분배된 것만 있음). 오늘 오전 실적이 있을 때만 (예상과 짝)
        var hf=(weekAdj.hold[today]||{})[f];if(hf&&has[today+'|오전'])Object.keys(hf).forEach(function(m){a+=hf[m]||0;});
        var r=b>=50?Math.max(0.5,Math.min(2,a/b)):1;
        detail[f]={act:a,base:Math.round(b),r:r};
        ratio[f]=weekAdj.ratioOn?1+(weekAdj.strength/100)*(r-1):1;
    });
    _wkCache={key:key,today:today,ti:ti,wd:wd,act:act,has:has,ratio:ratio,detail:detail,amAct:!!has[today+'|오전'],pmAct:!!has[today+'|오후'],hold:weekAdj.hold[today]||{}};
    return _wkCache;
}
function wkOverride(t,f,p){
    var W=wkInfo();if(!W||W.ti<0)return t;
    var fac=W.ratio[f]||1;
    WEEK_ORDER.forEach(function(d,i){
        var keys=[d];if(i>=2&&i<=6)keys.push('H'+d);
        MEDIA_TYPES.forEach(function(m){
            if(!t[m])return;
            keys.forEach(function(k){
                if(t[m][k]===undefined)return;
                if(i<W.ti){t[m][k]=0;return;}
                if(i===W.ti&&p){
                    var hold=(W.hold[f]&&W.hold[f][m])||0,ak=W.today+'|'+p,av=(W.act[f]&&W.act[f][m]&&W.act[f][m][ak])||0;
                    if(p==='오전'){t[m][k]=(W.amAct?av:round5(t[m][k]*fac))+hold;return;}
                    if(p==='오후'&&W.pmAct){t[m][k]=av;return;}
                }
                t[m][k]=round5(t[m][k]*fac); // 다음 주 모드처럼 5 단위(소수 안 보이게)
            });
        });
    });
    return t;
}
function wkToday(){return window._wkTodayOverride||formatDate(new Date());}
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
function wsFileDate(){var f=(attendanceFiles&&attendanceFiles[0])||'';var m=f.match(/(\d{4})(\d{2})(\d{2})/);return m?m[1]+'-'+m[2]+'-'+m[3]:'';}
function wsGroupOf(p){
    var d=String(p.department||'');
    // 근태보고 '담당' 열 기준: 뇌새김(영어) → 영어, 제2외국어 → 제2외국어, 톡이즈 → 톡이즈. 담당 공란(팀장·매니저)은 제외
    if(d.indexOf('톡이즈')>=0)return'톡이즈';
    if(d.indexOf('제2외국어')>=0)return'제2외국어';
    if(d.indexOf('뇌새김')>=0||d.indexOf('영어')>=0)return'영어';
    return null;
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
function wsHsPeople(ym){
    if(ym===attendanceMonth)return wsAllPeople();
    var a=wsAttArchive[ym];return a?a.people:[];
}
function wsIsHoliday(ds){return Object.prototype.hasOwnProperty.call(wsHoliExtra,ds)?!!wsHoliExtra[ds]:KR_HOLI_SET.has(ds);}
function wsName(n){return String(n||'').replace(/^\s*\([^)]*\)\s*/,'').trim();}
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
function wsPersist(){}
function wsRosterKey(p){return String(p.center||'').trim()+'|'+wsName(p.name);}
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
function ysAllocate(E,S,n,shares,w,secW){
    var z7=function(){return[0,0,0,0,0,0,0];},pp={},sec={up:z7(),low:z7()};
    YS_GRADES.forEach(function(g){pp[g]=[0,1,2,3,4,5].map(z7);});
    var cumT=[0,0,0,0,0,0],cumD=[0,0,0,0,0,0],cS=[0,0],cSD=[0,0];
    for(var i=0;i<7;i++){
        for(var s=0;s<6;s++)cumT[s]+=E[i]*w[s];
        cS[0]+=S[i]*secW[0];cS[1]+=S[i]*secW[1];
        if(!isWorkDay(i))continue;
        var ns=n['제2외국어'][i]||0;
        if(ns>0)[0,1].forEach(function(k){var v=Math.max(0,Math.round((cS[k]-cSD[k])/ns));(k?sec.low:sec.up)[i]=v;cSD[k]+=v*ns;});
        var need=cumT.map(function(t,s){return Math.max(0,t-cumD[s]);}),D=ysSum(need),den=0;
        // 휴일(토·일·공휴일 근무)은 A~D 모두 1인 총량 동일, D 70%는 평일 정상 근무일에만
        var hol=ysIsHol(i),gw=function(g){return hol?1:(GROUP_WEIGHT[g]||1);};
        // 수량 패턴 학습이 있는 요일(평일 공휴일 제외): 등급별 1인 총량 비율·계열 출발값 = 수기 예상 파일의 그 요일 1인 수량
        // D등급은 파일에 없으면 C의 1인 총량 × 기존 비율(평일 0.7 / 휴일 1), 출발값은 기존 비중
        var Q=isWeekdayHoliday(i)?null:ysLearnQty(WEEK_ORDER[i]);
        if(Q){var gw0=gw,base=function(g){if(Q[g])return ysSum(Q[g]);var c=Q.C?ysSum(Q.C):null;return c!=null?c*gw0(g):null;};
            if(YS_GRADES.every(function(g){return !(n[g][i]>0)||base(g)>0;}))gw=base;else Q=null;}
        YS_GRADES.forEach(function(g){den+=(n[g][i]||0)*gw(g);});
        if(den<=0||D<=0)continue;
        var el=YS_ELIG[hol?'hol':'wk'],x={},tg={};
        YS_GRADES.forEach(function(g){
            tg[g]=D*gw(g)/den;
            var pr=[0,1,2,3,4,5].map(function(s){return el[g].indexOf(s)<0?0:(Q&&Q[g]?Q[g][s]:(hol?1:(shares[g][s]||0)));});
            if(!(ysSum(pr)>0))pr=[0,1,2,3,4,5].map(function(s){return el[g].indexOf(s)<0?0:1;});
            var ps=ysSum(pr);x[g]=pr.map(function(v){return v/ps*tg[g];});
        });
        for(var it=0;it<80;it++){
            for(var s2=0;s2<6;s2++){var cs=0;YS_GRADES.forEach(function(g){cs+=(n[g][i]||0)*x[g][s2];});if(cs>0){var f=need[s2]/cs;YS_GRADES.forEach(function(g){x[g][s2]*=f;});}}
            YS_GRADES.forEach(function(g){var rs=ysSum(x[g]);if(rs>0)x[g]=x[g].map(function(v){return v*tg[g]/rs;});});
        }
        YS_GRADES.forEach(function(g){
            if(!(n[g][i]>0))return;
            var R=Math.round(tg[g]),fl=x[g].map(Math.floor),rem=R-ysSum(fl);
            x[g].map(function(v,s){return[v-Math.floor(v),s];}).sort(function(a,b){return b[0]-a[0];}).forEach(function(o){if(rem>0&&x[g][o[1]]>0){fl[o[1]]++;rem--;}});
            fl.forEach(function(v,s){pp[g][s][i]=v;cumD[s]+=v*n[g][i];});
        });
    }
    return{pp:pp,sec:sec};
}
function ysBuildPlan(){
    var wd=getNextWeekDates(),P=ysInputs(),st=ysStaffing(wd);
    var wSum=ysSum(tierConfig.weights)||1,w=tierConfig.weights.map(function(v){return v/wSum;});
    var su=tierConfig.secWeightUpper||46,sl=tierConfig.secWeightLower||54,secW=[su/(su+sl),sl/(su+sl)];
    var A=ysAllocate(P.E,P.S,st.n,ysShares(),w,secW);
    P.wd=wd;P.st=st;P.w=w;P.secW=secW;P.pp=A.pp;P.sec=A.sec;
    return P;
}
function ysInputs(){
    var z=function(){return WEEK_ORDER.map(function(){return 0;});};
    var P={media:{},pm:{},tbHour:{},tbSatExtra:0,tbEng:z(),spEng:z(),secTbAM:z(),secTbPM:z(),secSp:z(),secTbCells:[]};
    YS_LANGS.forEach(function(L){
        var dts=[L],tAM=smartMediaDOWByPeriod(dts,'오전'),tPM=smartMediaDOWByPeriod(dts,'오후'),tAll=smartMediaDOW(dts),ratios=getAdjustDayRatios(dts,L);
        P.media[L]=MEDIA_TYPES.map(function(m){return WEEK_ORDER.map(function(_,i){var r=ratios[i],ed=effDow(i);return isWorkDay(i)?round5(tAM[m][ed]*r):round5(tAll[m][ed]*r*offDispFactor(i));});});
        P.pm[L]=WEEK_ORDER.map(function(_,i){if(!isWorkDay(i))return 0;var s=0;MEDIA_TYPES.forEach(function(m){s+=round5(tPM[m][effDow(i)]*ratios[i]);});return s;});
    });
    getActiveSchedules().forEach(function(s){
        var bd=s.breakdown||{},eng=bd['영어']||0,sec=SEC_LANG_TYPES.reduce(function(a,dt){return a+(bd[dt]||0);},0);
        var di=getScheduleWeekIdx(s),oi=getScheduleOrigWeekIdx(s),hr=s.hour!==null&&s.hour!==undefined?s.hour:0;
        if(di<0)return;
        if(s.type==='timeboard'){
            if(eng){P.tbEng[di]+=eng;if(oi>=0){(P.tbHour[hr]=P.tbHour[hr]||z())[oi]+=eng;}else P.tbSatExtra+=eng;}
            // 제2외 타임보드: 방송 칸(실제 요일·시간)은 초록색 표시, 수량은 분배일의 제2외 오전/오후 타임보드 행에
            // 오전 = 전날 17시 이후~당일 9시 방송, 오후 = 10~16시 방송
            if(sec){if(hr>=DIST_CUTOFF_HOUR||hr<10)P.secTbAM[di]+=sec;else P.secTbPM[di]+=sec;if(oi>=0)P.secTbCells.push([hr,oi]);}
        }else{P.spEng[di]+=eng;P.secSp[di]+=sec;}
    });
    P.engAM=WEEK_ORDER.map(function(_,i){return ysSum(P.media['영어'].map(function(r){return r[i];}));});
    P.secAM=WEEK_ORDER.map(function(_,i){return ysSum(SEC_LANG_TYPES.map(function(L){return ysSum(P.media[L].map(function(r){return r[i];}));}));});
    P.secPM=WEEK_ORDER.map(function(_,i){return ysSum(SEC_LANG_TYPES.map(function(L){return P.pm[L][i];}));});
    P.E=WEEK_ORDER.map(function(_,i){return P.engAM[i]+P.tbEng[i]+P.spEng[i]+P.pm['영어'][i];});
    P.S=WEEK_ORDER.map(function(_,i){return P.secAM[i]+P.secTbAM[i]+P.secSp[i]+P.secTbPM[i]+P.secPM[i];});
    return P;
}
function ysIsHol(i){var dw=WEEK_ORDER[i];return dw===0||dw===6||isWeekdayHoliday(i);}
function ysLearnQty(dw){
    var Q=yesangLearn&&yesangLearn.qty;if(!Q)return null;
    var o={},any=false;YS_GRADES.forEach(function(g){var e=Q[g]&&Q[g][String(dw)];if(e&&e.n>0&&ysSum(e.sum)>0){o[g]=e.sum.map(function(x){return x/e.n;});any=true;}});
    return any?o:null;
}
function ysShares(){var s=(yesangLearn&&yesangLearn.shares)||{},o={};YS_GRADES.forEach(function(g){o[g]=(s[g]&&ysSum(s[g])>0)?s[g]:YS_SHARE_DEFAULT[g];});return o;}
function ysStaffing(wd){
    var days=wsHsDays(),cen=WS_CENTERS_DEFAULT,rows=YS_GRADES.concat(['제2외국어']);
    var cnt=function(t,r){return cen.map(function(c){return t[r]&&t[r][c]?t[r][c].length:0;});};
    var find=function(ds){return days.find(function(x){return x.ds===ds;});};
    var out={tbl:[],n:{},K:{},missing:[]};rows.forEach(function(r){out.n[r]=[];});
    wd.forEach(function(ds,i){
        var d=find(ds),wkEnd=WEEK_ORDER[i]===0||WEEK_ORDER[i]===6;
        if(!d){out.tbl.push(null);out.missing.push(ds);return;}
        var R=wsHsCalc(d,wkEnd?'work':'off').plan.g,t={};rows.forEach(function(r){t[r]=cnt(R,r);});
        out.tbl.push({work:wkEnd,c:t});
    });
    var kd=null;wd.some(function(ds,i){if(WEEK_ORDER[i]===0||WEEK_ORDER[i]===6)return false;kd=find(ds);return!!kd;});
    rows.forEach(function(r){
        if(kd){var w=wsHsCalc(kd,'work').plan.g,o=wsHsCalc(kd,'off').plan.g;out.K[r]=ysSum(cnt(w,r))+ysSum(cnt(o,r));}
        else out.K[r]=attendanceData.filter(function(p){return r==='제2외국어'?classifyStaffDB(p)==='제2외국어':(classifyStaffGroup(p)===r&&classifyStaffDB(p)==='영어');}).length;
        wd.forEach(function(ds,i){
            var tb=out.tbl[i],v;
            if(!tb)v=(r==='제2외국어'?getWorkingSecStaffForDate(ds):getWorkingStaffByGroupForDate(ds,r))||0;
            else v=tb.work?ysSum(tb.c[r]):Math.max(0,out.K[r]-ysSum(tb.c[r]));
            out.n[r][i]=isWorkDay(i)?v:0;
        });
    });
    return out;
}
function ysSum(a){return a.reduce(function(x,y){return x+(y||0);},0);}
  return { PTH, _aggClone, _aggMemoGet, _aggSeries, _countStaffOnDate, _raw_getBatchDOWDateCounts, _raw_getDOWAverageByType, _raw_getDowLangMediaByWeek, _raw_getGlobalDOWDateCounts, _raw_getMediaDOWTable, _raw_getMediaDOWTableByPeriod, _raw_getSmartMediaDOWTable, _raw_getSmartMediaDOWTableByPeriod, applyCarryover, applyManualAdjust, buildActualGroupDist, buildActualInflowTables, buildPackageMediaWS, buildPredRow, buildPredSection, buildScheduleTooltips, buildScheduleTooltipsByDBType, buildScheduleTooltipsByGroup, classifyAgeGroup, classifyDBGroup, classifyMedia, classifyMediaForAnalysis, classifyPackage, classifyStaffDB, classifyStaffGroup, downloadPackageMediaExcel, effDow, ensureAgg, extractPackage, fn, fnd, formatDate, formatHour, formatWeekRangeLabel, getActiveSchedules, getActualInflowSummary, getAdjustDayRatios, getAdjustDayRatiosMulti, getAgeDailyTable, getBatchDOWDateCounts, getDBTypeBreakdown, getDOWAverageByType, getDailyForecast, getDailySummary, getDowLangMediaByWeek, getGlobalDOWDateCounts, getLastInflowDateStr, getMediaDOWTable, getMediaDOWTableByPeriod, getMediaDOWTotal, getMediaGroupBreakdown, getNextWeekDates, getNextWeekRange, getOverlapDateHours, getPackageMediaBreakdown, getPredDateLabels, getPredictionForDates, getRecentWeekRange, getScheduleDistDate, getScheduleOrigWeekIdx, getScheduleWeekIdx, getSmartMediaDOWTable, getSmartMediaDOWTableByPeriod, getSmartMediaDOWTableByPeriodForGroup, getSmartMediaDOWTableForGroup, getSpecialTimeAverage, getWeekStart, getWorkingSecStaffForDate, getWorkingStaffByGroupForDate, getWorkingStaffForDate, hasAnyAdjust, hasGroupAdjust, hasTableData, isOverlap, isPredHoliday, isTimeboard, isWeekdayHoliday, isWorkDay, isWorkingStatus, makeTH, offDispFactor, predFullLastDs, predWeekAnchor, recBatchHoli, recInflowHoli, refreshPredictions, removeOutliers, renderChart, renderDiffCell, renderShareCharts, round5, smartMediaDOW, smartMediaDOWByPeriod, smartPredict, updateAdjustBadge, updateShareTab, updateTierPrediction, updateTotalPrediction, wkInfo, wkOverride, wkToday, wsAllPeople, wsFileDate, wsGroupOf, wsHistAt, wsHsCalc, wsHsDays, wsHsPeople, wsIsHoliday, wsName, wsParseVal, wsPersist, wsRosterKey, wsUpdateRoster, ysAllocate, ysBuildPlan, ysInputs, ysIsHol, ysLearnQty, ysShares, ysStaffing, ysSum, __vars: function () { return { lastPredData: lastPredData }; } };
}
