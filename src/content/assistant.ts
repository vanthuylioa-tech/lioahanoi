import { onePhaseFaq, homeFaq, repairFaq, threePhaseFaq } from "./faq";
import { normalize } from "@/lib/normalize";
import { site, storeAddress, usedSiteUrl } from "./site";

/**
 * Câu trả lời soạn sẵn của trợ lý tư vấn. Chỉ ghi điều shop đã xác nhận trên web.
 * Thêm câu mới: ghi các cách khách hay hỏi vào `ask` (không dấu, chữ thường), câu dài hơn được ưu tiên.
 */
export interface PreparedAnswer {
  id: string;
  ask: string[];
  answer: string;
  links?: { label: string; href: string }[];
  suggestions?: string[];
  askPhone?: boolean;
  contact?: boolean;
  /** Đứng trước cả việc tìm máy: "bảo hành máy 10kVA" là hỏi bảo hành, không phải tìm máy */
  first?: boolean;
}

const faq = (list: { question: string; answer: string }[], question: string) => {
  const found = list.find((f) => f.question === question);
  if (!found) throw new Error(`Thiếu câu hỏi "${question}" trong faq.ts`);
  return found.answer;
};

/** Web này chưa có trang bảng giá chung nên dẫn vào hai danh mục chính */
const priceLinks = [
  { label: "Giá ổn áp 1 pha", href: "/on-ap-lioa-1-pha" },
  { label: "Giá ổn áp 3 pha", href: "/on-ap-3-pha-kho" },
];

const usedHost = new URL(site.usedSite.url).host;

const hotlines = `${site.hotline.display} hoặc ${site.hotline2.display}`;

export const greeting =
  `Chào bạn! Mình là trợ lý tự động của ${site.name}, tư vấn chọn ổn áp, báo giá và giải đáp bảo hành, giao hàng. Bạn đang cần máy cho gia đình hay xưởng?`;

export const startSuggestions = [
  "Nhà 2 điều hoà, 1 tủ lạnh dùng máy nào?",
  "Giá máy 10kVA 1 pha",
  "Điện nhà chỉ còn 130V",
  "Bảo hành thế nào?",
];

export const offTopicAnswer =
  `Mình chỉ tư vấn về ổn áp, biến áp LIOA và việc mua, sửa, thu máy ở ${site.name} nên không trả lời được câu này. Bạn cần chọn máy công suất nào, hay đang gặp vấn đề gì về điện?`;

export const unsureAnswer = `Câu này mình chưa có thông tin chắc chắn nên không dám trả lời bừa. Bạn gọi ${site.hotline.display}, nhắn Zalo, hoặc để lại số để nhân viên gọi lại nhé.`;

export const dangerAnswer = `Bạn ngắt aptomat tổng và rút máy khỏi nguồn ngay, đừng chạm vào vỏ máy hay tự tháo ra. Nếu có lửa, khói thì ra xa và gọi 114. Khi đã an toàn, gọi ${site.hotline.display} để kỹ thuật viên hướng dẫn tiếp.`;
/** Cháy, nổ, khói, giật phải xét cả dấu: bỏ dấu thì "chạy máy" thành "cháy máy", "máy giặt" thành "máy giật" */
export function isDanger(text: string) {
  return (
    /(?<!\p{L})(cháy|nổ|khói|giật|tê tay)(?!\p{L})/u.test(text.normalize("NFC").toLowerCase()) ||
    /\b(khet|boc khoi|toe lua|danh lua|ro dien|bi giat|dien giat|ngap nuoc)\b/.test(normalize(text))
  );
}

export const transformerAnswer = `Shop có biến áp hạ áp 3 pha, hàng mới. Bạn cho nhân viên biết công suất, điện áp vào và ra cần dùng (ví dụ 380V xuống 200V) để được tư vấn đúng máy.`;

