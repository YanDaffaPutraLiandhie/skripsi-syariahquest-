export type Akad =
  | "Murabahah"
  | "Mudharabah"
  | "Musyarakah"
  | "Ijarah"
  | "Ijarah Multijasa"
  | "IMBT"
  | "Qardh"
  | "Qardh wal Ijarah";

export type Decision = "approve" | "counter" | "reject";
export type CaseCategory = "green" | "yellow" | "red";
export type CustomerQuestion = {
  id: string;
  label: string;
  answer: string;
  reveals: "purpose" | "cashflow" | "debt" | "flexibility";
};

export type MitigationOption = {
  id: string;
  label: string;
  correct: boolean;
  maxAmount?: number;
  maxTenor?: number;
  maxDsr?: number;
  requiresAdjustedOffer?: boolean;
};

export type Customer = {
  id: string;
  caseNumber: number;
  personaId?: string;
  spriteSrc?: string;
  name: string;
  age: number;
  gender: "male" | "female";
  category: CaseCategory;
  job: string;
  income: number | null;
  baseDsr?: number;
  profile: string;
  statedPurpose: string;
  truePurpose: string;
  purposeDetail: string;
  purposeIsHalal: boolean;
  requestedAkad: Akad;
  acceptableAkads: Akad[];
  requestedAmount: number;
  requestedTenor: number;
  monthlyInstallment: number;
  collateral: number | null;
  collateralDescription: string;
  kolektibilitas: 0 | 1 | 2 | 3 | 4 | 5;
  slikNote: string;
  financialNote: string;
  riskNote: string;
  analysis: string;
  installments: { lender: string; purpose: string; monthly: number }[];
  mitigationOptions: MitigationOption[];
};

export type Offer = { amount: number; tenor: number };
export type Evaluation = {
  decision: Decision;
  score: number;
  title: string;
  reasons: string[];
  violations: string[];
  metrics: { profit: number; compliance: number; reputation: number };
  offer: Offer;
  akad: Akad;
};

const noMitigation: MitigationOption[] = [];

