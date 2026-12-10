"use client";

import { useEffect, useState } from "react";

export default function ProductImage({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);

  if (!src || failed) {
    return <svg className="productIcon" viewBox="0 0 24 24" width="56" height="56" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round">
      <path d="M3 7l9-4 9 4-9 4-9-4z" />
      <path d="M3 7v10l9 4 9-4V7M12 11v10" />
    </svg>;
  }
  return <img src={src} alt={alt} loading="lazy" decoding="async" referrerPolicy="no-referrer"
    onError={() => setFailed(true)} />;
}
