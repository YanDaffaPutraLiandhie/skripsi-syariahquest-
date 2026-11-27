// app/api/generate-chunks/route.ts
// Dosen memicu: materi modul -> potongan (chunk) -> pemetaan soal ke potongan.
// Pemakaian Gemini kecil: 1 panggilan (chunk -> LO) + 1 panggilan per 25 soal,
// dan hanya sekali per modul (kecuali "ulang": true).
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { siapkanChunkModul, petakanSoalModul } from "@/lib/MateriChunk";

export const maxDuration = 60;

function jsonError(message: string, status: number, detail?: string) {
  return NextResponse.json(
    { success: false, error: message, ...(detail ? { detail } : {}) },
    { status },
  );
}

async function authenticate(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) throw new Error("AUTH_TOKEN_MISSING");

  const token = authHeader.substring(7).trim();
  if (!token) throw new Error("AUTH_TOKEN_MISSING");

  const {
    data: { user },
    error,
  } = await supabaseAdmin.auth.getUser(token);
  if (error || !user) throw new Error("AUTH_INVALID");

  // TODO (disarankan): batasi hanya untuk dosen/admin, mis. cek role user di tabel profil Anda.
  return user;
}

export async function POST(request: NextRequest) {
  try {
    try {
      await authenticate(request);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      if (msg === "AUTH_TOKEN_MISSING") return jsonError("Token login tidak ditemukan.", 401);
      if (msg === "AUTH_INVALID") return jsonError("Sesi login tidak valid. Silakan login kembali.", 401);
      throw e;
    }

    let body: { idModul?: number; ulang?: boolean };
    try {
      body = await request.json();
    } catch {
      return jsonError("Format request tidak valid.", 400);
    }

    const idModul = Number(body.idModul);
    if (!Number.isInteger(idModul) || idModul <= 0) {
      return jsonError("ID modul tidak valid.", 400);
    }
    const ulang = body.ulang === true;

    const chunk = await siapkanChunkModul(idModul, ulang);
    const soal = await petakanSoalModul(idModul, ulang);

    return NextResponse.json({
      success: true,
      idModul,
      jumlahChunk: chunk.jumlahChunk,
      chunkDibuatBaru: chunk.dibuatBaru,
      soalDipetakan: soal.dipetakan,
      soalTanpaPemetaan: soal.tanpaPemetaan,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Terjadi kesalahan pada server.";
    console.error("[generate-chunks] error:", message.substring(0, 500));
    return jsonError("Gagal menyiapkan materi remedial.", 500, message.substring(0, 500));
  }
}
