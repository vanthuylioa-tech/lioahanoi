/** Bỏ dấu, chữ thường để "ổn áp 10 kva" khớp "Ổn áp LIOA DRI 10kVA" */
export function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/(\d),(\d)/g, "$1.$2")
    .replace(/(\d)\s+kva/g, "$1kva")
    .replace(/(\d)\s+pha/g, "$1pha");
}
