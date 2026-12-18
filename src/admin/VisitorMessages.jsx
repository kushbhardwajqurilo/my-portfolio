import React,{useEffect,useState} from "react";
import {ChevronLeft,ChevronRight,Mail,RefreshCw} from "lucide-react";
const date=value=>value?new Date(value).toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short"}):"—";
export default function VisitorMessages({token,request,onExpired,dashboardRefresh}){
 const [items,setItems]=useState([]),[total,setTotal]=useState(0),[page,setPage]=useState(1),[refresh,setRefresh]=useState(0);
 const [loading,setLoading]=useState(true),[error,setError]=useState(""),[selected,setSelected]=useState(null),[detailLoading,setDetailLoading]=useState(false);
 const [selectedId,setSelectedId]=useState(null);
 useEffect(()=>{
  const controller=new AbortController();setLoading(true);setError("");
  request("/visitor-messages?"+new URLSearchParams({page:String(page),limit:"10"}),token,"GET",undefined,controller.signal)
   .then(data=>{if(!controller.signal.aborted){setItems(data.items);setTotal(data.total);}})
   .catch(err=>{if(!controller.signal.aborted){setError(err.message);if(err.status===401)onExpired();}})
   .finally(()=>{if(!controller.signal.aborted)setLoading(false);});
  return()=>controller.abort();
 },[token,request,onExpired,page,refresh,dashboardRefresh]);
 useEffect(()=>{
  if(!selectedId){setSelected(null);setDetailLoading(false);return;}
  const controller=new AbortController();setDetailLoading(true);setSelected(null);setError("");
  request("/visitor-messages/"+encodeURIComponent(selectedId),token,"GET",undefined,controller.signal)
   .then(data=>{if(!controller.signal.aborted)setSelected(data);})
   .catch(err=>{if(!controller.signal.aborted){setError(err.message);if(err.status===401)onExpired();}})
   .finally(()=>{if(!controller.signal.aborted)setDetailLoading(false);});
  return()=>controller.abort();
 },[token,request,onExpired,selectedId,refresh,dashboardRefresh]);
 return <>
  {error&&<div className="adm-error" role="alert">{error}</div>}
  <section className="adm-table-card">
   <div className="adm-table-title"><h2><Mail size={18}/> Visitor messages <span>{total}</span></h2><button type="button" disabled={loading} onClick={()=>setRefresh(x=>x+1)}><RefreshCw size={16}/> Refresh</button></div>
   <div className="adm-table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Subject</th><th>Received</th><th>Details</th></tr></thead><tbody>
   {items.map(item=><tr key={item._id}><td>{item.name}</td><td>{item.email}</td><td className="adm-subject">{item.subject}</td><td>{date(item.createdAt)}</td><td><button type="button" onClick={()=>setSelectedId(item._id)}>View message</button></td></tr>)}
   </tbody></table>{!items.length&&<p className="adm-empty">{loading?"Loading visitor messages…":"No contact form messages found."}</p>}</div>
   <div className="adm-pager"><span>Page {page} of {Math.max(1,Math.ceil(total/10))}</span><button aria-label="Previous message page" disabled={page===1||loading} onClick={()=>{setPage(x=>x-1);setSelectedId(null);}}><ChevronLeft/></button><button aria-label="Next message page" disabled={page*10>=total||loading} onClick={()=>{setPage(x=>x+1);setSelectedId(null);}}><ChevronRight/></button></div>
  </section>
  {selectedId&&<section className="adm-detail" aria-label="Visitor message details"><header><h2>Message details</h2><button onClick={()=>setSelectedId(null)}>Close</button></header>
   {detailLoading?<p className="adm-empty">Loading message…</p>:selected?<><dl><dt>Name</dt><dd>{selected.name}</dd><dt>Email</dt><dd>{selected.email}</dd><dt>Subject</dt><dd>{selected.subject}</dd><dt>Received</dt><dd>{date(selected.createdAt)}</dd></dl>
   <div className="adm-message-body"><h3>Message</h3><p>{selected.message}</p></div></>:null}
  </section>}
 </>;
}
