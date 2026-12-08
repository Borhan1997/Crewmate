import { redirect } from "next/navigation";

// Sign-up is closed: accounts are issued on request from the sign-in page.
export default function Page() {
  redirect("/sign-in");
}
