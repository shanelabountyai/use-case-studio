import type { Metadata } from "next";
import { DemoApp } from "./DemoApp";

export const metadata: Metadata = {
  title: "Demo · AI Use-Case Studio",
  description: "Follow one AI idea from a messy request to a go/no-go call, a delivery plan and an adoption plan. No sign-in.",
};

/* Public and static: no session, no database, no model call. Everything runs
   in the browser on made-up data, and nothing typed here is stored or sent. */
export default function DemoPage() {
  return <DemoApp />;
}
