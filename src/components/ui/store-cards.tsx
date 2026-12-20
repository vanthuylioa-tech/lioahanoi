import { Icon } from "@/components/ui/icons";
import { site, storeAddress, storeDirectionsUrl } from "@/content/site";

export function StoreCards({ className = "grid gap-3" }: { className?: string }) {
  return (
    <div className={className}>
      {site.stores.map((s) => (
        <div
          key={s.id}
          id={s.id}
          className="flex items-center justify-between gap-3.5 rounded-2xl border border-line bg-white p-4 transition duration-300 hover:border-action/40 hover:shadow-card"
        >
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-action-50 text-action">
            <Icon name="pin" />
          </span>
          <div className="mr-auto flex flex-col gap-0.5">
            <b>{s.name}</b>
            <span className="text-sm leading-[21px] text-body">{storeAddress(s)}</span>
          </div>
          <a
            href={storeDirectionsUrl(s)}
            target="_blank"
            rel="noopener"
            className="btn h-11 shrink-0 btn-outline px-3.5! text-sm"
          >
            Chỉ đường
          </a>
        </div>
      ))}
    </div>
  );
}
