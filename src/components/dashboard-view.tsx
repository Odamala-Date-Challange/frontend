"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { QRCodeSVG } from "qrcode.react";
import { ScanLine, CircleDollarSign, MoreHorizontal } from "lucide-react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Add01Icon,
  Analytics01Icon,
  ArrowDown01Icon,
  Calendar01Icon,
  CheckmarkCircle02Icon,
  Clock01Icon,
  Copy01Icon,
  Delete02Icon,
  Home01Icon,
  Logout01Icon,
  PackageIcon,
  QrCodeIcon,
  RefreshIcon,
  Settings01Icon,
  UserGroupIcon,
  UserIcon,
  WhatsappIcon,
} from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { InstallAppButton } from "@/components/install-app-button";
import { CashbackAdminView } from "@/components/cashback-admin-view";
import { CashbackAccount, getCashbackAccounts } from "@/lib/cashback";
import { clearSession, getSession, UserSession } from "@/lib/session";
import {
  getStudents,
  removeStudent,
  StudentEntry,
  updateStudentRoles,
} from "@/lib/students";
import {
  addChallengeType,
  ChallengeType,
  getChallengeTypes,
  removeChallengeType,
} from "@/lib/challenge-types";
import { cn } from "@/lib/utils";
import { ChallengeBooking, getBookings } from "@/lib/bookings";
import { addOwner, deleteOwner, getOwners, OwnerAccount } from "@/lib/owners";
import {
  connectWhatsapp,
  getPendingWhatsappMessages,
  getWhatsappStatus,
  getWhatsappTemplate,
  requestWhatsappPairingCode,
  saveWhatsappTemplate,
  sendPendingWhatsappMessages,
  sendWhatsappMessage,
  stopWhatsappConnection,
  WhatsappPendingSummary,
  WhatsappStatusResponse,
  WhatsappTemplate,
  WhatsappTemplateEvent,
} from "@/lib/whatsapp";

type NavTab = "home" | "user" | "user-roles" | "user-settings" | "whatsapp" | "challenge" | "class-base" | "cashback" | "scan";

const NAV_ITEMS = [
  { id: "home" as const, label: "Home", icon: Home01Icon },
  { id: "user" as const, label: "User", icon: UserIcon },
  { id: "whatsapp" as const, label: "WhatsApp", icon: WhatsappIcon },
  { id: "challenge" as const, label: "Chalange", icon: Analytics01Icon },
];

