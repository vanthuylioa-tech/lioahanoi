export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      // Thoát "<" để nội dung từ CSDL không thể đóng thẻ script
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
