// Browser-only API client. No Gemini credentials belong in the frontend.
export class ChatError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}
export function normalizeBase(value) {
  const trimmed = String(value || "").trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  const url = new URL(trimmed);
  if (url.protocol !== "https:" && !(url.protocol === "http:" && ["localhost","127.0.0.1","[::1]"].includes(url.hostname))) throw new Error("Chatbot API must use HTTPS");
  if (url.username || url.password || url.search || url.hash) throw new Error("Invalid chatbot API URL");
  return url.href.replace(/\/+$/, "");
}
export function resolvePortfolioBase(configured,development=false) {
  return normalizeBase(configured || (development ? "http://localhost:4001" : ""));
}
const messageFor = status => status === 401 ? "Your chat session expired. Start a new conversation." :
  status === 429 ? "The assistant is busy or has reached its message limit. Please try again later." :
  status === 409 ? "A conversation request is already in progress. Please wait and try again." :
  "The assistant is temporarily unavailable. Please try again.";
async function check(response) {
  if (!response.ok) throw new ChatError(messageFor(response.status), response.status);
  return response;
}
export async function readEvents(body, onEvent) {
  if (!body) throw new ChatError("Streaming is not available.");
  const reader = body.getReader(), decoder = new TextDecoder();
  let buffer = "", doneEvent = false;
  try {
    for (;;) {
      const {done,value} = await reader.read();
      buffer += done ? decoder.decode() : decoder.decode(value, {stream:true});
      if (buffer.length > 1000000) throw new ChatError("Invalid streaming response.");
      let match;
      while ((match = /\r?\n\r?\n/.exec(buffer))) {
        const frame = buffer.slice(0,match.index);
        buffer = buffer.slice(match.index+match[0].length);
        const lines=frame.split(/\r?\n/);
        const event=lines.find(l=>l.startsWith("event:"))?.slice(6).trim() || "message";
        const raw=lines.filter(l=>l.startsWith("data:")).map(l=>l.slice(5).trimStart()).join("\n");
        if(!raw) continue;
        const data=JSON.parse(raw);
        if(event==="error") throw new ChatError(messageFor(data.status),data.status);
        if(event==="done") { if(typeof data.reply!=="string") throw new ChatError("Invalid final reply."); doneEvent=true; }
        if(["start","chunk","done"].includes(event)) onEvent(event,data);
        if(doneEvent) return;
      }
      if(done) break;
    }
    throw new ChatError("The response was interrupted. Please try again.");
  } finally { await reader.cancel().catch(()=>{}); reader.releaseLock(); }
}
export function createChatApi(base, request = globalThis.fetch) {
  const url=normalizeBase(base)+"/api/chatbot";
  function options(method,token,body,signal) {
    return {method,signal,cache:"no-store",credentials:"omit",headers:{
      ...(token?{Authorization:"Bearer "+token}:{}),
      ...(body!==undefined?{"Content-Type":"application/json"}:{})
    },...(body!==undefined?{body:JSON.stringify(body)}:{})};
  }
  async function json(path,method,token,body,signal) {
    const response=await check(await request(url+path,options(method,token,body,signal)));
    const payload=await response.json();
    if(!payload.success) throw new ChatError("The request could not be completed.",response.status);
    return payload.data;
  }
  return {
    create:signal=>json("/session","POST",null,{},signal),
    history:(token,signal)=>json("/history","GET",token,undefined,signal),
    reset:token=>json("/session","DELETE",token),
    confirm:(token,draftId)=>json("/lead/confirm","POST",token,{draftId,consent:true}),
    discard:token=>json("/lead/draft","DELETE",token),
    async stream(token,message,onEvent,signal) {
      const response=await check(await request(url+"/message/stream",options("POST",token,{message},signal)));
      if(!response.headers.get("content-type")?.includes("text/event-stream")) throw new ChatError("Streaming endpoint unavailable. Check backend configuration.");
      await readEvents(response.body,onEvent);
    }
  };
}
