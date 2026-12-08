import "server-only";

import { auth, clerkClient } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";

import { db } from "@/db";
import { trials } from "@/db/schema";
import { type TrialStatus, trialStatus } from "@/lib/trial-credits";

/**
 * Everyone gets a trial (TRIAL_DAYS days / TRIAL_CREDITS messages, default 7 / 20),
 * counted from first use, except emails listed in UNLIMITED_EMAILS. A user's
 * Clerk `publicMetadata.trial = { days, credits }` overrides the default.
 */
async function ensureTrial(userId: string) {
  const [existing] = await db.select().from(trials).where(eq(trials.userId, userId));
  if (existing) return existing;

  const user = await (await clerkClient()).users.getUser(userId);
  const unlimited = (process.env.UNLIMITED_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  const isUnlimited = user.emailAddresses.some(
    (e) => e.verification?.status === "verified" && unlimited.includes(e.emailAddress.toLowerCase()),
  );

  const meta = user.publicMetadata.trial as { days?: number; credits?: number } | undefined;
  const days = meta?.days ?? Number(process.env.TRIAL_DAYS ?? 7);
  const credits = meta?.credits ?? Number(process.env.TRIAL_CREDITS ?? 20);

  await db
    .insert(trials)
    .values({
      userId,
      credits: isUnlimited ? null : credits,
      endsAt: isUnlimited ? null : new Date(Date.now() + days * 86_400_000),
    })
    .onConflictDoNothing();
  const [row] = await db.select().from(trials).where(eq(trials.userId, userId));
  return row;
}

export async function getTrialStatus(): Promise<TrialStatus> {
  const { isAuthenticated, userId } = await auth();
  if (!isAuthenticated) throw new Error("Unauthorized");
  return trialStatus(await ensureTrial(userId));
}

/** Throws when the signed-in user's trial is over. For server actions. */
export async function assertTrialActive() {
  const status = await getTrialStatus();
  if (status.limited && !status.active) throw new Error("Your demo trial has ended.");
}

/** Sends a user whose trial is over to the trial-ended page. For layouts. */
export async function requireActiveTrial() {
  const status = await getTrialStatus();
  if (status.limited && !status.active) redirect("/trial-ended");
}
