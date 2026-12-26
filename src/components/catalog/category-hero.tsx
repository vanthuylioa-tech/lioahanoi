import { CabinetArt, ClearanceArt, StabilizerArt } from "@/components/home/hero-art";
import { IconArt, PageHero, type HeroFact } from "@/components/layout/page-hero";
import type { Category } from "@/content/categories";
import { categoryIcons } from "@/content/navigation";
import { discountPercent, formatShortVnd } from "@/lib/format";
import type { ListingItem } from "@/lib/types";

export function CategoryArt({ category, items }: { category: Category; items: ListingItem[] }) {
  if (category.clearanceOnly) {
    return <ClearanceArt discount={Math.max(0, ...items.map((i) => discountPercent(i.price, i.compareAtPrice)))} />;
  }
  if (category.slug === "on-ap-lioa-1-pha") return <StabilizerArt />;
  if (category.slug.startsWith("on-ap-3-pha")) return <CabinetArt />;
  return <IconArt name={categoryIcons[category.slug] ?? "bolt"} />;
}

/** Đầu trang danh mục; số máy và giá thấp nhất lấy từ kho */
export function CategoryHero({ category, items }: { category: Category; items: ListingItem[] }) {
  const facts: HeroFact[] = [
    { icon: "bolt", text: "Test tải trước khi giao" },
    { icon: "truck", text: "Giao & lắp đặt tận nơi" },
  ];
  if (items.length > 0) {
    facts.unshift(
      { icon: "check", text: `${items.length} máy đang bán` },
      { icon: "tag", text: `Giá từ ${formatShortVnd(Math.min(...items.map((i) => i.price)))}` },
    );
  }
  return (
    <PageHero
      crumbs={[{ name: category.name, href: `/${category.slug}` }]}
      title={category.name}
      intro={category.description}
      facts={facts}
      art={<CategoryArt category={category} items={items} />}
    />
  );
}
