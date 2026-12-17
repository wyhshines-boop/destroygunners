const states={new:'待处理',working:'处理中',done:'已处理'};
const topics={bug:'游戏故障',balance:'PvP 与平衡性',account:'账户与存档',idea:'功能建议',other:'其他'};
function el(tag,text){
 const node=document.createElement(tag);
 node.textContent=text;
 return node;
}
export function initFeedback(api,toast){
 const view=document.querySelector('[data-view="feedback"]');
 const filter=view.querySelector('select'),list=view.querySelector('#feedback-items');
 const refresh=view.querySelector('#feedback-refresh'),more=view.querySelector('#feedback-more');
 const hint=view.querySelector('[role=status]');
 let cursor=null,generation=0;
 function entry(item){
  const card=el('article',''),head=el('div',''),status=el('select','');
  head.className='row';
  const title=el('strong','#'+item.id+' · '+topics[item.category]+' · '+item.locale);
  title.className='grow';
  status.setAttribute('aria-label','反馈 #'+item.id+' 状态');
  for(const [key,label] of Object.entries(states))status.add(new Option(label,key));
  status.value=item.state;
  status.onchange=async()=>{
   status.disabled=true;
   try{
    const result=await api('FeedbackAdminState',{id:item.id,previous:item.state,state:status.value},{quiet:true});
    item.state=result.state;
    if(filter.value&&filter.value!==item.state){card.remove();if(!list.childElementCount)load();}
    toast('状态已更新','ok');
   }catch{status.value=item.state;toast('未确认修改，请刷新后重试','bad');}
   finally{status.disabled=false;}
  };
  head.append(title,el('time',new Date(item.created_at).toLocaleString('zh-CN')),status);
  card.append(head,el('p',item.content));
  if(item.dgid||item.email)card.append(el('small',[item.dgid&&'DGID '+item.dgid,item.email].filter(Boolean).join(' · ')));
  return card;
 }
 async function load(append=false){
  const current=++generation;
  if(!append){cursor=null;list.replaceChildren();more.hidden=true;}
  hint.textContent='读取中…';more.disabled=refresh.disabled=true;
  try{
   const result=await api('FeedbackAdminList',{state:filter.value||null,before:cursor},{quiet:true});
   if(generation!==current)return;
   list.append(...result.items.map(entry));
   cursor=result.items.at(-1)?.id;
   more.hidden=!result.more;
   hint.textContent=list.childElementCount?'':'暂无反馈';
  }catch{if(current===generation)hint.textContent='读取失败，请检查连接并刷新。';}
  finally{if(current===generation)more.disabled=refresh.disabled=false;}
 }
 filter.onchange=refresh.onclick=()=>load();
 more.onclick=()=>load(true);
 return {load,clear(){generation++;list.replaceChildren();cursor=null;more.hidden=true;hint.textContent='';refresh.disabled=false;}};
}
