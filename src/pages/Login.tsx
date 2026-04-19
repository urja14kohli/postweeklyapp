import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { sendOtp } from "@/lib/auth-client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const BRAND = "#FF6B4A";

function IGCard({
  image, brand, handle, caption, likes, avatarLogo, avatarLetter, avatarBg, style,
}: {
  image: string; brand: string; handle: string; caption: string;
  likes: string;
  avatarLogo?: string;
  avatarLetter?: string; avatarBg?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div
      className="absolute bg-white rounded-2xl overflow-hidden"
      style={{
        width: "220px",
        border: "1px solid #E5E7EB",
        boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
        ...style,
      }}
    >
      <div className="flex items-center gap-2 px-3 py-2.5">
        <div
          className="h-7 w-7 rounded-full flex items-center justify-center overflow-hidden flex-shrink-0 bg-gray-100"
          style={avatarLogo ? undefined : { background: avatarBg ?? "#E5E7EB" }}
        >
          {avatarLogo ? (
            <img src={avatarLogo} alt={brand} className="w-full h-full object-cover" />
          ) : (
            <span className="text-white text-[11px] font-bold">{avatarLetter}</span>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-semibold text-gray-900 truncate leading-none">{brand}</p>
          <p className="text-[10px] text-gray-400 truncate leading-none mt-0.5">{handle}</p>
        </div>
        <div className="flex flex-col gap-[3px]">
          {[0, 1, 2].map(i => <div key={i} className="h-[3px] w-[3px] rounded-full bg-gray-300" />)}
        </div>
      </div>
      <img src={image} alt={brand} className="w-full object-cover" style={{ height: "170px" }} draggable={false} />
      <div className="px-3 pt-2 pb-3">
        <div className="flex items-center gap-1.5 mb-1">
          <span className="text-sm leading-none">❤️</span>
          <span className="text-[11px] font-semibold text-gray-800">{likes} likes</span>
        </div>
        <p className="text-[10px] text-gray-500 leading-relaxed line-clamp-2">{caption}</p>
      </div>
    </div>
  );
}

function FloatEmoji({ emoji, style }: { emoji: string; style?: React.CSSProperties }) {
  return (
    <div
      className="absolute z-20 h-9 w-9 rounded-full flex items-center justify-center text-lg select-none"
      style={{
        background: "#FFFFFF",
        border: "1px solid rgba(255, 107, 74, 0.28)",
        boxShadow: "0 4px 12px rgba(0,0,0,0.06)",
        ...style,
      }}
    >
      {emoji}
    </div>
  );
}

export default function Login() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    try {
      await sendOtp(email);
      navigate("/verify-otp", { state: { email } });
    } catch (err: any) {
      toast.error(err.message || "Failed to send verification code");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-white">

      {/* ══════════════════════════════════
          LEFT — exactly 50% width, full height
      ══════════════════════════════════ */}
      <div className="hidden lg:flex flex-col w-1/2 min-h-screen py-14 px-16 xl:px-20">


        {/* MIDDLE: collage first, then headline */}
        <div className="flex-1 flex flex-col justify-center">

          {/* Collage — bigger and first */}
          <div className="relative" style={{ height: "460px" }}>
            <IGCard
              image="/skincare.png"
              brand="Aurum Botanics"
              handle="@aurumbotanics"
              caption="Golden Hour Glow. Our new Radiance Serum. ✨ #luxuryskincare"
              likes="1,000"
              avatarLogo="/logo-aurum-botanics.png"
              style={{ top: "0px", left: "0px", transform: "rotate(-5deg)", zIndex: 1 }}
            />
            <IGCard
              image="/jewelry.png"
              brand="Luna Jewels"
              handle="@luna.jewels"
              caption="Our delicate gold layers. Worn together or alone. ✨ #minimaljewelry"
              likes="3,491"
              avatarLogo="/logo-luna-jewels.png"
              style={{ top: "60px", left: "150px", transform: "rotate(2.5deg)", zIndex: 2 }}
            />
            <IGCard
              image="/candle.png"
              brand="LumenBloom Co."
              handle="@lumenbloomco"
              caption="New scent, same cozy vibes. Wildflower & Honey candle. 🕯️"
              likes="3,136"
              avatarLogo="/logo-lumenbloom.png"
              style={{ top: "140px", left: "310px", transform: "rotate(-2deg)", zIndex: 3 }}
            />
            {/* Brand heart reaction — top right */}
            <div style={{
              position: "absolute",
              top: "6px",
              left: "360px",
              zIndex: 10,
              width: "40px",
              height: "40px",
              borderRadius: "50%",
              background: BRAND,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 2px 8px rgba(255,107,74,0.40)",
              transform: "rotate(12deg)",
            }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="white">
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
              </svg>
            </div>
            {/* Second smaller heart — bottom left area */}
            <div style={{
              position: "absolute",
              top: "330px",
              left: "130px",
              zIndex: 10,
              width: "30px",
              height: "30px",
              borderRadius: "50%",
              background: BRAND,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 2px 6px rgba(255,107,74,0.35)",
            }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="white">
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
              </svg>
            </div>
            <FloatEmoji emoji="🔥" style={{ top: "130px", left: "-12px", zIndex: 10 }} />
            <FloatEmoji emoji="✨" style={{ top: "270px", left: "292px", zIndex: 10 }} />
          </div>

          {/* Headline + subtext BELOW the collage */}
          <div style={{ marginTop: "36px" }}>
            <h1 className="font-black text-gray-900 leading-[1.1] tracking-tight" style={{ fontSize: "44px" }}>
              A week of Instagram posts.
              <br />
              <span style={{ color: BRAND }}>Done in minutes.</span>
            </h1>
            <p className="text-[16px] text-gray-500 leading-relaxed" style={{ marginTop: "14px", maxWidth: "440px" }}>
              Turn your products into scroll-ready posts automatically.
            </p>

            {/* Trust line + avatars */}
            <div style={{ marginTop: "20px" }}>
              <div className="flex items-center gap-3">
                {/* Overlapping avatar circles */}
                <div className="flex items-center">
                  {["/avatar1.png", "/avatar2.png", "/avatar3.png", "/avatar4.png"].map((src, i) => (
                    <img
                      key={src}
                      src={src}
                      alt="brand user"
                      style={{
                        width: "30px",
                        height: "30px",
                        borderRadius: "50%",
                        border: "2px solid #fff",
                        objectFit: "cover",
                        marginLeft: i === 0 ? 0 : "-8px",
                        position: "relative",
                        zIndex: 4 - i,
                      }}
                    />
                  ))}
                </div>
                <span className="text-[12px] text-gray-400">
                  Trusted by <span className="font-semibold text-gray-500">500+</span> product brands across India
                </span>
              </div>
            </div>
          </div>
        </div>

      </div>{/* END left column */}

      {/* Divider */}
      <div className="hidden lg:block w-px bg-gray-100 self-stretch" />

      {/* ══════════════════════════════════
          RIGHT — exactly 50% width, vertically centered
      ══════════════════════════════════ */}
      <div className="flex w-full lg:w-1/2 min-h-screen items-center justify-center py-16 px-12 xl:px-20">
        <div className="w-full" style={{ maxWidth: "460px" }}>

          {/* Logo */}
          <div className="flex items-center gap-3 mb-10">
            <img src="/postweekly-logo.png" alt="postweekly" className="h-14 w-14 rounded-xl" />
            <span
              className="tracking-tight font-bold"
              style={{ fontSize: "30px", color: BRAND }}
            >
              postweekly
            </span>
          </div>

          {/* Heading */}
          <h2 className="font-bold text-gray-900 leading-tight" style={{ fontSize: "32px" }}>
            Sign in
          </h2>
          <p className="text-[15px] text-gray-500" style={{ marginTop: "8px" }}>
            Enter your email and we'll send you a code.
          </p>

          {/* Form */}
          <form onSubmit={handleSubmit} style={{ marginTop: "32px" }}>
            <label className="block text-[13px] font-medium text-gray-700 mb-2">
              Email address
            </label>
            <input
              type="email"
              autoComplete="email"
              placeholder="you@brand.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full rounded-xl px-4 text-[15px] text-gray-900 placeholder:text-gray-400 focus:outline-none transition-all"
              style={{
                border: "1.5px solid #D1D5DB",
                background: "#fff",
                paddingTop: "14px",
                paddingBottom: "14px",
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = BRAND;
                e.currentTarget.style.boxShadow = "0 0 0 3px rgba(255,107,74,0.16)";
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = "#D1D5DB";
                e.currentTarget.style.boxShadow = "none";
              }}
            />

            <button
              type="submit"
              disabled={loading || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)}
              className="w-full flex items-center justify-center gap-2 text-[14px] font-semibold text-white transition-all duration-150 mt-3"
              style={{
                background: "rgba(255, 107, 74, 0.96)",
                borderRadius: "100px",
                paddingTop: "10px",
                paddingBottom: "10px",
              }}
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Continue"}
            </button>
          </form>

          <p className="text-[12px] text-gray-400 text-center" style={{ marginTop: "16px" }}>
            We'll send a one-time code. No password needed.
          </p>


        </div>
      </div>
    </div>
  );
}

