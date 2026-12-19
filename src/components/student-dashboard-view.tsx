"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { QRCodeSVG } from "qrcode.react";
import type { FormEvent } from "react";
import {
  CircleDollarSign,
  CheckCircle2,
  ChevronsRight,
  CreditCard,
  House,
  MapPin,
  MessageCircle,
  Package,
  Pencil,
  Phone,
  UserRound,
  Trash2,
  MoreHorizontal,
  Truck,
} from "lucide-react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Analytics01Icon,
  ArrowLeft02Icon,
  ArrowDown01Icon,
  Add01Icon,
  Home01Icon,
  Logout01Icon,
  PackageIcon,
  QrCodeIcon,
  UserGroupIcon,
  UserIcon,
} from "@hugeicons/core-free-icons";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { clearSession, getSession } from "@/lib/session";
import { getStudents, StudentEntry } from "@/lib/students";
import { ChallengeType, getChallengeTypes } from "@/lib/challenge-types";
import {
  addBooking,
  ChallengeBooking,
  claimBookingCashback,
  getBookings,
  removeBooking,
  updateBooking,
} from "@/lib/bookings";
import { Input } from "@/components/ui/input";
import { InstallAppButton } from "@/components/install-app-button";
import { CashbackAccount, getCashbackAccount, mahallQrPayload } from "@/lib/cashback";

