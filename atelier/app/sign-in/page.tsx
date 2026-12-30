import { redirect } from "next/navigation";
import { ActionForm } from "@/components/forms";
import { signIn } from "@/lib/actions/session";
import { authConfigured, isSignedIn } from "@/lib/auth";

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
          <p>No passphrase has been set, so the atelier stays closed. In the project folder, run <code>npm run setup</code>, then restart the application. On a hosted copy, add the two <code>ATELIER_</code> values described in the README.</p></div>
      )}
    </main>
  );
}
