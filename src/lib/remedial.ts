// lib/remedial.ts  (menggantikan versi lama)
// Remedial dipilih berdasarkan SUB-TOPIK yang lemah pada attempt gagal terakhir.
// Data lama (remedial yang terikat id_soal) tetap didukung.
//
// CATATAN: fungsi di sini MELEMPAR error jika query gagal (tidak lagi diam-diam
// menganggap mahasiswa "belum mengerjakan"). Pemanggil harus memakai try/catch.
import { supabase } from "@/lib/supabase";
import {
  getSubTopikModul,
  hitungPerSubTopik,
  subTopikLemah,
  type HasilSubTopik,
} from "@/lib/subTopik";
import {
  getMateriRemedialDariSoalSalah,
  type MateriRemedialLO,
} from "@/lib/remedialChunk";

/** Standar lulus modul jika kolom parameter_nilai kosong. */
export const DEFAULT_PASS_SCORE = 80;

export type RemedialItem = {
  id_remedial: number;
  id_soal: number | null;
  id_sub_topik: number | null;
  judul: string;
  tipe: "teks" | "video" | "dokumen";
  konten: string;
  urutan: number;
  selesai: boolean;
};

export type ModulStatus =
  | "belum"     // belum pernah mengerjakan kuis
  | "lulus"     // nilai terbaik >= standar -> modul selesai, modul berikutnya terbuka
  | "remedial"  // gagal, wajib selesaikan remedial, tombol retake terkunci
  | "retake";   // gagal, remedial beres, retake aktif

export type ModulState = {
  status: ModulStatus;
  passScore: number;
  bestScore: number;
  attemptCount: number;
  lastAttemptKe: number;
  remedial: RemedialItem[];
  subTopikLemah: HasilSubTopik[]; // sub-topik yang perlu diperkuat (attempt terakhir)
  materiRemedial: MateriRemedialLO[]; // potongan materi dosen sesuai SOAL yang salah, per LO
  canRetake: boolean;             // true jika status "belum" / "lulus" / "retake"
  nextLocked: boolean;            // true jika modul lanjutan harus terkunci
};

