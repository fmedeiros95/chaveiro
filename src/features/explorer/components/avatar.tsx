export function Avatar({ login, className = "size-5" }: { login: string | null; className?: string }) {
  if (!login) return <span className={`${className} shrink-0 rounded-full bg-muted`} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`https://github.com/${encodeURIComponent(login)}.png?size=40`}
      alt=""
      loading="lazy"
      className={`${className} shrink-0 rounded-full bg-muted`}
    />
  );
}
