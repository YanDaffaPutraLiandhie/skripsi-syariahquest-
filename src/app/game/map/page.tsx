"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useGameAudio } from "@/hooks/useGameAudio";
import {
  WorldMap,
  WorldMapPin,
  MissionCard,
  QuestPanel,
  StoryBriefing,
  type PinStatus,
  type MissionStatus,
} from "@/components/visual-novel";
import { supabase } from "@/lib/supabase";
import { getModuleAccess, type AdaptiveProgress } from "@/lib/adaptiveLearning";
import { getGuidedBridge } from "@/lib/game/mapStoryBridge";
import { getModuleArc } from "@/lib/game/moduleStoryScript";
import { getExpressionPortraitSrc } from "@/lib/game/characterRegistry";
import { getModulXpReward } from "@/lib/game/playerLevel";
import {
  DEFAULT_MENTOR,
  getMentorByAvatar,
  getMentorCharacterId,
  getSelectedMentor,
  saveSelectedMentor,
  type MentorCharacter,
} from "@/constants/mentors";
import MapPanel from "./MapPanel";
import {
  Sparkles,
  GraduationCap,
  Store,
  Landmark,
  Anchor,
  Building2,
  BookOpen,
  ListTodo,
  CheckCircle2,
  Zap,
  Map as MapIcon,
  Menu,
  Trophy,
  Swords,
} from "lucide-react";

type ModulDB = {
  id_modul: number;
  nama_modul: string;
  id_level: number;
  parameter_nilai: number | null;
};

type ProgressDB = {
  id_modul: number;
  nilai: number | null;
  selesai: boolean;
};

type LocationBlueprint = {
  id: string;
  /** null = lokasi rekreasi/leaderboard, tidak terikat modul. */
  idModul: number | null;
  name: string;
  district: string;
  desc: string;
  href: string;
  x: number;
  y: number;
  buildingImg: string;
  sceneBg: string;
  icon: typeof GraduationCap;
  duration: string;
  levelBadge: string;
};

/**
 * Titik lokasi di peta kota. Status (terkunci / aktif / selesai) TIDAK
 * di-hardcode — dihitung dari progres modul mahasiswa.
 */
