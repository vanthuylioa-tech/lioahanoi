import "server-only";

/**
 * Gọi Gemini bản miễn phí cho câu hỏi lạ của khung chat (Interactions API, tài liệu 2026-05-20).
 * Không có khoá, hết lượt hay lỗi đều trả null để khung chat quay về câu soạn sẵn.
 * Bản miễn phí: Google được dùng nội dung gửi lên để cải thiện sản phẩm, nên chỉ gửi chữ đã che thông tin riêng.
 */
const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/interactions";
const MINUTE = 60_000;

/** Model sau chỉ dùng khi model trước quá tải hoặc hết lượt; mỗi model có hạn mức miễn phí riêng */
const models = () => [...new Set([process.env.GEMINI_MODEL || "gemini-3.5-flash-lite", "gemini-3.6-flash"])];

const pausedUntil = new Map<string, number>();
let day = "";
let used = 0;

export interface AiAnswer {
  onTopic: boolean;
  answer: string;
}

function takeTurn() {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) {
    day = today;
    used = 0;
  }
  if (used >= (Number(process.env.GEMINI_DAILY_LIMIT) || 200)) return false;
  used += 1;
  return true;
}

/** Hết lượt trong ngày hoặc khoá hỏng thì nghỉ lâu, quá nhịp nghỉ một phút, Google quá tải chỉ nghỉ vài giây */
function pauseFor(status: number, code: string) {
  if (code === "quota_exceeded" || [401, 402, 403, 404].includes(status)) return 60 * MINUTE;
  if (status === 429) return MINUTE;
  return status >= 500 ? 5_000 : 0;
}

export async function askGemini(system: string, input: string): Promise<AiAnswer | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  for (const model of models()) {
    if (Date.now() < (pausedUntil.get(model) ?? 0)) continue;
    if (!takeTurn()) return null;
    const answer = await callModel(key, model, system, input);
    if (answer) return answer;
  }
  return null;
}

async function callModel(key: string, model: string, system: string, input: string): Promise<AiAnswer | null> {
  try {
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key, "Api-Revision": "2026-05-20" },
      body: JSON.stringify({
        model,
        system_instruction: system,
        input,
        store: false,
        generation_config: { thinking_level: "low", max_output_tokens: 2000 },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: { on_topic: { type: "boolean" }, answer: { type: "string" } },
            required: ["on_topic", "answer"],
          },
        },
      }),
      signal: AbortSignal.timeout(9_000),
    });
    const json = await response.json().catch(() => null);
    if (!response.ok) {
      const code = String(json?.error?.code ?? "");
      console.error("Gemini từ chối", model, response.status, code);
      pausedUntil.set(model, Date.now() + pauseFor(response.status, code));
      return null;
    }
    const steps: { type: string; content?: { type: string; text?: string }[] }[] = json?.steps ?? [];
    const text = steps
      .filter((s) => s.type === "model_output")
      .flatMap((s) => s.content ?? [])
      .filter((c) => c.type === "text")
      .map((c) => c.text ?? "")
      .join("");
    const parsed = JSON.parse(text);
    if (json.status !== "completed" || typeof parsed.on_topic !== "boolean" || typeof parsed.answer !== "string") return null;
    return { onTopic: parsed.on_topic, answer: parsed.answer.trim() };
  } catch (error) {
    console.error("Không gọi được Gemini", error instanceof Error ? error.message : error);
    return null;
  }
}

/** Chỉ dùng trong test */
export function resetGemini() {
  pausedUntil.clear();
  day = "";
  used = 0;
}
