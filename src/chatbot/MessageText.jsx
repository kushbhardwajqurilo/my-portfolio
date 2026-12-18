import React from "react";
// Small safe Markdown subset for the assistant's text: never inject raw HTML.
function inline(text) {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part,i)=>
    part.startsWith("**")&&part.endsWith("**") ? <strong key={i}>{part.slice(2,-2)}</strong> :
    part.startsWith("`")&&part.endsWith("`") ? <code key={i}>{part.slice(1,-1)}</code> : part);
}
export default function MessageText({text=""}) {
  return <div className="ai-message-text">{text.split("\n").map((line,i)=>{
    const heading=/^#{1,6}\s+(.+)$/.exec(line);
    const bullet=/^\s*[-*]\s+(.+)$/.exec(line);
    return heading?<p key={i} className="ai-md-heading">{inline(heading[1])}</p>:
      bullet?<p key={i} className="ai-md-bullet"><span aria-hidden="true">•</span><span>{inline(bullet[1])}</span></p>:
      line?<p key={i}>{inline(line)}</p>:<div key={i} className="ai-md-gap"/>;
  })}</div>;
}
