"use client";

import { useState, useEffect, useRef } from "react";
import CreateRoomModal from "@/components/Arena/CreateRoomModal";
import JoinRoomModal from "@/components/Arena/JoinRoomModal";
import ThemeCard from "@/components/Arena/ThemeCard";
import { supabase } from "@/lib/supabase";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useGameAudio } from "@/hooks/useGameAudio";
import { GameHUD } from "@/components/visual-novel";
import { getPlayerLevel } from "@/lib/game/playerLevel";
import { Swords, Trophy } from "lucide-react";

type GameTema = {
  id_game: number;
  nama_game: string;
  deskripsi: string;
  thumbnail_url: string;
};

export default function ArenaKelas() {
  const { profile } = useCurrentUser();
  const audio = useGameAudio({ bgmSrc: "/sounds/bgm-arena.mp3" });
  const levelInfo = getPlayerLevel(profile?.totalXp ?? 0);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [selectedGameId, setSelectedGameId] = useState<number>(0);

  const [papanTema, setPapanTema] = useState<GameTema[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [stats, setStats] = useState({ menang: 0, jebakan: 0, main: 0 });
  const [isStatsLoading, setIsStatsLoading] = useState(true);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!scrollContainerRef.current) return;
    setIsDragging(true);
    setStartX(e.pageX - scrollContainerRef.current.offsetLeft);
    setScrollLeft(scrollContainerRef.current.scrollLeft);
  };

  const handleMouseLeave = () => setIsDragging(false);
  const handleMouseUp = () => setIsDragging(false);

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !scrollContainerRef.current) return;
    e.preventDefault();
    const x = e.pageX - scrollContainerRef.current.offsetLeft;
    const walk = (x - startX) * 1.5;
    scrollContainerRef.current.scrollLeft = scrollLeft - walk;
  };

  useEffect(() => {
    async function fetchGames() {
      const { data, error } = await supabase
        .from("game")
        .select("id_game, nama_game, deskripsi, thumbnail_url")
        .eq("is_aktif", true)
        .order("created_at", { ascending: true });

      if (data && !error) {
        setPapanTema(data as GameTema[]);
      }
      setIsLoading(false);
    }
    fetchGames();
  }, []);

  useEffect(() => {
    async function fetchStats() {
      if (!profile?.idMahasiswa) return;
      setIsStatsLoading(true);

      const { data, error } = await supabase
        .from("mahasiswa")
        .select("arena_menang, arena_jebakan, arena_main")
        .eq("id_mahasiswa", profile.idMahasiswa)
        .single();

      if (data && !error) {
        setStats({
          menang: data.arena_menang || 0,
          jebakan: data.arena_jebakan || 0,
          main: data.arena_main || 0,
        });
      }
      setIsStatsLoading(false);
    }
    fetchStats();
  }, [profile?.idMahasiswa]);

  const scrollToTema = () => {
    document.getElementById("pilihan-tema")?.scrollIntoView({ behavior: "smooth" });
  };

  const handleBukaModalBuatRuang = (id_game: number) => {
    setSelectedGameId(id_game);
    setShowCreateModal(true);
  };

  const statsData = [
    { id: "win", label: "Kemenangan", value: stats.menang, color: "#39C936" },
    { id: "trap", label: "Kena Jebakan", value: stats.jebakan, color: "#EF4444" },
    { id: "play", label: "Total Main", value: stats.main, color: "#3B82F6" },
  ];

  const [hoveredStat, setHoveredStat] = useState<typeof statsData[0] | null>(null);

  const radius = 35;
  const circumference = 2 * Math.PI * radius;
  const totalStats = statsData.reduce((acc, curr) => acc + curr.value, 0);
  let currentOffset = 0;

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col gap-3 lg:overflow-hidden [@media(max-height:520px)]:overflow-visible">
      <div className="relative flex shrink-0 items-center justify-between overflow-hidden rounded-[24px] bg-gradient-to-br from-[#4a3f7a] via-[#3d3466] to-[#2a224d] p-4 shadow-lg shadow-[#3d3466]/25 sm:p-5 lg:px-8 lg:py-5">
        <div className="absolute right-[28%] top-4 h-5 w-5 text-white/40">✨</div>
        <div className="absolute right-[8%] top-6 h-4 w-4 text-[#f2c94c] animate-pulse">✨</div>
        <div className="pointer-events-none absolute -right-10 top-0 opacity-20">
          <svg width="300" height="200" viewBox="0 0 300 200" fill="none">
            <path d="M50 0 C 150 100, 200 50, 300 200" stroke="white" strokeWidth="3" strokeDasharray="6 6" />
            <circle cx="200" cy="80" r="40" stroke="#f2c94c" strokeWidth="2" />
          </svg>
        </div>
        <div className="relative z-10 max-w-xl space-y-3 text-white">
          <h1 className="text-2xl font-black leading-snug tracking-wide sm:text-3xl">
            Halo, {profile?.namaMahasiswa?.split(" ")[0] || "Pemain"}!{" "}
            <span className="font-semibold text-base sm:text-xl text-[#c9c3e6]">
              Siap menantang teman sekelasmu hari ini?
            </span>
          </h1>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={scrollToTema}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2 text-xs sm:text-sm font-bold text-amber-950 transition-all hover:bg-amber-300 hover:shadow-lg hover:shadow-amber-400/20 active:scale-95"
            >
              Buat Ruang Baru
            </button>
            <button
              onClick={() => setShowJoinModal(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-5 py-2 text-xs sm:text-sm font-bold text-white backdrop-blur-md border border-white/15 transition-all hover:bg-white/20 active:scale-95"
            >
              Gabung Ruang
            </button>
          </div>
        </div>
        <div className="pointer-events-none absolute right-8 bottom-[-12px] z-0 hidden h-[115%] items-end opacity-90 sm:flex">
          <img
            src="/images/hero-arenakelas.svg"
            alt="Hero Arena"
            className="h-full w-auto object-contain object-bottom"
          />
        </div>
        <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-3 opacity-20">
          <svg viewBox="0 0 1200 120" preserveAspectRatio="none" className="h-full w-full fill-white">
            <path d="M321.39,56.44c58-10.79,114.16-30.13,172-41.86,82.39-16.72,168.19-17.73,250.45-.39C823.78,31,906.67,72,985.66,92.83c70.05,18.48,146.53,26.09,214.34,3V120H0V95.8C59.71,118.94,130.83,121.3,201,115.8,241.6,112.5,282.6,98.2,321.39,56.44Z" />
          </svg>
        </div>
      </div>
      {/* ============ HUD PEMAIN ARENA ============ */}
      <div className="shrink-0">
        <GameHUD
          totalXp={profile?.totalXp ?? 0}
          koin={profile?.totalPoin ?? 0}
          chapterLabel={`Level ${levelInfo.level}`}
          missionLabel={`${stats.menang} kemenangan · ${stats.main} pertandingan`}
          progress={{
            current: stats.menang,
            total: Math.max(1, stats.main || 1),
          }}
          audio={audio}
        />
      </div>

      <div id="pilihan-tema" className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-3 lg:overflow-hidden [@media(max-height:520px)]:overflow-visible">
        <div className="flex min-h-0 flex-col lg:col-span-2">
          <h3 className="mb-2.5 flex shrink-0 items-center gap-2 text-base sm:text-lg font-black text-white">
            <Swords className="h-4 w-4 text-[#ffc94a]" />
            Pilihan Tema Papan
          </h3>
          <div
            ref={scrollContainerRef}
            onMouseDown={handleMouseDown}
            onMouseLeave={handleMouseLeave}
            onMouseUp={handleMouseUp}
            onMouseMove={handleMouseMove}
            className={`no-scrollbar flex min-h-0 flex-1 select-none items-start gap-4 overflow-x-auto pb-2 ${isDragging ? "cursor-grabbing snap-none" : "cursor-grab snap-x"}`}
          >
            {isLoading ? (
              <p className="text-sm font-bold italic text-purple-300">Memuat tema permainan...</p>
            ) : papanTema.length > 0 ? (
              papanTema.map((papan) => (
                <div key={papan.id_game} className="snap-start pointer-events-auto">
                  <ThemeCard
                    id_game={papan.id_game}
                    nama_game={papan.nama_game}
                    deskripsi={papan.deskripsi}
                    thumbnail_url={papan.thumbnail_url}
                    onBuatRuang={handleBukaModalBuatRuang}
                  />
                </div>
              ))
            ) : (
              <p className="text-sm font-bold italic text-purple-300">Belum ada tema permainan yang aktif.</p>
            )}
          </div>
        </div>
        <div className="flex min-h-0 flex-col">
          <h3 className="mb-2.5 flex shrink-0 items-center gap-2 text-base sm:text-lg font-black text-white">
            <Trophy className="h-4 w-4 text-[#ffc94a]" />
            Statistik Pertempuran
          </h3>
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center rounded-3xl border border-purple-500/30 bg-[#181133]/80 p-4 shadow-[0_10px_25px_rgba(8,4,18,0.45)]">
            {isStatsLoading ? (
              <div className="flex animate-pulse flex-col items-center gap-3">
                <div className="h-32 w-32 rounded-full border-[16px] border-purple-500/15"></div>
                <div className="h-4 w-24 rounded bg-purple-500/20"></div>
              </div>
            ) : (
              <>
                <div className="relative mb-3 flex h-36 w-36 items-center justify-center">
                  <svg className="h-full w-full -rotate-90 transform drop-shadow-md" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r={radius} fill="transparent" stroke="#251c4a" strokeWidth="20" />
                    {totalStats > 0 && statsData.map((stat) => {
                      if (stat.value === 0) return null;
                      const strokeDasharray = `${(stat.value / totalStats) * circumference} ${circumference}`;
                      const strokeDashoffset = -currentOffset;
                      currentOffset += (stat.value / totalStats) * circumference;
                      return (
                        <circle
                          key={stat.id}
                          cx="50"
                          cy="50"
                          r={radius}
                          fill="transparent"
                          stroke={stat.color}
                          strokeWidth="20"
                          strokeDasharray={strokeDasharray}
                          strokeDashoffset={strokeDashoffset}
                          className="cursor-pointer transition-all duration-300 hover:stroke-[24px]"
                          onMouseEnter={() => setHoveredStat(stat)}
                          onMouseLeave={() => setHoveredStat(null)}
                        />
                      );
                    })}
                  </svg>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                    {hoveredStat ? (
                      <>
                        <span className="text-3xl font-black" style={{ color: hoveredStat.color }}>
                          {hoveredStat.value}
                        </span>
                        <span className="px-2 text-[10px] font-black uppercase tracking-wider text-purple-300/80">
                          {hoveredStat.label}
                        </span>
                      </>
                    ) : totalStats === 0 ? (
                      <span className="text-xs font-bold text-purple-400">
                        Belum <br /> Pernah Main
                      </span>
                    ) : (
                      <span className="text-xs font-bold text-purple-400">
                        Arahkan <br /> Mouse
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex w-full flex-wrap justify-center gap-4">
                  {statsData.map((stat) => (
                    <div
                      key={`legend-${stat.id}`}
                      className={`flex items-center gap-1.5 transition-opacity ${stat.value === 0 ? "opacity-40" : "cursor-pointer hover:opacity-80"}`}
                      onMouseEnter={() => stat.value > 0 && setHoveredStat(stat)}
                      onMouseLeave={() => setHoveredStat(null)}
                    >
                      <span className="h-3 w-3 rounded-full shadow-sm" style={{ backgroundColor: stat.color }}></span>
                      <span className="text-xs font-bold text-purple-200/80">{stat.label}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
      {showCreateModal && selectedGameId !== 0 && (
        <CreateRoomModal
          gameId={selectedGameId}
          onClose={() => setShowCreateModal(false)}
        />
      )}
      {showJoinModal && <JoinRoomModal onClose={() => setShowJoinModal(false)} />}
    </div>
  );
}