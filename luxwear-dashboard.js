import { supabase, requireLuxAdmin } from './luxwear-supabase.js';
window.__luxVisitorsModuleStarted=true;
const visitorBootstrapNotice=document.getElementById('visitorsNotice');
if(visitorBootstrapNotice)visitorBootstrapNotice.textContent='تم تشغيل لوحة الإدارة؛ جاري التحقق من الصلاحيات وتحميل التقرير...';

// Capture logout clicks before view-specific handlers; do not depend on dashboard initialization.
document.addEventListener('click', async event => {
  const button=event.target.closest('#logoutBtn');
  if(!button)return;
  event.preventDefault();event.stopPropagation();event.stopImmediatePropagation();button.disabled=true;
  try{await supabase.auth.signOut({scope:'local'});}catch(err){console.warn('Logout error',err);}
  try{sessionStorage.clear();localStorage.removeItem('luxwear-notifications-seen');}catch(_){}
  location.replace('./admin-login.html?logout=1&v=20261129');
},true);

const session = await requireLuxAdmin();
if (session) {
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));


  const surveySection = $('surveys');
  const table = surveySection?.querySelector('.survey-table tbody');
  const notice = surveySection?.querySelector('.notice');
  const detail = $('surveyDetail');
  const search = $('surveySearch');
  const from = $('surveyFrom');
  const to = $('surveyTo');
  const filter = $('surveyFilter');
  const questions = [
    'كيف تقيّم تجربتك بشكل عام مع LUX WEAR؟',
    'كيف قمت بالشراء من LUX WEAR؟',
    'كيف تعرّفت على LUX WEAR لأول مرة؟',
    'ما مدى رضاك عن جودة المنتجات والخامات؟',
    'كيف ترى أسعار منتجاتنا مقارنة بجودتها؟',
    'كيف تقيّم مستوى الخدمة والتعامل داخل المتجر؟',
    'هل وجدت لدينا التنوع والموديلات التي تبحث عنها؟',
    'من وجهة نظرك، ما الجانب الذي تتمنى أن نعمل على تطويره؟',
    'ما المنتجات أو الموديلات التي تتمنى أن نوفرها لك مستقبلاً؟',
    'هل لديك أي ملاحظات أو أفكار أخرى تود مشاركتنا بها؟',
    'ما مدى احتمالية ترشيحك LUX WEAR لأصدقائك ومعارفك؟'
  ];
  const answerAt = (answers, index) => Array.isArray(answers) ? (answers[index] ?? '') :
    answers && typeof answers === 'object' ? (answers['q'+(index+1)] ?? answers[index] ?? '') : '';
  const dateParts = value => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return ['—','—','—'];
    return [
      new Intl.DateTimeFormat('ar-EG',{weekday:'long'}).format(date),
      new Intl.DateTimeFormat('en-GB',{day:'2-digit',month:'2-digit',year:'numeric'}).format(date),
      new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit'}).format(date)
    ];
  };
  let records = [];
  let selected = null;
  let lastNotificationSeen = localStorage.getItem('luxwear-notifications-seen') || '';

  function renderDetail(record) {
    if (!detail) return;
    detail.querySelector('.rows').innerHTML = questions.map((question,index) =>
      '<div class="rowline"><span>'+esc(question)+'</span><strong>'+esc(answerAt(record.answers,index) || '—')+'</strong></div>'
    ).join('');
    detail.classList.add('open');
    detail.scrollIntoView({behavior:'smooth',block:'nearest'});
  }
  const monthPicker = document.createElement('input'); monthPicker.type='month'; monthPicker.id='reportMonth'; monthPicker.style.cssText='position:absolute;opacity:0;width:1px;height:1px;pointer-events:none'; const monthToolbar=document.querySelector('.month-toolbar'); const monthButton=$('monthBtn'); if(monthToolbar&&!$('reportMonth')) monthToolbar.appendChild(monthPicker); const now=new Date(); monthPicker.value=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0'); monthButton?.addEventListener('click',()=>{monthPicker.focus();try{monthPicker.showPicker()}catch{monthPicker.click()}}); monthPicker.addEventListener('change',()=>updateReports());
  function currentMonthRange() {
    const month = $('reportMonth')?.value;
    if (!month) return null;
    const [year, m] = month.split('-').map(Number);
    return { start:new Date(year,m-1,1), end:new Date(year,m,1) };
  }
  function inMonth(record, range) {
    if (!range) return true;
    const d = new Date(record.created_at);
    return d >= range.start && d < range.end;
  }
  function numericRating(record) {
    const raw = answerAt(record.answers,0);
    const match = String(raw ?? '').match(/[1-5](?:\.\d+)?/);
    if (!match) return null;
    const n = Number(match[0]);
    return n >= 1 && n <= 5 ? n : null;
  }
  function updateReports() {
    const range = currentMonthRange();
    const monthly = records.filter(r => inMonth(r,range));
    const approved = monthly.filter(r => r.status === 'approved').length;
    const pending = monthly.filter(r => !r.status || r.status === 'pending').length;
    const ratings = monthly.map(numericRating).filter(n => n !== null);
    const average = ratings.length ? (ratings.reduce((a,b)=>a+b,0)/ratings.length).toFixed(1)+'/5' : '—';

    const homeStats = $('home')?.querySelectorAll('.stats .stat .num');
    if (homeStats?.[3]) homeStats[3].textContent = String(monthly.length);
    const summary = $('home')?.querySelectorAll('.review-summary .rowline strong');
    if (summary?.[0]) summary[0].textContent = String(pending);
    if (summary?.[1]) summary[1].textContent = String(approved);
    if (summary?.[2]) summary[2].textContent = average;

    const reviewStats = $('reviews')?.querySelectorAll('.stats .stat .num');
    if (reviewStats?.[0]) reviewStats[0].textContent = String(monthly.length);
    if (reviewStats?.[1]) reviewStats[1].textContent = String(approved);
    if (reviewStats?.[2]) reviewStats[2].textContent = String(pending);
    if (reviewStats?.[3]) reviewStats[3].textContent = average;

    const reviewNotice = $('reviews')?.querySelector('.empty');
    if (reviewNotice) reviewNotice.textContent = 'تم ربط التقرير بجدول تقييمات العملاء. الفترة المعروضة: '+(range ? $('reportMonth').value : 'كل الفترات')+'.';
    const monthLabel = document.querySelector('.month-toolbar .month');
    if (monthLabel) monthLabel.textContent = range ? 'التقرير الشهري · '+new Intl.DateTimeFormat('ar-EG',{month:'long',year:'numeric'}).format(range.start) : 'كل الفترات';
  }
  // Website analytics: page views are recorded by the public-site tracking script.
  function localDateInput(date) {
    const y=date.getFullYear(),m=String(date.getMonth()+1).padStart(2,'0'),d=String(date.getDate()).padStart(2,'0');
    return y+'-'+m+'-'+d;
  }
  function setVisitorNumbers(uniqueVisitors,sessions,pageViews,avgDuration='—') {
    const stats=$('visitors')?.querySelectorAll('.stats .stat .num');
    if(stats?.[0])stats[0].textContent=uniqueVisitors;
    if(stats?.[1])stats[1].textContent=sessions;
    if(stats?.[2])stats[2].textContent=pageViews;
    if(stats?.[3])stats[3].textContent=avgDuration;
  }
  function renderVisitorsChart(rows,range) {
    const chart=$('visitorsChart'),labels=$('visitorsChartLabels'),note=$('visitorsChartNotice');
    if(!chart||!labels||!range)return;
    const days=new Date(range.end.getFullYear(),range.end.getMonth(),0).getDate();
    const counts=Array(days).fill(0);
    for(const row of rows){
      const date=new Date(row.created_at);
      if(Number.isNaN(date.getTime()))continue;
      const cairoDay=Number(new Intl.DateTimeFormat('en-US',{timeZone:'Africa/Cairo',day:'numeric'}).format(date));
      if(cairoDay>=1&&cairoDay<=days)counts[cairoDay-1]++;
    }
    const max=Math.max(1,...counts);
    const homeChart=$('homeVisitorsChart'),homeLabels=$('homeVisitorsChartLabels'),homeNotice=$('homeVisitorsChartNotice');
    if(homeChart){homeChart.replaceChildren();homeChart.style.display='flex';homeChart.style.alignItems='flex-end';homeChart.style.height='180px';homeChart.style.gap='3px';counts.forEach((count,index)=>{const bar=document.createElement('div');bar.className='bar';bar.style.flex='1 1 0';bar.style.minWidth='0';bar.style.height=(count?Math.max(5,count/max*100):1)+'%';bar.title=(index+1)+' · '+count+' زيارة';homeChart.appendChild(bar);});}
    if(homeLabels){homeLabels.replaceChildren();for(let day=1;day<=days;day+=5){const label=document.createElement('span');label.textContent=String(day);homeLabels.appendChild(label);}if(days>1&&days%5!==1){const label=document.createElement('span');label.textContent=String(days);homeLabels.appendChild(label);}}
    if(homeNotice)homeNotice.textContent='الرسم يعرض الزيارات الفعلية المسجلة يوميًا.';
    chart.replaceChildren();chart.style.display='flex';chart.style.alignItems='flex-end';chart.style.height='180px';chart.style.gap='3px';
    counts.forEach((count,index)=>{
      const bar=document.createElement('div');
      bar.className='bar';bar.style.flex='1 1 0';bar.style.minWidth='0';bar.style.height=(count?Math.max(5,count/max*100):1)+'%';
      bar.title=(index+1)+' · '+count+' مشاهدة';
      chart.appendChild(bar);
    });
    labels.replaceChildren();
    for(let day=1;day<=days;day+=5){const label=document.createElement('span');label.textContent=String(day);labels.appendChild(label);}
    if(days>1&&days%5!==1){const label=document.createElement('span');label.textContent=String(days);labels.appendChild(label);}
    if(note)note.textContent='مشاهدات الصفحات يوميًا خلال '+new Intl.DateTimeFormat('ar-EG',{month:'long',year:'numeric'}).format(range.start)+'.';
  }
  async function loadVisitorAnalytics(start,end) {
    const notice=$('visitorsNotice');
    if(notice)notice.textContent='جارٍ تحميل بيانات الزيارات الفعلية...';
    setVisitorNumbers('—','—','—');
    const rows=[];let offset=0;const pageSize=1000;let truncated=false;
    try{
      while(true){
        let query=supabase.from('website_page_views')
          .select('visitor_id,session_id,page_path,created_at')
          .order('created_at',{ascending:true})
          .range(offset,offset+pageSize-1);
        if(start)query=query.gte('created_at',start.toISOString());
        if(end)query=query.lt('created_at',end.toISOString());
        const {data,error}=await query;
        if(error)throw error;
        const batch=data||[];rows.push(...batch);
        if(batch.length<pageSize)break;
        offset+=pageSize;
        if(offset>=50000){truncated=true;break;}
      }
      const visitors=new Set(rows.map(r=>r.visitor_id).filter(Boolean)).size;
      const sessionMap=new Map();
      rows.forEach(r=>{if(!r.session_id)return;const t=new Date(r.created_at).getTime();if(!Number.isFinite(t))return;const prev=sessionMap.get(r.session_id);if(!prev)sessionMap.set(r.session_id,{first:t,last:t});else{prev.first=Math.min(prev.first,t);prev.last=Math.max(prev.last,t);}});
      const sessions=sessionMap.size;
      const durations=[...sessionMap.values()].map(s=>Math.max(0,(s.last-s.first)/1000)).filter(n=>n>0);
      const avgSeconds=durations.length?Math.round(durations.reduce((a,b)=>a+b,0)/durations.length):null;
      const avgDuration=avgSeconds===null?'—':(avgSeconds>=60?Math.floor(avgSeconds/60)+' د '+(avgSeconds%60)+' ث':avgSeconds+' ث');
      setVisitorNumbers(String(visitors),String(sessions),String(rows.length),avgDuration);
      const homeVisitorStat=$('home')?.querySelector('.stats .stat .num');if(homeVisitorStat)homeVisitorStat.textContent=String(visitors);
      const monthRange=currentMonthRange();
      if(monthRange&&start&&end&&start.getTime()===monthRange.start.getTime()&&end.getTime()===monthRange.end.getTime())
        renderVisitorsChart(rows,monthRange);
      else renderVisitorsChart(rows,{start:start||new Date(rows[0]?.created_at||Date.now()),end:end||new Date()});
      if(notice)notice.textContent=(truncated?'تم تحميل أول 50,000 سجل فقط؛ ضيّق الفترة لعرض تقرير كامل. ':'تم تحميل البيانات بنجاح. ')+
        'الزوار الفريدون يُحسبون بمعرّف مجهول، والجلسات بمعرّف جلسة، ومشاهدات الصفحات بعدد السجلات.';
      if(truncated&&$('visitorsChartNotice'))$('visitorsChartNotice').textContent='الرسم مبني على أول 50,000 سجل فقط؛ ضيّق الفترة للحصول على إجمالي كامل.';
    }catch(error){
      console.error('LUX WEAR website analytics:',error);
      setVisitorNumbers('—','—','—');
      if(notice)notice.textContent='تعذر تحميل بيانات الزيارات: '+(error?.message||error?.details||error?.code||'خطأ غير معروف')+'. راجع إعداد جدول website_page_views وصلاحيات القراءة في Supabase.';
      if($('visitorsChart'))$('visitorsChart').replaceChildren();
      if($('visitorsChartLabels'))$('visitorsChartLabels').replaceChildren();
      if($('visitorsChartNotice'))$('visitorsChartNotice').textContent='لا توجد بيانات متاحة للرسم حتى ينجح الاتصال بجدول الزيارات.';
    }
  }
  function initVisitorAnalytics() {
    const from=$('visitorFrom'),to=$('visitorTo'),button=$('visitorFilter');
    const range=currentMonthRange();
    if(from&&range)from.value=localDateInput(range.start);
    if(to&&range)to.value=localDateInput(new Date(range.end.getTime()-86400000));
    button?.addEventListener('click',()=>{
      if(!from?.value||!to?.value){if(notice)notice.textContent='حدد تاريخ البداية والنهاية أولاً.';return;}
      const start=new Date(from.value+'T00:00:00');
      const end=new Date(to.value+'T00:00:00');end.setDate(end.getDate()+1);
      if(end<=start){if(notice)notice.textContent='تاريخ النهاية يجب أن يكون مساويًا لتاريخ البداية أو بعده.';return;}
      loadVisitorAnalytics(start,end);
    });
  }

  
  function renderNotifications() {
    const panel = $('notifications');
    if (!panel) return;
    const pending = records.filter(r => !r.status || r.status === 'pending')
      .sort((a,b)=>new Date(b.created_at)-new Date(a.created_at)).slice(0,8);
    const unread = pending.filter(r => !lastNotificationSeen || new Date(r.created_at) > new Date(lastNotificationSeen)).length;
    const count = $('bellCount');
    if (count) { count.textContent = unread > 9 ? '9+' : String(unread); count.style.display = unread ? 'grid' : 'none'; }
    const dot = $('surveyDot');
    if (dot) dot.style.display = pending.length ? 'inline-block' : 'none';
    const oldItems = panel.querySelectorAll('.notification-item');
    oldItems.forEach(n=>n.remove());
    const mark = $('markRead');
    const items = pending.length ? pending.map(r =>
      '<div class="notification-item '+(!lastNotificationSeen || new Date(r.created_at)>new Date(lastNotificationSeen)?'unread':'read')+'" data-review-notification="'+esc(r.id)+'">استبيان جديد من '+esc(r.customer_name || 'عميل')+' · '+esc(new Date(r.created_at).toLocaleDateString('ar-EG'))+'</div>'
    ).join('') : '<div class="notification-item read">لا توجد تقييمات جديدة قيد المراجعة.</div>';
    if (mark) mark.insertAdjacentHTML('beforebegin',items);
    else panel.insertAdjacentHTML('beforeend',items);
  }
  function render() {
    if (!table) return;
    const q = (search?.value || '').trim().toLowerCase();
    const start = from?.value ? new Date(from.value+'T00:00:00') : null;
    const end = to?.value ? new Date(to.value+'T23:59:59') : null;
    const shown = records.filter(record => {
      const matchesText = !q || (String(record.customer_name||'')+' '+String(record.phone||'')).toLowerCase().includes(q);
      const date = new Date(record.created_at);
      return matchesText && (!start || date >= start) && (!end || date <= end);
    });
    table.innerHTML = shown.length ? shown.map(record => {
      const [day,date,time] = dateParts(record.created_at);
      return '<tr><td>'+esc(day)+'</td><td>'+esc(date)+'</td><td>'+esc(time)+'</td><td>'+esc(record.customer_name)+'</td><td>'+esc(record.phone)+'</td>'+
        questions.map((_,i)=>'<td>'+esc(answerAt(record.answers,i) || '—')+'</td>').join('')+
        '<td>'+esc(record.status||'pending')+'</td><td><button class="btn" type="button" data-review-id="'+esc(record.id)+'">عرض</button> '+
        (record.status==='approved'?'':'<button class="btn" type="button" data-status="approved" data-review-id="'+esc(record.id)+'">اعتماد</button> ')+
        (record.status==='rejected'?'':'<button class="btn" type="button" data-status="rejected" data-review-id="'+esc(record.id)+'">رفض</button>')+'</td></tr>';
    }).join('') : '<tr><td colspan="18">لا توجد تقييمات مطابقة.</td></tr>';
    table.querySelectorAll('[data-review-id]').forEach(button => button.addEventListener('click', async () => {
      const record = records.find(item => String(item.id) === button.dataset.reviewId);
      if (!record) return;
      if (!button.dataset.status) { selected = record; renderDetail(selected); return; }
      button.disabled = true;
      const { data:{user} } = await supabase.auth.getUser();
      const { error } = await supabase.from('customer_reviews').update({
        status:button.dataset.status, reviewed_at:new Date().toISOString(), reviewed_by:user.id
      }).eq('id',record.id);
      if (error) { if (notice) notice.textContent='تعذر تحديث حالة التقييم: '+error.message; button.disabled=false; return; }
      record.status=button.dataset.status;
      record.reviewed_at=new Date().toISOString();
      record.reviewed_by=user.id;
      if (notice) notice.textContent=record.status==='approved'?'تم اعتماد التقييم.':'تم رفض التقييم.';
      render(); updateReports(); renderNotifications();
    }));
  }
  async function loadReviews() {
    if (notice) notice.textContent='جارٍ تحميل التقييمات من قاعدة البيانات...';
    const {data,error}=await supabase.from('customer_reviews')
      .select('id, customer_name, phone, language, answers, status, created_at, reviewed_at, reviewed_by')
      .order('created_at',{ascending:false});
    if (error) {
      if (notice) notice.textContent='تعذر تحميل التقييمات. راجع صلاحيات القراءة وسياسات RLS لجدول customer_reviews.';
      console.error('LUX WEAR customer_reviews:',error);
      return;
    }
    records=data||[];
    if (notice) notice.textContent='تم تحميل '+records.length+' تقييم من قاعدة البيانات.';
    render(); updateReports(); renderNotifications();
  }

  // Month selector already initialized above; remove duplicate declaration.
  // Export filtered survey responses to a spreadsheet-friendly CSV file.
  if (surveySection && !$('surveyExport')) {
    const exportButton=document.createElement('button');
    exportButton.id='surveyExport'; exportButton.className='btn'; exportButton.type='button';
    exportButton.textContent='تصدير الاستبيانات CSV';
    filter?.insertAdjacentElement('afterend',exportButton);
    exportButton.addEventListener('click',()=>{
      const q=(search?.value||'').trim().toLowerCase();
      const start=from?.value?new Date(from.value+'T00:00:00'):null;
      const end=to?.value?new Date(to.value+'T23:59:59'):null;
      const rows=records.filter(r=>{
        const d=new Date(r.created_at);
        return (!q||(String(r.customer_name||'')+' '+String(r.phone||'')).toLowerCase().includes(q))&&(!start||d>=start)&&(!end||d<=end);
      });
      const headers=['التاريخ','الوقت','اسم العميل','الهاتف',...questions,'الحالة'];
      const safeCsv=value=>{let s=String(value??'');if(/^[\s]*[=+\-@]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
      const csv=[headers,...rows.map(r=>[new Date(r.created_at).toLocaleDateString('en-CA'),new Date(r.created_at).toLocaleTimeString('en-GB'),r.customer_name,r.phone,...questions.map((_,i)=>answerAt(r.answers,i)),r.status||'pending'])]
        .map(row=>row.map(safeCsv).join(',')).join('\r\n');
      const blob=new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'});
      const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download='luxwear-surveys-'+new Date().toISOString().slice(0,10)+'.csv'; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
    });
  }

  // Notifications are based on real pending survey records, not demo messages.
  $('notifications')?.addEventListener('click',event=>{
    const item=event.target.closest('[data-review-notification]');
    if (!item) return;
    const navButton=document.querySelector('#nav button[data-view="surveys"]');
    navButton?.click();
    const record=records.find(r=>String(r.id)===item.dataset.reviewNotification);
    if (record) renderDetail(record);
    $('notifications')?.classList.remove('open');
  });
  $('markRead')?.addEventListener('click',()=>{
    lastNotificationSeen=new Date().toISOString();
    localStorage.setItem('luxwear-notifications-seen',lastNotificationSeen);
    renderNotifications();
  });
  filter?.addEventListener('click',render);
  search?.addEventListener('input',render);
  from?.addEventListener('change',render);
  to?.addEventListener('change',render);
  loadReviews();
  initVisitorAnalytics();
  const initialVisitorRange=currentMonthRange();
  if(initialVisitorRange)loadVisitorAnalytics(initialVisitorRange.start,initialVisitorRange.end);
// A user-triggered JSON backup of the operational tables visible to this admin.
  const home=$('home');
  if (home && ! $('luxBackupBtn')) {
    const backup=document.createElement('button');
    backup.id='luxBackupBtn'; backup.className='btn'; backup.type='button';
    backup.textContent='تنزيل نسخة احتياطية';
    backup.style.margin='0 0 14px';
    monthToolbar?.insertAdjacentElement('afterend',backup);
    backup.addEventListener('click',async()=>{
      backup.disabled=true; backup.textContent='جارٍ تجهيز النسخة...';
      const tables=['luxwear_content','customer_reviews','store_hours','care_guides','site_settings'];
      const snapshot={brand:'LUX WEAR',created_at:new Date().toISOString(),tables:{}};
      const errors=[];
      try {
        for (const name of tables) {
          const {data,error}=await supabase.from(name).select('*');
          if (error) errors.push({table:name,message:error.message});
          else snapshot.tables[name]=data||[];
        }
        snapshot.backup_warnings=errors;
        const blob=new Blob([JSON.stringify(snapshot,null,2)],{type:'application/json'});
        const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download='luxwear-admin-backup-'+new Date().toISOString().slice(0,10)+'.json'; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
        const message=errors.length?'تم تنزيل نسخة جزئية. بعض الجداول لم تسمح صلاحياتها بالقراءة: '+errors.map(x=>x.table).join('، '):'تم تنزيل النسخة الاحتياطية بنجاح.';
        let note=home.querySelector('.backup-notice');
        if (!note) {note=document.createElement('div');note.className='notice backup-notice';backup.insertAdjacentElement('afterend',note);}
        note.textContent=message;
      } catch (e) {
        let note=home.querySelector('.backup-notice'); if(!note){note=document.createElement('div');note.className='notice backup-notice';backup.insertAdjacentElement('afterend',note);}
        note.textContent='تعذر تجهيز النسخة الاحتياطية: '+(e?.message||'خطأ غير معروف');
      } finally { backup.disabled=false; backup.textContent='تنزيل نسخة احتياطية'; }
    });
  }

  supabase.auth.onAuthStateChange((event,nextSession)=>{
    if(event==='SIGNED_OUT'||!nextSession) location.replace('admin-login.html');
  });

  // Followers report isolated module logic (does not alter visitor report).
  const followersView=$('followers');
  if(followersView){
    const followerPlatforms=['facebook','instagram','tiktok','whatsapp'];
    const followerLabel={facebook:'Facebook',instagram:'Instagram',tiktok:'TikTok',whatsapp:'WhatsApp'};
    let followerRows=[];
    const followerNotice=$('followersNotice');
    const fmtFollowers=n=>Number(n||0).toLocaleString('en-US');
    function followerDate(v){return v?new Date(v).toLocaleDateString('en-GB'):'—';}
    function followerRangeRows(){
      const a=$('followersFrom')?.value,b=$('followersTo')?.value;
      return followerRows.filter(r=>(!a||new Date(r.created_at)>=new Date(a+'T00:00:00'))&&(!b||new Date(r.created_at)<new Date(b+'T23:59:59.999')));
    }
    function renderFollowerReport(){
      const rows=followerRangeRows().sort((a,b)=>new Date(a.created_at)-new Date(b.created_at));
      const latest=followerRows.length?followerRows.slice().sort((a,b)=>new Date(b.created_at)-new Date(a.created_at))[0]:null;
      const first=rows[0],last=rows[rows.length-1];
      let added=0,lost=0;
      const platformLatest={};
      for(const p of followerPlatforms){
        const ordered=followerRows.filter(r=>r.platform===p).sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));
        platformLatest[p]=ordered[0]?.followers_count??null;
        const period=followerRows.filter(r=>r.platform===p&&(! $('followersFrom')?.value||new Date(r.created_at)>=new Date($('followersFrom').value+'T00:00:00'))&&(! $('followersTo')?.value||new Date(r.created_at)<new Date($('followersTo').value+'T23:59:59.999'))).sort((a,b)=>new Date(a.created_at)-new Date(b.created_at));
        if(period.length>1){const delta=period.at(-1).followers_count-period[0].followers_count;added+=Math.max(0,delta);lost+=Math.max(0,-delta);}
        const el=$('f'+p.charAt(0).toUpperCase()+p.slice(1));
        const dEl=$( 'f'+p.charAt(0).toUpperCase()+p.slice(1)+'Delta');
        if(el)el.textContent=platformLatest[p]===null?'—':fmtFollowers(platformLatest[p]);
        if(dEl){if(period.length>1){const d=period.at(-1).followers_count-period[0].followers_count;dEl.textContent=(d>0?'+':'')+fmtFollowers(d)+' خلال الفترة';dEl.style.color=d<0?'var(--red)':'var(--green)';}else dEl.textContent='سجل واحد أو لا توجد مقارنة';}
      }
      const total=latest?followerPlatforms.reduce((s,p)=>s+(latest[p+'_count']||0),0):null;
      $('followersTotal').textContent=total===null?'—':fmtFollowers(total);
      $('followersAdded').textContent=fmtFollowers(added);
      $('followersLost').textContent=fmtFollowers(lost);
      $('followersNet').textContent=fmtFollowers(added-lost);
      const body=$('followersHistory');
      const history=followerRows.slice().sort((a,b)=>new Date(b.created_at)-new Date(a.created_at)).slice(0,30);
      if(body)body.innerHTML=history.length?history.map(r=>'<tr><td>'+followerDate(r.created_at)+'</td>'+followerPlatforms.map(p=>'<td>'+fmtFollowers(r[p+'_count']??0)+'</td>').join('')+'<td>'+fmtFollowers(followerPlatforms.reduce((s,p)=>s+(r[p+'_count']||0),0))+'</td></tr>').join(''):'<tr><td colspan="6">لا توجد قراءات محفوظة بعد.</td></tr>';
    }
    async function loadFollowerSnapshots(){
      if(followerNotice)followerNotice.textContent='جارٍ تحميل قراءات المتابعين...';
      const {data,error}=await supabase.from('follower_snapshots').select('id,facebook_count,instagram_count,tiktok_count,whatsapp_count,created_at').order('created_at',{ascending:true});
      if(error){if(followerNotice)followerNotice.textContent='تعذر قراءة جدول follower_snapshots. أنشئ الجدول باستخدام SQL المرفق ثم أعد تحميل الصفحة. التفاصيل: '+error.message;console.warn('followers snapshots',error);return;}
      followerRows=(data||[]).map(r=>({...r,facebook:r.facebook_count,instagram:r.instagram_count,tiktok:r.tiktok_count,whatsapp:r.whatsapp_count}));
      renderFollowerReport();
      if(followerNotice)followerNotice.textContent='تم تحميل '+followerRows.length+' قراءة فعلية محفوظة. سجّل قراءة جديدة لتحديث المقارنة.';
    }
    $('followersApply')?.addEventListener('click',renderFollowerReport);
    $('followersSave')?.addEventListener('click',async()=>{
      const btn=$('followersSave');btn.disabled=true;
      const values={};
      for(const p of followerPlatforms){const v=$( 'follower'+p.charAt(0).toUpperCase()+p.slice(1)+'Input')?.value;if(v===''||v===undefined){if(followerNotice)followerNotice.textContent='أدخل أعداد المنصات الأربع قبل حفظ القراءة.';btn.disabled=false;return;}const n=Number(v);if(!Number.isInteger(n)||n<0){if(followerNotice)followerNotice.textContent='الأعداد يجب أن تكون أرقامًا صحيحة غير سالبة.';btn.disabled=false;return;}values[p+'_count']=n;}
      const {data:{user}}=await supabase.auth.getUser();
      const {error}=await supabase.from('follower_snapshots').insert({...values,created_by:user?.id});
      if(error){if(followerNotice)followerNotice.textContent='تعذر حفظ القراءة: '+error.message;btn.disabled=false;return;}
      followerPlatforms.forEach(p=>{const input=$('follower'+p.charAt(0).toUpperCase()+p.slice(1)+'Input');if(input)input.value='';});
      if(followerNotice)followerNotice.textContent='تم حفظ القراءة بنجاح.';
      await loadFollowerSnapshots();btn.disabled=false;
    });
    loadFollowerSnapshots();
  }

}
