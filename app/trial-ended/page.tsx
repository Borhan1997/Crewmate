import { SignOutButton } from "@clerk/nextjs";
import { redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import { getTrialStatus } from "@/lib/trial";

export default async function Page() {
  const status = await getTrialStatus();
  if (!status.limited || status.active) redirect("/home");

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 px-4 text-center">
      <h1 className="text-3xl font-medium tracking-tight">Your demo has ended</h1>
      <p className="max-w-sm text-base text-muted-foreground">
        {status.reason === "expired"
          ? "Your one-week trial is over."
          : "You've used all your trial messages."}{" "}
        Thanks for trying Crewmate.
      </p>
      <SignOutButton redirectUrl="/">
        <Button size="lg">Sign out</Button>
      </SignOutButton>
    </main>
  );
}