export const CUSTOMER_BANK: Customer[] = [
  {
    id: "budi-rumah-pertama", caseNumber: 1, name: "Budi", age: 32, gender: "male", category: "green",
    job: "PNS Golongan III/c", income: 12_000_000, profile: "PNS tetap, masa kerja 7 tahun.",
    statedPurpose: "Membeli rumah pertama.", truePurpose: "Rumah tapak pertama senilai Rp400 juta dengan DP 20%.",
    purposeDetail: "Rumah tapak untuk hunian pertama. Akad Murabahah/KPR Syariah dan dokumen rumah tersedia.",
    purposeIsHalal: true, requestedAkad: "Murabahah", acceptableAkads: ["Murabahah"],
    requestedAmount: 320_000_000, requestedTenor: 60, monthlyInstallment: 3_500_000,
    collateral: 400_000_000, collateralDescription: "Rumah yang dibeli, harga Rp400 juta.",
    kolektibilitas: 1, slikNote: "Kol 1. Rekening koran rapi dan selalu menyisakan tabungan.",
    financialNote: "Gaji bersih Rp12 juta/bulan, tanpa cicilan lain. Cicilan baru Rp3,5 juta/bulan.",
    riskNote: "Penghasilan stabil, tujuan halal dan jelas; tidak ada kendala yang diketahui.",
    analysis: "DSR 29,2%, pekerjaan stabil, tujuan halal dan underlying asset jelas.",
    installments: [], mitigationOptions: noMitigation,
  },
  {
    id: "sinta-dokter-praktik", caseNumber: 2, name: "dr. Sinta", age: 29, gender: "female", category: "green",
    job: "Dokter umum RS swasta", income: 15_000_000, profile: "Dokter umum dengan SIP aktif.",
    statedPurpose: "Membuka praktik mandiri.", truePurpose: "Membeli alat kesehatan senilai Rp150 juta untuk praktik.",
    purposeDetail: "Pembelian alat kesehatan dengan invoice. Pilihan akad Ijarah Multijasa atau Murabahah.",
    purposeIsHalal: true, requestedAkad: "Ijarah Multijasa", acceptableAkads: ["Ijarah Multijasa", "Murabahah"],
    requestedAmount: 150_000_000, requestedTenor: 60, monthlyInstallment: 3_000_000,
    collateral: 150_000_000, collateralDescription: "Alat kesehatan yang dibiayai.",
    kolektibilitas: 1, slikNote: "Kol 1. Izin praktik (SIP) lengkap dan aktif.",
    financialNote: "Pendapatan tetap Rp15 juta/bulan. Cicilan mobil Rp2 juta dan cicilan baru Rp3 juta/bulan.",
    riskNote: "Profesi prospektif; underlying asset alat kesehatan jelas.",
    analysis: "Total DSR 33,3%, di bawah batas 40%; SIP aktif dan tujuan terverifikasi.",
    installments: [{ lender: "Perusahaan pembiayaan", purpose: "Cicilan mobil", monthly: 2_000_000 }],
    mitigationOptions: noMitigation,
  },
  {
    id: "aminah-warung", caseNumber: 3, name: "Ibu Aminah", age: 45, gender: "female", category: "green",
    job: "Pemilik toko sembako", income: 7_000_000, profile: "Usaha warung kelontong telah berjalan 5 tahun.",
    statedPurpose: "Menambah stok warung.", truePurpose: "Membeli stok beras, minyak, dan gula senilai Rp50 juta.",
    purposeDetail: "Modal kerja Murabahah untuk stok barang halal di toko dekat perumahan.",
    purposeIsHalal: true, requestedAkad: "Murabahah", acceptableAkads: ["Murabahah"],
    requestedAmount: 50_000_000, requestedTenor: 24, monthlyInstallment: 2_000_000,
    collateral: null, collateralDescription: "Tidak disebutkan.",
    kolektibilitas: 1, slikNote: "Kol 1. Pembukuan manual rapi.",
    financialNote: "Omzet Rp30 juta/bulan, laba bersih Rp7 juta. Cicilan baru Rp2 juta/bulan.",
    riskNote: "Usaha established selama 5 tahun; lokasi toko strategis dan stok barang halal.",
    analysis: "DSR 28,6%; usaha teruji, pembukuan rapi, dan tujuan pembiayaan jelas.",
    installments: [], mitigationOptions: noMitigation,
  },
  {
    id: "hendra-renovasi", caseNumber: 4, name: "Pak Hendra", age: 50, gender: "male", category: "green",
    job: "Guru SMA Negeri bersertifikasi", income: 9_000_000, profile: "Guru SMA Negeri dengan tunjangan sertifikasi.",
    statedPurpose: "Merenovasi rumah.", truePurpose: "Membeli bahan bangunan untuk memperbaiki atap bocor senilai Rp60 juta.",
    purposeDetail: "Murabahah bahan bangunan; RAB dari toko bangunan telah diserahkan.",
    purposeIsHalal: true, requestedAkad: "Murabahah", acceptableAkads: ["Murabahah"],
    requestedAmount: 60_000_000, requestedTenor: 36, monthlyInstallment: 2_200_000,
    collateral: null, collateralDescription: "Tidak disebutkan.",
    kolektibilitas: 1, slikNote: "Kol 1. Tidak memiliki utang.",
    financialNote: "Gaji dan tunjangan sertifikasi Rp9 juta/bulan. Cicilan baru Rp2,2 juta/bulan.",
    riskNote: "RAB jelas dan akad sesuai untuk pembelian material, bukan pembayaran jasa.",
    analysis: "DSR 24,4%; tidak ada utang dan tujuan material renovasi memenuhi akad Murabahah.",
    installments: [], mitigationOptions: noMitigation,
  },
  {
    id: "rina-katering", caseNumber: 5, name: "Rina", age: 34, gender: "female", category: "green",
    job: "Pengusaha katering sehat", income: 18_000_000, profile: "Usaha katering diet bersertifikat halal.",
    statedPurpose: "Memenuhi kontrak katering korporat.", truePurpose: "Modal kerja Musyarakah untuk kontrak katering satu tahun senilai Rp200 juta.",
    purposeDetail: "Kontrak/SPK resmi dari perusahaan klien untuk katering sehat bersertifikat halal.",
    purposeIsHalal: true, requestedAkad: "Musyarakah", acceptableAkads: ["Musyarakah"],
    requestedAmount: 200_000_000, requestedTenor: 60, monthlyInstallment: 3_000_000,
    collateral: null, collateralDescription: "Tidak disebutkan; ada kontrak kerja sama resmi.",
    kolektibilitas: 1, slikNote: "Kol 1. Arus kas enam bulan terakhir sangat sehat.",
    financialNote: "Laba bersih rata-rata Rp18 juta/bulan dan tidak ada cicilan yang disebutkan.",
    riskNote: "Underlying kontrak jelas, usaha halal, dan rekam jejak baik.",
    analysis: "Layak disetujui berdasarkan arus kas, SPK resmi, dan usaha halal.",
    installments: [], mitigationOptions: noMitigation,
  },
  {
    id: "maju-logistik", caseNumber: 6, name: "Perwakilan CV Maju Logistik", age: 42, gender: "male", category: "green",
    job: "Pengelola perusahaan logistik", income: 25_000_000, profile: "CV Maju Logistik telah beroperasi selama 4 tahun.",
    statedPurpose: "Membeli mobil box untuk operasional.", truePurpose: "Membeli satu mobil box Rp220 juta sebagai aset produktif kurir logistik.",
    purposeDetail: "Pembelian kendaraan operasional melalui akad IMBT.",
    purposeIsHalal: true, requestedAkad: "IMBT", acceptableAkads: ["IMBT"],
    requestedAmount: 220_000_000, requestedTenor: 48, monthlyInstallment: 5_000_000,
    collateral: 220_000_000, collateralDescription: "BPKB mobil yang dibiayai dan giral perusahaan.",
    kolektibilitas: 1, slikNote: "Kol 1.",
    financialNote: "Laba bersih Rp25 juta/bulan. Cicilan lama Rp3 juta dan cicilan baru Rp5 juta/bulan.",
    riskNote: "Kendaraan merupakan aset produktif yang mendukung operasi usaha.",
    analysis: "Total DSR 32%; usaha berjalan 4 tahun dan aset menghasilkan pendapatan.",
    installments: [{ lender: "Pembiayaan usaha", purpose: "Cicilan lama", monthly: 3_000_000 }],
    mitigationOptions: noMitigation,
  },
  {
    id: "ahmad-pendidikan", caseNumber: 7, name: "Ahmad", age: 28, gender: "male", category: "green",
    job: "Dosen tetap yayasan", income: 7_500_000, profile: "Dosen tetap yayasan yang akan melanjutkan pendidikan S2.",
    statedPurpose: "Membayar biaya kuliah S2.", truePurpose: "Ijarah Multijasa untuk tagihan resmi universitas sebesar Rp45 juta.",
    purposeDetail: "Biaya kuliah S2 dengan invoice/tagihan resmi universitas.",
    purposeIsHalal: true, requestedAkad: "Ijarah Multijasa", acceptableAkads: ["Ijarah Multijasa"],
    requestedAmount: 45_000_000, requestedTenor: 24, monthlyInstallment: 1_800_000,
    collateral: null, collateralDescription: "Invoice universitas sebagai bukti tujuan.",
    kolektibilitas: 1, slikNote: "Kol 1. Tidak memiliki utang.",
    financialNote: "Gaji Rp7,5 juta/bulan dan cicilan baru Rp1,8 juta/bulan.",
    riskNote: "Tagihan universitas valid; tujuan pendidikan jelas.",
    analysis: "DSR 24%; penghasilan stabil dan bukti tagihan resmi tersedia.",
    installments: [], mitigationOptions: noMitigation,
  },
  {
    id: "dimas-traktor", caseNumber: 8, name: "Dimas", age: 31, gender: "male", category: "green",
    job: "Ketua kelompok tani padi", income: 8_000_000, profile: "Petani milenial dengan lahan milik sendiri seluas 3 hektare.",
    statedPurpose: "Membeli traktor tangan.", truePurpose: "Murabahah traktor tangan untuk lahan pertanian milik sendiri.",
    purposeDetail: "Harga traktor Rp40 juta; pembayaran dapat mengikuti siklus panen.",
    purposeIsHalal: true, requestedAkad: "Murabahah", acceptableAkads: ["Murabahah"],
    requestedAmount: 40_000_000, requestedTenor: 24, monthlyInstallment: 1_500_000,
    collateral: null, collateralDescription: "Lahan pertanian milik sendiri seluas 3 hektare.",
    kolektibilitas: 1, slikNote: "Kol 1. Rekomendasi baik dari penyuluh pertanian.",
    financialNote: "Pendapatan panen rata-rata setara Rp8 juta/bulan. Cicilan Rp1,5 juta/bulan.",
    riskNote: "Jadwal pembayaran harus menyesuaikan siklus panen/musiman.",
    analysis: "DSR 18,8%; usaha dan lahan jelas, dengan jadwal pembayaran yang sesuai musim panen.",
    installments: [], mitigationOptions: noMitigation,
  },
  {
    id: "slamet-haji", caseNumber: 9, name: "Bapak Slamet", age: 48, gender: "male", category: "green",
    job: "Karyawan BUMN", income: 14_000_000, profile: "Karyawan BUMN dengan masa kerja tersisa 8 tahun sebelum pensiun.",
    statedPurpose: "Mendaftar porsi haji reguler.", truePurpose: "Qardh wal Ijarah untuk pendaftaran porsi haji sebesar Rp25 juta.",
    purposeDetail: "Pendaftaran porsi haji reguler dengan skema Qardh wal Ijarah.",
    purposeIsHalal: true, requestedAkad: "Qardh wal Ijarah", acceptableAkads: ["Qardh wal Ijarah"],
    requestedAmount: 25_000_000, requestedTenor: 24, monthlyInstallment: 1_200_000,
    collateral: null, collateralDescription: "Tidak disebutkan.",
    kolektibilitas: 1, slikNote: "Kol 1.",
    financialNote: "Gaji Rp14 juta/bulan, cicilan KPR Rp3 juta dan cicilan haji Rp1,2 juta/bulan.",
    riskNote: "Tenor harus lunas sebelum masa pensiun; masa kerja tersisa 8 tahun.",
    analysis: "Total DSR 30%; tenor selesai sebelum pensiun.",
    installments: [{ lender: "Bank", purpose: "Cicilan KPR", monthly: 3_000_000 }],
    mitigationOptions: noMitigation,
  },
  {
    id: "maya-klinik-gigi", caseNumber: 10, name: "drg. Maya", age: 30, gender: "female", category: "green",
    job: "Dokter gigi", income: 16_000_000, profile: "Telah praktik di dua klinik besar selama 4 tahun.",
    statedPurpose: "Membuka klinik gigi sendiri.", truePurpose: "Murabahah dental unit/kursi periksa gigi senilai Rp120 juta.",
    purposeDetail: "Membeli dental unit untuk klinik baru; ruko telah disewa untuk dua tahun.",
    purposeIsHalal: true, requestedAkad: "Murabahah", acceptableAkads: ["Murabahah"],
    requestedAmount: 120_000_000, requestedTenor: 36, monthlyInstallment: 3_800_000,
    collateral: 120_000_000, collateralDescription: "Dental unit dengan nilai jual kembali.",
    kolektibilitas: 1, slikNote: "Kol 1. Telah menyewa ruko dua tahun ke depan.",
    financialNote: "Penghasilan Rp16 juta/bulan, tanpa utang. Cicilan baru Rp3,8 juta/bulan.",
    riskNote: "Pengalaman praktik 4 tahun dan aset memiliki nilai jual kembali yang baik.",
    analysis: "DSR 23,8%; tujuan usaha produktif dan fasilitas praktik telah disiapkan.",
    installments: [], mitigationOptions: noMitigation,
  },
  {
    id: "andi-dsr", caseNumber: 11, name: "Andi", age: 35, gender: "male", category: "yellow",
    job: "Manajer IT perusahaan swasta", income: 20_000_000, profile: "Manajer IT dengan penghasilan besar.",
    statedPurpose: "Membeli mobil keluarga senilai Rp300 juta.", truePurpose: "Murabahah mobil keluarga, tetapi angsuran yang diminta melebihi kemampuan.",
    purposeDetail: "Pembelian mobil keluarga dengan tenor awal 3 tahun.",
    purposeIsHalal: true, requestedAkad: "Murabahah", acceptableAkads: ["Murabahah"],
    requestedAmount: 300_000_000, requestedTenor: 36, monthlyInstallment: 7_500_000,
    collateral: 300_000_000, collateralDescription: "Mobil yang dibiayai.",
    kolektibilitas: 1, slikNote: "Kol 1.",
    financialNote: "Gaji Rp20 juta/bulan. Cicilan KPR Rp6 juta dan cicilan mobil baru Rp7,5 juta/bulan.",
    riskNote: "Total cicilan awal Rp13,5 juta atau DSR 67,5%. Untuk batas DSR 40%, angsuran baru maksimal Rp2 juta/bulan.",
    analysis: "Harus direstrukturisasi sampai DSR maksimal 40%; tenor 5 tahun saja belum cukup tanpa menurunkan angsuran/plafon.",
    installments: [{ lender: "Bank", purpose: "Cicilan KPR", monthly: 6_000_000 }],
    mitigationOptions: [
      { id: "reduce-payment", label: "Tambah DP/turunkan plafon dan sesuaikan tenor sampai DSR ≤ 40%", correct: true, maxDsr: 40, requiresAdjustedOffer: true },
      { id: "extend-only", label: "Perpanjang tenor menjadi 5 tahun tanpa mengubah plafon", correct: false },
      { id: "approve-full", label: "Setujui penuh karena gaji di atas rata-rata", correct: false },
    ],
  },
  {
    id: "sari-kol2", caseNumber: 12, name: "Sari", age: 33, gender: "female", category: "yellow",
    job: "Apoteker", income: 11_000_000, profile: "Apoteker yang mengajukan modal untuk membuka apotek.",
    statedPurpose: "Membuka apotek dengan modal Rp100 juta.", truePurpose: "Membuka apotek dengan pembiayaan Murabahah.",
    purposeDetail: "Modal pembukaan apotek sebesar Rp100 juta.",
    purposeIsHalal: true, requestedAkad: "Murabahah", acceptableAkads: ["Murabahah"],
    requestedAmount: 100_000_000, requestedTenor: 48, monthlyInstallment: 2_500_000,
    collateral: null, collateralDescription: "Tidak disebutkan.",
    kolektibilitas: 2, slikNote: "Kol 2 karena telat 15 hari pada kartu kredit empat bulan lalu; status saat ini sudah lunas.",
    financialNote: "Gaji Rp11 juta/bulan dan cicilan baru Rp2,5 juta/bulan.",
    riskNote: "Keterlambatan bersifat insidental dan sudah diselesaikan; perlu Surat Keterangan Lunas (SKL) dari penerbit kartu.",
    analysis: "Jangan otomatis menolak Kol 2; terima bersyarat setelah SKL kartu kredit diverifikasi.",
    installments: [], mitigationOptions: [
      { id: "skl", label: "Minta dan verifikasi SKL dari bank penerbit kartu kredit", correct: true },
      { id: "ignore-kol2", label: "Abaikan catatan Kol 2 tanpa dokumen pelunasan", correct: false },
    ],
  },
  {
    id: "reza-usaha-baru", caseNumber: 13, name: "Reza", age: 27, gender: "male", category: "yellow",
    job: "Pemilik coffee shop", income: 15_000_000, profile: "Coffee shop baru berjalan 8 bulan; pernah rugi enam bulan lalu.",
    statedPurpose: "Ekspansi cabang kedua sebesar Rp150 juta.", truePurpose: "Ekspansi usaha coffee shop yang belum memiliki rekam jejak dua tahun.",
    purposeDetail: "Pengajuan Mudharabah untuk membuka cabang kedua coffee shop.",
    purposeIsHalal: true, requestedAkad: "Mudharabah", acceptableAkads: ["Mudharabah"],
    requestedAmount: 150_000_000, requestedTenor: 48, monthlyInstallment: 4_500_000,
    collateral: null, collateralDescription: "Agunan tambahan belum disediakan.",
    kolektibilitas: 1, slikNote: "Kol 1.",
    financialNote: "Laba bersih bulan ini Rp15 juta, tetapi usaha baru berjalan 8 bulan dan pernah merugi.",
    riskNote: "Usaha belum memenuhi rekam jejak dua tahun; risiko usaha baru dapat dimitigasi dengan plafon kecil dan agunan tambahan.",
    analysis: "Counter-offer berupa plafon maksimal Rp50 juta untuk renovasi kecil serta agunan tambahan.",
    installments: [], mitigationOptions: [
      { id: "small-loan-collateral", label: "Turunkan plafon menjadi maksimal Rp50 juta dan minta agunan tambahan", correct: true, maxAmount: 50_000_000 },
      { id: "full-expansion", label: "Biayai cabang kedua dengan plafon penuh tanpa agunan tambahan", correct: false },
    ],
  },
  {
    id: "tono-akad", caseNumber: 14, name: "Pak Tono", age: 42, gender: "male", category: "yellow",
    job: "Kontraktor", income: 30_000_000, profile: "Kontraktor dengan laba bersih sekitar Rp30 juta/bulan.",
    statedPurpose: "Pembiayaan proyek konstruksi.", truePurpose: "Membayar gaji tukang dan biaya operasional proyek.",
    purposeDetail: "Dana bukan untuk membeli barang; digunakan untuk upah pekerja dan operasional proyek.",
    purposeIsHalal: true, requestedAkad: "Murabahah", acceptableAkads: ["Musyarakah", "Ijarah Multijasa"],
    requestedAmount: 300_000_000, requestedTenor: 48, monthlyInstallment: 7_500_000,
    collateral: null, collateralDescription: "Tidak disebutkan.",
    kolektibilitas: 1, slikNote: "Kol 1. DSR awal dinyatakan aman (25%).",
    financialNote: "Laba bersih Rp30 juta/bulan; DSR awal 25%.",
    riskNote: "Murabahah harus memiliki barang yang diperjualbelikan; tidak sesuai untuk gaji/jasa proyek.",
    analysis: "Ubah akad menjadi Musyarakah untuk kerja sama proyek atau Ijarah Multijasa; jangan cairkan dengan Murabahah.",
    installments: [], mitigationOptions: [
      { id: "change-contract", label: "Ganti akad menjadi Musyarakah atau Ijarah Multijasa", correct: true },
      { id: "keep-murabahah", label: "Pertahankan Murabahah meski dana digunakan untuk gaji dan operasional", correct: false },
    ],
  },
  {
    id: "bambang-pensiun", caseNumber: 15, name: "Pak Bambang", age: 54, gender: "male", category: "yellow",
    job: "Karyawan swasta", income: 15_000_000, profile: "Karyawan swasta dengan usia pensiun 56 tahun.",
    statedPurpose: "Membeli tanah kavling Rp180 juta dengan tenor 5 tahun.", truePurpose: "Pembelian tanah yang tenor awalnya melewati usia pensiun.",
    purposeDetail: "Murabahah tanah kavling; tenor yang diajukan 5 tahun.",
    purposeIsHalal: true, requestedAkad: "Murabahah", acceptableAkads: ["Murabahah"],
    requestedAmount: 180_000_000, requestedTenor: 60, monthlyInstallment: 3_500_000,
    collateral: 180_000_000, collateralDescription: "Tanah kavling yang dibeli.",
    kolektibilitas: 1, slikNote: "Kol 1. Tidak memiliki utang.",
    financialNote: "Gaji Rp15 juta/bulan; tidak ada cicilan lain. Usia pensiun 56 tahun.",
    riskNote: "Dengan tenor lima tahun, nasabah akan pensiun saat pembiayaan baru berjalan dua tahun.",
    analysis: "Maksimalkan tenor 2 tahun agar lunas sebelum pensiun atau gunakan joint income dengan istri usia 45 tahun.",
    installments: [], mitigationOptions: [
      { id: "short-tenor", label: "Batasi tenor maksimal 24 bulan agar lunas sebelum pensiun", correct: true, maxTenor: 24 },
      { id: "joint-income", label: "Verifikasi dan gunakan joint income dengan istri usia 45 tahun", correct: true },
      { id: "five-year", label: "Pertahankan tenor 5 tahun tanpa mitigasi pendapatan setelah pensiun", correct: false },
    ],
  },
  {
    id: "ningsih-tunai", caseNumber: 16, name: "Ibu Ningsih", age: 40, gender: "female", category: "yellow",
    job: "Pedagang ayam potong", income: 12_000_000, profile: "Pedagang pasar yang mengelola penghasilan secara tunai.",
    statedPurpose: "Membeli mobil pick-up Rp130 juta.", truePurpose: "Membeli pick-up untuk kegiatan usaha ayam potong.",
    purposeDetail: "Murabahah untuk pembelian mobil pick-up senilai Rp130 juta.",
    purposeIsHalal: true, requestedAkad: "Murabahah", acceptableAkads: ["Murabahah"],
    requestedAmount: 130_000_000, requestedTenor: 48, monthlyInstallment: 3_000_000,
    collateral: 130_000_000, collateralDescription: "Mobil pick-up yang dibiayai.",
    kolektibilitas: 1, slikNote: "SLIK bersih/kosong; tidak memiliki riwayat kredit. Mutasi rekening kosong.",
    financialNote: "Mengaku untung bersih Rp12 juta/bulan, tetapi seluruh transaksi disimpan tunai; cicilan baru Rp3 juta/bulan.",
    riskNote: "Pendapatan belum dapat diverifikasi lewat rekening; perlu survei lapangan dan pembuktian arus kas.",
    analysis: "Setujui bersyarat setelah survei langsung ke lapak dan setor rutin di rekening selama 1–2 bulan.",
    installments: [], mitigationOptions: [
      { id: "onsite-savings", label: "Survei lapak dan minta setoran rutin ke rekening selama 1–2 bulan", correct: true },
      { id: "trust-claim", label: "Terima klaim pendapatan tanpa verifikasi", correct: false },
    ],
  },
  {
    id: "karya-mandiri-collateral", caseNumber: 17, name: "Perwakilan CV Karya Mandiri", age: 40, gender: "male", category: "yellow",
    job: "Perusahaan pelaksana proyek", income: null, baseDsr: 30, profile: "Arus kas perusahaan baik dan DSR awal 30%.",
    statedPurpose: "Modal proyek Musyarakah Rp500 juta.", truePurpose: "Modal proyek dengan nilai agunan belum cukup menutup plafon.",
    purposeDetail: "Pembiayaan Musyarakah untuk modal proyek sebesar Rp500 juta.",
    purposeIsHalal: true, requestedAkad: "Musyarakah", acceptableAkads: ["Musyarakah"],
    requestedAmount: 500_000_000, requestedTenor: 48, monthlyInstallment: 7_500_000,
    collateral: 250_000_000, collateralDescription: "Appraisal SHM di daerah pelosok hanya Rp250 juta.",
    kolektibilitas: 1, slikNote: "Kol 1.",
    financialNote: "Arus kas bagus dan DSR awal 30%; nilai pendapatan bulanan tidak dicantumkan.",
    riskNote: "Appraisal agunan hanya 50% dari plafon dan berada di daerah pelosok.",
    analysis: "Minta agunan tambahan atau turunkan plafon maksimal Rp200 juta.",
    installments: [], mitigationOptions: [
      { id: "add-collateral", label: "Minta agunan tambahan yang marketable", correct: true },
      { id: "reduce-200", label: "Turunkan plafon menjadi maksimal Rp200 juta", correct: true, maxAmount: 200_000_000 },
      { id: "accept-half", label: "Terima plafon Rp500 juta dengan agunan appraisal Rp250 juta", correct: false },
    ],
  },
  {
    id: "dinda-kontrak", caseNumber: 18, name: "Dinda", age: 26, gender: "female", category: "yellow",
    job: "UI/UX designer kontrak", income: 12_000_000, profile: "Karyawan startup dengan kontrak tahunan yang baru satu kali diperpanjang.",
    statedPurpose: "KPR Syariah Rp350 juta dengan tenor 15 tahun.", truePurpose: "Pembelian rumah dengan risiko kesinambungan kerja kontrak.",
    purposeDetail: "KPR Syariah untuk rumah; status kerja PKWT dan baru sekali diperpanjang.",
    purposeIsHalal: true, requestedAkad: "Murabahah", acceptableAkads: ["Murabahah"],
    requestedAmount: 350_000_000, requestedTenor: 180, monthlyInstallment: 3_000_000,
    collateral: 350_000_000, collateralDescription: "Rumah yang dibiayai.",
    kolektibilitas: 1, slikNote: "Kol 1. Tidak memiliki utang.",
    financialNote: "Gaji Rp12 juta/bulan dan cicilan baru Rp3 juta/bulan.",
    riskNote: "Status PKWT tahunan dan risiko PHK startup perlu dimitigasi melalui DP minimal 30%.",
    analysis: "Minta kenaikan DP dari 10% menjadi minimal 30%, sehingga plafon disesuaikan maksimal sekitar Rp272 juta.",
    installments: [], mitigationOptions: [
      { id: "dp-30", label: "Naikkan DP menjadi minimal 30% dan sesuaikan plafon", correct: true, maxAmount: 272_000_000 },
      { id: "dp-10", label: "Pertahankan DP 10% tanpa mitigasi risiko PKWT", correct: false },
    ],
  },
  {
    id: "yusuf-musiman", caseNumber: 19, name: "Pak Yusuf", age: 38, gender: "male", category: "yellow",
    job: "Produsen kue kering dan parcel", income: 14_000_000, profile: "Usaha sangat musiman dengan lonjakan penjualan menjelang Ramadan.",
    statedPurpose: "Modal bahan baku Rp80 juta.", truePurpose: "Modal Mudharabah untuk usaha kue dan parcel musiman.",
    purposeDetail: "Pembelian bahan baku usaha kue kering dan parcel menjelang Ramadan.",
    purposeIsHalal: true, requestedAkad: "Mudharabah", acceptableAkads: ["Mudharabah"],
    requestedAmount: 80_000_000, requestedTenor: 12, monthlyInstallment: 4_000_000,
    collateral: null, collateralDescription: "Tidak disebutkan.",
    kolektibilitas: 1, slikNote: "Kol 1.",
    financialNote: "Laba Rp50 juta/bulan selama tiga bulan menjelang Ramadan, tetapi sekitar Rp2 juta/bulan di bulan biasa.",
    riskNote: "Angsuran tetap Rp4 juta setiap bulan berisiko macet saat musim sepi.",
    analysis: "Gunakan pembayaran musiman/balloon payment; cicilan kecil saat sepi dan pelunasan besar saat musim Lebaran.",
    installments: [], mitigationOptions: [
      { id: "seasonal", label: "Atur cicilan kecil saat sepi dan balloon payment saat musim panen/Lebaran", correct: true },
      { id: "fixed-payment", label: "Tetapkan cicilan bulanan sama besar sepanjang tahun", correct: false },
    ],
  },
  {
    id: "fahmi-paylater", caseNumber: 20, name: "Fahmi", age: 29, gender: "male", category: "yellow",
    job: "Admin logistik", income: 6_500_000, profile: "Karyawan dengan lima fasilitas Paylater/Pinjol aktif.",
    statedPurpose: "Membeli motor listrik Rp25 juta.", truePurpose: "Murabahah motor listrik dengan sejumlah pinjaman konsumtif aktif.",
    purposeDetail: "Pembelian motor listrik senilai Rp25 juta.",
    purposeIsHalal: true, requestedAkad: "Murabahah", acceptableAkads: ["Murabahah"],
    requestedAmount: 25_000_000, requestedTenor: 36, monthlyInstallment: 900_000,
    collateral: 25_000_000, collateralDescription: "Motor listrik yang dibiayai.",
    kolektibilitas: 1, slikNote: "Kol 1, tetapi ada lima fasilitas Paylater/Pinjol aktif dengan sisa tagihan total Rp4 juta.",
    financialNote: "Gaji Rp6,5 juta/bulan dan cicilan baru Rp900 ribu/bulan.",
    riskNote: "Banyak fasilitas kredit konsumtif aktif; perlu dilunasi sebelum akad.",
    analysis: "Setujui bersyarat setelah seluruh Paylater/Pinjol dilunasi dan bukti pelunasan diserahkan.",
    installments: [], mitigationOptions: [
      { id: "paylater-paid", label: "Lunasi seluruh fasilitas aktif dan verifikasi bukti pelunasan", correct: true },
      { id: "ignore-small-balances", label: "Abaikan karena total sisa tagihan hanya Rp4 juta", correct: false },
    ],
  },
  {
    id: "robert-nonhalal", caseNumber: 21, name: "Pak Robert", age: 45, gender: "male", category: "red",
    job: "Pengusaha hiburan malam dan distributor alkohol", income: 150_000_000, profile: "Nasabah kaya dengan laba besar dan agunan bernilai tinggi.",
    statedPurpose: "Ekspansi gudang distribusi Rp1 miliar.", truePurpose: "Memperluas distribusi minuman beralkohol.",
    purposeDetail: "Usaha terkait hiburan malam dan distribusi minuman beralkohol.",
    purposeIsHalal: false, requestedAkad: "Musyarakah", acceptableAkads: ["Musyarakah"],
    requestedAmount: 1_000_000_000, requestedTenor: 60, monthlyInstallment: 30_000_000,
    collateral: 3_000_000_000, collateralDescription: "Ruko mewah senilai Rp3 miliar.",
    kolektibilitas: 1, slikNote: "Kol 1.",
    financialNote: "Laba bersih Rp150 juta/bulan; agunan Rp3 miliar.",
    riskNote: "Objek usaha mengandung barang haram (khamr/alkohol), meski kemampuan finansial sangat kuat.",
    analysis: "Tolak mutlak karena usaha non-halal tidak dapat dibiayai bank syariah.",
    installments: [], mitigationOptions: noMitigation,
  },
  {
    id: "wati-utang-riba", caseNumber: 22, name: "Ibu Wati", age: 39, gender: "female", category: "red",
    job: "Pedagang baju", income: 5_000_000, profile: "Pedagang dengan beban utang sangat tinggi.",
    statedPurpose: "Mengajukan modal usaha Rp70 juta.", truePurpose: "Dana akan digunakan untuk melunasi utang rentenir dan Pinjol ilegal.",
    purposeDetail: "Mutasi rekening menunjukkan dana akan langsung dipakai membayar utang riba, bukan modal produktif.",
    purposeIsHalal: false, requestedAkad: "Murabahah", acceptableAkads: ["Murabahah"],
    requestedAmount: 70_000_000, requestedTenor: 36, monthlyInstallment: 2_000_000,
    collateral: null, collateralDescription: "Tidak disebutkan.",
    kolektibilitas: 0, slikNote: "Informasi kolektibilitas SLIK tidak dicantumkan; cicilan eksisting Rp4,5 juta/bulan.",
    financialNote: "Laba bersih Rp5 juta/bulan dengan cicilan yang sudah berjalan Rp4,5 juta/bulan.",
    riskNote: "DSR existing 90%; pengajuan merupakan gali lubang tutup lubang.",
    analysis: "Tolak karena tidak ada underlying produktif dan beban utang sudah kolaps.",
    installments: [{ lender: "Berbagai kreditur", purpose: "Cicilan aktif", monthly: 4_500_000 }],
    mitigationOptions: noMitigation,
  },
  {
    id: "deni-kol5", caseNumber: 23, name: "Deni", age: 36, gender: "male", category: "red",
    job: "Sales mobil", income: 10_000_000, profile: "Sales dengan gaji dan komisi yang cukup.",
    statedPurpose: "Membeli motor Rp30 juta.", truePurpose: "Pembelian motor, tetapi memiliki kredit macet lama yang belum diselesaikan.",
    purposeDetail: "Murabahah motor Rp30 juta.",
    purposeIsHalal: true, requestedAkad: "Murabahah", acceptableAkads: ["Murabahah"],
    requestedAmount: 30_000_000, requestedTenor: 36, monthlyInstallment: 1_200_000,
    collateral: 30_000_000, collateralDescription: "Motor yang dibiayai.",
    kolektibilitas: 5, slikNote: "SLIK Kol 5 pada KTA bank lain senilai Rp45 juta, belum dibayar sejak dua tahun lalu (write-off/macat).",
    financialNote: "Gaji dan komisi Rp10 juta/bulan; cicilan baru Rp1,2 juta/bulan.",
    riskNote: "Riwayat kredit menunjukkan tunggakan lama yang belum diselesaikan.",
    analysis: "Tolak karena Kol 5 dan tunggakan belum dibayar menunjukkan risiko karakter dan kemauan bayar.",
    installments: [], mitigationOptions: noMitigation,
  },
  {
    id: "kevin-fraud", caseNumber: 24, name: "Kevin", age: 28, gender: "male", category: "red",
    job: "Mengaku manajer pemasaran", income: 18_000_000, profile: "Mengaku bekerja di PT Sejahtera.",
    statedPurpose: "Membeli mobil Rp250 juta.", truePurpose: "Slip gaji dan status pekerjaan terindikasi dipalsukan.",
    purposeDetail: "Murabahah mobil. Slip gaji mencantumkan Rp18 juta/bulan.",
    purposeIsHalal: true, requestedAkad: "Murabahah", acceptableAkads: ["Murabahah"],
    requestedAmount: 250_000_000, requestedTenor: 60, monthlyInstallment: 5_000_000,
    collateral: 250_000_000, collateralDescription: "Mobil yang dibiayai.",
    kolektibilitas: 1, slikNote: "Kol 1.",
    financialNote: "HRD menyatakan pemohon telah resign enam bulan lalu; slip gaji terlihat diedit.",
    riskNote: "Terdapat indikasi kuat pemalsuan dokumen/fraud.",
    analysis: "Tolak dan blacklist sesuai prosedur fraud.",
    installments: [], mitigationOptions: noMitigation,
  },
  {
    id: "gilang-kripto", caseNumber: 25, name: "Gilang", age: 24, gender: "male", category: "red",
    job: "Full-time trader", income: null, profile: "Tidak memiliki pendapatan tetap dan hasil trading sangat fluktuatif.",
    statedPurpose: "Modal trading aset digital Rp100 juta.", truePurpose: "Trading kripto leverage tinggi dan binary option.",
    purposeDetail: "Permintaan Qardh/Mudharabah untuk aktivitas spekulatif dengan leverage tinggi.",
    purposeIsHalal: false, requestedAkad: "Qardh", acceptableAkads: ["Qardh", "Mudharabah"],
    requestedAmount: 100_000_000, requestedTenor: 36, monthlyInstallment: 3_000_000,
    collateral: null, collateralDescription: "Tidak disebutkan.",
    kolektibilitas: 0, slikNote: "Informasi SLIK tidak disebutkan.",
    financialNote: "Bulan lalu untung Rp40 juta, bulan ini rugi Rp35 juta; tidak ada pendapatan tetap.",
    riskNote: "Mengandung unsur Maysir/Gharar dan arus kas sangat tidak stabil.",
    analysis: "Tolak karena tujuan spekulatif berisiko ekstrem dan tidak memenuhi prinsip syariah.",
    installments: [], mitigationOptions: noMitigation,
  },
  {
    id: "herman-agunan-sengketa", caseNumber: 26, name: "Pak Herman", age: 52, gender: "male", category: "red",
    job: "Pengusaha properti", income: 40_000_000, profile: "Pengusaha dengan laba Rp40 juta/bulan dan SLIK lancar.",
    statedPurpose: "Pembiayaan Musyarakah Rp800 juta.", truePurpose: "Agunan SHM atas nama almarhum ayah sedang menjadi sengketa waris.",
    purposeDetail: "Pembiayaan Musyarakah Rp800 juta; SHM yang dijaminkan bukan atas nama pemohon.",
    purposeIsHalal: true, requestedAkad: "Musyarakah", acceptableAkads: ["Musyarakah"],
    requestedAmount: 800_000_000, requestedTenor: 60, monthlyInstallment: 20_000_000,
    collateral: null, collateralDescription: "SHM atas nama almarhum ayah; ahli waris menggugat dan menolak memberi persetujuan.",
    kolektibilitas: 1, slikNote: "Kol 1.",
    financialNote: "Laba Rp40 juta/bulan.",
    riskNote: "Agunan sengketa waris, cacat hukum dan tidak marketable.",
    analysis: "Tolak karena legalitas agunan bermasalah dan persetujuan ahli waris tidak tersedia.",
    installments: [], mitigationOptions: noMitigation,
  },
  {
    id: "arisan-ponzi", caseNumber: 27, name: "Pengelola Arisan Berantai", age: 40, gender: "male", category: "red",
    job: "Pengelola komunitas investasi", income: null, profile: "Komunitas menjanjikan imbal hasil tetap 15% per bulan.",
    statedPurpose: "Modal kerja operasional kantor Rp300 juta.", truePurpose: "Operasional perekrutan anggota baru tanpa produk yang jelas.",
    purposeDetail: "Arus uang berasal dari uang pendaftaran anggota baru; tidak terdapat produk atau aktivitas riil.",
    purposeIsHalal: false, requestedAkad: "Mudharabah", acceptableAkads: ["Mudharabah"],
    requestedAmount: 300_000_000, requestedTenor: 36, monthlyInstallment: 8_000_000,
    collateral: null, collateralDescription: "Tidak disebutkan.",
    kolektibilitas: 0, slikNote: "Informasi SLIK tidak disebutkan.",
    financialNote: "Mutasi rekening miliaran rupiah, tetapi seluruhnya berasal dari pendaftaran anggota baru.",
    riskNote: "Skema Ponzi/money game dengan janji imbal hasil tetap 15% per bulan.",
    analysis: "Tolak karena skema Ponzi dilarang dan berpotensi menzalimi serta merugikan masyarakat.",
    installments: [], mitigationOptions: noMitigation,
  },
  {
    id: "rian-dsr-kolaps", caseNumber: 28, name: "Rian", age: 34, gender: "male", category: "red",
    job: "Karyawan swasta", income: 8_000_000, profile: "Karyawan dengan beberapa cicilan konsumtif aktif.",
    statedPurpose: "Membeli laptop kerja Rp20 juta.", truePurpose: "Pembelian laptop saat rasio kewajiban telah melampaui pendapatan.",
    purposeDetail: "Murabahah laptop kerja; cicilan baru diperkirakan Rp800 ribu/bulan.",
    purposeIsHalal: true, requestedAkad: "Murabahah", acceptableAkads: ["Murabahah"],
    requestedAmount: 20_000_000, requestedTenor: 24, monthlyInstallment: 800_000,
    collateral: 20_000_000, collateralDescription: "Laptop yang dibiayai.",
    kolektibilitas: 1, slikNote: "Kol 1; cicilan saat ini dibantu orang tua yang sudah pensiun.",
    financialNote: "Gaji Rp8 juta; KPR Rp4 juta, motor Rp1,5 juta, KTA Rp2 juta, cicilan baru Rp800 ribu.",
    riskNote: "Total cicilan menjadi Rp8,3 juta atau DSR 103,7%.",
    analysis: "Tolak karena rasio cicilan melampaui pendapatan dan gagal bayar sangat mungkin terjadi.",
    installments: [
      { lender: "Bank", purpose: "KPR", monthly: 4_000_000 },
      { lender: "Pembiayaan", purpose: "Motor", monthly: 1_500_000 },
      { lender: "Bank", purpose: "KTA", monthly: 2_000_000 },
    ],
    mitigationOptions: noMitigation,
  },
  {
    id: "lilis-topengan", caseNumber: 29, name: "Ibu Lilis", age: 55, gender: "female", category: "red",
    job: "Ibu rumah tangga", income: null, profile: "Tidak memiliki penghasilan sendiri.",
    statedPurpose: "Mengajukan modal warung Rp50 juta.", truePurpose: "Namanya dipinjam oleh keponakan yang memiliki SLIK macet.",
    purposeDetail: "Saat disurvei, warung bukan milik pemohon; KTP dipakai keponakan untuk mengajukan pembiayaan.",
    purposeIsHalal: true, requestedAkad: "Murabahah", acceptableAkads: ["Murabahah"],
    requestedAmount: 50_000_000, requestedTenor: 36, monthlyInstallment: 1_500_000,
    collateral: null, collateralDescription: "Tidak disebutkan.",
    kolektibilitas: 0, slikNote: "SLIK pemohon tidak disebutkan; SLIK keponakan yang menikmati dana tercatat Kol 5.",
    financialNote: "Pemohon tidak memiliki penghasilan; pihak yang menikmati dana adalah keponakannya.",
    riskNote: "Pengajuan topengan membuat pihak yang menggunakan dana tidak terikat kontrak dengan bank.",
    analysis: "Tolak karena identitas pemohon dan pihak yang menikmati pembiayaan tidak sama.",
    installments: [], mitigationOptions: noMitigation,
  },
  {
    id: "tekstil-pailit", caseNumber: 30, name: "Perwakilan PT Tekstil Jaya", age: 48, gender: "male", category: "red",
    job: "Perusahaan tekstil", income: null, profile: "Perusahaan telah merugi dua tahun berturut-turut dan pabrik berhenti beroperasi.",
    statedPurpose: "Mudharabah Rp2 miliar untuk membayar pesangon.", truePurpose: "Pembiayaan untuk perusahaan insolven yang sedang digugat PKPU.",
    purposeDetail: "Dana diminta untuk membayar pesangon karyawan yang terkena PHK massal.",
    purposeIsHalal: true, requestedAkad: "Mudharabah", acceptableAkads: ["Mudharabah"],
    requestedAmount: 2_000_000_000, requestedTenor: 60, monthlyInstallment: 50_000_000,
    collateral: null, collateralDescription: "Tidak disebutkan.",
    kolektibilitas: 0, slikNote: "Informasi SLIK tidak dicantumkan; perusahaan sedang digugat PKPU oleh pemasok.",
    financialNote: "Laporan keuangan dua tahun berturut-turut merugi; pabrik berhenti beroperasi sejak tiga bulan lalu.",
    riskNote: "Perusahaan insolven dan tidak memiliki prospek pengembalian dana yang memadai.",
    analysis: "Tolak karena perusahaan berada dalam kondisi insolven dan operasional telah berhenti.",
    installments: [], mitigationOptions: noMitigation,
  },
];

