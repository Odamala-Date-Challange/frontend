"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import jsQR from "jsqr";
import { QrCode, ScanLine, CircleDollarSign } from "lucide-react";
import { CashbackAccount, mahallQrPayload, updateCashbackPaid } from "@/lib/cashback";
import { ChallengeBooking } from "@/lib/bookings";
import { ChallengeType } from "@/lib/challenge-types";
import { StudentEntry } from "@/lib/students";
import { Button } from "@/components/ui/button";

type Props = {
  scanOnly?: boolean;
  students: StudentEntry[];
  bookings: ChallengeBooking[];
  challengeTypes: ChallengeType[];
  accounts: CashbackAccount[];
  accessToken?: string;
  onAccountUpdated: (account: CashbackAccount) => void;
};

export function CashbackAdminView({ scanOnly = false, students, bookings, challengeTypes, accounts, accessToken = "", onAccountUpdated }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [streamReady, setStreamReady] = useState(false);
  const [cameraSeed, setCameraSeed] = useState(0);
  const [scanValue, setScanValue] = useState("");
  const [scannedId, setScannedId] = useState<number | null>(null);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [amounts, setAmounts] = useState<Record<number, string>>({});
  const [cameraMessage, setCameraMessage] = useState("Starting camera scanner…");

  const startScanner = useCallback(() => {
    setStreamReady(false);
    setCameraMessage("Starting camera scanner…");
    setCameraSeed((seed) => seed + 1);
  }, []);

  useEffect(() => {
    if (!scanOnly) return;
    let cancelled = false;
    let stream: MediaStream | undefined;
    let timer: number | undefined;
    void (async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraMessage("Camera access requires HTTPS or a supported browser. Enter the QR text below.");
        return;
      }
      try {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
            audio: false,
          });
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        }
        const video = videoRef.current;
        if (cancelled || !video) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        video.srcObject = stream;
        await video.play();
        setStreamReady(true);
        setCameraMessage("Point the camera at a Mahall cashback QR.");

        if (!canvasRef.current) {
          canvasRef.current = document.createElement("canvas");
        }
        const canvas = canvasRef.current;
        const context = canvas.getContext("2d", { willReadFrequently: true });

        const scan = () => {
          const currentVideo = videoRef.current;
          if (cancelled || !currentVideo) return;

          if (context && currentVideo.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && currentVideo.videoWidth > 0 && currentVideo.videoHeight > 0) {
            if (canvas.width !== currentVideo.videoWidth || canvas.height !== currentVideo.videoHeight) {
              canvas.width = currentVideo.videoWidth;
              canvas.height = currentVideo.videoHeight;
            }
            context.drawImage(currentVideo, 0, 0, canvas.width, canvas.height);
            const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(imageData.data, imageData.width, imageData.height, {
              inversionAttempts: "dontInvert",
            });
            const raw = code?.data?.trim() ?? "";
            const match = raw.match(/^SFADC-MAHALL:(\d+)$/i);
            if (match) {
              const normalized = `SFADC-MAHALL:${match[1]}`;
              setScanValue(normalized);
              setScannedId(Number(match[1]));
              setCameraMessage("Mahall QR scanned successfully.");
            }
          }
          timer = window.setTimeout(scan, 180);
        };
        scan();
      } catch {
        setCameraMessage("Camera permission was denied or no camera was found. Allow camera access or enter the QR text below.");
      }
    })();
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [scanOnly, cameraSeed]);

  const mahallTypeIds = new Set(challengeTypes.filter((type) => type.name.trim().toLowerCase().startsWith("mahall")).map((type) => type.id));
  const mahallStudents = students.filter((student) => (student.roles ?? []).some((role) => role.trim().toLowerCase().startsWith("mahall")));
  const selectedStudent = students.find((student) => student.id === scannedId);
  const earnedFor = (studentId: number) => bookings
    .filter((booking) => booking.studentId === studentId && mahallTypeIds.has(booking.challengeTypeId))
    .reduce((sum, booking) => sum + 1 + (booking.paymentStatus === "paid" ? 4 : booking.paymentStatus === "partially_paid" ? 3 : 0) + (booking.deliveryStatus === "delivered" ? 5 : 0), 0);
  const savedSelectedAccount = accounts.find((account) => account.studentId === scannedId);
  const selectedAccount = savedSelectedAccount ? { ...savedSelectedAccount, earnedAmount: earnedFor(savedSelectedAccount.studentId) } : undefined;
  const selectedBookings = bookings.filter((booking) => booking.studentId === scannedId && mahallTypeIds.has(booking.challengeTypeId));
  const openAccount = (raw: string) => {
    const value = raw.trim();
    const match = value.match(/^SFADC-MAHALL:(\d+)$/i);
    if (!match) { toast.error("This is not a valid Mahall cashback QR."); return; }
    const id = Number(match[1]);
    const student = students.find((entry) => entry.id === id);
    if (!student || !(student.roles ?? []).some((role) => role.trim().toLowerCase().startsWith("mahall"))) {
      toast.error("No Mahall account matches this QR."); return;
    }
    setScannedId(id);
  };

  async function savePaid(account: CashbackAccount) {
    const raw = amounts[account.studentId] ?? String(account.paidAmount);
    const amount = Number(raw);
    if (!Number.isFinite(amount) || amount < 0 || amount > account.earnedAmount) {
      toast.error(`Enter an amount from 0 to ${account.earnedAmount}rs.`); return;
    }
    setSavingId(account.studentId);
    try {
      const updated = await updateCashbackPaid(account.studentId, amount, accessToken);
      onAccountUpdated(updated);
      setAmounts((current) => ({ ...current, [account.studentId]: String(updated.paidAmount) }));
      toast.success("Cashback payout status saved.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not save payout status."); }
    finally { setSavingId(null); }
  }

  return <section className="space-y-5">
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#B85A22]">Mahall only</p>
      <h2 className="mt-1 text-2xl font-bold text-[#351A0D]">{scanOnly ? "Scan Mahall QR" : "Cashback accounts"}</h2>
      <p className="mt-1 text-sm text-[#8E6B50]">Track cashback earned and record the total amount paid to each Mahall account.</p>
    </div>

    {scanOnly ? <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(300px,0.8fr)]">
      <div className="rounded-2xl border border-[#F0D9C3] bg-white p-4 sm:p-5">
        <video ref={videoRef} autoPlay muted playsInline className={`aspect-video w-full rounded-xl bg-neutral-950 object-cover ${streamReady ? "" : "hidden"}`} />
        {!streamReady && <div className="flex aspect-video items-center justify-center rounded-xl bg-[#FFF8EF] p-4 text-center text-sm text-[#8E6B50]"><div><ScanLine className="mx-auto mb-2" size={28} /><p>{cameraMessage}</p><Button type="button" variant="outline" size="sm" onClick={startScanner} className="mt-3 rounded-xl border-[#E8CDB3] bg-white text-xs text-[#65452D]">Retry Camera</Button></div></div>}
        {streamReady && <p className="mt-2 text-xs text-[#8E6B50]">{cameraMessage}</p>}
        <div className="mt-4 flex gap-2">
          <input value={scanValue} onChange={(event) => setScanValue(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") openAccount(scanValue); }} placeholder="SFADC-MAHALL:123" aria-label="Mahall QR code text" className="h-10 min-w-0 flex-1 rounded-xl border border-[#E8CDB3] px-3 text-sm" />
          <Button type="button" onClick={() => openAccount(scanValue)} className="rounded-xl bg-[#D14309] text-white hover:bg-[#B83906]">Open</Button>
        </div>
      </div>
      <div className="rounded-2xl border border-[#F0D9C3] bg-white p-5">
        {selectedStudent && selectedAccount ? <>
          <div className="flex items-start gap-3"><div className="rounded-xl bg-[#FFF0D9] p-3 text-[#A64B1F]"><QrCode size={20} /></div><div><h3 className="font-bold text-[#351A0D]">{selectedStudent.name}</h3><p className="text-sm text-[#8E6B50]">Admission {selectedStudent.admissionNo} · Class {selectedStudent.studentClass}</p></div></div>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-[#FFF8EF] p-4"><p className="text-xs text-[#8E6B50]">Earned</p><p className="mt-1 text-xl font-bold text-[#351A0D]">{selectedAccount.earnedAmount}rs</p></div>
            <div className="rounded-xl bg-[#FFF8EF] p-4"><p className="text-xs text-[#8E6B50]">Paid</p><p className="mt-1 text-xl font-bold text-[#351A0D]">{selectedAccount.paidAmount}rs</p></div>
          </div>
          <p className="mt-4 flex items-center gap-2 text-sm font-semibold text-[#8A4E24]"><CircleDollarSign size={17} />{selectedAccount.earnedAmount === 0 ? "No cashback earned yet" : selectedAccount.earnedAmount <= selectedAccount.paidAmount ? "All cashback paid" : `${selectedAccount.earnedAmount - selectedAccount.paidAmount}rs remaining`}</p>
          <div className="mt-5 space-y-2"><p className="text-xs font-semibold uppercase tracking-wide text-[#8E6B50]">Mahall orders: {selectedBookings.length}</p>{selectedBookings.map((booking) => <div key={booking.id} className="flex justify-between rounded-lg border border-[#F3E4CF] px-3 py-2 text-xs"><span>Order #{booking.id} · {booking.paymentStatus === "paid" ? "Payment paid" : booking.paymentStatus === "partially_paid" ? "Partially paid" : "Payment due"}</span><span>{booking.deliveryStatus === "delivered" ? "Delivered" : "Pending delivery"}</span></div>)}</div>
        </> : <div className="flex h-full min-h-52 flex-col items-center justify-center text-center"><QrCode className="mb-3 text-[#C14A18]" size={28} /><p className="font-semibold text-[#351A0D]">Scan a Mahall account</p><p className="mt-1 text-sm text-[#8E6B50]">The account, order, and cashback payout status will appear here.</p></div>}
      </div>
    </div> : <div className="overflow-hidden rounded-2xl border border-[#F0D9C3] bg-white">
      <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-[#FFF8EF] text-[10px] uppercase tracking-wide text-[#8E6B50]"><tr><th className="px-4 py-3">Mahall account</th><th className="px-4 py-3">Earned</th><th className="px-4 py-3">Paid status</th><th className="px-4 py-3">Record payout</th></tr></thead><tbody className="divide-y divide-[#F2E7DB]">{mahallStudents.map((student) => {
        const savedAccount = accounts.find((entry) => entry.studentId === student.id);
        const account = { studentId: student.id, earnedAmount: earnedFor(student.id), paidAmount: savedAccount?.paidAmount ?? 0 };
        const amount = amounts[student.id] ?? String(account.paidAmount);
        const isZero = account.earnedAmount === 0;
        const isPaid = !isZero && account.paidAmount >= account.earnedAmount;
        return <tr key={student.id}><td className="px-4 py-3"><p className="font-semibold text-[#351A0D]">{student.name}</p><p className="text-xs text-[#8E6B50]">{student.admissionNo} · Class {student.studentClass}</p></td><td className="px-4 py-3 font-semibold text-[#351A0D]">{account.earnedAmount}rs</td><td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${isPaid ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-900"}`}>{isZero ? "No earnings" : isPaid ? "Paid" : `Pending · ${Math.max(0, account.earnedAmount - account.paidAmount)}rs`}</span><p className="mt-1 text-xs text-[#8E6B50]">{account.paidAmount}rs paid</p></td><td className="px-4 py-3"><div className="flex items-center gap-2"><input type="number" min="0" max={account.earnedAmount} step="0.01" value={amount} onChange={(event) => setAmounts((current) => ({ ...current, [student.id]: event.target.value }))} aria-label={`Cashback paid to ${student.name}`} className="h-9 w-28 rounded-lg border border-[#E8CDB3] px-2 text-sm" /><Button type="button" size="sm" disabled={savingId === student.id} onClick={() => void savePaid(account)} className="rounded-lg bg-[#D14309] text-white hover:bg-[#B83906]">{savingId === student.id ? "Saving…" : "Save paid"}</Button></div></td></tr>;
      })}</tbody></table></div>
      {mahallStudents.length === 0 && <p className="p-10 text-center text-sm text-[#8E6B50]">No Mahall accounts found.</p>}
    </div>}
  </section>;
}
