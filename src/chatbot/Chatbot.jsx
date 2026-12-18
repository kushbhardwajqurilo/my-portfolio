import React,{useEffect,useRef,useState} from "react";
import { Bot, BriefcaseBusiness, Code2, Layers3, MessageCircle, Send, Sparkles, X, RotateCcw, Square, Check, LoaderCircle, ArrowUpRight } from "lucide-react";
import {createChatApi,normalizeBase} from "./api.mjs";
import MessageText from "./MessageText";
import "./chatbot.css";

const suggestions=[
  {label:"Hire Kush",prompt:"Hi, I am a recruiter and I want to hire Kush.",Icon:BriefcaseBusiness},
  {label:"Technical skills",prompt:"What are Kush's technical skills?",Icon:Code2},
  {label:"Explore projects",prompt:"Tell me about Kush's portfolio projects.",Icon:Layers3},
  {label:"Discuss a project",prompt:"I would like to discuss a freelance development project.",Icon:MessageCircle},
];
const labels={type:"Enquiry type",name:"Name",email:"Email",phone:"Phone",company:"Company",jobRole:"Job role",location:"Location",details:"Additional details",projectType:"Project type",projectDetails:"Requirements",budget:"Budget",timeline:"Timeline"};
function readStore(key){try{return sessionStorage.getItem(key);}catch{return null;}}
function writeStore(key,value){try{if(value)sessionStorage.setItem(key,value);else sessionStorage.removeItem(key);}catch{/* private browsing */}}
const messageId=()=>globalThis.crypto?.randomUUID?.()||String(Date.now())+Math.random();

