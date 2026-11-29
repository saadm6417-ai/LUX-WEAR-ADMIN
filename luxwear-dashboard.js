import { supabase, requireLuxAdmin } from './luxwear-supabase.js';

const session = await requireLuxAdmin();
if (session) {
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const logout = $('logoutBtn');
  logout?.addEventListener('click', async event => {
    event.preventDefault(); event.stopImmediatePropagation();
    logout.disabled=true; logout.textContent='جارٍ تسجيل الخروج...';
    try { await supabase.auth.signOut(); } catch(err) { console.error('Logout error:',err); }
    finally { location.replace('./admin-login.html?logout=1'); }
  }, true);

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

  // Real month selector, replacing the previous demo alert.
  const monthToolbar=document.querySelector('.month-toolbar');
  const monthButton=$('monthBtn');
  if (monthToolbar && monthButton && !$('reportMonth')) {
    const monthInput=document.createElement('input');
    monthInput.type='month'; monthInput.id='reportMonth';
    const now=new Date(); monthInput.value=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0');
    monthInput.setAttribute('aria-label','تحديد شهر التقرير');
    monthInput.style.cssText='background:#101215;color:var(--gold2);border:1px solid #53432d;border-radius:9px;padding:9px;max-width:160px';
    monthButton.replaceWith(monthInput);
    monthInput.addEventListener('change',updateReports);
    updateReports();
  }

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
      const safeCsv=value=>{let s=String(value??'');if(/^[\\s]*[=+\\-@]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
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
}
