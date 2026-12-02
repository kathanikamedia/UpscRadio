"use client";
import { useState } from "react";

export function ArticleBody({ initial = "" }: { initial?: string }) {
  const [body, setBody] = useState(initial);
  const [message, setMessage] = useState("");
  return <div className="wide">
    <label>Import article (optional)
      <input type="file" accept=".md,.txt,text/plain,text/markdown" onChange={async event => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file) return;
        if (!/\.(md|txt)$/i.test(file.name) || file.size > 240000) {
          setMessage("Choose a Markdown or plain text file under 240 KB."); return;
        }
        if (body && !window.confirm("Replace the current article text with this file?")) return;
        try {
          const imported = await file.text();
          if (imported.length > 60000) { setMessage("The article must fit within 60,000 characters."); return; }
          setBody(imported); setMessage("Text imported. Review it before saving.");
        } catch { setMessage("This file could not be read."); }
      }}/>
    </label>
    {message && <p role="status">{message}</p>}
    <label>Article text<textarea name="body" required minLength={50} maxLength={60000} rows={12} value={body} onChange={event => setBody(event.target.value)} placeholder="Write or paste your article here. Use ## for a heading and a blank line between paragraphs."/></label>
  </div>;
}
