import { cn } from "@/lib/utils";

/** Lencana angka di samping label, sama dengan jumlah pada tab. */
function CountBadge({
  count,
  active = false,
  className,
}: {
  count: number;
  active?: boolean;
  className?: string;
}) {
  return (
    <span
      data-slot="count-badge"
      className={cn(
        "rounded-full bg-muted px-2.25 py-0.75 text-caption-strong text-label",
        active && "bg-primary-50 text-primary-600",
        className,
      )}
    >
      {count.toLocaleString("id-ID")}
    </span>
  );
}

/** Deret "label + lencana angka", pengganti ringkasan berpemisah titik. */
function CountList({
  items,
  className,
}: {
  items: { label: string; count: number }[];
  className?: string;
}) {
  return (
    <ul
      className={cn("flex flex-wrap items-center gap-x-3 gap-y-1", className)}
    >
      {items.map((item) => (
        <li
          key={item.label}
          className="inline-flex items-center gap-1.5 text-caption text-muted-foreground"
        >
          {item.label}
          <CountBadge count={item.count} />
        </li>
      ))}
    </ul>
  );
}

/** Rincian angka berkolom: angka di atas, label di bawah, dipisah garis tipis. */
function CountColumns({
  items,
  className,
}: {
  items: { label: string; count: number }[];
  className?: string;
}) {
  return (
    <dl className={cn("flex divide-x divide-border", className)}>
      {items.map((item) => (
        <div
          key={item.label}
          className="flex flex-col-reverse px-2.5 first:pl-0 last:pr-0"
        >
          <dt className="text-caption whitespace-nowrap text-muted-foreground">
            {item.label}
          </dt>
          <dd className="text-small-strong text-foreground">
            {item.count.toLocaleString("id-ID")}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export { CountBadge, CountColumns, CountList };
