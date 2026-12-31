import Link from "next/link";
import { auth, signOut } from "@/auth";
import { emailSignIn, googleSignIn } from "./sign-in-actions";

export default async function Home({ searchParams }: { searchParams: Promise<{ error?: string | string[] }> }) {
  const session = await auth();
  // Set by emailSignIn when the per-IP sign-in limit is passed (review finding S1).
  // "signin-unavailable" is set when the limiter itself could not be reached.
  const { error } = await searchParams;
  const signInError =
    error === "too-many" ? "Too many sign-in attempts. Try again later."
    : error === "signin-unavailable" ? "Email sign-in is unavailable right now. Try again later."
    : null;
  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-4 p-8">
      <h1 className="text-3xl font-bold">AI Use-Case Studio</h1>
      <p className="max-w-md text-center text-sm opacity-80">
        From raw idea to a defensible build / refine / park decision — with the
        architecture, workflow, data plan and test plan to back it.
      </p>
      {session?.user ? (
        <>
          <Link href="/studio" className="underline">Open your studio →</Link>
          <form action={async () => { "use server"; await signOut({ redirectTo: "/" }); }}>
            <button className="border px-4 py-2" type="submit">Sign out</button>
          </form>
        </>
      ) : (
        <>
          <Link href="/demo" className="px-4 py-2 font-semibold text-white" style={{ background: "#1D46C8" }}>See the demo, no sign-in</Link>
          <form action={googleSignIn}>
            <button className="border px-4 py-2" type="submit">Sign in with Google</button>
          </form>
          <form action={emailSignIn} className="flex flex-col items-center gap-2">
            <input
              type="email"
              name="email"
              required
              placeholder="you@example.com"
              className="border px-3 py-2 text-sm"
            />
            <button className="border px-4 py-2" type="submit">Sign in with email</button>
          </form>
          {signInError && (
            <p role="alert" className="max-w-md text-center text-sm font-semibold" style={{ color: "#A63A2B" }}>
              {signInError}
            </p>
          )}
        </>
      )}
    </main>
  );
}