export async function getModulState(
  idMahasiswa: number,
  idModul: number,
): Promise<ModulState> {
  const { data: modul, error: modulError } = await supabase
    .from("modul")
    .select("parameter_nilai")
    .eq("id_modul", idModul)
    .maybeSingle();
  if (modulError) throw modulError;
  const passScore = Number(modul?.parameter_nilai ?? DEFAULT_PASS_SCORE);

  const { data: attempts, error: attemptError } = await supabase
    .from("attempt_kuis_modul")
    .select("attempt_ke, nilai")
    .eq("id_mahasiswa", idMahasiswa)
    .eq("id_modul", idModul)
    .order("attempt_ke", { ascending: true });
  if (attemptError) throw attemptError;

  const list = attempts ?? [];
  const base = {
    passScore,
    attemptCount: list.length,
    lastAttemptKe: list.length ? list[list.length - 1].attempt_ke : 0,
    remedial: [] as RemedialItem[],
    subTopikLemah: [] as HasilSubTopik[],
    materiRemedial: [] as MateriRemedialLO[],
  };

  if (list.length === 0) {
    return { ...base, status: "belum", bestScore: 0, canRetake: true, nextLocked: true };
  }

  // Aturan NILAI TERTINGGI
  const bestScore = Math.max(...list.map((a) => Number(a.nilai)));
  if (bestScore >= passScore) {
    return { ...base, status: "lulus", bestScore, canRetake: true, nextLocked: false };
  }

  // ---- Gagal: tentukan materi remedial dari sub-topik yang lemah ----
  const { data: riwayat, error: riwayatError } = await supabase
    .from("riwayat_jawaban_kuis")
    .select("id_soal, is_benar")
    .eq("id_mahasiswa", idMahasiswa)
    .eq("id_modul", idModul);
  if (riwayatError) throw riwayatError;

  const jawabanTerakhir = riwayat ?? [];
  const idSoalList = jawabanTerakhir.map((r) => r.id_soal as number);

  const soalKeSubTopik = new Map<number, number | null>();
  if (idSoalList.length > 0) {
    const { data: soalRows, error: soalError } = await supabase
      .from("soal")
      .select("id_soal, id_sub_topik")
      .in("id_soal", idSoalList);
    if (soalError) throw soalError;
    for (const s of soalRows ?? []) {
      soalKeSubTopik.set(s.id_soal as number, (s.id_sub_topik as number | null) ?? null);
    }
  }

  const daftarSubTopik = await getSubTopikModul(idModul);
  const hasilSubTopik = hitungPerSubTopik(
    jawabanTerakhir.map((r) => ({
      id_sub_topik: soalKeSubTopik.get(r.id_soal as number) ?? null,
      is_benar: Boolean(r.is_benar),
    })),
    daftarSubTopik,
  );
  const { data: konsep, error: konsepError } = await supabase
    .from("konsep_mahasiswa")
    .select("id_sub_topik, tingkat_pemahaman, total_jawaban, total_benar")
    .eq("id_mahasiswa", idMahasiswa)
    .eq("id_modul", idModul);
  if (konsepError) throw konsepError;

  const latestBySubTopik = new Map(
    hasilSubTopik.map((hasil) => [hasil.id_sub_topik, hasil]),
  );
  const conceptBySubTopik = new Map(
    (konsep ?? []).map((row) => [Number(row.id_sub_topik), row]),
  );
  const hasilDenganMastery = daftarSubTopik.map((subTopik) => {
    const latest = latestBySubTopik.get(subTopik.id_sub_topik);
    const concept = conceptBySubTopik.get(subTopik.id_sub_topik);
    return {
      id_sub_topik: subTopik.id_sub_topik,
      judul: subTopik.judul,
      loCode: subTopik.lo_code ?? null,
      keywords: subTopik.keywords ?? null,
      benar: latest?.benar ?? Number(concept?.total_benar ?? 0),
      total: latest?.total ?? Number(concept?.total_jawaban ?? 0),
      masteryProbability:
        concept === undefined ? undefined : Number(concept.tingkat_pemahaman),
      remedialText: subTopik.remedial_text ?? null,
    };
  });
  const lemah = subTopikLemah(hasilDenganMastery, passScore);
  const lemahIds = new Set(lemah.map((l) => l.id_sub_topik));
  const soalSalah = new Set(
    jawabanTerakhir.filter((r) => !r.is_benar).map((r) => r.id_soal as number),
  );

  // Materi remedial dari potongan materi dosen, berdasarkan soal yang salah.
  // Tidak boleh menggagalkan seluruh state: jika tabel/pemetaan belum ada, tampilan memakai cadangan.
  let materiRemedial: MateriRemedialLO[] = [];
  try {
    materiRemedial = await getMateriRemedialDariSoalSalah(
      Array.from(soalSalah as Set<number>),
      daftarSubTopik,
    );
  } catch (err) {
    console.warn("Materi remedial per soal belum tersedia:", err);
  }

  const { data: semua, error: remedialError } = await supabase
    .from("modul_remedial")
    .select("id_remedial, id_soal, id_sub_topik, judul, tipe, konten, urutan, id_mahasiswa")
    .eq("id_modul", idModul)
    .order("urutan", { ascending: true });
  if (remedialError) throw remedialError;

  // Remedial hanya menggunakan materi resmi yang dibagikan untuk modul.
  const all = (semua ?? []).filter((r: any) => {
    return r.id_mahasiswa === null || r.id_mahasiswa === undefined;
  });

  let relevan = all.filter((r) => {
    const umum = r.id_sub_topik === null && r.id_soal === null;
    const cocokSubTopik = r.id_sub_topik !== null && lemahIds.has(r.id_sub_topik);
    const cocokSoal = r.id_soal !== null && soalSalah.has(r.id_soal); // data lama
    return umum || cocokSubTopik || cocokSoal;
  });
  if (relevan.length === 0) relevan = all; // fallback: tampilkan semua materi resmi pada modul

  const { data: done, error: doneError } = await supabase
    .from("remedial_selesai")
    .select("id_remedial")
    .eq("id_mahasiswa", idMahasiswa)
    .eq("id_modul", idModul)
    .eq("after_attempt_ke", base.lastAttemptKe);
  if (doneError) throw doneError;
  const doneSet = new Set((done ?? []).map((d) => d.id_remedial as number));

  const { data: completedAttempt, error: completionError } = await supabase
    .from("remedial_attempt_completion")
    .select("id_mahasiswa")
    .eq("id_mahasiswa", idMahasiswa)
    .eq("id_modul", idModul)
    .eq("after_attempt_ke", base.lastAttemptKe)
    .maybeSingle();
  if (completionError) throw completionError;

  const remedial: RemedialItem[] = relevan.map((r) => ({
    ...(r as Omit<RemedialItem, "selesai">),
    selesai: doneSet.has(r.id_remedial),
  }));

  const canRetake =
    Boolean(completedAttempt) ||
    (remedial.length > 0 && remedial.every((item) => item.selesai));

  return {
    ...base,
    remedial,
    subTopikLemah: lemah,
    materiRemedial,
    status: canRetake ? "retake" : "remedial",
    bestScore,
    canRetake,
    nextLocked: true,
  };
}

