import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Mail, ShieldCheck } from "lucide-react";
import { forgotPassword } from "@/features/auth/api";
import { getApiErrorMessage } from "@/lib/api";
import { PasswordRecoveryForm } from "@/components/shared/PasswordRecoveryForm";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ForgotPasswordPage() {
  const location = useLocation();
  const state = location.state as { email?: string; returnTo?: string } | null;
  const loginPath = state?.returnTo === "/admin/login" ? "/admin/login" : "/login";
  const [email, setEmail] = useState(state?.email || "");
  const [sentEmail, setSentEmail] = useState("");
  const [challenge, setChallenge] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  if (challenge) return <PasswordRecoveryForm key={challenge} token={challenge} email={sentEmail} loginPath={loginPath} onChangeEmail={() => { setChallenge(""); setError(""); }} />;
  return <div className="space-y-5">
    <div className="flex items-center gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary-text"><ShieldCheck className="h-6 w-6" /></span><div><h1 className="font-serif text-2xl font-medium">Forgot password?</h1><p className="mt-1 text-xs text-muted-foreground">Reset your password with an email OTP.</p></div></div>
    <ol className="grid grid-cols-2 gap-2 text-xs" aria-label="Password recovery steps"><li aria-current="step" className="rounded-lg bg-primary/15 p-3 font-medium text-primary-text">1. Request email OTP</li><li className="rounded-lg bg-muted p-3 text-muted-foreground">2. Verify & reset</li></ol>
    <p className="text-sm text-muted-foreground">Enter the email you registered with. We'll send a six-digit OTP so you can securely set a new password.</p>
    {error && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-danger-foreground">{error}</p>}
    <form className="space-y-4" onSubmit={async (event) => {
      event.preventDefault(); if (pending) return; setPending(true); setError("");
      const address = email.trim();
      try { const result = await forgotPassword(address); setSentEmail(address); setChallenge(result.data.challenge); }
      catch (error) { setError(getApiErrorMessage(error, "Could not send the OTP. Please try again.")); }
      finally { setPending(false); }
    }}>
      <div className="space-y-2"><Label htmlFor="recovery-email">Registered email address</Label><div className="relative"><Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input id="recovery-email" type="email" required autoComplete="email" autoFocus placeholder="you@example.com" className="pl-10" value={email} onChange={(event) => setEmail(event.target.value)} disabled={pending} /></div></div>
      <Button type="submit" className="w-full" disabled={pending}><Mail className="h-4 w-4" />{pending ? "Sending OTP..." : "Send email OTP"}</Button>
    </form>
    <p className="text-xs leading-5 text-muted-foreground">For accounts created with Google, use Continue with Google on the login page.</p>
    <Link to={loginPath} className="inline-block text-sm text-primary-text hover:underline">Back to login</Link>
  </div>;
}
