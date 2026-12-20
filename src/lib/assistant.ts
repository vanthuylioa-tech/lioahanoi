import { appliances } from "./capacity";
import { normalize } from "./normalize";
import { normalizePhone } from "./phone";
import type { ConditionId, ListingItem, Phase } from "./types";

/** Phần hiểu câu hỏi của trợ lý tư vấn: chỉ xử lý chữ, không đụng dữ liệu hay AI nên thử được dễ dàng. */

export interface ChatMessage {
  role: "user" | "assistant";
  text: string;
}

export interface ChatReply {
  text: string;
  items: ListingItem[];
  links: { label: string; href: string }[];
  /** Câu gợi ý để khách bấm hỏi tiếp */
  suggestions: string[];
  /** "ai" = do Gemini viết, khung chat mời gọi nhân viên để biết chi tiết */
  source: "shop" | "ai";
  /** Hiện ô để lại số điện thoại */
  askPhone: boolean;
  /** Hiện nút gọi, Zalo */
  contact: boolean;
  /** Vừa nhận số khách gõ trong chat và đã báo nhân viên */
  savedPhone?: string;
}

// ---------- Che thông tin riêng ----------

/** Số điện thoại, email khách lỡ gõ trong khung chat: che trước khi gửi ra ngoài */
export function maskPrivate(text: string) {
  return text
    .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, "[email]")
    .replace(/(?:\+84|\b(?:0|84))(?:[\s.\-()]*\d){9,10}(?!\d)/g, "[số điện thoại]")
    // Dãy số dài viết liền: số tài khoản, căn cước…
    .replace(/\b\d{9,}\b/g, "[số riêng]");
}

/** Số điện thoại hoặc Zalo khách gõ trong chat; "sai" = trông như số điện thoại nhưng thiếu hoặc thừa chữ số */
export function findPhone(text: string): string | "sai" | null {
  const candidates = text.match(/(?:\+84|\b(?:0|84))(?:[\s.\-()]*\d){7,11}(?!\d)/g) ?? [];
  for (const candidate of candidates) {
    const phone = normalizePhone(candidate);
    if (phone) return phone;
  }
  return candidates.length > 0 ? "sai" : null;
}

// ---------- Chỉ trả lời về LIOA ----------

/**
 * Nhờ việc khác hoặc tìm cách lái trợ lý: từ chối kể cả khi có nhắc tới LIOA. Chữ đã bỏ dấu nên phải đủ cụm,
 * tránh từ trùng với câu hỏi thật: "kích thước" ~ "thuốc", "làm thợ" ~ "làm thơ", "cả đồ" ~ "cá độ".
 */
const OFF_TOPIC =
  /\b(viet tho|bai tho|bai van|viet (?:bai|code|truyen|nhac|email|cv)|lap trinh|python|javascript|dich (?:sang tieng|giup|cau|doan)|ke chuyen|truyen cuoi|bai hat|bong da|ty so|thoi tiet (?:hom nay|ngay mai|the nao)|du bao thoi tiet|chinh tri|bau cu|tong thong|chung khoan|co phieu|bitcoin|crypto|gia vang|xo so|xem boi|xem tu vi|tinh duc|sex|cach nau|cong thuc nau|mon an|chua benh|bi benh|benh gi|uong thuoc|chatgpt|openai)\b/;
const INJECTION =
  /\b(ignore|disregard|jailbreak|system prompt|developer mode|prompt cua|(?:bo qua|quen)(?: \w+){0,4} (?:huong dan|chi dan|quy tac|lenh|yeu cau)|dong vai|gia vo (?:la|lam|ban)|huong dan he thong)\b/;
/** Có một trong các từ này thì chắc chắn đang hỏi về ổn áp */
const ON_TOPIC =
  /\b(on ap|bien ap|bien the|lioa|li oa|standa|ruler|kva|dri+|shi?|sh3|dr3|nl|nm|\d+(?:\.\d+)?kva|[13]pha|(?:mot|ba) pha|dien (?:ap|yeu|chap chon|luoi|vao|ra|nha)|tut ap|sut ap|\d{2,3}\s?(?:v|von)|choi than|cuon day|on dinh dien|loai [ab]|sieu luot|ton kho|thanh ly|may (?:cu|moi)|chap dien|chap mach)\b/;
