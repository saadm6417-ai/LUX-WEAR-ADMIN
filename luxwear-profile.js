import { supabase } from './luxwear-supabase.js';
const root=document.getElementById('profile');
if(root){
 const $=id=>document.getElementById(id);
 const name=root.querySelector('input[placeholder="اسم المدير"]');
 const phone=root.querySelector('input[placeholder="رقم الهاتف"]');
 const email=root.querySelector('input[placeholder="البريد الإلكتروني"]');
 const save=root.querySelector('.profile-actions button.primary');
 const note=$('passwordNotice');
 const photoNotice=$('profilePhotoNotice');
 const photoInput=$('profilePhotoInput');
 const avatarBtn=$('globalProfileAvatar');
 let user=null,avatarUrl='',avatarPath='';
 const say=(el,msg)=>{if(el)el.textContent=msg;};
 function renderAvatar(){if(!avatarBtn)return;avatarBtn.innerHTML=avatarUrl?'<img src="'+avatarUrl.replace(/&/g,'&amp;').replace(/"/g,'&quot;')+'" alt="صورة الملف الشخصي">':'<span class="avatar-fallback">♙</span>';avatarBtn.style.display=avatarUrl?'flex':'none';}
 try{
  const {data,error}=await supabase.auth.getUser();if(error)throw error;
  user=data?.user;
  if(!user){say(note,'انتهت جلسة الحساب. يرجى تسجيل الدخول.');location.replace('./admin-login.html');}
  else{
   const {data:admin,error:adminError}=await supabase.from('admin_users').select('user_id').eq('user_id',user.id).maybeSingle();
   if(adminError||!admin){say(note,'بيانات الحساب غير معتمدة في قاعدة البيانات.');location.replace('./admin-login.html?access=denied');}else{
   // Restore the account profile fields from the same Auth user (stable user_id after email change).
   const m=user.user_metadata||{};
   if(name)name.value=m.full_name||m.name||m.display_name||'';
   const greeting=document.getElementById('welcomeGreeting');
   const displayName=(m.full_name||m.name||m.display_name||name?.value||'').trim();
   if(greeting){const hour=new Date().getHours();greeting.textContent=(hour>=5&&hour<12?'صباح الخير يا ':'مساء الخير يا ')+(displayName||'');}
   if(phone)phone.value=m.phone||m.phone_number||'';
   if(email)email.value=user.email||'';
   avatarUrl=m.avatar_url||m.picture||'';avatarPath=m.avatar_path||'';
   say(note,'تم تحميل بيانات الملف الشخصي للحساب.');
   }
  }
 }catch(e){say(note,'تعذر تحميل بيانات الحساب المعتمدة: '+(e?.message||'خطأ'));console.error(e);}

 const passkeyEnroll=document.createElement('button');passkeyEnroll.type='button';passkeyEnroll.textContent='تسجيل الدخول بالبصمة أو الوجه لهذا الجهاز';passkeyEnroll.style.cssText='margin:12px 0 0;padding:12px;border:1px solid #c6a36a;border-radius:10px;background:#24211b;color:#e1c38e;width:100%;flex:0 0 100%;order:99;font-weight:700;cursor:pointer';const profileActions=root.querySelector('.profile-actions');if(profileActions)profileActions.appendChild(passkeyEnroll);passkeyEnroll.addEventListener('click',async()=>{passkeyEnroll.disabled=true;try{const {data,error}=await supabase.auth.registerPasskey();if(error)throw error;}catch(e){console.warn('Passkey enrollment failed:',e);}finally{passkeyEnroll.disabled=false;}}); renderAvatar();
 avatarBtn?.addEventListener('click',()=>document.querySelector('#nav button[data-view="profile"]')?.click());
 save?.addEventListener('click',async()=>{
  if(!user)return;
  const nextEmail=email?.value.trim().toLowerCase()||user.email||'';
  const profilePayload={data:{full_name:name?.value.trim()||'',name:name?.value.trim()||'',phone:phone?.value.trim()||''}};
  if(nextEmail!==user.email){
   if(!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(nextEmail)){say(note,'صيغة البريد الإلكتروني غير صحيحة.');return;}
   save.disabled=true;say(note,'جارٍ إرسال طلب تغيير البريد...');
   try{
    // Submit email + profile metadata together to avoid separate auth update calls.
    const {data,error}=await supabase.auth.updateUser(
      {email:nextEmail,data:{full_name:name?.value.trim()||'',name:name?.value.trim()||'',phone:phone?.value.trim()||''}},
      {emailRedirectTo:'https://saadm6417-ai.github.io/LUX-WEAR-ADMIN/admin-dashboard.html'}
    );
    if(error)throw error;
    user=data.user||user;
    if(email)email.value=nextEmail;
    say(note,'تم إرسال طلب تغيير البريد إلى '+nextEmail+'. افتح رسالة التأكيد واتبع الرابط لإتمام التغيير. قد يتطلب الأمر تأكيد البريد الحالي والجديد حسب إعدادات الأمان.');
   }catch(e){say(note,'لم يتم إرسال طلب تغيير البريد: '+(e?.message||'خطأ'));console.error(e);}
   finally{save.disabled=false;}
   return;
  }
  save.disabled=true;say(note,'جارٍ حفظ بيانات الملف الشخصي...');
  try{const {data,error}=await supabase.auth.updateUser(profilePayload);if(error)throw error;user=data.user||user;say(note,'تم حفظ الاسم ورقم الهاتف بنجاح.');}
  catch(e){say(note,'تعذر حفظ بيانات الملف الشخصي: '+(e?.message||'خطأ'));console.error(e);}
  finally{save.disabled=false;}
 });

 photoInput?.addEventListener('change',async()=>{
  const file=photoInput.files?.[0];if(!file)return;
  if(!file.type.startsWith('image/')){say(photoNotice,'اختر صورة صالحة.');return;}
  if(file.size>5*1024*1024){say(photoNotice,'حجم الصورة لا يزيد عن 5 ميجابايت.');photoInput.value='';return;}
  photoInput.disabled=true;say(photoNotice,'جارٍ رفع الصورة...');
  try{const ext=(file.name.split('.').pop()||'jpg').replace(/[^a-z0-9]/gi,'').toLowerCase()||'jpg',path=user.id+'/avatar-'+Date.now()+'.'+ext;
   const {error}=await supabase.storage.from('profile-avatars').upload(path,file,{upsert:true,contentType:file.type});if(error)throw error;
   avatarUrl=supabase.storage.from('profile-avatars').getPublicUrl(path).data.publicUrl;
   const {error:updateError}=await supabase.auth.updateUser({data:{avatar_url:avatarUrl,avatar_path:path}});if(updateError)throw updateError;
   avatarPath=path;renderAvatar();say(photoNotice,'تم تحديث الصورة.');
  }catch(e){say(photoNotice,'تعذر رفع الصورة: '+(e?.message||'راجع صلاحيات التخزين.'));console.error(e);}finally{photoInput.disabled=false;}
 });
 const modal=$('passwordModal'),open=$('openPasswordChange'),close=$('closePasswordChange'),change=$('changeProfilePassword'),msg=$('passwordModalNotice'),newPass=$('newProfilePassword'),confirmPass=$('confirmProfilePassword'),match=$('passwordMatchNotice');
 const closeModal=()=>{modal?.classList.remove('open');modal?.setAttribute('aria-hidden','true');};
 open?.addEventListener('click',()=>{say(msg,'');if(modal){modal.classList.add('open');modal.setAttribute('aria-hidden','false');newPass?.focus();}});
 close?.addEventListener('click',closeModal);modal?.addEventListener('click',e=>{if(e.target===modal)closeModal();});
 function resetConfirmState(){if(confirmPass){confirmPass.style.borderColor='';confirmPass.style.boxShadow='';}if(match){match.textContent='';match.style.display='none';}}
 function showPasswordSuccess(){const overlay=document.createElement('div');overlay.style.cssText='position:fixed;inset:0;z-index:99999;display:grid;place-items:center;padding:20px;background:rgba(0,0,0,.72);backdrop-filter:blur(5px);';overlay.innerHTML='<div style="width:min(390px,100%);padding:28px 22px;border-radius:20px;text-align:center;background:linear-gradient(145deg,#202124,#151619);border:1px solid rgba(198,163,106,.55);box-shadow:0 24px 80px #0009;color:#f1eee8"><div style="width:64px;height:64px;margin:0 auto 15px;border-radius:50%;display:grid;place-items:center;background:rgba(107,183,154,.14);color:#6bb79a;font-size:34px">✓</div><h3 style="margin:0 0 10px;color:#e1c38e;font-size:19px">تم بنجاح</h3><p style="margin:0;color:#ddd;line-height:1.8;font-size:14px">تم حفظ كلمة المرور الجديدة بنجاح.</p><button type="button" style="margin-top:22px;padding:10px 28px;border-radius:10px;border:1px solid #c6a36a;background:#c6a36a;color:#16120c;font-weight:bold">حسنًا</button></div>';overlay.querySelector('button').addEventListener('click',()=>overlay.remove());overlay.addEventListener('click',e=>{if(e.target===overlay)overlay.remove();});document.body.appendChild(overlay);}
 newPass?.addEventListener('input',resetConfirmState);confirmPass?.addEventListener('input',resetConfirmState);
 change?.addEventListener('click',async()=>{
  const n=newPass?.value||'',c=confirmPass?.value||'';
  resetConfirmState();
  if(!n||!c){say(msg,'من فضلك املأ الحقلين.');return;}if(n.length<12){say(msg,'كلمة المرور يجب ألا تقل عن 12 حرفًا.');return;}if(n!==c){say(msg,'كلمتا المرور غير متطابقتين.');if(confirmPass){confirmPass.style.borderColor='#ff4545';confirmPass.style.boxShadow='0 0 0 3px rgba(255,69,69,.38)';}if(match){match.textContent='كلمتا المرور غير متطابقتين. يرجى التأكد.';match.style.display='block';match.className='notice password-match-error';}return;}
  change.disabled=true;say(msg,'جارٍ تحديث كلمة المرور...');
  try{const {error}=await supabase.auth.updateUser({password:n});if(error)throw error;say(msg,'');newPass.value='';confirmPass.value='';resetConfirmState();showPasswordSuccess();closeModal();}
  catch(e){say(msg,'تعذر تغيير كلمة المرور: '+(e?.message||'خطأ'));console.error(e);}finally{change.disabled=false;}
 });
 $('deleteProfilePhoto')?.addEventListener('click',async()=>{
  if(!avatarUrl){say(photoNotice,'لا توجد صورة لحذفها.');return;}const btn=$('deleteProfilePhoto');btn.disabled=true;say(photoNotice,'جارٍ حذف الصورة...');
  try{let p=avatarPath;if(!p){const marker='/storage/v1/object/public/profile-avatars/';const i=avatarUrl.indexOf(marker);if(i>=0)p=decodeURIComponent(avatarUrl.slice(i+marker.length).split('?')[0]);}
   if(p){const {error}=await supabase.storage.from('profile-avatars').remove([p]);if(error)throw error;}
   const {error}=await supabase.auth.updateUser({data:{avatar_url:null,avatar_path:null}});if(error)throw error;avatarUrl='';avatarPath='';renderAvatar();say(photoNotice,'تم حذف الصورة.');
  }catch(e){say(photoNotice,'تعذر حذف الصورة: '+(e?.message||'خطأ'));}finally{btn.disabled=false;}
 });
 document.querySelectorAll('[data-eye]').forEach(btn=>{const eye='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>';const eyeOff='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/><path d="M3 3l18 18"/></svg>';btn.innerHTML=eye;btn.addEventListener('click',()=>{const f=$(btn.dataset.eye);if(!f)return;f.type=f.type==='password'?'text':'password';btn.innerHTML=f.type==='text'?eyeOff:eye;btn.setAttribute('aria-label',f.type==='text'?'إخفاء كلمة المرور':'إظهار كلمة المرور');});});
 }
