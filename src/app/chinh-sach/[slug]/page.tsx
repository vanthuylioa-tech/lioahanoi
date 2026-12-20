import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { IconArt } from "@/components/layout/page-hero";
import { SimplePage } from "@/components/layout/simple-page";
import { policies } from "@/content/policies";

export const dynamicParams = false;

interface Props {
  params: Promise<{ slug: string }>;
}

const find = async (params: Props["params"]) => {
  const { slug } = await params;
  return policies.find((p) => p.slug === slug);
};

export function generateStaticParams() {
  return policies.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const policy = await find(params);
  return policy ? { title: policy.title, alternates: { canonical: `/chinh-sach/${policy.slug}` } } : {};
}

export default async function PolicyPage({ params }: Props) {
  const policy = await find(params);
  if (!policy) notFound();
  return (
    <SimplePage title={policy.title} href={`/chinh-sach/${policy.slug}`} art={<IconArt name="shield" />}>
      <article className="flex flex-col gap-7 rounded-[24px] border border-line bg-white p-5 shadow-card lg:p-10">
        {policy.sections.map((s) => (
          <section key={s.heading} className="flex flex-col gap-2 border-l-[3px] border-action pl-4 lg:pl-6">
            <h2 className="text-lg font-extrabold lg:text-xl">{s.heading}</h2>
            {s.body.map((text) => (
              <p key={text} className="max-w-[860px] text-[15px] leading-[26px] text-body">{text}</p>
            ))}
          </section>
        ))}
      </article>
    </SimplePage>
  );
}
