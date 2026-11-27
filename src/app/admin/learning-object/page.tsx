"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import {
  Brain,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  Save,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Target,
  Users,
  Sparkles,
  TrendingUp,
} from "lucide-react";

type SubTopik = {
  id_sub_topik: number;
  id_modul: number;
  lo_code: string | null;
  judul: string;
  urutan: number | null;
  remedial_text: string | null;
  nama_modul?: string;
};

type LoStats = {
  id_sub_topik: number;
  avg_mastery: number;
  total_mahasiswa: number;
  below_threshold: number;
};

type Modul = {
  id_modul: number;
  nama_modul: string;
};

export default function AdminLearningObjectPage() {
  const [moduls, setModuls] = useState<Modul[]>([]);
  const [selectedModul, setSelectedModul] = useState<number | null>(null);
  const [subTopiks, setSubTopiks] = useState<SubTopik[]>([]);
  const [loStats, setLoStats] = useState<Map<number, LoStats>>(new Map());
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState<number | null>(null);
  const [savedIds, setSavedIds] = useState<Set<number>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [editTexts, setEditTexts] = useState<Record<number, string>>({});
  const [expandedId, setExpandedId] = useState<number | null>(null);

  // Load daftar modul
  useEffect(() => {
    supabase
      .from("modul")
      .select("id_modul, nama_modul")
      .eq("status", true)
      .order("id_modul")
      .then(({ data }) => {
        setModuls(data ?? []);
        if (data && data.length > 0) setSelectedModul(data[0].id_modul);
      });
  }, []);

  // Load sub_topik & statistik saat modul dipilih
  const loadData = useCallback(async (idModul: number) => {
    setIsLoading(true);
    setError(null);
    try {
      const [subRes, statsRes] = await Promise.all([
        supabase
          .from("sub_topik")
          .select("id_sub_topik, id_modul, lo_code, judul, urutan, remedial_text")
          .eq("id_modul", idModul)
          .order("urutan", { ascending: true }),
        supabase
          .from("konsep_mahasiswa")
          .select("id_sub_topik, tingkat_pemahaman, id_mahasiswa")
          .eq("id_modul", idModul),
      ]);

      if (subRes.error) throw subRes.error;
      const rows = (subRes.data ?? []) as SubTopik[];
      setSubTopiks(rows);

      // Set initial edit texts
      const texts: Record<number, string> = {};
      for (const row of rows) {
        texts[row.id_sub_topik] = row.remedial_text ?? "";
      }
      setEditTexts(texts);

      // Hitung statistik per LO
      const rawStats = (statsRes.data ?? []) as Array<{
        id_sub_topik: number;
        tingkat_pemahaman: number;
        id_mahasiswa: number;
      }>;
      const statsMap = new Map<number, LoStats>();
      const grouped = new Map<number, number[]>();
      for (const row of rawStats) {
        const list = grouped.get(row.id_sub_topik) ?? [];
        list.push(row.tingkat_pemahaman);
        grouped.set(row.id_sub_topik, list);
      }
      for (const [id, values] of grouped) {
        const avg = values.reduce((a, b) => a + b, 0) / values.length;
        statsMap.set(id, {
          id_sub_topik: id,
          avg_mastery: avg,
          total_mahasiswa: values.length,
          below_threshold: values.filter((v) => v < 0.8).length,
        });
      }
      setLoStats(statsMap);
    } catch (e) {
      setError("Gagal memuat Learning Object. Periksa koneksi.");
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedModul) loadData(selectedModul);
  }, [selectedModul, loadData]);

  const handleSaveRemedialText = async (idSubTopik: number) => {
    setIsSaving(idSubTopik);
    setError(null);
    try {
      const { error: updateError } = await supabase
        .from("sub_topik")
        .update({ remedial_text: editTexts[idSubTopik] || null })
        .eq("id_sub_topik", idSubTopik);

      if (updateError) throw updateError;
      setSavedIds((prev) => new Set(prev).add(idSubTopik));
      setTimeout(() => setSavedIds((prev) => {
        const next = new Set(prev);
        next.delete(idSubTopik);
        return next;
      }), 2000);
    } catch (e) {
      setError("Gagal menyimpan. Coba lagi.");
      console.error(e);
    } finally {
      setIsSaving(null);
    }
  };

  const masteryColor = (avg: number) => {
    if (avg >= 0.8) return "text-emerald-600 bg-emerald-50 border-emerald-200";
    if (avg >= 0.5) return "text-amber-600 bg-amber-50 border-amber-200";
    return "text-rose-600 bg-rose-50 border-rose-200";
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Brain className="h-6 w-6 text-purple-600" />
              <h1 className="text-2xl font-black text-gray-900">
                Learning Object Manager
              </h1>
            </div>
            <p className="text-sm text-gray-500">
              Kelola sub-topik, remedial text, dan pantau penguasaan mahasiswa per LO
            </p>
          </div>
          {selectedModul && (
            <button
              onClick={() => loadData(selectedModul)}
              className="flex items-center gap-2 rounded-xl border border-purple-200 bg-white px-4 py-2 text-sm font-medium text-purple-700 hover:bg-purple-50 transition"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh Data
            </button>
          )}
        </div>

        {/* Pilih Modul */}
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <label className="block text-sm font-bold text-gray-700 mb-2">
            Pilih Modul
          </label>
          <select
            value={selectedModul ?? ""}
            onChange={(e) => setSelectedModul(Number(e.target.value))}
            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-800 focus:border-purple-400 focus:outline-none focus:ring-2 focus:ring-purple-100"
          >
            {moduls.map((m) => (
              <option key={m.id_modul} value={m.id_modul}>
                Modul {m.id_modul}: {m.nama_modul}
              </option>
            ))}
          </select>
        </div>

        {/* Error */}
        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {/* Loading */}
        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-purple-200 border-t-purple-600" />
            <span className="ml-3 text-sm text-gray-500">Memuat Learning Object...</span>
          </div>
        )}

        {/* Daftar LO */}
        {!isLoading && subTopiks.length === 0 && selectedModul && (
          <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
            <BookOpen className="mx-auto h-10 w-10 text-gray-300 mb-3" />
            <p className="text-gray-500 font-medium">
              Belum ada sub-topik untuk modul ini.
            </p>
            <p className="text-xs text-gray-400 mt-1">
              Gunakan Generate LO untuk membuat Learning Object otomatis dari materi modul.
            </p>
          </div>
        )}

        {!isLoading && subTopiks.length > 0 && (
          <div className="space-y-4">
            {/* Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm text-center">
                <p className="text-2xl font-black text-purple-700">{subTopiks.length}</p>
                <p className="text-xs text-gray-500 mt-1">Total LO</p>
              </div>
              <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm text-center">
                <p className="text-2xl font-black text-emerald-600">
                  {subTopiks.filter((s) => (loStats.get(s.id_sub_topik)?.avg_mastery ?? 0) >= 0.8).length}
                </p>
                <p className="text-xs text-gray-500 mt-1">LO Dikuasai (≥80%)</p>
              </div>
              <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm text-center">
                <p className="text-2xl font-black text-amber-600">
                  {subTopiks.filter((s) => s.remedial_text && s.remedial_text.length > 10).length}
                </p>
                <p className="text-xs text-gray-500 mt-1">LO Ada Remedial Text</p>
              </div>
              <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm text-center">
                <p className="text-2xl font-black text-rose-600">
                  {subTopiks.filter((s) => !s.remedial_text || s.remedial_text.length < 10).length}
                </p>
                <p className="text-xs text-gray-500 mt-1">LO Belum Ada Remedial</p>
              </div>
            </div>

            {/* List LO */}
            {subTopiks.map((sub, idx) => {
              const stats = loStats.get(sub.id_sub_topik);
              const isExpanded = expandedId === sub.id_sub_topik;
              const isSaved = savedIds.has(sub.id_sub_topik);
              const hasRemedial = (editTexts[sub.id_sub_topik] ?? "").length > 10;

              return (
                <div
                  key={sub.id_sub_topik}
                  className="rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden"
                >
                  {/* LO Header */}
                  <div
                    className="flex items-start gap-4 p-5 cursor-pointer hover:bg-gray-50/70 transition"
                    onClick={() => setExpandedId(isExpanded ? null : sub.id_sub_topik)}
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-100 font-black text-purple-700 text-sm">
                      {idx + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        {sub.lo_code && (
                          <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
                            {sub.lo_code}
                          </span>
                        )}
                        {hasRemedial ? (
                          <span className="flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                            <CheckCircle2 className="h-3 w-3" />
                            Remedial Text ✓
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-600">
                            <AlertCircle className="h-3 w-3" />
                            Belum Ada Remedial
                          </span>
                        )}
                      </div>
                      <h3 className="text-base font-bold text-gray-900 leading-snug">{sub.judul}</h3>
                    </div>

                    {/* Stats */}
                    {stats && (
                      <div className={`shrink-0 rounded-xl border px-3 py-1.5 text-center ${masteryColor(stats.avg_mastery)}`}>
                        <p className="text-lg font-black">{Math.round(stats.avg_mastery * 100)}%</p>
                        <p className="text-[10px] font-medium flex items-center gap-1 justify-center">
                          <Users className="h-3 w-3" />
                          {stats.total_mahasiswa} mhs
                        </p>
                      </div>
                    )}
                    {!stats && (
                      <div className="shrink-0 rounded-xl border border-gray-200 px-3 py-1.5 text-center text-gray-400">
                        <p className="text-lg font-black">—</p>
                        <p className="text-[10px]">Belum ada data</p>
                      </div>
                    )}

                    <div className="text-gray-400 shrink-0">
                      {isExpanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                    </div>
                  </div>

                  {/* Expanded — Edit Remedial Text */}
                  {isExpanded && (
                    <div className="border-t border-gray-100 p-5 bg-gray-50/50">
                      {/* Stats detail */}
                      {stats && (
                        <div className="mb-4 grid grid-cols-3 gap-3 rounded-xl border border-gray-200 bg-white p-3">
                          <div className="text-center">
                            <p className="text-lg font-black text-gray-900">{Math.round(stats.avg_mastery * 100)}%</p>
                            <p className="text-[11px] text-gray-500">Rata-rata Penguasaan</p>
                          </div>
                          <div className="text-center border-x border-gray-100">
                            <p className="text-lg font-black text-gray-900">{stats.total_mahasiswa}</p>
                            <p className="text-[11px] text-gray-500">Mahasiswa Aktif</p>
                          </div>
                          <div className="text-center">
                            <p className="text-lg font-black text-rose-600">{stats.below_threshold}</p>
                            <p className="text-[11px] text-gray-500">Di Bawah Target</p>
                          </div>
                        </div>
                      )}

                      {/* Remedial Text Editor */}
                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1.5">
                          <div className="flex items-center gap-1.5">
                            <Target className="h-4 w-4 text-purple-600" />
                            Remedial Text — ditampilkan saat LO ini perlu diperkuat
                          </div>
                        </label>
                        <textarea
                          value={editTexts[sub.id_sub_topik] ?? ""}
                          onChange={(e) =>
                            setEditTexts((prev) => ({
                              ...prev,
                              [sub.id_sub_topik]: e.target.value,
                            }))
                          }
                          rows={6}
                          placeholder={`Tuliskan materi penguatan untuk LO "${sub.judul}". Gunakan subjudul dan poin agar mudah dipelajari.\n\n### Konsep utama\nJelaskan konsep dengan bahasa yang sederhana.\n\n### Poin penting\n• Poin atau ketentuan utama\n• Hal yang perlu dihindari\n\n### Contoh penerapan\nJelaskan contoh yang relevan dengan topik.`}
                          className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-800 focus:border-purple-400 focus:outline-none focus:ring-2 focus:ring-purple-100 resize-y"
                        />
                        <p className="mt-2 text-xs text-gray-500">
                          Materi ditampilkan langsung dari Learning Object tanpa dibuat ulang oleh AI.
                        </p>
                        <div className="mt-2 flex items-center justify-between">
                          <p className="text-xs text-gray-400">
                            {(editTexts[sub.id_sub_topik] ?? "").length} karakter
                          </p>
                          <button
                            onClick={() => handleSaveRemedialText(sub.id_sub_topik)}
                            disabled={isSaving === sub.id_sub_topik}
                            className={`flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-bold transition ${
                              isSaved
                                ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
                                : "bg-purple-600 text-white hover:bg-purple-700 shadow-sm"
                            } disabled:opacity-50`}
                          >
                            {isSaving === sub.id_sub_topik ? (
                              <RefreshCw className="h-4 w-4 animate-spin" />
                            ) : isSaved ? (
                              <CheckCircle2 className="h-4 w-4" />
                            ) : (
                              <Save className="h-4 w-4" />
                            )}
                            {isSaving === sub.id_sub_topik
                              ? "Menyimpan..."
                              : isSaved
                              ? "Tersimpan!"
                              : "Simpan Remedial Text"}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Info Panel */}
        <div className="rounded-2xl border border-purple-100 bg-purple-50 p-5">
          <div className="flex items-start gap-3">
            <Sparkles className="h-5 w-5 text-purple-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-bold text-purple-900 mb-1">Cara Kerja Remedial Text</h4>
              <ul className="space-y-1 text-sm text-purple-800">
                <li>• Saat mahasiswa menjawab salah di Visual Novel, sistem mendeteksi LO (sub-topik) dari soal tersebut.</li>
                <li>• Remedial Text yang Anda isi akan ditampilkan sebagai materi penguatan LO pada halaman remedial.</li>
                <li>• Pastikan setiap LO memiliki remedial text agar mahasiswa dapat mempelajari kembali topik yang belum dikuasai.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

