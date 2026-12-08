"use server";

import { eq } from "drizzle-orm";
import { Resend } from "resend";

import { db } from "@/db";
import {
  type DemoRequestInput,
  demoRequestInsertSchema,
  demoRequests,
} from "@/db/schema";

/** Public on purpose: visitors who request a demo account are not signed in. */
export async function requestDemoAccount(input: DemoRequestInput) {
  const data = demoRequestInsertSchema.parse(input);
  const message = data.message || null;

  const to = process.env.DEMO_REQUEST_TO;
  const apiKey = process.env.RESEND_API_KEY;
  if (!to || !apiKey) throw new Error("Demo requests are not configured");

  const [request] = await db
    .insert(demoRequests)
    .values({ ...data, message })
    .returning();

  const roleLabel = data.role === "recruiter" ? "Recruiter" : "Other";
  const { error } = await new Resend(apiKey).emails.send({
    from: process.env.DEMO_REQUEST_FROM ?? "Crewmate <onboarding@resend.dev>",
    to,
    replyTo: data.email,
    subject: `Crewmate demo account request from ${data.name.replace(/[\r\n]+/g, " ")}`,
    text: [
      `${data.name} (${data.email}) requested a demo account.`,
      "",
      `Role: ${roleLabel}`,
      `Message: ${message ?? "(none)"}`,
    ].join("\n"),
  });

  if (error) {
    // Nobody was notified, so don't keep a request the owner never saw.
    await db.delete(demoRequests).where(eq(demoRequests.id, request.id));
    throw new Error("Could not send the request");
  }

  return { id: request.id };
}