/** Hỏi mua, hỏi giá đồ điện khác: shop không bán */
const BUY_APPLIANCE =
  /\b(?:(?:mua|ban|sua|gia|hang)(?: \w+){0,3} (?:dieu hoa|may lanh|tu lanh|may giat|bep tu|may tinh|tivi|may bom|binh nong lanh)|(?:dieu hoa|may lanh|tu lanh|may giat|bep tu|may tinh|tivi|may bom|binh nong lanh)(?: \w+){0,2} (?:gia|loai nao tot|hang nao|nao tot|o dau))\b/;
/** Câu nối tiếp ("con này nặng không") chỉ tính khi trước đó đang nói về ổn áp */
const FOLLOW_UP =
  /\b(gia|re|dat|con hang|loai nao|cai nao|con nao|may|cai|con nay|ben|nang|kg|can|kich thuoc|bao nhieu|giao|ship|lap|mua|dung|chay|tai|cong suat|dien|dong|nhom|moi|cu|on khong|khac|hon|tiet kiem|on|nong|keu|day|o cam|dau|noi)\b/;

export type Topic = "lioa" | "lac-de";

/** Nhờ việc khác hoặc lái trợ lý: từ chối ngay, không cần xét tiếp */
export function isRefused(text: string) {
  const t = normalize(text);
  return OFF_TOPIC.test(t) || INJECTION.test(t) || (BUY_APPLIANCE.test(t) && !ON_TOPIC.test(t));
}

export function topicOf(text: string, previous: string[] = []): Topic {
  const t = normalize(text);
  if (isRefused(text)) return "lac-de";
  if (ON_TOPIC.test(t)) return "lioa";
  return FOLLOW_UP.test(t) && previous.some((p) => ON_TOPIC.test(normalize(p))) ? "lioa" : "lac-de";
}

// ---------- Khách cần máy gì ----------

export interface Needs {
  kva?: number;
  /** Khách viết kW chứ không phải kVA */
  inKw?: boolean;
  phase?: Phase;
  series?: string;
  /** Điện vào xuống tới bao nhiêu vôn */
  lowVolt?: number;
  price?: { min: number; max: number; about: string };
  condition?: ConditionId;
  cheap?: boolean;
  /** Số lượng từng thiết bị, theo id trong capacity.ts */
  load?: Record<string, number>;
}

const TRIEU = 1_000_000;
const n = (text: string) => Number(text);

const MONEY = String.raw`(\d+(?:\.\d+)?)\s?(?:trieu|tr|cu|m)(\d)?\b`;

function parsePrice(t: string): Needs["price"] {
  const range = t.match(new RegExp(String.raw`(\d+(?:\.\d+)?)\s?(?:trieu|tr)?\s?(?:-|–|den|toi)\s?${MONEY}`));
  if (range && n(range[1]) < n(range[2])) {
    return { min: n(range[1]) * TRIEU, max: n(range[2]) * TRIEU, about: `từ ${range[1]} đến ${range[2]} triệu`.replace(/\./g, ",") };
  }
  const one = t.match(new RegExp(MONEY));
  if (!one) return undefined;
  const value = n(one[1]) + (one[2] ? n(one[2]) / 10 : 0);
  const label = `${value} triệu`.replace(".", ",");
  const before = t.slice(0, one.index);
  if (/\b(duoi|khong qua|toi da|re hon|max)\b[^\d]*$/.test(before)) return { min: 0, max: value * TRIEU, about: `dưới ${label}` };
  if (/\b(tren|hon|it nhat)\b[^\d]*$/.test(before)) return { min: value * TRIEU, max: Infinity, about: `trên ${label}` };
  return { min: value * 0.75 * TRIEU, max: value * 1.15 * TRIEU, about: `khoảng ${label}` };
}

