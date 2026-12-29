import { Link, useParams } from "react-router-dom";
import { PasswordRecoveryForm } from "@/components/shared/PasswordRecoveryForm";
export function ResetPasswordPage() {
  const { token } = useParams<{ token: string }>();
  if (!token) return <div><p>This recovery link is incomplete.</p><Link to="/forgot-password" className="text-primary-text">Request a new email OTP</Link></div>;
  return <PasswordRecoveryForm token={token} />;
}
