import { supabase, requireLuxAdmin } from './luxwear-supabase.js';
const session=await requireLuxAdmin();
if(!session) throw new Error('Admin session required');
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let employees=[];
let editingIndex=null;
const note=(s,bad=false)=>{const n=$('employeeNotice');if(n){n.textContent=s;n.style.color=bad?'#e2a0a0':''}};
const fields=['employeeName','employeePhone','employeeEmail','employeeJob'];
function resetForm(){editingIndex=null;fields.forEach(id=>$(id).value='');$('employeeSave').textContent='＋ إضافة موظف';}
async function load(){
 note('جارٍ تحميل سجل الموظفين...');
 const {data,error}=await supabase.from('luxwear_content').select('payload').eq('content_key','employees').maybeSingle();
 if(error){note('تعذر تحميل السجل: '+error.message,true);return}
 employees=Array.isArray(data?.payload?.employees)?data.payload.employees:[];
 render();note('تم تحميل '+employees.length+' موظف.');
}
function render(){
 $('employeeRows').innerHTML=employees.map((e,i)=>'<tr><td>'+esc(e.name)+'</td><td>'+esc(e.phone)+'</td><td>'+esc(e.email)+'</td><td>'+esc(e.job)+'</td><td>'+esc(e.createdAt?new Date(e.createdAt).toLocaleDateString('ar-EG'):'—')+'</td><td><button class="btn" data-edit-employee="'+i+'">تعديل</button> <button class="btn" data-remove="'+i+'">حذف</button></td></tr>').join('')||'<tr><td colspan="6">لا يوجد موظفون مسجلون.</td></tr>';
}
async function save(){
 const {error}=await supabase.from('luxwear_content').upsert({content_key:'employees',title:'سجل الموظفين',payload:{employees},is_published:false},{onConflict:'content_key'});
 if(error){note('فشل حفظ سجل الموظفين: '+error.message,true);return false}
 return true;
}
$('employeeSave').addEventListener('click',async()=>{
 const name=$('employeeName').value.trim(), phone=$('employeePhone').value.trim();
 if(!name){note('اسم الموظف مطلوب.',true);return}
 if(phone && !/^[+0-9\s()-]{7,20}$/.test(phone)){note('رقم الهاتف غير صالح.',true);return}
 if(employees.some((x,i)=>i!==editingIndex&&phone&&String(x.phone||'').trim()===phone)){note('رقم الهاتف مسجل لموظف آخر بالفعل.',true);return}
 if(employees.some((x,i)=>i!==editingIndex&&String(x.name||'').trim().toLowerCase()===name.toLowerCase()&&String(x.phone||'').trim()===phone)){note('يوجد موظف بنفس الاسم ورقم الهاتف بالفعل.',true);return}
 const email=$('employeeEmail').value.trim();
 if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){note('صيغة البريد الإلكتروني غير صحيحة.',true);return}
 const wasEditing=editingIndex!==null;
 const entry={name,phone,email,job:$('employeeJob').value.trim()};
 const previous=editingIndex===null?null:structuredClone(employees[editingIndex]);
 if(editingIndex===null) employees.push({...entry,createdAt:new Date().toISOString()});
 else employees[editingIndex]={...employees[editingIndex],...entry};
 if(await save()){render();resetForm();note(wasEditing?'تم تحديث بيانات الموظف.':'تمت إضافة الموظف بنجاح.');}
 else {if(editingIndex===null)employees.pop();else employees[editingIndex]=previous;render();}
});
$('employeeRows').addEventListener('click',async event=>{
 const edit=event.target.closest('[data-edit-employee]');
 if(edit){editingIndex=Number(edit.dataset.editEmployee);const e=employees[editingIndex];if(!e)return;
 $('employeeName').value=e.name||'';$('employeePhone').value=e.phone||'';$('employeeEmail').value=e.email||'';$('employeeJob').value=e.job||'';
 $('employeeSave').textContent='حفظ التعديلات';$('employeeName').scrollIntoView({behavior:'smooth',block:'center'});return;}
 const b=event.target.closest('[data-remove]');if(!b)return;
 const index=Number(b.dataset.remove);if(!confirm('حذف بيانات هذا الموظف؟'))return;
 const removed=employees.splice(index,1)[0];if(await save()){if(editingIndex===index)resetForm();else if(editingIndex!==null&&editingIndex>index)editingIndex--;render();note('تم حذف الموظف.')}else {employees.splice(index,0,removed);render();}
});
load();
