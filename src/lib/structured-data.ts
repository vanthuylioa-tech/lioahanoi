import { site, storeAddress } from "@/content/site";
import { conditions } from "./conditions";
import { variantHref } from "./listing";
import { videosOf } from "./product-media";
import type { Product } from "./types";

const abs = (path: string) => new URL(path, site.url).toString();

export function breadcrumbSchema(items: { name: string; href: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: abs(item.href),
    })),
  };
}

export function localBusinessSchema() {
  return {
    "@context": "https://schema.org",
    "@graph": site.stores.map((store) => ({
      "@type": "ElectronicsStore",
      "@id": abs(`/cua-hang#${store.id}`),
      name: `${site.name} – ${store.name}`,
      legalName: site.legalName,
      url: abs("/cua-hang"),
      telephone: site.hotline.tel,
      address: {
        "@type": "PostalAddress",
        streetAddress: store.street,
        addressLocality: store.district,
        addressRegion: "Hà Nội",
        addressCountry: "VN",
      },
      hasMap: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(storeAddress(store))}`,
    })),
  };
}

export function faqSchema(items: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}

export function productSchema(product: Product) {
  const url = abs(`/san-pham/${product.slug}`);
  const images = product.variants.flatMap((v) => v.images.map((img) => abs(img.src)));
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${url}#product`,
    name: product.name,
    description: product.description || product.headline,
    sku: product.model,
    mpn: product.model,
    brand: { "@type": "Brand", name: product.brand },
    url,
    ...(images.length > 0 && { image: images }),
    offers: product.variants.map((v) => ({
      "@type": "Offer",
      sku: v.sku,
      name: `${product.name} – ${conditions[v.condition].label}`,
      url: abs(variantHref(product.slug, v.condition)),
      price: v.price,
      priceCurrency: "VND",
      itemCondition: conditions[v.condition].schema,
      availability: v.stock === 0 ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
      seller: { "@type": "Organization", name: site.name },
    })),
  };
}

export function videoSchemas(product: Product) {
  return videosOf(product).flatMap((video): Record<string, string>[] => {
    const base = {
      "@context": "https://schema.org",
      "@type": "VideoObject",
      name: `${video.title} – ${product.name}`,
      description: `${video.title}: ${product.headline}`,
      uploadDate: video.uploadDate,
      ...(video.duration && { duration: video.duration }),
    };
    if (video.youtubeId) {
      return [
        {
          ...base,
          thumbnailUrl: `https://i.ytimg.com/vi/${video.youtubeId}/hqdefault.jpg`,
          embedUrl: `https://www.youtube-nocookie.com/embed/${video.youtubeId}`,
        },
      ];
    }
    // Google bắt buộc có ảnh bìa: file tải lên chưa có ảnh bìa thì không khai báo
    if (!video.src || !video.poster) return [];
    return [{ ...base, thumbnailUrl: abs(video.poster), contentUrl: abs(video.src) }];
  });
}
