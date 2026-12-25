"use client";

import { Suspense, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { AlertCircle } from "lucide-react";
import AoSimulationGame from "@/components/visual-novel/AoSimulationGame";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { supabase } from "@/lib/supabase";

type ModulDetail = {
  id_modul: number;
  nama_modul: string;
};

export default function GamePage() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <GamePageContent />
    </Suspense>
  );
}

function GamePageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { profile, isLoading: isUserLoading } = useCurrentUser();
  const [activeModul, setActiveModul] = useState<ModulDetail | null>(null);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const modulIdParam = searchParams.get("modul");

  useEffect(() => {
    let isCancelled = false;

    async function loadModule() {
      if (isUserLoading) return;
      setIsLoadingData(true);
      setErrorMessage(null);

      try {
        const parsedModulId = modulIdParam ? Number(modulIdParam) : NaN;
        let targetModulId = Number.isSafeInteger(parsedModulId) && parsedModulId > 0
          ? parsedModulId
          : null;

        if (!targetModulId) {
          const { data: firstModul, error } = await supabase
            .from("modul")
            .select("id_modul")
            .eq("status", true)
            .order("id_modul", { ascending: true })
            .limit(1)
            .maybeSingle();
          if (error) throw error;
          targetModulId = firstModul?.id_modul ?? 1;
        }

        const resolvedModulId = targetModulId ?? 1;
        const modulRes = await supabase
          .from("modul")
          .select("id_modul, nama_modul")
          .eq("id_modul", resolvedModulId)
          .maybeSingle();
        if (modulRes.error) throw modulRes.error;
        if (isCancelled) return;

        setActiveModul(
          modulRes.data
            ? (modulRes.data as ModulDetail)
            : {
                id_modul: resolvedModulId,
                nama_modul: "Pengantar Akad & Fiqih Muamalah",
              },
        );
      } catch (error) {
        console.error("Gagal memuat simulasi AO:", error);
        if (!isCancelled) {
          setErrorMessage("Terjadi kesalahan saat mempersiapkan simulasi Account Officer.");
        }
      } finally {
        if (!isCancelled) setIsLoadingData(false);
      }
    }

    void loadModule();
    return () => {
      isCancelled = true;
    };
  }, [isUserLoading, profile?.idMahasiswa, modulIdParam]);

  if (isUserLoading || isLoadingData) return <LoadingScreen />;

  if (!profile) {
    return (
      <MessageScreen
        title="Silakan login untuk mengakses permainan."
        action={<Link href="/login" className={actionClass}>Halaman Login</Link>}
      />
    );
  }

  if (errorMessage) {
    return (
      <MessageScreen
        icon={<AlertCircle className="mb-3 h-12 w-12 text-rose-500" aria-hidden="true" />}
        title={errorMessage}
        action={<Link href="/game/map" className={actionClass}>Kembali ke Peta Kota</Link>}
      />
    );
  }

  if (!activeModul) {
    return (
      <MessageScreen
        title="Modul belum tersedia."
        action={<Link href="/game/map" className={actionClass}>Kembali ke Peta Kota</Link>}
      />
    );
  }

  return (
    <AoSimulationGame
      key={`${profile.idMahasiswa ?? profile.authUserId}-${activeModul.id_modul}`}
      moduleName={activeModul.nama_modul}
      totalXp={profile.totalXp || 0}
      mentorAvatarUrl={profile.avatarUrl}
      onSaveScore={async (score) => {
        if (!profile.idMahasiswa) {
          throw new Error("Profil mahasiswa diperlukan untuk menyimpan skor dan XP.");
        }

        // Coba lewat RPC (idempotent, terpusat di database)
        try {
          const { data, error } = await supabase.rpc("submit_attempt_ao_simulation", {
            p_id_mahasiswa: profile.idMahasiswa,
            p_id_modul: activeModul.id_modul,
            p_nilai: score,
          });
          if (error) {
            const errMsg =
              typeof error === "object" && error !== null && "message" in error
                ? String((error as { message?: unknown }).message)
                : JSON.stringify(error);
            throw new Error(errMsg || "Gagal menyimpan skor simulasi AO ke database.");
          }

          const result = Array.isArray(data) ? data[0] : data;
          if (!result) throw new Error("RPC penyimpanan XP simulasi AO tidak mengembalikan hasil.");

          return { xp: Number(result.o_xp), eloDelta: 0 };
        } catch (rpcError) {
          // Fallback: simpan langsung ke tabel jika RPC belum tersedia (mis. migration 005 belum diterapkan)
          const errMsg =
            rpcError instanceof Error
              ? rpcError.message
              : typeof rpcError === "object" && rpcError !== null
                ? JSON.stringify(rpcError)
                : String(rpcError);

          if (!errMsg.includes("riwayat_perolehan_xp") && !errMsg.includes("submit_attempt_ao_simulation")) {
            throw new Error(errMsg);
          }

          // Cari attempt_ke berikutnya untuk idempotensi
          let vAttemptKe = 1;
          try {
            const { data: existing } = await supabase
              .from("riwayat_perolehan_xp")
              .select("attempt_ke")
              .eq("id_mahasiswa", profile.idMahasiswa)
              .eq("sumber_aktivitas", "simulasi_ao")
              .eq("id_referensi", activeModul.id_modul)
              .order("attempt_ke", { ascending: false })
              .limit(1);
            if (existing && existing.length > 0) {
              vAttemptKe = Number(existing[0].attempt_ke) + 1;
            }
          } catch {
            // Tabel mungkin belum ada, abaikan dan gunakan 1
          }

          const vXp = Math.floor(score / 10);

          const { error: insertError } = await supabase
            .from("riwayat_perolehan_xp")
            .insert({
              id_mahasiswa: profile.idMahasiswa,
              sumber_aktivitas: "simulasi_ao",
              id_referensi: activeModul.id_modul,
              attempt_ke: vAttemptKe,
              xp_diperoleh: vXp,
            });

          if (insertError) throw insertError;

          if (vXp > 0) {
            const { data: mhs, error: fetchError } = await supabase
              .from("mahasiswa")
              .select("total_xp")
              .eq("id_mahasiswa", profile.idMahasiswa)
              .single();

            if (fetchError) throw fetchError;

            const currentXp = Number(mhs?.total_xp ?? 0);
            const { error: updateError } = await supabase
              .from("mahasiswa")
              .update({ total_xp: currentXp + vXp })
              .eq("id_mahasiswa", profile.idMahasiswa);

            if (updateError) throw updateError;
          }

          return { xp: vXp, eloDelta: 0 };
        }
      }}
      onExit={() => router.push("/game/map")}
    />
  );
}

const actionClass =
  "rounded-xl bg-indigo-700 px-6 py-3 text-sm font-black text-white shadow-sm transition hover:bg-indigo-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700";

function LoadingScreen() {
  return (
    <div className="flex h-dvh items-center justify-center overflow-hidden bg-slate-100 p-6 text-slate-800">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-700" aria-hidden="true" />
      <span className="ml-3 text-sm font-bold">Menyiapkan simulasi Account Officer…</span>
    </div>
  );
}

function MessageScreen({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action: ReactNode;
}) {
  return (
    <main className="flex h-dvh flex-col items-center justify-center overflow-hidden bg-slate-100 p-6 text-center">
      <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-8 shadow-xl">
        {icon}
        <h1 className="text-xl font-black text-slate-950">{title}</h1>
        {description && <p className="mt-3 text-sm leading-relaxed text-slate-700">{description}</p>}
        <div className="mt-6">{action}</div>
      </div>
    </main>
  );
}
