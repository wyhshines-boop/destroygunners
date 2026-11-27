const requestIdPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function normalizeCoinBatch(value){
 if(!value)return null;
 if(typeof value.signature!=='string'||!value.entries||typeof value.entries!=='object'||Array.isArray(value.entries))throw new Error('金币流水格式异常');
 const [server,uids,amount,note]=JSON.parse(value.signature);
 if(typeof server!=='string'||!server||!Array.isArray(uids)||!uids.length||uids.some(uid=>typeof uid!=='string')||!Number.isSafeInteger(amount)||amount===0||Math.abs(amount)>1000000||typeof note!=='string')throw new Error('金币流水格式异常');
 if(new Set(uids).size!==uids.length||Object.keys(value.entries).length!==uids.length||uids.some(uid=>!Object.hasOwn(value.entries,uid)||!requestIdPattern.test(value.entries[uid]?.id)))throw new Error('金币流水不完整');
 return {signature:value.signature,server,payload:{amount,note},entries:structuredClone(value.entries)};
}
export function makeCoinBatch(server,uids,amount,note,id){
 const sorted=[...new Set(uids)].sort();
 return normalizeCoinBatch({signature:JSON.stringify([server,sorted,amount,note]),entries:Object.fromEntries(sorted.map(uid=>[uid,{id:id(),done:false}]))});
}
export function coinBatchProgress(batch){
 const entries=Object.values(batch.entries),done=entries.filter(e=>e.done).length,skipped=entries.filter(e=>!e.done&&e.skipped).length;
 return {total:entries.length,done,skipped,pending:entries.length-done-skipped};
}
export async function processCoinBatch(batch,grant,save,onProgress=()=>{}){
 for(const [uid,entry] of Object.entries(batch.entries)){
  if(entry.done||entry.skipped)continue;
  try{const result=await grant({uid,...batch.payload,request_id:entry.id});entry.done=true;entry.balance=result.balance;delete entry.error;}
  catch(error){entry.error=error.message||'连接失败';if(error.code==='ACCOUNT_NOT_FOUND'){entry.skipped=true;entry.reason='ACCOUNT_NOT_FOUND';}}
  // A storage failure must stop the batch; never silently replace persisted request IDs.
  save(batch);onProgress(coinBatchProgress(batch));
 }
 return coinBatchProgress(batch);
}
