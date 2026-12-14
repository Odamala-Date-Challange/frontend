"use client";

import Image from "next/image";
import { HugeiconsIcon } from "@hugeicons/react";
import { FingerAccessIcon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";

export function HelloWorldBoard() {
  return (
    <main className="flex min-h-screen w-full flex-col bg-white text-black lg:flex-row">
      {/* Left Content Column */}
      <section className="flex flex-1 flex-col justify-between px-8 py-10 sm:px-14 sm:py-12 lg:px-16 lg:py-14">
        {/* Top Institution Name */}
        <div className="space-y-1">
          <p className="text-lg font-medium leading-snug tracking-tight sm:text-xl">
            <span className="bg-[#F7DBA7] px-1 py-0.5">
              Sheikh Fareed Auliya
            </span>
          </p>
          <p className="text-lg font-medium leading-snug tracking-tight sm:text-xl">
            <span className="bg-[#F7DBA7] px-1 py-0.5">
              Da&rsquo;wa College, Odamala
            </span>
          </p>
        </div>

        {/* Center Title & Login Button */}
        <div className="my-14 lg:my-0">
          <h1 className="font-sans text-4xl font-bold leading-[1.06] tracking-[-0.03em] text-black sm:text-5xl lg:text-[3.5rem]">
            Challange
            <br />
            Controlling
            <br />
            Panel
          </h1>

          <div className="mt-8">
            <Button
              type="button"
              className="h-12 w-52 justify-between rounded-xl bg-[#D14309] px-5 text-base font-medium text-white shadow-none hover:bg-[#B83906]"
            >
              <span>Login</span>
              <HugeiconsIcon
                icon={FingerAccessIcon}
                size={22}
                strokeWidth={1.75}
              />
            </Button>
          </div>
        </div>

        {/* Bottom Credit */}
        <div className="text-sm leading-tight text-neutral-800">
          <p>Created by</p>
          <p className="font-bold text-black">dezignmvs</p>
        </div>
      </section>

      {/* Right Poster Image */}
      <aside className="relative h-80 w-full shrink-0 lg:h-auto lg:min-h-screen lg:w-[36%]">
        <Image
          src="/Image/web_date.jpg"
          alt="Sheikh Fareed Auliya Da'wa College, Odamala"
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 36vw"
          className="object-cover object-center"
        />
      </aside>
    </main>
  );
}
