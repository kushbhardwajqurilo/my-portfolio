import test from "node:test";
import assert from "node:assert/strict";
import {createChatApi,normalizeBase,readEvents} from "../src/chatbot/api.mjs";
function body(text,size=3){const b=new TextEncoder().encode(text);return new ReadableStream({start(c){for(let i=0;i<b.length;i+=size)c.enqueue(b.slice(i,i+size));c.close();}});}
test("normalizes base and rejects unsafe configuration",()=>{
 assert.equal(normalizeBase(" http://localhost:4001/ "),"http://localhost:4001");
 assert.throws(()=>normalizeBase("http://example.com"));
 assert.throws(()=>normalizeBase("https://user:pass@example.com"));
});
test("streams split UTF-8, CRLF and complete done event",async()=>{
 const received=[];
 await readEvents(body('event: start\r\ndata: {"sessionId":"a"}\r\n\r\nevent: chunk\ndata: {"text":"नमस्ते"}\n\nevent: done\ndata: {"reply":"correct"}\n\n'),(e,d)=>received.push([e,d]));
 assert.equal(received[1][1].text,"नमस्ते");
 assert.equal(received[2][1].reply,"correct");
});
test("rejects stream that ends without done",async()=>{
 await assert.rejects(readEvents(body('event: chunk\ndata: {"text":"hello"}\n\n'),()=>{}),/interrupted/);
});
test("rejects explicit SSE error",async()=>{
 await assert.rejects(readEvents(body('event: error\ndata: {"status":429}\n\n'),()=>{}),{status:429});
});
test("lead confirmation sends only draft id and explicit consent",async()=>{
 const api=createChatApi("http://localhost:4001",async(url,opts)=>{
  assert.match(url,/lead\/confirm$/);assert.equal(opts.headers.Authorization,"Bearer token");assert.deepEqual(JSON.parse(opts.body),{draftId:"draft",consent:true});
  return new Response(JSON.stringify({success:true,data:{leadId:"draft"}}));
 });
 assert.equal((await api.confirm("token","draft")).leadId,"draft");
});
test("expired token is surfaced without retry",async()=>{
 let calls=0;const api=createChatApi("http://localhost:4001",async()=>{calls++;return new Response("",{status:401});});
 await assert.rejects(api.history("expired"),{status:401});assert.equal(calls,1);
});
test("stream sets bearer and never sends provider key",async()=>{
 const api=createChatApi("https://example.com",async(url,opts)=>{
  assert.match(url,/message\/stream$/);assert.equal(opts.headers.Authorization,"Bearer token");assert.deepEqual(JSON.parse(opts.body),{message:"hi"});
  return new Response(body('event: done\ndata: {"reply":"hello"}\n\n'),{headers:{"Content-Type":"text/event-stream"}});
 });
 let reply;await api.stream("token","hi",(event,data)=>reply=data.reply);assert.equal(reply,"hello");
});

import {resolvePortfolioBase} from "../src/chatbot/api.mjs";
test("all portfolio APIs use configured base and fail closed when production is unset",()=>{
 assert.equal(resolvePortfolioBase("",true),"http://localhost:4001");
 assert.equal(resolvePortfolioBase("",false),"");
 assert.equal(resolvePortfolioBase("https://example.com/",false),"https://example.com");
 assert.throws(()=>resolvePortfolioBase("http://example.com",false));
});
