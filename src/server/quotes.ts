import "server-only";
import { randomUUID } from "node:crypto";
import { after } from "next/server";
import type { QuoteRequest } from "@/lib/types";
import { notifyStaff, quoteMessage } from "./notify";
import { db } from "./repositories";

/** Lưu yêu cầu gọi lại, báo giá rồi báo nhân viên (Telegram, email) sau khi đã trả lời khách. Lưu lỗi thì ném ra. */
export async function saveQuote(quote: Pick<QuoteRequest, "kind" | "phone"> & Partial<QuoteRequest>) {
  const record: QuoteRequest = {
    name: null,
    phase: null,
    capacity: null,
    province: null,
    productSku: null,
    note: null,
    source: null,
    ...quote,
    id: randomUUID(),
    createdAt: new Date().toISOString(),
  };
  await db.quotes.create(record);
  after(() => notifyStaff(quoteMessage(record)));
  return record.id;
}