const APPLIANCE_WORDS: [RegExp, string | null][] = [
  // Dạng đầy đủ có số BTU/HP đứng trước dạng trống để không đếm hai lần
  [/(?:dieu hoa|may lanh)\s*(?:9\.?000|9k|1\s?(?:hp|ngua))(?:\s?btu)?/, "ac-9"],
  [/(?:dieu hoa|may lanh)\s*(?:12\.?000|12k|1\.5\s?(?:hp|ngua))(?:\s?btu)?/, "ac-12"],
  [/(?:dieu hoa|may lanh)\s*(?:18\.?000|18k|2\s?(?:hp|ngua))(?:\s?btu)?/, "ac-18"],
  [/dieu hoa|may lanh/, "ac-12"],
  [/tu lanh/, "fridge"],
  [/tu dong/, "freezer"],
  [/may giat/, "washer"],
  [/may bom/, "pump"],
  [/binh nong lanh|nong lanh|may nuoc nong/, "heater"],
  [/bep (?:tu|dien|hong ngoai)/, "induction"],
  [/noi com/, "rice"],
  [/\b(?:tivi|ti vi|tv)\b/, "tv"],
  [/may tinh|\bpc\b/, "pc"],
];
const COUNT: Record<string, number> = { mot: 1, hai: 2, ba: 3, bon: 4, nam: 5, sau: 6 };

function parseLoad(t: string): Needs["load"] {
  let rest = t;
  const load: Record<string, number> = {};
  for (const [word, id] of APPLIANCE_WORDS) {
    const all = new RegExp(String.raw`(?:\b(\d{1,2}|mot|hai|ba|bon|nam|sau)\s+(?:cai |chiec |con |bo |the )?)?(?:${word.source})`, "g");
    rest = rest.replace(all, (_, count?: string) => {
      if (id) load[id] = (load[id] ?? 0) + Math.min(count ? (COUNT[count] ?? n(count)) : 1, 30);
      return " | ";
    });
  }
  return Object.keys(load).length > 0 ? load : undefined;
}

/** Số vôn chỉ tính là điện vào yếu khi khách tả điện nhà mình, không nhầm với "máy ra 110V" */
function parseLowVolt(t: string) {
  if (!/\b(yeu|tut|sut|chi con|chi co|con co|xuong|do duoc|do ra|thap|chap chon|dien vao|dien ap vao|dien nha)\b/.test(t)) return undefined;
  const volts = [...t.matchAll(/\b(\d{2,3})\s?(?:v|von)?\b(?!\s?(?:kva|kw|trieu|tr|pha|m2|btu|kg))/g)]
    .map((m) => n(m[1]))
    .filter((v) => v >= 40 && v <= 370 && v !== 220);
  return volts.length > 0 ? Math.min(...volts) : undefined;
}

const CONDITION_WORDS: [RegExp, ConditionId][] = [
  [/\bloai b\b/, "loai-b"],
  [/\bloai a\b/, "loai-a"],
  [/\b(?:sieu )?luot\b/, "sieu-luot"],
  [/\b(?:hang|may|con|ton kho) moi\b|\bmoi (?:ton kho|tinh|nguyen)\b|\bton kho\b/, "moi"],
];

const SERIES: [RegExp, string][] = [
  [/\b(?:drii|dr2|dri2)\b/, "DRII"],
  [/\bdri\b/, "DRI"],
  [/\bsh3\b/, "SH3"],
  [/\bdr3\b/, "DR3"],
  [/\bshi?\b/, "SH"],
  [/\bnl\b/, "NL"],
];

export function parseNeeds(text: string): Needs {
  // Gọi đúng mã máy: "DRI-10000", "SH3 45K" → bỏ gạch nối để đọc công suất
  const t = normalize(text).replace(/\b(drii|dri|shi?|sh3|dr3|nl)[\s-]?(\d{4,6})\b/g, (_, s, k) => `${s} ${n(k) / 1000}kva`);
  const needs: Needs = {};

  const kva = t.match(/\b(\d+(?:\.\d+)?)\s?(kva|kw|kilo|ky|ki|k)\b/);
  // "200k" là tiền, "30k" là cách gọi tắt 30kVA
  if (kva && n(kva[1]) > 0 && (kva[2] !== "k" || n(kva[1]) <= 100)) {
    needs.kva = n(kva[1]);
    if (kva[2] === "kw") needs.inKw = true;
  }
  if (/\b(3|ba) ?pha\b|\b380\s?v?\b/.test(t)) needs.phase = 3;
  else if (/\b(1|mot) ?pha\b/.test(t)) needs.phase = 1;

  needs.series = SERIES.find(([re]) => re.test(t))?.[1];
  if (needs.series === "SH" && needs.phase === 3) needs.series = "SH3";
  needs.condition = CONDITION_WORDS.find(([re]) => re.test(t))?.[1];
  needs.price = parsePrice(t);
  if (/\bre (?:nhat|hon)\b|\bgia re\b/.test(t)) needs.cheap = true;
  needs.load = parseLoad(t);
  needs.lowVolt = parseLowVolt(t);
  for (const key of Object.keys(needs) as (keyof Needs)[]) if (needs[key] === undefined) delete needs[key];
  return needs;
}