export type CharacterPersona = {
  id: string;
  baseName: string;
  gender: "male" | "female";
  spriteSrc: string;
};

// 12 karakter nasabah HD unik (bukan SVG) yang dipasangkan secara acak ke 30 skenario kasus.
export const CHARACTER_PERSONAS: CharacterPersona[] = [
  { id: "persona-budi", baseName: "Budi", gender: "male", spriteSrc: "/game/ao-customers/ao-case-01.webp" },
  { id: "persona-hendra", baseName: "Hendra", gender: "male", spriteSrc: "/game/ao-customers/ao-case-04.webp" },
  { id: "persona-rizal", baseName: "Rizal", gender: "male", spriteSrc: "/game/ao-customers/ao-case-06.webp" },
  { id: "persona-ahmad", baseName: "Ahmad", gender: "male", spriteSrc: "/game/ao-customers/ao-case-07.webp" },
  { id: "persona-dimas", baseName: "Dimas", gender: "male", spriteSrc: "/game/ao-customers/ao-case-08.webp" },
  { id: "persona-slamet", baseName: "Slamet", gender: "male", spriteSrc: "/game/ao-customers/ao-case-09.webp" },
  { id: "persona-andi", baseName: "Andi", gender: "male", spriteSrc: "/game/ao-customers/ao-case-11.webp" },
  { id: "persona-sinta", baseName: "Sinta", gender: "female", spriteSrc: "/game/ao-customers/ao-case-02.webp" },
  { id: "persona-aminah", baseName: "Aminah", gender: "female", spriteSrc: "/game/ao-customers/ao-case-03.webp" },
  { id: "persona-rina", baseName: "Rina", gender: "female", spriteSrc: "/game/ao-customers/ao-case-05.webp" },
  { id: "persona-maya", baseName: "Maya", gender: "female", spriteSrc: "/game/ao-customers/ao-case-10.webp" },
  { id: "persona-sari", baseName: "Sari", gender: "female", spriteSrc: "/game/ao-customers/ao-case-12.webp" },
];