/** Snapshot jawaban terakhir kuis (atomik via RPC atau direct fallback) */
export async function simpanRiwayatJawaban(
  idMahasiswa: number,
  idModul: number,
  rows: Array<{ id_soal: number; id_jawaban: number | null; is_benar: boolean }>
) {
  try {
    const { error: rpcError } = await supabase.rpc("simpan_riwayat_jawaban", {
      p_id_mahasiswa: idMahasiswa,
      p_id_modul: idModul,
      p_rows: rows,
    });
    if (!rpcError) return;
  } catch {
    // Fallback direct table
  }

  // Fallback direct table operation
  await supabase
    .from("riwayat_jawaban_kuis")
    .delete()
    .eq("id_mahasiswa", idMahasiswa)
    .eq("id_modul", idModul);

  if (rows.length > 0) {
    await supabase.from("riwayat_jawaban_kuis").insert(
      rows.map((r) => ({
        id_mahasiswa: idMahasiswa,
        id_modul: idModul,
        id_soal: r.id_soal,
        id_jawaban: r.id_jawaban,
        is_benar: r.is_benar,
      }))
    );
  }
}

/** Panggil sekali saat kuis modul selesai dinilai. Dilengkapi fallback direct table & pencegahan XP ganda */
export async function submitAttemptModul(
  idMahasiswa: number,
  idModul: number,
  nilai: number,
) {
  // 1. Coba eksekusi lewat RPC Supabase terlebih dahulu
  try {
    const { data, error } = await supabase.rpc("submit_attempt_modul", {
      p_id_mahasiswa: idMahasiswa,
      p_id_modul: idModul,
      p_nilai: nilai,
    });

    if (!error && data) {
      const row = Array.isArray(data) ? data[0] : data;
      if (row) {
        return {
          attemptKe: Number(row.o_attempt_ke),
          lulus: Boolean(row.o_lulus),
          nilaiTerbaik: Number(row.o_nilai_terbaik),
          xpDidapat: Number(row.o_xp ?? 0),
          eloSesudah: Number(row.o_elo ?? 1000),
          eloDelta: Number(row.o_elo_delta ?? 0),
        };
      }
    }
  } catch (rpcErr) {
    console.warn("RPC submit_attempt_modul tidak tersedia atau gagal, menggunakan fallback direct:", rpcErr);
  }

  // 2. Fallback Direct: Eksekusi langsung ke tabel dengan idempotensi
  const [{ data: modulData }, { data: mhsData }, { data: attemptsData }] = await Promise.all([
    supabase.from("modul").select("parameter_nilai, id_level").eq("id_modul", idModul).maybeSingle(),
    supabase.from("mahasiswa").select("total_xp, elo").eq("id_mahasiswa", idMahasiswa).maybeSingle(),
    supabase.from("attempt_kuis_modul").select("attempt_ke, nilai").eq("id_mahasiswa", idMahasiswa).eq("id_modul", idModul),
  ]);

  const passScore = Number(modulData?.parameter_nilai ?? DEFAULT_PASS_SCORE);
  const idLevel = Number(modulData?.id_level ?? 1);
  const currXp = Number(mhsData?.total_xp ?? 0);
  const currElo = Number(mhsData?.elo ?? 1000);

  const prevAttempts = attemptsData ?? [];
  const attemptKe = prevAttempts.length + 1;
  const sudahPernahLulus = prevAttempts.some((a) => Number(a.nilai) >= passScore);
  const lulusSekarang = nilai >= passScore;

  // Reward XP sesuai id_level modul
  let baseModulXp = 30;
  let difficulty = 1000;
  if (idLevel === 1) {
    baseModulXp = 20;
    difficulty = 950;
  } else if (idLevel === 2) {
    baseModulXp = 50;
    difficulty = 1100;
  } else if (idLevel === 3) {
    baseModulXp = 100;
    difficulty = 1250;
  }

  let xpDidapat = 0;
  if (lulusSekarang) {
    xpDidapat = sudahPernahLulus ? Math.floor(baseModulXp * 0.5) : baseModulXp;
  }

  // Hitung Elo
  const eloK = 32;
  const expected = 1 / (1 + Math.pow(10, (difficulty - currElo) / 400));
  const eloDelta = lulusSekarang
    ? Math.max(1, Math.round(eloK * (1 - expected)))
    : -Math.max(1, Math.round(eloK * expected));
  const eloSesudah = Math.max(100, currElo + eloDelta);

  // Simpan attempt
  await supabase.from("attempt_kuis_modul").insert({
    id_mahasiswa: idMahasiswa,
    id_modul: idModul,
    attempt_ke: attemptKe,
    nilai,
  });

  const bestScore = Math.max(nilai, ...prevAttempts.map((a) => Number(a.nilai)));

  // Update progress modul
  const { data: existingProg } = await supabase
    .from("progress_modul")
    .select("nilai, selesai")
    .eq("id_mahasiswa", idMahasiswa)
    .eq("id_modul", idModul)
    .maybeSingle();

  if (!existingProg) {
    await supabase.from("progress_modul").insert({
      id_mahasiswa: idMahasiswa,
      id_modul: idModul,
      nilai: bestScore,
      selesai: bestScore >= passScore,
      kuis_dicoba: true,
      materi_dilihat: true,
    });
  } else {
    await supabase
      .from("progress_modul")
      .update({
        nilai: Math.max(Number(existingProg.nilai || 0), bestScore),
        selesai: Math.max(Number(existingProg.nilai || 0), bestScore) >= passScore,
        kuis_dicoba: true,
      })
      .eq("id_mahasiswa", idMahasiswa)
      .eq("id_modul", idModul);
  }

  // Pencegahan XP Ganda: Cek apakah riwayat perolehan XP untuk attempt ini sudah pernah dicatat
  if (xpDidapat > 0) {
    try {
      const { data: existingXpLog } = await supabase
        .from("riwayat_perolehan_xp")
        .select("id_perolehan_xp")
        .eq("id_mahasiswa", idMahasiswa)
        .eq("sumber_aktivitas", "kuis_modul")
        .eq("id_referensi", idModul)
        .eq("attempt_ke", attemptKe)
        .maybeSingle();

      if (!existingXpLog) {
        // Catat ke log XP
        await supabase.from("riwayat_perolehan_xp").insert({
          id_mahasiswa: idMahasiswa,
          sumber_aktivitas: "kuis_modul",
          id_referensi: idModul,
          attempt_ke: attemptKe,
          xp_diperoleh: xpDidapat,
        });

        // Tambahkan XP & update Elo ke mahasiswa
        await supabase
          .from("mahasiswa")
          .update({
            total_xp: currXp + xpDidapat,
            elo: eloSesudah,
          })
          .eq("id_mahasiswa", idMahasiswa);
      }
    } catch {
      // Jika tabel riwayat_perolehan_xp belum dibuat, update langsung
      await supabase
        .from("mahasiswa")
        .update({
          total_xp: currXp + xpDidapat,
          elo: eloSesudah,
        })
        .eq("id_mahasiswa", idMahasiswa);
    }
  } else {
    // Hanya perbarui Elo jika tidak dapat XP
    await supabase
      .from("mahasiswa")
      .update({ elo: eloSesudah })
      .eq("id_mahasiswa", idMahasiswa);
  }

  return {
    attemptKe,
    lulus: lulusSekarang,
    nilaiTerbaik: bestScore,
    xpDidapat,
    eloSesudah,
    eloDelta,
  };
}

