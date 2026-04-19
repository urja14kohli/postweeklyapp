import { useState, useRef, useEffect } from "react";
import { useNavigate, useLocation, Navigate } from "react-router-dom";
import { Loader2, ArrowLeft } from "lucide-react";
import { verifyOtp, sendOtp } from "@/lib/auth-client";
import { toast } from "sonner";

const BRAND = "#FF6B4A";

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

  const isComplete = otp.join("").length === 6;

  return (
    <div className="flex min-h-screen items-center justify-center bg-white">
      <div className="w-full max-w-sm px-6">
        <div className="flex flex-col items-center">
          <div className="flex items-center gap-2.5 mb-8">
            <img src="/postweekly-logo.png" alt="postweekly" className="h-9 w-9 rounded-lg" />
            <span className="text-lg font-semibold tracking-tight" style={{ color: BRAND }}>postweekly</span>
          </div>

          <h1 className="text-2xl font-bold text-gray-900">
            Check your email
          </h1>
          <p className="text-center text-[14px] text-gray-500 mt-2">
            We sent a 6-digit code to{" "}
            <span className="font-medium text-gray-900">{email}</span>
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-8">
          <div className="flex justify-center gap-2.5" onPaste={handlePaste}>
            {otp.map((digit, i) => (
              <input
                key={i}
                ref={(el) => { inputRefs.current[i] = el; }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleChange(i, e.target.value)}
                onKeyDown={(e) => handleKeyDown(i, e)}
                className="h-12 w-11 rounded-lg border text-center text-lg font-semibold text-gray-900 outline-none transition-all"
                style={{
                  borderColor: digit ? BRAND : "#E5E7EB",
                  boxShadow: digit ? `0 0 0 2px rgba(255,107,74,0.12)` : "none",
                  background: "#FAFAFA",
                }}
                onFocus={(e) => {
                  e.currentTarget.style.borderColor = BRAND;
                  e.currentTarget.style.boxShadow = "0 0 0 2px rgba(255,107,74,0.16)";
                }}
                onBlur={(e) => {
                  if (!digit) {
                    e.currentTarget.style.borderColor = "#E5E7EB";
                    e.currentTarget.style.boxShadow = "none";
                  }
                }}
              />
            ))}
          </div>

          <button
            type="submit"
            disabled={loading || !isComplete}
            className="w-full flex items-center justify-center gap-2 text-[14px] font-semibold text-white transition-all duration-150 mt-6 disabled:opacity-40 disabled:cursor-not-allowed"
            style={{
              background: BRAND,
              borderRadius: "100px",
              paddingTop: "11px",
              paddingBottom: "11px",
            }}
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Verify Code"}
          </button>
        </form>

        <div className="flex flex-col items-center gap-3 mt-8">
          <button
            onClick={handleResend}
            className="text-[13px] text-gray-400 hover:text-gray-600 transition-colors"
          >
            Didn't receive a code? <span style={{ color: BRAND }} className="font-medium">Resend</span>
          </button>
          <button
            onClick={() => navigate("/login")}
            className="flex items-center gap-1 text-[13px] text-gray-400 hover:text-gray-600 transition-colors"
          >
            <ArrowLeft className="h-3 w-3" /> Back to login
          </button>
        </div>
      </div>
    </div>
  );
}
