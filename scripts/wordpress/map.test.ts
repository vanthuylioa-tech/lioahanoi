import { describe, expect, it } from "vitest";
import { newProductSchema } from "@/lib/schemas";
import { cleanSlug as middlewareSlug } from "@/lib/redirects";
import { cleanSlug, parseKva, toProduct, type WpProduct } from "./map";

const base: WpProduct = {
  id: 1032,
  name: "Ổn Áp Lioa 3 Pha 60kVA NM-60K/3II &#8211; Hàng Mới 100% (New), Điện Vào 260V-430V",
  slug: "on-ap-lioa-3-pha-60kva-nm-60k-3ii-hang-moi-100-new",
  status: "publish",
  type: "simple",
  date: "2026-10-01 10:00:00",
  shortDescription: "<p>Ổn áp <b>Lioa 3 pha 60kVA (Mã NM-60K/3II)</b> chính hãng Lioa Nhật Linh, mới 100% nguyên hộp.</p>",
  description: `<h3><b>🧾 Thông tin sản phẩm</b></h3>
<ul>
<li><p><b>Model:</b> NM-60K/3II</p></li>
<li><p><b>Công suất:</b> 60kVA (60000VA)</p></li>
<li><p><b>Điện áp đầu vào:</b> 260V &#8211; 430V (3 pha)</p></li>
<li><p><b>Điện áp đầu ra:</b> 380V (3 pha)</p></li>
<li><p><b>Kích thước (DxRxC):</b> 610 x 470 x 1270 mm</p></li>
<li><p><b>Trọng lượng:</b> 188 kg</p></li>
<li><p><b>Giá niêm yết:</b> 65.950.000 VNĐ</p></li>
<li><p><b>💰 Giá bán ưu đãi:</b> 45.000.000 VNĐ</p></li>
</ul>
<p>Dây đồng 100%, bảo hành chính hãng.</p>`,
  sku: null,
  price: 45_000_000,
  regularPrice: 65_950_000,
  stockStatus: "instock",
  stock: null,
  categories: ["on-ap-lioa-3-pha-kho", "on-ap-lioa-3-pha-60kva"],
  images: [{ id: 1033, url: "https://x/wp-content/uploads/2026/10/a.png", alt: "" }],
};
const images = [{ src: "/media/image/a.webp", alt: "a" }];

describe("chuyển sản phẩm WooCommerce", () => {
  it("đoán thông số từ tên và danh sách thông tin, bỏ dòng giá", () => {
    const { product, issues } = toProduct(base, images);
    expect(issues).toEqual([]);
    expect(product).toMatchObject({
      name: "Ổn áp LIOA 3 pha NM 60kVA",
      model: "NM-60K/3II",
      categorySlug: "on-ap-3-pha-kho",
      phase: 3,
      kva: 60,
      inputMin: 260,
      inputMax: 430,
      output: "380V (3 pha)",
      weightKg: 188,
      winding: "Dây đồng",
      published: true,
    });
    expect(product.variants[0]).toMatchObject({ sku: "SP1032", condition: "moi", price: 45_000_000, compareAtPrice: 65_950_000 });
    expect(JSON.stringify(product.body)).not.toMatch(/45\.000\.000|65\.950\.000/);
    expect(newProductSchema.safeParse(product).success).toBe(true);
  });

  it("ổn áp gọi là “máy biến áp”, máy đời cũ vẫn là hàng mới, bản nháp thì ẩn", () => {
    const { product } = toProduct(
      { ...base, name: "Máy Biến Áp Lioa 1 Pha Khô SH-7,5KVA II New 2020", status: "draft", categories: ["on-ap-lioa-1-pha"] },
      images,
    );
    expect(product).toMatchObject({ name: "Ổn áp LIOA 1 pha SH 7,5kVA", kva: 7.5, categorySlug: "on-ap-lioa-1-pha", published: false });
    const old = toProduct({ ...base, name: "ỔN ÁP LIOA 3KVA 3 PHA NL &#8211; 3000W ĐỜI CŨ", categories: ["on-ap-lioa-3-pha-cu"] }, images);
    expect(old.product.variants[0].condition).toBe("moi");
  });

  it("biến áp, ngâm dầu, hết hàng", () => {
    const transformer = toProduct({ ...base, name: "Biến Áp 3 Pha Khô 200kVA (Tự Ngẫu)", categories: ["bien-ap-ha-ap-3-pha-tu-ngau"] }, images);
    expect(transformer.product).toMatchObject({ name: "Biến áp LIOA 3 pha 200kVA", categorySlug: "bien-ap-ha-ap-3-pha" });
    const oil = toProduct({ ...base, name: "LIOA 3 PHA 400KVA NGÂM DẦU MODEL D-400", categories: ["on-ap-lioa-3-pha-ngam-dau-400kva"] }, images);
    expect(oil.product.categorySlug).toBe("on-ap-3-pha-ngam-dau");
    const out = toProduct({ ...base, stockStatus: "outofstock" }, images);
    expect(out.product.variants[0].stock).toBe(0);
  });

  it("công suất ghi bằng kVA, VA, kW", () => {
    expect(parseKva("ỔN ÁP LIOA 0.5KVA – 500W")).toBe(0.5);
    expect(parseKva("ỔN ÁP LIOA 500VA – 500W DẢI 90V ~ 250V")).toBe(0.5);
    expect(parseKva("SH-7,5KVA II")).toBe(7.5);
    expect(parseKva("ỔN ÁP LIOA 30000W – 30KW")).toBe(30);
    expect(parseKva("Bếp từ điện 200V")).toBeNull();
  });

  it("slug giống cách middleware chuyển link /?product= cũ", () => {
    for (const slug of ["%f0%9f%94%8c-bien-ap-3-pha-250kva-%f0%9f%94%8c", "On-Ap--Lioa-", "gia-on-ap-lioa-60kva"]) {
      expect(cleanSlug(slug)).toBe(middlewareSlug(slug));
    }
  });
});
