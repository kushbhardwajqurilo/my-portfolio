import React,{useState,useEffect,useCallback} from "react";
import {ShieldCheck,LogOut,RefreshCw,Users,BriefcaseBusiness,MessageCircle,ChevronLeft,ChevronRight,LockKeyhole,Activity} from "lucide-react";
import {normalizeBase} from "../chatbot/api.mjs";
import "./admin.css";
import VisitorMessages from "./VisitorMessages";
const base=(()=>{try{return normalizeBase(import.meta.env.VITE_CHATBOT_API_URL||(import.meta.env.DEV?"http://localhost:4001":""));}catch{return "";}})();
const key="portfolio-admin:"+base;
const getToken=()=>{try{return sessionStorage.getItem(key)||"";}catch{return "";}};
function store(token){try{token?sessionStorage.setItem(key,token):sessionStorage.removeItem(key);}catch{/* browser restrictions */}}
async function request(path,token,method="GET",data,signal){
 const res=await fetch(base+"/api/chatbot/admin"+path,{method,signal,credentials:"omit",cache:"no-store",headers:{...(token?{Authorization:"Bearer "+token}:{}),...(data?{"Content-Type":"application/json"}:{})},...(data?{body:JSON.stringify(data)}:{})});
 if(!res.ok)throw Object.assign(new Error(res.status===401?"Invalid or expired login.":res.status===429?"Too many attempts. Try again later.":res.status===503?"Admin access is not configured.":"Request failed. Please try again."),{status:res.status});
 const payload=await res.json();return payload.data;
}
const statuses=["new","contacted","closed"];
const nice=s=>String(s||"").replace(/([A-Z])/g," $1").replace(/^./,x=>x.toUpperCase());
const date=s=>s?new Date(s).toLocaleDateString(undefined,{dateStyle:"medium"}):"—";
export default function Admin(){
 const [tab,setTab]=useState("leads");
 const [token,setToken]=useState(getToken),[password,setPassword]=useState(""),[error,setError]=useState(""),[loading,setLoading]=useState(false);
 const [stats,setStats]=useState(null),[items,setItems]=useState([]),[total,setTotal]=useState(0),[page,setPage]=useState(1),[status,setStatus]=useState(""),[type,setType]=useState(""),[selected,setSelected]=useState(null),[saving,setSaving]=useState(false),[refresh,setRefresh]=useState(0);
 const clear=useCallback(()=>{store("");setToken("");setStats(null);setItems([]);setSelected(null);setTab("leads");setTotal(0);setPassword("");setPage(1);},[]);
 useEffect(()=>{document.title="Chatbot admin | Kush Bhardwaj";const meta=document.createElement("meta");meta.name="robots";meta.content="noindex,nofollow";document.head.append(meta);return()=>meta.remove();},[]);
 useEffect(()=>{
  if(!token||!base)return;
  const controller=new AbortController();setLoading(true);setError("");
  const params=new URLSearchParams({page:String(page),limit:"10",...(status?{status}:{}),...(type?{type}:{})});
  Promise.all([request("/stats",token,"GET",undefined,controller.signal),request("/leads?"+params,token,"GET",undefined,controller.signal)])
   .then(([s,l])=>{if(!controller.signal.aborted){setStats(s);setItems(l.items);setTotal(l.total);}})
   .catch(e=>{if(!controller.signal.aborted){setError(e.message);if(e.status===401)clear();}})
   .finally(()=>{if(!controller.signal.aborted)setLoading(false);});
  return()=>controller.abort();
 },[token,page,status,type,refresh,clear]);
 async function login(e){e.preventDefault();if(loading||!password)return;setLoading(true);setError("");
  try{const data=await request("/login","","POST",{password});store(data.token);setToken(data.token);setPassword("");}
  catch(e){setError(e.message);}finally{setLoading(false);}
 }
 async function logout(){try{await request("/logout",token,"POST");clear();setError("");}catch(e){if(e.status===401)clear();else setError("Could not revoke session. Try signing out again.");}}
 async function update(next){if(!selected||saving)return;setSaving(true);setError("");
  try{await request("/leads/"+encodeURIComponent(selected._id)+"/status",token,"PUT",{status:next});setSelected(old=>({...old,status:next}));setRefresh(x=>x+1);}
  catch(e){setError(e.message);if(e.status===401)clear();}finally{setSaving(false);}
 }
 if(!base)return <main className="adm-login"><section><ShieldCheck/><h1>Admin unavailable</h1><p>Configure the chatbot API before enabling admin access.</p></section></main>;
 if(!token)return <main className="adm-login"><form onSubmit={login}><div className="adm-mark"><LockKeyhole size={28}/></div><h1>Chatbot admin</h1><p>Sign in to manage your portfolio enquiries.</p><label htmlFor="admin-password">Admin password</label><input id="admin-password" type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} maxLength={256}/>{error&&<div className="adm-error" role="alert">{error}</div>}<button className="adm-primary" disabled={loading||!password}>{loading?"Signing in…":"Sign in"}</button><a href="/">Back to portfolio</a></form></main>;
 const cards=[["Chatbot enquiries",stats?.total,Users],["New",stats?.newLeads,MessageCircle],["Contacted",stats?.contacted,BriefcaseBusiness],["Closed",stats?.closed,ShieldCheck]];
 const max=Math.max(1,...(stats?.daily||[]).map(d=>d.count));
 return <main className="adm-shell"><header className="adm-top"><div><span className="adm-brand"><ShieldCheck size={18}/> Kush · Admin</span><h1>Portfolio enquiries</h1></div><div className="adm-actions"><button onClick={()=>setRefresh(x=>x+1)} disabled={loading}><RefreshCw size={17}/> Refresh</button><button onClick={logout}><LogOut size={17}/> Sign out</button></div></header>
 {error&&<div className="adm-error" role="alert">{error}</div>}
 <div className="adm-cards">{cards.map(([name,value,Icon])=><article key={name}><span><Icon size={19}/>{name}</span><strong>{value??"—"}</strong></article>)}</div>
 <div className="adm-analytics"><section><h2>Chatbot enquiries · last 7 days (UTC)</h2><div className="adm-chart">{(stats?.daily||[]).map(d=><div key={d.date}><span>{d.count}</span><div style={{height:(d.count/max*90+3)+"px"}}/><small>{d.date.slice(5)}</small></div>)}</div></section><section><h2><Activity size={18}/> Activity</h2><dl><dt>Recruiter enquiries</dt><dd>{stats?.recruiter??"—"}</dd><dt>Client enquiries</dt><dd>{stats?.client??"—"}</dd><dt>Active sessions</dt><dd>{stats?.activeSessions??"—"}</dd><dt>Gemini calls today (UTC)</dt><dd>{stats?.providerCallsToday??"—"}</dd></dl></section></div>
 <nav className="adm-tabs" aria-label="Admin sections"><button type="button" aria-pressed={tab==="leads"} onClick={()=>{setTab("leads");setSelected(null);}}>Chatbot leads</button><button type="button" aria-pressed={tab==="messages"} onClick={()=>{setTab("messages");setSelected(null);}}>Visitor messages</button></nav>
 {tab==="messages"?<VisitorMessages token={token} request={request} onExpired={clear} dashboardRefresh={refresh}/>:<><section className="adm-table-card"><div className="adm-table-title"><h2>Confirmed leads <span>{total}</span></h2><div><select aria-label="Filter type" value={type} onChange={e=>{setType(e.target.value);setPage(1);}}><option value="">All types</option><option value="recruiter">Recruiter</option><option value="client">Client</option></select><select aria-label="Filter status" value={status} onChange={e=>{setStatus(e.target.value);setPage(1);}}><option value="">All statuses</option>{statuses.map(s=><option key={s}>{s}</option>)}</select></div></div>
 <div className="adm-table-wrap"><table><thead><tr><th>Name</th><th>Type</th><th>Company / project</th><th>Status</th><th>Date</th><th>Details</th></tr></thead><tbody>{items.map(item=><tr key={item._id}><td>{item.details?.name}</td><td>{nice(item.details?.type)}</td><td>{item.details?.company||item.details?.projectType||"—"}</td><td><span className={"adm-status "+item.status}>{nice(item.status)}</span></td><td>{date(item.createdAt)}</td><td><button onClick={()=>setSelected(item)}>View</button></td></tr>)}</tbody></table>{!items.length&&<p className="adm-empty">{loading?"Loading enquiries…":"No confirmed enquiries found."}</p>}</div>
 <div className="adm-pager"><span>Page {page} of {Math.max(1,Math.ceil(total/10))}</span><button disabled={page===1||loading} onClick={()=>setPage(x=>x-1)} aria-label="Previous page"><ChevronLeft/></button><button disabled={page*10>=total||loading} onClick={()=>setPage(x=>x+1)} aria-label="Next page"><ChevronRight/></button></div></section>
 {selected&&<section className="adm-detail"><header><h2>Enquiry details</h2><button onClick={()=>setSelected(null)}>Close</button></header><dl>{Object.entries(selected.details||{}).map(([k,v])=><React.Fragment key={k}><dt>{nice(k)}</dt><dd>{String(v)}</dd></React.Fragment>)}<dt>Consent received</dt><dd>{date(selected.consentAt)}</dd><dt>Notification</dt><dd>{nice(selected.notificationStatus)||"Not configured"}</dd></dl><label>Lead status<select value={selected.status} onChange={e=>update(e.target.value)} disabled={saving}>{statuses.map(s=><option key={s}>{s}</option>)}</select></label></section>}
 </>}
 </main>;
}
