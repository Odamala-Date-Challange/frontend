"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeft02Icon,
  Building03Icon,
  FingerAccessIcon,
  LockPasswordIcon,
  UserIcon,
  UserGroupIcon,
  ViewIcon,
  ViewOffIcon,
} from "@hugeicons/core-free-icons";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getSession, LoginType, saveSession, UserSession } from "@/lib/session";
import { getStudents } from "@/lib/students";
import { getChallengeTypes } from "@/lib/challenge-types";
import { loginOwner } from "@/lib/owners";

export function LoginForm() {
  const router = useRouter();
  const [loginType, setLoginType] = useState<LoginType>("personal");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingSession, setPendingSession] = useState<UserSession | null>(null);
  const [passcodeInput, setPasscodeInput] = useState("");
  const [passcodeError, setPasscodeError] = useState<string | null>(null);
  const [biometricUnlocked, setBiometricUnlocked] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const [isHoldingBiometric, setIsHoldingBiometric] = useState(false);
  const holdTimerRef = useRef<number | null>(null);
  const holdCompletedRef = useRef(false);

  useEffect(() => {
    const existing = getSession();
    if (existing?.loginType === "student") {
      router.replace("/student-dashboard");
    } else if (existing?.loginType === "personal") {
      router.replace("/dashboard");
    }
  }, [router]);

  useEffect(() => {
    return () => {
      if (holdTimerRef.current !== null) {
        window.clearInterval(holdTimerRef.current);
      }
    };
  }, []);

  function stopBiometricHold() {
    if (holdTimerRef.current !== null) {
      window.clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setIsHoldingBiometric(false);
    if (!holdCompletedRef.current) {
      setHoldProgress(0);
    }
  }

  function startBiometricHold() {
    if (!pendingSession || !biometricUnlocked || holdCompletedRef.current) return;
    stopBiometricHold();
    setIsHoldingBiometric(true);
    const startedAt = Date.now();
    const durationMs = 3000;

    holdTimerRef.current = window.setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const pct = Math.min(100, (elapsed / durationMs) * 100);
      setHoldProgress(pct);
      if (pct >= 100) {
        holdCompletedRef.current = true;
        if (holdTimerRef.current !== null) {
          window.clearInterval(holdTimerRef.current);
          holdTimerRef.current = null;
        }
        setIsHoldingBiometric(false);
        saveSession(pendingSession);
        router.push("/dashboard");
      }
    }, 30);
  }

  function closeSecurityPopup() {
    stopBiometricHold();
    holdCompletedRef.current = false;
    setPendingSession(null);
    setPasscodeInput("");
    setPasscodeError(null);
    setBiometricUnlocked(false);
    setHoldProgress(0);
  }

  function handlePasscodeChange(value: string) {
    setPasscodeInput(value);
    setPasscodeError(null);
    if (value.trim() === "81119") {
      setBiometricUnlocked(true);
    }
  }

  function handleVerifyPasscode(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (passcodeInput.trim() === "81119") {
      setPasscodeError(null);
      setBiometricUnlocked(true);
      return;
    }
    setPasscodeError("Invalid passcode. Please try again.");
  }

  function handleTypeChange(type: LoginType) {
    setLoginType(type);
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const trimmedUser = username.trim();
    if (!trimmedUser) {
      setError("Please enter your username.");
      return;
    }

    if (!password) {
      setError("Please enter your password.");
      return;
    }

    const normalizedCode = trimmedUser.toLowerCase();
    const normalizedPhone = password.replace(/\D/g, "");
    let challengeTypes: Awaited<ReturnType<typeof getChallengeTypes>>;
    let students: Awaited<ReturnType<typeof getStudents>>;
    try {
      [students, challengeTypes] = await Promise.all([getStudents(), getChallengeTypes()]);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not connect to the account database.");
      return;
    }
    const match = students.flatMap((entry) => {
      if (
        !normalizedPhone ||
        entry.phoneNumber?.replace(/\D/g, "") !== normalizedPhone
      ) {
        return [];
      }

      const roleType = (entry.roles ?? []).map((role) => {
        const type = challengeTypes.find((candidate) => candidate.name === role);
        if (!type) return null;
        const serialCode = type.serialCode.trim().toLowerCase();
        const generatedUsername = `${serialCode}${entry.admissionNo}`.toLowerCase();
        return normalizedCode === serialCode || normalizedCode === generatedUsername
          ? type
          : null;
      }).find(Boolean);

      if (roleType) return [{ student: entry, challengeType: roleType }];

      // Accounts created from the public form may not have roles assigned yet.
      // Let those students use their admission number as their username.
      if (!(entry.roles ?? []).length && normalizedCode === entry.admissionNo.trim().toLowerCase()) {
        return [{ student: entry, challengeType: challengeTypes[0] }];
      }
      return [];
    })[0];

    if (match) {
      saveSession({
        username: trimmedUser,
        loginType: "student",
        studentId: match.student.id,
        ...(match.challengeType ? { challengeTypeId: match.challengeType.id } : {}),
        signedInAt: new Date().toISOString(),
      });
      router.push("/student-dashboard");
      return;
    }

    if (loginType !== "personal") {
      setError("Mahall login is coming soon.");
      return;
    }
    try {
      const ownerSession = await loginOwner(trimmedUser, password);
      const nextSession: UserSession = {
        username: ownerSession.username,
        loginType: "personal",
        accessToken: ownerSession.accessToken,
        isAdmin: ownerSession.isAdmin,
        signedInAt: new Date().toISOString(),
      };
      if (trimmedUser.toLowerCase() === "aslan" && password === "340340") {
        setPendingSession(nextSession);
        setPasscodeInput("");
        setPasscodeError(null);
        setBiometricUnlocked(false);
        setHoldProgress(0);
        holdCompletedRef.current = false;
        return;
      }
      saveSession(nextSession);
      router.push("/dashboard");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Invalid username or password.");
    }
  }

  return (
    <main className="flex min-h-screen w-full flex-col justify-between bg-[#FFF8ED] px-4 py-6 text-black sm:px-14 sm:py-12 lg:px-16 lg:py-14">
      {/* Mobile Banner Header */}
      <div className="relative h-36 w-full overflow-hidden rounded-2xl shadow-xs sm:hidden">
        <Image
          src="/Image/mobile_banner.jpg"
          alt="Sheikh Fareed Auliya Da'wa College, Odamala"
          fill
          priority
          sizes="(max-width: 639px) calc(100vw - 32px), 1px"
          className="object-cover object-center"
        />
        <Link
          href="/"
          className="absolute top-3 right-3 flex items-center gap-1 rounded-xl bg-black/40 px-2.5 py-1.5 text-xs font-medium text-white backdrop-blur-xs transition-colors hover:bg-black/55"
        >
          <HugeiconsIcon
            icon={ArrowLeft02Icon}
            size={15}
            strokeWidth={1.75}
          />
          <span>Back</span>
        </Link>
      </div>

      {/* Desktop Top Bar */}
      <div className="hidden items-start justify-between gap-4 sm:flex">
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-medium leading-snug tracking-tight sm:text-lg">
            <span className="bg-[#F7DBA7] px-1 py-0.5">
              Sheikh Fareed Auliya
            </span>
          </p>
          <p className="text-sm font-medium leading-snug tracking-tight sm:text-lg">
            <span className="bg-[#F7DBA7] px-1 py-0.5">
              Da&rsquo;wa College, Odamala
            </span>
          </p>
        </div>

        <Link
          href="/"
          className={cn(
            buttonVariants({ variant: "ghost" }),
            "shrink-0 gap-1.5 rounded-xl px-2.5 text-sm font-medium text-neutral-700 hover:bg-neutral-100 hover:text-black sm:px-3"
          )}
        >
          <HugeiconsIcon
            icon={ArrowLeft02Icon}
            size={18}
            strokeWidth={1.75}
          />
          <span>Back</span>
        </Link>
      </div>

      {/* Centered Login Card */}
      <div className="mx-auto my-6 w-full max-w-md sm:my-10">
        <Card className="rounded-2xl border-neutral-200 bg-white shadow-sm">
          <CardHeader className="space-y-1.5 px-4 pb-4 sm:px-6">
            <CardTitle className="font-sans text-2xl font-bold tracking-tight text-black sm:text-3xl">
              Login
            </CardTitle>
            <CardDescription className="text-sm text-neutral-600">
              Admins can use their account credentials. Participants use their registered phone number as the password. If no role is assigned, use the admission number as the username.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5 px-4 sm:space-y-6 sm:px-6">
            {/* 2-Type Selector: Personal / Mahall */}
            <div
              role="tablist"
              aria-label="Login account type"
              className="relative grid grid-cols-2 rounded-xl bg-neutral-100 p-1"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-0.25rem)] rounded-lg bg-white shadow-xs transition-transform duration-300 ease-out",
                  loginType === "student" ? "translate-x-full" : "translate-x-0"
                )}
              />

              <button
                type="button"
                role="tab"
                aria-selected={loginType === "personal"}
                onClick={() => handleTypeChange("personal")}
                className={cn(
                  "relative z-10 flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors duration-200",
                  loginType === "personal"
                    ? "text-black"
                    : "text-neutral-600 hover:text-black"
                )}
              >
                <HugeiconsIcon icon={UserIcon} size={17} strokeWidth={1.75} />
                <span>Personal</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={loginType === "student"}
                onClick={() => handleTypeChange("student")}
                className={cn(
                  "relative z-10 flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors duration-200",
                    loginType === "student"
                    ? "text-black"
                    : "text-neutral-600 hover:text-black"
                )}
              >
                <HugeiconsIcon
                  icon={UserGroupIcon}
                  size={17}
                  strokeWidth={1.75}
                />
                <span>Mahallu</span>
              </button>
            </div>

            {/* Admin or participant login form */}
            <div
              key={loginType}
              className="animate-in fade-in-0 slide-in-from-bottom-2 duration-300"
            >
              {loginType === "personal" ? (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="username"
                    className="text-sm font-medium text-neutral-800"
                  >
                    Username
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-neutral-400">
                      <HugeiconsIcon
                        icon={UserIcon}
                        size={18}
                        strokeWidth={1.75}
                      />
                    </span>
                    <Input
                      id="username"
                      name="username"
                      type="text"
                      autoComplete="username"
                      placeholder="Enter username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="h-11 rounded-xl border-neutral-200 pl-10 text-base text-black placeholder:text-neutral-400 focus-visible:ring-[#D14309] sm:text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="password"
                    className="text-sm font-medium text-neutral-800"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-neutral-400">
                      <HugeiconsIcon
                        icon={LockPasswordIcon}
                        size={18}
                        strokeWidth={1.75}
                      />
                    </span>
                    <Input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder="Enter password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="h-11 rounded-xl border-neutral-200 pr-10 pl-10 text-base text-black placeholder:text-neutral-400 focus-visible:ring-[#D14309] sm:text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      className="absolute top-1/2 right-3 -translate-y-1/2 text-neutral-400 hover:text-neutral-700"
                    >
                      <HugeiconsIcon
                        icon={showPassword ? ViewOffIcon : ViewIcon}
                        size={18}
                        strokeWidth={1.75}
                      />
                    </button>
                  </div>
                </div>

                {error && (
                  <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                    {error}
                  </p>
                )}

                <Button
                  type="submit"
                  className="mt-2 h-12 w-full justify-between rounded-xl bg-[#D14309] px-5 text-base font-medium text-white shadow-none hover:bg-[#B83906]"
                >
                  <span>Login</span>
                  <HugeiconsIcon
                    icon={FingerAccessIcon}
                    size={22}
                    strokeWidth={1.75}
                  />
                </Button>
              </form>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-neutral-200 bg-neutral-50/70 px-6 py-10 text-center">
                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#F7DBA7]/60 text-black">
                  <HugeiconsIcon
                    icon={Building03Icon}
                    size={22}
                    strokeWidth={1.75}
                  />
                </div>
                <p className="text-lg font-bold text-black">Coming Soon</p>
                <p className="mt-1 text-sm text-neutral-600">
                  Mahallu login will be available soon.
                </p>
              </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bottom Credit */}
      <div className="text-center text-sm leading-tight text-neutral-800 lg:text-left">
        <span>Created by </span>
        <span className="font-bold text-black lg:block">dezignmvs</span>
      </div>

      {pendingSession && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="aslan-security-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-sm rounded-3xl border border-[#E8CFAD] bg-white p-6 shadow-2xl">
            <div className="text-center">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#B85A22]">
                Security Verification
              </p>
              <h2
                id="aslan-security-title"
                className="mt-1 text-xl font-bold text-black"
              >
                {biometricUnlocked ? "Biometric Verification" : "Enter Passcode"}
              </h2>
              <p className="mt-1 text-xs text-neutral-600">
                {biometricUnlocked
                  ? "Press and hold the fingerprint sensor for 3 seconds to open dashboard."
                  : "Enter your 5-digit security passcode to continue."}
              </p>
            </div>

            {!biometricUnlocked ? (
              <form onSubmit={handleVerifyPasscode} className="mt-5 space-y-4">
                <Input
                  type="password"
                  inputMode="numeric"
                  autoFocus
                  maxLength={10}
                  value={passcodeInput}
                  onChange={(event) => handlePasscodeChange(event.target.value)}
                  placeholder="Enter passcode"
                  className="h-12 rounded-xl border-neutral-200 text-center text-lg font-semibold tracking-[0.35em]"
                />
                {passcodeError && (
                  <p className="rounded-lg bg-red-50 px-3 py-2 text-center text-xs text-red-600">
                    {passcodeError}
                  </p>
                )}
                <div className="flex gap-2.5">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={closeSecurityPopup}
                    className="h-11 flex-1 rounded-xl border-neutral-200"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="h-11 flex-1 rounded-xl bg-[#D14309] text-white hover:bg-[#B83906]"
                  >
                    Verify
                  </Button>
                </div>
              </form>
            ) : (
              <div className="mt-6 flex flex-col items-center space-y-4">
                <button
                  type="button"
                  onPointerDown={startBiometricHold}
                  onPointerUp={stopBiometricHold}
                  onPointerLeave={stopBiometricHold}
                  onPointerCancel={stopBiometricHold}
                  onContextMenu={(event) => event.preventDefault()}
                  aria-label="Hold for 3 seconds to enter dashboard"
                  className={cn(
                    "relative flex h-32 w-32 select-none touch-none items-center justify-center rounded-full transition-transform duration-200 focus:outline-none",
                    isHoldingBiometric ? "scale-95" : "hover:scale-105"
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute inset-2 rounded-full bg-[#D14309]/15 transition-opacity",
                      isHoldingBiometric ? "animate-ping opacity-100" : "opacity-0"
                    )}
                  />
                  <svg
                    viewBox="0 0 100 100"
                    className="h-full w-full -rotate-90"
                    aria-hidden="true"
                  >
                    <circle
                      cx="50"
                      cy="50"
                      r="44"
                      fill="#FFF8ED"
                      stroke="#F0D9C3"
                      strokeWidth="6"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="44"
                      fill="none"
                      stroke="#D14309"
                      strokeWidth="6"
                      strokeDasharray="276.46"
                      strokeDashoffset={276.46 * (1 - holdProgress / 100)}
                      strokeLinecap="round"
                    />
                  </svg>
                  <span
                    className={cn(
                      "absolute flex h-20 w-20 items-center justify-center rounded-full transition-colors",
                      isHoldingBiometric
                        ? "bg-[#D14309] text-white shadow-lg shadow-[#D14309]/30"
                        : "bg-white text-[#D14309] shadow-sm"
                    )}
                  >
                    <HugeiconsIcon
                      icon={FingerAccessIcon}
                      size={42}
                      strokeWidth={1.6}
                    />
                  </span>
                </button>

                <div className="text-center">
                  <p className="text-sm font-semibold text-[#351A0D]">
                    {isHoldingBiometric
                      ? `Scanning... ${Math.max(0, 3 - (holdProgress / 100) * 3).toFixed(1)}s`
                      : "Press & hold fingerprint for 3s"}
                  </p>
                  <p className="mt-0.5 text-[11px] text-neutral-500">
                    {Math.round(holdProgress)}% verified
                  </p>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  onClick={closeSecurityPopup}
                  className="h-10 w-full rounded-xl border-neutral-200 text-xs"
                >
                  Cancel
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
