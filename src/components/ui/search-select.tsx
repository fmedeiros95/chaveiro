"use client";

import { Combobox } from "@base-ui/react/combobox";
import { Check, ChevronsUpDown, LoaderCircle } from "lucide-react";

type Props = {
  options: string[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Com `name`, o valor vai junto no envio do formulário. */
  name?: string;
  label: string;
  placeholder: string;
  noun: string;
  icon?: React.ReactNode;
  pending?: boolean;
  mono?: boolean;
  align?: "start" | "end";
};

/** Select com busca, para listas longas (branches, donos). */
export function SearchSelect({ options, value, defaultValue, onChange, name, label, placeholder, noun, icon, pending, mono, align = "start" }: Props) {
  const font = mono ? "font-mono text-xs" : "text-sm";
  return (
    <Combobox.Root
      items={options}
      name={name}
      {...(value === undefined ? { defaultValue } : { value })}
      onValueChange={(next: string | null) => next && onChange?.(next)}
    >
      <Combobox.Trigger
        type="button"
        aria-label={label}
        className="flex h-9 max-w-72 min-w-0 items-center gap-2 sm:min-w-44 rounded-lg border bg-card px-2.5 hover:bg-muted data-popup-open:bg-muted"
      >
        {pending ? <LoaderCircle className="size-3.5 shrink-0 animate-spin text-primary" aria-label="Carregando" /> : icon}
        <span className={`min-w-0 flex-1 truncate text-left ${font}`}>
          <Combobox.Value />
        </span>
        <ChevronsUpDown className="size-3.5 shrink-0 text-muted-foreground" />
      </Combobox.Trigger>
      <Combobox.Portal>
        <Combobox.Positioner align={align} sideOffset={6} className="z-50">
          <Combobox.Popup className="w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-xl outline-none">
            <Combobox.Input placeholder={placeholder} className="w-full border-b bg-transparent px-3 py-2.5 text-sm outline-none" />
            <Combobox.Empty className="px-3 text-sm text-muted-foreground not-empty:py-3">Nada com esse nome.</Combobox.Empty>
            <Combobox.List className="max-h-72 overflow-y-auto p-1 empty:p-0">
              {(item: string) => (
                <Combobox.Item
                  key={item}
                  value={item}
                  className={`flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 outline-none data-highlighted:bg-primary/12 ${font}`}
                >
                  <span className="flex size-3.5 shrink-0 items-center">
                    <Combobox.ItemIndicator>
                      <Check className="size-3.5 text-primary" />
                    </Combobox.ItemIndicator>
                  </span>
                  <span className="min-w-0 flex-1 break-all">{item}</span>
                </Combobox.Item>
              )}
            </Combobox.List>
            <p className="border-t px-3 py-1.5 text-xs text-muted-foreground">
              {options.length} {noun}
            </p>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
}
