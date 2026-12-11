"use client";

import { useState } from "react";

export default function ShareButtons({ text, path }: { text: string; path: string }) {
  const [copied, setCopied] = useState(false);
  const url = typeof window === "undefined" ? path : window.location.origin + path;
  const btn = "pixel border-4 border-white bg-black px-3 py-2.5 text-[10px] hover:bg-white hover:text-black sm:text-xs";
  return (
    <div className="flex flex-wrap justify-center gap-2">
      <a className={btn} target="_blank" rel="noreferrer" href={`https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`}>
        SHARE ON X
      </a>
      <a className={btn} target="_blank" rel="noreferrer" href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}>
        LINKEDIN
      </a>
      <button
        className={btn}
        onClick={() => {
          navigator.clipboard?.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
      >
        {copied ? "COPIED!" : "COPY LINK"}
      </button>
    </div>
  );
}