export const preparedAnswers: PreparedAnswer[] = [
  {
    id: "chao",
    ask: ["xin chao", "chao shop", "chao ban", "hello", "shop oi", "alo", "chao"],
    answer: greeting,
    suggestions: startSuggestions,
  },
  {
    id: "cam-on",
    ask: ["cam on", "thank", "tam biet", "ok shop", "da hieu"],
    answer: `Cảm ơn bạn. Cần thêm gì cứ nhắn ở đây, hoặc gọi ${site.hotline.display}.`,
  },
  {
    id: "la-ai",
    ask: ["ban la ai", "la nguoi hay may", "co phai robot", "chatbot", "co phai ai khong", "nguoi that"],
    answer: `Mình là trợ lý tự động của ${site.name}, không phải nhân viên. Giá và máy mình đưa ra lấy từ web; chốt đơn thì nhân viên gọi xác nhận lại. Muốn nói chuyện với người thật, bạn gọi ${hotlines}.`,
    contact: true,
    first: true,
  },
  {
    id: "goi-lai",
    ask: ["goi lai cho", "goi cho toi", "goi cho minh", "goi cho em", "goi cho anh", "de lai so", "lien he lai", "tu van truc tiep", "nhan vien tu van", "so cua toi", "gap nhan vien", "noi chuyen voi nhan vien", "gap nguoi", "nhan zalo cho", "ket ban zalo", "zalo cho toi", "zalo cho em"],
    answer: "Bạn nhắn số điện thoại hoặc số Zalo ngay ở đây, hoặc điền ô bên dưới. Mình báo nhân viên liên hệ lại.",
    askPhone: true,
    first: true,
  },
  {
    id: "bao-hanh",
    ask: ["bao hanh", "bh bao lau", "bao lau hong", "thoi han bao hanh"],
    answer: `${faq(homeFaq, "Máy mới được bảo hành thế nào?")} Không bảo hành khi hỏng do đấu sai điện, quá tải, ngập nước, cháy nổ hoặc máy đã tự ý tháo sửa.`,
    links: [{ label: "Chính sách bảo hành", href: "/chinh-sach/bao-hanh" }],
    first: true,
  },
  {
    id: "doi-tra",
    ask: ["doi tra", "tra hang", "tra lai", "hoan tien", "khong ung", "loi thi doi"],
    answer: site.exchangeDays
      ? `Đổi máy trong ${site.exchangeDays} ngày đầu nếu lỗi kỹ thuật do máy.`
      : `Điều kiện đổi trả của từng máy được nhân viên báo trước khi bạn đặt. Khi nhận máy, bạn đối chiếu tem, số seri, xem đo điện áp ra rồi mới ký nhận và thanh toán. Cần hỏi kỹ, gọi ${site.hotline.display}.`,
    contact: true,
    first: true,
  },
  {
    id: "giao-hang",
    ask: ["giao hang", "phi giao", "phi ship", "tien ship", "ship", "van chuyen", "giao di tinh", "giao toi", "giao tan noi", "co giao", "giao trong bao lau", "bao lau thi giao", "may ngay thi giao", "gui hang"],
    answer: `${faq(homeFaq, "Có giao hàng đi tỉnh không?")} Nhân viên gọi xác nhận đơn và hẹn giờ giao.`,
    links: [{ label: "Giao hàng & lắp đặt", href: "/chinh-sach/giao-hang-lap-dat" }],
    first: true,
  },
  {
    id: "dia-chi",
    ask: ["dia chi", "cua hang o dau", "shop o dau", "o cho nao", "xem may truc tiep", "xem truc tiep", "den xem", "qua xem", "xem may o dau", "cac cua hang", "cua hang nao", "may cua hang", "showroom", "kho o dau"],
    answer: `Cửa hàng ở Hà Nội, bạn gọi ${site.hotline.display} trước để shop chuẩn bị máy:\n${site.stores.map((s) => `- ${s.name}: ${storeAddress(s)}`).join("\n")}`,
    links: [{ label: "Xem đường đi", href: "/cua-hang" }],
    first: true,
  },
  {
    id: "gio-mo-cua",
    ask: ["may gio", "gio mo cua", "mo cua", "chu nhat", "ngay le", "cuoi tuan", "lam viec"],
    answer: `Cửa hàng mở cửa tất cả các ngày trong tuần. Bạn gọi ${site.hotline.display} trước khi qua để chắc có máy bạn cần.`,
    contact: true,
    first: true,
  },
  {
    id: "lien-he",
    ask: ["hotline", "so dien thoai", "sdt", "zalo", "lien he", "so shop"],
    answer: `Hotline ${hotlines}. Zalo ${site.hotline.display}.`,
    contact: true,
    first: true,
  },
  {
    id: "ban-gi",
    ask: ["ban nhung gi", "ban gi", "co ban may moi", "ban may moi khong"],
    answer: `Web này bán ổn áp, biến áp LIOA chính hãng, hàng mới 100%. Cửa hàng cũng nhận sửa ổn áp, thu máy cũ đổi máy mới; máy đã qua sử dụng bán riêng trên ${usedHost}. Bạn cần máy mấy kVA?`,
    links: priceLinks,
    suggestions: startSuggestions.slice(0, 3),
    first: true,
  },
  {
    // Máy chủ thêm link đúng công suất bên lioacu.com và máy mới cùng cỡ (usedReply trong server/assistant.ts)
    id: "may-cu",
    ask: ["may cu", "hang cu", "on ap cu", "bien ap cu", "lioa cu", "do cu", "ban may cu khong", "thanh ly", "qua su dung", "second hand", "sieu luot", "luot", "loai a", "loai b", "ton kho", "cu hay moi", "moi hay cu", "may cu va may moi", "may cu hay may moi", "may moi hay may cu", "nen mua may cu"],
    answer: `Web này chỉ bán máy mới 100%. Máy tồn kho, siêu lướt và đã qua sử dụng bán riêng trên web ${site.usedSite.name} (${usedHost}), cùng hệ thống cửa hàng.`,
    links: [{ label: `Xem máy cũ trên ${usedHost}`, href: usedSiteUrl("assistant") }],
    first: true,
  },
  {
    id: "thu-mua",
    ask: ["thu mua", "thu may cu", "thu cu doi moi", "ban lai", "doi may cu", "doi cu lay moi", "doi may moi", "muon ban may", "can ban may", "muon ban on ap", "can ban on ap", "thu lai", "len doi"],
    answer: faq(homeFaq, "Có thu máy cũ để đổi sang máy mới không?"),
    links: [{ label: "Thu mua máy cũ", href: "/thu-mua-may-cu" }],
    contact: true,
    first: true,
  },
  {
    id: "gia-sua",
    ask: ["gia sua", "sua het bao nhieu", "phi sua", "tien sua", "chi phi sua", "sua bao nhieu"],
    answer: faq(repairFaq, "Sửa ổn áp hết bao nhiêu tiền?"),
    links: [{ label: "Sửa chữa ổn áp", href: "/sua-chua-on-ap" }],
    contact: true,
    first: true,
  },
  {
    id: "sua-chua",
    ask: ["sua chua", "sua on ap", "sua may", "nhan sua", "co sua", "bi hong", "bi loi", "chap dien", "chap mach", "khong len dien", "khong ra dien", "khong hoat dong", "khong chay", "nhay at", "nhay aptomat", "keu to", "keu ro", "bao loi", "thay choi than", "may hong", "hong roi"],
    answer:
      "Shop nhận sửa ổn áp LIOA, Standa 1 pha và 3 pha. Bạn ngắt điện vào máy, đừng tự tháo vỏ, rồi gửi ảnh tem máy và video lỗi qua Zalo để được báo giá trước khi sửa.",
    links: [{ label: "Sửa chữa ổn áp", href: "/sua-chua-on-ap" }],
    contact: true,
    first: true,
  },
  {
    id: "do-ben",
    ask: ["co ben khong", "ben khong", "dung duoc bao lau", "tuoi tho", "hay hong", "chat luong"],
    answer:
      "Độ bền phụ thuộc nhiều vào cách chọn và dùng: đủ công suất, đúng dải điện áp vào, đấu đúng, đặt nơi khô thoáng. Chổi than mòn dần theo thời gian và thay được. Bạn cho mình biết thiết bị đang dùng và điện áp lúc yếu nhất để chọn máy không bị quá tải.",
    links: [{ label: "Bảng tính công suất", href: "/chon-cong-suat" }],
    first: true,
  },
  {
    id: "dong-may",
    ask: ["khac nhau", "khac gi", "so sanh", "phan biet", "sh hay dri", "dri hay drii", "sh la gi", "dri la gi", "drii la gi", "dong nao", "cac dong"],
    answer:
      "Các dòng LIOA khác nhau chủ yếu ở điện áp vào máy chịu được:\n- SH: từ 150V, hợp nơi điện khá ổn định.\n- DRI: từ 90V, hợp nơi điện hay tụt giờ cao điểm.\n- DRII: từ 50V, cho cuối nguồn, điện rất yếu.\nMáy 3 pha: SH3 từ 260V, DR3 từ 160V. Nên đo điện áp vào giờ cao điểm rồi chọn.",
    suggestions: ["Điện nhà chỉ còn 130V", "Giá máy DRI 10kVA"],
    first: true,
  },
  {
    id: "so-pha",
    ask: ["1pha hay 3pha", "1pha khac 3pha", "1pha la gi", "3pha la gi", "biet may pha", "nha may pha", "3pha hay 1pha", "1pha va 3pha"],
    answer:
      "Nhà ở thường dùng điện 1 pha 220V. Xưởng, toà nhà có máy chạy điện 380V thì dùng 3 pha. Không chắc, bạn chụp ảnh công tơ hoặc tủ điện gửi Zalo để kỹ thuật viên xem giúp.",
    contact: true,
    first: true,
  },
  {
    id: "dau-ra",
    ask: ["ra 110", "ra 100v", "dau ra", "dien ap ra", "do nhat", "hang nhat", "noi dia", "thiet bi 110", "110v khong", "100v khong", "co 110"],
    answer:
      "Nhiều ổn áp LIOA 1 pha có sẵn đầu ra 220V và 110V. Điện áp ra ghi ở mục thông số trên trang máy; máy nào chưa ghi, hoặc bạn cần 100V, 200V cho đồ nội địa Nhật thì nhắn Zalo để nhân viên kiểm tra đúng máy.",
    first: true,
  },
  {
    id: "day-dong",
    ask: ["day dong", "day nhom", "dong hay nhom", "loi dong", "loi nhom", "ruot dong", "cuon dong"],
    answer:
      "Máy nào web đã xác nhận cuộn dây đồng thì trang máy ghi \"Dây đồng\" ở mục thông số. Máy chưa ghi, bạn nhắn Zalo để nhân viên kiểm tra đúng chiếc đó rồi trả lời.",
    contact: true,
    first: true,
  },
  {
    id: "thanh-toan",
    ask: ["thanh toan", "chuyen khoan", "tien mat", "tra tien", "cod", "dat coc", "quet the"],
    answer: "Bạn trả tiền mặt khi nhận máy hoặc chuyển khoản. Nên đối chiếu tem, số seri và xem đo điện áp ra rồi mới ký nhận, thanh toán.",
    first: true,
  },
  {
    id: "hoa-don",
    ask: ["hoa don", "xuat vat", "co vat", "vat khong", "hoa don do"],
    answer: "Có. Khi đặt hàng trên web, bạn chọn xuất hoá đơn rồi điền tên công ty và mã số thuế. Cần hỏi thêm về thuế, gọi hotline để nhân viên báo rõ.",
    contact: true,
    first: true,
  },
  {
    id: "giam-gia",
    ask: ["giam gia", "bot gia", "bot khong", "bot chut", "co bot", "fix", "khuyen mai", "chiet khau", "ma giam", "gia si", "mua so luong"],
    answer: `Mình không tự giảm giá hay hứa ưu đãi được. Bạn gọi ${site.hotline.display} hoặc để lại số, nhân viên báo mức tốt nhất cho đúng máy bạn chọn.`,
    links: [{ label: `Máy cũ giá rẻ hơn trên ${usedHost}`, href: usedSiteUrl("assistant-giam-gia") }],
    askPhone: true,
    contact: true,
    first: true,
  },
  {
    id: "tra-gop",
    ask: ["tra gop", "tra cham", "mua gop"],
    answer: `Web chưa ghi có bán trả góp nên mình không dám hứa. Bạn gọi ${site.hotline.display} để nhân viên trả lời nhé.`,
    contact: true,
    first: true,
  },
  {
    id: "xac-minh",
    ask: ["hang that", "chinh hang", "hang fake", "hang nhai", "hang gia", "co phai hang", "co phai may moi", "moi 100", "nguyen kien", "nguyen hop", "lua dao", "uy tin", "kiem tra may", "chay thu", "so seri"],
    answer: faq(homeFaq, "Máy bán ở đây có phải hàng mới chính hãng không?"),
    contact: true,
    first: true,
  },
  {
    id: "dat-hang",
    ask: ["dat hang", "cach mua", "mua the nao", "mua sao", "dat may", "chot don", "muon mua may nay", "giu may"],
    answer: `Bạn mở trang máy rồi bấm thêm vào giỏ và đặt hàng, hoặc gọi ${site.hotline.display}. Đơn chỉ được giữ sau khi nhân viên gọi xác nhận.`,
    contact: true,
    askPhone: true,
  },
  {
    id: "o-cam",
    ask: ["o cam", "day cap", "day dien lioa"],
    answer: `Shop có bán ổ cắm, dây cáp LIOA. Web chưa đăng giá từng loại, bạn gọi ${site.hotline.display} hoặc nhắn Zalo loại cần mua để được báo giá.`,
    contact: true,
    first: true,
  },
  {
    id: "dau-noi",
    ask: ["dau noi", "dau day", "lap dat", "cach lap", "lap o dau", "nen dat o dau", "de o dau", "tu lap"],
    answer:
      "Việc đấu ổn áp vào điện nhà nên để thợ điện làm, đấu sai sẽ hỏng máy và không được bảo hành. Đặt máy nơi khô, thoáng, xa nước và không che khe tản nhiệt. Cần shop hỗ trợ lắp, bạn báo trước khi đặt để nhân viên hẹn.",
    contact: true,
    first: true,
  },
  {
    id: "mat-dien",
    ask: ["mat dien", "cup dien", "luu dien", "co pin", "thay ups"],
    answer:
      "Ổn áp không tích điện: mất điện thì máy tắt theo, có điện lại thì máy chạy tiếp. Muốn thiết bị vẫn chạy khi cúp điện thì phải dùng thêm bộ lưu điện (UPS).",
    first: true,
  },
  {
    id: "may-han",
    ask: ["may han"],
    answer: `Máy hàn kéo dòng rất lớn lúc mồi hồ quang nên không tính như đồ gia dụng được. Bạn gửi ảnh tem máy hàn qua Zalo hoặc gọi ${site.hotline.display} để kỹ thuật viên chọn đúng công suất.`,
    contact: true,
    first: true,
  },
  {
    id: "ngoai-troi",
    ask: ["ngoai troi", "troi mua", "dinh nuoc", "am uot", "cho am"],
    answer: "Không nên. Ổn áp cần đặt trong nhà, nơi khô và thoáng, xa nước. Máy hỏng do ngập nước không được bảo hành.",
    first: true,
  },
  {
    // "ồn" bỏ dấu trùng "ổn" nên máy chủ đổi "ồn" thành "tieng on" trước khi khớp
    id: "tieng-on",
    ask: ["tieng on", "tieng u", "keu o o", "chay em khong", "co keu khong"],
    answer:
      "Ổn áp đang chạy có tiếng ù nhẹ và tiếng chổi than di chuyển lúc điện lên xuống là bình thường. Nên đặt chỗ thoáng, xa phòng ngủ. Muốn biết đúng chiếc máy kêu cỡ nào, bạn xin video chạy tải qua Zalo. Máy tự nhiên kêu to khác thường thì nên tắt và gọi kỹ thuật viên.",
    contact: true,
    first: true,
  },
  {
    id: "ton-dien",
    ask: ["ton dien", "hao dien", "tiet kiem dien", "an dien"],
    answer:
      "Ổn áp tự tiêu thụ một ít điện khi đang cắm, kể cả lúc không có tải. Máy chọn đúng công suất thì phần này nhỏ; mua quá to so với nhu cầu sẽ hao hơn. Đi vắng dài ngày nên tắt máy.",
    first: true,
  },
  {
    id: "chon-3-pha",
    ask: ["chon 3pha", "tinh 3pha", "3pha cho xuong", "cho xuong", "nha xuong", "may cnc", "may nen khi"],
    answer: faq(threePhaseFaq, "Chọn công suất ổn áp 3 pha thế nào?"),
    links: [{ label: "Ổn áp 3 pha", href: "/on-ap-3-pha-kho" }],
    contact: true,
    askPhone: true,
  },
  {
    id: "chon-cong-suat",
    ask: ["chon cong suat", "bao nhieu kva", "may kva", "cong suat nao", "cong suat bao nhieu", "chon may nao", "nen mua", "nen dung", "tu van", "loai nao", "cho gia dinh", "ca nha", "cho nha"],
    answer:
      "Bạn kể các thiết bị hay bật cùng lúc, ví dụ \"2 điều hoà 12000, 1 tủ lạnh, 1 bếp từ\", mình tính công suất cho. Nếu biết điện áp lúc yếu nhất là bao nhiêu vôn thì nói luôn để chọn đúng dòng.",
    links: [{ label: "Bảng tính công suất", href: "/chon-cong-suat" }],
    suggestions: ["2 điều hoà, 1 tủ lạnh, 1 bếp từ", "Điện nhà chỉ còn 130V"],
  },
  {
    id: "dien-yeu",
    ask: ["dien yeu", "dien chap chon", "dien khong on dinh", "dien tut", "sut ap", "tut ap", "nong thon", "cuoi nguon"],
    answer: faq(onePhaseFaq, "Điện nông thôn yếu thì chọn máy nào?"),
    suggestions: ["Điện nhà chỉ còn 130V", "Giá máy DRI 10kVA", "Giá máy DRII 10kVA"],
  },
  {
    id: "bang-gia",
    ask: ["bang gia", "bao gia", "gia bao nhieu", "gia the nao", "gia ca", "bao nhieu tien", "gia may", "xin gia", "gia"],
    answer: "Giá tuỳ công suất và dòng máy. Bạn cần máy mấy kVA, điện 1 pha hay 3 pha?",
    links: priceLinks,
    suggestions: ["Giá máy 7,5kVA", "Giá máy 10kVA 1 pha", "Giá máy 30kVA 3 pha"],
  },
];
