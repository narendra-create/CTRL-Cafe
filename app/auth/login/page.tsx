"use client";
import AlreadyLoggedIn from "@/app/_custom-components/already-logged-in";
import { createClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";
import Link from "next/link";
import { redirect } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { getClientIp } from "@/lib/utils/helperFunctions";
import { checkRateLimit } from "@/lib/utils/rate-limit";

export default function LoginPage() {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<string>("user");
  const [checkingAuth, setCheckingAuth] = useState(true);

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  /* Section: Auth Verification */
  const supabase = useMemo(() => createClient(), []);
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session) {
        setUser(session.user);
        const { data } = await supabase.auth.getClaims();
        setRole(data?.claims?.app_metadata?.account_type ?? "user");
      } else {
        setUser(null);
        setRole("user");
      }
      setCheckingAuth(false);
    });

    return () => subscription.unsubscribe();
  }, [supabase]);

  const router = useRouter();

  const handleLogout = async () => {
    const supabase = createClient();
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error(error, "From login page");
      return;
    }
    window.location.reload();
  };
  const name =
    user?.user_metadata?.name ?? // email/password signup
    user?.user_metadata?.full_name ?? // Google OAuth
    user?.user_metadata?.global_name; // Discord OAuth
  const image = user?.user_metadata?.avatar_url; // Google & Discord only
  // null for email/password users

  /* Section: Session Verification Loading State */
  if (checkingAuth) {
    return (
      <div className="min-h-[100dvh] bg-[#15191a] md:bg-[#d8d1c5] dark:md:bg-[#0a0a0a] md:p-[clamp(14px,3vw,38px)] 2xl:p-14 block md:grid md:place-items-center font-sans transition-colors duration-300">
        <main className="w-full max-w-[1180px] 2xl:max-w-[1400px] md:mt-20 min-h-screen md:min-h-[min(760px,calc(100vh-28px))] 2xl:min-h-[820px] block md:grid md:grid-cols-[1.04fr_0.96fr] 2xl:grid-cols-[1.08fr_0.92fr] bg-[#15191a] md:rounded-[28px] 2xl:rounded-[36px] overflow-hidden md:shadow-[0_30px_90px_rgba(0,0,0,0.34)] 2xl:shadow-[0_40px_120px_rgba(0,0,0,0.45)] relative">
          {/* Showcase Section */}
          <section className="flex flex-col justify-between relative overflow-hidden px-[23px] pt-[25px] pb-[28px] min-h-[265px] md:p-[clamp(26px,4vw,58px)] md:min-h-[700px] 2xl:p-18 2xl:min-h-[820px] bg-[radial-gradient(circle_at_83%_12%,rgba(250,204,21,0.22),transparent_30%),linear-gradient(145deg,#242c2c,#121718_70%)] text-[#f7f3ed]">
            {/* Background Rings */}
            <div className="absolute border border-[rgba(250,204,21,0.16)] rounded-full pointer-events-none w-[330px] h-[330px] -right-[175px] -bottom-[190px] md:w-[540px] md:h-[540px] md:-right-[260px] md:-bottom-[210px] 2xl:w-[680px] 2xl:h-[680px] 2xl:-right-[300px] 2xl:-bottom-[240px]"></div>
            <div className="absolute border border-[rgba(250,204,21,0.16)] rounded-full pointer-events-none w-[230px] h-[230px] -right-[115px] -bottom-[135px] md:w-[370px] md:h-[370px] md:-right-[170px] md:-bottom-[125px] 2xl:w-[480px] 2xl:h-[480px] 2xl:-right-[200px] 2xl:-bottom-[140px]"></div>

            {/* Showcase Content */}
            <div className="relative z-10 max-w-[490px] 2xl:max-w-[560px] mt-21.25 md:mt-0">
              <p className="text-[#FACC15] text-[11px] md:text-[12px] 2xl:text-[13px] tracking-[0.16em] uppercase font-[800] m-0 mb-[18px] 2xl:mb-6">
                Your seat is waiting
              </p>
              <h1 className="text-[38px] min-[370px]:text-[42px] md:text-[clamp(42px,5.2vw,76px)] 2xl:text-[80px] leading-[0.93] tracking-[-0.075em] m-0 mb-[12px] md:mb-[23px] 2xl:mb-7 font-[680]">
                Play more.
                <br />
                <em className="not-italic text-[#ff876d]">Stay awhile.</em>
              </h1>
              <p className="text-[#c5c4bb] leading-[1.65] text-[13px] md:text-[15px] 2xl:text-[17px] max-w-[310px] md:max-w-[395px] 2xl:max-w-[460px] m-0">
                A cozy gaming lounge for big wins, friendly rivalry, and that
                one more round feeling.
              </p>
            </div>

            {/* Showcase Stats Section */}
            <div className="hidden md:flex gap-[30px] 2xl:gap-12 relative z-10">
              <div>
                <strong className="block text-[21px] 2xl:text-[26px] tracking-[-0.04em]">
                  24/7
                </strong>
                <span className="text-[11px] 2xl:text-[12px] text-[#929b97] uppercase tracking-[0.1em] mt-1 block">
                  good vibes
                </span>
              </div>
              <div>
                <strong className="block text-[21px] 2xl:text-[26px] tracking-[-0.04em]">
                  ∞
                </strong>
                <span className="text-[11px] 2xl:text-[12px] text-[#929b97] uppercase tracking-[0.1em] mt-1 block">
                  rematches
                </span>
              </div>
            </div>
          </section>

          {/* Checking Session Section */}
          <section className="bg-[#f4efe7] dark:bg-[#15191a] text-[#19201f] dark:text-[#f7f3ed] p-[31px_23px_42px] md:p-[clamp(27px,5vw,70px)] 2xl:p-18 flex items-center justify-center min-h-[calc(100dvh-265px)] md:min-h-0 transition-colors duration-300">
            <div className="w-full max-w-97.5 2xl:max-w-115 mx-auto flex flex-col items-center justify-center text-center">
              {/* Session Loader Visual */}
              <div className="relative mb-6 2xl:mb-8 flex items-center justify-center">
                <div className="w-18 h-18 md:w-20 md:h-20 2xl:w-24 2xl:h-24 rounded-full border-2 border-[#FACC15]/20 animate-ping absolute"></div>
                <div className="w-18 h-18 md:w-20 md:h-20 2xl:w-24 2xl:h-24 rounded-full border-2 border-t-[#FACC15] border-r-[#FACC15]/40 border-b-transparent border-l-transparent animate-spin absolute"></div>
                <div className="w-11 h-11 md:w-12 md:h-12 2xl:w-14 2xl:h-14 rounded-full bg-[#202b29] dark:bg-white/5 border border-[#FACC15]/30 flex items-center justify-center text-[#FACC15] shadow-inner">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    className="2xl:w-6 2xl:h-6 animate-pulse"
                  >
                    <path
                      d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
              </div>

              {/* Status Badge */}
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FACC15]/10 border border-[#FACC15]/20 mb-3 2xl:mb-4">
                <span className="w-2 h-2 rounded-full bg-[#FACC15] animate-pulse"></span>
                <p className="text-[#856700] dark:text-[#FACC15] text-[11px] 2xl:text-[12px] font-[800] tracking-wide uppercase m-0">
                  Checking your session
                </p>
              </div>

              {/* Status Header */}
              <h2 className="text-[24px] min-[370px]:text-[26px] md:text-[28px] 2xl:text-[34px] tracking-[-0.05em] font-[800] m-0 mb-2">
                Connecting to CTRL-CAFE
              </h2>
              <p className="m-0 text-[#77766f] dark:text-[#b8b4ac] text-[13px] md:text-[14px] 2xl:text-[15px] max-w-[320px] 2xl:max-w-[360px] leading-[1.6]">
                Verifying your credentials and checking for an active gaming
                session...
              </p>

              {/* Progress Indicator */}
              <div className="w-48 md:w-56 2xl:w-64 h-1.5 bg-[#ddd8ce] dark:bg-white/10 rounded-full overflow-hidden mt-6 2xl:mt-8">
                <div className="h-full bg-gradient-to-r from-[#FACC15] via-[#ff876d] to-[#FACC15] rounded-full animate-pulse w-full"></div>
              </div>
            </div>
          </section>
        </main>
      </div>
    );
  }

  if (user) {
    return (
      <AlreadyLoggedIn
        email={user.email}
        onSignOut={handleLogout}
        role={role}
        name={name}
        avatarUrl={image}
      />
    );
  }

  /* Login Logic Section (Supabase) */
  const handleSubmit = async (formdata: FormData) => {
    setLoading(true);
    setError(null);

    const ip = await getClientIp();
    const rl = await checkRateLimit("auth", `login:ip:${ip}`);
    if (!rl.allowed) {
      setError(`Limit Reached, Try again after ${rl.retryAfterSeconds}s`);
      setLoading(false);
      return;
    }
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: formdata.get("email") as string,
      password: formdata.get("password") as string,
    });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }
    setLoading(false);
    router.refresh();
    redirect("/");
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
  };

  const handleDiscordSignIn = async () => {
    setLoading(true);
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "discord",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
  };

  return (
    <div className="min-h-[100dvh] bg-[#15191a] md:bg-[#d8d1c5] dark:md:bg-[#0a0a0a] md:p-[clamp(14px,3vw,38px)] block md:grid md:place-items-center font-sans transition-colors duration-300">
      <main className="w-full max-w-[1180px] md:mt-20 min-h-screen md:min-h-[min(760px,calc(100vh-28px))] block md:grid md:grid-cols-[1.04fr_0.96fr] bg-[#15191a] md:rounded-[28px] overflow-hidden md:shadow-[0_30px_90px_rgba(0,0,0,0.34)] relative">
        {/* Showcase Section */}
        <section className="flex flex-col justify-between relative overflow-hidden px-[23px] pt-[25px] pb-[28px] min-h-[265px] md:p-[clamp(26px,4vw,58px)] md:min-h-[700px] bg-[radial-gradient(circle_at_83%_12%,rgba(250,204,21,0.22),transparent_30%),linear-gradient(145deg,#242c2c,#121718_70%)] text-[#f7f3ed]">
          {/* Background Rings */}
          <div className="absolute border border-[rgba(250,204,21,0.16)] rounded-full pointer-events-none w-[330px] h-[330px] -right-[175px] -bottom-[190px] md:w-[540px] md:h-[540px] md:-right-[260px] md:-bottom-[210px]"></div>
          <div className="absolute border border-[rgba(250,204,21,0.16)] rounded-full pointer-events-none w-[230px] h-[230px] -right-[115px] -bottom-[135px] md:w-[370px] md:h-[370px] md:-right-[170px] md:-bottom-[125px]"></div>

          <div className="relative z-10 max-w-[490px] mt-21.25 md:mt-0">
            <p className="text-[#FACC15] text-[11px] tracking-[0.16em] uppercase font-[800] m-0 mb-[18px]">
              Your seat is waiting
            </p>
            <h1 className="text-[38px] min-[370px]:text-[42px] md:text-[clamp(42px,5.2vw,76px)] leading-[0.93] tracking-[-0.075em] m-0 mb-[12px] md:mb-[23px] font-[680]">
              Play more.
              <br />
              <em className="not-italic text-[#ff876d]">Stay awhile.</em>
            </h1>
            <p className="text-[#c5c4bb] leading-[1.65] text-[13px] md:text-[15px] max-w-[310px] md:max-w-[395px] m-0">
              A cozy gaming lounge for big wins, friendly rivalry, and that one
              more round feeling.
            </p>
          </div>

          <div className="hidden md:flex gap-[30px] relative z-10">
            <div>
              <strong className="block text-[21px] tracking-[-0.04em]">
                24/7
              </strong>
              <span className="text-[11px] text-[#929b97] uppercase tracking-[0.1em] mt-1 block">
                good vibes
              </span>
            </div>
            <div>
              <strong className="block text-[21px] tracking-[-0.04em]">
                ∞
              </strong>
              <span className="text-[11px] text-[#929b97] uppercase tracking-[0.1em] mt-1 block">
                rematches
              </span>
            </div>
          </div>
        </section>

        {/* Auth Content Section */}
        <section className="bg-[#f4efe7] dark:bg-[#15191a] text-[#19201f] dark:text-[#f7f3ed] p-[31px_23px_42px] md:p-[clamp(27px,5vw,70px)] flex items-start md:items-center min-h-[calc(100dvh-265px)] md:min-h-0 transition-colors duration-300">
          <div className="w-full max-w-[390px] mx-auto">
            <div className="flex flex-col min-[370px]:flex-row justify-between items-start mb-[28px] md:mb-[37px]">
              <div>
                <h2 className="text-[29px] md:text-[32px] tracking-[-0.06em] m-0 mb-[8px] font-[800]">
                  Welcome back
                </h2>
                <p className="m-0 text-[#77766f] dark:text-[#b8b4ac] text-[14px]">
                  Ready for your next session?
                </p>
              </div>
              <div className="text-[13px] text-[#6d6d65] dark:text-[#b8b4ac] text-left min-[370px]:text-right mt-[14px] min-[370px]:mt-0">
                <span>New here?</span>
                <Link
                  href="/auth/register"
                  className="block border-0 bg-transparent text-[#1b2524] dark:text-[#FACC15] font-[800] py-[5px] underline underline-offset-[4px]"
                >
                  Create account
                </Link>
              </div>
            </div>

            <form className="grid gap-[17px]" action={handleSubmit}>
              {/* Error Banner */}
              {error && (
                <div className="flex items-center gap-[10px] bg-[#ff4d4d]/10 dark:bg-[#ff4d4d]/15 border border-[#ff4d4d]/25 rounded-[12px] p-[12px_15px] animate-[fadeIn_0.2s_ease-out]">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    className="shrink-0"
                  >
                    <circle
                      cx="8"
                      cy="8"
                      r="7"
                      stroke="#ff4d4d"
                      strokeWidth="1.5"
                    />
                    <path
                      d="M8 4.5v4"
                      stroke="#ff4d4d"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                    <circle cx="8" cy="11" r="0.75" fill="#ff4d4d" />
                  </svg>
                  <p className="m-0 text-[12px] text-[#cc3333] dark:text-[#ff6b6b] font-[600] flex-1">
                    {error}
                  </p>
                  <button
                    type="button"
                    onClick={() => setError(null)}
                    className="border-0 bg-transparent text-[#cc3333] dark:text-[#ff6b6b] text-[18px] leading-none cursor-pointer p-0 hover:opacity-60 transition-opacity"
                  >
                    ×
                  </button>
                </div>
              )}

              <div className="grid gap-[8px]">
                <label
                  htmlFor="email"
                  className="text-[12px] font-[800] text-[#434943] dark:text-[#c5c4bb]"
                >
                  Email address
                </label>
                <input
                  name="email"
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  required
                  disabled={loading}
                  className="w-full border border-[#d7d2c8] dark:border-white/10 bg-[#fffdf9] dark:bg-white/5 rounded-[12px] p-[14px_15px] text-[#1c2422] dark:text-[#f7f3ed] outline-none transition-all duration-200 focus:border-[#FACC15] dark:focus:border-[#FACC15] focus:shadow-[0_0_0_4px_rgba(250,204,21,0.13)] font-sans placeholder:text-[#a09d94] dark:placeholder:text-[#70746d] disabled:opacity-50 disabled:cursor-not-allowed"
                />
              </div>

              <div className="grid gap-[8px]">
                <label
                  htmlFor="password"
                  className="text-[12px] font-[800] text-[#434943] dark:text-[#c5c4bb]"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    name="password"
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    required
                    disabled={loading}
                    className="w-full border border-[#d7d2c8] dark:border-white/10 bg-[#fffdf9] dark:bg-white/5 rounded-[12px] p-[14px_15px] pr-[55px] text-[#1c2422] dark:text-[#f7f3ed] outline-none transition-all duration-200 focus:border-[#FACC15] dark:focus:border-[#FACC15] focus:shadow-[0_0_0_4px_rgba(250,204,21,0.13)] font-sans placeholder:text-[#a09d94] dark:placeholder:text-[#70746d] disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-[10px] top-[7px] h-[36px] border-0 bg-transparent text-[#70746d] dark:text-[#b8b4ac] text-[12px] font-[700] cursor-pointer"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-[15px] m-[1px_0_2px] text-[12px] text-[#77766f] dark:text-[#b8b4ac]">
                <Link
                  href="/auth/forgot-password"
                  className="text-[#26302d] dark:text-[#f7f3ed] underline underline-offset-[3px] hover:text-[#FACC15] dark:hover:text-[#FACC15] transition-colors"
                >
                  Forgot password?
                </Link>
              </div>

              <button
                type="submit"
                className="border-0 rounded-[12px] p-[15px] bg-[#202b29] dark:bg-[#FACC15] text-white dark:text-black font-[800] cursor-pointer shadow-[0_8px_18px_rgba(32,43,41,0.16)] dark:shadow-[0_8px_18px_rgba(250,204,21,0.1)] transition-all duration-150 hover:-translate-y-[2px] hover:bg-[#30403c] dark:hover:bg-[#EAB308] mt-1 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 flex items-center justify-center gap-[8px]"
                disabled={loading}
              >
                {loading && (
                  <svg
                    className="animate-spin h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                  >
                    <circle
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                      className="opacity-25"
                    />
                    <path
                      d="M12 2a10 10 0 019.17 6"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                      className="opacity-75"
                    />
                  </svg>
                )}
                {loading ? "Logging in..." : "Log in to my account"}
              </button>

              <div className="flex gap-[12px] items-center text-[#a09d94] dark:text-[#b8b4ac] text-[11px] my-[5px] before:h-[1px] before:bg-[#ddd8ce] dark:before:bg-white/10 before:flex-1 after:h-[1px] after:bg-[#ddd8ce] dark:after:bg-white/10 after:flex-1">
                or continue with
              </div>

              <div className="grid grid-cols-1 min-[370px]:grid-cols-2 gap-[10px]">
                <button
                  type="button"
                  className="border border-[#d8d3ca] dark:border-white/10 bg-transparent rounded-[11px] p-[12px_9px] text-[#404641] dark:text-[#c5c4bb] text-[12px] font-[700] cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition-colors flex items-center justify-center gap-[8px]"
                  onClick={handleGoogleSignIn}
                >
                  <svg width="16" height="16" viewBox="0 0 48 48">
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59a14.5 14.5 0 010-9.18l-7.98-6.19a24.4 24.4 0 000 21.56l7.98-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                  </svg>
                  Google
                </button>
                <button
                  type="button"
                  className="border border-[#d8d3ca] dark:border-white/10 bg-transparent rounded-[11px] p-[12px_9px] text-[#404641] dark:text-[#c5c4bb] text-[12px] font-[700] cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition-colors flex items-center justify-center gap-[8px]"
                  onClick={handleDiscordSignIn}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 127.14 96.36"
                    fill="#5865F2"
                  >
                    <path d="M107.7 8.07A105.15 105.15 0 0081.47 0a72.06 72.06 0 00-3.36 6.83 97.68 97.68 0 00-29.11 0A72.37 72.37 0 0045.64 0a105.89 105.89 0 00-26.25 8.09C2.79 32.65-1.71 56.6.54 80.21a105.73 105.73 0 0032.17 16.15 77.7 77.7 0 006.89-11.11 68.42 68.42 0 01-10.85-5.18c.91-.66 1.8-1.34 2.66-2.03a75.57 75.57 0 0064.32 0c.87.71 1.76 1.39 2.66 2.03a68.68 68.68 0 01-10.87 5.19 77 77 0 006.89 11.1 105.25 105.25 0 0032.19-16.14c2.64-27.38-4.51-51.11-18.9-72.15zM42.45 65.69C36.18 65.69 31 60 31 53.05s5-12.68 11.45-12.68S53.99 46.06 53.9 53.05c0 6.95-5.11 12.64-11.45 12.64zm42.24 0C78.41 65.69 73.25 60 73.25 53.05s5-12.68 11.44-12.68 11.51 5.73 11.44 12.68c0 6.95-5.09 12.64-11.44 12.64z" />
                  </svg>
                  Discord
                </button>
              </div>
            </form>

            <p className="text-[#98958d] text-[11px] leading-[1.55] text-center mt-[18px]">
              By continuing, you agree to our{" "}
              <Link
                href="#"
                className="text-[#545a53] dark:text-[#c5c4bb] hover:underline hover:text-[#FACC15] dark:hover:text-[#FACC15]"
              >
                Terms
              </Link>{" "}
              and{" "}
              <Link
                href="#"
                className="text-[#545a53] dark:text-[#c5c4bb] hover:underline hover:text-[#FACC15] dark:hover:text-[#FACC15]"
              >
                Privacy Policy
              </Link>
              .
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
