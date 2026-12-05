"use client";

import { useState } from "react";
import { initials } from "@/lib/initials";

const GITHUB_LOGIN = /^[\w-]+(\[bot\])?$/;

type Props = {
  login: string | null;
  /** Nome para as iniciais quando não há foto; sem ele, usa o login. */
  name?: string;
  src?: string;
  size?: number;
  className?: string;
  style?: React.CSSProperties;
};

/** Foto do GitHub, com as iniciais no lugar quando não há conta ou a imagem não carrega. */
export function Avatar({ login, name = login ?? "", src, size = 40, className = "size-5", style }: Props) {
  const url = src || (login && GITHUB_LOGIN.test(login) ? `https://github.com/${encodeURIComponent(login)}.png?size=${size}` : null);
  const [failed, setFailed] = useState<string | null>(null);
  const classes = `${className} shrink-0 rounded-full bg-muted`;

  if (!url || failed === url)
    return (
      <svg viewBox="0 0 24 24" aria-hidden className={`${classes} text-muted-foreground`} style={style}>
        <text x="12" y="12" textAnchor="middle" dominantBaseline="central" fontSize="10" fontWeight="600" fill="currentColor">
          {initials(name)}
        </text>
      </svg>
    );
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      // A imagem pode falhar antes da hidratação, quando o onError ainda não existe.
      ref={(img) => {
        if (img?.complete && img.naturalWidth === 0) setFailed(url);
      }}
      src={url}
      alt=""
      loading="lazy"
      onError={() => setFailed(url)}
      className={classes}
      style={style}
    />
  );
}
