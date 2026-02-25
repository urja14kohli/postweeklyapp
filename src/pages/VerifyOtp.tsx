import { useState, useRef, useEffect } from "react";
import { useNavigate, useLocation, Navigate } from "react-router-dom";
import { Loader2, ArrowLeft } from "lucide-react";
import { Input } from "@/components/ui/input";
import { verifyOtp, sendOtp } from "@/lib/auth-client";
import { toast } from "sonner";

export default function VerifyOtp() {
  const location = useLocation();
  const navigate = useNavigate();
  const email = (location.state as any)?.email;
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  if (!email) return <Navigate to="/login" replace />;

  function handleChange(index: number, value: string) {
    if (value.length > 1) value = value.slice(-1);
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handleKeyDown(index: number, e: React.KeyboardEvent) {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  }

  function handlePaste(e: React.ClipboardEvent) {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").slice(0, 6);
    const newOtp = [...otp];
    pasted.split("").forEach((char, i) => {
      if (i < 6) newOtp[i] = char;
    });
    setOtp(newOtp);
    inputRefs.current[Math.min(pasted.length, 5)]?.focus();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const code = otp.join("");
    if (code.length !== 6) return;

    setLoading(true);
    try {
      await verifyOtp(email, code);
      window.location.href = "/dashboard";
    } catch (err: any) {
      toast.error(err.message || "Invalid code");
      setOtp(["", "", "", "", "", ""]);
      inputRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    try {
      await sendOtp(email);
      toast.success("New code sent!");
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-white">
      <div className="w-full max-w-sm space-y-8 px-4">
        <div className="flex flex-col items-center space-y-3">
          <div className="flex items-center gap-2.5 mb-2">
            <img
              src="/postweekly app logo zoomed.png"
              alt="PostWeekly"
              className="h-9 w-9 rounded-lg"
            />
            <span className="text-[17px] font-bold text-gray-900 tracking-tight">PostWeekly</span>
          </div>
          <h1 className="text-[26px] font-bold text-gray-900">
            Check your email
          </h1>
          <p className="text-center text-sm text-gray-500">
            We sent a 6-digit code to{" "}
            <span className="font-medium text-gray-900">{email}</span>
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="flex justify-center gap-2" onPaste={handlePaste}>
            {otp.map((digit, i) => (
              <Input
                key={i}
                ref={(el) => { inputRefs.current[i] = el; }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleChange(i, e.target.value)}
                onKeyDown={(e) => handleKeyDown(i, e)}
                className="h-12 w-12 text-center text-lg font-semibold"
              />
            ))}
          </div>

          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 rounded-lg px-4 py-3 text-[14px] font-semibold bg-blue-600 text-white hover:bg-blue-700 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed transition-all duration-200"
            disabled={loading || otp.join("").length !== 6}
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              "Verify Code"
            )}
          </button>
        </form>

        <div className="flex flex-col items-center gap-3">
          <button
            onClick={handleResend}
            className="text-sm text-gray-400 hover:text-gray-700 transition-colors"
          >
            Didn't receive a code? <span className="text-blue-600 font-medium">Resend</span>
          </button>
          <button
            onClick={() => navigate("/login")}
            className="flex items-center gap-1 text-sm text-gray-400 hover:text-gray-700 transition-colors"
          >
            <ArrowLeft className="h-3 w-3" /> Back to login
          </button>
        </div>
      </div>
    </div>
  );
}
