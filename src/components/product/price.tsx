import { formatVnd } from "@/lib/format";

export function Price({
  price,
  compareAt,
  className = "text-[17px] md:text-[19px] lg:text-[22px]",
}: {
  price: number;
  compareAt: number | null;
  className?: string;
}) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-2">
      <b className={`font-extrabold text-action tabular-nums ${className}`}>{formatVnd(price)}</b>
      {compareAt && compareAt > price && (
        <s className="text-xs text-muted tabular-nums lg:text-sm">
          <span className="sr-only">Giá cũ </span>
          {formatVnd(compareAt)}
        </s>
      )}
    </div>
  );
}
