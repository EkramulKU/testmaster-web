"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Highlighter,
  Italic,
  Link2,
  List,
  ListOrdered,
  Palette,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  Underline,
  Undo2,
  Unlink,
} from "lucide-react";

export default function RichTextEditor({
  value,
  onChange,
  placeholder = "লেখকের বিস্তারিত পরিচিতি লিখুন...",
  minHeight = "200px",
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: string;
}) {
  const editorRef = useRef<HTMLDivElement>(null);
  const lastExternalValue = useRef<string>("");
  const [textColor, setTextColor] = useState("#0f172a");
  const [highlightColor, setHighlightColor] = useState("#fef08a");
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("https://");
  const savedRangeRef = useRef<Range | null>(null);

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (value !== lastExternalValue.current && el.innerHTML !== value) {
      el.innerHTML = value || "";
      lastExternalValue.current = value || "";
    }
  }, [value]);

  function emitChange() {
    const el = editorRef.current;
    if (!el) return;
    const html = el.innerHTML;
    lastExternalValue.current = html;
    onChange(html);
  }

  function exec(command: string, commandValue?: string) {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    document.execCommand(command, false, commandValue);
    emitChange();
  }

  function openLinkPrompt() {
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      savedRangeRef.current = selection.getRangeAt(0).cloneRange();
    }
    setLinkUrl("https://");
    setLinkOpen(true);
  }

  function applyLink() {
    const trimmed = linkUrl.trim();
    if (!trimmed || !/^(https?:|mailto:|tel:|\/)/i.test(trimmed)) {
      setLinkOpen(false);
      return;
    }
    const el = editorRef.current;
    if (el) {
      el.focus();
      const selection = window.getSelection();
      if (savedRangeRef.current && selection) {
        selection.removeAllRanges();
        selection.addRange(savedRangeRef.current);
      }
      document.execCommand("createLink", false, trimmed);
      // Ensure newly added links open safely in new tab
      el.querySelectorAll("a").forEach((anchor) => {
        if (!anchor.getAttribute("target")) anchor.setAttribute("target", "_blank");
        anchor.setAttribute("rel", "noopener noreferrer");
      });
      emitChange();
    }
    setLinkOpen(false);
  }

  const btnClass =
    "p-1.5 rounded-md text-slate-700 hover:bg-slate-200 hover:text-navy transition";

  return (
    <div className="overflow-hidden rounded-xl border border-slate-300 bg-white shadow-sm focus-within:border-gold focus-within:ring-2 focus-within:ring-gold/30">
      {/* MS Word-style Toolbar */}
      <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 bg-slate-50 px-2.5 py-2">
        <button type="button" onClick={() => exec("undo")} className={btnClass} title="Undo">
          <Undo2 className="h-4 w-4" />
        </button>
        <button type="button" onClick={() => exec("redo")} className={btnClass} title="Redo">
          <Redo2 className="h-4 w-4" />
        </button>

        <span className="mx-1 h-5 w-px bg-slate-300" />

        <select
          aria-label="টেক্সট স্টাইল"
          defaultValue="p"
          onChange={(e) => {
            const val = e.target.value;
            exec("formatBlock", val === "p" ? "P" : val.toUpperCase());
          }}
          className="h-7 rounded-md border border-slate-300 bg-white px-2 text-xs font-medium text-slate-700"
        >
          <option value="p">স্বাভাবিক</option>
          <option value="h2">শিরোনাম (বড়)</option>
          <option value="h3">উপ-শিরোনাম</option>
          <option value="h4">ছোট শিরোনাম</option>
          <option value="blockquote">উদ্ধৃতি</option>
        </select>

        <select
          aria-label="ফন্ট সাইজ"
          defaultValue="3"
          onChange={(e) => exec("fontSize", e.target.value)}
          className="h-7 rounded-md border border-slate-300 bg-white px-2 text-xs font-medium text-slate-700"
        >
          <option value="2">ছোট</option>
          <option value="3">মাঝারি</option>
          <option value="4">বড়</option>
          <option value="5">আরও বড়</option>
          <option value="6">বিশাল</option>
        </select>

        <span className="mx-1 h-5 w-px bg-slate-300" />

        <button type="button" onClick={() => exec("bold")} className={btnClass} title="Bold">
          <Bold className="h-4 w-4" />
        </button>
        <button type="button" onClick={() => exec("italic")} className={btnClass} title="Italic">
          <Italic className="h-4 w-4" />
        </button>
        <button type="button" onClick={() => exec("underline")} className={btnClass} title="Underline">
          <Underline className="h-4 w-4" />
        </button>
        <button type="button" onClick={() => exec("strikeThrough")} className={btnClass} title="Strikethrough">
          <Strikethrough className="h-4 w-4" />
        </button>

        <span className="mx-1 h-5 w-px bg-slate-300" />

        {/* Text Color */}
        <label
          className={`${btnClass} inline-flex cursor-pointer items-center gap-1`}
          title="লেখার রঙ"
        >
          <Palette className="h-4 w-4" />
          <input
            type="color"
            value={textColor}
            onChange={(e) => {
              setTextColor(e.target.value);
              exec("foreColor", e.target.value);
            }}
            className="h-4 w-4 cursor-pointer rounded border-0 bg-transparent p-0"
          />
        </label>

        {/* Highlight Color */}
        <label
          className={`${btnClass} inline-flex cursor-pointer items-center gap-1`}
          title="হাইলাইট রঙ"
        >
          <Highlighter className="h-4 w-4" />
          <input
            type="color"
            value={highlightColor}
            onChange={(e) => {
              setHighlightColor(e.target.value);
              exec("hiliteColor", e.target.value);
            }}
            className="h-4 w-4 cursor-pointer rounded border-0 bg-transparent p-0"
          />
        </label>

        <span className="mx-1 h-5 w-px bg-slate-300" />

        <button type="button" onClick={() => exec("justifyLeft")} className={btnClass} title="বামে">
          <AlignLeft className="h-4 w-4" />
        </button>
        <button type="button" onClick={() => exec("justifyCenter")} className={btnClass} title="মাঝে">
          <AlignCenter className="h-4 w-4" />
        </button>
        <button type="button" onClick={() => exec("justifyRight")} className={btnClass} title="ডানে">
          <AlignRight className="h-4 w-4" />
        </button>
        <button type="button" onClick={() => exec("justifyFull")} className={btnClass} title="সমান্তরাল (Justify)">
          <AlignJustify className="h-4 w-4" />
        </button>

        <span className="mx-1 h-5 w-px bg-slate-300" />

        <button type="button" onClick={() => exec("insertUnorderedList")} className={btnClass} title="বুলেট তালিকা">
          <List className="h-4 w-4" />
        </button>
        <button type="button" onClick={() => exec("insertOrderedList")} className={btnClass} title="সংখ্যা তালিকা">
          <ListOrdered className="h-4 w-4" />
        </button>

        <span className="mx-1 h-5 w-px bg-slate-300" />

        <button type="button" onClick={openLinkPrompt} className={btnClass} title="হাইপারলিংক যোগ করুন">
          <Link2 className="h-4 w-4" />
        </button>
        <button type="button" onClick={() => exec("unlink")} className={btnClass} title="লিংক সরান">
          <Unlink className="h-4 w-4" />
        </button>
        <button type="button" onClick={() => exec("removeFormat")} className={btnClass} title="ফরম্যাটিং পরিষ্কার করুন">
          <RemoveFormatting className="h-4 w-4" />
        </button>
      </div>

      {/* Inline Link Insertion Bar */}
      {linkOpen && (
        <div className="flex flex-wrap items-center gap-2 border-b border-amber-200 bg-amber-50 px-3 py-2 text-xs">
          <span className="font-semibold text-navy">লিংক URL:</span>
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://example.com"
            className="flex-1 min-w-[180px] rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs"
          />
          <button
            type="button"
            onClick={applyLink}
            className="rounded-md bg-navy px-3 py-1 font-bold text-white hover:bg-navy-light"
          >
            যুক্ত করুন
          </button>
          <button
            type="button"
            onClick={() => setLinkOpen(false)}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1 font-semibold text-slate-600"
          >
            বাতিল
          </button>
        </div>
      )}

      {/* Editable Content Area */}
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={emitChange}
        onBlur={emitChange}
        data-placeholder={placeholder}
        style={{ minHeight }}
        className="w-full px-4 py-3 text-sm leading-7 text-slate-800 outline-none empty:before:content-[attr(data-placeholder)] empty:before:text-slate-400 [&_a]:text-blue-600 [&_a]:underline [&_blockquote]:border-l-4 [&_blockquote]:border-gold [&_blockquote]:pl-3 [&_blockquote]:italic [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-navy [&_h3]:text-xl [&_h3]:font-bold [&_h3]:text-navy [&_h4]:text-base [&_h4]:font-bold [&_h4]:text-navy [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6"
      />
    </div>
  );
}