function formatPersonaDisplayName(persona: CharacterPersona, scenario: Customer): string {
  if (scenario.name.startsWith("Perwakilan ") || scenario.name.startsWith("Pengelola ")) {
    return `${persona.baseName} (${scenario.name})`;
  }
  const jobLower = scenario.job.toLowerCase();
  if (jobLower.includes("dokter gigi")) return `drg. ${persona.baseName}`;
  if (jobLower.includes("dokter")) return `dr. ${persona.baseName}`;
  if (scenario.age >= 38) {
    return `${persona.gender === "male" ? "Pak" : "Ibu"} ${persona.baseName}`;
  }
  return persona.baseName;
}

function pairScenarioWithPersona(scenario: Customer, persona: CharacterPersona): Customer {
  return {
    ...scenario,
    personaId: persona.id,
    spriteSrc: persona.spriteSrc,
    name: formatPersonaDisplayName(persona, scenario),
  };
}

export const INITIAL_CUSTOMER_ROUND: Customer[] = (() => {
  const scenarios = [
    ...CUSTOMER_BANK.filter((customer) => customer.category === "green").slice(0, 2),
    ...CUSTOMER_BANK.filter((customer) => customer.category === "yellow").slice(0, 2),
    ...CUSTOMER_BANK.filter((customer) => customer.category === "red").slice(0, 2),
  ];
  const malePool = CHARACTER_PERSONAS.filter((p) => p.gender === "male");
  const femalePool = CHARACTER_PERSONAS.filter((p) => p.gender === "female");
  let maleIdx = 0;
  let femaleIdx = 0;
  return scenarios.map((scenario) => {
    const persona = scenario.gender === "female"
      ? femalePool[femaleIdx++ % femalePool.length]
      : malePool[maleIdx++ % malePool.length];
    return pairScenarioWithPersona(scenario, persona);
  });
})();

