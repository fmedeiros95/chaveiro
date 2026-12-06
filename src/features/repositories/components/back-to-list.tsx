"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LIST_URL_KEY } from "../lib/url-filters";

export function BackToList() {
  const router = useRouter();
  return (
    <Link
      href="/repos"
      className="-my-2 flex w-fit items-center gap-1.5 px-1 py-2 text-sm text-muted-foreground hover:text-foreground"
      onClick={(event) => {
        event.preventDefault();
        router.push(sessionStorage.getItem(LIST_URL_KEY) ?? "/repos");
      }}
    >
      <ArrowLeft className="size-4" /> Repositórios
    </Link>
  );
}
