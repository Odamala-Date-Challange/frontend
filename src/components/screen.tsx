"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import { FingerAccessIcon } from "@hugeicons/core-free-icons";
import { buttonVariants } from "@/components/ui/button";
import { getSession } from "@/lib/session";
import { cn } from "@/lib/utils";
import { InstallAppButton } from "@/components/install-app-button";

export function Screen() {
  const router = useRouter();

  useEffect(() => {
    const existing = getSession();
    if (existing?.loginType === "student") {
      router.replace("/student-dashboard");
    } else if (existing?.loginType === "personal") {
      router.replace("/dashboard");
    }
  }, [router]);

  return (
    <main className="flex min-h-screen w-full flex-col bg-[#FFF8ED] text-[#2D160C] lg:flex-row">
      {/* Left Content Column (Full Mobile Stack on < lg) */}
      <section className="flex flex-1 flex-col justify-between gap-8 px-6 py-8 sm:px-14 sm:py-12 lg:gap-0 lg:px-16 lg:py-14">
        {/* Top Institution Name */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <p className="text-lg font-medium leading-snug tracking-tight sm:text-xl">
              <span className="bg-[#F5D28B] px-1 py-0.5">
                Sheikh Fareed Auliya
              </span>
            </p>
            <p className="text-lg font-medium leading-snug tracking-tight sm:text-xl">
              <span className="bg-[#F5D28B] px-1 py-0.5">
                Da&rsquo;wa College, Odamala
              </span>
            </p>
          </div>
          <InstallAppButton className="shrink-0 md:hidden" />
        </div>

        {/* Center Title & Login Button */}
        <div>
          <h1 className="font-sans text-[2.75rem] font-bold leading-[1.06] tracking-[-0.03em] text-black sm:text-5xl lg:text-[3.5rem]">
            Challange
            <br />
            Controlling
            <br />
            Panel
          </h1>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-start lg:mt-8">
            <Link
              href="/login"
              className={cn(
                buttonVariants(),
                "h-12 w-full justify-between rounded-xl bg-[#D14309] px-5 text-base font-medium text-white shadow-none hover:bg-[#B83906] lg:w-52"
              )}
            >
              <span>Login</span>
              <HugeiconsIcon
                icon={FingerAccessIcon}
                size={22}
                strokeWidth={1.75}
              />
            </Link>
          </div>
        </div>

        {/* Mobile Square Poster Card */}
        <div className="relative aspect-square w-full overflow-hidden rounded-2xl lg:hidden">
          <Image
            src="/Image/icon.jpg"
            alt="Sheikh Fareed Auliya Da'wa College, Odamala"
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 0px"
            className="object-cover object-center"
          />
        </div>

        {/* Bottom Credit */}
        <div className="text-center text-sm leading-tight text-neutral-800 lg:text-left">
          <span>Created by </span>
          <span className="font-bold text-black lg:block">dezignmvs</span>
        </div>
      </section>

      {/* Desktop Right Poster Image */}
      <aside className="relative hidden shrink-0 lg:block lg:min-h-screen lg:w-[36%]">
        <Image
          src="/Image/web_date.jpg"
          alt="Sheikh Fareed Auliya Da'wa College, Odamala"
          fill
          priority
          sizes="(min-width: 1024px) 36vw, 0px"
          className="object-cover object-center"
        />
      </aside>
    </main>
  );
}
