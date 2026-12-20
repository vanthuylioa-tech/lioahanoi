import type { ReactNode } from "react";
import { Breadcrumb, type Crumb } from "@/components/ui/breadcrumb";
import { Icon, type IconName } from "@/components/ui/icons";

export interface HeroFact {
  icon: IconName;
  text: string;
}

/** Biểu tượng lớn dùng làm hình khi trang không có hình vẽ riêng */
export function IconArt({ name }: { name: IconName }) {
  return (
    <span className="hero-float mx-auto flex size-40 items-center justify-center rounded-[40px] bg-white/12 ring-1 ring-white/25">
      <Icon name={name} size={84} strokeWidth={1.4} className="shrink-0 text-volt" />
    </span>
  );
}

/** Dải đỏ đầu trang; khối đầu tiên bên dưới đè lên mép dải (xem PageBody) */
export function PageHero({
  crumbs,
  title,
  intro,
  facts = [],
  art,
}: {
  crumbs: Crumb[];
  title: string;
  intro?: string;
  facts?: HeroFact[];
  art: ReactNode;
}) {
  return (
    <section className="panel-brand overflow-hidden text-white">
      <div className="container-page grid items-center gap-8 pt-4 pb-14 md:pt-5 lg:min-h-[300px] lg:grid-cols-[1fr_300px] lg:pb-20">
        <div className="flex flex-col gap-3 lg:gap-4">
          <Breadcrumb onDark items={crumbs} />
          <div data-active="true">
            <div className="hero-text flex flex-col gap-3 lg:gap-4">
              <h1 className="text-[28px] leading-9 font-extrabold md:text-4xl md:leading-[44px] lg:text-[44px] lg:leading-[52px]">
                {title}
              </h1>
              {intro && (
                <p className="max-w-[640px] text-[15px] leading-6 text-balance text-white/90 md:text-lg md:leading-7">{intro}</p>
              )}
              {facts.length > 0 && (
                <ul className="flex flex-wrap gap-2">
                  {facts.map((f) => (
                    <li
                      key={f.text}
                      className="flex items-center gap-1.5 rounded-full bg-white/14 px-3 py-1.5 text-xs font-semibold ring-1 ring-white/20 md:text-sm"
                    >
                      <Icon name={f.icon} size={15} className="shrink-0 text-volt" />
                      {f.text}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
        <div className="hidden lg:block">{art}</div>
      </div>
    </section>
  );
}

export function PageBody({ children }: { children: ReactNode }) {
  return (
    <div className="container-page relative -mt-8 flex flex-col gap-6 pb-12 lg:-mt-11 lg:gap-10 lg:pb-16">{children}</div>
  );
}