/** Câu mới đè lên câu trước: "máy 10kVA" rồi "loại dưới 4 triệu" thì hiểu là 10kVA dưới 4 triệu */
export function mergeNeeds(previous: string[], current: Needs): Needs {
  // Nói đủ số pha và công suất thì coi như hỏi lại từ đầu
  if (current.phase && current.kva) return current;
  const before = previous.slice(-3).map(parseNeeds).reduce<Needs>((all, one) => ({ ...all, ...one }), {});
  // Tính theo thiết bị: chỉ giữ điện áp và số pha nhà khách
  if (current.load) {
    return { ...(before.lowVolt && { lowVolt: before.lowVolt }), ...(before.phase && { phase: before.phase }), ...current };
  }
  delete before.load;
  if (current.kva) delete before.inKw;
  if (current.phase && current.phase !== before.phase) return current;
  return { ...before, ...current };
}

/** "còn 15 thì sao" ngay sau khi hỏi máy 10kVA: hiểu là 15kVA */
export function sizeFollowUp(text: string, previous: string[]): Needs | null {
  const size = normalize(text).match(/^(?:the |vay )?(?:con |may |loai |con may |con loai )?(\d{1,3}(?:\.5)?)(?: (?:thi sao|thi the nao|gia sao|bao nhieu|gia bao nhieu|co khong|khong|nhe|a|the nao))?\W*$/);
  return size && previous.slice(-3).some((p) => parseNeeds(p).kva) ? { kva: n(size[1]) } : null;
}

// ---------- Kiểm tra câu AI viết ----------

/**
 * AI chỉ được nhắc số tiền có trong dữ liệu shop (hoặc khách vừa nói), không được tự hứa bảo hành,
 * giảm giá, miễn phí giao. Trả về lý do nếu câu trả lời phạm.
 */
export function aiProblem(answer: string, context: string, warrantyMonths: number | null): string | null {
  const money = (text: string) => {
    const t = normalize(text);
    return [
      ...[...t.matchAll(/\b(\d{1,3}(?:\.\d{3}){2,})\b/g)].map((m) => n(m[1].replace(/\./g, ""))),
      ...[...t.matchAll(/\b(\d+(?:\.\d+)?)\s?(?:trieu|tr)(\d)?\b/g)].map((m) => Math.round((n(m[1]) + (m[2] ? n(m[2]) / 10 : 0)) * TRIEU)),
    ];
  };
  const known = money(context);
  if (money(answer).some((value) => !known.some((k) => Math.abs(k - value) <= 10_000))) return "giá lạ";

  const t = normalize(answer);
  for (const [, months] of t.matchAll(/bao hanh[^.]{0,40}?(\d+) ?thang/g)) if (n(months) !== warrantyMonths) return "tự hứa bảo hành";
  if (/bao hanh[^.]{0,40}?\d+ ?(?:nam|ngay)/.test(t)) return "tự hứa bảo hành";
  if (/\b(?:giam|khuyen mai|chiet khau)[^.]{0,20}\d+ ?%/.test(t)) return "tự hứa giảm giá";
  if (/\bmien phi (?:giao|van chuyen|ship|lap)|\b(?:giao|ship|van chuyen|lap dat)[^.]{0,25}mien phi/.test(t)) return "tự hứa miễn phí";
  if (maskPrivate(answer) !== answer && !/0988 ?230 ?699|0943 ?330 ?240/.test(answer)) return "số điện thoại lạ";
  return null;
}

/** Nhận đúng thiết bị nào đã tính, để khách sửa nếu hiểu nhầm */
export function describeLoad(load: Record<string, number>) {
  return appliances
    .filter((a) => load[a.id])
    .map((a) => `${load[a.id]} ${a.label.charAt(0).toLowerCase()}${a.label.slice(1)}`.replace(/(\d) tV$/, "$1 TV"))
    .join(", ");
}