const LOCATION_BLUEPRINTS: LocationBlueprint[] = [
  {
    id: "kampus",
    idModul: 1,
    name: "Kampus Madani",
    district: "Area Akademik & Riset",
    desc: "Awal perjalananmu! Temui Aisyah di Study Lounge dan pelajari prinsip dasar keuangan syariah bersama Ahmad, mahasiswa baru yang penuh semangat.",
    href: "/mahasiswa/modul/1",
    x: 22,
    y: 62,
    buildingImg: "/game/bangunan/bangunan_D_kampus.png",
    sceneBg: "/game/scene-3.jpg",
    icon: GraduationCap,
    duration: "5-8 menit",
    levelBadge: "Level 1",
  },
  {
    id: "kantor",
    idModul: 2,
    name: "Kantor Konsultan",
    district: "Pusat Konsultasi Akad",
    desc: "Ahmad kembali dengan pertanyaan mendalam tentang akad muamalah setelah membaca kitab fiqih. Bantu Aisyah memandu sesi konsultasinya.",
    href: "/mahasiswa/modul/2",
    x: 33,
    y: 35,
    buildingImg: "/game/bangunan/bangunan_A_kantor_konsultasi.png",
    sceneBg: "/game/scene-6.jpg",
    icon: Building2,
    duration: "7-9 menit",
    levelBadge: "Level 1",
  },
  {
    id: "bank",
    idModul: 3,
    name: "Bank Syariah Amanah",
    district: "Kawasan Finansial & Akad",
    desc: "Temani Aisyah melayani Mas Dimas yang ingin pembiayaan rumah pertamanya. Pecahkan kasus murabahah dan ijarah dalam sesi konsultasi profesional.",
    href: "/game?modul=3",

    x: 70,
    y: 56,
    buildingImg: "/game/bangunan/bangunan_E_bank.png",
    sceneBg: "/game/scene-5.jpg",
    icon: Landmark,
    duration: "10-12 menit",
    levelBadge: "Level 2",
  },
  {
    id: "koperasi",
    idModul: 4,
    name: "Toko & Koperasi Warga",
    district: "Klaster Usaha Mikro",
    desc: "Bu Halimah membawa masalah modal usaha kecilnya. Rancang kemitraan mudharabah yang adil sekaligus bebas dari jebakan riba.",
    href: "/mahasiswa/modul/4",
    x: 60,
    y: 76,
    buildingImg: "/game/bangunan/bangunan_G_toko.png",
    sceneBg: "/game/scene-2.jpg",
    icon: Store,
    duration: "8-10 menit",
    levelBadge: "Level 2",
  },
  {
    id: "pelabuhan",
    idModul: null,
    name: "Pelabuhan Niaga",
    district: "Hall of Fame & Arena",
    desc: "Tinjau jejak konsultan terbaik di Hall of Fame nasional, perolehan skor prestasi, serta uji kemampuanmu di Arena Minigame.",
    href: "/mahasiswa/leaderboard",
    x: 88,
    y: 40,
    buildingImg: "/game/bangunan/bangunan_H_koperasi.png",
    sceneBg: "/game/scene-7.jpg",
    icon: Anchor,
    duration: "3 menit",
    levelBadge: "Terbuka",
  },
  {
    id: "pasar",
    idModul: 5,
    name: "Pasar Syariah",
    district: "Sentra Transaksi Riil",
    desc: "Ikuti Aisyah berkeliling Pasar Syariah! Bantu Pak Hasan, pedagang senior, memastikan semua transaksinya bersih dari riba, gharar, dan tadlis.",
    href: "/mahasiswa/modul/5",
    x: 50,
    y: 52,
    buildingImg: "/game/bangunan/bangunan_B_pasar.png",
    sceneBg: "/game/scene-4.jpg",
    icon: Store,
    duration: "8-10 menit",
    levelBadge: "Level 2",
  },
  {
    id: "masjid",
    idModul: 6,
    name: "Masjid Jami' & Khazanah Ilmu",
    district: "Pusat Keilmuan & Zakat",
    desc: "Ikuti kajian Zakat & Wakaf bersama Aisyah! Bantu Rian memahami cara menghitung nisab, haul, dan potensi wakaf produktif untuk umat.",
    href: "/mahasiswa/modul/6",
    x: 45,
    y: 20,
    buildingImg: "/game/bangunan/bangunan_F_masjid.png",
    sceneBg: "/game/scene-1.jpg",
    icon: BookOpen,
    duration: "6-8 menit",
    levelBadge: "Level 3",
  },
];

type ResolvedLocation = LocationBlueprint & {
  status: PinStatus;
  rewardXp: number;
  accessLabel: string;
  isUnlocked: boolean;
  isDone: boolean;
  nilai: number | null;
};

function statusFromModule(
  blueprint: LocationBlueprint,
  modules: ModulDB[],
  progress: ProgressDB[],
): { status: PinStatus; accessLabel: string; isUnlocked: boolean; isDone: boolean; nilai: number | null; rewardXp: number } {
  const modul = blueprint.idModul
    ? modules.find((m) => m.id_modul === blueprint.idModul)
    : undefined;
  const prog = blueprint.idModul
    ? progress.find((p) => p.id_modul === blueprint.idModul)
    : undefined;

  if (!blueprint.idModul) {
    return {
      status: "available",
      accessLabel: "Terbuka",
      isUnlocked: true,
      isDone: false,
      nilai: null,
      // Lokasi non-modul (Hall of Fame / Arena) tidak memberi XP modul.
      rewardXp: 0,
    };
  }

  // Lokasi "bank" (Bank Syariah Amanah) selalu terbuka untuk akses minigame
  if (blueprint.id === "bank") {
    return {
      status: "available",
      accessLabel: "Arena Minigame · Terbuka",
      isUnlocked: true,
      isDone: false,
      nilai: null,
      rewardXp: 0,
    };
  }

  const rewardXp = getModulXpReward(modul?.id_level);
  const isDone = Boolean(prog?.selesai);

  if (!modul) {
    return { status: "available", accessLabel: "Tersedia", isUnlocked: true, isDone, nilai: prog?.nilai ?? null, rewardXp };
  }

  const decision = getModuleAccess(
    modul,
    modules,
    progress as unknown as AdaptiveProgress[],
  );

  if (isDone) {
    return {
      status: "completed",
      accessLabel: `Selesai · ${Math.round(Number(prog?.nilai ?? 0))}%`,
      isUnlocked: true,
      isDone: true,
      nilai: prog?.nilai ?? null,
      rewardXp,
    };
  }

  if (!decision.isUnlocked) {
    return {
      status: "locked",
      accessLabel: decision.reason,
      isUnlocked: false,
      isDone,
      nilai: prog?.nilai ?? null,
      rewardXp,
    };
  }

  return {
    status: "active",
    accessLabel: `${blueprint.levelBadge} · Siap dimainkan`,
    isUnlocked: true,
    isDone,
    nilai: prog?.nilai ?? null,
    rewardXp,
  };
}

