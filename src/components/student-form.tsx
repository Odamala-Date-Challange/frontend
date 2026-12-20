"use client";

import { useState } from "react";
import Image from "next/image";
import toast from "react-hot-toast";
import { HugeiconsIcon } from "@hugeicons/react";
import { CheckmarkCircle02Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { addStudent } from "@/lib/students";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export function StudentForm() {
  const [name, setName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [studentClass, setStudentClass] = useState("");
  const [admissionNo, setAdmissionNo] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!name.trim()) {
      toast.error("Please enter your name.");
      return;
    }

    if (!phoneNumber.trim()) {
      toast.error("Please enter your phone number.");
      return;
    }

    if (!studentClass.trim()) {
      toast.error("Please enter your class.");
      return;
    }

    if (!admissionNo.trim()) {
      toast.error("Please enter your admission number.");
      return;
    }

    try {
      await addStudent({
        name: name.trim(),
        phoneNumber: phoneNumber.trim(),
        studentClass: studentClass.trim(),
        admissionNo: admissionNo.trim(),
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save your details.");
      return;
    }

    toast.success("Account created. Username: your admission number; password: your registered phone number.");
    setName("");
    setPhoneNumber("");
    setStudentClass("");
    setAdmissionNo("");
  }

  return (
    <main className="flex min-h-screen w-full flex-col justify-between bg-[#FFF8ED] px-4 py-6 text-black sm:px-14 sm:py-12 lg:px-16 lg:py-14">
      {/* Centered Registration Form Card */}
      <div className="mx-auto my-6 w-full max-w-md sm:my-10">
        <Card className="rounded-2xl border-neutral-200 bg-white shadow-sm">
          <CardHeader className="space-y-1.5 px-4 pb-4 sm:px-6">
            <CardTitle className="font-sans text-2xl font-bold tracking-tight text-black sm:text-3xl">
              Challange Form
            </CardTitle>
            <CardDescription className="text-sm text-neutral-600">
              Fill in your details below and submit.
            </CardDescription>
          </CardHeader>

          <CardContent className="px-4 sm:px-6">
            <div className="relative mb-4 aspect-[5/2] w-full overflow-hidden rounded-xl">
              <Image
                src="/Image/mobile_banner.jpg"
                alt="Sheikh Fareed Auliya Da'wa College, Odamala"
                fill
                priority
                sizes="(max-width: 640px) 100vw, 448px"
                className="object-cover object-center"
              />
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="name"
                  className="text-sm font-medium text-neutral-800"
                >
                  Name
                </label>
                <Input
                  id="name"
                  name="name"
                  type="text"
                  placeholder="Enter full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-11 rounded-xl border-neutral-200 text-base text-black placeholder:text-neutral-400 focus-visible:ring-[#D14309] sm:text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="phone_number"
                  className="text-sm font-medium text-neutral-800"
                >
                  Phone Number
                </label>
                <Input
                  id="phone_number"
                  name="phone_number"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="Enter phone number"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="h-11 rounded-xl border-neutral-200 text-base text-black placeholder:text-neutral-400 focus-visible:ring-[#D14309] sm:text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="class"
                  className="text-sm font-medium text-neutral-800"
                >
                  Class
                </label>
                <select
                  id="class"
                  name="class"
                  value={studentClass}
                  onChange={(e) => setStudentClass(e.target.value)}
                  className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3 text-base text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D14309] sm:text-sm"
                >
                  <option value="" disabled>
                    Select class (1–10)
                  </option>
                  {Array.from({ length: 10 }, (_, i) => i + 1).map((num) => (
                    <option key={num} value={String(num)}>
                      Class {num}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="admission_no"
                  className="text-sm font-medium text-neutral-800"
                >
                  Admission No
                </label>
                <Input
                  id="admission_no"
                  name="admission_no"
                  type="text"
                  placeholder="Enter admission number"
                  value={admissionNo}
                  onChange={(e) => setAdmissionNo(e.target.value)}
                  className="h-11 rounded-xl border-neutral-200 text-base text-black placeholder:text-neutral-400 focus-visible:ring-[#D14309] sm:text-sm"
                />
              </div>

              <Button
                type="submit"
                className="mt-2 h-12 w-full justify-between rounded-xl bg-[#D14309] px-5 text-base font-medium text-white shadow-none hover:bg-[#B83906]"
              >
                <span>Submit</span>
                <HugeiconsIcon
                  icon={CheckmarkCircle02Icon}
                  size={20}
                  strokeWidth={1.75}
                />
              </Button>
            </form>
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
