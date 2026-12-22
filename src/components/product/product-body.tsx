import type { ContentBlock } from "@/lib/types";

/** Bài giới thiệu dài. Chỉ có chữ thuần, React tự thoát ký tự nên không cần lọc HTML. */
export function ProductBody({ blocks, headingLevel: Heading = "h3" }: { blocks: ContentBlock[]; headingLevel?: "h2" | "h3" }) {
  return (
    <div className="rounded-[20px] border border-line bg-white p-5 lg:p-9">
      <div className="flex max-w-[760px] flex-col gap-3.5 text-[15px] leading-[26px] text-body lg:text-base lg:leading-7">
        {blocks.map((block, i) => {
          if (block.type === "heading") {
            return (
              <Heading key={i} className="mt-4 border-l-[3px] border-action pl-3 text-lg leading-7 font-extrabold text-ink first:mt-0 lg:text-xl">
                {block.text}
              </Heading>
            );
          }
          if (block.type === "list") {
            return (
              <ul key={i} className="flex list-disc flex-col gap-1.5 pl-5 marker:text-action">
                {block.items.map((item, j) => (
                  <li key={j}>
                    <LabelledText text={item} />
                  </li>
                ))}
              </ul>
            );
          }
          return (
            <p key={i} className={i === 0 ? "text-base leading-7 text-ink lg:text-lg lg:leading-[30px]" : undefined}>
              {block.text}
            </p>
          );
        })}
      </div>
    </div>
  );
}

/** "Model: SH-10000" → nhãn in đậm, giống bài viết trên web cũ */
function LabelledText({ text }: { text: string }) {
  const match = text.match(/^([^:]{2,40}):\s+(.+)$/);
  if (!match) return text;
  return (
    <>
      <strong className="font-semibold text-ink">{match[1]}:</strong> {match[2]}
    </>
  );
}
