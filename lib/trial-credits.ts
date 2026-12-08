import { and, eq, gt, isNull, lt, or, sql } from "drizzle-orm";

import { db } from "@/db";
import { chats, trials } from "@/db/schema";

// Database-only on purpose: the chat agent runs on Trigger.dev, which has no Clerk.

export type TrialRow = typeof trials.$inferSelect;

export type TrialStatus =
  | { limited: false }
  | {
      limited: true;
      active: boolean;
      creditsLeft: number;
      endsAt: Date;
      reason?: "expired" | "no-credits";
    };

export function trialStatus(row: TrialRow): TrialStatus {
  if (row.credits === null || row.endsAt === null) return { limited: false };
  const creditsLeft = Math.max(0, row.credits - row.creditsUsed);
  const expired = row.endsAt <= new Date();
  return {
    limited: true,
    active: !expired && creditsLeft > 0,
    creditsLeft,
    endsAt: row.endsAt,
    reason: expired ? "expired" : creditsLeft === 0 ? "no-credits" : undefined,
  };
}

/** Spends one credit for the owner of a chat; throws when the trial is over. One credit per message. */
export async function spendCredit(chatId: string) {
  const [chat] = await db
    .select({ userId: chats.userId })
    .from(chats)
    .where(eq(chats.id, chatId));
  if (!chat) throw new Error("Chat not found.");

  const [row] = await db.select().from(trials).where(eq(trials.userId, chat.userId));
  if (!row) throw new Error("Your account is not ready yet. Reload the page and try again.");
  if (row.credits === null || row.endsAt === null) return;

  // Atomic, so concurrent messages cannot overspend.
  const [spent] = await db
    .update(trials)
    .set({ creditsUsed: sql`${trials.creditsUsed} + 1` })
    .where(
      and(
        eq(trials.userId, chat.userId),
        lt(trials.creditsUsed, row.credits),
        gt(trials.endsAt, new Date()),
      ),
    )
    .returning({ id: trials.userId });
  if (!spent) throw new Error("Your demo trial has ended.");
}
