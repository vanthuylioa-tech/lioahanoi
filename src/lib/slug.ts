/** "Ổn áp DRI 10kVA" → "on-ap-dri-10kva" */
export function slugify(name: string, maxLength = 60) {
  return (
    name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/gi, "d")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, maxLength)
      .replace(/^-+|-+$/g, "") || "file"
  );
}
