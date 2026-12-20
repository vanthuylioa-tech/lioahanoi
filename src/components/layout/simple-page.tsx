import type { ReactNode } from "react";
import { IconArt, PageBody, PageHero, type HeroFact } from "./page-hero";
import { ShopShell } from "./shop-shell";

export function SimplePage({
  title,
  intro,
  href,
  facts,
  art = <IconArt name="bolt" />,
  children,
}: {
  title: string;
  intro?: string;
  href: string;
  facts?: HeroFact[];
  art?: ReactNode;
  children: ReactNode;
}) {
  return (
    <ShopShell mobileHeader={{ kind: "title", title, backHref: "/" }}>
      <main>
        <PageHero crumbs={[{ name: title, href }]} title={title} intro={intro} facts={facts} art={art} />
        <PageBody>{children}</PageBody>
      </main>
    </ShopShell>
  );
}
