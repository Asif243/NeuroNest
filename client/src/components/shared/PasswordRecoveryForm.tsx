import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link } from "react-router-dom";
import { CheckCircle2, KeyRound, Lock, Mail, ShieldCheck } from "lucide-react";
import { forgotPassword, resetPassword } from "@/features/auth/api";
import { getApiErrorMessage } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const schema = z.object({
  code: z.string().regex(/^\d{6}$/, "Enter the six-digit OTP from your email"),
  password: z.string().min(8, "Password must be at least 8 characters").regex(/\d/, "Include at least one number"),
  confirmPassword: z.string(),
  authenticatorCode: z.string().optional(),
}).refine((values) => values.password === values.confirmPassword, { path: ["confirmPassword"], message: "Passwords do not match" });
type Values = z.infer<typeof schema>;

export function PasswordRecoveryForm({ token, email, loginPath = "/login", onChangeEmail }: { token: string; email?: string; loginPath?: string; onChangeEmail?: () => void }) {
  const [challenge, setChallenge] = useState(token);
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldownUntil, setCooldownUntil] = useState(() => email ? Date.now() + 60000 : 0);
  const [now, setNow] = useState(Date.now());
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [success, setSuccess] = useState(false);
  const clearSession = useAuthStore((state) => state.clearSession);
  const { register, handleSubmit, setValue, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { code: "", password: "", confirmPassword: "", authenticatorCode: "" } });
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(timer); }, []);
  const seconds = Math.max(0, Math.ceil((cooldownUntil - now) / 1000));
  const resend = async () => {
    if (!email || resending || seconds) return;
    setResending(true); setError(""); setNotice("");
    try {
      const result = await forgotPassword(email);
      setChallenge(result.data.challenge); setValue("code", ""); setCooldownUntil(Date.now() + 60000); setNow(Date.now());
      setNotice("If this email belongs to a password account, a fresh OTP has been sent. Use the newest email; the previous OTP no longer works.");
    } catch (error) { setError(getApiErrorMessage(error, "Could not resend the OTP. Please try again.")); }
    finally { setResending(false); }
  };
  if (success) return <div className="space-y-4 text-center"><div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-primary/15 text-primary-text"><CheckCircle2 className="h-7 w-7" /></div><h1 className="font-serif text-2xl font-medium">Password reset successfully</h1><p className="text-sm text-muted-foreground">Your OTP was verified and your new password is saved. Sign in again to continue.</p><Button asChild className="w-full"><Link to={loginPath}>Back to login</Link></Button></div>;
  return <div className="space-y-5">
    <div className="flex items-center gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary-text"><ShieldCheck className="h-6 w-6" /></span><div><h1 className="font-serif text-2xl font-medium">Verify OTP & reset password</h1><p className="mt-1 text-xs text-muted-foreground">Step 2 of 2: confirm your email and choose a new password.</p></div></div>
    <div className="rounded-xl border border-primary/25 bg-primary/5 p-4 text-sm"><p className="flex items-center gap-2 font-medium"><Mail className="h-4 w-4 shrink-0" />Check your email</p><p className="mt-2 break-words text-muted-foreground">{email ? `If ${email} belongs to a password account, an OTP has been sent there.` : "Enter the six-digit OTP included in your password recovery email."} Check your inbox and spam folder. The OTP expires in 10 minutes and allows five attempts.</p></div>
    {error && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-danger-foreground">{error}</p>}
    {notice && <p role="status" className="rounded-lg bg-primary/10 p-3 text-sm">{notice}</p>}
    <form className="space-y-4" onSubmit={handleSubmit(async (values) => {
      if (busy || resending) return;
      setBusy(true); setError(""); setNotice("");
      try { await resetPassword(challenge, values.password, values.code, values.authenticatorCode?.trim()); clearSession(); setSuccess(true); }
      catch (error) { setError(getApiErrorMessage(error, "Could not verify the OTP. Check the code or request a new one.")); }
      finally { setBusy(false); }
    })}>
      <div className="space-y-2"><Label htmlFor="recovery-otp">Six-digit email OTP</Label><Input id="recovery-otp" type="text" inputMode="numeric" autoComplete="one-time-code" placeholder="000000" maxLength={6} autoFocus aria-invalid={Boolean(errors.code)} aria-describedby={errors.code ? "recovery-otp-error" : undefined} className="h-14 text-center font-mono text-2xl tracking-[0.5em]" {...register("code")} />{errors.code && <p id="recovery-otp-error" role="alert" className="text-xs text-danger-foreground">{errors.code.message}</p>}</div>
      <div className="space-y-2"><Label htmlFor="recovery-password">New password</Label><div className="relative"><Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input id="recovery-password" type="password" autoComplete="new-password" placeholder="At least 8 characters and one number" className="pl-10" {...register("password")} /></div>{errors.password && <p role="alert" className="text-xs text-danger-foreground">{errors.password.message}</p>}</div>
      <div className="space-y-2"><Label htmlFor="recovery-confirm">Confirm new password</Label><Input id="recovery-confirm" type="password" autoComplete="new-password" {...register("confirmPassword")} />{errors.confirmPassword && <p role="alert" className="text-xs text-danger-foreground">{errors.confirmPassword.message}</p>}</div>
      <details className="rounded-lg border p-3"><summary className="cursor-pointer text-sm font-medium">I enabled authenticator protection</summary><div className="mt-3 space-y-2"><Label htmlFor="recovery-authenticator">Authenticator or backup code</Label><Input id="recovery-authenticator" autoComplete="off" maxLength={32} {...register("authenticatorCode")} /><p className="text-xs text-muted-foreground">Required only if you enabled two-factor password recovery in Settings.</p></div></details>
      <Button type="submit" className="w-full" disabled={busy || resending}><KeyRound className="h-4 w-4" />{busy ? "Verifying OTP..." : "Verify OTP & reset password"}</Button>
    </form>
    <div className="space-y-3 border-t pt-4 text-center">{email ? <Button type="button" variant="outline" className="w-full" onClick={() => void resend()} disabled={busy || resending || seconds > 0}>{resending ? "Sending new OTP..." : seconds > 0 ? `Resend OTP in ${seconds}s` : "Resend OTP"}</Button> : <Button asChild variant="outline" className="w-full"><Link to="/forgot-password">Request a new OTP</Link></Button>}{onChangeEmail && <button type="button" className="block w-full text-sm text-primary-text hover:underline" disabled={busy || resending} onClick={onChangeEmail}>Use a different email</button>}<Link to={loginPath} className="inline-block text-sm text-muted-foreground hover:underline">Back to login</Link></div>
  </div>;
}
