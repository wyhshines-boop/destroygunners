export function initUpdates(api,toast){
 const rows=[...document.querySelectorAll('[data-policy-build]')];
 async function refresh(row){
  if(row.busy)return;
  row.busy=true;
  const build=Number(row.dataset.policyBuild),sha256=row.dataset.hash;
  const select=row.querySelector('select'),button=row.querySelector('button'),hint=row.querySelector('[role=status]');
  select.disabled=button.disabled=true;
  hint.textContent='读取中…';
  try{
   const data=await api('GetUpdatePolicy',{build,sha256},{quiet:true});
   if(data.build!==build||data.sha256!==sha256)throw Error();
   const forced=data.force_update??(row.dataset.default==='true');
   select.value=String(forced);
   select.disabled=false;
   hint.textContent=forced?'已设为强制更新':'可跳过';
   select.onchange=()=>{button.disabled=select.value===String(forced);};
   button.onclick=async()=>{
    const force_update=select.value==='true';
    if(row.busy||force_update===forced)return;
    if(force_update&&!confirm('强制更新到 Build '+build+'？版本发布后，支持该策略的旧客户端必须更新或退出游戏。'))return;
    row.busy=true;select.disabled=button.disabled=true;
    try{
     await api('SetUpdatePolicy',{build,sha256,force_update},{quiet:true});
     toast('Build '+build+' 更新策略已保存','ok');
    }catch{toast('保存未确认，请检查当前策略','bad');}
    finally{row.busy=false;await refresh(row);}
   };
  }catch{hint.textContent='读取失败，请重试';}
  finally{row.busy=false;}
 }
 const load=()=>rows.forEach(row=>refresh(row));
 document.querySelector('#policy-refresh').onclick=load;
 return load;
}
