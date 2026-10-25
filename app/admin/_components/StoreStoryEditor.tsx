"use client";

import { useRef, useState, type ReactNode } from "react";
import { parseStory, safeWebURL, storyText, type StoryBlock, type StorySpan } from "./store-setup-model";
import common from "./IdentityVerification.module.css";
import styles from "./StoreSetup.module.css";

function renderSpans(spans: StorySpan[]) {
  return spans.map((span, index) => {
    let node: ReactNode = span.text;
    if (span.bold) node = <strong>{node}</strong>;
    if (span.italic) node = <em>{node}</em>;
    if (span.underline) node = <u>{node}</u>;
    if (span.href && safeWebURL(span.href)) node = <a href={span.href} target="_blank" rel="noopener noreferrer">{node}</a>;
    return <span key={index}>{node}</span>;
  });
}

export function StoryContent({ blocks }: { blocks: StoryBlock[] }) {
  const content: ReactNode[] = [];
  for (let index = 0; index < blocks.length; index += 1) {
    const block = blocks[index];
    if (block.type === "paragraph") content.push(<p key={index}>{renderSpans(block.spans)}{!block.spans.length && <br />}</p>);
    else {
      const start = index;
      const items: ReactNode[] = [];
      while (index < blocks.length && blocks[index].type === block.type) {
        items.push(<li key={index}>{renderSpans(blocks[index].spans)}</li>);
        index += 1;
      }
      index -= 1;
      content.push(block.type === "bullet" ? <ul key={start}>{items}</ul> : <ol key={start}>{items}</ol>);
    }
  }
  return <>{content}</>;
}

function readSpans(node: Node, marks: Omit<StorySpan, "text"> = {}): StorySpan[] {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ? [{ text: node.textContent, ...marks }] : [];
  if (!(node instanceof HTMLElement)) return [];
  if (["SCRIPT", "STYLE", "IFRAME", "OBJECT"].includes(node.tagName)) return [];
  if (node.tagName === "BR") return [{ text: "\n", ...marks }];
  const next = { ...marks };
  if (["B", "STRONG"].includes(node.tagName)) next.bold = true;
  if (["I", "EM"].includes(node.tagName)) next.italic = true;
  if (node.tagName === "U") next.underline = true;
  if (node.tagName === "A" && safeWebURL(node.getAttribute("href") || "")) next.href = node.getAttribute("href")!;
  return [...node.childNodes].flatMap((child) => readSpans(child, next));
}

function readBlocks(editor: HTMLElement): StoryBlock[] {
  const blocks: StoryBlock[] = [];
  let inline: StorySpan[] = [];
  function flush() {
    if (inline.length) blocks.push({ type: "paragraph", spans: inline });
    inline = [];
  }
  for (const node of editor.childNodes) {
    if (node instanceof HTMLElement && ["UL", "OL"].includes(node.tagName)) {
      flush();
      blocks.push(...[...node.children].filter((child) => child.tagName === "LI").map((child) => ({ type: node.tagName === "UL" ? "bullet" as const : "number" as const, spans: readSpans(child) })));
    } else if (node instanceof HTMLElement && ["P", "DIV"].includes(node.tagName)) {
      flush();
      blocks.push({ type: "paragraph", spans: readSpans(node) });
    } else inline.push(...readSpans(node));
  }
  flush();
  return blocks;
}

