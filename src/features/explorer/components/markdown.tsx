import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type Props = { text: string; owner: string; name: string; branch: string; folder: string };

/** HTML cru dentro do markdown é ignorado: o conteúdo vem de terceiros. */
export function Markdown({ text, owner, name, branch, folder }: Props) {
  const base = `https://github.com/${owner}/${name}`;
  const dir = [branch, ...folder.split("/")].filter(Boolean).join("/");

  const resolve = (url: string, key: string) => {
    if (!url || url.startsWith("#") || /^[a-z][a-z0-9+.-]*:|^\/\//i.test(url)) {
      return /^(https?:|mailto:|#|\/\/)/i.test(url) ? url : "";
    }
    const kind = key === "src" ? "raw" : "blob";
    return new URL(url.replace(/^\//, `${base}/${kind}/${branch}/`), `${base}/${kind}/${dir}/`).href;
  };

  return (
    <div className="markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        skipHtml
        urlTransform={resolve}
        components={{
          a: ({ href, children }) => (
            <a href={href} target={href?.startsWith("#") ? undefined : "_blank"} rel="noreferrer">
              {children}
            </a>
          ),
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}