export function DashboardView() {
  const router = useRouter();
  const [session, setSession] = useState<UserSession | null>(null);
  const [checked, setChecked] = useState(false);
  const [activeTab, setActiveTab] = useState<NavTab>("home");
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [challengeMenuOpen, setChallengeMenuOpen] = useState(false);
  const [selectedClass, setSelectedClass] = useState<number | null>(null);
  const [classBaseQuota, setClassBaseQuota] = useState<"mahall" | "individual">("mahall");
  const [progressCategory, setProgressCategory] = useState<"mahall" | "individual">("mahall");
  const [openRoleDropdown, setOpenRoleDropdown] = useState<{
    studentId: number;
    top: number;
    left: number;
  } | null>(null);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [students, setStudents] = useState<StudentEntry[]>([]);
  const [selectedStudentIds, setSelectedStudentIds] = useState<number[]>([]);
  const [bulkRole, setBulkRole] = useState("");
  const [challengeTypes, setChallengeTypes] = useState<ChallengeType[]>([]);
  const [challengeBookings, setChallengeBookings] = useState<ChallengeBooking[]>([]);
  const [cashbackAccounts, setCashbackAccounts] = useState<CashbackAccount[]>([]);
  const [selectedChallengeTypeId, setSelectedChallengeTypeId] = useState<number | null>(null);
  const [selectedChallengeStudentId, setSelectedChallengeStudentId] = useState<number | null>(null);
  const [challengeSearch, setChallengeSearch] = useState("");
  const [todayDate, setTodayDate] = useState("");
  const [typeName, setTypeName] = useState("");
  const [typeSerialCode, setTypeSerialCode] = useState("");
  const [owners, setOwners] = useState<OwnerAccount[]>([]);
  const [ownerModalOpen, setOwnerModalOpen] = useState(false);
  const [ownerUsername, setOwnerUsername] = useState("");
  const [ownerPassword, setOwnerPassword] = useState("");
  const [ownerSaving, setOwnerSaving] = useState(false);
  const [whatsappStatus, setWhatsappStatus] = useState<WhatsappStatusResponse>({
    status: "disconnected",
    qr: null,
    connectedAt: null,
    phoneNumber: null,
    pushName: null,
    lastError: null,
  });
  const [whatsappLoading, setWhatsappLoading] = useState(false);
  const [whatsappTemplateEvent, setWhatsappTemplateEvent] = useState<WhatsappTemplateEvent>("booking");
  const [whatsappTemplates, setWhatsappTemplates] = useState<Record<WhatsappTemplateEvent, WhatsappTemplate>>({
    booking: { imageUrl: "", message: "", packTemplates: [], updatedAt: null },
    payment_receipt: { imageUrl: "", message: "", packTemplates: [], updatedAt: null },
  });
  const activeWhatsappTemplate = whatsappTemplates[whatsappTemplateEvent];
  const [whatsappTemplateSaving, setWhatsappTemplateSaving] = useState(false);
  const [whatsappTestPhone, setWhatsappTestPhone] = useState("");
  const [whatsappSendingTest, setWhatsappSendingTest] = useState(false);
  const [whatsappPending, setWhatsappPending] = useState<WhatsappPendingSummary | null>(null);
  const [whatsappScanning, setWhatsappScanning] = useState(false);
  const [whatsappSendingAll, setWhatsappSendingAll] = useState(false);
  const [whatsappPairPhone, setWhatsappPairPhone] = useState("");
  const [whatsappPairCode, setWhatsappPairCode] = useState<string | null>(null);
  const [whatsappPairLoading, setWhatsappPairLoading] = useState(false);

  useEffect(() => {
    let isActive = true;
    void (async () => {
      const current = getSession();
      if (current?.loginType === "student") {
        router.replace("/student-dashboard");
        return;
      }
      if (!current || current.loginType !== "personal") {
        router.replace("/login");
        return;
      }
      setTodayDate(new Date().toDateString());
      try {
        const [initialStudents, initialTypes] = await Promise.all([getStudents(), getChallengeTypes()]);
        if (!isActive) return;
        setStudents(initialStudents);
        setChallengeTypes(initialTypes);
        setSelectedChallengeTypeId(null);
        const bookingsByStudent = await Promise.allSettled(initialStudents.map((student) => getBookings(student.id)));
        if (!isActive) return;
        setChallengeBookings(bookingsByStudent.flatMap((result) => result.status === "fulfilled" ? result.value : []));
        const accounts = current.accessToken ? await getCashbackAccounts(current.accessToken) : [];
        if (!isActive) return;
        setCashbackAccounts(accounts);
      } catch (error) {
        if (isActive) toast.error(error instanceof Error ? error.message : "Could not load database records.");
      }
      if (!isActive) return;
      setSession(current);
      setChecked(true);
    })();
    return () => { isActive = false; };
  }, [router]);

  useEffect(() => {
    if (activeTab !== "user-settings" || !session?.accessToken) return;
    let isActive = true;
    void getOwners(session.accessToken)
      .then((accounts) => { if (isActive) setOwners(accounts); })
      .catch((error: unknown) => { if (isActive) toast.error(error instanceof Error ? error.message : "Could not load owner accounts."); });
    return () => { isActive = false; };
  }, [activeTab, session?.accessToken]);

  async function handleCreateChallengeType(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!typeName.trim()) {
      toast.error("Please enter a challenge type name.");
      return;
    }
    if (!typeSerialCode.trim()) {
      toast.error("Please enter a serial code.");
      return;
    }
    try {
      const created = await addChallengeType({ name: typeName.trim(), serialCode: typeSerialCode.trim() });
      setChallengeTypes((prev) => [created, ...prev]);
      setSelectedChallengeTypeId((current) => current ?? created.id);
      setTypeName("");
      setTypeSerialCode("");
      toast.success("Challenge type created!");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not save challenge type."); }
  }

  async function handleDeleteChallengeType(id: number) {
    try {
      const updated = await removeChallengeType(id);
      setChallengeTypes(updated);
      toast.success("Challenge type deleted.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not delete challenge type."); }
  }

  async function handleCreateOwner(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session?.accessToken || !session.isAdmin) {
      toast.error("Sign in with the administrator account to manage owners.");
      return;
    }
    setOwnerSaving(true);
    try {
      const owner = await addOwner(ownerUsername.trim(), ownerPassword, session.accessToken);
      setOwners((current) => [owner, ...current]);
      setOwnerUsername("");
      setOwnerPassword("");
      setOwnerModalOpen(false);
      toast.success("Owner account created.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create owner account.");
    } finally { setOwnerSaving(false); }
  }

  async function handleDeleteOwner(owner: OwnerAccount) {
    if (!session?.accessToken || !session.isAdmin) return;
    if (!window.confirm(`Remove owner account “${owner.username}”?`)) return;
    try {
      await deleteOwner(owner.id, session.accessToken);
      setOwners((current) => current.filter((item) => item.id !== owner.id));
      toast.success("Owner account removed.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not remove owner account."); }
  }

  useEffect(() => {
    if (activeTab !== "whatsapp" || !session?.isAdmin) return;
    let isActive = true;
    let previousStatus: WhatsappStatusResponse["status"] | null = null;
    let timer: number | undefined;

    const syncWhatsapp = async (autoConnectIfDisconnected: boolean) => {
      try {
        let next = await getWhatsappStatus();
        if (!isActive) return;
        if (autoConnectIfDisconnected && next.status === "disconnected") {
          next = await connectWhatsapp(false);
          if (!isActive) return;
        }
        if (previousStatus && previousStatus !== "connected" && next.status === "connected") {
          toast.success("WhatsApp device connected!");
        }
        previousStatus = next.status;
        setWhatsappStatus(next);
      } catch (error) {
        if (isActive && autoConnectIfDisconnected) {
          toast.error(error instanceof Error ? error.message : "Could not check WhatsApp status.");
        }
      } finally {
        if (isActive) {
          const delayMs = previousStatus === "connected" ? 15000 : 3000;
          timer = window.setTimeout(() => void syncWhatsapp(false), delayMs);
        }
      }
    };

    void (async () => {
      await syncWhatsapp(true);
      try {
        const [bookingTemplate, receiptTemplate] = await Promise.all([
          getWhatsappTemplate("booking"),
          getWhatsappTemplate("payment_receipt"),
        ]);
        if (!isActive) return;
        setWhatsappTemplates({ booking: bookingTemplate, payment_receipt: receiptTemplate });
      } catch {
        // Template may not be configured yet if DB is unavailable.
      }
    })();

    return () => {
      isActive = false;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [activeTab, session?.isAdmin]);

  async function handleStopWhatsappConnection() {
    setWhatsappLoading(true);
    try {
      const next = await stopWhatsappConnection();
      setWhatsappStatus(next);
      toast.success("WhatsApp connection stopped.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not stop WhatsApp connection.");
    } finally {
      setWhatsappLoading(false);
    }
  }

  async function handleRefreshQr() {
    setWhatsappLoading(true);
    setWhatsappPairCode(null);
    try {
      const next = await connectWhatsapp(true);
      setWhatsappStatus(next);
      toast("QR code refreshed");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not refresh WhatsApp QR code.");
    } finally {
      setWhatsappLoading(false);
    }
  }

  async function handleRequestPairCode(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!whatsappPairPhone.trim()) {
      toast.error("Enter your WhatsApp phone number first.");
      return;
    }
    setWhatsappPairLoading(true);
    setWhatsappPairCode(null);
    try {
      const result = await requestWhatsappPairingCode(whatsappPairPhone.trim());
      setWhatsappStatus(result);
      if (result.pairingCode) {
        setWhatsappPairCode(result.pairingCode);
        toast.success("Pairing code generated! Enter it in WhatsApp.");
      } else if (result.status === "connected") {
        toast.success("WhatsApp is already connected!");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not generate pairing code.");
    } finally {
      setWhatsappPairLoading(false);
    }
  }

  async function handleSaveWhatsappTemplate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setWhatsappTemplateSaving(true);
    try {
      const saved = await saveWhatsappTemplate({
        imageUrl: activeWhatsappTemplate.imageUrl.trim(),
        message: activeWhatsappTemplate.message.trim(),
        ...(whatsappTemplateEvent === "payment_receipt"
          ? {
              packTemplates: (activeWhatsappTemplate.packTemplates ?? []).map((entry) => ({
                packCount: entry.packCount,
                imageUrl: entry.imageUrl.trim(),
                message: entry.message.trim(),
              })),
            }
          : {}),
      }, whatsappTemplateEvent);
      setWhatsappTemplates((current) => ({ ...current, [whatsappTemplateEvent]: saved }));
      toast.success("WhatsApp message template saved.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save WhatsApp template.");
    } finally {
      setWhatsappTemplateSaving(false);
    }
  }

  async function handleSendWhatsappTest(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!whatsappTestPhone.trim()) {
      toast.error("Enter a phone number to send a test message.");
      return;
    }
    setWhatsappSendingTest(true);
    try {
      await sendWhatsappMessage({
        phoneNo: whatsappTestPhone.trim(),
        imageUrl: activeWhatsappTemplate.imageUrl.trim(),
        message: activeWhatsappTemplate.message.trim(),
      });
      toast.success("Test WhatsApp message sent!");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not send test message.");
    } finally {
      setWhatsappSendingTest(false);
    }
  }

  async function handleScanPendingWhatsapp() {
    setWhatsappScanning(true);
    try {
      const summary = await getPendingWhatsappMessages();
      setWhatsappPending(summary);
      toast.success(
        summary.totalPending === 0
          ? "No unsent WhatsApp messages found."
          : `Found ${summary.totalPending} unsent message${summary.totalPending === 1 ? "" : "s"} across ${summary.items.length} number${summary.items.length === 1 ? "" : "s"}.`
      );
      return summary;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not scan pending messages.");
      return null;
    } finally {
      setWhatsappScanning(false);
    }
  }

  async function handleSendAllPendingWhatsapp() {
    setWhatsappSendingAll(true);
    try {
      const scanned = await getPendingWhatsappMessages();
      setWhatsappPending(scanned);
      if (scanned.totalPending === 0) {
        toast("All WhatsApp messages are already sent.");
        return;
      }
      if (whatsappStatus.status !== "connected") {
        toast.error(`Found ${scanned.totalPending} unsent message(s), but WhatsApp is not connected yet. Scan the QR code first.`);
        return;
      }
      await sendPendingWhatsappMessages();
      toast.success(`Sending ${scanned.totalPending} pending message(s) in background...`);
      for (let attempt = 0; attempt < 90; attempt++) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
        const remaining = await getPendingWhatsappMessages();
        setWhatsappPending(remaining);
        if (!remaining.sendingPending || remaining.totalPending === 0) {
          toast.success(
            remaining.totalPending === 0
              ? "All pending WhatsApp messages sent!"
              : `Finished batch (${remaining.totalPending} remaining).`
          );
          break;
        }
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not send pending WhatsApp messages.");
    } finally {
      setWhatsappSendingAll(false);
    }
  }

  async function handleDeleteStudent(id: number) {
    try {
      const updated = await removeStudent(id);
      setStudents(updated);
      setSelectedStudentIds((ids) => ids.filter((selectedId) => selectedId !== id));
      toast.success("Student removed.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not delete student."); }
  }

  async function handleToggleStudentRole(studentId: number, roleName: string) {
    const target = students.find((s) => s.id === studentId);
    const currentRoles = target?.roles ?? [];
    const nextRoles = currentRoles.includes(roleName)
      ? currentRoles.filter((r) => r !== roleName)
      : [...currentRoles, roleName];
    try { setStudents(await updateStudentRoles(studentId, nextRoles)); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Could not update roles."); }
  }

  async function handleBulkDeleteStudents() {
    try {
      let updated = students;
      for (const id of selectedStudentIds) updated = await removeStudent(id);
      setStudents(updated);
      setSelectedStudentIds([]);
      toast.success("Selected students removed.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not delete selected students."); }
  }

  async function handleBulkAssignRole() {
    if (!bulkRole) {
      toast.error("Choose a category to assign.");
      return;
    }
    let updated = students;
    for (const id of selectedStudentIds) {
      const student = updated.find((item) => item.id === id);
      if (!student) continue;
      try { updated = await updateStudentRoles(id, [...new Set([...(student.roles ?? []), bulkRole])]); }
      catch (error) { toast.error(error instanceof Error ? error.message : "Could not assign the selected role."); return; }
    }
    setStudents(updated);
    setSelectedStudentIds([]);
    setBulkRole("");
    toast.success(`Category assigned to ${selectedStudentIds.length} students.`);
  }

  function handleSignOut() {
    clearSession();
    router.push("/login");
  }

  function handleAddUser() {
    toast("Coming Soon");
  }

  async function handleCopyFormLink() {
    const formUrl = `${window.location.origin}/form`;
    try {
      await navigator.clipboard.writeText(formUrl);
      toast.success("Form link copied!");
    } catch {
      toast.error("Unable to copy form link.");
    }
  }

  const selectedChallengeType = challengeTypes.find((type) => type.id === selectedChallengeTypeId) ?? null;
  const categoryBookings = challengeBookings.filter((booking) => selectedChallengeTypeId === null || booking.challengeTypeId === selectedChallengeTypeId);
  const challengeStudents = students.filter((student) => categoryBookings.some((booking) => booking.studentId === student.id));
  const selectedChallengeBookings = categoryBookings.filter((booking) => selectedChallengeStudentId === null || booking.studentId === selectedChallengeStudentId);
  const visibleChallengeBookings = selectedChallengeBookings.filter((booking) => {
    const student = students.find((entry) => entry.id === booking.studentId);
    const searchText = `${booking.name ?? ""} ${booking.phoneNo ?? ""} ${booking.address ?? ""} ${student?.admissionNo ?? ""}`.toLowerCase();
    if (challengeSearch.trim() && !searchText.includes(challengeSearch.trim().toLowerCase())) return false;
    return true;
  });
  const selectedPackCount = selectedChallengeBookings.reduce((sum, booking) => sum + booking.packCount, 0);
  const selectedDeliveredCount = selectedChallengeBookings.filter((booking) => booking.deliveryStatus === "delivered").length;
  const selectedCollectedAmount = selectedChallengeBookings.reduce((sum, booking) => {
    if (booking.paymentStatus === "paid") return sum + booking.packCount * 600;
    if (booking.paymentStatus === "partially_paid") return sum + (booking.paymentAmount ?? 0);
    return sum;
  }, 0);
  const totalPackCount = challengeBookings.reduce((sum, booking) => sum + booking.packCount, 0);
  const deliveredPackCount = challengeBookings.filter((booking) => booking.deliveryStatus === "delivered").reduce((sum, booking) => sum + booking.packCount, 0);
  const pendingPackCount = totalPackCount - deliveredPackCount;
  const contributorCount = new Set(challengeBookings.map((booking) => booking.studentId)).size;
  const progressPercent = totalPackCount > 0 ? Math.round((deliveredPackCount / totalPackCount) * 100) : 0;
  const challengeTypeNameById = new Map(challengeTypes.map((type) => [type.id, type.name.trim().toLowerCase()]));
  const getBookingIncome = (booking: ChallengeBooking) =>
    booking.paymentStatus === "paid"
      ? booking.packCount * 600
      : booking.paymentStatus === "partially_paid"
        ? booking.paymentAmount ?? 0
        : 0;
  const mahallIncome = challengeBookings
    .filter((booking) => (challengeTypeNameById.get(booking.challengeTypeId) ?? "").startsWith("mahall"))
    .reduce((sum, booking) => sum + getBookingIncome(booking), 0);
  const individualIncome = challengeBookings
    .filter((booking) => (challengeTypeNameById.get(booking.challengeTypeId) ?? "").startsWith("individual"))
    .reduce((sum, booking) => sum + getBookingIncome(booking), 0);
  const totalIncome = challengeBookings.reduce((sum, booking) => sum + getBookingIncome(booking), 0);
  const incomeGraphMax = Math.max(1, mahallIncome, individualIncome);
  const progressBookings = challengeBookings.filter((booking) =>
    (challengeTypeNameById.get(booking.challengeTypeId) ?? "").startsWith(progressCategory)
  );
  const progressBooked = progressBookings.reduce((sum, booking) => sum + booking.packCount, 0);
  const progressDelivered = progressBookings
    .filter((booking) => booking.deliveryStatus === "delivered")
    .reduce((sum, booking) => sum + booking.packCount, 0);
  const progressPaid = progressBookings
    .filter((booking) => booking.paymentStatus === "paid")
    .reduce((sum, booking) => sum + booking.packCount, 0);
  const categoryProgressPercent = progressBooked > 0 ? Math.round((progressDelivered / progressBooked) * 100) : 0;
  const deliveredArcLength = progressBooked > 0 ? 238.76 * (progressDelivered / progressBooked) : 0;
  const paidArcLength = progressBooked > 0 ? 238.76 * (progressPaid / progressBooked) : 0;
  const todayBookings = challengeBookings
    .filter((booking) => todayDate && new Date(booking.createdAt).toDateString() === todayDate)
    .sort((first, second) => second.createdAt.localeCompare(first.createdAt));
  const classNumberForStudent = (student: StudentEntry) => Number(student.studentClass.match(/\d+/)?.[0] ?? 0);
  const studentClassById = new Map(students.map((student) => [student.id, classNumberForStudent(student)]));
  const classPackCounts = Array.from({ length: 10 }, (_, index) => {
    const classNumber = index + 1;
    return challengeBookings
      .filter((booking) => studentClassById.get(booking.studentId) === classNumber)
      .reduce((sum, booking) => sum + booking.packCount, 0);
  });
  const analyticsMax = Math.max(4, Math.ceil(Math.max(0, ...classPackCounts) / 4) * 4);
  const chartPoints = classPackCounts
    .map((count, index) => `${(index / 9) * 100},${90 - (count / analyticsMax) * 80}`)
    .join(" ");
  const classBaseMatchingTypeIds = new Set(
    challengeTypes
      .filter((type) => type.name.trim().toLowerCase().startsWith(classBaseQuota))
      .map((type) => type.id)
  );
  const studentMatchesClassBaseQuota = (student: StudentEntry) =>
    (student.roles ?? []).some((role) => role.trim().toLowerCase().startsWith(classBaseQuota));
  const selectedClassStudents = selectedClass === null
    ? []
    : students.filter(
        (student) => classNumberForStudent(student) === selectedClass && studentMatchesClassBaseQuota(student)
      );

  if (!checked || !session) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-white text-sm text-neutral-500">
        Loading dashboard...
      </main>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#FFF8ED] text-[#2D160C]">
      {/* Top Banner Header (Mobile inset rounded card / Desktop full-width rounded-b) */}
      <header className="px-3 pt-3 md:px-0 md:pt-0">
        {/* Mobile Banner */}
        <div className="relative h-36 w-full overflow-hidden rounded-2xl shadow-xs md:hidden">
          <Image
            src="/Image/mobile_banner.jpg"
            alt="Sheikh Fareed Auliya Da'wa College, Odamala"
            fill
            priority
            sizes="(max-width: 767px) calc(100vw - 24px), 1px"
            className="object-cover object-center"
          />
        </div>

        {/* Desktop Banner */}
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

      {/* Body: Desktop Left Sidebar + Main Content */}
      <div className="flex flex-1 md:pt-3">
        {/* Desktop Sidebar */}
        <aside className="hidden w-56 shrink-0 flex-col justify-between rounded-tr-2xl bg-[#F7DCC2] p-3 md:sticky md:top-0 md:flex md:h-[calc(100vh-7.75rem)]">
          <nav aria-label="Dashboard navigation" className="space-y-1.5 pt-2">
            {NAV_ITEMS.filter((item) => item.id !== "whatsapp" || session.isAdmin).map((item) => {
              const isUserGroup = item.id === "user";
              const isChallengeGroup = item.id === "challenge";
              const isActive =
                activeTab === item.id ||
                (isChallengeGroup && ["class-base", "cashback", "scan"].includes(activeTab)) ||
                (isUserGroup &&
                  (activeTab === "user-roles" ||
                    activeTab === "user-settings"));

              if (isUserGroup) {
                const submenuVisible = userMenuOpen;

                return (
                  <div key={item.id} className="space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab("user");
                        setUserMenuOpen((prev) => !prev);
                      }}
                      className={cn(
                        "flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-colors duration-150",
                        activeTab === "user"
                          ? "bg-[#E6BE98] font-semibold text-black shadow-2xs"
                          : "text-neutral-900 hover:bg-[#EED0B4] hover:text-black"
                      )}
                    >
                      <span className="flex items-center gap-3">
                        <HugeiconsIcon
                          icon={item.icon}
                          size={19}
                          strokeWidth={1.75}
                        />
                        <span>{item.label}</span>
                      </span>
                      <HugeiconsIcon
                        icon={ArrowDown01Icon}
                        size={16}
                        strokeWidth={1.75}
                        className={cn(
                          "transition-transform duration-200",
                          submenuVisible ? "rotate-180" : "rotate-0"
                        )}
                      />
                    </button>

                    {submenuVisible && (
                      <div className="space-y-1 pl-5 animate-in fade-in-0 slide-in-from-top-1 duration-150">
                        <button
                          type="button"
                          onClick={() => setActiveTab("user-roles")}
                          className={cn(
                            "flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors duration-150",
                            activeTab === "user-roles"
                              ? "bg-[#E6BE98] font-semibold text-black shadow-2xs"
                              : "text-neutral-800 hover:bg-[#EED0B4] hover:text-black"
                          )}
                        >
                          <HugeiconsIcon
                            icon={UserGroupIcon}
                            size={16}
                            strokeWidth={1.75}
                          />
                          <span>Roles</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setActiveTab("user-settings")}
                          className={cn(
                            "flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors duration-150",
                            activeTab === "user-settings"
                              ? "bg-[#E6BE98] font-semibold text-black shadow-2xs"
                              : "text-neutral-800 hover:bg-[#EED0B4] hover:text-black"
                          )}
                        >
                          <HugeiconsIcon
                            icon={Settings01Icon}
                            size={16}
                            strokeWidth={1.75}
                          />
                          <span>Settings</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              }

              if (isChallengeGroup) {
                return (
                  <div key={item.id} className="space-y-1">
                    <button
                      type="button"
                      onClick={() => { setActiveTab("challenge"); setChallengeMenuOpen((open) => !open); }}
                      aria-expanded={challengeMenuOpen}
                      className={cn(
                        "flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-colors duration-150",
                        isActive ? "bg-[#E6BE98] font-semibold text-black shadow-2xs" : "text-neutral-900 hover:bg-[#EED0B4] hover:text-black",
                      )}
                    >
                      <span className="flex items-center gap-3"><HugeiconsIcon icon={item.icon} size={19} strokeWidth={1.75} /><span>{item.label}</span></span>
                      <HugeiconsIcon icon={ArrowDown01Icon} size={16} strokeWidth={1.75} className={cn("transition-transform duration-200", challengeMenuOpen ? "rotate-180" : "rotate-0")} />
                    </button>
                    {challengeMenuOpen && (
                      <div className="space-y-1 pl-5 animate-in fade-in-0 slide-in-from-top-1 duration-150">
                        <button type="button" onClick={() => setActiveTab("class-base")} className={cn("flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors", activeTab === "class-base" ? "bg-[#E6BE98] font-semibold text-black shadow-2xs" : "text-neutral-800 hover:bg-[#EED0B4] hover:text-black")}>
                          <HugeiconsIcon icon={UserGroupIcon} size={16} strokeWidth={1.75} />
                          <span>Class Base</span>
                        </button>
                        <button type="button" onClick={() => setActiveTab("cashback")} className={cn("flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors", activeTab === "cashback" ? "bg-[#E6BE98] font-semibold text-black shadow-2xs" : "text-neutral-800 hover:bg-[#EED0B4] hover:text-black")}>
                          <CircleDollarSign size={15} /><span>Cashback</span>
                        </button>
                        <button type="button" onClick={() => setActiveTab("scan")} className={cn("flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors", activeTab === "scan" ? "bg-[#E6BE98] font-semibold text-black shadow-2xs" : "text-neutral-800 hover:bg-[#EED0B4] hover:text-black")}>
                          <ScanLine size={15} /><span>Scan Menu</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-colors duration-150",
                    isActive
                      ? "bg-[#E6BE98] font-semibold text-black shadow-2xs"
                      : "text-neutral-900 hover:bg-[#EED0B4] hover:text-black"
                  )}
                >
                  <HugeiconsIcon
                    icon={item.icon}
                    size={19}
                    strokeWidth={1.75}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Bottom Username (click to reveal Sign Out) */}
          <div className="relative border-t border-black/10 pt-3">
            {signOutOpen && (
              <div className="mb-2 rounded-xl border border-black/10 bg-white p-1 shadow-md animate-in fade-in-0 slide-in-from-bottom-2 duration-150">
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium text-neutral-900 transition-colors duration-150 hover:bg-[#D14309] hover:text-white"
                >
                  <HugeiconsIcon
                    icon={Logout01Icon}
                    size={18}
                    strokeWidth={1.75}
                  />
                  <span>Sign Out</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setSignOutOpen((prev) => !prev)}
              aria-expanded={signOutOpen}
              className={cn(
                "flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold text-black transition-colors duration-150",
                signOutOpen ? "bg-[#E6BE98]" : "hover:bg-[#EED0B4]"
              )}
            >
              <HugeiconsIcon icon={UserIcon} size={18} strokeWidth={1.75} />
              <span className="truncate">{session.username}</span>
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="min-w-0 flex-1 bg-white p-4 pb-24 sm:p-6 md:p-8">
          <div className="w-full">
            {activeTab === "home" && (
              <div className="space-y-6">
                {/* Greeting Header */}
                <div>
                  <h1 className="font-sans text-3xl font-bold leading-tight tracking-tight text-black sm:text-4xl">
                    Hi{" "}
                    <span className="text-neutral-500">{session.username}</span>,
                    <br />
                    Manage with care.
                  </h1>
                </div>

                {/* Rounded Dashboard Panel */}
                <div className="space-y-4 rounded-3xl border border-neutral-100 bg-neutral-50/80 p-4 sm:p-6">
                  {/* Top Row: 2x2 Stat Cards + Progress Donut */}
                  <div className="grid gap-4 lg:grid-cols-[1.45fr_1fr]">
                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                      {/* Total Packs */}
                      <div className="flex flex-col justify-between rounded-2xl bg-[#FBEAD6] p-4">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#9C3308]">
                          <HugeiconsIcon
                            icon={PackageIcon}
                            size={16}
                            strokeWidth={1.75}
                          />
                          <span>Total Packs</span>
                        </div>
                        <div className="mt-4">
                          <p className="text-3xl font-bold text-black">{totalPackCount}</p>
                          <p className="mt-0.5 text-xs text-neutral-600">
                            recorded so far
                          </p>
                        </div>
                      </div>

                      {/* Contributors */}
                      <div className="flex flex-col justify-between rounded-2xl bg-[#F9E6B8] p-4">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#8A5A00]">
                          <HugeiconsIcon
                            icon={UserGroupIcon}
                            size={16}
                            strokeWidth={1.75}
                          />
                          <span>Contributors</span>
                        </div>
                        <div className="mt-4">
                          <p className="text-3xl font-bold text-black">
                            {contributorCount}
                          </p>
                          <p className="mt-0.5 text-xs text-neutral-600">
                            across all classes
                          </p>
                        </div>
                      </div>

                      {/* Delivered */}
                      <div className="flex flex-col justify-between rounded-2xl bg-[#FADAD1] p-4">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#B83906]">
                          <HugeiconsIcon
                            icon={CheckmarkCircle02Icon}
                            size={16}
                            strokeWidth={1.75}
                          />
                          <span>Delivered</span>
                        </div>
                        <div className="mt-4">
                          <p className="text-3xl font-bold text-black">{deliveredPackCount}</p>
                          <p className="mt-0.5 text-xs text-neutral-600">
                            of {totalPackCount} booked packs
                          </p>
                        </div>
                      </div>

                      {/* Total Income */}
                      <div className="flex flex-col justify-between rounded-2xl bg-[#F7DCC2] p-4">
                        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#8F3D14]">
                          <span className="flex items-center gap-2">
                            <HugeiconsIcon
                              icon={Analytics01Icon}
                              size={16}
                              strokeWidth={1.75}
                            />
                            <span>Total Income</span>
                          </span>
                        </div>
                        <div className="mt-3">
                          <p className="text-2xl font-bold text-black">
                            ₹{totalIncome.toLocaleString("en-IN")}
                          </p>
                          <div className="mt-2.5 space-y-1.5">
                            <div className="space-y-0.5">
                              <div className="flex items-center justify-between text-[10px] font-medium text-[#6F381A]">
                                <span>Individual</span>
                                <span>₹{individualIncome.toLocaleString("en-IN")}</span>
                              </div>
                              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/70">
                                <div
                                  className="h-full rounded-full bg-[#D14309]"
                                  style={{ width: `${Math.round((individualIncome / incomeGraphMax) * 100)}%` }}
                                />
                              </div>
                            </div>
                            <div className="space-y-0.5">
                              <div className="flex items-center justify-between text-[10px] font-medium text-[#6F381A]">
                                <span>Mahall</span>
                                <span>₹{mahallIncome.toLocaleString("en-IN")}</span>
                              </div>
                              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/70">
                                <div
                                  className="h-full rounded-full bg-[#16A34A]"
                                  style={{ width: `${Math.round((mahallIncome / incomeGraphMax) * 100)}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Progress Donut Card */}
                    <div className="flex h-full flex-col justify-between rounded-2xl border border-neutral-200/70 bg-white p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-black">
                          Challenge Progress
                        </p>
                        <div className="inline-flex rounded-lg bg-[#FFF3E3] p-0.5 text-[11px] font-semibold">
                          <button
                            type="button"
                            onClick={() => setProgressCategory("mahall")}
                            className={cn(
                              "rounded-md px-2.5 py-1 transition-colors",
                              progressCategory === "mahall"
                                ? "bg-[#D14309] text-white"
                                : "text-[#8F3D14] hover:text-black"
                            )}
                          >
                            Mahallu
                          </button>
                          <button
                            type="button"
                            onClick={() => setProgressCategory("individual")}
                            className={cn(
                              "rounded-md px-2.5 py-1 transition-colors",
                              progressCategory === "individual"
                                ? "bg-[#D14309] text-white"
                                : "text-[#8F3D14] hover:text-black"
                            )}
                          >
                            Individual
                          </button>
                        </div>
                      </div>

                      <div className="my-auto flex flex-wrap items-center justify-center gap-6 py-4 sm:justify-start">
                        <div className="relative flex h-28 w-28 items-center justify-center">
                          <svg
                            viewBox="0 0 100 100"
                            className="h-full w-full -rotate-90"
                            aria-hidden="true"
                          >
                            <circle
                              cx="50"
                              cy="50"
                              r="38"
                              fill="none"
                              stroke="#F3EFEA"
                              strokeWidth="12"
                            />
                            {paidArcLength > 0 && (
                              <circle
                                cx="50"
                                cy="50"
                                r="38"
                                fill="none"
                                stroke="#16A34A"
                                strokeWidth="12"
                                strokeDasharray={`${paidArcLength} 238.76`}
                                strokeLinecap="round"
                              />
                            )}
                            {deliveredArcLength > 0 && (
                              <circle
                                cx="50"
                                cy="50"
                                r="38"
                                fill="none"
                                stroke="#D14309"
                                strokeWidth="12"
                                strokeDasharray={`${deliveredArcLength} 238.76`}
                                strokeLinecap="round"
                              />
                            )}
                          </svg>
                          <div className="absolute text-center">
                            <p className="text-lg font-bold leading-none text-black">
                              {categoryProgressPercent}%
                            </p>
                            <p className="mt-0.5 text-[10px] text-neutral-500">
                              completed
                            </p>
                          </div>
                        </div>

                        <div className="space-y-2 text-xs text-neutral-600">
                          <div className="flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full bg-[#D14309]" />
                            <span>Delivered ({progressDelivered})</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full bg-[#16A34A]" />
                            <span>Paid ({progressPaid})</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full bg-[#B98B64]" />
                            <span>Booked ({progressBooked})</span>
                          </div>
                        </div>
                      </div>

                      <p className="text-xs text-neutral-500">
                        Account:{" "}
                        <span className="font-medium capitalize text-black">
                          {session.loginType}
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Bottom Row: Today's Updates + Collection Analytics */}
                  <div className="grid gap-4 lg:grid-cols-[1fr_1.5fr]">
                    {/* Today's Updates */}
                    <div className="flex flex-col justify-between rounded-2xl border border-neutral-200/70 bg-white p-5">
                      <p className="text-sm font-semibold text-black">
                        Today&rsquo;s updates
                      </p>
                      {todayBookings.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-8 text-center">
                          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FBEAD6] text-[#D14309]">
                            <HugeiconsIcon icon={Calendar01Icon} size={26} strokeWidth={1.75} />
                          </div>
                          <p className="text-sm font-semibold text-black">No entries today</p>
                          <p className="mt-0.5 text-xs text-neutral-500">New challenge bookings will appear here.</p>
                        </div>
                      ) : (
                        <div className="mt-4 divide-y divide-neutral-100">
                          {todayBookings.slice(0, 4).map((booking) => (
                            <div key={booking.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                              <div className="min-w-0">
                                <p className="truncate font-medium text-neutral-800">{booking.name || students.find((student) => student.id === booking.studentId)?.name || `Order #${booking.id}`}</p>
                                <p className="mt-0.5 text-neutral-500">{booking.packCount} {booking.packCount === 1 ? "pack" : "packs"} · {challengeTypes.find((type) => type.id === booking.challengeTypeId)?.name ?? "Challenge"}</p>
                              </div>
                              <span className="shrink-0 text-neutral-500">{new Date(booking.createdAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Collection Analytics */}
                    <div className="flex flex-col justify-between rounded-2xl border border-neutral-200/70 bg-white p-5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-black">
                          Collection analytics
                        </p>
                        <div className="flex items-center gap-1.5 text-xs text-neutral-500">
                          <HugeiconsIcon
                            icon={Analytics01Icon}
                            size={15}
                            strokeWidth={1.75}
                          />
                          <span>By Class</span>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-col justify-end">
                        <div className="flex gap-3">
                          <div className="flex flex-col justify-between pb-5 text-[11px] text-neutral-400">
                            <span>{analyticsMax}</span>
                            <span>{Math.round(analyticsMax * 0.75)}</span>
                            <span>{Math.round(analyticsMax * 0.5)}</span>
                            <span>{Math.round(analyticsMax * 0.25)}</span>
                            <span>0</span>
                          </div>
                          <div className="flex-1">
                            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-36 w-full overflow-visible" role="img" aria-label="Packs booked by class (Class 1 to Class 10)">
                              {[10, 30, 50, 70, 90].map((y) => <line key={y} x1="0" y1={y} x2="100" y2={y} stroke={y === 90 ? "#D14309" : "#E5E5E5"} strokeDasharray={y === 90 ? undefined : "1.5 1.5"} strokeWidth={y === 90 ? "0.8" : "0.45"} vectorEffect="non-scaling-stroke" />)}
                              <polyline points={chartPoints} fill="none" stroke="#D14309" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                              {classPackCounts.map((count, index) => <circle key={index} cx={(index / 9) * 100} cy={90 - (count / analyticsMax) * 80} r="1.3" fill="#D14309" vectorEffect="non-scaling-stroke" />)}
                            </svg>
                            <div className="mt-2 flex justify-between text-[10px] text-neutral-500 sm:text-[11px]">
                              {Array.from({ length: 10 }, (_, index) => (
                                <span key={index}>C{index + 1}</span>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "class-base" && (
              <section className="space-y-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#B85A22]">Student directory</p>
                    <h2 className="mt-1 text-2xl font-bold text-[#351A0D]">Class Base</h2>
                    <p className="mt-1 text-sm text-[#8E6B50]">Choose a class to view its registered students.</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <select
                      aria-label="Filter Class Base by quota"
                      value={classBaseQuota}
                      onChange={(event) => setClassBaseQuota(event.target.value as "mahall" | "individual")}
                      className="h-9 rounded-xl border border-[#E8CDB3] bg-white px-3 text-xs font-semibold text-[#351A0D] shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D14309]"
                    >
                      <option value="mahall">Mahall</option>
                      <option value="individual">Individual</option>
                    </select>
                    <Button type="button" variant="outline" onClick={() => setActiveTab("challenge")} className="h-9 w-fit rounded-xl border-[#E8CDB3] bg-white text-xs text-[#65452D] md:hidden">Back to Chalange</Button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                  {Array.from({ length: 10 }, (_, index) => index + 1).map((classNumber) => {
                    const count = students.filter((student) => classNumberForStudent(student) === classNumber && studentMatchesClassBaseQuota(student)).length;
                    const selected = selectedClass === classNumber;
                    return (
                      <button key={classNumber} type="button" onClick={() => setSelectedClass(classNumber)} className={cn("group relative overflow-hidden rounded-2xl border p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-md", selected ? "border-[#D14309] bg-gradient-to-br from-[#D14309] to-[#F07831] text-white shadow-md" : "border-[#F0D9C3] bg-white text-[#351A0D] hover:border-[#E7B98F]")}>
                        <span className={cn("absolute -right-3 -top-5 text-6xl font-black opacity-[0.08]", selected ? "text-white" : "text-[#D14309]")}>{classNumber}</span>
                        <span className="relative block text-sm font-semibold">Class {classNumber}</span>
                        <span className={cn("relative mt-2 block text-xs", selected ? "text-white/80" : "text-[#8E6B50]")}>{count} {count === 1 ? "student" : "students"}</span>
                      </button>
                    );
                  })}
                </div>

                {selectedClass !== null && (
                  <div className="overflow-hidden rounded-2xl border border-[#F0D9C3] bg-white shadow-sm">
                    <div className="flex items-center justify-between gap-3 border-b border-[#F2E7DB] bg-[#FFF8EF] px-4 py-4 sm:px-5">
                      <div>
                        <h3 className="font-semibold text-[#351A0D]">Class {selectedClass} students</h3>
                        <p className="mt-0.5 text-xs text-[#8E6B50]">Student records and assigned challenge categories</p>
                      </div>
                      <span className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#9A5730]">{selectedClassStudents.length} total</span>
                    </div>
                    {selectedClassStudents.length ? (
                      <>
                      <div className="hidden">
                        {selectedClassStudents.map((student, index) => {
                          const initials = student.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("");
                          const orders = challengeBookings.filter((booking) => booking.studentId === student.id);
                          const packs = orders.reduce((sum, booking) => sum + booking.packCount, 0);
                          const collected = orders.reduce((sum, booking) => sum + (booking.paymentStatus === "paid" ? booking.packCount * 600 : booking.paymentStatus === "partially_paid" ? booking.paymentAmount ?? 0 : 0), 0);
                          const paidOrders = orders.filter((booking) => booking.paymentStatus === "paid").length;
                          const partialOrders = orders.filter((booking) => booking.paymentStatus === "partially_paid").length;
                          const dueOrders = orders.filter((booking) => booking.paymentStatus !== "paid" && booking.paymentStatus !== "partially_paid").length;
                          const deliveredOrders = orders.filter((booking) => booking.deliveryStatus === "delivered").length;
                          const pendingOrders = orders.length - deliveredOrders;
                          const cardAccent = ["from-[#D14309] to-[#F3A542]", "from-[#B66A30] to-[#E9BD66]", "from-[#C94B3C] to-[#E98D69]"][index % 3];
                          return (
                            <article key={student.id} className="group relative overflow-hidden rounded-[22px] border border-[#F0D9C3] bg-white shadow-[0_4px_16px_rgba(110,63,30,0.06)] transition-all hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(110,63,30,0.12)]">
                              <div className={cn("h-1.5 bg-gradient-to-r", cardAccent)} />
                              <div className="p-4">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="flex min-w-0 items-center gap-3">
                                    <span className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-sm font-bold text-white shadow-sm", cardAccent)}>{initials || "S"}</span>
                                    <div className="min-w-0">
                                      <h4 className="truncate text-sm font-bold text-[#351A0D]">{student.name}</h4>
                                      <p className="mt-1 text-[10px] font-medium uppercase tracking-wide text-[#A36D49]">Admission {student.admissionNo}</p>
                                      <p className="mt-1 truncate text-xs text-[#76533A]">{student.phoneNumber || "No mobile number"}</p>
                                    </div>
                                  </div>
                                  <span className="rounded-full bg-[#FFF0D9] px-2.5 py-1 text-[10px] font-semibold text-[#8A4E24]">Class {selectedClass}</span>
                                </div>

                                <div className="mt-4 flex min-h-7 flex-wrap gap-1.5">
                                  {(student.roles ?? []).length ? student.roles?.map((role) => <span key={role} className="rounded-full border border-[#F3DFC9] bg-[#FFF9F1] px-2.5 py-1 text-[10px] font-medium text-[#8A4E24]">{role}</span>) : <span className="text-[10px] text-neutral-400">No challenge category assigned</span>}
                                </div>

                                <div className="mt-4 grid grid-cols-2 gap-2">
                                  <div className="rounded-2xl bg-[#FCEAD7] p-3"><p className="text-[9px] font-semibold uppercase tracking-wide text-[#9A5730]">Orders</p><p className="mt-1 text-xl font-bold text-[#351A0D]">{orders.length}</p><p className="text-[9px] text-[#8E6B50]">bookings</p></div>
                                  <div className="rounded-2xl bg-[#FBE7B7] p-3"><p className="text-[9px] font-semibold uppercase tracking-wide text-[#8A5A00]">Packs</p><p className="mt-1 text-xl font-bold text-[#351A0D]">{packs}</p><p className="text-[9px] text-[#8E6B50]">ordered total</p></div>
                                  <div className="rounded-2xl bg-[#F0F7EE] p-3"><p className="text-[9px] font-semibold uppercase tracking-wide text-[#63815E]">Collected</p><p className="mt-1 text-lg font-bold text-[#31532D]">₹{collected.toLocaleString("en-IN")}</p><div className="mt-1 flex flex-wrap gap-x-2 text-[9px]"><span className="text-emerald-800">Paid {paidOrders}</span><span className="text-amber-800">Part {partialOrders}</span><span className="text-rose-800">Due {dueOrders}</span></div></div>
                                  <div className="rounded-2xl bg-[#FADAD1] p-3"><p className="text-[9px] font-semibold uppercase tracking-wide text-[#A64B37]">Delivery</p><p className="mt-1 text-lg font-bold text-[#5A2419]">{deliveredOrders}<span className="ml-1 text-xs font-medium text-[#8E6B50]">/ {orders.length}</span></p><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/80"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${orders.length ? (deliveredOrders / orders.length) * 100 : 0}%` }} /></div><p className="mt-1 text-[9px] text-[#8E6B50]">{pendingOrders} pending</p></div>
                                </div>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[880px] text-left text-sm">
                          <thead><tr className="text-[10px] font-semibold uppercase tracking-wide text-[#9A7354]"><th className="px-4 py-3 sm:px-5">Admission No.</th><th className="px-4 py-3">Student</th><th className="px-4 py-3">Challenge Categories</th><th className="px-4 py-3">Orders</th><th className="px-4 py-3"><span className="flex items-center gap-1.5"><HugeiconsIcon icon={CheckmarkCircle02Icon} size={13} strokeWidth={1.8} />Payment</span></th><th className="px-4 py-3"><span className="flex items-center gap-1.5"><HugeiconsIcon icon={PackageIcon} size={13} strokeWidth={1.8} />Delivery</span></th></tr></thead>
                          <tbody className="divide-y divide-[#F2E7DB]">
                            {selectedClassStudents.map((student) => {
                              const initials = student.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("");
                              const orders = challengeBookings.filter((booking) => booking.studentId === student.id && classBaseMatchingTypeIds.has(booking.challengeTypeId));
                              const matchingRoles = (student.roles ?? []).filter((role) => role.trim().toLowerCase().startsWith(classBaseQuota));
                              const packs = orders.reduce((sum, booking) => sum + booking.packCount, 0);
                              const collected = orders.reduce((sum, booking) => sum + (booking.paymentStatus === "paid" ? booking.packCount * 600 : booking.paymentStatus === "partially_paid" ? booking.paymentAmount ?? 0 : 0), 0);
                              const paidOrders = orders.filter((booking) => booking.paymentStatus === "paid").length;
                              const partialOrders = orders.filter((booking) => booking.paymentStatus === "partially_paid").length;
                              const dueOrders = orders.filter((booking) => booking.paymentStatus !== "paid" && booking.paymentStatus !== "partially_paid").length;
                              const deliveredOrders = orders.filter((booking) => booking.deliveryStatus === "delivered").length;
                              const pendingOrders = orders.length - deliveredOrders;
                              return <tr key={student.id} className="transition-colors hover:bg-[#FFFCF8]"><td className="px-4 py-3 font-medium text-[#8A421B] sm:px-5">{student.admissionNo}</td><td className="px-4 py-3"><span className="flex items-center gap-2.5"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FCEAD7] text-[10px] font-bold text-[#A64B1F]">{initials || "S"}</span><span className="font-medium text-[#351A0D]">{student.name}</span></span></td><td className="px-4 py-3"><div className="flex flex-wrap gap-1.5">{matchingRoles.length ? matchingRoles.map((role) => <span key={role} className="rounded-full bg-[#FFF0D9] px-2.5 py-1 text-[10px] font-medium text-[#8A4E24]">{role}</span>) : <span className="text-xs text-neutral-400">No category</span>}</div></td><td className="px-4 py-3"><span className="rounded-full bg-[#FCEAD7] px-2.5 py-1 text-xs font-semibold text-[#8A421B]">{orders.length}</span></td><td className="px-4 py-3"><div className="flex max-w-[220px] flex-wrap gap-1"><span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-1 text-[9px] text-emerald-800"><HugeiconsIcon icon={CheckmarkCircle02Icon} size={11} strokeWidth={1.8} />Paid {paidOrders}</span><span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-1 text-[9px] text-amber-800"><HugeiconsIcon icon={Clock01Icon} size={11} strokeWidth={1.8} />Partial {partialOrders}</span><span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-1 text-[9px] text-rose-800"><HugeiconsIcon icon={Clock01Icon} size={11} strokeWidth={1.8} />Due {dueOrders}</span><span className="mt-1 block w-full text-[10px] text-[#8E6B50]">₹{collected.toLocaleString("en-IN")} collected</span></div></td><td className="px-4 py-3"><div className="flex flex-col gap-1 text-[10px]"><span className="inline-flex items-center gap-1 font-medium text-emerald-700"><HugeiconsIcon icon={CheckmarkCircle02Icon} size={12} strokeWidth={1.8} />Delivered {deliveredOrders}</span><span className="inline-flex items-center gap-1 text-orange-700"><HugeiconsIcon icon={PackageIcon} size={12} strokeWidth={1.8} />Pending {pendingOrders}</span></div></td></tr>;
                            })}
                          </tbody>
                        </table>
                      </div>
                      </>
                    ) : (
                      <div className="p-10 text-center"><p className="text-sm font-medium text-[#65452D]">No students in Class {selectedClass}</p><p className="mt-1 text-xs text-[#8E6B50]">New registrations for this class will appear here.</p></div>
                    )}
                  </div>
                )}
              </section>
            )}

            {(activeTab === "cashback" || activeTab === "scan") && (
              <CashbackAdminView
                scanOnly={activeTab === "scan"}
                students={students}
                bookings={challengeBookings}
                challengeTypes={challengeTypes}
                accounts={cashbackAccounts}
                accessToken={session?.accessToken}
                onAccountUpdated={(account) => setCashbackAccounts((current) => current.map((entry) => entry.studentId === account.studentId ? account : entry))}
              />
            )}

            {activeTab === "challenge" && (
              <section className="min-h-[calc(100vh-10rem)] rounded-[28px] bg-[#FFF1DF] p-4 sm:p-6 lg:p-8">
                <div className="mb-4 flex flex-wrap gap-2 md:hidden">
                  <button type="button" onClick={() => setActiveTab("challenge")} className="rounded-full bg-[#E88432] px-4 py-2 text-xs font-semibold text-white">Challenge Overview</button>
                  <button type="button" onClick={() => setActiveTab("class-base")} className="rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#65452D]">Class Base</button>
                  <button type="button" onClick={() => setActiveTab("cashback")} className="rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#65452D]">Cashback</button>
                </div>
                <div className="grid min-h-[calc(100vh-13rem)] gap-5 lg:grid-cols-[190px_minmax(0,1fr)] lg:gap-6">
                  <aside className="space-y-4">
                    <div className="px-1">
                      <h2 className="text-lg font-semibold text-[#351A0D]">Chalange</h2>
                      <p className="mt-1 text-xs text-[#8E6B50]">Choose a challenge to review</p>
                    </div>
                    <Input
                      value={challengeSearch}
                      onChange={(event) => setChallengeSearch(event.target.value)}
                      placeholder="Search user data"
                      aria-label="Search challenge bookings"
                      className="h-10 rounded-xl border-white bg-white text-sm"
                    />
                    <div className="flex flex-wrap gap-1.5 px-0.5" aria-label="Challenge categories">
                      {[{ id: null, name: "All" }, ...challengeTypes.map((type) => ({ id: type.id, name: type.name }))].map((category) => (
                        <button
                          key={category.id ?? "all"}
                          type="button"
                          onClick={() => { setSelectedChallengeTypeId(category.id); setSelectedChallengeStudentId(null); }}
                          className={cn(
                            "rounded-full px-3 py-1 text-[11px] font-medium transition-colors",
                            selectedChallengeTypeId === category.id ? "bg-[#E88432] text-white" : "bg-white/80 text-[#65452D] hover:bg-white",
                          )}
                        >
                          {category.name}
                        </button>
                      ))}
                    </div>
                    <div className="border-t border-[#D9C3AC] pt-2">
                      {challengeStudents.map((student) => {
                        const count = categoryBookings.filter((booking) => booking.studentId === student.id).length;
                        const active = selectedChallengeStudentId === student.id;
                        const serialCodes = selectedChallengeType
                          ? [selectedChallengeType.serialCode]
                          : challengeTypes.filter((type) => (student.roles ?? []).includes(type.name)).map((type) => type.serialCode);
                        const initials = student.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("");
                        return (
                          <button
                            key={student.id}
                            type="button"
                            onClick={() => setSelectedChallengeStudentId(student.id)}
                            className={cn(
                              "mb-1 flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-left transition-colors",
                              active ? "bg-white font-semibold text-[#351A0D] shadow-sm" : "text-[#65452D] hover:bg-white/70",
                            )}
                          >
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F3D2B3] text-[10px] font-semibold text-[#8A421B]">{initials || "U"}</span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-xs font-medium">{student.name}</span>
                              <span className="mt-0.5 block truncate text-[10px] font-normal text-[#8E6B50]">Admission {student.admissionNo} · {serialCodes.length ? serialCodes.join(", ") : "No serial code"}</span>
                            </span>
                            <span className="shrink-0 rounded-full bg-[#F8E5D2] px-2 py-0.5 text-[10px] font-normal">{count}</span>
                          </button>
                        );
                      })}
                      {challengeStudents.length === 0 && <p className="px-2 py-3 text-xs text-[#8E6B50]">No users have bookings in this category yet.</p>}
                    </div>
                  </aside>

                  <div className="min-h-[520px] rounded-[24px] border-4 border-white/90 bg-[#FFF3E4] p-4 sm:p-6 lg:p-7">
                    {selectedChallengeStudentId !== null ? (() => {
                      const getBookingCashback = (booking: ChallengeBooking) =>
                        booking.paymentStatus === "paid" ? 10 : 5;
                      const isMahallChallenge =
                        selectedChallengeType?.name
                          .trim()
                          .toLowerCase()
                          .startsWith("mahall") ?? false;
                      const mahallCashbackTotal = visibleChallengeBookings.reduce(
                        (sum, booking) => {
                          const bookingType = challengeTypes.find(
                            (t) => t.id === booking.challengeTypeId
                          );
                          const isMahall =
                            isMahallChallenge ||
                            (bookingType?.name
                              .trim()
                              .toLowerCase()
                              .startsWith("mahall") ??
                              false);
                          return isMahall ? sum + getBookingCashback(booking) : sum;
                        },
                        0
                      );
                      return (
                      <>
                        <div className="flex flex-col justify-between gap-3 border-b border-[#E9D6C1] pb-5 sm:flex-row sm:items-center">
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#B85A22]">{selectedChallengeType?.serialCode ?? "ALL CATEGORIES"}</p>
                            <h3 className="mt-1 text-xl font-semibold text-[#351A0D]">{selectedChallengeStudentId !== null ? students.find((student) => student.id === selectedChallengeStudentId)?.name ?? "User data" : selectedChallengeType?.name ?? "All challenges"}</h3>
                            <p className="mt-1 text-xs text-[#8E6B50]">User data with payment and delivery status</p>
                          </div>
                          <span className="w-fit rounded-full bg-white px-3 py-1.5 text-xs text-[#65452D]">{selectedChallengeBookings.length} bookings</span>
                        </div>

                        <div className={cn("my-5 grid grid-cols-2 gap-3", isMahallChallenge ? "xl:grid-cols-5" : "xl:grid-cols-4")}>
                          {[
                            { label: "Booked packs", value: selectedPackCount, detail: "in this challenge", color: "bg-[#FCE8D5]" },
                            { label: "Collected fund", value: `₹${selectedCollectedAmount.toLocaleString("en-IN")}`, detail: "paid amount", color: "bg-[#FBE7B7]" },
                            { label: "Payment due", value: selectedChallengeBookings.filter((booking) => booking.paymentStatus !== "paid").length, detail: "orders to follow up", color: "bg-[#FADAD2]" },
                            { label: "Delivered", value: selectedDeliveredCount, detail: "confirmed orders", color: "bg-[#DDEFD8]" },
                            ...(isMahallChallenge
                              ? [{ label: "Cashback", value: `${mahallCashbackTotal}rs`, detail: "mahallu cashback", color: "bg-[#FFF2E0]" }]
                              : []),
                          ].map((stat) => (
                            <div key={stat.label} className={cn("rounded-2xl p-4", stat.color)}>
                              <p className="text-[11px] text-[#76533A]">{stat.label}</p>
                              <p className="mt-1 text-2xl font-semibold text-[#351A0D]">{stat.value}</p>
                              <p className="text-[10px] text-[#8E6B50]">{stat.detail}</p>
                            </div>
                          ))}
                        </div>

                        <div className="overflow-hidden rounded-2xl border border-white bg-white/75">
                          <div className="flex items-center justify-between border-b border-[#E9D6C1] px-4 py-3">
                            <h4 className="text-sm font-semibold text-[#351A0D]">User data</h4>
                            <span className="text-[11px] text-[#8E6B50]">{visibleChallengeBookings.length} shown</span>
                          </div>
                          {visibleChallengeBookings.length ? (
                            <div className="space-y-3 bg-[#FFF9F3] p-3 sm:p-4">
                              {visibleChallengeBookings.map((booking, orderIndex) => {
                                const student = students.find((entry) => entry.id === booking.studentId);
                                const bookingType = challengeTypes.find((t) => t.id === booking.challengeTypeId);
                                const isMahallBooking =
                                  isMahallChallenge ||
                                  (bookingType?.name.trim().toLowerCase().startsWith("mahall") ?? false);
                                const cashbackAmount = getBookingCashback(booking);
                                const paid = booking.paymentStatus === "paid";
                                const partial = booking.paymentStatus === "partially_paid";
                                const delivered = booking.deliveryStatus === "delivered";
                                const orderDate = new Date(booking.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
                                const initials = (booking.name || student?.name || "P").trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("");
                                const accent = orderIndex % 3 === 0 ? "from-[#E95620] to-[#F3A542]" : orderIndex % 3 === 1 ? "from-[#B66A30] to-[#E9BD66]" : "from-[#C94B3C] to-[#E98D69]";
                                return (
                                  <article key={booking.id} className="group relative w-full overflow-hidden rounded-2xl border border-[#F0D9C3] bg-white shadow-[0_3px_14px_rgba(110,63,30,0.06)] transition-all hover:shadow-[0_8px_22px_rgba(110,63,30,0.12)]">
                                    <div className={cn("absolute inset-y-0 left-0 w-1 bg-gradient-to-b", accent)} />
                                    <div className={cn("grid gap-3 py-3 pl-4 pr-3 sm:items-center sm:gap-4 sm:py-3 sm:pl-5 sm:pr-4", isMahallBooking ? "sm:grid-cols-[minmax(180px,1.1fr)_minmax(190px,1.1fr)_72px_auto_auto_auto]" : "sm:grid-cols-[minmax(190px,1.15fr)_minmax(200px,1.2fr)_72px_auto_auto]")}>
                                      <div className="flex min-w-0 items-center gap-3">
                                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FCEAD7] text-xs font-bold text-[#A64B1F] ring-4 ring-[#FFF7EF]">{initials || "P"}</span>
                                        <div className="min-w-0">
                                          <p className="truncate text-sm font-semibold text-[#351A0D]">{booking.name || student?.name || "Participant"}</p>
                                          <p className="mt-0.5 truncate text-[10px] text-[#8E6B50]">Order #{orderIndex + 1} · {orderDate}{student?.admissionNo ? ` · Admission ${student.admissionNo}` : ""}</p>
                                          <p className="truncate text-[10px] text-[#9A785F]">{[booking.houseName, booking.address, booking.mahall].filter(Boolean).join(", ") || "Address not provided"}</p>
                                        </div>
                                      </div>
                                      <div className="grid min-w-0 grid-cols-2 gap-2 text-[10px]">
                                        <div className="min-w-0 rounded-lg bg-[#FFF7EF] px-2.5 py-1.5"><p className="text-[8px] font-semibold uppercase tracking-wide text-[#AA7656]">Phone</p><p className="mt-0.5 truncate font-medium text-[#4C3020]">{booking.phoneNo || "—"}</p></div>
                                        <div className="min-w-0 rounded-lg bg-[#F0F7EE] px-2.5 py-1.5"><p className="text-[8px] font-semibold uppercase tracking-wide text-[#63815E]">WhatsApp</p><p className="mt-0.5 truncate font-medium text-[#3C5C38]">{booking.whatsappNo || "—"}</p></div>
                                      </div>
                                      <div className="flex items-center gap-2 rounded-xl bg-[#FFF0D9] px-3 py-2 sm:justify-center">
                                        <HugeiconsIcon icon={PackageIcon} size={16} strokeWidth={1.8} />
                                        <span className="text-xs font-bold text-[#603317]">{booking.packCount}<span className="ml-1 text-[9px] font-medium uppercase">{booking.packCount === 1 ? "pack" : "packs"}</span></span>
                                      </div>
                                      <span className={cn("w-fit rounded-full px-2.5 py-1.5 text-[9px] font-semibold", delivered ? "bg-emerald-100 text-emerald-800" : "bg-orange-100 text-orange-800")}>
                                        {delivered ? "Delivered" : "Awaiting delivery"}
                                      </span>
                                      <span className={cn("w-fit rounded-full px-2.5 py-1.5 text-[9px] font-semibold", paid ? "bg-emerald-100 text-emerald-800" : partial ? "bg-amber-100 text-amber-800" : "bg-rose-100 text-rose-800")}>
                                        {paid ? "Paid" : partial ? `Partial · ₹${booking.paymentAmount ?? 0}` : "Payment due"}
                                      </span>
                                      {isMahallBooking && (
                                        <div className="w-fit rounded-xl bg-[#FFF2E0] px-3 py-1.5 text-left sm:text-center">
                                          <p className="text-[8px] font-semibold uppercase tracking-wide text-[#9B451C]">Cashback</p>
                                          <p className="text-xs font-bold text-[#D14309]">{cashbackAmount}rs</p>
                                        </div>
                                      )}
                                    </div>
                                  </article>
                                );
                              })}
                            </div>
                          ) : (
                            <div className="flex min-h-48 items-center justify-center px-4 text-center">
                              <div>
                                <p className="text-sm font-medium text-[#65452D]">No booking data here yet</p>
                                <p className="mt-1 text-xs text-[#8E6B50]">{selectedChallengeType ? `Bookings for ${selectedChallengeType.name} will appear in this panel.` : "Bookings across all challenge categories will appear here."}</p>
                              </div>
                            </div>
                          )}
                        </div>
                      </>
                      );
                    })() : (
                      <div className="flex h-full min-h-72 items-center justify-center text-center">
                        <div>
                          <h3 className="text-lg font-semibold text-[#351A0D]">Select account</h3>
                          <p className="mt-1 text-sm text-[#8E6B50]">Choose a student to view their challenge, payment, and delivery details.</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </section>
            )}
{activeTab === "user" && (
              <div className="space-y-5">
                {/* Mobile Submenu Switcher */}
                <div className="flex flex-wrap gap-2 md:hidden">
                  <button
                    type="button"
                    onClick={() => setActiveTab("user")}
                    className="rounded-xl bg-[#E6BE98] px-3.5 py-1.5 text-xs font-semibold text-black"
                  >
                    Users
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("user-roles")}
                    className="rounded-xl bg-neutral-100 px-3.5 py-1.5 text-xs font-medium text-neutral-700"
                  >
                    Roles
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("user-settings")}
                    className="rounded-xl bg-neutral-100 px-3.5 py-1.5 text-xs font-medium text-neutral-700"
                  >
                    Settings
                  </button>
                </div>

                {/* Header Row: Title + Copy Link & Add User Buttons */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="font-sans text-xl font-bold tracking-tight text-black sm:text-2xl">
                      User Management
                    </h2>
                    <p className="text-xs text-neutral-600 sm:text-sm">
                      Helps to Sort Students / Collections Data
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <Button
                      type="button"
                      onClick={() => void handleCopyFormLink()}
                      className="h-10 gap-2 rounded-xl bg-[#F59E0B] px-4 text-sm font-semibold text-black shadow-none hover:bg-[#D97706] hover:text-white"
                    >
                      <HugeiconsIcon
                        icon={Copy01Icon}
                        size={16}
                        strokeWidth={1.75}
                      />
                      <span>Copy Link</span>
                    </Button>

                    <Button
                      type="button"
                      onClick={handleAddUser}
                      className="h-10 gap-2 rounded-xl bg-[#D14309] px-4 text-sm font-semibold text-white shadow-none hover:bg-[#B83906]"
                    >
                      <HugeiconsIcon
                        icon={Add01Icon}
                        size={16}
                        strokeWidth={1.75}
                      />
                      <span>Add User</span>
                    </Button>
                  </div>
                </div>

                {/* 2-Column Grid: Table Left + Analytics Right */}
                <div className="grid gap-4 lg:grid-cols-[2.2fr_1fr]">
                  {/* Students Table Panel */}
                  <div className="min-h-[360px] overflow-hidden rounded-2xl bg-[#FBEAE8]">
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[580px] text-left text-sm">
                        <thead>
                          <tr className="border-b border-black/10 text-xs font-semibold text-neutral-800 sm:text-sm">
                            <th className="px-4 py-3">si_no</th>
                            <th className="px-4 py-3">Admission_No</th>
                            <th className="px-4 py-3">Name</th>
                            <th className="px-4 py-3">Mobile Number</th>
                            <th className="px-4 py-3">Class</th>
                            <th className="px-4 py-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-black/5">
                          {students.length > 0 ? (
                            students.map((student, index) => (
                              <tr
                                key={student.id}
                                className="transition-colors hover:bg-black/[0.03]"
                              >
                                <td className="px-4 py-3 font-medium text-neutral-700">
                                  {index + 1}
                                </td>
                                <td className="px-4 py-3 font-mono text-xs text-neutral-800 sm:text-sm">
                                  {student.admissionNo}
                                </td>
                                <td className="px-4 py-3 font-medium text-black">
                                  {student.name}
                                </td>
                                <td className="px-4 py-3 text-neutral-700">
                                  {student.phoneNumber || "—"}
                                </td>
                                <td className="px-4 py-3 text-neutral-700">
                                  Class {student.studentClass}
                                </td>
                                <td className="px-4 py-3 text-right">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleDeleteStudent(student.id)
                                    }
                                    aria-label={`Delete ${student.name}`}
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-600 transition-colors hover:bg-red-100 hover:text-red-700"
                                  >
                                    <HugeiconsIcon
                                      icon={Delete02Icon}
                                      size={16}
                                      strokeWidth={1.75}
                                    />
                                  </button>
                                </td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td
                                colSpan={6}
                                className="px-4 py-16 text-center text-sm text-neutral-500"
                              >
                                No student entries yet. Click{" "}
                                <span className="font-semibold text-black">
                                  Copy Link
                                </span>{" "}
                                to share the form.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Analytics Panel */}
                  <div className="flex flex-col justify-between rounded-2xl bg-[#FDF2DF] p-5">
                    <div>
                      <h3 className="text-base font-bold text-black">
                        Analytics
                      </h3>
                      <p className="mt-0.5 text-xs text-neutral-600">
                        Student submissions summary
                      </p>

                      <div className="mt-4 grid grid-cols-2 gap-2.5">
                        <div className="rounded-xl bg-white/80 p-3">
                          <p className="text-xs text-neutral-500">Total</p>
                          <p className="mt-0.5 text-2xl font-bold text-black">
                            {students.length}
                          </p>
                        </div>
                        <div className="rounded-xl bg-white/80 p-3">
                          <p className="text-xs text-neutral-500">Classes</p>
                          <p className="mt-0.5 text-2xl font-bold text-black">
                            {
                              new Set(students.map((s) => s.studentClass)).size
                            }
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-wider text-neutral-600">
                          By Class
                        </p>
                        {students.length > 0 ? (
                          <div className="space-y-1.5">
                            {Array.from({ length: 10 }, (_, i) => String(i + 1))
                              .map((cls) => ({
                                cls,
                                count: students.filter(
                                  (s) => s.studentClass === cls
                                ).length,
                              }))
                              .filter((item) => item.count > 0)
                              .map((item) => (
                                <div
                                  key={item.cls}
                                  className="flex items-center justify-between rounded-lg bg-white/70 px-3 py-1.5 text-xs"
                                >
                                  <span className="font-medium text-neutral-800">
                                    Class {item.cls}
                                  </span>
                                  <span className="font-bold text-[#D14309]">
                                    {item.count}
                                  </span>
                                </div>
                              ))}
                          </div>
                        ) : (
                          <p className="text-xs text-neutral-500">
                            No class data recorded yet.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "user-roles" && (
              <div className="space-y-5">
                {/* Mobile Submenu Switcher */}
                <div className="flex flex-wrap gap-2 md:hidden">
                  <button
                    type="button"
                    onClick={() => setActiveTab("user")}
                    className="rounded-xl bg-neutral-100 px-3.5 py-1.5 text-xs font-medium text-neutral-700"
                  >
                    Users
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("user-roles")}
                    className="rounded-xl bg-[#E6BE98] px-3.5 py-1.5 text-xs font-semibold text-black"
                  >
                    Roles
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("user-settings")}
                    className="rounded-xl bg-neutral-100 px-3.5 py-1.5 text-xs font-medium text-neutral-700"
                  >
                    Settings
                  </button>
                </div>

                <div>
                  <h2 className="font-sans text-xl font-bold tracking-tight text-black sm:text-2xl">
                    User Roles
                  </h2>
                  <p className="text-xs text-neutral-600 sm:text-sm">
                    Assign one or multiple challenge types from Settings to each
                    user.
                  </p>
                </div>

                <div className="min-h-[360px] rounded-2xl bg-[#FBEAE8]">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[760px] text-left text-sm">
                      <thead>
                        <tr className="border-b border-black/10 text-xs font-semibold text-neutral-800 sm:text-sm">
                          <th className="px-4 py-3"><input type="checkbox" aria-label="Select all students" checked={students.length > 0 && selectedStudentIds.length === students.length} onChange={(e) => setSelectedStudentIds(e.target.checked ? students.map((student) => student.id) : [])} className="h-4 w-4 accent-[#D14309]" /></th>
                          <th className="px-4 py-3">si_no</th>
                          <th className="px-4 py-3">Admission_No</th>
                          <th className="px-4 py-3">Name</th>
                          <th className="px-4 py-3">Class</th>
                          <th className="px-4 py-3">Role</th>
                          <th className="px-4 py-3">Username</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-black/5">
                        {students.length > 0 ? (
                          students.map((student, index) => {
                            const selectedRoles = student.roles ?? [];
                            const isOpen =
                              openRoleDropdown?.studentId === student.id;
                            return (
                              <tr
                                key={student.id}
                                className="transition-colors hover:bg-black/[0.03]"
                              >
                              <td className="px-4 py-3"><input type="checkbox" aria-label={`Select ${student.name}`} checked={selectedStudentIds.includes(student.id)} onChange={(e) => setSelectedStudentIds((ids) => e.target.checked ? [...ids, student.id] : ids.filter((id) => id !== student.id))} className="h-4 w-4 accent-[#D14309]" /></td>
                              <td className="px-4 py-3 font-medium text-neutral-700">
                                  {index + 1}
                                </td>
                                <td className="px-4 py-3 font-mono text-xs text-neutral-800 sm:text-sm">
                                  {student.admissionNo}
                                </td>
                                <td className="px-4 py-3 font-medium text-black">
                                  {student.name}
                                </td>
                                <td className="px-4 py-3 text-neutral-700">
                                  Class {student.studentClass}
                                </td>
                                <td className="px-4 py-3">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      if (isOpen) {
                                        setOpenRoleDropdown(null);
                                        return;
                                      }
                                      const rect =
                                        e.currentTarget.getBoundingClientRect();
                                      setOpenRoleDropdown({
                                        studentId: student.id,
                                        top: rect.bottom + 6,
                                        left: Math.min(
                                          rect.left,
                                          window.innerWidth - 240
                                        ),
                                      });
                                    }}
                                    className="flex min-w-[180px] items-center justify-between gap-2 rounded-xl border border-black/10 bg-white px-3 py-1.5 text-xs font-medium text-black transition-colors hover:bg-neutral-50"
                                  >
                                    <span className="truncate">
                                      {selectedRoles.length > 0
                                        ? selectedRoles.join(", ")
                                        : "Select roles"}
                                    </span>
                                    <HugeiconsIcon
                                      icon={ArrowDown01Icon}
                                      size={14}
                                      strokeWidth={1.75}
                                      className={cn(
                                        "shrink-0 transition-transform duration-150",
                                        isOpen ? "rotate-180" : "rotate-0"
                                      )}
                                    />
                                  </button>
                                </td>
                                <td className="px-4 py-3 font-mono text-xs text-neutral-800 sm:text-sm">
                                  {selectedRoles.length > 0 ? (
                                    <div className="flex items-center gap-2 whitespace-nowrap">
                                      {selectedRoles.map((role, index) => {
                                        const roleType = challengeTypes.find(
                                          (type) => type.name === role
                                        );
                                        return roleType?.serialCode ? (
                                          <span key={role}>
                                            {index > 0 ? ", " : ""}
                                            {roleType.serialCode}{student.admissionNo}
                                          </span>
                                        ) : null;
                                      })}
                                    </div>
                                  ) : (
                                    student.admissionNo
                                  )}
                                </td>
                                <td className="px-4 py-3 text-right">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleDeleteStudent(student.id)
                                    }
                                    aria-label={`Delete ${student.name}`}
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-600 transition-colors hover:bg-red-100 hover:text-red-700"
                                  >
                                    <HugeiconsIcon
                                      icon={Delete02Icon}
                                      size={16}
                                      strokeWidth={1.75}
                                    />
                                  </button>
                                </td>
                              </tr>
                            );
                          })
                        ) : (
                          <tr>
                            <td
                              colSpan={8}
                              className="px-4 py-16 text-center text-sm text-neutral-500"
                            >
                              No student entries yet. Submit entries via the{" "}
                              <span className="font-semibold text-black">
                                /form
                              </span>{" "}
                              page.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                  {selectedStudentIds.length > 0 && (
                    <div className="fixed bottom-5 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-fit -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-2xl border border-black/10 bg-white px-4 py-3 shadow-lg">
                      <span className="text-sm font-medium text-neutral-700">{selectedStudentIds.length} selected</span>
                      <select aria-label="Category to assign" value={bulkRole} onChange={(e) => setBulkRole(e.target.value)} className="h-9 rounded-lg border border-black/10 bg-white px-3 text-sm">
                        <option value="">Select category</option>
                        {challengeTypes.map((type) => <option key={type.id} value={type.name}>{type.name}</option>)}
                      </select>
                      <Button type="button" onClick={handleBulkAssignRole} className="h-9 rounded-lg bg-[#D14309] px-3 text-sm text-white hover:bg-[#B83906]">Assign category</Button>
                      <Button type="button" onClick={handleBulkDeleteStudents} variant="outline" className="h-9 rounded-lg border-red-200 px-3 text-sm text-red-700 hover:bg-red-50">Delete selected</Button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === "user-settings" && (
              <div className="space-y-5">
                {/* Mobile Submenu Switcher */}
                <div className="flex flex-wrap gap-2 md:hidden">
                  <button
                    type="button"
                    onClick={() => setActiveTab("user")}
                    className="rounded-xl bg-neutral-100 px-3.5 py-1.5 text-xs font-medium text-neutral-700"
                  >
                    Users
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("user-roles")}
                    className="rounded-xl bg-neutral-100 px-3.5 py-1.5 text-xs font-medium text-neutral-700"
                  >
                    Roles
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("user-settings")}
                    className="rounded-xl bg-[#E6BE98] px-3.5 py-1.5 text-xs font-semibold text-black"
                  >
                    Settings
                  </button>
                </div>

                <div>
                  <h2 className="font-sans text-xl font-bold tracking-tight text-black sm:text-2xl">
                    Challenge Settings
                  </h2>
                  <p className="text-xs text-neutral-600 sm:text-sm">
                    Create and manage challenge types such as Individual or
                    Mahall.
                  </p>
                </div>

                <div className="grid gap-5 lg:grid-cols-[1fr_1.6fr]">
                  {/* Create Challenge Type Form */}
                  <Card className="rounded-2xl border-neutral-200 bg-white shadow-xs">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base font-bold text-black">
                        Create Challenge Type
                      </CardTitle>
                      <CardDescription className="text-xs text-neutral-600">
                        Add a new challenge category type.
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <form
                        onSubmit={handleCreateChallengeType}
                        className="space-y-4"
                      >
                        <div className="space-y-1.5">
                          <label
                            htmlFor="type-name"
                            className="text-sm font-medium text-neutral-800"
                          >
                            Type Name
                          </label>
                          <Input
                            id="type-name"
                            type="text"
                            placeholder="e.g. Individual, Mahall"
                            value={typeName}
                            onChange={(e) => setTypeName(e.target.value)}
                            className="h-11 rounded-xl border-neutral-200 text-base text-black placeholder:text-neutral-400 focus-visible:ring-[#D14309] sm:text-sm"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label
                            htmlFor="type-serial-code"
                            className="text-sm font-medium text-neutral-800"
                          >
                            Serial Code
                          </label>
                          <Input
                            id="type-serial-code"
                            type="text"
                            placeholder="e.g. IND-001"
                            value={typeSerialCode}
                            onChange={(e) => setTypeSerialCode(e.target.value)}
                            className="h-11 rounded-xl border-neutral-200 text-base text-black placeholder:text-neutral-400 focus-visible:ring-[#D14309] sm:text-sm"
                          />
                        </div>

                        <Button
                          type="submit"
                          className="h-11 w-full gap-2 rounded-xl bg-[#D14309] text-sm font-semibold text-white shadow-none hover:bg-[#B83906]"
                        >
                          <HugeiconsIcon
                            icon={Add01Icon}
                            size={17}
                            strokeWidth={1.75}
                          />
                          <span>Create Challenge Type</span>
                        </Button>
                      </form>
                    </CardContent>
                  </Card>

                  {/* Challenge Types Table */}
                  <div className="min-h-[300px] overflow-hidden rounded-2xl bg-[#FBEAE8]">
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[440px] text-left text-sm">
                        <thead>
                          <tr className="border-b border-black/10 text-xs font-semibold text-neutral-800 sm:text-sm">
                            <th className="px-4 py-3">si_no</th>
                            <th className="px-4 py-3">Type Name</th>
                            <th className="px-4 py-3">Serial Code</th>
                            <th className="px-4 py-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-black/5">
                          {challengeTypes.length > 0 ? (
                            challengeTypes.map((item, index) => (
                              <tr
                                key={item.id}
                                className="transition-colors hover:bg-black/[0.03]"
                              >
                                <td className="px-4 py-3 font-medium text-neutral-700">
                                  {index + 1}
                                </td>
                                <td className="px-4 py-3 font-semibold text-black">
                                  {item.name}
                                </td>
                                <td className="px-4 py-3 text-neutral-700">
                                  {item.serialCode || "—"}
                                </td>
                                <td className="px-4 py-3 text-right">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleDeleteChallengeType(item.id)
                                    }
                                    aria-label={`Delete ${item.name}`}
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-600 transition-colors hover:bg-red-100 hover:text-red-700"
                                  >
                                    <HugeiconsIcon
                                      icon={Delete02Icon}
                                      size={16}
                                      strokeWidth={1.75}
                                    />
                                  </button>
                                </td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td
                                colSpan={4}
                                className="px-4 py-14 text-center text-sm text-neutral-500"
                              >
                                No challenge types created yet. Use the form to
                                add types by name.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-xs">
                  <div className="flex flex-col gap-3 border-b border-neutral-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                    <div>
                      <h3 className="text-base font-bold text-black">Owner Accounts</h3>
                      <p className="mt-1 text-xs text-neutral-500">Give trusted people their own username and password to access this portal.</p>
                    </div>
                    {session.isAdmin && (
                      <Button type="button" onClick={() => {
                        if (!session.accessToken) { toast.error("Sign out, then sign in again to enable owner management."); return; }
                        setOwnerModalOpen(true);
                      }} className="h-10 gap-2 rounded-xl bg-[#D14309] px-4 text-sm font-semibold text-white hover:bg-[#B83906]">
                        <HugeiconsIcon icon={Add01Icon} size={17} strokeWidth={1.75} /> Add Owners
                      </Button>
                    )}
                  </div>
                  {!session.accessToken ? (
                    <p className="p-5 text-sm text-amber-800">Sign out and sign in again to manage owner accounts securely.</p>
                  ) : owners.length ? (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[420px] text-left text-sm">
                        <thead><tr className="bg-[#FFF8EF] text-[11px] font-semibold uppercase tracking-wide text-[#9A7354]"><th className="px-5 py-3">SI_NO</th><th className="px-5 py-3">Username</th><th className="px-5 py-3">Created</th>{session.isAdmin && <th className="px-5 py-3 text-right">Actions</th>}</tr></thead>
                        <tbody className="divide-y divide-neutral-100">
                          {owners.map((owner, index) => (
                            <tr key={owner.id} className="hover:bg-[#FFFCF8]">
                              <td className="px-5 py-3 text-neutral-500">{index + 1}</td>
                              <td className="px-5 py-3 font-medium text-neutral-900">{owner.username}</td>
                              <td className="px-5 py-3 text-xs text-neutral-500">{new Date(owner.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</td>
                              {session.isAdmin && <td className="px-5 py-3 text-right"><button type="button" onClick={() => void handleDeleteOwner(owner)} aria-label={`Delete owner ${owner.username}`} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 transition hover:bg-red-50 hover:text-red-700"><HugeiconsIcon icon={Delete02Icon} size={16} strokeWidth={1.75} /></button></td>}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="p-6 text-center text-sm text-neutral-500">No additional owner accounts yet.</div>
                  )}
                </section>

                {ownerModalOpen && (
                  <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#2D160C]/45 p-4 backdrop-blur-sm" role="presentation">
                    <section role="dialog" aria-modal="true" aria-labelledby="owner-dialog-title" className="w-full max-w-md overflow-hidden rounded-3xl border border-white/70 bg-white shadow-2xl">
                      <div className="bg-gradient-to-br from-[#FFF0D9] via-[#FFE4C8] to-[#F9D3B4] p-6">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#D14309] shadow-sm"><HugeiconsIcon icon={UserGroupIcon} size={23} strokeWidth={1.7} /></div>
                        <h3 id="owner-dialog-title" className="mt-4 text-xl font-bold text-[#351A0D]">Add an owner</h3>
                        <p className="mt-1 text-sm text-[#805D43]">Create a secure sign-in for another portal manager.</p>
                      </div>
                      <form onSubmit={handleCreateOwner} className="space-y-4 p-6">
                        <div className="space-y-1.5">
                          <label htmlFor="owner-username" className="text-sm font-medium text-neutral-800">Username</label>
                          <Input id="owner-username" required minLength={3} maxLength={40} autoComplete="off" value={ownerUsername} onChange={(event) => setOwnerUsername(event.target.value)} placeholder="e.g. manager01" className="h-11 rounded-xl border-neutral-200" />
                          <p className="text-[11px] text-neutral-500">Use letters, numbers, dots, underscores, or hyphens.</p>
                        </div>
                        <div className="space-y-1.5">
                          <label htmlFor="owner-password" className="text-sm font-medium text-neutral-800">Password</label>
                          <Input id="owner-password" required minLength={8} maxLength={128} type="password" autoComplete="new-password" value={ownerPassword} onChange={(event) => setOwnerPassword(event.target.value)} placeholder="At least 8 characters" className="h-11 rounded-xl border-neutral-200" />
                        </div>
                        <div className="flex gap-2 pt-1">
                          <Button type="button" variant="outline" onClick={() => setOwnerModalOpen(false)} className="h-11 flex-1 rounded-xl">Cancel</Button>
                          <Button type="submit" disabled={ownerSaving} className="h-11 flex-1 rounded-xl bg-[#D14309] text-white hover:bg-[#B83906]">{ownerSaving ? "Creating…" : "Create Owner"}</Button>
                        </div>
                      </form>
                    </section>
                  </div>
                )}
              </div>
            )}

            {activeTab === "whatsapp" && (
              <div className="space-y-5">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="font-sans text-xl font-bold tracking-tight text-black sm:text-2xl">
                      WhatsApp Linked Devices
                    </h2>
                    <p className="text-xs text-neutral-600 sm:text-sm">
                      Link your WhatsApp account to send automated challenge
                      updates.
                    </p>
                  </div>

                  {whatsappStatus.status === "connected" ? (
                    <span className="inline-flex w-fit items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" />
                      Connected
                    </span>
                  ) : (
                    <span className="inline-flex w-fit items-center gap-2 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700">
                      <HugeiconsIcon
                        icon={QrCodeIcon}
                        size={14}
                        strokeWidth={1.75}
                      />
                      {whatsappStatus.status === "connecting"
                        ? "Generating QR..."
                        : whatsappStatus.status === "qr"
                          ? "Waiting for scan"
                          : "Disconnected"}
                    </span>
                  )}
                </div>

                {whatsappStatus.status === "connected" ? (
                  <Card className="rounded-2xl border-emerald-200 bg-white shadow-xs">
                    <CardHeader className="pb-3">
                      <div className="flex items-center gap-2.5 text-emerald-700">
                        <HugeiconsIcon
                          icon={CheckmarkCircle02Icon}
                          size={22}
                          strokeWidth={1.75}
                        />
                        <CardTitle className="text-xl font-bold text-black">
                          WhatsApp Connected
                        </CardTitle>
                      </div>
                      <CardDescription className="text-sm text-neutral-600">
                        Your WhatsApp session is active and stays connected until
                        you stop the connection.
                      </CardDescription>
                    </CardHeader>

                    <CardContent className="space-y-4">
                      <div className="grid gap-3 sm:grid-cols-3">
                        <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-3.5">
                          <p className="text-xs font-medium text-neutral-500">
                            Status
                          </p>
                          <p className="mt-1 text-base font-semibold text-emerald-700">
                            Connected
                          </p>
                        </div>
                        <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-3.5">
                          <p className="text-xs font-medium text-neutral-500">
                            Linked Device
                          </p>
                          <p className="mt-1 text-sm font-medium text-black">
                            {whatsappStatus.pushName
                              ? `${whatsappStatus.pushName}${whatsappStatus.phoneNumber ? ` (+${whatsappStatus.phoneNumber})` : ""}`
                              : whatsappStatus.phoneNumber
                                ? `+${whatsappStatus.phoneNumber}`
                                : "Active"}
                          </p>
                        </div>
                        <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-3.5">
                          <p className="text-xs font-medium text-neutral-500">
                            Linked At
                          </p>
                          <p className="mt-1 text-sm font-medium text-black">
                            {whatsappStatus.connectedAt
                              ? new Date(whatsappStatus.connectedAt).toLocaleString()
                              : "Just now"}
                          </p>
                        </div>
                      </div>

                      <div className="pt-1">
                        <Button
                          type="button"
                          disabled={whatsappLoading}
                          onClick={handleStopWhatsappConnection}
                          className="h-11 gap-2 rounded-xl bg-red-600 px-5 text-sm font-semibold text-white shadow-none hover:bg-red-700"
                        >
                          <HugeiconsIcon
                            icon={Delete02Icon}
                            size={18}
                            strokeWidth={1.75}
                          />
                          <span>
                            {whatsappLoading ? "Stopping..." : "Stop Connection"}
                          </span>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ) : (
                  <Card className="rounded-2xl border-neutral-200 bg-white shadow-xs">
                    <CardContent className="grid gap-6 p-6 md:grid-cols-[1.2fr_1fr] md:items-center">
                      <div className="space-y-4">
                        <div className="flex items-center gap-2 text-[#16A34A]">
                          <HugeiconsIcon
                            icon={WhatsappIcon}
                            size={22}
                            strokeWidth={1.75}
                          />
                          <span className="text-sm font-bold text-black">
                            Link a Device with QR Code
                          </span>
                        </div>

                        <ol className="space-y-2.5 text-sm text-neutral-700">
                          <li className="flex items-start gap-2.5">
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F7DCC2] text-xs font-bold text-black">
                              1
                            </span>
                            <span>
                              Open <strong>WhatsApp</strong> on your phone.
                            </span>
                          </li>
                          <li className="flex items-start gap-2.5">
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F7DCC2] text-xs font-bold text-black">
                              2
                            </span>
                            <span>
                              Tap <strong>Menu</strong> or{" "}
                              <strong>Settings</strong> and select{" "}
                              <strong>Linked Devices</strong>.
                            </span>
                          </li>
                          <li className="flex items-start gap-2.5">
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F7DCC2] text-xs font-bold text-black">
                              3
                            </span>
                            <span>
                              Tap <strong>Link a Device</strong> and point your
                              phone at this QR code. It will connect
                              automatically once scanned.
                            </span>
                          </li>
                        </ol>

                        {whatsappStatus.lastError && (
                          <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
                            {whatsappStatus.lastError}
                          </p>
                        )}

                        <div className="flex flex-wrap gap-2.5 pt-2">
                          <Button
                            type="button"
                            variant="outline"
                            disabled={whatsappLoading}
                            onClick={handleRefreshQr}
                            className="h-10 gap-2 rounded-xl border-neutral-200 px-4 text-sm font-medium text-black hover:bg-neutral-100"
                          >
                            <HugeiconsIcon
                              icon={RefreshIcon}
                              size={16}
                              strokeWidth={1.75}
                            />
                            <span>
                              {whatsappLoading ? "Refreshing..." : "Refresh QR"}
                            </span>
                          </Button>
                        </div>

                        <form
                          onSubmit={handleRequestPairCode}
                          className="space-y-2.5 rounded-xl border border-neutral-200 bg-neutral-50/70 p-3.5"
                        >
                          <p className="text-xs font-bold text-black">
                            Or link with Phone Number (No QR needed)
                          </p>
                          <p className="text-[11px] text-neutral-600">
                            In WhatsApp: <strong>Linked Devices → Link a Device → Link with phone number instead</strong>.
                          </p>
                          <div className="flex flex-col gap-2 sm:flex-row">
                            <Input
                              type="tel"
                              value={whatsappPairPhone}
                              onChange={(event) => setWhatsappPairPhone(event.target.value)}
                              placeholder="WhatsApp number (e.g. 919876543210)"
                              className="h-10 flex-1 rounded-xl border-neutral-200 bg-white text-sm"
                            />
                            <Button
                              type="submit"
                              disabled={whatsappPairLoading}
                              className="h-10 rounded-xl bg-[#D14309] px-4 text-xs font-semibold text-white shadow-none hover:bg-[#B83906]"
                            >
                              {whatsappPairLoading ? "Getting code..." : "Get Code"}
                            </Button>
                          </div>
                          {whatsappPairCode && (
                            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-center">
                              <p className="text-[11px] font-medium text-emerald-800">
                                Enter this code on your phone:
                              </p>
                              <p className="mt-1 font-mono text-2xl font-bold tracking-[0.2em] text-emerald-900">
                                {whatsappPairCode}
                              </p>
                            </div>
                          )}
                        </form>
                      </div>

                      <div className="flex flex-col items-center justify-center rounded-2xl border border-neutral-200 bg-neutral-50/70 p-6">
                        <div className="flex h-[222px] w-[222px] items-center justify-center rounded-2xl bg-white p-4 shadow-xs">
                          {whatsappStatus.qr ? (
                            <QRCodeSVG
                              value={whatsappStatus.qr}
                              size={190}
                              bgColor="#FFFFFF"
                              fgColor="#111111"
                              level="M"
                            />
                          ) : (
                            <p className="text-center text-xs text-neutral-500">
                              {whatsappStatus.status === "connecting"
                                ? "Generating WhatsApp QR code..."
                                : "Click Refresh QR to load QR code"}
                            </p>
                          )}
                        </div>
                        <p className="mt-3 text-xs text-neutral-500">
                          Scan with WhatsApp Linked Devices
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                )}

                <Card className="rounded-2xl border-neutral-200 bg-white shadow-xs">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg font-bold text-black">
                      WhatsApp Messages (Image + Text)
                    </CardTitle>
                    <CardDescription className="text-sm text-neutral-600">
                      Create separate messages for new bookings and paid orders.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-5">
                    <div className="flex flex-wrap gap-2 rounded-xl bg-neutral-50 p-1.5">
                      {([
                        ["booking", "When a booking is placed"],
                        ["payment_receipt", "When payment is marked paid"],
                      ] as const).map(([event, label]) => (
                        <button
                          key={event}
                          type="button"
                          onClick={() => setWhatsappTemplateEvent(event)}
                          className={cn("rounded-lg px-4 py-2 text-sm font-semibold transition-colors", whatsappTemplateEvent === event ? "bg-white text-[#D14309] shadow-sm" : "text-neutral-600 hover:bg-white/70")}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <form onSubmit={handleSaveWhatsappTemplate} className="space-y-4">
                      <div className="grid gap-5 md:grid-cols-[1.4fr_1fr]">
                        <div className="space-y-4">
                          <div className="space-y-1.5">
                            <label
                              htmlFor="wa-image-url"
                              className="text-sm font-semibold text-black"
                            >
                              Image Link
                            </label>
                            <Input
                              id="wa-image-url"
                              type="url"
                              value={activeWhatsappTemplate.imageUrl}
                              onChange={(event) => setWhatsappTemplates((current) => ({
                                ...current,
                                [whatsappTemplateEvent]: { ...current[whatsappTemplateEvent], imageUrl: event.target.value },
                              }))}
                              placeholder="https://res.cloudinary.com/da6fjyirm/image/upload/v1797355075/date_thnks_copy_b3xzk1.jpg"
                              className="h-11 rounded-xl border-neutral-200"
                            />
                          </div>

                          <div className="space-y-1.5">
                            <label
                              htmlFor="wa-template-message"
                              className="text-sm font-semibold text-black"
                            >
                              Message
                            </label>
                            <textarea
                              id="wa-template-message"
                              rows={5}
                              value={activeWhatsappTemplate.message}
                              onChange={(event) => setWhatsappTemplates((current) => ({
                                ...current,
                                [whatsappTemplateEvent]: { ...current[whatsappTemplateEvent], message: event.target.value },
                              }))}
                              placeholder="Enter the message text to send with the image..."
                              className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-black placeholder:text-neutral-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D14309]"
                            />
                            {whatsappTemplateEvent === "payment_receipt" && (
                              <p className="text-xs leading-relaxed text-neutral-500">
                                Use {"{location}"} for the house name on Mahallu bookings or the address on Individual bookings. You can also use {"{name}"}, {"{houseName}"}, {"{address}"}, and {"{orderCount}"}. Order count is the number of packs booked.
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-neutral-50/70 p-4">
                          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500">
                            Image Preview
                          </p>
                          <div className="flex min-h-[180px] flex-1 items-center justify-center overflow-hidden rounded-xl border border-dashed border-neutral-200 bg-white p-2">
                            {activeWhatsappTemplate.imageUrl.trim() ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={activeWhatsappTemplate.imageUrl.trim()}
                                alt="WhatsApp template preview"
                                className="max-h-52 w-auto rounded-lg object-contain"
                              />
                            ) : (
                              <span className="text-xs text-neutral-400">
                                Paste an image URL to preview
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {whatsappTemplateEvent === "payment_receipt" && (
                        <div className="space-y-3 rounded-2xl border border-[#F0D9C3] bg-[#FFFDF9] p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <h4 className="text-sm font-bold text-black">
                                Pack-Specific Images &amp; Messages
                              </h4>
                              <p className="text-xs text-neutral-600">
                                Add different images and messages per pack count (e.g. 1 pack, 2 packs). Falls back to the default message above if not listed.
                              </p>
                            </div>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                const currentList = activeWhatsappTemplate.packTemplates ?? [];
                                const maxPack = currentList.reduce((max, item) => Math.max(max, item.packCount), 0);
                                setWhatsappTemplates((current) => ({
                                  ...current,
                                  payment_receipt: {
                                    ...current.payment_receipt,
                                    packTemplates: [
                                      ...currentList,
                                      { packCount: maxPack + 1, imageUrl: "", message: "" },
                                    ],
                                  },
                                }));
                              }}
                              className="h-9 gap-1.5 rounded-xl border-[#E8CDB3] bg-white text-xs font-semibold text-[#D14309] hover:bg-[#FFF3E3]"
                            >
                              <HugeiconsIcon icon={Add01Icon} size={14} strokeWidth={2} />
                              <span>Add Pack Entry</span>
                            </Button>
                          </div>

                          {(activeWhatsappTemplate.packTemplates ?? []).length > 0 ? (
                            <div className="space-y-3">
                              {(activeWhatsappTemplate.packTemplates ?? []).map((entry, idx) => (
                                <div
                                  key={`pack-template-${idx}`}
                                  className="grid gap-3 rounded-xl border border-neutral-200 bg-white p-3.5 md:grid-cols-[110px_1fr_1fr_auto] md:items-start"
                                >
                                  <div className="space-y-1">
                                    <label className="text-[11px] font-semibold text-neutral-600">
                                      Pack Count
                                    </label>
                                    <Input
                                      type="number"
                                      min={1}
                                      step={1}
                                      required
                                      value={entry.packCount}
                                      onChange={(event) => {
                                        const nextCount = Math.max(1, Number(event.target.value) || 1);
                                        setWhatsappTemplates((current) => ({
                                          ...current,
                                          payment_receipt: {
                                            ...current.payment_receipt,
                                            packTemplates: (current.payment_receipt.packTemplates ?? []).map((item, i) =>
                                              i === idx ? { ...item, packCount: nextCount } : item
                                            ),
                                          },
                                        }));
                                      }}
                                      className="h-10 rounded-xl border-neutral-200 text-sm font-semibold"
                                    />
                                  </div>

                                  <div className="space-y-1.5">
                                    <label className="text-[11px] font-semibold text-neutral-600">
                                      Image Link
                                    </label>
                                    <Input
                                      type="url"
                                      value={entry.imageUrl}
                                      onChange={(event) => {
                                        const nextUrl = event.target.value;
                                        setWhatsappTemplates((current) => ({
                                          ...current,
                                          payment_receipt: {
                                            ...current.payment_receipt,
                                            packTemplates: (current.payment_receipt.packTemplates ?? []).map((item, i) =>
                                              i === idx ? { ...item, imageUrl: nextUrl } : item
                                            ),
                                          },
                                        }));
                                      }}
                                      placeholder="https://..."
                                      className="h-10 rounded-xl border-neutral-200 text-sm"
                                    />
                                    {entry.imageUrl.trim() && (
                                      // eslint-disable-next-line @next/next/no-img-element
                                      <img
                                        src={entry.imageUrl.trim()}
                                        alt={`Pack ${entry.packCount} preview`}
                                        className="h-20 w-auto rounded-lg border border-neutral-100 object-contain"
                                      />
                                    )}
                                  </div>

                                  <div className="space-y-1">
                                    <label className="text-[11px] font-semibold text-neutral-600">
                                      Message
                                    </label>
                                    <textarea
                                      rows={3}
                                      value={entry.message}
                                      onChange={(event) => {
                                        const nextMessage = event.target.value;
                                        setWhatsappTemplates((current) => ({
                                          ...current,
                                          payment_receipt: {
                                            ...current.payment_receipt,
                                            packTemplates: (current.payment_receipt.packTemplates ?? []).map((item, i) =>
                                              i === idx ? { ...item, message: nextMessage } : item
                                            ),
                                          },
                                        }));
                                      }}
                                      placeholder={`Message for ${entry.packCount} pack${entry.packCount === 1 ? "" : "s"}...`}
                                      className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-black placeholder:text-neutral-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D14309]"
                                    />
                                  </div>

                                  <button
                                    type="button"
                                    aria-label={`Remove pack ${entry.packCount} entry`}
                                    onClick={() => {
                                      setWhatsappTemplates((current) => ({
                                        ...current,
                                        payment_receipt: {
                                          ...current.payment_receipt,
                                          packTemplates: (current.payment_receipt.packTemplates ?? []).filter(
                                            (_, i) => i !== idx
                                          ),
                                        },
                                      }));
                                    }}
                                    className="mt-5 inline-flex h-10 w-10 items-center justify-center rounded-xl text-neutral-500 transition-colors hover:bg-red-50 hover:text-red-600"
                                  >
                                    <HugeiconsIcon icon={Delete02Icon} size={17} strokeWidth={1.75} />
                                  </button>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="rounded-xl border border-dashed border-[#E8CDB3] bg-white/70 px-4 py-4 text-center text-xs text-neutral-500">
                              No pack-specific entries yet. Click &ldquo;Add Pack Entry&rdquo; to set different images &amp; messages for 1 pack, 2 packs, etc.
                            </p>
                          )}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-4">
                        <Button
                          type="submit"
                          disabled={whatsappTemplateSaving}
                          className="h-10 gap-2 rounded-xl bg-[#D14309] px-5 text-sm font-semibold text-white shadow-none hover:bg-[#B83906]"
                        >
                          <HugeiconsIcon
                            icon={CheckmarkCircle02Icon}
                            size={16}
                            strokeWidth={1.75}
                          />
                          <span>
                            {whatsappTemplateSaving ? "Saving..." : "Save Message"}
                          </span>
                        </Button>
                        {activeWhatsappTemplate.updatedAt && (
                          <span className="text-xs text-neutral-500">
                            Last saved:{" "}
                            {new Date(activeWhatsappTemplate.updatedAt).toLocaleString()}
                          </span>
                        )}
                      </div>
                    </form>

                    {whatsappStatus.status === "connected" && (
                      <form
                        onSubmit={handleSendWhatsappTest}
                        className="flex flex-col gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 sm:flex-row sm:items-center"
                      >
                        <Input
                          type="tel"
                          value={whatsappTestPhone}
                          onChange={(event) =>
                            setWhatsappTestPhone(event.target.value)
                          }
                          placeholder="Test phone number (e.g. 9876543210)"
                          className="h-10 flex-1 rounded-xl border-emerald-200 bg-white"
                        />
                        <Button
                          type="submit"
                          disabled={whatsappSendingTest}
                          className="h-10 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white shadow-none hover:bg-emerald-700"
                        >
                          {whatsappSendingTest ? "Sending..." : "Send Test"}
                        </Button>
                      </form>
                    )}
                  </CardContent>
                </Card>

                <Card className="rounded-2xl border-neutral-200 bg-white shadow-xs">
                  <CardHeader className="pb-3">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <CardTitle className="text-lg font-bold text-black">
                          Unsent WhatsApp Messages
                        </CardTitle>
                        <CardDescription className="text-sm text-neutral-600">
                          Scan for bookings or paid orders whose WhatsApp message was not sent while disconnected, then send them all.
                        </CardDescription>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          disabled={whatsappScanning || whatsappSendingAll}
                          onClick={() => void handleScanPendingWhatsapp()}
                          className="h-10 gap-2 rounded-xl border-neutral-200 px-4 text-sm font-medium text-black hover:bg-neutral-100"
                        >
                          <HugeiconsIcon icon={RefreshIcon} size={16} strokeWidth={1.75} />
                          <span>{whatsappScanning ? "Scanning..." : "Scan"}</span>
                        </Button>
                        <Button
                          type="button"
                          disabled={whatsappSendingAll || whatsappScanning}
                          onClick={() => void handleSendAllPendingWhatsapp()}
                          className="h-10 gap-2 rounded-xl bg-[#D14309] px-5 text-sm font-semibold text-white shadow-none hover:bg-[#B83906]"
                        >
                          <HugeiconsIcon icon={WhatsappIcon} size={16} strokeWidth={1.75} />
                          <span>{whatsappSendingAll ? "Sending..." : "Send"}</span>
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {whatsappPending ? (
                      whatsappPending.totalPending > 0 ? (
                        <div className="space-y-3">
                          <div className="flex flex-wrap gap-2 text-xs font-semibold">
                            <span className="rounded-full bg-[#FFF2E0] px-3 py-1 text-[#9B451C]">
                              Total Unsent: {whatsappPending.totalPending}
                            </span>
                            <span className="rounded-full bg-neutral-100 px-3 py-1 text-neutral-700">
                              Booking: {whatsappPending.pendingBookingCount}
                            </span>
                            <span className="rounded-full bg-emerald-50 px-3 py-1 text-emerald-700">
                              Paid Receipt: {whatsappPending.pendingReceiptCount}
                            </span>
                          </div>
                          <div className="max-h-60 divide-y divide-neutral-100 overflow-y-auto rounded-xl border border-neutral-200">
                            {whatsappPending.items.map((item) => (
                              <div
                                key={item.bookingId}
                                className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                              >
                                <div>
                                  <p className="font-semibold text-black">
                                    {item.name || `Order #${item.bookingId}`} · {item.phoneNo}
                                  </p>
                                  <p className="text-[11px] text-neutral-500">
                                    Order #{item.bookingId} · {item.packCount} {item.packCount === 1 ? "pack" : "packs"}
                                  </p>
                                </div>
                                <div className="flex gap-1.5">
                                  {item.needsBooking && (
                                    <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-semibold text-amber-800">
                                      Booking
                                    </span>
                                  )}
                                  {item.needsReceipt && (
                                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700">
                                      Paid Receipt
                                    </span>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <p className="rounded-xl bg-emerald-50/70 px-4 py-3 text-xs font-medium text-emerald-700">
                          All booking and paid receipt WhatsApp messages have been sent.
                        </p>
                      )
                    ) : (
                      <p className="rounded-xl border border-dashed border-neutral-200 px-4 py-4 text-center text-xs text-neutral-500">
                        Click &ldquo;Send&rdquo; (or &ldquo;Scan&rdquo;) to check how many unsent messages and numbers are waiting.
                      </p>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Role Multi-Select Overlay Dropdown */}
      {openRoleDropdown && (
        <>
          <div
            onClick={() => setOpenRoleDropdown(null)}
            className="fixed inset-0 z-40"
          />
          <div
            style={{
              top: openRoleDropdown.top,
              left: openRoleDropdown.left,
            }}
            className="fixed z-50 w-56 rounded-xl border border-neutral-200 bg-white p-1.5 shadow-xl animate-in fade-in-0 zoom-in-95 duration-150"
          >
            {challengeTypes.length > 0 ? (
              <div className="max-h-52 space-y-1 overflow-y-auto">
                {challengeTypes.map((ct) => {
                  const targetStudent = students.find(
                    (s) => s.id === openRoleDropdown.studentId
                  );
                  const checkedRole = (targetStudent?.roles ?? []).includes(
                    ct.name
                  );
                  return (
                    <label
                      key={ct.id}
                      className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-neutral-800 transition-colors hover:bg-[#FBEAD6]"
                    >
                      <input
                        type="checkbox"
                        checked={checkedRole}
                        onChange={() =>
                          handleToggleStudentRole(
                            openRoleDropdown.studentId,
                            ct.name
                          )
                        }
                        className="h-3.5 w-3.5 accent-[#D14309]"
                      />
                      <span className="truncate">{ct.name}</span>
                    </label>
                  );
                })}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setOpenRoleDropdown(null);
                  setActiveTab("user-settings");
                }}
                className="w-full rounded-lg px-2.5 py-2 text-left text-xs text-neutral-600 hover:bg-neutral-100"
              >
                No types yet. Click to add in Settings.
              </button>
            )}
          </div>
        </>
      )}

      {/* Mobile Bottom Navigation Bar */}
      {mobileMoreOpen && (
        <>
          <button type="button" aria-label="Close more menu" onClick={() => setMobileMoreOpen(false)} className="fixed inset-0 z-40 bg-black/10 md:hidden" />
          <div role="menu" className="fixed right-4 bottom-20 z-50 max-h-[70vh] w-56 overflow-y-auto rounded-2xl border border-[#E8CFAD] bg-white p-1.5 shadow-xl md:hidden">
            <p className="px-3 py-2 text-xs font-semibold text-[#8E6B50]">Signed in as {session.username}</p>
            <button type="button" role="menuitem" onClick={() => { setActiveTab("user-roles"); setUserMenuOpen(true); setMobileMoreOpen(false); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-neutral-800 hover:bg-[#FFF2E0]"><HugeiconsIcon icon={UserGroupIcon} size={17} strokeWidth={1.75} />Roles</button>
            <button type="button" role="menuitem" onClick={() => { setActiveTab("user-settings"); setUserMenuOpen(true); setMobileMoreOpen(false); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-neutral-800 hover:bg-[#FFF2E0]"><HugeiconsIcon icon={Settings01Icon} size={17} strokeWidth={1.75} />Settings</button>
            {session.isAdmin && <button type="button" role="menuitem" onClick={() => { setActiveTab("whatsapp"); setMobileMoreOpen(false); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-neutral-800 hover:bg-[#FFF2E0]"><HugeiconsIcon icon={WhatsappIcon} size={17} strokeWidth={1.75} />WhatsApp</button>}
            <button type="button" role="menuitem" onClick={() => { setActiveTab("scan"); setMobileMoreOpen(false); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-neutral-800 hover:bg-[#FFF2E0]"><ScanLine size={17} />QR Scan</button>
            <div className="my-1 border-t border-neutral-100" />
            <button type="button" role="menuitem" onClick={handleSignOut} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#A92A1D] hover:bg-red-50"><HugeiconsIcon icon={Logout01Icon} size={17} strokeWidth={1.75} />Sign Out</button>
          </div>
        </>
      )}

      <nav aria-label="Mobile navigation" className="fixed right-3 bottom-3 left-3 z-30 grid grid-cols-4 gap-1 rounded-2xl bg-[#F7DCC2] p-1.5 shadow-md md:hidden">
        <button type="button" onClick={() => { setActiveTab("home"); setMobileMoreOpen(false); }} className={cn("flex flex-col items-center justify-center gap-0.5 rounded-xl py-2 text-xs font-medium", activeTab === "home" ? "bg-[#E6BE98] font-semibold text-black" : "text-neutral-800 hover:bg-[#EED0B4]")}>
          <HugeiconsIcon icon={Home01Icon} size={18} strokeWidth={1.75} /><span>Home</span>
        </button>
        <button type="button" onClick={() => { setActiveTab("user"); setMobileMoreOpen(false); }} className={cn("flex flex-col items-center justify-center gap-0.5 rounded-xl py-2 text-xs font-medium", ["user", "user-roles", "user-settings"].includes(activeTab) ? "bg-[#E6BE98] font-semibold text-black" : "text-neutral-800 hover:bg-[#EED0B4]")}>
          <HugeiconsIcon icon={UserIcon} size={18} strokeWidth={1.75} /><span>User</span>
        </button>
        <button type="button" onClick={() => { setActiveTab("challenge"); setChallengeMenuOpen(true); setMobileMoreOpen(false); }} className={cn("flex flex-col items-center justify-center gap-0.5 rounded-xl py-2 text-xs font-medium", ["challenge", "class-base", "cashback", "scan"].includes(activeTab) ? "bg-[#E6BE98] font-semibold text-black" : "text-neutral-800 hover:bg-[#EED0B4]")}>
          <HugeiconsIcon icon={Analytics01Icon} size={18} strokeWidth={1.75} /><span>Challenge</span>
        </button>
        <button type="button" onClick={() => setMobileMoreOpen((open) => !open)} aria-expanded={mobileMoreOpen} aria-haspopup="menu" className={cn("flex flex-col items-center justify-center gap-0.5 rounded-xl py-2 text-xs font-medium", mobileMoreOpen ? "bg-[#E6BE98] font-semibold text-black" : "text-neutral-800 hover:bg-[#EED0B4]")}>
          <MoreHorizontal size={19} strokeWidth={2} /><span>More</span>
        </button>
      </nav>
    </div>
  );
}

