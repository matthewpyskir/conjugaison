import type { ReactNode } from "react";
import { Nav } from "@/components/nav";
import { TimezoneProbe } from "@/components/forms";
import { rememberTimezone } from "@/lib/actions/study";
import { authedDb } from "@/lib/auth";
import { getSettings } from "@/lib/data/core";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const settings = await getSettings(await authedDb());
  return (
    <div className="shell">
      <a href="#content" className="skip">Skip to content</a>
      <Nav />
      <main id="content">{children}</main>
      {!settings.timezone && <TimezoneProbe save={rememberTimezone} />}
    </div>
  );
}
