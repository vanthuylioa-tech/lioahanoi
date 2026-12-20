import { site } from "@/content/site";
import { chatSchema } from "@/lib/schemas";
import { answerChat } from "@/server/assistant";
import { fail, isRateLimited, ok, parseBody } from "@/server/http";
import { saveQuote } from "@/server/quotes";

/**
 * POST /api/chat — trợ lý tư vấn, chỉ trả lời về LIOA. Nội dung chat không được lưu lại,
 * trừ khi khách gõ số điện thoại hoặc Zalo: lưu vào Báo giá và báo nhân viên qua Telegram.
 */
export async function POST(request: Request) {
  if (isRateLimited(request, "chat", 40)) {
    return fail(429, `Bạn hỏi hơi nhanh. Đợi ít phút hoặc gọi ${site.hotline.display} nhé.`);
  }
  const { data, response } = await parseBody(request, chatSchema);
  if (response) return response;
  try {
    return ok(
      await answerChat(data.messages, data.productSlug, {
        // Mỗi người tối đa 10 câu AI trong 10 phút để không ai dùng hết lượt miễn phí của cả web
        allowAi: () => !isRateLimited(request, "chat-ai", 10),
        // Cùng hạn mức với form báo giá để không ai làm ngập nhóm Telegram
        saveLead: async (lead) => {
          if (isRateLimited(request, "quotes")) return false;
          await saveQuote({ ...lead, source: data.source });
          return true;
        },
      }),
    );
  } catch (error) {
    console.error("Trợ lý tư vấn lỗi", error);
    return fail(500, `Mình đang trục trặc. Bạn gọi ${site.hotline.display} hoặc nhắn Zalo giúp nhé.`);
  }
}
