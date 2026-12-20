"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { DEFAULT_MENTOR, MENTORS, MentorCharacter, saveSelectedMentor } from "@/constants/mentors";
import { Check, Sparkles, UserCheck, ShieldCheck, Info } from "lucide-react";

type Props = {
  isOpen: boolean;
  onSelect: (mentor: MentorCharacter) => void | Promise<void>;
  onClose?: () => void;
  canDismiss?: boolean;
  initialMentorId?: string;
  confirmLabel?: string;
  isSubmitting?: boolean;
};

export default function CharacterSelectionModal({
  isOpen,
  onSelect,
  onClose,
  canDismiss = false,
  initialMentorId,
  confirmLabel = "Pilih Pengajar & Mulai",
  isSubmitting = false,
}: Props) {
  const [mounted, setMounted] = useState(false);
  const [selectedId, setSelectedId] = useState<string>(initialMentorId || DEFAULT_MENTOR.id);
  const [showBioModal, setShowBioModal] = useState<MentorCharacter | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setSelectedId(initialMentorId || DEFAULT_MENTOR.id);
    }
  }, [isOpen, initialMentorId]);

  if (!isOpen || !mounted) return null;

  const handleConfirm = async () => {
    if (isSubmitting) return;
    const chosen = MENTORS.find((m) => m.id === selectedId) || DEFAULT_MENTOR;
    try {
      await onSelect(chosen);
      saveSelectedMentor(chosen.id);
      if (typeof window !== "undefined") {
        localStorage.setItem("syariah_mentor_chosen", "true");
      }
    } catch (error) {
      console.error("Gagal menyimpan pilihan karakter:", error);
    }
  };

      return createPortal(
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Pilih Mentor Konsultasi Syariah"
        className="fixed inset-0 z-[10050] flex h-dvh w-screen flex-col justify-between overflow-hidden bg-slate-950/90 backdrop-blur-md animate-fade-in"
      >
        {/* Header */}
          <div className="relative shrink-0 px-4 pt-4 pb-2 sm:px-6 sm:pt-6 sm:pb-3 [@media(max-height:540px)]:py-2">
            <div className="pointer-events-none absolute -left-20 -top-20 h-64 w-64 rounded-full bg-purple-600/20 blur-3xl" />
            <div className="pointer-events-none absolute -right-20 -bottom-20 h-64 w-64 rounded-full bg-amber-500/20 blur-3xl" />

            <div className="relative text-center">
                <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-purple-400/30 bg-purple-500/20 px-3 py-1 text-[11px] font-semibold text-purple-200 [@media(max-height:540px)]:hidden">
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  <span>Pilihan Mentor & Pengajar Karakter</span>
                </div>
                  <h2 className="text-xl font-black tracking-tight text-white sm:text-2xl lg:text-3xl [@media(max-height:540px)]:text-lg">
                    Pilih Mentor Konsultasi Syariah
                  </h2>
                    <p className="mx-auto mt-1.5 max-w-xl text-xs leading-relaxed text-purple-200/75 sm:text-sm [@media(max-height:540px)]:hidden">
                      Pilih salah satu pengajar untuk mendampingimu di misi kasus, visual novel, dan remedial.
                    </p>
                  </div>
              </div>

                    {/* Character Cards - Satu daftar responsif tanpa duplikasi */}
                    <div className="no-scrollbar relative min-h-0 flex-1 overflow-y-auto px-3 py-2 sm:px-6 sm:py-3">
                      <div className="mx-auto flex min-h-full w-full max-w-4xl flex-col justify-center">
                        <div className="flex flex-row gap-3 overflow-x-auto overscroll-x-contain snap-x snap-mandatory px-2 pb-2 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                          {MENTORS.map((mentor) => {
                            const isSelected = selectedId === mentor.id;
                            return (
                              <div
                                key={mentor.id}
                                role="button"
                                tabIndex={0}
                                onClick={() => setSelectedId(mentor.id)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter" || e.key === " ") {
                                    e.preventDefault();
                                    setSelectedId(mentor.id);
                                  }
                                }}
                                aria-pressed={isSelected}
                          className={`group relative flex w-full shrink-0 snap-center cursor-pointer flex-col items-center rounded-2xl border-2 p-3.5 text-center transition-all duration-300 sm:p-4 lg:p-5 [@media(max-height:540px)]:flex-row [@media(max-height:540px)]:items-center [@media(max-height:540px)]:gap-3 [@media(max-height:540px)]:p-2.5 [@media(max-height:540px)]:text-left ${isSelected
                                ? "border-amber-400 bg-gradient-to-b from-[#251e4b] to-[#1a143b] shadow-[0_0_25px_rgba(251,191,36,0.25)] sm:scale-[1.01]"
                                : "border-purple-900/60 bg-[#1e1940]/70 hover:border-purple-500/50 hover:bg-[#231d4d]/85"
                            }`}
                >
                      {/* Selected Badge */}
                      {isSelected && (
                        <div className="absolute top-2.5 right-2.5 z-20 flex items-center gap-1 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black text-slate-950 shadow">
                          <Check className="h-3 w-3 stroke-[3]" />
                          <span>Terpilih</span>
                        </div>
                      )}

                              {/* Portrait Mentor — object-top agar wajah & kepala terlihat penuh */}
                              <div className="relative mb-3 w-full max-w-[240px] shrink-0 [@media(max-height:540px)]:mb-0 [@media(max-height:540px)]:w-24">
                                <div
                                  className={`relative overflow-hidden rounded-2xl border-2 bg-gradient-to-b from-[#332463] via-[#221847] to-[#140e2e] p-1 transition-all duration-300 [@media(max-height:540px)]:rounded-xl ${isSelected
                                      ? "border-amber-400 ring-4 ring-amber-400/20 shadow-lg"
                                      : "border-purple-500/30"
                                    }`}
                                >
                                  <img
                                    src={mentor.avatar}
                                    alt={mentor.name}
                                    className="h-[190px] w-full rounded-xl object-cover object-top sm:h-[200px] lg:h-[220px] [@media(max-height:540px)]:h-28"
                                  />
                                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#120f29] via-transparent to-transparent" />
                                </div>

                                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-purple-400/40 bg-[#120f29] px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-purple-200 [@media(max-height:540px)]:hidden">
                                  Pengajar
                                </div>
                              </div>

                              {/* Detail Informasi Mentor */}
                              <div className="flex min-w-0 flex-1 flex-col items-center [@media(max-height:540px)]:items-start">
                                <h3 className="text-base font-bold text-white transition-colors group-hover:text-amber-300 lg:text-lg [@media(max-height:540px)]:text-sm">
                                  {mentor.name}
                                </h3>
                                <span className="mt-0.5 block text-xs font-semibold text-purple-300 [@media(max-height:540px)]:text-[11px]">
                                  {mentor.role}
                                </span>

                                <div className="mt-2 w-full rounded-lg border border-purple-800/40 bg-purple-950/60 px-2.5 py-1.5 text-[11px] font-medium leading-snug text-amber-200/90 line-clamp-2 [@media(max-height:540px)]:mt-1.5 [@media(max-height:540px)]:px-2 [@media(max-height:540px)]:py-1 [@media(max-height:540px)]:text-[10px]">
                                  {mentor.specialty}
                                </div>

                                <div className="mt-2.5 flex w-full items-start gap-2 rounded-xl border border-purple-900/50 bg-[#14102e] p-2.5 text-left text-[11px] italic text-purple-300 [@media(max-height:540px)]:hidden">
                                  <span className="shrink-0 text-sm leading-none text-amber-400">“</span>
                                  <span className="line-clamp-2">{mentor.greeting}</span>
                                </div>

                                <p className="mt-2 hidden px-1 text-justify text-[11px] leading-relaxed text-purple-200/65 line-clamp-2 lg:block [@media(max-height:540px)]:!hidden">
                                  “{mentor.description}”
                                </p>

                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setShowBioModal(mentor);
                                  }}
                                  className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-purple-700/50 bg-purple-900/40 px-3 py-1 text-[11px] font-medium text-purple-200/85 transition hover:bg-purple-800/50 lg:hidden [@media(max-height:540px)]:!inline-flex"
                                >
                                  <Info className="h-3.5 w-3.5" />
                                  <span>Detail</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <p className="mt-1 text-center text-[11px] font-medium text-purple-300/65 sm:hidden">
                        Geser ke samping untuk melihat mentor lainnya
                      </p>
                    </div>
                  </div>

                        {/* Footer Action - Selalu terlihat di bawah */}
                        <div className="relative shrink-0 border-t border-purple-900/50 bg-gradient-to-t from-slate-950/95 via-slate-950/90 to-slate-950/70 px-4 py-3 sm:px-6 sm:py-4 [@media(max-height:540px)]:py-2">
                          <div className="mx-auto flex w-full max-w-4xl flex-col items-center justify-between gap-2.5 sm:flex-row sm:gap-4">
                            <div className="flex w-full items-center gap-2 text-[11px] text-purple-300/75 sm:w-auto sm:text-xs">
                              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
                              <span className="truncate">Pemilihan karakter hanya dilakukan 1 kali dan menjadi foto profilmu.</span>
                            </div>

                              <div className="flex w-full items-center gap-3 sm:w-auto">
                                {canDismiss && onClose && (
                                  <button
                                    type="button"
                                    onClick={onClose}
                                    disabled={isSubmitting}
                                    className="flex-1 rounded-xl border border-purple-700/50 px-5 py-2.5 text-sm font-semibold text-purple-200 transition hover:bg-purple-900/30 disabled:opacity-50 sm:flex-none"
                                  >
                                    Batal
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => void handleConfirm()}
                                  disabled={isSubmitting}
                                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-amber-500 px-6 py-2.5 text-sm font-bold text-white shadow-[0_0_20px_rgba(139,92,246,0.4)] transition-all hover:scale-[1.02] hover:from-purple-500 hover:to-amber-400 disabled:opacity-60 disabled:hover:scale-100 sm:flex-none sm:px-8 sm:py-3 [@media(max-height:540px)]:py-2"
                                >
                                  <UserCheck className="h-4 w-4" />
                                  <span>{isSubmitting ? "Menyimpan..." : confirmLabel}</span>
                                </button>
                              </div>
                            </div>
                          </div>

                          {/* Bio Modal */}
                          {showBioModal && (
                            <div
                              className="fixed inset-0 z-[10060] flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-md"
                              onClick={() => setShowBioModal(null)}
                            >
                              <div
                                className="no-scrollbar relative max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-purple-500/30 bg-[#161330] p-6 text-white shadow-2xl animate-in fade-in zoom-in-95 duration-200"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  onClick={() => setShowBioModal(null)}
                                  aria-label="Tutup detail mentor"
                                  className="absolute top-4 right-4 rounded-full p-1 text-purple-300 transition hover:bg-purple-900/50"
                                >
                                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                  </svg>
                                </button>
                                    <div className="mb-4 text-center">
                                      <div className="relative mb-3 inline-block">
                                        <img
                                          src={showBioModal.avatar}
                                          alt={showBioModal.name}
                                          className="h-24 w-24 rounded-2xl border-2 border-amber-400/50 bg-[#221847] object-cover object-top"
                                        />
                                          <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full border border-purple-400/40 bg-[#120f29] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-purple-200">
                                            Pengajar
                                          </div>
                                        </div>
                                        <h3 className="text-xl font-bold text-white">{showBioModal.name}</h3>
                                        <span className="mt-1 block text-sm font-semibold text-purple-300">{showBioModal.role}</span>
                                      </div>
                                      <div className="space-y-3 text-sm leading-relaxed">
                                          <div className="rounded-xl border border-purple-800/40 bg-purple-950/60 p-3">
                                            <p className="mb-1 font-semibold text-amber-200">Spesialisasi</p>
                                            <p className="text-purple-100">{showBioModal.specialty}</p>
                                          </div>
                                            <div className="rounded-xl border border-purple-900/50 bg-[#14102e] p-3">
                                              <p className="mb-1 font-semibold text-purple-300">Deskripsi</p>
                                              <p className="italic text-purple-200/80">“{showBioModal.description}”</p>
                                            </div>
                                              <div className="rounded-xl border border-purple-900/50 bg-[#14102e] p-3">
                                                <p className="mb-1 font-semibold text-purple-300">Sapaan</p>
                                                <p className="italic text-purple-200/80">“{showBioModal.greeting}”</p>
                                              </div>
                                            </div>
                                          </div>
                                        </div>
      )}
                                    </div>,
                                    document.body,
                                    );
}
