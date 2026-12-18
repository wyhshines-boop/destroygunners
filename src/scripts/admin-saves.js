const names=["DA-01", "XDA-01A", "ETMLT-X", "DA-03A", "DA-01/RA", "XDA-03c1", "XDA-01C", "XDA-01C2", "DFA-0", "XDA-03c2", "XDA-01B", "DFA-0/Bst", "XDA-04", "DFA-0C", "XDA-01B2", "XDA-04B", "XDA-03c3", "TYPE-0110", "SDA-06", "XDA-05", "DA-05", "DFA-05K", "DA-04"];
const labels={hour:'小时备份',day:'每日备份',migration:'升级时保留',manual:'手动备份',before_restore:'恢复前备份',recent:'近期历史',current:'当前云档'};
const time=s=>new Date(s).toLocaleString('zh-CN',{hour12:false,timeZone:'Asia/Shanghai'});
const el=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n};
const summary=s=>s.valid?'Lv.'+s.level+' · '+s.owned.length+' 台机甲':'校验失败';
export function initSaveManager(api,toast){
 const $=id=>document.getElementById(id);
 const input=$('save-dgid'),form=$('save-search'),hint=$('save-result'),current=$('save-current');
 const history=$('save-history'),audit=$('save-audit'),more=$('save-more'),dialog=$('save-confirm');
 const typed=$('confirm-dgid'),confirm=$('save-restore');
 let epoch=0,view=null,target=null,busy=false;
 function clear(){
  ++epoch;view=null;target=null;hint.textContent='';current.replaceChildren();history.replaceChildren();audit.replaceChildren();
  more.hidden=true;if(dialog.open)dialog.close();
 }
 function lock(on){
  busy=on;input.disabled=on;form.querySelector('button').disabled=on;
  for(const b of [more,...history.querySelectorAll('button'),...current.querySelectorAll('button')])b.disabled=on;
 }
 function card(s,live){
  const item=el('article',''),body=el('div','');
  body.append(el('strong',labels[s.kind]+' · v'+s.revision+' · '+summary(s)),el('p',time(s.time)+' 北京时间'));
  if(s.valid&&s.owned.length){
   const details=el('details','');details.append(el('summary','机甲清单'),el('p',s.owned.map(i=>names[i]||'#'+i).join(' / ')));body.append(details);
  }
  item.append(body);
  if(s.valid&&view.current.valid&&(live||s.sha256!==view.current.sha256)){
   const button=el('button',live?'手动备份':'恢复此版');
   button.onclick=()=>{
    if(busy)return;
    if(live)return write(null);
    target=s;typed.value='';confirm.disabled=true;
    $('restore-diff').textContent='DGID '+view.dgid+'\n当前 v'+view.current.revision+' · '+summary(view.current)+'\n恢复至 v'+s.revision+' · '+summary(s)+'\n'+time(s.time)+(s.level<view.current.level?'\n警告：恢复后等级会降低。':'');
    dialog.showModal();typed.focus();
   };
   item.append(button);
  }
  return item;
 }
 async function load(append=false){
  if(busy)return;
  if(!append)clear();
  const id=epoch, dg=input.value;
  lock(true);hint.textContent='正在读取存档…';
  try{
   const data=await api('SaveAdminList',{dgid:dg,before:append?view.next:undefined},{quiet:true});
   if(id!==epoch)return;
   if(data.dgid!==dg||append&&(view.uid!==data.uid||view.current.revision!==data.current.revision))throw new Error('存档已变化，请重新查询');
   view=data;
   hint.textContent='DGID '+dg+' · 角色资料 Lv.'+data.profile_level+(data.profile_level>data.current.level?' · 角色等级高于云档，请先核对原手机。':'');
   current.replaceChildren(card(data.current,true));
   if(!append)history.append(el('h4','历史备份'));
   for(const entry of data.entries)history.append(card(entry,false));
   if(!append&&!data.entries.length)history.append(el('p','暂无历史备份'));
   more.hidden=!data.next;
   audit.replaceChildren();
   if(data.audit.length)audit.append(el('h4','最近恢复记录'));
   for(const a of data.audit)audit.append(el('p',time(a.restored_at)+' · '+(a.actor==='admin'?'管理员恢复 v'+a.source_revision:'玩家救援')+' · v'+a.previous_revision+' → v'+a.revision));
  }catch(e){if(id===epoch){clear();hint.textContent=e.message||'查询失败'}}
  finally{lock(false)}
 }
 async function write(s){
  if(busy||!view||input.value!==view.dgid)return;
  const id=epoch;
  const body={dgid:view.dgid,uid:view.uid,expected:view.current.revision,current_hash:view.current.sha256};
  if(s)Object.assign(body,{source:s.revision,source_hash:s.sha256,confirm_dgid:typed.value});
  lock(true);hint.textContent=s?'正在恢复…':'正在备份…';
  try{
   await api(s?'SaveAdminRestore':'SaveAdminBackup',body,{quiet:true});
   if(id!==epoch)return;
   toast(s?'已恢复，原云档已备份':'已保留当前云档','ok');
  }catch(e){
   if(id===epoch){clear();hint.textContent=(e.code?e.message:'操作结果待核对')+'，请重新查询。'}
   return;
  }finally{lock(false)}
  await load();
 }
 form.onsubmit=e=>{e.preventDefault();load()};
 more.onclick=()=>load(true);
 input.oninput=clear;
 for(const id of ['token','base'])$(id).addEventListener('input',clear);
 typed.oninput=()=>{confirm.disabled=!view||typed.value!==view.dgid};
 $('save-cancel').onclick=()=>dialog.close();
 confirm.onclick=()=>{if(target&&view&&typed.value===view.dgid){dialog.close();write(target)}};
 return {clear};
}