/** Tandai satu materi remedial selesai untuk attempt gagal terakhir. */
export async function markRemedialDone(
  idMahasiswa: number,
  idModul: number,
  idRemedial: number,
  afterAttemptKe: number,
) {
  const { error } = await supabase.from("remedial_selesai").upsert(
    {
      id_mahasiswa: idMahasiswa,
      id_modul: idModul,
      id_remedial: idRemedial,
      after_attempt_ke: afterAttemptKe,
    },
    { onConflict: "id_mahasiswa,id_remedial,after_attempt_ke" },
  );
  if (error) throw error;
}

/** Simpan konfirmasi akhir remedial untuk percobaan kuis yang gagal. */
export async function markRemedialAttemptDone(
  idMahasiswa: number,
  idModul: number,
  afterAttemptKe: number,
) {
  const { error } = await supabase.from("remedial_attempt_completion").upsert(
    {
      id_mahasiswa: idMahasiswa,
      id_modul: idModul,
      after_attempt_ke: afterAttemptKe,
    },
    { onConflict: "id_mahasiswa,id_modul,after_attempt_ke" },
  );
  if (error) throw error;
}

// ---------------------------------------------------------------------
// Versi ringan untuk DAFTAR modul: 1 query untuk semua modul (bukan 1 per kartu)
// ---------------------------------------------------------------------
export type ModulBadgeInfo = {
  status: "belum" | "lulus" | "gagal";
  best: number;
  attempts: number;
};

export async function getStatusBatch(
  idMahasiswa: number,
  modulList: { id_modul: number; parameter_nilai: number | null }[],
): Promise<Record<number, ModulBadgeInfo>> {
  const { data, error } = await supabase
    .from("attempt_kuis_modul")
    .select("id_modul, nilai")
    .eq("id_mahasiswa", idMahasiswa);
  if (error) throw error;

  const byModul = new Map<number, number[]>();
  for (const r of data ?? []) {
    const arr = byModul.get(r.id_modul) ?? [];
    arr.push(Number(r.nilai));
    byModul.set(r.id_modul, arr);
  }

  const out: Record<number, ModulBadgeInfo> = {};
  for (const m of modulList) {
    const scores = byModul.get(m.id_modul) ?? [];
    const best = scores.length ? Math.max(...scores) : 0;
    const pass = Number(m.parameter_nilai ?? DEFAULT_PASS_SCORE);
    out[m.id_modul] = {
      attempts: scores.length,
      best,
      status: scores.length === 0 ? "belum" : best >= pass ? "lulus" : "gagal",
    };
  }
  return out;
}