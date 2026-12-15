"use client";

import { useState } from "react";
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
import { LoginType, saveSession } from "@/lib/session";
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

      return roleType ? [{ student: entry, challengeType: roleType }] : [];
    })[0];

    if (match) {
      saveSession({
        username: trimmedUser,
        loginType: "student",
        studentId: match.student.id,
        challengeTypeId: match.challengeType.id,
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
      saveSession({
        username: ownerSession.username,
        loginType: "personal",
        accessToken: ownerSession.accessToken,
        isAdmin: ownerSession.isAdmin,
        signedInAt: new Date().toISOString(),
      });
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
          sizes="100vw"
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
              Admins can use their account credentials. Participants can use a username from User Roles and their registered phone number as the password.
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
    </main>
  );
}
