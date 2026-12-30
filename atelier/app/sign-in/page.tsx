import { redirect } from "next/navigation";
import { ActionForm } from "@/components/forms";
import { signIn } from "@/lib/actions/session";
import { authConfigured, isSignedIn } from "@/lib/auth";
import { env, MIN_PASSPHRASE } from "@/lib/env";

export const metadata = { title: "Sign in" };
export default async function SignIn() {
  if (await isSignedIn()) redirect("/");
  return (
    <main className="stack wide" style={{ minHeight: "80dvh", alignContent: "center", margin: "0 auto", maxWidth: "26rem" }}>
      <h1>Polyglot Atelier</h1>
      {authConfigured() ? (
        <ActionForm action={signIn} submit="Enter" reset={false}>
          <label className="field"><span>Passphrase</span><input name="passphrase" type="password" autoComplete="current-password" required autoFocus /></label>
        </ActionForm>
      ) : (
        <div className="stack notice"><h2>One step before the first visit</h2>
          {env.passphraseTooShort()
            ? <p>The passphrase in <code>ATELIER_PASSPHRASE</code> is too short, so the atelier stays closed. Give it at least {MIN_PASSPHRASE} characters, then deploy again.</p>
            : <p>No passphrase has been set, so the atelier stays closed. On a hosted copy, add <code>ATELIER_PASSPHRASE</code> to the environment variables and deploy again. On your own computer, run <code>npm run setup</code> and restart.</p>}</div>
      )}
    </main>
  );
}
