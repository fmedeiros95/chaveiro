"use client";

import { Segmented } from "@/components/ui/segmented";
import { PROTOCOLS, type Protocol } from "../lib/commands";

export function ProtocolTabs({ value, onChange }: { value: Protocol; onChange: (value: Protocol) => void }) {
  return <Segmented label="Protocolo" options={PROTOCOLS} value={value} onChange={onChange} />;
}
