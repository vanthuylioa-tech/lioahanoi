import { site } from "@/content/site";
import { conditions } from "./conditions";
import { variantHref } from "./listing";
import type { Product } from "./types";

const escapeXml = (text: string) =>
  text.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]!);

/** Feed Google Merchant Center. Máy chưa có ảnh bị bỏ qua vì Google từ chối mặt hàng thiếu image_link. */
export function buildMerchantFeed(products: Product[]) {
  const items = products.flatMap((product) =>
    product.variants.flatMap((v) => {
      const [main, ...more] = v.images;
      if (!main) return [];
      const onSale = v.compareAtPrice !== null && v.compareAtPrice > v.price;
      const fields: [string, string][] = [
        ["id", v.sku],
        ["item_group_id", product.model],
        ["title", `${product.name} – ${conditions[v.condition].short}`],
        ["description", product.description || product.headline],
        ["link", new URL(variantHref(product.slug, v.condition), site.url).toString()],
        ["image_link", new URL(main.src, site.url).toString()],
        ...more.slice(0, 10).map((i): [string, string] => ["additional_image_link", new URL(i.src, site.url).toString()]),
        ["availability", v.stock === 0 ? "out_of_stock" : "in_stock"],
        ["price", `${onSale ? v.compareAtPrice : v.price} VND`],
        ...(onSale ? [["sale_price", `${v.price} VND`] as [string, string]] : []),
        ["condition", conditions[v.condition].merchant],
        ["brand", product.brand],
        ["mpn", product.model],
      ];
      return [`<item>${fields.map(([k, t]) => `<g:${k}>${escapeXml(t)}</g:${k}>`).join("")}</item>`];
    }),
  );
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel><title>${escapeXml(site.name)}</title><link>${site.url}</link><description>${escapeXml(site.description)}</description>
${items.join("\n")}
</channel></rss>
`;
}