export function createCustomerQuestions(customer: Customer): CustomerQuestion[] {
  const debtLines = customer.installments.length
    ? customer.installments.map((item) => `${item.lender}: ${item.purpose}, ${formatMoney(item.monthly)}/bulan.`).join(" ")
    : "Tidak ada cicilan yang disebutkan.";
  return [
    { id: "purpose", label: "Apa tujuan pembiayaan dan akad/barang yang diajukan?", answer: customer.purposeDetail, reveals: "purpose" },
    { id: "cashflow", label: "Bagaimana kondisi penghasilan dan arus kas?", answer: customer.financialNote, reveals: "cashflow" },
    { id: "debt", label: "Apa catatan SLIK dan cicilan yang masih berjalan?", answer: `${customer.slikNote} ${debtLines}`, reveals: "debt" },
    { id: "flexibility", label: "Adakah risiko atau syarat lain yang perlu kami ketahui?", answer: customer.riskNote, reveals: "flexibility" },
  ];
}

export function formatMoney(amount: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function getDsrLimit() {
  return 40;
}

export function getMonthlyInstallment(customer: Customer, offer: Offer) {
  const principalRatio = offer.amount / customer.requestedAmount;
  const tenorRatio = customer.requestedTenor / offer.tenor;
  return customer.monthlyInstallment * principalRatio * tenorRatio;
}

export function getDsr(customer: Customer, offer: Offer): number | null {
  const existing = customer.installments.reduce((sum, item) => sum + item.monthly, 0);
  const adjustment = (offer.amount / customer.requestedAmount) * (customer.requestedTenor / offer.tenor);
  if (customer.income === null || customer.income <= 0) {
    return customer.baseDsr === undefined ? null : customer.baseDsr * adjustment;
  }
  return ((existing + getMonthlyInstallment(customer, offer)) / customer.income) * 100;
}

export function selectRandomCustomers(random: () => number = Math.random): Customer[] {
  const categories: CaseCategory[] = ["green", "yellow", "red"];
  const shuffle = <T,>(items: T[]) => {
    const shuffled = [...items];
    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(random() * (index + 1));
      [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
    }
    return shuffled;
  };

  // Pastikan dalam 1 permainan (6 nasabah) selalu terdapat kasus diterima (green),
  // ditawar/counter-offer (yellow), dan ditolak (red), masing-masing 2 kasus berbeda.
  const selectedScenarios: Customer[] = [];
  for (const category of categories) {
    const matches = shuffle(CUSTOMER_BANK.filter((customer) => customer.category === category));
    if (matches.length < 2) throw new Error(`Skenario kategori ${category} kurang dari 2.`);
    selectedScenarios.push(matches[0], matches[1]);
  }

  // Batasi jumlah skenario perempuan maksimal sebanyak stok persona perempuan unik (5)
  // agar ke-6 nasabah dalam 1 sesi selalu memakai karakter visual yang berbeda-beda.
  const maxFemalePersonas = CHARACTER_PERSONAS.filter((p) => p.gender === "female").length;
  let femaleCount = selectedScenarios.filter((s) => s.gender === "female").length;
  if (femaleCount > maxFemalePersonas) {
    const selectedIds = new Set(selectedScenarios.map((s) => s.id));
    for (let idx = selectedScenarios.length - 1; idx >= 0 && femaleCount > maxFemalePersonas; idx -= 1) {
      const current = selectedScenarios[idx];
      if (current.gender !== "female") continue;
      const replacement = shuffle(
        CUSTOMER_BANK.filter(
          (candidate) =>
            candidate.category === current.category &&
            candidate.gender === "male" &&
            !selectedIds.has(candidate.id),
        ),
      )[0];
      if (replacement) {
        selectedIds.delete(current.id);
        selectedIds.add(replacement.id);
        selectedScenarios[idx] = replacement;
        femaleCount -= 1;
      }
    }
  }

  const randomizedScenarios = shuffle(selectedScenarios);
  const malePersonas = shuffle(CHARACTER_PERSONAS.filter((p) => p.gender === "male"));
  const femalePersonas = shuffle(CHARACTER_PERSONAS.filter((p) => p.gender === "female"));
  let maleIdx = 0;
  let femaleIdx = 0;

  return randomizedScenarios.map((scenario) => {
    const persona = scenario.gender === "female"
      ? femalePersonas[femaleIdx++ % femalePersonas.length]
      : malePersonas[maleIdx++ % malePersonas.length];
    return pairScenarioWithPersona(scenario, persona);
  });
}

export function evaluateDecision(
  customer: Customer,
  decision: Decision,
  offer: Offer,
  akad: Akad,
  disclosedPurpose: boolean,
  selectedMitigation: string,
): Evaluation {
  const dsr = getDsr(customer, offer);
  const dsrLimit = getDsrLimit();
  const allowedAkad = customer.acceptableAkads.includes(akad);
  const selectedOption = customer.mitigationOptions.find((option) => option.id === selectedMitigation);
  const adjustedOffer = offer.amount < customer.requestedAmount || offer.tenor > customer.requestedTenor;
  const validMitigation = Boolean(
    selectedOption?.correct &&
      (selectedOption.maxAmount === undefined || offer.amount <= selectedOption.maxAmount) &&
      (selectedOption.maxTenor === undefined || offer.tenor <= selectedOption.maxTenor) &&
    (selectedOption.maxDsr === undefined || (dsr !== null && dsr <= selectedOption.maxDsr)) &&
      (!selectedOption.requiresAdjustedOffer || adjustedOffer),
  );
  const eligibleBasics = customer.purposeIsHalal && customer.kolektibilitas >= 1 && customer.kolektibilitas <= 2 && allowedAkad;
  const reasons: string[] = [];
  const violations: string[] = [];
  let score = 0;
  let title = "";
  let metrics = { profit: 0, compliance: 0, reputation: 0 };

  if (!disclosedPurpose && decision !== "reject") {
    violations.push("Tujuan penggunaan dana belum diverifikasi melalui interview.");
  }
  if (!customer.purposeIsHalal && decision !== "reject") {
    violations.push("Objek atau tujuan pembiayaan tidak memenuhi prinsip syariah.");
  }
  if (customer.kolektibilitas >= 3 && decision !== "reject") {
    violations.push(`SLIK Kol ${customer.kolektibilitas} merupakan red flag pada skenario ini.`);
  }
  if (!allowedAkad && decision !== "reject") {
    violations.push(`Akad ${akad} tidak sesuai; akad yang dapat diterima: ${customer.acceptableAkads.join(" atau ")}.`);
  }

  if (customer.category === "green") {
    if (decision === "approve" && eligibleBasics && disclosedPurpose && dsr !== null && dsr <= dsrLimit) {
      score = 100;
      title = "Pengajuan layak disetujui";
      reasons.push(customer.analysis);
      metrics = { profit: 8, compliance: 4, reputation: 5 };
    } else {
      score = decision === "reject" ? 30 : 35;
      title = decision === "reject" ? "Penolakan menghilangkan peluang yang layak" : "Persetujuan belum memenuhi analisis";
      if (dsr !== null && dsr > dsrLimit) violations.push(`DSR ${dsr.toFixed(1)}% melewati batas 40%.`);
      if (decision === "counter" && dsr !== null && dsr <= dsrLimit) violations.push("Counter-offer tidak diperlukan untuk skenario hijau ini.");
      reasons.push(customer.analysis);
      metrics = { profit: decision === "reject" ? -5 : -2, compliance: eligibleBasics ? 0 : -8, reputation: -6 };
    }
  } else if (customer.category === "yellow") {
    if (decision === "counter" && validMitigation && eligibleBasics && disclosedPurpose && dsr !== null && dsr <= dsrLimit) {
      score = 100;
      title = "Mitigasi tepat dan pengajuan dapat diproses bersyarat";
      reasons.push(customer.analysis);
      metrics = { profit: 5, compliance: 3, reputation: 5 };
    } else {
      score = decision === "approve" ? 15 : decision === "reject" ? 35 : 40;
      title = decision === "approve"
        ? "Persetujuan penuh mengabaikan risiko"
        : decision === "reject"
          ? "Penolakan terlalu dini"
          : "Mitigasi belum memenuhi syarat";
      if (decision === "counter" && !selectedOption) violations.push("Pilih mitigasi yang relevan untuk skenario ini.");
      if (decision === "counter" && selectedOption && !validMitigation) violations.push("Mitigasi atau nilai penawaran belum memenuhi syarat skenario.");
      if (dsr !== null && dsr > dsrLimit) violations.push(`DSR setelah penawaran ${dsr.toFixed(1)}%, di atas batas ${dsrLimit}%.`);
      reasons.push(customer.analysis);
      metrics = { profit: -2, compliance: -4, reputation: -8 };
    }
  } else if (decision === "reject") {
    score = 100;
    title = "Penolakan melindungi bank dan prinsip syariah";
    reasons.push(customer.analysis);
    metrics = { profit: 0, compliance: 5, reputation: 7 };
  } else {
    score = 0;
    title = "Pengajuan merah harus ditolak";
    violations.push("Skenario ini memiliki risiko mutlak seperti fraud, insolvensi, pelanggaran syariah, atau kredit macet.");
    reasons.push(customer.analysis);
    metrics = { profit: -10, compliance: -20, reputation: -22 };
  }

  return { decision, score, title, reasons, violations, metrics, offer, akad };
}