function Assistant({base}) {
  const apiRef=useRef(createChatApi(base)),api=apiRef.current;
  const tokenKey="kush-ai-token:"+base,confirmedKey="kush-ai-confirmed:"+base;
  const [open,setOpen]=useState(false),[messages,setMessages]=useState([]),[input,setInput]=useState("");
  const [busy,setBusy]=useState(false),[error,setError]=useState(""),[draft,setDraft]=useState(null),[consent,setConsent]=useState(false);
  const [confirmed,setConfirmed]=useState(()=>readStore(confirmedKey));
  const [action,setAction]=useState(false);
  const token=useRef(readStore(tokenKey)),active=useRef(null),loaded=useRef(false),locked=useRef(false);
  const end=useRef(null),launcher=useRef(null),composer=useRef(null),panel=useRef(null);
  function saveToken(value){token.current=value;writeStore(tokenKey,value);}
  function clearLocal(){saveToken(null);setMessages([]);setDraft(null);setConsent(false);setConfirmed(null);writeStore(confirmedKey,null);}
  function handleError(err){
    if(err?.name==="AbortError")return;
    if(err?.status===401){clearLocal();setError("Your chat session expired. Send a new message to start again.");}
    else setError(err?.message==="Failed to fetch"?"Cannot connect to the assistant. Check your connection.":err?.status?err.message:"The response could not be completed. Please try again.");
  }
  function setLock(value){locked.current=value;setBusy(value);}
  useEffect(()=>()=>active.current?.abort(),[]);
  useEffect(()=>{
    if(!open)return;
    composer.current?.focus();
    const closeOnEscape=e=>{if(e.key==="Escape"){setOpen(false);launcher.current?.focus();}};
    document.addEventListener("keydown",closeOnEscape);
    return()=>document.removeEventListener("keydown",closeOnEscape);
  },[open]);
  useEffect(()=>{if(open)end.current?.scrollIntoView({block:"end",behavior:"instant"});},[open,messages,draft,busy,error]);
  async function show(){
    setOpen(true);
    if(loaded.current||locked.current)return;
    loaded.current=true;
    if(!token.current)return;
    setLock(true);const controller=new AbortController();active.current=controller;
    try{
      const data=await api.history(token.current,controller.signal);
      setMessages((data.messages||[]).map(m=>({id:messageId(),role:m.role==="user"?"user":"assistant",text:m.text})));
      setDraft(data.leadDraft||null);setConsent(false);
    }catch(err){handleError(err);if(err?.status!==401)loaded.current=false;}
    finally{active.current=null;setLock(false);}
  }
  async function send(value){
    const text=value.trim();if(!text||text.length>2000||locked.current||action)return;
    if(draft&&!confirmedForDraft)return;
    setInput("");setError("");setLock(true);setDraft(null);setConsent(false);
    loaded.current=true;
    const id=messageId(),turnId=messageId(),controller=new AbortController();active.current=controller;
    setMessages(old=>[...old,{id:turnId,role:"user",text},{id,role:"assistant",text:""}]);
    let completed=false;
    try {
      if(!token.current){const session=await api.create(controller.signal);saveToken(session.sessionToken);}
      await api.stream(token.current,text,(event,data)=>{
        if(event==="chunk"&&typeof data.text==="string")setMessages(old=>old.map(m=>m.id===id?{...m,text:m.text+data.text}:m));
        if(event==="done"){
          completed=true;
          setMessages(old=>old.map(m=>m.id===id?{...m,text:data.reply}:m));
          setDraft(data.leadDraft||null);setConsent(false);
        }
      },controller.signal);
    }catch(err){
      if(!completed){setMessages(old=>old.filter(m=>m.id!==id&&m.id!==turnId));setInput(text);}
      if(err?.name==="AbortError")setError("Response stopped. You can send your message again.");
      else handleError(err);
    }finally{active.current=null;setLock(false);}
  }
  async function confirm(){
    if(!draft||!consent||action||locked.current||confirmedForDraft)return;
    setAction(true);setError("");
    try{
      const result=await api.confirm(token.current,draft.draftId);
      setConfirmed(draft.draftId);writeStore(confirmedKey,draft.draftId);
      setMessages(old=>[...old,{id:messageId(),role:"assistant",text:"Thank you! Your enquiry has been saved. Kush can contact you using the details you provided."}]);
      return result;
    }catch(err){handleError(err);}finally{setAction(false);}
  }
  async function discard(){
    if(!draft||action||locked.current)return;
    setAction(true);setError("");
    try{await api.discard(token.current);setDraft(null);setConsent(false);setMessages(old=>[...old,{id:messageId(),role:"assistant",text:"Enquiry draft discarded. You can continue chatting."}]);}
    catch(err){handleError(err);}finally{setAction(false);}
  }
  async function reset(){
    if(locked.current||action||!window.confirm("Start a new conversation? Your temporary chat history will be deleted. Already submitted enquiries are not deleted."))return;
    setAction(true);setError("");
    try{if(token.current)await api.reset(token.current);clearLocal();setInput("");loaded.current=true;}
    catch(err){if(err.status===401){clearLocal();setInput("");}else handleError(err);}
    finally{setAction(false);}
  }
  const confirmedForDraft=Boolean(draft&&confirmed===draft.draftId);
  const reviewing=Boolean(draft&&!confirmedForDraft);
  const close=()=>{setOpen(false);launcher.current?.focus();};
  return <div className="ai-widget">
    <button ref={launcher} type="button" className="ai-launch" onClick={open?close:show} aria-expanded={open} aria-controls="portfolio-ai-panel" aria-label={open?"Close AI assistant":"Open AI assistant"}>
      {open?<X size={24}/>:<><Bot size={25}/><span>Ask AI</span><Sparkles size={14} className="ai-launch-spark"/></>}
    </button>
    {open&&<section id="portfolio-ai-panel" ref={panel} className="ai-panel" role="region" aria-label="Kush AI assistant">
      <header className="ai-header">
        <div className="ai-avatar"><Bot size={26}/></div>
        <div className="ai-heading"><h2>Kush AI Assistant</h2><span><i/> Powered by Gemini</span></div>
        <button title="New conversation" aria-label="New conversation" className="ai-icon-btn" type="button" onClick={reset} disabled={busy||action}><RotateCcw size={18}/></button>
        <button title="Close chat" aria-label="Close chat" className="ai-icon-btn" type="button" onClick={close}><X size={21}/></button>
      </header>
      <div className="ai-scroll" role="log" aria-label="Conversation" aria-live={busy?"off":"polite"}>
        <div className="ai-intro">
          <div className="ai-intro-icon"><Sparkles size={25}/></div>
          <h3>Let's talk.</h3>
          <p>Ask about Kush's work, technical skills, or how we can build something together.</p>
        </div>
        {!messages.length&&<div className="ai-suggestions">{suggestions.map(({label,prompt,Icon})=><button type="button" key={label} disabled={busy||action} onClick={()=>send(prompt)}><Icon size={19}/><span>{label}</span><ArrowUpRight size={13}/></button>)}</div>}
        {messages.map(m=><div key={m.id} className={"ai-turn "+(m.role==="user"?"ai-user":"ai-assistant")}>
          {m.role!=="user"&&<span className="ai-mini-avatar"><Bot size={15}/></span>}
          <div className="ai-bubble">{m.text?<MessageText text={m.text}/>:<span className="ai-thinking"><i/><i/><i/><span className="sr-only">Thinking</span></span>}</div>
        </div>)}
        {draft&&<div className="ai-review">
          <div className="ai-review-title"><BriefcaseBusiness size={17}/><strong>{confirmedForDraft?"Enquiry submitted":"Review your enquiry"}</strong>{confirmedForDraft&&<Check size={18}/>}</div>
          <dl>{Object.entries(draft.details||{}).map(([k,v])=><React.Fragment key={k}><dt>{labels[k]||k}</dt><dd>{String(v)}</dd></React.Fragment>)}</dl>
          {!confirmedForDraft&&<><label className="ai-consent"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)} disabled={action}/><span>I agree to save these details so Kush can contact me.</span></label>
          <div className="ai-review-actions"><button type="button" onClick={discard} disabled={action||busy}>Discard</button><button type="button" className="ai-primary" onClick={confirm} disabled={!consent||action||busy}>{action?<LoaderCircle size={16} className="ai-spin"/>:<Check size={16}/>} Submit enquiry</button></div></>}
        </div>}
        {error&&<div className="ai-error" role="alert">{error}</div>}
        <div ref={end}/>
      </div>
      <form className="ai-compose" onSubmit={e=>{e.preventDefault();send(input);}}>
        <div className="ai-input-row"><textarea ref={composer} value={input} onChange={e=>setInput(e.target.value)} rows={1} maxLength={2000} placeholder={reviewing?"Review the enquiry above…":"Ask me anything…"} disabled={busy||action||reviewing} aria-label="Message" onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();send(input);}}}/>
        {busy?<button type="button" title="Stop response" aria-label="Stop response" className="ai-send" onClick={()=>active.current?.abort()}><Square size={18}/></button>:<button type="submit" title="Send message" aria-label="Send message" className="ai-send" disabled={!input.trim()||action||reviewing}><Send size={19}/></button>}</div>
        <p>AI responses may be inaccurate. Details are processed by Gemini; avoid sensitive information.</p>
      </form>
    </section>}
  </div>;
}
export default function Chatbot(){
  let base="";
  try {base=normalizeBase(import.meta.env.VITE_CHATBOT_API_URL || (import.meta.env.DEV?"http://localhost:4001":""));}catch{return null;}
  return base?<Assistant key={base} base={base}/>:null;
}