export function StudentDashboardView() {
  const router = useRouter();
  const [student, setStudent] = useState<StudentEntry | null>(null);
  const [activeChallengeType, setActiveChallengeType] = useState<ChallengeType | null>(null);
  const [challengeTypes, setChallengeTypes] = useState<ChallengeType[]>([]);
  const [bookings, setBookings] = useState<ChallengeBooking[]>([]);
  const [cashbackAccount, setCashbackAccount] = useState<CashbackAccount | null>(null);
  const [bookingFormOpen, setBookingFormOpen] = useState(false);
  const [editingBookingId, setEditingBookingId] = useState<number | null>(null);
  const [packCount, setPackCount] = useState("1");
  const [bookingName, setBookingName] = useState("");
  const [bookingHouseName, setBookingHouseName] = useState("");
  const [bookingAddress, setBookingAddress] = useState("");
  const [bookingMahall, setBookingMahall] = useState("");
  const [bookingPhone, setBookingPhone] = useState("");
  const [bookingWhatsapp, setBookingWhatsapp] = useState("");
  const [whatsappSameAsPhone, setWhatsappSameAsPhone] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentUpdateId, setPaymentUpdateId] = useState<number | null>(null);
  const [paymentUpdateAmount, setPaymentUpdateAmount] = useState("");
  const [updatingDeliveryId, setUpdatingDeliveryId] = useState<number | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<"" | "paid" | "partially_paid" | "pay_later">("");
  const [activeNav, setActiveNav] = useState<"home" | "booking" | "order" | "payment" | "cashback">("home");
  const [bookingMenuOpen, setBookingMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [checked, setChecked] = useState(false);
  const hasCashbackMenu = activeChallengeType?.name.trim().toLowerCase().startsWith("mahall") ?? false;
  const isMahallQuota = hasCashbackMenu;

  useEffect(() => {
    let isActive = true;
    const session = getSession();
    if (session?.loginType !== "student" || session.studentId === undefined) {
      router.replace("/login");
      return;
    }

    void (async () => {
      try {
        const [currentStudents, currentTypes] = await Promise.all([getStudents(), getChallengeTypes()]);
        if (!isActive) return;
        const currentStudent = currentStudents.find((entry) => entry.id === session.studentId);
        if (!currentStudent) {
          clearSession();
          router.replace("/login");
          return;
        }
        const currentType =
          currentTypes.find((type) => type.id === session.challengeTypeId) ??
          currentTypes.find((type) => (currentStudent.roles ?? []).includes(type.name)) ?? null;
        setStudent(currentStudent);
        setActiveChallengeType(currentType);
        setChallengeTypes(currentTypes);
        const currentBookings = await getBookings(currentStudent.id);
        if (isActive) setBookings(currentBookings);
        if (currentType?.name.trim().toLowerCase().startsWith("mahall")) {
          const account = await getCashbackAccount(currentStudent.id);
          if (isActive) setCashbackAccount(account);
        }
      } catch (error) {
        if (isActive) toast.error(error instanceof Error ? error.message : "Could not load your account data.");
      } finally {
        if (isActive) setChecked(true);
      }
    })();
    return () => { isActive = false; };
  }, [router]);

  function handleSignOut() {
    setMoreMenuOpen(false);
    clearSession();
    router.replace("/login");
  }

  async function refreshCashbackAccount() {
    if (!student || !hasCashbackMenu) return;
    try { setCashbackAccount(await getCashbackAccount(student.id)); } catch { /* Keep the current summary visible if the refresh fails. */ }
  }

  function navigateTo(section: "home" | "booking" | "order" | "payment" | "cashback") {
    setMoreMenuOpen(false);
    setActiveNav(section);
    if (section !== "home") setBookingMenuOpen(true);
    setBookingFormOpen(false);
    setEditingBookingId(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetBookingForm() {
    setPackCount("1");
    setBookingName("");
    setBookingHouseName("");
    setBookingAddress("");
    setBookingMahall("");
    setBookingPhone("");
    setBookingWhatsapp("");
    setWhatsappSameAsPhone(false);
    setPaymentAmount("");
    setPaymentStatus("");
  }

  async function handleCreateBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!student || !activeChallengeType) return;
    const count = Number(packCount);
    const normalizedBookingPhone = bookingPhone.replace(/\D/g, "");
    const duplicatePhone = bookings.some(
      (booking) =>
        booking.id !== editingBookingId &&
        booking.phoneNo &&
        booking.phoneNo.replace(/\D/g, "") === normalizedBookingPhone
    );
    if (duplicatePhone) {
      toast.error("This phone number already has a booking. Each number can be registered only once across all quotas.");
      return;
    }

    const bookedPacks = bookings
      .filter(
        (booking) =>
          booking.studentId === student.id &&
          booking.challengeTypeId === activeChallengeType.id
      )
      .reduce((total, booking) => total + booking.packCount, 0);
    const editingBooking = editingBookingId === null
      ? undefined
      : bookings.find((booking) => booking.id === editingBookingId);
    const remainingPacks = Math.max(0, 10 - bookedPacks + (editingBooking?.packCount ?? 0));

    if (!Number.isInteger(count) || count < 1 || count > remainingPacks) {
      toast.error(`Enter a number from 1 to ${remainingPacks}.`);
      return;
    }

    const bookingData = {
      studentId: student.id,
      challengeTypeId: activeChallengeType.id,
      packCount: count,
      name: bookingName.trim(),
      houseName: isMahallQuota ? bookingHouseName.trim() : "",
      address: isMahallQuota ? "" : bookingAddress.trim(),
      mahall: isMahallQuota ? bookingMahall.trim() : "",
      phoneNo: bookingPhone.trim(),
      whatsappNo: bookingWhatsapp.trim(),
      paymentStatus: paymentStatus || undefined,
      paymentAmount: paymentStatus === "partially_paid" ? Number(paymentAmount) : undefined,
      deliveryStatus: editingBooking?.deliveryStatus ?? "pending",
    };
    try {
      if (editingBookingId !== null) {
        const updated = await updateBooking(editingBookingId, bookingData);
        setBookings((current) => current.map((booking) => booking.id === updated.id ? updated : booking));
        toast.success("Booking updated.");
      } else {
        const created = await addBooking(bookingData);
        setBookings((current) => [created, ...current]);
        toast.success("Booking created.");
      }
      await refreshCashbackAccount();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the booking.");
      return;
    }
    setBookingFormOpen(false);
    setEditingBookingId(null);
    resetBookingForm();
  }

  function handleEditBooking(booking: ChallengeBooking) {
    setEditingBookingId(booking.id);
    setBookingName(booking.name ?? student?.name ?? "");
    setBookingHouseName(booking.houseName ?? "");
    setBookingAddress(booking.address ?? "");
    setBookingMahall(booking.mahall ?? "");
    setBookingPhone(booking.phoneNo ?? student?.phoneNumber ?? "");
    setBookingWhatsapp(booking.whatsappNo ?? "");
    setWhatsappSameAsPhone(
      Boolean(booking.phoneNo && booking.whatsappNo && booking.phoneNo === booking.whatsappNo)
    );
    setPackCount(String(booking.packCount));
    setPaymentStatus(booking.paymentStatus ?? (booking.paymentAmount ? "partially_paid" : "pay_later"));
    setPaymentAmount(booking.paymentAmount === undefined ? "" : String(booking.paymentAmount));
    setBookingFormOpen(true);
  }

  async function handleDeleteBooking(id: number) {
    if (!student) return;
    try {
      await removeBooking(id, student.id);
      setBookings((current) => current.filter((booking) => booking.id !== id));
      await refreshCashbackAccount();
      toast.success("Booking deleted.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete the booking.");
    }
  }

  async function handleToggleDelivery(booking: ChallengeBooking) {
    if (updatingDeliveryId !== null) return;
    const nextStatus = booking.deliveryStatus === "delivered" ? "pending" : "delivered";
    const { id, createdAt: _createdAt, ...changes } = booking;
    void _createdAt;
    setUpdatingDeliveryId(id);
    try {
      const updated = await updateBooking(id, { ...changes, deliveryStatus: nextStatus });
      setBookings((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      await refreshCashbackAccount();
      toast.success(
        nextStatus === "delivered"
          ? "Order marked as delivered."
          : "Order returned to pending delivery."
      );
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Could not update delivery status.");
    } finally {
      setUpdatingDeliveryId(null);
    }
  }

  async function handlePaymentUpdate(booking: ChallengeBooking, status: "paid" | "partially_paid", amount?: number) {
    const { id, createdAt, ...changes } = booking;
    try {
      const updated = await updateBooking(id, {
        ...changes,
        paymentStatus: status,
        paymentAmount: status === "partially_paid" ? amount : undefined,
      });
      setBookings((current) => current.map((item) => item.id === updated.id ? updated : item));
      await refreshCashbackAccount();
      setPaymentUpdateId(null);
      setPaymentUpdateAmount("");
      toast.success(status === "paid" ? "Payment marked as paid." : "Partial payment recorded.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update payment status.");
    }
  }

  function savePartialPayment(booking: ChallengeBooking) {
    const amount = Number(paymentUpdateAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error("Enter a payment amount greater than zero.");
      return;
    }
    void handlePaymentUpdate(booking, "partially_paid", amount);
  }

  if (!checked || !student) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#FFF8ED] text-sm text-neutral-600">
        Loading your dashboard...
      </main>
    );
  }

  const bookedPacks = bookings
    .filter(
      (booking) =>
        booking.studentId === student.id &&
        booking.challengeTypeId === activeChallengeType?.id
    )
    .reduce((total, booking) => total + booking.packCount, 0);
  const remainingPacks = Math.max(0, 10 - bookedPacks);
  const editingBooking = bookings.find((booking) => booking.id === editingBookingId);
  const bookingFormPackLimit = Math.max(0, remainingPacks + (editingBooking?.packCount ?? 0));
  const activeBookings = bookings.filter(
    (booking) =>
      booking.studentId === student.id &&
      booking.challengeTypeId === activeChallengeType?.id
  );
  const collectedFund = activeBookings.reduce((total, booking) => {
    if (booking.paymentStatus === "paid") return total + booking.packCount * 500;
    if (booking.paymentStatus === "partially_paid") return total + (booking.paymentAmount ?? 0);
    return total;
  }, 0);
  const studentBookings = bookings.filter(
    (booking) => booking.studentId === student.id && booking.challengeTypeId === activeChallengeType?.id,
  );
  const mahallChallengeTypeIds = new Set(challengeTypes.filter((type) => type.name.trim().toLowerCase().startsWith("mahall")).map((type) => type.id));
  const studentCashbackBookings = bookings.filter((booking) => booking.studentId === student.id && mahallChallengeTypeIds.has(booking.challengeTypeId));

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#FFF8ED] text-[#2D160C]">
      <header className="px-3 pt-3 md:px-0 md:pt-0">
        <div className="relative h-36 w-full overflow-hidden rounded-2xl shadow-xs md:hidden">
          <Image
            src="/Image/mobile_banner.jpg"
            alt="Sheikh Fareed Auliya Da'wa College, Odamala"
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
        </div>
        <div className="relative hidden h-24 w-full overflow-hidden rounded-b-2xl shadow-xs md:block lg:h-28">
          <Image
            src="/Image/header_banner.jpg"
            alt="Sheikh Fareed Auliya Da'wa College, Odamala"
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
        </div>
      </header>
      <div className="flex justify-end px-4 pt-3 md:hidden"><InstallAppButton /></div>

      <div className="flex flex-1 md:pt-3">
        <aside className="hidden w-56 shrink-0 flex-col justify-between rounded-tr-2xl bg-[#F7DCC2] p-3 md:sticky md:top-0 md:flex md:h-[calc(100vh-7.75rem)]">
          <nav aria-label="Participant dashboard navigation" className="space-y-1.5 pt-2">
            <button
              type="button"
              onClick={() => navigateTo("home")}
              className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm transition-colors ${activeNav === "home" ? "bg-[#E6BE98] font-semibold text-black shadow-2xs" : "font-medium text-neutral-900 hover:bg-[#EED0B4] hover:text-black"}`}
            >
              <HugeiconsIcon icon={Home01Icon} size={19} strokeWidth={1.75} />
              Home
            </button>
            <button
              type="button"
              onClick={() => {
                setBookingMenuOpen((open) => !open);
                setActiveNav("booking");
                setBookingFormOpen(false);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm transition-colors ${activeNav !== "home" ? "bg-[#E6BE98] font-semibold text-black shadow-2xs" : "font-medium text-neutral-900 hover:bg-[#EED0B4] hover:text-black"}`}
            >
              <span className="flex items-center gap-3">
                <HugeiconsIcon icon={PackageIcon} size={19} strokeWidth={1.75} />
                My Booking
              </span>
              <HugeiconsIcon icon={ArrowDown01Icon} size={16} strokeWidth={1.75} className={`transition-transform ${bookingMenuOpen ? "rotate-180" : ""}`} />
            </button>
            {bookingMenuOpen && (
              <div className="space-y-1 pl-5 animate-in fade-in-0 slide-in-from-top-1 duration-150">
                <button type="button" onClick={() => navigateTo("booking")} className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs ${activeNav === "booking" ? "bg-[#E6BE98] font-semibold text-black" : "text-neutral-800 hover:bg-[#EED0B4]"}`}>
                  <HugeiconsIcon icon={Add01Icon} size={15} strokeWidth={1.75} /> Challenge Booking
                </button>
                <button type="button" onClick={() => navigateTo("order")} className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs ${activeNav === "order" ? "bg-[#E6BE98] font-semibold text-black" : "text-neutral-800 hover:bg-[#EED0B4]"}`}>
                  <HugeiconsIcon icon={Analytics01Icon} size={15} strokeWidth={1.75} /> Order
                </button>
                <button type="button" onClick={() => navigateTo("payment")} className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs ${activeNav === "payment" ? "bg-[#E6BE98] font-semibold text-black" : "text-neutral-800 hover:bg-[#EED0B4]"}`}>
                  <HugeiconsIcon icon={QrCodeIcon} size={15} strokeWidth={1.75} /> Payment
                </button>
                {hasCashbackMenu && (
                  <button type="button" onClick={() => navigateTo("cashback")} className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs ${activeNav === "cashback" ? "bg-[#E6BE98] font-semibold text-black" : "text-neutral-800 hover:bg-[#EED0B4]"}`}>
                    <CircleDollarSign size={15} /> Cashback
                  </button>
                )}
              </div>
            )}
          </nav>
          <div className="flex items-center justify-between gap-2 border-t border-black/10 pt-3">
            <div className="flex min-w-0 items-center gap-2 text-sm font-semibold">
              <HugeiconsIcon icon={UserIcon} size={18} strokeWidth={1.75} />
              <span className="truncate">{student.name}</span>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sign out"
              className="rounded-lg p-2 transition-colors hover:bg-[#EED0B4]"
            >
              <HugeiconsIcon icon={Logout01Icon} size={17} strokeWidth={1.75} />
            </button>
          </div>
        </aside>

        <main id="overview" className="min-w-0 flex-1 bg-white p-4 pb-24 sm:p-6 md:p-8">
          {activeNav === "home" ? (
          <div className="space-y-6">
            <div>
              <p className="mb-1 text-sm font-medium text-[#9B451C]">Participant Dashboard</p>
              <h1 className="font-sans text-3xl font-bold leading-tight tracking-tight text-black sm:text-4xl">
                Hi <span className="text-neutral-500">{student.name}</span>,
                <br />
                {activeChallengeType ? `${activeChallengeType.name} quota.` : "Welcome to your challenge dashboard."}
              </h1>
            </div>
            <section className="space-y-4 rounded-2xl border border-neutral-100 bg-[#FCFAF7] p-4 sm:p-5">
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <QuotaStat label="Packs" value="10" detail={`${activeChallengeType?.name ?? "Challenge"} quota`} className="bg-[#FCEBD8] text-[#9B451C]" />
                <QuotaStat label="Booked" value={String(bookedPacks)} detail="packs booked" className="bg-[#FBE7B8] text-[#8A5A10]" />
                <QuotaStat label="Delivered" value="0" detail="confirmed delivery" className="bg-[#FADBD2] text-[#A43B22]" />
                <QuotaStat label="Collected Fund" value={`₹${collectedFund.toLocaleString("en-IN")}`} detail="₹500 per pack" className="bg-[#F8DEC6] text-[#9B451C]" />
              </div>
              <div className="grid gap-4 lg:grid-cols-2">
                <Card className="rounded-2xl border-neutral-200 bg-white shadow-xs">
                  <CardHeader className="pb-3"><CardTitle className="text-base font-bold text-black">Your Details</CardTitle></CardHeader>
                  <CardContent className="grid gap-3 sm:grid-cols-2">
                    <Detail label="Name" value={student.name} />
                    <Detail label="Class" value={`Class ${student.studentClass}`} />
                    <Detail label="Admission Number" value={student.admissionNo} />
                    <Detail label="Phone Number" value={student.phoneNumber || "—"} />
                  </CardContent>
                </Card>
                <Card className="rounded-2xl border-neutral-200 bg-white shadow-xs">
                  <CardHeader className="pb-3"><CardTitle className="text-base font-bold text-black">My Booking</CardTitle></CardHeader>
                  <CardContent className="space-y-4">
                      <p className="text-sm text-neutral-600">View your quota and create a booking for {activeChallengeType?.name ?? "your challenge"}.</p>
                    <Button type="button" onClick={() => navigateTo("booking")} className="gap-2 rounded-xl bg-[#D14309] text-white hover:bg-[#B83906]">
                      <HugeiconsIcon icon={PackageIcon} size={17} strokeWidth={1.75} />
                      Open My Booking
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </section>
          </div>
          ) : activeNav === "booking" ? (
          <div className={bookingFormOpen ? "space-y-3" : "space-y-6"}>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="mb-1 text-sm font-medium text-[#9B451C]">My Booking</p>
                <h1 className="font-sans text-3xl font-bold leading-tight tracking-tight text-black sm:text-4xl">Challenge Booking</h1>
                <p className="mt-1 text-sm text-neutral-600">Create orders and manage your {activeChallengeType?.name ?? "challenge"} bookings.</p>
              </div>
              {activeNav === "booking" && !bookingFormOpen && (
                <Button type="button" onClick={() => { resetBookingForm(); setEditingBookingId(null); setBookingFormOpen(true); }} disabled={remainingPacks === 0} className="gap-2 rounded-xl bg-[#F28C00] text-black hover:bg-[#E27F00]">
                  <HugeiconsIcon icon={Add01Icon} size={18} strokeWidth={1.75} /> Add Item
                </Button>
              )}
            </div>

            {bookingFormOpen && activeNav === "booking" ? (
              <Card className="gap-0 overflow-hidden rounded-3xl border-[#E8CFAD] bg-white py-0 shadow-md shadow-[#9B451C]/5">
                <CardHeader className="relative overflow-hidden border-b border-[#E8CFAD]/70 bg-gradient-to-r from-[#FFF3DE] via-[#FFE8C2] to-[#F9DED2] px-5 py-5 sm:px-8 sm:py-6">
                  <svg aria-hidden="true" viewBox="0 0 280 140" className="pointer-events-none absolute -top-5 right-0 h-36 w-64 opacity-70">
                    <circle cx="210" cy="64" r="48" fill="#F5B942" fillOpacity=".34" />
                    <circle cx="244" cy="22" r="26" fill="#D94A1F" fillOpacity=".18" />
                    <circle cx="166" cy="111" r="20" fill="#B74225" fillOpacity=".16" />
                    <path d="M184 67h54l-7 39h-40l-7-39Z" fill="#D94A1F" fillOpacity=".14" />
                    <path d="m184 67 27-17 27 17" fill="none" stroke="#A63A1C" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M211 50v56" stroke="#A63A1C" strokeWidth="3" strokeOpacity=".55" />
                  </svg>
                  <div className="relative z-10 flex items-center gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/85 text-[#C1431C] shadow-sm ring-1 ring-white">
                      <Package size={23} strokeWidth={1.8} />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#A34722]">{activeChallengeType?.name ?? "Challenge"} Booking</p>
                      <CardTitle className="mt-0.5 text-xl font-bold tracking-tight text-[#2D160C]">{editingBookingId === null ? "Create Booking" : "Edit Booking"}</CardTitle>
                      <p className="mt-1 text-xs text-[#785B48]">Enter delivery and payment details for your order.</p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-5 sm:p-8">
                  <form onSubmit={handleCreateBooking} className="grid gap-x-5 gap-y-5 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label htmlFor="booking-name" className="flex items-center gap-1.5 text-sm font-semibold text-[#48200F]"><UserRound size={14} className="text-[#C1431C]" /> Name</label>
                      <Input id="booking-name" required value={bookingName} onChange={(event) => setBookingName(event.target.value)} placeholder="Enter name" className="h-11 rounded-xl border-[#E4D6C8] bg-[#FFFEFC] focus-visible:ring-[#D14309]" />
                    </div>
                    {isMahallQuota ? (
                      <>
                        <div className="space-y-1.5">
                          <label htmlFor="booking-house-name" className="flex items-center gap-1.5 text-sm font-semibold text-[#48200F]"><House size={14} className="text-[#C1431C]" /> House Name</label>
                          <Input id="booking-house-name" required value={bookingHouseName} onChange={(event) => setBookingHouseName(event.target.value)} placeholder="Enter house name" className="h-11 rounded-xl border-[#E4D6C8] bg-[#FFFEFC] focus-visible:ring-[#D14309]" />
                        </div>
                        <div className="space-y-1.5">
                          <label htmlFor="booking-mahall" className="flex items-center gap-1.5 text-sm font-semibold text-[#48200F]"><MapPin size={14} className="text-[#C1431C]" /> Mahall</label>
                          <Input id="booking-mahall" required value={bookingMahall} onChange={(event) => setBookingMahall(event.target.value)} placeholder="Enter mahall" className="h-11 rounded-xl border-[#E4D6C8] bg-[#FFFEFC] focus-visible:ring-[#D14309]" />
                        </div>
                      </>
                    ) : (
                      <div className="space-y-1.5">
                        <label htmlFor="booking-address" className="flex items-center gap-1.5 text-sm font-semibold text-[#48200F]"><MapPin size={14} className="text-[#C1431C]" /> Address</label>
                        <Input id="booking-address" required value={bookingAddress} onChange={(event) => setBookingAddress(event.target.value)} placeholder="Enter address" className="h-11 rounded-xl border-[#E4D6C8] bg-[#FFFEFC] focus-visible:ring-[#D14309]" />
                      </div>
                    )}
                    <div className="space-y-1.5">
                      <label htmlFor="booking-phone" className="flex items-center gap-1.5 text-sm font-semibold text-[#48200F]"><Phone size={14} className="text-[#C1431C]" /> Phone Number</label>
                      <Input id="booking-phone" type="tel" inputMode="tel" autoComplete="tel" required value={bookingPhone} onChange={(event) => { const value = event.target.value; setBookingPhone(value); if (whatsappSameAsPhone) setBookingWhatsapp(value); }} placeholder="Enter phone number" className="h-11 rounded-xl border-[#E4D6C8] bg-[#FFFEFC] focus-visible:ring-[#D14309]" />
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#FFF3DE] px-2.5 py-1.5 text-xs font-medium text-[#75411F]">
                        <input type="checkbox" checked={whatsappSameAsPhone} onChange={(event) => { const checked = event.target.checked; setWhatsappSameAsPhone(checked); setBookingWhatsapp(checked ? bookingPhone : ""); }} className="h-4 w-4 accent-[#D14309]" />
                        <MessageCircle size={13} className="text-[#C1431C]" /> WhatsApp number is the same
                      </label>
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="booking-whatsapp" className="flex items-center gap-1.5 text-sm font-semibold text-[#48200F]"><MessageCircle size={14} className="text-[#C1431C]" /> WhatsApp Number</label>
                      <Input id="booking-whatsapp" type="tel" inputMode="tel" autoComplete="tel" required disabled={whatsappSameAsPhone} value={bookingWhatsapp} onChange={(event) => setBookingWhatsapp(event.target.value)} placeholder="Enter WhatsApp number" className="h-11 rounded-xl border-[#E4D6C8] bg-[#FFFEFC] focus-visible:ring-[#D14309] disabled:bg-neutral-100" />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="booking-packs" className="flex items-center gap-1.5 text-sm font-semibold text-[#48200F]"><Package size={14} className="text-[#C1431C]" /> Order Count (up to {bookingFormPackLimit} packs)</label>
                      <Input id="booking-packs" type="number" min={1} max={bookingFormPackLimit} step={1} required value={packCount} onChange={(event) => setPackCount(event.target.value)} className="h-11 rounded-xl border-[#E4D6C8] bg-[#FFFEFC] focus-visible:ring-[#D14309]" />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="booking-payment-status" className="flex items-center gap-1.5 text-sm font-semibold text-[#48200F]"><CreditCard size={14} className="text-[#C1431C]" /> Payment</label>
                      <select id="booking-payment-status" required value={paymentStatus} onChange={(event) => setPaymentStatus(event.target.value as typeof paymentStatus)} className="h-11 w-full rounded-xl border border-[#E4D6C8] bg-[#FFFEFC] px-3 text-base text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D14309] sm:text-sm">
                        <option value="" disabled>Select payment status</option>
                        <option value="paid">Paid</option>
                        <option value="partially_paid">Partially Paid</option>
                        <option value="pay_later">Pay Later</option>
                      </select>
                    </div>
                    {paymentStatus === "partially_paid" && (
                      <div className="space-y-1.5">
                        <label htmlFor="booking-payment-amount" className="flex items-center gap-1.5 text-sm font-semibold text-[#48200F]"><CircleDollarSign size={14} className="text-[#C1431C]" /> Amount Paid</label>
                        <Input id="booking-payment-amount" type="number" min={0.01} step="0.01" required value={paymentAmount} onChange={(event) => setPaymentAmount(event.target.value)} placeholder="Enter amount paid" className="h-11 rounded-xl border-[#E4D6C8] bg-[#FFFEFC] focus-visible:ring-[#D14309]" />
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-2 border-t border-[#E8CFAD]/60 pt-4 sm:col-span-2">
                      <Button type="submit" disabled={bookingFormPackLimit === 0} className="h-10 w-[190px] justify-between gap-3 rounded-xl bg-gradient-to-r from-[#D14309] to-[#B83906] px-5 text-sm text-white shadow-sm hover:brightness-105">
                        <span>{editingBookingId === null ? "Submit Booking" : "Update Booking"}</span>
                        <CheckCircle2 size={18} strokeWidth={1.8} aria-hidden="true" />
                      </Button>
                      <Button type="button" variant="outline" onClick={() => { resetBookingForm(); setBookingFormOpen(false); setEditingBookingId(null); }} className="gap-2 rounded-xl">
                        <HugeiconsIcon icon={ArrowLeft02Icon} size={16} strokeWidth={1.75} /> Back
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            ) : (
            <section>
                <Card id="challenge-types" className="rounded-2xl border-0 bg-[#FBEAE8] shadow-none">
                  <CardHeader className="pb-2"><CardTitle className="text-base font-bold text-black">Challenge Booking</CardTitle></CardHeader>
                  <CardContent>
                    <div className="mb-4 flex items-center justify-between gap-3 rounded-xl bg-white/70 px-4 py-3">
                      <span className="font-semibold">{activeChallengeType?.name ?? "Challenge"}</span>
                      <span className="font-mono text-sm text-[#8A3A19]">{activeChallengeType?.serialCode || "Code not set"}</span>
                    </div>
                    <div className="hidden overflow-x-auto md:block">
                      <table className="w-full min-w-[1040px] text-left text-sm">
                        <thead><tr className="border-b border-black/10 text-xs font-semibold text-neutral-800">
                          <th className="px-3 py-3">si_no</th><th className="px-3 py-3">Name</th>{isMahallQuota ? <><th className="px-3 py-3">House Name</th><th className="px-3 py-3">Mahallu</th></> : <th className="px-3 py-3">Address</th>}<th className="px-3 py-3">Phone</th><th className="px-3 py-3">WhatsApp</th><th className="px-3 py-3">Order Count</th><th className="px-3 py-3">Payment</th><th className="px-3 py-3 text-right">Actions</th>
                        </tr></thead>
                        <tbody className="divide-y divide-black/5">
                          {activeBookings.length ? activeBookings.map((booking, index) => (
                            <tr key={booking.id} className="hover:bg-black/[0.03]">
                              <td className="px-3 py-3">{index + 1}</td><td className="px-3 py-3 font-medium">{booking.name || student.name}</td>{isMahallQuota ? <><td className="px-3 py-3">{booking.houseName || "—"}</td><td className="px-3 py-3">{booking.mahall || "—"}</td></> : <td className="px-3 py-3">{booking.address || "—"}</td>}<td className="px-3 py-3">{booking.phoneNo || student.phoneNumber || "—"}</td><td className="px-3 py-3">{booking.whatsappNo || "—"}</td><td className="px-3 py-3">{booking.packCount}</td><td className="px-3 py-3">{booking.paymentStatus === "paid" ? "Paid" : booking.paymentStatus === "partially_paid" ? `Partially Paid${typeof booking.paymentAmount === "number" ? ` (INR ${booking.paymentAmount.toFixed(2)})` : ""}` : booking.paymentStatus === "pay_later" ? "Pay Later" : typeof booking.paymentAmount === "number" ? `INR ${booking.paymentAmount.toFixed(2)}` : "—"}</td><td className="px-3 py-3 text-right"><div className="inline-flex items-center gap-1">
                                <button type="button" onClick={() => handleEditBooking(booking)} aria-label={`Edit booking ${booking.id}`} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-600 transition-colors hover:bg-amber-100 hover:text-amber-800"><Pencil size={15} strokeWidth={1.8} /></button>
                                <button type="button" onClick={() => handleDeleteBooking(booking.id)} aria-label={`Delete booking ${booking.id}`} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-600 transition-colors hover:bg-red-100 hover:text-red-700"><Trash2 size={15} strokeWidth={1.8} /></button>
                              </div></td>
                            </tr>
                          )) : <tr><td colSpan={isMahallQuota ? 9 : 8} className="px-3 py-12 text-center text-sm text-neutral-500">No bookings yet. Select Add Item to create one.</td></tr>}
                        </tbody>
                      </table>
                    </div>
                    <div className="space-y-3 md:hidden">
                      {activeBookings.length ? activeBookings.map((booking, index) => (
                        <article key={`mobile-${booking.id}`} className="rounded-2xl border border-[#E8CFAD] bg-white p-4 shadow-sm">
                          <div className="mb-3 flex items-start justify-between gap-3">
                            <div>
                              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#9B451C]">Booking #{index + 1}</p>
                              <h3 className="mt-1 font-semibold text-[#2D160C]">{booking.name || student.name}</h3>
                            </div>
                            <div className="flex gap-1">
                              <button type="button" onClick={() => handleEditBooking(booking)} aria-label={`Edit booking ${booking.id}`} className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-neutral-600 hover:bg-amber-100 hover:text-amber-800"><Pencil size={16} /></button>
                              <button type="button" onClick={() => handleDeleteBooking(booking.id)} aria-label={`Delete booking ${booking.id}`} className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-neutral-600 hover:bg-red-100 hover:text-red-700"><Trash2 size={16} /></button>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            {isMahallQuota ? (
                              <>
                                <MobileBookingDetail label="House Name" value={booking.houseName || "—"} />
                                <MobileBookingDetail label="Mahallu" value={booking.mahall || "—"} />
                              </>
                            ) : (
                              <MobileBookingDetail label="Address" value={booking.address || "—"} />
                            )}
                            <MobileBookingDetail label="Order Count" value={String(booking.packCount)} />
                            <MobileBookingDetail label="Phone" value={booking.phoneNo || student.phoneNumber || "—"} />
                            <MobileBookingDetail label="WhatsApp" value={booking.whatsappNo || "—"} />
                            <MobileBookingDetail label="Payment" value={booking.paymentStatus === "paid" ? "Paid" : booking.paymentStatus === "partially_paid" ? `Partially Paid${typeof booking.paymentAmount === "number" ? ` · INR ${booking.paymentAmount.toFixed(2)}` : ""}` : booking.paymentStatus === "pay_later" ? "Pay Later" : typeof booking.paymentAmount === "number" ? `INR ${booking.paymentAmount.toFixed(2)}` : "—"} />
                            <MobileBookingDetail label="Created" value={new Date(booking.createdAt).toLocaleDateString()} />
                          </div>
                        </article>
                      )) : (
                        <div className="rounded-2xl border border-dashed border-[#E8CFAD] bg-white/70 px-4 py-10 text-center text-sm text-neutral-500">
                          No bookings yet. Select Add Item to create one.
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
            </section>
            )}
          </div>
          ) : activeNav === "order" ? (
            <section className="space-y-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B94B19]">My Booking</p>
                  <h1 className="mt-1 text-2xl font-bold text-[#2D160C]">Orders</h1>
                  <p className="mt-1 text-sm text-neutral-600">Your booked packs and delivery status.</p>
                </div>
                <div className="flex min-w-44 items-center gap-3 rounded-2xl border border-[#E8CFAD] bg-white px-4 py-3 shadow-sm">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E84143] text-white"><Package size={19} /></span>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-neutral-500">Total orders</p>
                    <p className="text-xl font-bold leading-tight text-[#2D160C]">{studentBookings.length}</p>
                  </div>
                </div>
              </div>

              {studentBookings.length ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {studentBookings.map((booking) => {
                    const orderType = challengeTypes.find((type) => type.id === booking.challengeTypeId);
                    const delivered = booking.deliveryStatus === "delivered";
                    const paymentLabel = booking.paymentStatus === "paid"
                      ? "Paid"
                      : booking.paymentStatus === "partially_paid"
                        ? `Partially paid${typeof booking.paymentAmount === "number" ? ` · INR ${booking.paymentAmount.toFixed(2)}` : ""}`
                        : booking.paymentStatus === "pay_later"
                          ? "Pay later"
                          : typeof booking.paymentAmount === "number"
                            ? `INR ${booking.paymentAmount.toFixed(2)}`
                            : "Not set";
                    const paymentTone = booking.paymentStatus === "paid"
                      ? "bg-emerald-50 text-emerald-800"
                      : booking.paymentStatus === "partially_paid"
                        ? "bg-amber-50 text-amber-800"
                        : "bg-[#FFF2E0] text-[#8A3A19]";

                    return (
                      <article key={booking.id} className="overflow-hidden rounded-2xl border border-[#E8CFAD] bg-white shadow-sm">
                        <div className="flex items-start justify-between gap-3 bg-gradient-to-r from-[#FFF0D9] via-[#FFF8ED] to-[#FBEAE8] p-4">
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#C6410A] shadow-sm"><Package size={19} /></span>
                            <div className="min-w-0">
                              <p className="text-[10px] font-semibold uppercase tracking-wide text-[#9B451C]">Order #{booking.id}</p>
                              <h2 className="truncate font-bold text-[#2D160C]">{orderType?.name ?? "Challenge"}</h2>
                            </div>
                          </div>
                          <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${paymentTone}`}><CreditCard size={12} className="mr-1 inline" />{paymentLabel}</span>
                        </div>
                        <div className="space-y-3 p-4">
                          <div className="flex items-center justify-between rounded-xl bg-[#FFF8ED] px-3 py-2.5">
                            <span className="text-xs text-neutral-600">Pack quantity</span>
                            <span className="text-sm font-bold text-[#2D160C]">{booking.packCount} {booking.packCount === 1 ? "pack" : "packs"}</span>
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <MobileBookingDetail label="Name" value={booking.name || student.name} />
                            <MobileBookingDetail label="Phone" value={booking.phoneNo || student.phoneNumber || "—"} />
                          </div>
                          <div className="flex items-center justify-between gap-3 border-t border-[#F1E4D4] pt-3">
                            <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${delivered ? "text-emerald-700" : "text-amber-800"}`}>
                              {delivered ? <CheckCircle2 size={15} /> : <Truck size={15} />}
                              {delivered ? "Delivered" : "Awaiting delivery"}
                            </span>
                            <Button type="button" size="sm" disabled={updatingDeliveryId === booking.id} onClick={() => void handleToggleDelivery(booking)} className={`h-8 gap-1.5 rounded-lg px-3 text-xs text-white ${delivered ? "bg-emerald-700 hover:bg-emerald-800" : "bg-[#D14309] hover:bg-[#B83906]"}`}>
                              {updatingDeliveryId === booking.id ? "Updating..." : delivered ? <><CheckCircle2 size={14} /> Delivered</> : <><Truck size={14} /> Mark delivered</>}
                            </Button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-[#E8CFAD] bg-white/70 p-8 text-center">
                  <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF0D9] text-[#C6410A]"><Package size={22} /></span>
                  <h2 className="font-semibold text-[#2D160C]">No booked orders yet</h2>
                  <p className="mt-1 text-sm text-neutral-600">Your challenge bookings will appear here.</p>
                  <Button type="button" onClick={() => navigateTo("booking")} className="mt-4 gap-2 rounded-xl bg-[#D14309] text-white hover:bg-[#B83906]"><Package size={15} /> Go to Challenge Booking</Button>
                </div>
              )}
            </section>
          ) : activeNav === "payment" ? (
            <section className="space-y-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B94B19]">My Booking</p>
                <h1 className="mt-1 text-2xl font-bold text-[#2D160C]">Payments</h1>
                <p className="mt-1 text-sm text-neutral-600">Payment status for each of your bookings.</p>
              </div>
              <div className="overflow-hidden rounded-2xl border border-[#E8CFAD] bg-white shadow-sm">
                {studentBookings.length ? studentBookings.map((booking) => {
                  const paid = booking.paymentStatus === "paid";
                  const partial = booking.paymentStatus === "partially_paid";
                  const tone = paid
                    ? { row: "bg-emerald-50/70", stripe: "bg-emerald-500", badge: "bg-emerald-100 text-emerald-800", label: "Fully paid" }
                    : partial
                      ? { row: "bg-amber-50/70", stripe: "bg-amber-400", badge: "bg-amber-100 text-amber-900", label: "Partially paid" }
                      : { row: "bg-red-50/70", stripe: "bg-red-500", badge: "bg-red-100 text-red-800", label: "Pay later" };
                  const orderType = challengeTypes.find((type) => type.id === booking.challengeTypeId);
                  return (
                    <article key={booking.id} className={`relative flex flex-col gap-3 border-b border-[#F1E4D4] px-4 py-4 last:border-b-0 sm:flex-row sm:items-center sm:justify-between sm:px-5 ${tone.row}`}>
                      <span className={`absolute inset-y-0 left-0 w-1 ${tone.stripe}`} />
                      <div className="min-w-0 pl-2">
                        <p className="truncate font-semibold text-[#2D160C]">{booking.name || student.name}</p>
                        <p className="mt-1 text-xs text-neutral-600">Order #{booking.id} · {orderType?.name ?? "Challenge"} · {booking.packCount} {booking.packCount === 1 ? "pack" : "packs"}</p>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-3 pl-2 sm:justify-end sm:pl-0">
                        <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${tone.badge}`}>
                          {tone.label}{partial && typeof booking.paymentAmount === "number" ? ` · INR ${booking.paymentAmount.toFixed(2)}` : ""}
                        </span>
                        <span className="min-w-24 text-right text-xs font-medium text-neutral-600">
                          {paid ? "Complete" : partial ? "Balance due" : "Awaiting payment"}
                        </span>
                        {!paid && (
                          <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
                            {paymentUpdateId === booking.id ? (
                              <>
                                <Input aria-label={`Partial payment amount for order ${booking.id}`} type="number" min="0.01" step="0.01" value={paymentUpdateAmount} onChange={(event) => setPaymentUpdateAmount(event.target.value)} placeholder="Amount paid" className="h-8 w-32 rounded-lg border-amber-200 bg-white text-xs" />
                                <Button type="button" size="sm" onClick={() => savePartialPayment(booking)} className="h-8 rounded-lg bg-amber-500 px-3 text-xs text-white hover:bg-amber-600">Save</Button>
                                <button type="button" onClick={() => { setPaymentUpdateId(null); setPaymentUpdateAmount(""); }} className="text-xs font-medium text-neutral-600 hover:text-black">Cancel</button>
                              </>
                            ) : (
                              <>
                                <Button type="button" size="sm" onClick={() => handlePaymentUpdate(booking, "paid")} className="h-8 rounded-lg bg-emerald-600 px-3 text-xs text-white hover:bg-emerald-700">Mark paid</Button>
                                {!partial && <Button type="button" size="sm" variant="outline" onClick={() => { setPaymentUpdateId(booking.id); setPaymentUpdateAmount(""); }} className="h-8 rounded-lg border-amber-300 px-3 text-xs text-amber-900 hover:bg-amber-100">Pay partially</Button>}
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </article>
                  );
                }) : (
                  <div className="px-5 py-12 text-center">
                    <CreditCard className="mx-auto mb-3 text-[#C1431C]" size={24} />
                    <p className="font-semibold text-[#2D160C]">No payments to show</p>
                    <p className="mt-1 text-sm text-neutral-600">Your booking payment statuses will appear here.</p>
                  </div>
                )}
              </div>
            </section>
          ) : activeNav === "cashback" && hasCashbackMenu ? (
            <section className="space-y-5">
              {(() => {
                const getOrderCashback = (booking: ChallengeBooking) => {
                  return booking.paymentStatus === "paid" ? 10 : 5;
                };

                const claimedCashback = studentCashbackBookings.reduce(
                  (sum, booking) => sum + (booking.cashbackClaimed ? 10 : 0),
                  0
                );
                const totalCashback = cashbackAccount?.earnedAmount ?? claimedCashback;
                const withdrawnCashback = cashbackAccount?.paidAmount ?? 0;
                const withdrawableCashback = Math.max(0, totalCashback - withdrawnCashback);

                async function handleClaimCashback(bookingId: number) {
                  if (!student) return;
                  try {
                    const result = await claimBookingCashback(bookingId, student.id);
                    setBookings((current) =>
                      current.map((item) => (item.id === result.booking.id ? result.booking : item))
                    );
                    setCashbackAccount(result.account);
                    toast.success("10rs saved to your account for withdraw!");
                  } catch (error) {
                    toast.error(error instanceof Error ? error.message : "Could not claim cashback.");
                  }
                }

                return (
                  <>
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B94B19]">My Booking</p>
                        <h1 className="mt-1 text-2xl font-bold text-[#2D160C]">Cashback</h1>
                        <p className="mt-1 text-sm text-neutral-600">Fill each card bar to 10rs, then swipe to save to your account for withdraw.</p>
                      </div>
                      <div className="flex min-w-52 items-center gap-3 rounded-2xl border border-[#E8CFAD] bg-white px-4 py-3 shadow-sm">
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#D14309] text-white"><CircleDollarSign size={19} /></span>
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wide text-neutral-500">Account Balance (Withdraw)</p>
                          <p className="text-xl font-bold leading-tight text-[#2D160C]">{withdrawableCashback}rs</p>
                          <p className="mt-1 text-[11px] text-neutral-500">Saved {totalCashback}rs · Withdrawn {withdrawnCashback}rs</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-center gap-4 rounded-2xl border border-[#E8CFAD] bg-white p-5 sm:flex-row">
                      <div className="rounded-xl border border-[#F3E4CF] bg-white p-3"><QRCodeSVG value={mahallQrPayload(student.id)} size={144} level="M" includeMargin /></div>
                      <div className="text-center sm:text-left">
                        <h2 className="font-semibold text-[#2D160C]">Your Mahall cashback QR</h2>
                        <p className="mt-1 max-w-md text-sm text-neutral-600">Show this QR to an owner or administrator to withdraw your saved cashback balance.</p>
                        <p className="mt-3 text-sm font-medium text-[#8A4E24]">{totalCashback === 0 ? "No cashback saved yet — reach 10rs and swipe a card" : withdrawableCashback === 0 ? "All saved cashback withdrawn" : `${withdrawableCashback}rs ready to withdraw`}</p>
                      </div>
                    </div>

                    {studentCashbackBookings.length ? (
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {studentCashbackBookings.map((booking, index) => {
                          const cbTotal = getOrderCashback(booking);
                          const orderType = challengeTypes.find((type) => type.id === booking.challengeTypeId);
                          const delivered = booking.deliveryStatus === "delivered";
                          const isPaid = booking.paymentStatus === "paid";
                          const isFull = cbTotal >= 10;
                          const canSwipe = isFull && delivered;
                          const isClaimed = Boolean(booking.cashbackClaimed);

                          return (
                            <article key={`cashback-${booking.id}`} className="flex flex-col justify-between rounded-2xl border border-[#E8CFAD] bg-white p-5 shadow-sm">
                              <div>
                                <div className="flex items-start justify-between gap-3">
                                  <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#9B451C]">
                                      Order #{index + 1} · {orderType?.name ?? "Mahall"}
                                    </p>
                                    <h3 className="mt-1 text-base font-bold text-[#2D160C]">
                                      {booking.name || student.name}
                                    </h3>
                                    <p className="text-xs text-neutral-500">
                                      {booking.packCount} {booking.packCount === 1 ? "pack" : "packs"}
                                    </p>
                                  </div>
                                  <span className={`rounded-xl px-3 py-1.5 text-lg font-extrabold ${isClaimed ? "bg-emerald-50 text-emerald-700" : isFull ? "bg-amber-100 text-[#D14309]" : "bg-[#FFF2E0] text-[#D14309]"}`}>
                                    {cbTotal}/10rs
                                  </span>
                                </div>

                                <div className="mt-4 flex flex-wrap gap-2">
                                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${isPaid ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>
                                    {isPaid ? "Paid (10rs)" : "Order Created (5rs)"}
                                  </span>
                                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${delivered ? "bg-emerald-50 text-emerald-700" : "bg-neutral-100 text-neutral-600"}`}>
                                    {delivered ? "Delivered" : "Delivery Pending"}
                                  </span>
                                </div>
                              </div>

                              <div className="mt-4 border-t border-[#F3E4CF] pt-3.5">
                                <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold">
                                  <span className={isClaimed ? "text-emerald-700" : "text-[#8A4E24]"}>
                                    {isClaimed ? "Saved to Account" : canSwipe ? "Ready to Swipe" : isFull ? "Waiting for Delivery" : `Progress (${cbTotal}/10rs)`}
                                  </span>
                                  <span className="text-neutral-500">{Math.min(100, cbTotal * 10)}%</span>
                                </div>
                                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F6EBDC]">
                                  <div
                                    className={`h-full rounded-full transition-all duration-300 ${isClaimed ? "bg-emerald-500" : isFull ? "bg-gradient-to-r from-[#D14309] to-[#F59E0B]" : "bg-[#D14309]"}`}
                                    style={{ width: `${Math.min(100, cbTotal * 10)}%` }}
                                  />
                                </div>

                                {isClaimed ? (
                                  <div className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-emerald-50 px-3 py-2.5 text-xs font-bold text-emerald-700">
                                    <CheckCircle2 size={16} />
                                    <span>10rs Saved to Account for Withdraw</span>
                                  </div>
                                ) : canSwipe ? (
                                  <div className="mt-3">
                                    <SwipeToClaimBar onClaim={() => handleClaimCashback(booking.id)} />
                                  </div>
                                ) : (
                                  <p className="mt-2.5 text-center text-[11px] text-neutral-500">
                                    {isFull ? "Swipe unlocks after order is delivered" : "Pay full to reach 10rs (money unlocks after delivery)"}
                                  </p>
                                )}
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-dashed border-[#E8CFAD] bg-white p-10 text-center">
                        <CircleDollarSign className="mx-auto mb-3 text-[#D14309]" size={26} />
                        <p className="text-lg font-bold text-[#2D160C]">0rs</p>
                        <p className="mt-1 text-sm text-neutral-600">No orders yet. Add an order to start earning cashback.</p>
                      </div>
                    )}
                  </>
                );
              })()}
            </section>
          ) : (
            <div className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl border border-dashed border-neutral-200 bg-[#FCFAF7] p-8 text-center">
              <HugeiconsIcon
                icon={QrCodeIcon}
                size={30}
                strokeWidth={1.6}
                className="mb-3 text-[#C14A18]"
              />
              <h1 className="text-2xl font-bold text-black">
                Payments
              </h1>
              <p className="mt-2 text-sm text-neutral-600">This section is coming soon.</p>
            </div>
          )}
        </main>
      </div>

      <nav aria-label="Mobile dashboard navigation" className="fixed right-3 bottom-3 left-3 z-40 flex items-center justify-around rounded-2xl border border-neutral-200 bg-white p-1.5 shadow-lg md:hidden">
        <button type="button" onClick={() => navigateTo("home")} className={`flex flex-col items-center gap-1 rounded-xl px-5 py-2 text-xs ${activeNav === "home" ? "bg-[#E6BE98] font-semibold text-black" : "font-medium text-neutral-800"}`}>
          <HugeiconsIcon icon={Home01Icon} size={18} strokeWidth={1.75} />
          Home
        </button>
        <button type="button" onClick={() => navigateTo("booking")} className={`flex flex-col items-center gap-1 rounded-xl px-5 py-2 text-xs ${activeNav === "booking" ? "bg-[#E6BE98] font-semibold text-black" : "font-medium text-neutral-800 hover:bg-[#EED0B4]"}`}>
          <HugeiconsIcon icon={PackageIcon} size={18} strokeWidth={1.75} />
          My Booking
        </button>
        <button type="button" onClick={() => setMoreMenuOpen((open) => !open)} aria-expanded={moreMenuOpen} aria-haspopup="menu" className={`flex flex-col items-center gap-1 rounded-xl px-5 py-2 text-xs ${moreMenuOpen ? "bg-[#E6BE98] font-semibold text-black" : "font-medium text-neutral-800 hover:bg-[#EED0B4]"}`}>
          <MoreHorizontal size={19} strokeWidth={2} />
          More
        </button>
      </nav>
      {moreMenuOpen && (
        <>
          <button type="button" aria-label="Close more menu" onClick={() => setMoreMenuOpen(false)} className="fixed inset-0 z-40 bg-black/10 md:hidden" />
          <div role="menu" className="fixed right-4 bottom-20 z-50 w-52 rounded-2xl border border-[#E8CFAD] bg-white p-1.5 shadow-xl md:hidden">
            <button type="button" role="menuitem" onClick={() => navigateTo("order")} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-neutral-800 hover:bg-[#FFF2E0]">
              <HugeiconsIcon icon={Analytics01Icon} size={17} strokeWidth={1.75} /> Order
            </button>
            <button type="button" role="menuitem" onClick={() => navigateTo("payment")} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-neutral-800 hover:bg-[#FFF2E0]">
              <HugeiconsIcon icon={QrCodeIcon} size={17} strokeWidth={1.75} /> Payment
            </button>
            {hasCashbackMenu && (
              <button type="button" role="menuitem" onClick={() => navigateTo("cashback")} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-neutral-800 hover:bg-[#FFF2E0]">
                <CircleDollarSign size={17} /> Cashback
              </button>
            )}
            <div className="my-1 border-t border-neutral-100" />
            <button type="button" role="menuitem" onClick={handleSignOut} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#A92A1D] hover:bg-red-50">
              <HugeiconsIcon icon={Logout01Icon} size={17} strokeWidth={1.75} /> Sign Out
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-[#FFF8ED] px-4 py-3">
      <p className="text-xs font-medium text-neutral-600">{label}</p>
      <p className="mt-1 font-semibold">{value}</p>
    </div>
  );
}

function MobileBookingDetail({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-xl bg-[#FFF8ED] px-3 py-2.5">
      <p className="text-[10px] font-medium uppercase tracking-wide text-neutral-500">{label}</p>
      <p className="mt-1 break-words text-xs font-medium text-[#2D160C]">{value}</p>
    </div>
  );
}

function QuotaStat({
  label,
  value,
  detail,
  className,
}: {
  label: string;
  value: string;
  detail: string;
  className: string;
}) {
  return (
    <div className={`rounded-2xl p-4 ${className}`}>
      <p className="text-xs font-medium">{label}</p>
      <p className="mt-2 text-3xl font-bold text-black">{value}</p>
      <p className="mt-1 text-xs text-neutral-600">{detail}</p>
    </div>
  );
}

function SwipeToClaimBar({ onClaim }: { onClaim: () => Promise<void> }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [claiming, setClaiming] = useState(false);

  const updateFromClientX = (clientX: number) => {
    const track = trackRef.current;
    if (!track) return 0;
    const rect = track.getBoundingClientRect();
    const knobWidth = 40;
    const maxDistance = Math.max(1, rect.width - knobWidth - 8);
    const offset = Math.max(0, Math.min(maxDistance, clientX - rect.left - 4 - knobWidth / 2));
    const ratio = offset / maxDistance;
    setProgress(ratio);
    return ratio;
  };

  const finishDrag = async (ratio: number) => {
    setDragging(false);
    if (ratio >= 0.8 && !claiming) {
      setProgress(1);
      setClaiming(true);
      await onClaim();
      setClaiming(false);
      setProgress(0);
      return;
    }
    setProgress(0);
  };

  return (
    <div
      ref={trackRef}
      onPointerDown={(event) => {
        if (claiming) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        setDragging(true);
        updateFromClientX(event.clientX);
      }}
      onPointerMove={(event) => {
        if (!dragging || claiming) return;
        updateFromClientX(event.clientX);
      }}
      onPointerUp={(event) => {
        if (!dragging) return;
        const ratio = updateFromClientX(event.clientX);
        void finishDrag(ratio);
      }}
      onPointerCancel={() => {
        setDragging(false);
        setProgress(0);
      }}
      className="relative flex h-12 select-none touch-none items-center overflow-hidden rounded-full bg-gradient-to-r from-[#FFF0D9] to-[#FCE2C2] p-1 ring-1 ring-[#E8CFAD]"
    >
      <div
        className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#D14309] to-[#F59E0B] transition-[width] duration-75"
        style={{ width: `${Math.round(progress * 100)}%`, opacity: 0.22 + progress * 0.5 }}
      />
      <div
        className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#D14309] text-white shadow-md transition-transform duration-75"
        style={{
          transform: `translateX(${trackRef.current ? Math.round(progress * Math.max(0, trackRef.current.clientWidth - 48)) : 0}px)`,
        }}
      >
        <ChevronsRight size={18} />
      </div>
      <span className="pointer-events-none absolute inset-0 flex items-center justify-center pl-8 text-xs font-bold text-[#7D3214]">
        {claiming ? "Saving 10rs..." : "Swipe to save 10rs"}
      </span>
    </div>
  );
}