export default function GameMapPage() {
  const router = useRouter();
  const { profile, isLoading: isProfileLoading } = useCurrentUser();
  const audio = useGameAudio({ bgmSrc: "/sounds/bgm-arena.mp3" });

  const [modules, setModules] = useState<ModulDB[]>([]);
  const [progress, setProgress] = useState<ProgressDB[]>([]);
  const [isLoadingWorld, setIsLoadingWorld] = useState(true);
  const [selectedId, setSelectedId] = useState<string>("kampus");
  const [activeTab, setActiveTab] = useState<"map" | "missions" | "quests">("map");

  // Briefing cerita antar bab (percakapan pemandu di peta)
  const [briefingOpen, setBriefingOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isPortalReady, setIsPortalReady] = useState(false);
  const [mentor, setMentor] = useState<MentorCharacter | null>(null);
  const didAutoSelectRef = useRef(false);

  useEffect(() => {
    setIsPortalReady(true);
  }, []);

  useEffect(() => {
    if (!isExpanded) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !briefingOpen) {
        setIsExpanded(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isExpanded, briefingOpen]);

  useEffect(() => {
    const fromProfile = getMentorByAvatar(profile?.avatarUrl);
    if (fromProfile) {
      saveSelectedMentor(fromProfile.id);
      setMentor(fromProfile);
    } else {
      setMentor(getSelectedMentor());
    }
  }, [profile?.avatarUrl]);

  useEffect(() => {
    let cancelled = false;

    async function loadWorld() {
      // Tunggu profil selesai dimuat agar peta tidak sempat tampil kosong.
      if (isProfileLoading) {
        setIsLoadingWorld(true);
        return;
      }
      if (!profile?.idMahasiswa) {
        setIsLoadingWorld(false);
        return;
      }
      setIsLoadingWorld(true);

      const [modulRes, progRes] = await Promise.all([
        supabase
          .from("modul")
          .select("id_modul, nama_modul, id_level, parameter_nilai")
          .eq("status", true)
          .order("id_modul", { ascending: true }),
        supabase
          .from("progress_modul")
          .select("id_modul, nilai, selesai")
          .eq("id_mahasiswa", profile.idMahasiswa),
      ]);

      if (cancelled) return;
      setModules((modulRes.data ?? []) as ModulDB[]);
      setProgress((progRes.data ?? []) as ProgressDB[]);
      setIsLoadingWorld(false);
    }

    loadWorld();
    return () => {
      cancelled = true;
    };
  }, [profile?.idMahasiswa, isProfileLoading]);

  // Lokasi + status nyata dari progres
  const locations: ResolvedLocation[] = useMemo(
    () =>
      LOCATION_BLUEPRINTS.map((blueprint) => {
        const resolved = statusFromModule(blueprint, modules, progress);
        return { ...blueprint, ...resolved };
      }),
    [modules, progress],
  );

  const selectedLoc = locations.find((l) => l.id === selectedId) ?? locations[0];

  // Briefing dipilih dari urutan bab, bukan sekadar bab terakhir.
  const completedModulIds = useMemo(
    () => progress.filter((p) => p.selesai).map((p) => p.id_modul),
    [progress],
  );

  const storyBridge = useMemo(
    () =>
      getGuidedBridge(
        completedModulIds,
        modules.length > 0 ? modules.map((m) => m.id_modul) : undefined,
      ),
    [completedModulIds, modules],
  );

  // Karakter yang menunggu di lokasi modul tujuan berikutnya (mis. Ahmad),
  // ditampilkan sebagai avatar + gelembung "menunggumu di sini" di peta.
  const waitingCharacter = useMemo(() => {
    const arc = storyBridge.toModul ? getModuleArc(storyBridge.toModul) : null;
    if (!arc) return { avatarSrc: undefined, label: undefined };
    const firstName = arc.clientName.split(" ")[0] || arc.clientName;
    return {
      avatarSrc: getExpressionPortraitSrc(arc.clientCharacterId, "normal"),
      label: `${firstName} menunggumu di sini`,
    };
  }, [storyBridge.toModul]);

  // Tampilkan briefing otomatis HANYA saat bab baru selesai (progres berubah),
  // bukan setiap kali peta dibuka ulang. Jangan tampilkan bila dosen belum
  // mengaktifkan modul apa pun.
  const hasActiveModules = modules.length > 0;
  const briefingKey = `${storyBridge.fromModul}->${storyBridge.toModul ?? "end"}`;
  const seenStorageKey = `syariah_briefing_seen_${profile?.idMahasiswa ?? "tamu"}`;

  useEffect(() => {
    if (isLoadingWorld || !hasActiveModules || typeof window === "undefined") return;

    let lastSeen: string | null = null;
    try {
      lastSeen = localStorage.getItem(seenStorageKey);
    } catch {
      lastSeen = null;
    }
    if (lastSeen === briefingKey) return;

    const timer = setTimeout(() => setBriefingOpen(true), 600);
    return () => clearTimeout(timer);
  }, [briefingKey, isLoadingWorld, hasActiveModules, seenStorageKey]);

  function markBriefingSeen() {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(seenStorageKey, briefingKey);
    } catch {
      // localStorage bisa diblokir (mode privat) — abaikan.
    }
  }

  // Sorot pin tujuan cerita agar pemain tahu ke mana harus menekan.
  useEffect(() => {
    if (isLoadingWorld || didAutoSelectRef.current) return;
    if (!storyBridge.toLocationId) return;
    const target = locations.find((l) => l.id === storyBridge.toLocationId);
    if (!target?.isUnlocked) return;
    didAutoSelectRef.current = true;
    setSelectedId(target.id);
    setActiveTab("map");
  }, [isLoadingWorld, locations, storyBridge.toLocationId]);

  function openBriefing() {
    setBriefingOpen(true);
  }

  function closeBriefing() {
    markBriefingSeen();
    setBriefingOpen(false);
  }

  function goToNextMission() {
    markBriefingSeen();
    const target = storyBridge.toModul;
    setBriefingOpen(false);
    if (target) {
      router.push(`/mahasiswa/modul/${target}`);
      return;
    }
    if (storyBridge.toLocationId) {
      const loc = locations.find((l) => l.id === storyBridge.toLocationId);
      if (loc) {
        // Highlight pin tujuan saat cerita sudah tamat.
        setSelectedId(loc.id);
        setActiveTab("map");
        return;
      }
    }
    setActiveTab("map");
  }

  // Daftar misi dari modul asli, bukan data hardcoded.
  const missionList = useMemo(() => {
    const ordered = [...modules].sort((a, b) => a.id_modul - b.id_modul);
    return ordered.map((modul) => {
      const arc = getModuleArc(modul.id_modul);
      const location =
        locations.find((l) => l.idModul === modul.id_modul) ?? null;
      const prog = progress.find((p) => p.id_modul === modul.id_modul);
      const isDone = Boolean(prog?.selesai);

      let status: MissionStatus = "locked";
      if (isDone) status = "completed";
      else if (location?.status === "active" || location?.status === "available") status = "available";

      return {
        id_modul: modul.id_modul,
        nama_modul: modul.nama_modul,
        chapterTitle: arc.chapterTitle,
        subtitle: arc.missionSubtitle,
        clientName: arc.clientName,
        status,
        isDone,
        nilai: prog?.nilai ?? null,
        rewardXp: getModulXpReward(modul.id_level),
        duration:
          modul.id_level === 3 ? "10-12 menit" : modul.id_level === 2 ? "8-10 menit" : "5-7 menit",
        locationName: location?.name ?? "Misi Mandiri (tanpa lokasi peta)",
        emoji:
          modul.id_modul === 1 ? "📚"
          : modul.id_modul === 2 ? "📜"
          : modul.id_modul === 3 ? "🏦"
          : modul.id_modul === 4 ? "🧵"
          : modul.id_modul === 5 ? "🛍️"
          : "🕌",
        gradient:
          modul.id_modul === 1 ? "from-[#3a2a6b] to-[#6b4a1f]"
          : modul.id_modul === 2 ? "from-[#2a2a5e] to-[#4a2a6b]"
          : modul.id_modul === 3 ? "from-[#1f3358] to-[#3a2a6b]"
          : modul.id_modul === 4 ? "from-[#173f36] to-[#5c4718]"
          : modul.id_modul === 5 ? "from-[#4a3312] to-[#6b4218]"
          : "from-[#1e3a2a] to-[#2a2a5e]",
      };
    });
  }, [modules, locations, progress]);

  const questObjectives = useMemo(
    () =>
      missionList.map((mission) => ({
        id: `q${mission.id_modul}`,
        title: `${mission.chapterTitle} — ${mission.subtitle}`,
        isCompleted: mission.isDone,
        reward: `+${mission.rewardXp} XP`,
      })),
    [missionList],
  );

  // Progres dunia dihitung dari modul sungguhan, bukan dari blueprint peta,
  // supaya modul baru dari dosen tetap terhitung.
  const totalChapters = missionList.length;
  const completedCount = missionList.filter((m) => m.isDone).length;

  const perfectRun = missionList.length > 0 && missionList.every((m) => m.isDone && (m.nilai ?? 0) >= 80);

  const totalXp = profile?.totalXp ?? 0;
  const koin = profile?.totalPoin ?? 0;

  const mapShell = (
    <div
      className={
        isExpanded
          ? "fixed inset-0 z-[9990] flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#110b24] text-white select-none"
          : "relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden bg-[#110b24] text-white select-none"
      }
    >
      <div className="relative flex min-h-0 w-full flex-1 flex-col">
        {/* ================= HEADER & TAB (di atas kanvas agar tidak menutupi peta maupun tombol zoom) ================= */}
        <header className="flex shrink-0 flex-col gap-1.5 border-b border-purple-500/25 bg-[#160f2d]/95 px-2.5 py-1.5 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between sm:gap-2 sm:px-3.5 sm:py-2 [@media(max-height:540px)]:py-1">
          {/* Baris 1 portrait: Tombol menu + Profil (kiri) + Statistik & Aksi (kanan); di landscape/desktop 1 baris penuh */}
          <div className="flex w-full items-center justify-between gap-2 sm:contents">
            <div className="flex min-w-0 items-center gap-1.5 sm:order-1">
              {!isExpanded && (
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new CustomEvent("sq-open-sidebar"))}
                  aria-label="Buka menu navigasi"
                  title="Menu navigasi"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-purple-500/35 bg-[#1e153c] text-purple-200 transition hover:border-[#ffc94a]/50 hover:text-white md:hidden [@media(min-width:640px)_and_(max-height:539px)]:hidden"
                >
                  <Menu className="h-3.5 w-3.5" />
                </button>
              )}

              <div className="flex min-w-0 max-w-[130px] items-center gap-1.5 rounded-xl border border-purple-500/30 bg-[#1e153c]/90 px-2 py-1 sm:max-w-[140px] lg:max-w-[210px] [@media(min-width:640px)_and_(max-height:539px)]:hidden">
                <img
                  src={profile?.avatarUrl || mentor?.avatar || DEFAULT_MENTOR.avatar}
                  alt=""
                  aria-hidden="true"
                  className="h-6 w-6 shrink-0 rounded-md border border-[#ffc94a]/60 bg-[#2b1f4d] object-cover object-top"
                />
                <div className="min-w-0">
                  <p className="hidden truncate text-[7px] font-black uppercase tracking-[0.16em] text-[#ffc94a] lg:block [@media(max-height:540px)]:!hidden">
                    Peta Petualangan
                  </p>
                  <h1 className="truncate text-[11px] font-black leading-tight text-white lg:text-xs">
                    {profile?.namaMahasiswa || "Konsultan Syariah"}
                  </h1>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1 sm:order-3 sm:gap-1.5">
              <span className="flex shrink-0 items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-1 text-[10px] font-black text-emerald-300">
                <CheckCircle2 className="h-3 w-3" />
                {isLoadingWorld ? "…" : `${completedCount}/${totalChapters}`}
              </span>
              <span className="flex shrink-0 items-center gap-1 rounded-lg border border-[#ffc94a]/40 bg-[#ffc94a]/12 px-1.5 py-1 text-[10px] font-black text-[#ffc94a]">
                <Zap className="h-3 w-3 fill-[#ffc94a]" />
                {totalXp.toLocaleString("id-ID")}
              </span>
              <Link
                href="/mahasiswa/arena"
                aria-label="Arena Minigame"
                title="Arena Minigame"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-purple-400/40 bg-[#2b1f4d] text-[#ffc94a] transition hover:bg-[#382a63]"
              >
                <Swords className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/mahasiswa/leaderboard"
                aria-label="Papan peringkat"
                title="Papan peringkat"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-purple-400/40 bg-[#2b1f4d] text-[#ffc94a] transition hover:bg-[#382a63]"
              >
                <Trophy className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Baris 2 portrait (tengah landscape/desktop): Tab switcher selalu tampil penuh */}
          <div className="grid w-full grid-cols-3 items-center gap-1 rounded-xl border border-purple-500/30 bg-[#120c26] p-0.5 sm:order-2 sm:flex sm:w-auto sm:shrink-0">
            {(
              [
                { key: "map", label: "Peta Kota", icon: MapIcon },
                { key: "missions", label: "Daftar Misi", icon: ListTodo },
                { key: "quests", label: "Jurnal Misi", icon: Sparkles },
              ] as const
            ).map((tab) => {
              const isActive = activeTab === tab.key;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  aria-pressed={isActive}
                  className={`flex shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-lg px-2 py-1 text-[10px] font-black transition lg:px-2.5 lg:text-[11px] ${
                    isActive
                      ? "bg-gradient-to-r from-[#5740a0] to-[#7858ca] text-white shadow-[0_2px_10px_rgba(120,88,202,0.4)]"
                      : "text-purple-300 hover:bg-white/5 hover:text-purple-100"
                  }`}
                >
                  <Icon className="h-3 w-3 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </header>

        {/* ================= TAB 1: PETA KOTA FULLSCREEN ================= */}
        {activeTab === "map" && (
          <div className="flex min-h-0 w-full flex-1 flex-col overflow-hidden animate-fade-in">
            <WorldMap
              mapSrc="/game/world-map.png"
              title="Gasbridge City"
              variant="fullscreen"
              isExpanded={isExpanded}
              onToggleExpand={() => setIsExpanded((prev) => !prev)}
              audio={{ bgmEnabled: audio.bgmEnabled, toggleBgm: audio.toggleBgm }}
              footer={
                <MapPanel
                  story={{
                    chapterTitle: storyBridge.chapterTitle,
                    summary: storyBridge.summary,
                    locationName: storyBridge.locationName,
                    hasNextModule: Boolean(storyBridge.toModul),
                  }}
                  hasActiveModules={hasActiveModules}
                  isLoading={isLoadingWorld}
                  mentor={mentor}
                  onOpenBriefing={openBriefing}
                  onPrimaryAction={goToNextMission}
                />
              }
            >
              {locations.map((loc) => (
                <WorldMapPin
                  key={loc.id}
                  label={loc.name}
                  sublabel={loc.district}
                  href={loc.isUnlocked ? loc.href : undefined}
                  x={loc.x}
                  y={loc.y}
                  status={loc.status}
                  rewardXp={loc.isUnlocked ? loc.rewardXp : undefined}
                  isSelected={selectedLoc.id === loc.id}
                  waitingAvatarSrc={
                    loc.idModul !== null && loc.idModul === storyBridge.toModul
                      ? waitingCharacter.avatarSrc
                      : undefined
                  }
                  waitingLabel={
                    loc.idModul !== null && loc.idModul === storyBridge.toModul
                      ? waitingCharacter.label
                      : undefined
                  }
                  onMouseEnter={() => setSelectedId(loc.id)}
                  onClick={() => setSelectedId(loc.id)}
                />
              ))}
            </WorldMap>
          </div>
        )}

        {/* ================= TAB 2: DAFTAR MISI ================= */}
        {activeTab === "missions" && (
          <div className="mx-auto min-h-0 w-full max-w-6xl flex-1 overflow-y-auto p-3 sm:p-5 no-scrollbar animate-fade-in">
            {isLoadingWorld ? (
              <p className="py-10 text-center text-sm font-bold text-purple-300">Memuat daftar misi...</p>
            ) : missionList.length === 0 ? (
              <p className="py-10 text-center text-sm font-bold text-purple-300">
                Belum ada modul aktif dari dosen.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {missionList.map((mission) => (
                  <MissionCard
                    key={mission.id_modul}
                    tag={
                      mission.isDone
                        ? `BAB ${String(mission.id_modul).padStart(2, "0")} · SELESAI`
                        : mission.status === "locked"
                          ? `BAB ${String(mission.id_modul).padStart(2, "0")} · TERKUNCI`
                          : `BAB ${String(mission.id_modul).padStart(2, "0")} · TERSEDIA`
                    }
                    title={mission.subtitle}
                    description={`${mission.chapterTitle} — ${mission.clientName}`}
                    duration={mission.duration}
                    xpReward={mission.rewardXp}
                    status={mission.status}
                    artEmoji={mission.emoji}
                    artBgGradient={mission.gradient}
                    actionLabel={mission.isDone ? "Tinjau Kembali" : `Mulai Bab ${mission.id_modul}`}
                    onAction={() => {
                      if (mission.status === "locked") return;
                      router.push(`/mahasiswa/modul/${mission.id_modul}`);
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* ================= TAB 3: JURNAL MISI ================= */}
        {activeTab === "quests" && (
          <div className="mx-auto min-h-0 w-full max-w-3xl flex-1 overflow-y-auto p-3 sm:p-5 no-scrollbar animate-fade-in">
            <QuestPanel
              title="Alur Cerita Utama: Syariah Quest"
              subtitle="Ikuti perjalanan Aisyah dari kampus hingga pusat keilmuan — setiap bab membuka lokasi berikutnya"
              objectives={[
                ...questObjectives,
                {
                  id: "q-bonus",
                  title: "Bonus — Raih skor ≥80% di semua bab tanpa sesi remedial",
                  isCompleted: perfectRun,
                  reward: "Badge Master Konsultan",
                },
              ]}
            />

            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { label: "Bab Selesai", value: `${completedCount}/${totalChapters}` },
                { label: "Total XP", value: totalXp.toLocaleString("id-ID") },
                { label: "Koin", value: Number(koin).toLocaleString("id-ID") },
                { label: "Badge", value: String(profile?.modulSelesai ?? 0) },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-purple-500/25 bg-[#181133]/80 p-2.5 text-center"
                >
                  <p className="text-sm font-black tabular-nums text-white sm:text-base">{stat.value}</p>
                  <p className="text-[9px] font-black uppercase tracking-wider text-purple-300/80">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================= BRIEFING CERITA ANTAR BAB ================= */}
        <StoryBriefing
          open={briefingOpen}
          bridge={storyBridge}
          mentorName={mentor ? mentor.name.split(",")[0] : "Ustadz Rayhan"}
          mentorCharacterId={getMentorCharacterId(mentor?.id ?? DEFAULT_MENTOR.id)}
          playerName={profile?.namaMahasiswa ?? "Konsultan"}
          onStartMission={goToNextMission}
          onClose={closeBriefing}
          playSfx={audio.playSfx}
          onOpenArena={() => {
            markBriefingSeen();
            setBriefingOpen(false);
            router.push("/mahasiswa/arena");
          }}
        />

        {isProfileLoading && (
          <p className="pointer-events-none absolute bottom-3 right-3 z-20 rounded-full border border-purple-500/30 bg-[#160f2d]/85 px-3 py-1 text-[11px] font-bold text-purple-300 backdrop-blur-md">
            Memuat profil konsultan...
          </p>
        )}
      </div>
    </div>
  );

  return isExpanded && isPortalReady ? createPortal(mapShell, document.body) : mapShell;
}
