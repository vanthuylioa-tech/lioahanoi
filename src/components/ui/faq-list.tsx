import type { Faq } from "@/content/faq";
import { faqSchema } from "@/lib/structured-data";
import { JsonLd } from "./json-ld";

export function FaqList({ items }: { items: Faq[] }) {
  return (
    <div className="flex flex-col gap-2.5">
      {items.map((item, i) => (
        <details key={item.question} open={i === 0} className="group rounded-[14px] border border-line bg-white">
          <summary className="flex min-h-13 list-none items-center justify-between gap-3 px-4 py-3 font-semibold lg:px-5 [&::-webkit-details-marker]:hidden">
            {item.question}
            <span aria-hidden="true" className="text-xl text-action transition-transform duration-200 group-open:rotate-45">
              +
            </span>
          </summary>
          <p className="px-4 pb-4 text-[15px] leading-6 text-body lg:px-5">{item.answer}</p>
        </details>
      ))}
      <JsonLd data={faqSchema(items)} />
    </div>
  );
}
