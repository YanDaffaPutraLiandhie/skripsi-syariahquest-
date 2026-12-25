"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { useGameAudio } from "@/hooks/useGameAudio";
import CharacterSprite from "@/components/visual-novel/CharacterSprite";
import AoCustomerSprite from "@/components/visual-novel/AoCustomerSprite";
import VnDialogCard from "@/components/visual-novel/VnDialogCard";
import PauseMenu from "@/components/visual-novel/PauseMenu";
import {
  getExpressionPortraitSrc,
  getExpressionSrc,
  type Expression,
} from "@/lib/game/characterRegistry";
import {
  DEFAULT_MENTOR,
  getMentorByAvatar,
  getMentorCharacterId,
  getSelectedMentor,
  saveSelectedMentor,
  type MentorCharacter,
} from "@/constants/mentors";
import {
  CUSTOMER_BANK,
  INITIAL_CUSTOMER_ROUND,
  createCustomerQuestions,
  evaluateDecision,
  formatMoney,
  getDsr,
  getDsrLimit,
  getMonthlyInstallment,
  selectRandomCustomers,
  type Akad,
  type Customer,
  type Decision,
  type Evaluation,
  type Offer,
} from "./aoSimulationData";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Banknote,
  BriefcaseBusiness,
  Calculator,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  FileSearch,
  FileText,
  HeartHandshake,
  IdCard,
  Landmark,
  MessageCircle,
  Pause,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wallet,
  X,
} from "lucide-react";

type Mood = "neutral" | "nervous" | "happy" | "angry";
type WorkspaceTab = "berkas" | "slik" | "kalkulator";
type SaveAward = { xp: number; eloDelta: number };

type Props = {
  moduleName: string;
  totalXp: number;
  mentorAvatarUrl?: string | null;
  onSaveScore: (score: number) => Promise<SaveAward>;
  onExit: () => void;
};

const INITIAL_STATS = { profit: 68, compliance: 84, reputation: 91 };
const money = formatMoney;

const AKAD_OPTIONS: { value: Akad; label: string; detail: string }[] = [
  { value: "Murabahah", label: "Murabahah", detail: "Jual beli barang dengan margin disepakati" },
  { value: "Mudharabah", label: "Mudharabah", detail: "Bagi hasil, modal dari bank" },
  { value: "Musyarakah", label: "Musyarakah", detail: "Bagi hasil dengan modal bersama" },
  { value: "Ijarah", label: "Ijarah", detail: "Sewa manfaat atau jasa" },
  { value: "Ijarah Multijasa", label: "Ijarah Multijasa", detail: "Pembiayaan manfaat atau layanan" },
  { value: "IMBT", label: "IMBT", detail: "Sewa yang diakhiri pemindahan kepemilikan" },
  { value: "Qardh wal Ijarah", label: "Qardh wal Ijarah", detail: "Qardh untuk porsi haji dan layanan terkait" },
  { value: "Qardh", label: "Qardh", detail: "Pinjaman kebajikan tanpa margin" },
];

