"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import * as React from "react";

import { SearchInput } from "@/components/ui/search-input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

function useUpdateParam() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  return React.useCallback(
    (key: string, value: string) => {
      const query = new URLSearchParams(searchParams.toString());
      if (value) query.set(key, value);
      else query.delete(key);
      query.delete("page");
      const search = query.toString();
      router.replace(search ? `${pathname}?${search}` : pathname, {
        scroll: false,
      });
    },
    [router, pathname, searchParams],
  );
}

/** Kolom cari yang menyimpan kata kunci di `?q=` (jeda 300 ms). */
function SearchParamInput({
  placeholder,
  name = "q",
  label,
}: {
  placeholder: string;
  name?: string;
  label: string;
}) {
  const searchParams = useSearchParams();
  const update = useUpdateParam();
  const urlValue = searchParams.get(name) ?? "";
  const [prevUrl, setPrevUrl] = React.useState(urlValue);
  const [value, setValue] = React.useState(urlValue);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);

  if (urlValue !== prevUrl) {
    setPrevUrl(urlValue);
    if (value.trim() !== urlValue) {
      setValue(urlValue);
    }
  }

  React.useEffect(() => {
    clearTimeout(timer.current);
    return () => clearTimeout(timer.current);
  }, [urlValue]);

  return (
    <SearchInput
      aria-label={label}
      placeholder={placeholder}
      value={value}
      onChange={(event) => {
        const next = event.target.value;
        setValue(next);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => update(name, next.trim()), 300);
      }}
    />
  );
}

/** Select filter yang menyimpan pilihan di search param; `defaultValue` (bawaan: opsi pertama) tidak ditulis ke URL. */
function SearchParamSelect({
  name,
  label,
  options,
  defaultValue = options[0]?.value ?? "",
  groups = [],
  contentClassName,
  triggerClassName,
}: {
  name: string;
  label: string;
  options: { value: string; label: string }[];
  defaultValue?: string;
  /** Kelompok opsi tambahan berjudul, ditampilkan di bawah `options`. */
  groups?: { label: string; options: { value: string; label: string }[] }[];
  contentClassName?: string;
  triggerClassName?: string;
}) {
  const searchParams = useSearchParams();
  const update = useUpdateParam();
  const current = searchParams.get(name) ?? defaultValue;
  const items = [...options, ...groups.flatMap((g) => g.options)];
  return (
    <Select
      items={items}
      value={current}
      onValueChange={(value) => {
        // Base UI mengirim `null` saat opsi terpilih hilang dari `items`; itu bukan pilihan pengguna.
        if (value == null) return;
        update(name, value === defaultValue ? "" : String(value));
      }}
    >
      <SelectTrigger
        aria-label={label}
        className={cn("w-full", triggerClassName)}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent className={contentClassName}>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
        {groups.map(
          (group) =>
            group.options.length > 0 && (
              <SelectGroup key={group.label}>
                <SelectSeparator />
                <SelectLabel>{group.label}</SelectLabel>
                {group.options.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            ),
        )}
      </SelectContent>
    </Select>
  );
}

export { SearchParamInput, SearchParamSelect };
