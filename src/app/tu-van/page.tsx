import type { Metadata } from "next";
import Link from "next/link";
import { IconArt } from "@/components/layout/page-hero";
import { SimplePage } from "@/components/layout/simple-page";
import { articles } from "@/content/articles";

export const metadata: Metadata = {
  title: "Tư vấn chọn và dùng ổn áp LIOA",
  description: "Cách chọn công suất, so sánh SH, DRI, DRII, kiểm tra máy chính hãng, lắp đặt và bảo dưỡng ổn áp.",
  alternates: { canonical: "/tu-van" },
};

export default function ArticlesPage() {
  return (
    <SimplePage
      title="Tư vấn chọn máy"
      href="/tu-van"
      art={<IconArt name="chat" />}
      intro="Những câu khách hay hỏi trước khi mua: chọn mấy kVA, dòng nào, kiểm tra máy ra sao."
    >
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3 lg:gap-4">
        {articles.map((a) => (
          <Link
            key={a.slug}
            href={`/tu-van/${a.slug}`}
            className="flex flex-col gap-2 rounded-[20px] border border-line bg-white p-5 text-ink no-underline shadow-card transition-colors hover:border-action lg:p-6"
          >
            <h2 className="text-lg leading-7 font-extrabold">{a.title}</h2>
            <p className="text-[15px] leading-6 text-body">{a.description}</p>
            <span className="mt-auto pt-2 text-sm font-bold text-action">Đọc bài →</span>
          </Link>
        ))}
      </div>
    </SimplePage>
  );
}