export function StoreStoryEditor({ value, onChange, maxLength = 1000, labelId = "store-story-label", placeholder = "Tell buyers about your craftsmanship, values and story..." }: { value: StoryBlock[]; onChange: (value: StoryBlock[]) => void; maxLength?: number; labelId?: string; placeholder?: string }) {
  const [initial] = useState(() => value.length ? value : [{ type: "paragraph" as const, spans: [] }]);
  const editor = useRef<HTMLDivElement>(null);
  const linkDialog = useRef<HTMLDialogElement>(null);
  const linkRange = useRef<Range | null>(null);
  const [link, setLink] = useState("https://");
  const [message, setMessage] = useState("");

  function publish() {
    if (!editor.current) return;
    const blocks = readBlocks(editor.current);
    const safe = parseStory(blocks, maxLength);
    if (storyText(blocks).length > maxLength) {
      editor.current.textContent = storyText(safe);
      setMessage(`Your text is limited to ${maxLength.toLocaleString("en-US")} characters.`);
    }
    onChange(safe);
  }

  function selectionRange() {
    const selection = window.getSelection();
    if (!selection?.rangeCount || !editor.current) return null;
    const range = selection.getRangeAt(0);
    return editor.current.contains(range.commonAncestorContainer) ? range : null;
  }

  function format(tag: "strong" | "em" | "u" | "a", href?: string, savedRange?: Range) {
    const range = savedRange || selectionRange();
    if (!range || range.collapsed || !editor.current) { setMessage("Select the text you want to format."); return; }
    const walker = document.createTreeWalker(editor.current, NodeFilter.SHOW_TEXT);
    const selected: { node: Text; start: number; end: number }[] = [];
    let current = walker.nextNode();
    while (current) {
      if (range.intersectsNode(current)) {
        const start = range.startContainer === current ? range.startOffset : 0;
        const end = range.endContainer === current ? range.endOffset : current.textContent?.length || 0;
        if (end > start) selected.push({ node: current as Text, start, end });
      }
      current = walker.nextNode();
    }
    for (const part of selected) {
      if (part.end < part.node.length) part.node.splitText(part.end);
      const text = part.start ? part.node.splitText(part.start) : part.node;
      const wrapper = document.createElement(tag);
      if (tag === "a" && href) { wrapper.setAttribute("href", href); wrapper.setAttribute("rel", "noopener noreferrer"); }
      text.parentNode?.insertBefore(wrapper, text);
      wrapper.append(text);
    }
    setMessage("");
    publish();
    editor.current.focus();
  }

  function blockFormat(type: StoryBlock["type"]) {
    if (!editor.current) return;
    const range = selectionRange();
    let element = range?.startContainer instanceof HTMLElement ? range.startContainer : range?.startContainer.parentElement;
    while (element && element.parentElement !== editor.current && element.tagName !== "LI") element = element.parentElement;
    if (!element || element === editor.current) { setMessage("Place the cursor in a paragraph to change its style."); return; }
    if (element.tagName === "LI") {
      const list = element.parentElement!;
      if (type === "paragraph") {
        const paragraph = document.createElement("p");
        paragraph.append(...element.childNodes);
        list.before(paragraph);
        element.remove();
        if (!list.children.length) list.remove();
      } else {
        const replacement = document.createElement(type === "bullet" ? "ul" : "ol");
        replacement.append(...list.childNodes);
        list.replaceWith(replacement);
      }
    } else if (type !== "paragraph") {
      const list = document.createElement(type === "bullet" ? "ul" : "ol");
      const item = document.createElement("li");
      item.append(...element.childNodes);
      list.append(item);
      element.replaceWith(list);
    }
    publish();
    editor.current.focus();
  }

  return <div className={styles.storyEditor}>
    <div className={styles.storyToolbar} role="toolbar" aria-label="Text formatting"><button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => blockFormat("paragraph")}>Paragraph</button><span className={styles.toolbarDivider} /><button type="button" aria-label="Bold selected text" onMouseDown={(event) => event.preventDefault()} onClick={() => format("strong")}><b>B</b></button><button type="button" aria-label="Italic selected text" onMouseDown={(event) => event.preventDefault()} onClick={() => format("em")}><i>I</i></button><button type="button" aria-label="Underline selected text" onMouseDown={(event) => event.preventDefault()} onClick={() => format("u")}><u>U</u></button><span className={styles.toolbarDivider} /><button type="button" aria-label="Bulleted list" onMouseDown={(event) => event.preventDefault()} onClick={() => blockFormat("bullet")}><svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" aria-hidden="true"><path d="M7 5h11M7 10h11M7 15h11" /><circle cx="3" cy="5" r="1" /><circle cx="3" cy="10" r="1" /><circle cx="3" cy="15" r="1" /></svg></button><button type="button" aria-label="Numbered list" onMouseDown={(event) => event.preventDefault()} onClick={() => blockFormat("number")}><svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" aria-hidden="true"><path d="M7 5h11M7 10h11M7 15h11M2 3h2v4m-2 3c0-2 3-2 3 0 0 1-3 2-3 3h3m-3 3h3" /></svg></button><button type="button" aria-label="Add link to selected text" onMouseDown={(event) => event.preventDefault()} onClick={() => { const range = selectionRange(); if (!range || range.collapsed) { setMessage("Select the text for your link first."); return; } linkRange.current = range.cloneRange(); setLink("https://"); linkDialog.current?.showModal(); }}><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="m10 14 4-4m-6 6-1 1a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0m4 2 1-1a4 4 0 0 1 6 6l-5 5a4 4 0 0 1-6 0" /></svg></button></div>
    <div ref={editor} className={styles.storyContent} contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" aria-labelledby={labelId} data-placeholder={placeholder} onInput={publish} onBeforeInput={(event) => { const native = event.nativeEvent as InputEvent; if (native.inputType === "insertText" && native.data && editor.current) { const selected = window.getSelection()?.toString().length || 0; if (storyText(readBlocks(editor.current)).length - selected + native.data.length > maxLength) event.preventDefault(); } }} onPaste={(event) => { event.preventDefault(); const range = selectionRange(); if (!range || !editor.current) return; const available = maxLength - storyText(readBlocks(editor.current)).length + range.toString().length; const text = event.clipboardData.getData("text/plain").slice(0, Math.max(0, available)); range.deleteContents(); const node = document.createTextNode(text); range.insertNode(node); range.setStartAfter(node); range.collapse(true); const selection = window.getSelection(); selection?.removeAllRanges(); selection?.addRange(range); publish(); }}><StoryContent blocks={initial} /></div>
    {message && <p role="status" className={styles.editorMessage}>{message}</p>}
    <dialog ref={linkDialog} className={common.dialog} aria-labelledby="story-link-title"><div className={styles.linkForm}><h2 id="story-link-title">Add a Link</h2><label htmlFor="story-link-url">Website address</label><input id="story-link-url" type="text" inputMode="url" value={link} onChange={(event) => setLink(event.target.value)} placeholder="https://example.com" /><div><button type="button" className={common.outlineButton} onClick={() => linkDialog.current?.close()}>Cancel</button><button type="button" className={common.continueButton} disabled={!safeWebURL(link)} onClick={() => { if (safeWebURL(link) && linkRange.current) format("a", link, linkRange.current); linkDialog.current?.close(); }}>Add Link</button></div></div></dialog>
  </div>;
}