function ProgressBar({
  value,
  color,
  trackColor = "bg-white/15",
}: {
  value: number;
  color: string;
  trackColor?: string;
}) {
  return (
    <div className={`h-2 overflow-hidden rounded-full ${trackColor}`} aria-hidden="true">
      <div
        className={`h-full rounded-full transition-[width] duration-500 ${color}`}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}

export default function AoSimulationGame({ moduleName, totalXp, mentorAvatarUrl, onSaveScore, onExit }: Props) {
  const [selectedMentor, setSelectedMentor] = useState<MentorCharacter>(
    () => getMentorByAvatar(mentorAvatarUrl) ?? getSelectedMentor() ?? DEFAULT_MENTOR,
  );
  const [roundCustomers, setRoundCustomers] = useState<Customer[]>(INITIAL_CUSTOMER_ROUND);
  const [customerIndex, setCustomerIndex] = useState(0);
  const [phase, setPhase] = useState<"intro" | "interview" | "feedback" | "summary">("intro");
  const [tab, setTab] = useState<WorkspaceTab>("berkas");
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const workspaceTriggerRef = useRef<HTMLButtonElement>(null);
  const workspaceCloseRef = useRef<HTMLButtonElement>(null);
  const [actionPoints, setActionPoints] = useState(3);
  const [askedQuestions, setAskedQuestions] = useState<string[]>([]);
  const [revealed, setRevealed] = useState<Set<string>>(new Set());
  const [offer, setOffer] = useState<Offer>({
    amount: INITIAL_CUSTOMER_ROUND[0].requestedAmount,
    tenor: INITIAL_CUSTOMER_ROUND[0].requestedTenor,
  });
  const [akad, setAkad] = useState<Akad>(INITIAL_CUSTOMER_ROUND[0].requestedAkad);
  const [selectedMitigation, setSelectedMitigation] = useState("");
  const [mood, setMood] = useState<Mood>("nervous");
  const [dialogue, setDialogue] = useState(
    "Assalamu’alaikum. Saya ingin mengajukan pembiayaan dan berharap bisa dibantu.",
  );
  const [typedDialogue, setTypedDialogue] = useState("");
  const [feedback, setFeedback] = useState<Evaluation | null>(null);
  const [award, setAward] = useState<SaveAward | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [roundScores, setRoundScores] = useState<number[]>([]);
  const [earnedXp, setEarnedXp] = useState(0);
  const [runXp, setRunXp] = useState(0);
  const [stats, setStats] = useState(INITIAL_STATS);
  const saveLock = useRef(false);
  const audio = useGameAudio({ bgmSrc: "/sounds/bgm-arena.mp3" });
  const { playSfx } = audio;
  const selectedCharacterId = getMentorCharacterId(selectedMentor.id);

  useEffect(() => {
    const fromProfile = getMentorByAvatar(mentorAvatarUrl);
    if (fromProfile) {
      saveSelectedMentor(fromProfile.id);
      setSelectedMentor(fromProfile);
      return;
    }
    setSelectedMentor(getSelectedMentor());
  }, [mentorAvatarUrl]);

  const customer = roundCustomers[customerIndex];
  const questions = createCustomerQuestions(customer);
  const dsrLimit = getDsrLimit();
  const existingInstallments = customer.installments.reduce((sum, item) => sum + item.monthly, 0);
  const monthlyNewInstallment = getMonthlyInstallment(customer, offer);
  const dsr = getDsr(customer, offer);
  const initialDsr = getDsr(
    customer,
    { amount: customer.requestedAmount, tenor: customer.requestedTenor },
  );
  const purposeRevealed = revealed.has("purpose");
  const interviewNotes = questions.filter((question) => askedQuestions.includes(question.id));
  const portraitExpression: Record<Mood, Expression> = {
    neutral: "normal",
    nervous: "confused",
    happy: "happy",
    angry: "disappointed",
  };
  const decisionLabel: Record<Decision, string> = {
    approve: "Setujui Penuh",
    counter: "Negosiasi / Counter-offer",
    reject: "Tolak Pengajuan",
  };

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    const nextRound = selectRandomCustomers();
    setRoundCustomers(nextRound);
    setOffer({ amount: nextRound[0].requestedAmount, tenor: nextRound[0].requestedTenor });
    setAkad(nextRound[0].requestedAkad);
    setDialogue(`Assalamu’alaikum, saya ${nextRound[0].name}. ${nextRound[0].statedPurpose} Mohon dibantu menganalisis pengajuan saya.`);
  }, []);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) {
      setTypedDialogue(dialogue);
      return;
    }
    setTypedDialogue("");
    let index = 0;
    const timer = window.setInterval(() => {
      index += 1;
      setTypedDialogue(dialogue.slice(0, index));
      if (index >= dialogue.length) window.clearInterval(timer);
    }, 28);
    return () => window.clearInterval(timer);
  }, [dialogue]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (workspaceOpen) {
        setWorkspaceOpen(false);
      } else if (phase !== "summary" && phase !== "feedback") {
        setIsPaused((previous) => !previous);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [workspaceOpen, phase]);

  useEffect(() => {
    if (!workspaceOpen) return;
    workspaceCloseRef.current?.focus();
    return () => workspaceTriggerRef.current?.focus();
  }, [workspaceOpen]);

  const dsrColor = dsr === null ? "text-slate-600" : dsr <= dsrLimit ? "text-emerald-700" : "text-rose-700";
  const dsrBarColor = dsr === null ? "bg-slate-400" : dsr <= dsrLimit ? "bg-emerald-500" : "bg-rose-500";
  const progress = (customerIndex / roundCustomers.length) * 100;

  const startInterview = () => {
    setPhase("interview");
    setDialogue(`Assalamu’alaikum, saya ${customer.name}. ${customer.statedPurpose} Mohon dibantu menganalisis pengajuan saya.`);
    setMood("nervous");
  };

  const askQuestion = (question: (typeof questions)[number]) => {
    if (phase !== "interview" || actionPoints <= 0 || askedQuestions.includes(question.id)) return;
    setAskedQuestions((previous) => [...previous, question.id]);
    setRevealed((previous) => new Set(previous).add(question.reveals));
    setActionPoints((previous) => previous - 1);
    setDialogue(question.answer);
    setMood(question.reveals === "purpose" && !customer.purposeIsHalal ? "angry" : "neutral");
  };

  const persistEvaluation = async (result: Evaluation) => {
    if (saveLock.current) return;
    saveLock.current = true;
    setSaving(true);
    setSaveError(null);
    try {
      const savedAward = await onSaveScore(result.score);
      setAward(savedAward);
      setEarnedXp((previous) => previous + savedAward.xp);
      setRunXp((previous) => previous + savedAward.xp);
      setRoundScores((previous) => [...previous, result.score]);
      setStats((previous) => ({
        profit: Math.min(100, Math.max(0, previous.profit + result.metrics.profit)),
        compliance: Math.min(100, Math.max(0, previous.compliance + result.metrics.compliance)),
        reputation: Math.min(100, Math.max(0, previous.reputation + result.metrics.reputation)),
      }));
      setMood(result.score >= 80 ? (result.decision === "reject" ? "neutral" : "happy") : "angry");
      playSfx(result.score >= 80 ? "correct" : "wrong");
    } catch (error) {
      const errMsg =
        error instanceof Error
          ? error.message
          : typeof error === "object" && error !== null
            ? JSON.stringify(error)
            : String(error);
      console.error("Gagal menyimpan evaluasi simulasi AO:", errMsg);
      setSaveError(`Gagal menyimpan evaluasi: ${errMsg || "Koneksi gagal"}. Periksa koneksi lalu coba kembali.`);
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  };

  const submitDecision = (decision: Decision) => {
    if (phase !== "interview" || saving) return;
    const result = evaluateDecision(customer, decision, offer, akad, purposeRevealed, selectedMitigation);
    setFeedback(result);
    setAward(null);
    setSaveError(null);
    setPhase("feedback");
    setWorkspaceOpen(false);
    setDialogue(
      result.score >= 80
        ? decision === "reject"
          ? "Saya mengerti. Terima kasih sudah menjelaskan dasar keputusan dengan terbuka."
          : "Alhamdulillah, skema ini terasa lebih sesuai dengan kebutuhan dan kemampuan saya."
        : "Saya mengerti. Sepertinya masih ada syarat pembiayaan yang perlu kita tinjau kembali.",
    );
    void persistEvaluation(result);
  };

  const resetCustomer = (index: number, customers: Customer[] = roundCustomers) => {
    const nextCustomer = customers[index];
    setCustomerIndex(index);
    setPhase("intro");
    setTab("berkas");
    setActionPoints(3);
    setAskedQuestions([]);
    setRevealed(new Set());
    setOffer({ amount: nextCustomer.requestedAmount, tenor: nextCustomer.requestedTenor });
    setAkad(nextCustomer.requestedAkad);
    setSelectedMitigation("");
    setMood("nervous");
    setFeedback(null);
    setAward(null);
    setSaveError(null);
    setDialogue(`Assalamu’alaikum, saya ${nextCustomer.name}. ${nextCustomer.statedPurpose} Mohon dibantu menganalisis pengajuan saya.`);
  };

  const restartSimulation = () => {
    const nextRound = selectRandomCustomers();
    setRoundCustomers(nextRound);
    setRoundScores([]);
    setRunXp(0);
    setStats(INITIAL_STATS);
    resetCustomer(0, nextRound);
  };

  const continueAfterFeedback = () => {
    if (!award) return;
    if (customerIndex + 1 >= roundCustomers.length) {
      setPhase("summary");
      return;
    }
    resetCustomer(customerIndex + 1);
  };

  const renderBerkas = () => (
    <div className="space-y-3">
      <div className="flex items-start gap-3 rounded-2xl border border-indigo-100 bg-indigo-50 p-4">
        <IdCard className="mt-0.5 h-5 w-5 shrink-0 text-indigo-700" aria-hidden="true" />
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-700">Identitas calon nasabah</p>
          <p className="mt-1 text-base font-extrabold text-slate-900">{customer.name}</p>
          <p className="text-sm text-slate-600">Antrean #{customerIndex + 1} · {customer.age} tahun</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <InfoTile icon={<BriefcaseBusiness />} label="Pekerjaan" value={customer.job} />
        <InfoTile
          icon={<Wallet />}
          label="Penghasilan bersih"
          value={customer.income === null ? "Tidak tetap / belum terverifikasi" : `${money(customer.income)} / bln`}
        />
        <InfoTile icon={<FileText />} label="Profil" value={customer.profile} wide />
        <InfoTile
          icon={<Banknote />}
          label="Tujuan pengajuan"
          value={purposeRevealed ? customer.truePurpose : customer.statedPurpose}
          wide
        />
        <InfoTile icon={<Landmark />} label="Agunan" value={customer.collateralDescription} wide />
        <InfoTile
          icon={<TrendingUp />}
          label="Plafon diajukan"
          value={money(customer.requestedAmount)}
        />
      </div>
      {!purposeRevealed && (
        <div className="flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-950">
          <CircleHelp className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          Verifikasi detail penggunaan dana melalui interview sebelum menyetujui pembiayaan.
        </div>
      )}
      {purposeRevealed && (
        <div
          className={`flex gap-2 rounded-xl border p-3 text-xs font-semibold ${customer.purposeIsHalal
            ? "border-emerald-200 bg-emerald-50 text-emerald-900"
            : "border-rose-200 bg-rose-50 text-rose-900"
            }`}
        >
          {customer.purposeIsHalal ? (
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          {customer.purposeIsHalal ? "Tujuan terverifikasi halal." : "Tujuan mengandung unsur non-halal."}
        </div>
      )}
      {interviewNotes.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">Catatan interview</h3>
          <ul className="mt-2 space-y-2">
            {interviewNotes.map((question) => (
              <li key={question.id} className="text-xs leading-relaxed text-slate-700">
                <span className="font-bold text-slate-900">{question.label}</span>
                <span className="mt-0.5 block">{question.answer}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );

  const renderSlik = () => (
    <div className="space-y-4">
      <div
        className={`flex items-center justify-between rounded-2xl border p-4 ${customer.kolektibilitas >= 3
          ? "border-rose-200 bg-rose-50"
          : customer.kolektibilitas === 2
            ? "border-amber-200 bg-amber-50"
            : customer.kolektibilitas === 0
              ? "border-slate-200 bg-slate-50"
              : "border-emerald-200 bg-emerald-50"
          }`}
      >
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-600">Kolektibilitas SLIK OJK</p>
          <p className="mt-1 text-sm text-slate-700">
            {customer.kolektibilitas === 0 ? "Tidak dicantumkan" : customer.kolektibilitas === 1 ? "Lancar" : customer.kolektibilitas === 2 ? "Dalam perhatian khusus" : "Kredit bermasalah"}
          </p>
        </div>
        <span
          className={`rounded-xl px-3 py-2 text-lg font-black ${customer.kolektibilitas >= 3
            ? "bg-rose-700 text-white"
            : customer.kolektibilitas === 2
              ? "bg-amber-600 text-white"
              : customer.kolektibilitas === 0
                ? "bg-slate-200 text-slate-700"
                : "bg-emerald-700 text-white"
            }`}
        >
          {customer.kolektibilitas === 0 ? "—" : `Kol ${customer.kolektibilitas}`}
        </span>
      </div>
      <ol aria-label="Skala kolektibilitas Kol 1 sampai Kol 5" className="grid grid-cols-5 gap-1.5">
        {["Lancar", "Perhatian", "Kurang lancar", "Diragukan", "Macet"].map((label, index) => {
          const kol = index + 1;
          const isActive = customer.kolektibilitas === kol;
          return (
            <li
              key={label}
              aria-current={isActive ? "step" : undefined}
              className={`rounded-lg border px-1 py-2 text-center ${isActive
                ? customer.kolektibilitas >= 3
                  ? "border-rose-700 bg-rose-700 text-white"
                  : customer.kolektibilitas === 2
                    ? "border-amber-600 bg-amber-600 text-white"
                    : "border-emerald-700 bg-emerald-700 text-white"
                : "border-slate-200 bg-white text-slate-600"
                }`}
            >
              <span className="block text-[10px] font-black">Kol {kol}</span>
              <span className="mt-0.5 block text-[9px] leading-tight">{label}</span>
            </li>
          );
        })}
      </ol>
      <div>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-slate-900">Cicilan aktif</h3>
          <span className="text-xs font-bold text-slate-600">
            Total {money(existingInstallments)} / bln
          </span>
        </div>
        <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
          {customer.installments.length ? customer.installments.map((item) => (
            <div key={`${item.lender}-${item.purpose}`} className="flex items-center justify-between gap-3 p-3">
              <div>
                <p className="text-sm font-bold text-slate-900">{item.lender}</p>
                <p className="text-xs text-slate-600">{item.purpose}</p>
              </div>
              <p className="shrink-0 text-sm font-bold text-slate-800">{money(item.monthly)}</p>
            </div>
          )) : <p className="p-3 text-xs text-slate-500">Tidak ada cicilan bulanan yang dicatat.</p>}
        </div>
      </div>
      <p className="rounded-xl bg-slate-100 p-3 text-xs leading-relaxed text-slate-700">
        {customer.slikNote} Ketentuan: Kol 1 aman, Kol 2 perlu mitigasi, dan Kol 3–5 tidak layak.
      </p>
    </div>
  );

  const renderCalculator = () => (
    <div className="space-y-4">
      <WorkspaceDropdown
        id="workspace-akad-select"
        label="Pilih akad syariah"
        value={akad}
        options={AKAD_OPTIONS.map((item) => ({
          value: item.value,
          label: item.label,
          description: item.detail,
        }))}
        onChange={(nextAkad) => setAkad(nextAkad)}
        disabled={phase !== "interview"}
        placement="bottom"
        icon={<Landmark className="h-4 w-4" aria-hidden="true" />}
      />

      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <label htmlFor="offer-amount" className="text-sm font-bold text-slate-800">
            Plafon pembiayaan
          </label>
          <span className="text-sm font-extrabold tabular-nums text-indigo-800">{money(offer.amount)}</span>
        </div>
        <input
          id="offer-amount"
          type="range"
          min={10_000_000}
          max={customer.requestedAmount}
          step={5_000_000}
          value={offer.amount}
          onChange={(event) => setOffer((previous) => ({ ...previous, amount: Number(event.target.value) }))}
          disabled={phase !== "interview"}
          className="h-2 w-full cursor-pointer accent-indigo-700 disabled:cursor-not-allowed"
          aria-label="Sesuaikan plafon pembiayaan"
        />
        <div className="mt-1 flex justify-between text-[11px] text-slate-600">
          <span>{money(10_000_000)}</span>
          <span>Pengajuan {money(customer.requestedAmount)}</span>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <label htmlFor="offer-tenor" className="text-sm font-bold text-slate-800">Tenor</label>
          <span className="text-sm font-extrabold tabular-nums text-indigo-800">{offer.tenor} bulan</span>
        </div>
        <input
          id="offer-tenor"
          type="range"
          min={12}
          max={240}
          step={6}
          value={offer.tenor}
          onChange={(event) => setOffer((previous) => ({ ...previous, tenor: Number(event.target.value) }))}
          disabled={phase !== "interview"}
          className="h-2 w-full cursor-pointer accent-indigo-700 disabled:cursor-not-allowed"
          aria-label="Sesuaikan tenor pembiayaan dalam bulan"
        />
        <div className="mt-1 flex justify-between text-[11px] text-slate-600">
          <span>12 bulan</span>
          <span>240 bulan</span>
        </div>
      </div>

      {customer.category === "yellow" && (
        <WorkspaceDropdown
          id="workspace-mitigation-select"
          label="Syarat mitigasi / counter-offer"
          value={selectedMitigation}
          placeholder="Pilih mitigasi yang akan diajukan"
          emptyOptionLabel="Kosongkan pilihan mitigasi"
          options={customer.mitigationOptions.map((option) => ({
            value: option.id,
            label: option.label,
          }))}
          onChange={(nextMitigation) => setSelectedMitigation(nextMitigation)}
          disabled={phase !== "interview"}
          placement="top"
          icon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
        />
      )}
      {phase === "interview" && (
        <div className="grid gap-2 sm:grid-cols-3">
          <button type="button" onClick={() => submitDecision("approve")} className="flex min-h-12 items-center justify-center gap-1 rounded-xl px-2 py-2 text-xs font-black text-white transition hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 active:brightness-90 sm:gap-1.5 sm:text-sm bg-emerald-700">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Setujui penuh
          </button>
          <button type="button" onClick={() => submitDecision("counter")} className="flex min-h-12 items-center justify-center gap-1 rounded-xl px-2 py-2 text-xs font-black text-white transition hover:bg-indigo-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 active:brightness-90 sm:gap-1.5 sm:text-sm bg-indigo-700">
            <HeartHandshake className="h-4 w-4" aria-hidden="true" /> Counter-offer
          </button>
          <button type="button" onClick={() => submitDecision("reject")} className="flex min-h-12 items-center justify-center gap-1 rounded-xl px-2 py-2 text-xs font-black text-white transition hover:bg-rose-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 active:brightness-90 sm:gap-1.5 sm:text-sm bg-rose-700">
            <X className="h-4 w-4" aria-hidden="true" /> Tolak
          </button>
        </div>
      )}
    </div>
  );

  const renderWorkspace = () => (
    <section className="flex min-h-0 flex-1 flex-col overflow-hidden bg-white text-slate-900" aria-label="Tablet analis">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 text-indigo-800">
            <Calculator className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-black text-slate-900">Workspace Analis</h2>
            <p className="text-[11px] text-slate-600">Berkas · SLIK · keputusan</p>
          </div>
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700">
          {customerIndex + 1} / {roundCustomers.length} nasabah
        </span>
        <button
          ref={workspaceCloseRef}
          type="button"
          onClick={() => setWorkspaceOpen(false)}
          className="ml-2 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
          aria-label="Tutup workspace analis"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      <div role="tablist" aria-label="Panel analisis nasabah" className="grid grid-cols-3 gap-1 border-b border-slate-200 bg-slate-50 p-2">
        <WorkspaceTabButton icon={<FileText />} label="Berkas" value="berkas" active={tab === "berkas"} onSelect={setTab} />
        <WorkspaceTabButton icon={<ShieldCheck />} label="SLIK OJK" value="slik" active={tab === "slik"} onSelect={setTab} />
        <WorkspaceTabButton icon={<Calculator />} label="Hitung & putuskan" value="kalkulator" active={tab === "kalkulator"} onSelect={setTab} />
      </div>
      <div id="workspace-tabpanel" aria-labelledby={`tab-${tab}`} tabIndex={0} className="no-scrollbar flex-1 overflow-y-auto p-4 sm:p-5" role="tabpanel">
        {tab === "berkas" ? renderBerkas() : tab === "slik" ? renderSlik() : renderCalculator()}
      </div>
      {phase !== "summary" && (
        <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs sm:px-5">
          <span className="font-semibold text-slate-600">Kesempatan interview tersisa</span>
          <span className={`rounded-full px-3 py-1 font-black ${actionPoints > 0 ? "bg-indigo-100 text-indigo-800" : "bg-slate-200 text-slate-600"}`}>
            {actionPoints} / 3
          </span>
        </div>
      )}
    </section>
  );

  const renderFeedback = () => {
    if (!feedback) return null;
    return (
      <div className="space-y-2.5">
        <div className={`rounded-2xl border p-2.5 sm:p-3 ${feedback.score >= 80 ? "border-emerald-300/30 bg-emerald-500/10" : "border-amber-300/30 bg-amber-500/10"}`}>
          <div className="flex items-center gap-2.5">
            {feedback.score >= 80 ? (
              <BadgeCheck className="h-5 w-5 shrink-0 text-emerald-300" aria-hidden="true" />
            ) : (
              <ShieldAlert className="h-5 w-5 shrink-0 text-amber-300" aria-hidden="true" />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-black uppercase tracking-wider text-purple-300">
                Evaluasi keputusan · {decisionLabel[feedback.decision]} · Skor {feedback.score}/100
              </p>
              <h3 className="text-sm font-black text-white sm:text-base">{feedback.title}</h3>
            </div>
            <div className="shrink-0 rounded-xl border border-[#ffc94a]/25 bg-[#ffc94a]/10 px-2.5 py-1.5 text-center">
              <p className="text-sm font-black text-[#ffc94a] sm:text-base">+{award?.xp ?? "—"}</p>
              <p className="text-[9px] font-bold text-purple-200">XP</p>
            </div>
          </div>
        </div>
        <div className="space-y-1.5">
          {feedback.reasons.map((reason) => (
            <p key={reason} className="flex gap-2 text-xs leading-relaxed text-purple-100 sm:text-sm">
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" aria-hidden="true" /> {reason}
            </p>
          ))}
          {feedback.violations.map((violation) => (
            <p key={violation} className="flex gap-2 rounded-xl border border-rose-300/30 bg-rose-500/10 p-2 text-xs font-semibold leading-relaxed text-rose-100 sm:text-sm">
              <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" /> {violation}
            </p>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
          <MetricMini label="Profitabilitas" value={feedback.metrics.profit} />
          <MetricMini label="Kepatuhan" value={feedback.metrics.compliance} />
          <MetricMini label="Reputasi" value={feedback.metrics.reputation} />
        </div>
        {saving && (
          <p role="status" className="rounded-xl bg-purple-900/70 px-3 py-2 text-xs font-semibold text-purple-100">
            Menyimpan nilai dan XP simulasi…
          </p>
        )}
        {saveError && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-300/30 bg-rose-500/10 p-2.5">
            <p role="alert" className="text-xs font-semibold text-rose-100">{saveError}</p>
            <button type="button" onClick={() => void persistEvaluation(feedback)} className="min-h-9 rounded-lg bg-rose-700 px-3 text-xs font-bold text-white hover:bg-rose-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700">
              Coba simpan lagi
            </button>
          </div>
        )}
      </div>
    );
  };

  const renderSummary = () => {
    const finalScore = roundScores.length
      ? Math.round(roundScores.reduce((sum, value) => sum + value, 0) / roundScores.length)
      : 0;
    return (
      <div className="mx-auto my-auto w-full max-w-3xl shrink-0 space-y-5 rounded-3xl border border-purple-400/30 bg-[#17102d]/95 p-5 text-white shadow-[0_24px_70px_rgba(0,0,0,.45)] sm:p-8">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-400/15 text-emerald-300">
            <BadgeCheck className="h-8 w-8" aria-hidden="true" />
          </div>
          <p className="mt-4 text-xs font-black uppercase tracking-[0.2em] text-[#ffc94a]">Simulasi selesai</p>
          <h2 className="mt-1 text-2xl font-black text-white">Catatan Analis Pembiayaan</h2>
          <p className="mt-2 text-sm text-purple-200">{moduleName} · {roundCustomers.length} nasabah acak dari {CUSTOMER_BANK.length} skenario</p>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <SummaryTile label="Skor rata-rata" value={`${finalScore}`} suffix="/100" />
          <SummaryTile label="XP tersimpan" value={`+${runXp}`} suffix="XP" />
          <SummaryTile label="Kepatuhan" value={`${stats.compliance}`} suffix="/100" />
          <SummaryTile label="Reputasi" value={`${stats.reputation}`} suffix="/100" />
        </div>
        <div className="rounded-2xl border border-purple-400/20 bg-[#0f0a20] p-4">
          <h3 className="text-sm font-extrabold text-white">Hasil per nasabah</h3>
          <div className="mt-2 divide-y divide-purple-400/20">
            {roundCustomers.map((item, index) => (
              <div key={item.id} className="flex items-center justify-between py-2 text-sm">
                <span className="font-semibold text-purple-100">{item.name}</span>
                <span className="font-black text-[#ffc94a]">{roundScores[index] ?? 0}/100</span>
              </div>
            ))}
          </div>
        </div>
        <p className="text-center text-xs leading-relaxed text-purple-200">
          Skor dan XP simulasi dicatat terpisah dari nilai kuis modul. Tinjau kembali alasan keputusan agar setiap analisis tetap aman, adil, dan sesuai prinsip syariah.
        </p>
        <div className="flex flex-col justify-center gap-2 sm:flex-row">
          <button type="button" onClick={restartSimulation} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-purple-300/30 px-5 text-sm font-bold text-purple-100 transition hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffc94a]">
            <RotateCcw className="h-4 w-4" aria-hidden="true" /> Ulangi simulasi
          </button>
          <button type="button" onClick={onExit} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#ffc94a] to-[#f0b429] px-5 text-sm font-black text-[#251a3d] transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
            Kembali ke peta <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <main className="sq-sidebar-aware-game fixed right-0 top-0 z-[10000] flex h-dvh flex-col overflow-hidden bg-[#090615] pt-[env(safe-area-inset-top)] text-white selection:bg-purple-500/40">
      <header className="relative z-10 shrink-0 border-b border-purple-400/20 bg-[#110b22]/95 px-3 py-2.5 shadow-[0_8px_30px_rgba(0,0,0,.3)] backdrop-blur-xl sm:px-5 lg:px-7 [@media(max-height:540px)]:px-2 [@media(max-height:540px)]:py-0.5">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-2 sm:gap-4 [@media(max-height:540px)]:gap-2">
          <Link
            href="/game/map"
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-2 text-sm font-bold text-purple-100 transition hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffc94a] [@media(max-height:540px)]:min-h-8 [@media(max-height:540px)]:px-1.5 [@media(max-height:540px)]:text-xs"
            aria-label="Kembali ke peta kota"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Peta kota</span>
          </Link>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <Landmark className="h-4 w-4 text-[#ffc94a] [@media(max-height:540px)]:h-3.5 [@media(max-height:540px)]:w-3.5" aria-hidden="true" />
              <h1 className="truncate text-sm font-black sm:text-base [@media(max-height:540px)]:text-xs">AO Syariah · {moduleName}</h1>
              <span className="hidden rounded-full border border-purple-300/25 bg-purple-500/10 px-2 py-0.5 text-[9px] font-black uppercase tracking-widest text-purple-200 sm:inline">
                Simulasi
              </span>
            </div>
            <div className="mt-1.5 flex items-center gap-2 [@media(max-height:540px)]:mt-0.5">
              <ProgressBar value={phase === "summary" ? 100 : progress} color="bg-[#ffc94a]" />
              <span className="shrink-0 text-[11px] font-bold text-purple-200 [@media(max-height:540px)]:text-[10px]">{customerIndex + 1}/{roundCustomers.length}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 [@media(max-height:540px)]:gap-1.5">
            <div className="hidden min-w-24 sm:block [@media(max-height:540px)]:hidden">
              <div className="mb-1 flex items-center justify-between text-[10px] font-bold text-purple-100">
                <span>Profitabilitas</span><span>{stats.profit}</span>
              </div>
              <ProgressBar value={stats.profit} color="bg-[#ffc94a]" />
            </div>
            <div className="hidden min-w-24 sm:block [@media(max-height:540px)]:hidden">
              <div className="mb-1 flex items-center justify-between text-[10px] font-bold text-purple-100">
                <span>Kepatuhan Syariah</span><span>{stats.compliance}</span>
              </div>
              <ProgressBar value={stats.compliance} color="bg-emerald-400" />
            </div>
            <div className="hidden min-w-24 sm:block [@media(max-height:540px)]:hidden" title="Skor lebih tinggi berarti reputasi lebih baik dan risiko NPF lebih rendah.">
              <div className="mb-1 flex items-center justify-between text-[10px] font-bold text-purple-100">
                <span>Reputasi / NPF</span><span>{stats.reputation}</span>
              </div>
              <ProgressBar value={stats.reputation} color="bg-sky-400" />
            </div>
            <div className="flex shrink-0 items-center gap-1.5 rounded-xl border border-[#ffc94a]/25 bg-[#ffc94a]/10 px-2.5 py-2 text-xs font-black text-[#ffe49b] [@media(max-height:540px)]:rounded-lg [@media(max-height:540px)]:px-2 [@media(max-height:540px)]:py-1 [@media(max-height:540px)]:text-[11px]" aria-label={`Total XP ${totalXp + earnedXp}`}>
              <Sparkles className="h-4 w-4 text-[#ffc94a] [@media(max-height:540px)]:h-3.5 [@media(max-height:540px)]:w-3.5" aria-hidden="true" />
              {totalXp + earnedXp} XP
            </div>
            {phase !== "summary" && (
              <button
                type="button"
                onClick={() => setIsPaused(true)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-purple-300/25 bg-white/5 text-purple-100 transition hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffc94a] [@media(max-height:540px)]:h-8 [@media(max-height:540px)]:w-8 [@media(max-height:540px)]:rounded-lg"
                aria-label="Jeda permainan"
              >
                <Pause className="h-4 w-4 [@media(max-height:540px)]:h-3.5 [@media(max-height:540px)]:w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2 sm:hidden [@media(max-height:540px)]:hidden">
          <HeaderMetric label="Profit Bank" value={stats.profit} color="bg-[#ffc94a]" />
          <HeaderMetric label="Syariah" value={stats.compliance} color="bg-emerald-400" />
          <HeaderMetric label="Reputasi" value={stats.reputation} color="bg-sky-400" />
        </div>
      </header>

      <div className={`no-scrollbar flex min-h-0 w-full flex-1 flex-col overflow-y-auto overflow-x-hidden overscroll-contain p-2 sm:p-3 lg:p-4 [@media(max-height:540px)]:p-1 ${phase === "summary" ? "items-center justify-center" : ""}`}>
        {phase === "summary" ? (
          renderSummary()
        ) : (
          <section className="relative mx-auto flex min-h-0 w-full max-w-[1600px] flex-1 flex-col overflow-hidden rounded-[1.75rem] border border-purple-400/25 bg-[#100a21] shadow-[0_24px_70px_rgba(0,0,0,.5)] [@media(max-height:540px)]:rounded-2xl" aria-label="Panggung visual novel">
            <img src="/game/scene-1.jpg" alt="" aria-hidden="true" className="absolute inset-0 z-0 h-full w-full object-cover object-[50%_center] opacity-90 sm:object-[50%_35%]" />
            <div className="absolute inset-0 z-0 bg-gradient-to-b from-[#100a21]/35 via-[#100a21]/5 to-[#0a0616]/78" aria-hidden="true" />
            <div className="absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_50%_42%,rgba(120,88,202,.13),transparent_60%)]" aria-hidden="true" />

            <div className="relative z-20 flex shrink-0 items-start justify-between gap-3 p-3 sm:p-5 [@media(max-height:540px)]:gap-2 [@media(max-height:540px)]:px-2 [@media(max-height:540px)]:py-1">
              <div className="flex flex-col gap-1.5">
                <div className="rounded-2xl border border-[#ffc94a]/35 bg-[#130c26]/80 px-3 py-2 shadow-lg backdrop-blur-xl [@media(max-height:540px)]:rounded-lg [@media(max-height:540px)]:px-2 [@media(max-height:540px)]:py-0.5">
                  <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#ffc94a] [@media(max-height:540px)]:text-[9px]">Bank Syariah Amanah</p>
                  <p className="mt-0.5 text-xs font-bold text-purple-100 [@media(max-height:540px)]:hidden">Ruang konsultasi pembiayaan</p>
                </div>
                <div className="hidden rounded-xl border border-white/10 bg-[#120c25]/75 px-3 py-1.5 text-xs shadow-lg backdrop-blur-md sm:block [@media(max-height:540px)]:!hidden">
                  <p className="font-black text-white">{customer.name}</p>
                  <p className="text-[11px] text-purple-200">{customer.job}</p>
                </div>
              </div>
              <div className="rounded-xl border border-purple-300/20 bg-[#100a21]/80 px-3 py-2 text-right shadow-lg backdrop-blur-xl [@media(max-height:540px)]:rounded-lg [@media(max-height:540px)]:px-2 [@media(max-height:540px)]:py-0.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-purple-300 [@media(max-height:540px)]:hidden">Nasabah aktif</p>
                <p className="text-xs font-black text-white [@media(max-height:540px)]:text-[9px]">Antrean #{customerIndex + 1} · {customerIndex + 1}/{roundCustomers.length}</p>
              </div>
            </div>

            {/* Panggung karakter independen — setengah badan, tetap proporsional dan tidak terdorong kotak dialog/evaluasi */}
            <div className="vn-character-stage pointer-events-none absolute inset-x-0 top-12 bottom-[22dvh] z-10 mx-auto w-full max-w-6xl overflow-hidden sm:top-14 sm:bottom-[24dvh] [@media(max-height:540px)]:top-2 [@media(max-height:540px)]:bottom-[40dvh]">
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0a0616]/80 to-transparent [@media(max-height:540px)]:h-10" aria-hidden="true" />
              <AoCustomerSprite
                customer={customer}
                expression={portraitExpression[mood]}
                spotlight="active"
              />
              <CharacterSprite
                src={getExpressionSrc(selectedCharacterId, "normal")}
                portraitSrc={getExpressionPortraitSrc(selectedCharacterId, "normal")}
                name={selectedMentor.name}
                alt={`${selectedMentor.name}, mentor analis pembiayaan`}
                expression="normal"
                position="right"
                spotlight="dim"
                framing="half"
              />
            </div>

            <div className="relative z-20 mt-auto shrink-0 w-full">
              <VnDialogCard
                speaker={`${customer.name} · ${customer.job}`}
                speakerClassName="[@media(max-height:540px)]:text-[10px]"
                headerIcon={<MessageCircle className="h-4 w-4 text-[#ffc94a]" aria-hidden="true" />}
                headerBadge={
                  <span className="rounded-full border border-white/20 bg-white/10 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-purple-100">
                    {phase === "intro" ? "Pengajuan baru" : phase === "feedback" ? "Evaluasi kasus" : "Interview"}
                  </span>
                }
                headerRight={
                  phase === "interview" ? (
                    <span className="rounded-full border border-[#ffc94a]/35 bg-[#ffc94a]/10 px-2.5 py-1 text-[10px] font-black text-[#ffe49b] [@media(max-height:540px)]:px-2 [@media(max-height:540px)]:py-0.5 [@media(max-height:540px)]:text-[9px]">
                      AP {actionPoints}/3
                    </span>
                  ) : undefined
                }
                stepCount={roundCustomers.length}
                activeStep={customerIndex}
                maxWidthClass="max-w-5xl"
                bodyClassName={
                  phase === "feedback"
                    ? "max-h-[28dvh] overflow-y-auto text-purple-100 sm:max-h-[30dvh] [@media(max-height:540px)]:max-h-[24dvh]"
                    : "max-h-[36dvh] overflow-y-auto text-purple-100 sm:max-h-[38dvh] [@media(max-height:540px)]:max-h-[25dvh]"
                }

                footerRight={
                  phase === "intro" ? (
                    <button
                      ref={workspaceTriggerRef}
                      type="button"
                      onClick={startInterview}
                      className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#ffc94a] to-[#f0b429] px-4 text-sm font-black text-[#251a3d] transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white [@media(max-height:540px)]:min-h-8 [@media(max-height:540px)]:rounded-lg [@media(max-height:540px)]:px-3 [@media(max-height:540px)]:text-[11px]"
                    >
                      Mulai interview <ArrowRight className="h-4 w-4 [@media(max-height:540px)]:h-3.5 [@media(max-height:540px)]:w-3.5" aria-hidden="true" />
                    </button>
                  ) : phase === "interview" ? (
                    <button
                      type="button"
                      onClick={() => setWorkspaceOpen(true)}
                      className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#ffc94a]/50 bg-[#ffc94a]/10 px-4 text-xs font-black text-[#ffe49b] transition hover:bg-[#ffc94a]/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffc94a] [@media(max-height:540px)]:min-h-8 [@media(max-height:540px)]:rounded-lg [@media(max-height:540px)]:px-3 [@media(max-height:540px)]:text-[11px]"
                    >
                      <FileSearch className="h-4 w-4 [@media(max-height:540px)]:h-3.5 [@media(max-height:540px)]:w-3.5" aria-hidden="true" /> Buka workspace analis
                    </button>
                  ) : phase === "feedback" ? (
                    <button
                      type="button"
                      onClick={continueAfterFeedback}
                      disabled={!award}
                      className="flex min-h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#ffc94a] to-[#f0b429] px-4 text-xs font-black text-[#251a3d] transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-50 sm:text-sm [@media(max-height:540px)]:min-h-8 [@media(max-height:540px)]:rounded-lg [@media(max-height:540px)]:px-3 [@media(max-height:540px)]:text-[11px]"
                    >
                      {customerIndex + 1 === roundCustomers.length ? "Lihat hasil simulasi" : "Lanjut ke nasabah berikutnya"}
                      <ArrowRight className="h-4 w-4 [@media(max-height:540px)]:h-3.5 [@media(max-height:540px)]:w-3.5" aria-hidden="true" />
                    </button>
                  ) : null
                }
                hintText={phase === "interview" ? "Pilih jawaban untuk menggali informasi nasabah" : undefined}
              >
                <p aria-hidden="true" className="min-h-[3rem] text-sm font-semibold leading-relaxed text-white sm:text-base [@media(max-height:540px)]:min-h-0 [@media(max-height:540px)]:text-[11px] [@media(max-height:540px)]:leading-snug">
                  {typedDialogue}
                  {typedDialogue.length < dialogue.length && <span className="animate-pulse text-[#ffc94a]">▍</span>}
                </p>
                <p className="sr-only" aria-live="polite">{dialogue}</p>

                {phase === "intro" && (
                  <p className="mt-3 text-xs leading-relaxed text-purple-300 [@media(max-height:540px)]:mt-1 [@media(max-height:540px)]:text-[10px] [@media(max-height:540px)]:leading-snug">
                    Enam nasabah datang dengan karakter berbeda dan skenario kasus yang diacak dari 30 studi kasus—selalu mencakup pengajuan yang layak disetujui, perlu counter-offer, dan harus ditolak. Telaah berkas, SLIK, akad, serta kemampuan bayar sebelum mengambil keputusan.
                  </p>
                )}

                {phase === "interview" && (
                  <div className="mt-3 grid gap-2 sm:grid-cols-2 [@media(max-height:540px)]:mt-1.5 [@media(max-height:540px)]:grid-cols-2 [@media(max-height:540px)]:gap-1">
                    {questions.map((question, index) => {
                      const asked = askedQuestions.includes(question.id);
                      return (
                        <button
                          key={question.id}
                          type="button"
                          disabled={asked || actionPoints <= 0}
                          onClick={() => askQuestion(question)}
                          className="group flex min-h-11 items-start gap-2.5 rounded-xl border border-purple-300/20 bg-white/[0.045] px-3 py-2.5 text-left text-xs font-bold leading-relaxed text-purple-50 transition hover:border-[#ffc94a]/60 hover:bg-purple-500/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffc94a] disabled:cursor-not-allowed disabled:border-white/10 disabled:bg-black/20 disabled:text-purple-300/50 sm:text-sm [@media(max-height:540px)]:min-h-0 [@media(max-height:540px)]:items-center [@media(max-height:540px)]:gap-1.5 [@media(max-height:540px)]:rounded-lg [@media(max-height:540px)]:px-2 [@media(max-height:540px)]:py-1 [@media(max-height:540px)]:text-[10px] [@media(max-height:540px)]:leading-tight"
                        >
                          <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-black [@media(max-height:540px)]:mt-0 [@media(max-height:540px)]:h-4 [@media(max-height:540px)]:w-4 [@media(max-height:540px)]:text-[9px] ${asked ? "bg-emerald-400/20 text-emerald-200" : "bg-purple-400/20 text-[#ffc94a]"}`}>
                            {asked ? <Check className="h-3.5 w-3.5 [@media(max-height:540px)]:h-2.5 [@media(max-height:540px)]:w-2.5" aria-hidden="true" /> : index + 1}
                          </span>
                          <span className="min-w-0 flex-1">{question.label}</span>
                        </button>
                      );
                    })}
                    <p className="flex items-center gap-1.5 text-[11px] text-purple-300 sm:col-span-2 [@media(max-height:540px)]:hidden">
                      <CircleHelp className="h-3.5 w-3.5 shrink-0 text-[#ffc94a]" aria-hidden="true" />
                      Kamu memiliki maksimal 3 Action Points. Buka workspace untuk melihat berkas dan mengambil keputusan.
                    </p>
                  </div>
                )}

                {phase === "feedback" && renderFeedback()}
              </VnDialogCard>
            </div>
          </section>
        )}
      </div>

      {workspaceOpen && phase === "interview" && (
        <div
          className="sq-sidebar-aware-game fixed right-0 top-0 z-[10020] flex h-dvh justify-end bg-[#080512]/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Workspace analis pembiayaan"
          onKeyDown={(event) => {
            if (event.key !== "Tab") return;
            const focusable = event.currentTarget.querySelectorAll<HTMLElement>(
              'button:not([disabled]), select:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
            );
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (!first || !last) return;
            if (event.shiftKey && document.activeElement === first) {
              event.preventDefault();
              last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
              event.preventDefault();
              first.focus();
            }
          }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setWorkspaceOpen(false);
          }}
        >
          <div className="flex h-full w-full max-w-2xl animate-panel-in flex-col border-l border-purple-300/20 bg-white pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] shadow-[-24px_0_70px_rgba(0,0,0,.45)]">
            {renderWorkspace()}
          </div>
        </div>
      )}

      <PauseMenu
        open={isPaused}
        chapterLabel="AO Syariah"
        missionLabel={moduleName}
        progress={{ current: customerIndex + 1, total: roundCustomers.length }}
        showLives={false}
        showCombo={false}
        keyboardHint="Esc untuk melanjutkan permainan"
        onResume={() => setIsPaused(false)}
        onRestart={restartSimulation}
        onExit={onExit}
        exitLabel="Kembali ke Peta Kota"
        audio={audio}
      />
    </main>
  );
}

function InfoTile({
  icon,
  label,
  value,
  wide = false,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  wide?: boolean;
}) {
  return (
    <div className={`rounded-xl border border-slate-200 bg-white p-3 ${wide ? "col-span-2" : ""}`}>
      <div className="flex items-center gap-1.5 text-slate-600">
        <span className="[&>svg]:h-3.5 [&>svg]:w-3.5" aria-hidden="true">{icon}</span>
        <span className="text-[10px] font-bold uppercase tracking-wider">{label}</span>
      </div>
      <p className="mt-1 text-xs font-extrabold leading-relaxed text-slate-900">{value}</p>
    </div>
  );
}

function WorkspaceTabButton({
  icon,
  label,
  value,
  active,
  onSelect,
}: {
  icon: ReactNode;
  label: string;
  value: WorkspaceTab;
  active: boolean;
  onSelect: (tab: WorkspaceTab) => void;
}) {
  return (
    <button
      id={`tab-${value}`}
      type="button"
      role="tab"
      aria-selected={active}
      aria-controls="workspace-tabpanel"
      onClick={() => onSelect(value)}
      className={`flex min-h-12 items-center justify-center gap-1.5 rounded-xl px-2 text-[11px] font-extrabold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 sm:text-xs ${active ? "bg-indigo-700 text-white shadow-sm" : "text-slate-700 hover:bg-slate-200"
        }`}
    >
      <span className="[&>svg]:h-4 [&>svg]:w-4" aria-hidden="true">{icon}</span>
      {label}
    </button>
  );
}

function HeaderMetric({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="rounded-xl border border-purple-300/20 bg-[#17102d]/90 px-2.5 py-2 shadow-sm">
      <div className="mb-1 flex items-center justify-between gap-1 text-[10px] font-extrabold text-purple-100">
        <span className="truncate">{label}</span>
        <span>{value}</span>
      </div>
      <ProgressBar value={value} color={color} />
    </div>
  );
}

function MetricMini({ label, value }: { label: string; value: number }) {
  return (
    <div className={`flex items-center justify-between gap-1.5 rounded-xl border px-2.5 py-1.5 ${value >= 0 ? "border-emerald-300/20 bg-emerald-500/10 text-emerald-100" : "border-rose-300/20 bg-rose-500/10 text-rose-100"}`}>
      <p className="truncate text-[10px] font-bold uppercase">{label}</p>
      <p className="shrink-0 text-sm font-black tabular-nums">{value > 0 ? `+${value}` : value}</p>
    </div>
  );
}

function SummaryTile({ label, value, suffix }: { label: string; value: string; suffix: string }) {
  return (
    <div className="rounded-2xl border border-purple-300/20 bg-white/[0.04] p-3 text-center">
      <p className="text-[10px] font-bold uppercase tracking-wide text-purple-300">{label}</p>
      <p className="mt-1 text-xl font-black text-[#ffc94a]">{value}<span className="ml-1 text-xs font-bold text-purple-200">{suffix}</span></p>
    </div>
  );
}

type WorkspaceDropdownOption<T extends string> = {
  value: T;
  label: string;
  description?: string;
};

/**
 * Dropdown kustom aksesibel untuk panel kalkulator Workspace Analis,
 * menggantikan <select> bawaan browser dengan dukungan keyboard dan scroll halus.
 */
function WorkspaceDropdown<T extends string>({
  id,
  label,
  value,
  placeholder = "Pilih opsi",
  emptyOptionLabel,
  options,
  onChange,
  disabled = false,
  placement = "bottom",
  icon,
}: {
  id: string;
  label: string;
  value: T;
  placeholder?: string;
  emptyOptionLabel?: string;
  options: WorkspaceDropdownOption<T>[];
  onChange: (value: T) => void;
  disabled?: boolean;
  placement?: "bottom" | "top";
  icon?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const selected = options.find((option) => option.value === value);

  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  useEffect(() => {
    if (!open) return;

    const handleOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      triggerRef.current?.focus();
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape, true);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape, true);
    };
  }, [open]);

  const handleListKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(
      event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="option"]:not([disabled])'),
    );
    if (!items.length) return;
    const currentIndex = items.indexOf(document.activeElement as HTMLButtonElement);

    if (event.key === "ArrowDown") {
      event.preventDefault();
      items[(currentIndex + 1) % items.length]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      items[(currentIndex - 1 + items.length) % items.length]?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      items[items.length - 1]?.focus();
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <label id={`${id}-label`} htmlFor={id} className="mb-1.5 block text-sm font-bold text-slate-800">
        {label}
      </label>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-listbox`}
        onClick={() => setOpen((previous) => !previous)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            setOpen(true);
            window.requestAnimationFrame(() => {
              const firstOption = containerRef.current?.querySelector<HTMLButtonElement>('[role="option"]');
              firstOption?.focus();
            });
          }
        }}
        className={`group flex min-h-12 w-full items-center gap-3 rounded-2xl border bg-white px-3.5 py-2.5 text-left shadow-[0_2px_10px_rgba(15,23,42,0.04)] transition focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-70 ${
          open
            ? "border-indigo-600 ring-4 ring-indigo-500/15"
            : "border-slate-300 hover:border-indigo-400 hover:bg-indigo-50/25 focus-visible:border-indigo-600 focus-visible:ring-4 focus-visible:ring-indigo-500/15"
        }`}
      >
        {icon && (
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition ${
              selected
                ? "bg-indigo-100 text-indigo-700"
                : "bg-slate-100 text-slate-500 group-hover:bg-indigo-50 group-hover:text-indigo-600"
            }`}
          >
            {icon}
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className={`block truncate text-sm font-extrabold ${selected ? "text-slate-900" : "font-semibold text-slate-500"}`}>
            {selected ? selected.label : placeholder}
          </span>
          {selected?.description && (
            <span className="mt-0.5 block truncate text-[11px] font-medium text-slate-500">
              {selected.description}
            </span>
          )}
        </span>
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition ${
            open ? "bg-indigo-100 text-indigo-700" : "bg-slate-100 text-slate-600 group-hover:bg-indigo-50 group-hover:text-indigo-700"
          }`}
        >
          <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${open ? "rotate-180" : ""}`} aria-hidden="true" />
        </span>
      </button>

      {open && (
        <div
          id={`${id}-listbox`}
          role="listbox"
          aria-labelledby={`${id}-label`}
          onKeyDown={handleListKeyDown}
          className={`absolute inset-x-0 z-30 overflow-hidden rounded-2xl border border-indigo-100 bg-white p-1.5 shadow-[0_18px_45px_rgba(15,23,42,0.18)] ring-1 ring-slate-900/5 ${
            placement === "top" ? "bottom-full mb-2" : "top-full mt-2"
          }`}
        >
          <div className="no-scrollbar max-h-[min(15.5rem,42dvh)] space-y-1 overflow-y-auto">
            {emptyOptionLabel && value !== "" && (
              <button
                type="button"
                role="option"
                aria-selected={false}
                onClick={() => {
                  onChange("" as T);
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
                className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-bold text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:bg-slate-100 focus-visible:outline-none"
              >
                <span>{emptyOptionLabel}</span>
              </button>
            )}
            {options.map((option) => {
              const isSelected = option.value === value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(option.value);
                    setOpen(false);
                    triggerRef.current?.focus();
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition focus-visible:outline-none ${
                    isSelected
                      ? "bg-indigo-50 text-indigo-950 ring-1 ring-inset ring-indigo-200"
                      : "text-slate-700 hover:bg-slate-50 focus-visible:bg-indigo-50/70"
                  }`}
                >
                  <span className="min-w-0 flex-1">
                    <span className={`block text-xs font-extrabold leading-snug sm:text-sm ${isSelected ? "text-indigo-900" : "text-slate-900"}`}>
                      {option.label}
                    </span>
                    {option.description && (
                      <span className={`mt-0.5 block text-[11px] leading-snug ${isSelected ? "text-indigo-700/90" : "text-slate-500"}`}>
                        {option.description}
                      </span>
                    )}
                  </span>
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition ${
                      isSelected ? "bg-indigo-600 text-white" : "border border-slate-200 bg-white text-transparent"
                    }`}
                  >
                    <Check className="h-3 w-3" aria-hidden="true" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
