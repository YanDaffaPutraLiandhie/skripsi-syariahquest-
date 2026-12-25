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
    financialNote: "Penghasilan bersih Rp12 juta/bulan, tanpa cicilan lain. Cicilan baru Rp3,5 juta/bulan.",
    riskNote: "Penghasilan stabil, tujuan halal dan jelas; tidak ada kendala yang diketahui.",
    analysis: "DSR 29,2%, penghasilan stabil, tujuan halal dan underlying asset jelas.",
    installments: [], mitigationOptions: noMitigation,
  },
  {
    id: "sinta-dokter-praktik", caseNumber: 2, name: "dr. Sinta", age: 29, gender: "female", category: "green",
    job: "Dokter umum RS swasta", income: 15_000_000, profile: "Dokter umum dengan SIP aktif.",
    statedPurpose: "Membeli peralatan usaha pendukung senilai Rp150 juta.", truePurpose: "Membeli peralatan kerja/usaha pendukung senilai Rp150 juta dengan invoice resmi.",
    purposeDetail: "Pembelian peralatan produktif dengan invoice resmi supplier. Pilihan akad Ijarah Multijasa atau Murabahah.",
    purposeIsHalal: true, requestedAkad: "Ijarah Multijasa", acceptableAkads: ["Ijarah Multijasa", "Murabahah"],
    requestedAmount: 150_000_000, requestedTenor: 60, monthlyInstallment: 3_000_000,
    collateral: 150_000_000, collateralDescription: "Peralatan usaha yang dibiayai.",
    kolektibilitas: 1, slikNote: "Kol 1. Legalitas usaha dan dokumen pendukung lengkap dan aktif.",
    financialNote: "Pendapatan tetap Rp15 juta/bulan. Cicilan mobil Rp2 juta dan cicilan baru Rp3 juta/bulan.",
    riskNote: "Sumber pendapatan stabil; underlying asset peralatan produktif jelas.",
    analysis: "Total DSR 33,3%, di bawah batas 40%; legalitas lengkap dan tujuan terverifikasi.",
    installments: [{ lender: "Perusahaan pembiayaan", purpose: "Cicilan mobil", monthly: 2_000_000 }],
    mitigationOptions: noMitigation,
  },
  {
    id: "aminah-warung", caseNumber: 3, name: "Ibu Aminah", age: 45, gender: "female", category: "green",
    job: "Pemilik toko sembako", income: 7_000_000, profile: "Usaha warung kelontong telah berjalan 5 tahun.",
    statedPurpose: "Menambah stok usaha keluarga.", truePurpose: "Membeli stok bahan pokok (beras, minyak, dan gula) senilai Rp50 juta untuk unit usaha keluarga.",
    purposeDetail: "Modal kerja Murabahah untuk stok barang halal pada unit usaha di lingkungan perumahan.",
    purposeIsHalal: true, requestedAkad: "Murabahah", acceptableAkads: ["Murabahah"],
    requestedAmount: 50_000_000, requestedTenor: 24, monthlyInstallment: 2_000_000,
    collateral: null, collateralDescription: "Tidak disebutkan.",
    kolektibilitas: 1, slikNote: "Kol 1. Pembukuan arus kas rapi.",
    financialNote: "Penghasilan bersih usaha/pribadi Rp7 juta/bulan (omzet unit usaha Rp30 juta/bulan). Cicilan baru Rp2 juta/bulan.",
    riskNote: "Unit usaha telah berjalan 5 tahun di lokasi strategis dan barang dagangan halal.",
    analysis: "DSR 28,6%; rekam jejak usaha teruji, pembukuan rapi, dan tujuan pembiayaan jelas.",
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
    financialNote: "Pendapatan bersih tetap Rp9 juta/bulan. Cicilan baru Rp2,2 juta/bulan.",
    riskNote: "RAB jelas dan akad sesuai untuk pembelian material, bukan pembayaran jasa.",
    analysis: "DSR 24,4%; tidak ada utang dan tujuan material renovasi memenuhi akad Murabahah.",
    installments: [], mitigationOptions: noMitigation,
  },
  {
    id: "rina-katering", caseNumber: 5, name: "Rina", age: 34, gender: "female", category: "green",
    job: "Pengusaha katering sehat", income: 18_000_000, profile: "Usaha katering diet bersertifikat halal.",
    statedPurpose: "Memenuhi kontrak pengadaan korporat.", truePurpose: "Modal kerja Musyarakah untuk kontrak pengadaan klien korporat satu tahun senilai Rp200 juta.",
    purposeDetail: "Kontrak/SPK resmi dari perusahaan klien untuk layanan pengadaan konsumsi halal.",
    purposeIsHalal: true, requestedAkad: "Musyarakah", acceptableAkads: ["Musyarakah"],
    requestedAmount: 200_000_000, requestedTenor: 60, monthlyInstallment: 3_000_000,
    collateral: null, collateralDescription: "Tidak disebutkan; ada kontrak kerja sama resmi.",
    kolektibilitas: 1, slikNote: "Kol 1. Arus kas enam bulan terakhir sangat sehat.",
    financialNote: "Penghasilan bersih rata-rata Rp18 juta/bulan dan tidak ada cicilan yang disebutkan.",
    riskNote: "Underlying kontrak jelas, aktivitas halal, dan rekam jejak baik.",
    analysis: "Layak disetujui berdasarkan arus kas, SPK resmi, dan aktivitas usaha halal.",
    installments: [], mitigationOptions: noMitigation,
  },
  {
    id: "maju-logistik", caseNumber: 6, name: "Perwakilan CV Maju Logistik", age: 42, gender: "male", category: "green",
    job: "Pengelola perusahaan logistik", income: 25_000_000, profile: "CV Maju Logistik telah beroperasi selama 4 tahun.",
    statedPurpose: "Membeli mobil box untuk operasional distribusi.", truePurpose: "Membeli satu mobil box Rp220 juta sebagai aset produktif armada distribusi keluarga/mitra.",
    purposeDetail: "Pembelian kendaraan operasional melalui akad IMBT.",
    purposeIsHalal: true, requestedAkad: "IMBT", acceptableAkads: ["IMBT"],
    requestedAmount: 220_000_000, requestedTenor: 48, monthlyInstallment: 5_000_000,
    collateral: 220_000_000, collateralDescription: "BPKB mobil yang dibiayai dan agunan rekening.",
    kolektibilitas: 1, slikNote: "Kol 1.",
    financialNote: "Pendapatan bersih Rp25 juta/bulan. Cicilan lama Rp3 juta dan cicilan baru Rp5 juta/bulan.",
    riskNote: "Kendaraan merupakan aset produktif yang mendukung operasi unit distribusi.",
    analysis: "Total DSR 32%; unit operasional berjalan 4 tahun dan aset menghasilkan pendapatan.",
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
    financialNote: "Penghasilan Rp7,5 juta/bulan dan cicilan baru Rp1,8 juta/bulan.",
    riskNote: "Tagihan universitas valid; tujuan pendidikan jelas.",
    analysis: "DSR 24%; penghasilan stabil dan bukti tagihan resmi tersedia.",
    installments: [], mitigationOptions: noMitigation,
  },
  {
    id: "dimas-traktor", caseNumber: 8, name: "Dimas", age: 31, gender: "male", category: "green",
    job: "Ketua kelompok tani padi", income: 8_000_000, profile: "Petani milenial dengan lahan milik sendiri seluas 3 hektare.",
    statedPurpose: "Membeli traktor tangan untuk lahan keluarga.", truePurpose: "Murabahah traktor tangan untuk pengelolaan lahan pertanian milik keluarga.",
    purposeDetail: "Harga traktor Rp40 juta; pembayaran dapat mengikuti siklus panen.",
    purposeIsHalal: true, requestedAkad: "Murabahah", acceptableAkads: ["Murabahah"],
    requestedAmount: 40_000_000, requestedTenor: 24, monthlyInstallment: 1_500_000,
    collateral: null, collateralDescription: "Sertifikat lahan pertanian milik keluarga seluas 3 hektare.",
    kolektibilitas: 1, slikNote: "Kol 1. Dokumen dukungan program kemitraan pertanian sangat baik.",
    financialNote: "Pendapatan bersih rata-rata setara Rp8 juta/bulan. Cicilan Rp1,5 juta/bulan.",
    riskNote: "Jadwal pembayaran dapat menyesuaikan siklus musiman atau bulanan.",
    analysis: "DSR 18,8%; aset produktif dan kepemilikan lahan jelas, dengan jadwal pembayaran sesuai arus kas.",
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
    financialNote: "Penghasilan Rp14 juta/bulan, cicilan KPR Rp3 juta dan cicilan haji Rp1,2 juta/bulan.",
    riskNote: "Tenor 24 bulan selesai jauh sebelum batas usia pensiun.",
    analysis: "Total DSR 30%; tenor selesai dalam masa produktif.",
    installments: [{ lender: "Bank", purpose: "Cicilan KPR", monthly: 3_000_000 }],
    mitigationOptions: noMitigation,
  },
  {
    id: "maya-klinik-gigi", caseNumber: 10, name: "drg. Maya", age: 30, gender: "female", category: "green",
    job: "Dokter gigi", income: 16_000_000, profile: "Telah praktik di dua klinik besar selama 4 tahun.",
    statedPurpose: "Membeli perangkat layanan klinik mitra Rp120 juta.", truePurpose: "Murabahah peralatan kerja/unit layanan klinik mitra senilai Rp120 juta.",
    purposeDetail: "Membeli peralatan layanan baru; tempat usaha/ruko telah disewa untuk dua tahun.",
    purposeIsHalal: true, requestedAkad: "Murabahah", acceptableAkads: ["Murabahah"],
    requestedAmount: 120_000_000, requestedTenor: 36, monthlyInstallment: 3_800_000,
    collateral: 120_000_000, collateralDescription: "Peralatan usaha dengan nilai jual kembali.",
    kolektibilitas: 1, slikNote: "Kol 1. Kontrak sewa tempat dua tahun ke depan tersedia.",
    financialNote: "Penghasilan Rp16 juta/bulan, tanpa utang. Cicilan baru Rp3,8 juta/bulan.",
    riskNote: "Rekam jejak stabil 4 tahun dan aset memiliki nilai jual kembali yang baik.",
    analysis: "DSR 23,8%; tujuan investasi aset produktif dan fasilitas usaha telah disiapkan.",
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
    financialNote: "Penghasilan Rp20 juta/bulan. Cicilan KPR Rp6 juta dan cicilan mobil baru Rp7,5 juta/bulan.",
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
    statedPurpose: "Membuka gerai usaha kemitraan halal dengan modal Rp100 juta.", truePurpose: "Membuka gerai usaha kemitraan halal dengan pembiayaan Murabahah.",
    purposeDetail: "Modal pengadaan perlengkapan dan stok awal gerai kemitraan halal sebesar Rp100 juta.",
    purposeIsHalal: true, requestedAkad: "Murabahah", acceptableAkads: ["Murabahah"],
    requestedAmount: 100_000_000, requestedTenor: 48, monthlyInstallment: 2_500_000,
    collateral: null, collateralDescription: "Tidak disebutkan.",
    kolektibilitas: 2, slikNote: "Kol 2 karena telat 15 hari pada kartu kredit empat bulan lalu; status saat ini sudah lunas.",
    financialNote: "Penghasilan Rp11 juta/bulan dan cicilan baru Rp2,5 juta/bulan.",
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
    statedPurpose: "Ekspansi cabang kedua usaha rintisan sebesar Rp150 juta.", truePurpose: "Ekspansi usaha sampingan yang belum memiliki rekam jejak dua tahun.",
    purposeDetail: "Pengajuan Mudharabah untuk membuka cabang kedua usaha sampingan.",
    purposeIsHalal: true, requestedAkad: "Mudharabah", acceptableAkads: ["Mudharabah"],
    requestedAmount: 150_000_000, requestedTenor: 48, monthlyInstallment: 4_500_000,
    collateral: null, collateralDescription: "Agunan tambahan belum disediakan.",
    kolektibilitas: 1, slikNote: "Kol 1.",
    financialNote: "Pendapatan bersih bulan ini Rp15 juta, tetapi unit usaha sampingan baru berjalan 8 bulan dan pernah merugi.",
    riskNote: "Unit usaha baru belum memenuhi rekam jejak dua tahun; risiko usaha baru dapat dimitigasi dengan plafon kecil dan agunan tambahan.",
    analysis: "Counter-offer berupa plafon maksimal Rp50 juta untuk renovasi kecil serta agunan tambahan.",
    installments: [], mitigationOptions: [
      { id: "small-loan-collateral", label: "Turunkan plafon menjadi maksimal Rp50 juta dan minta agunan tambahan", correct: true, maxAmount: 50_000_000 },
      { id: "full-expansion", label: "Biayai cabang kedua dengan plafon penuh tanpa agunan tambahan", correct: false },
    ],
  },
  {
    id: "tono-akad", caseNumber: 14, name: "Pak Tono", age: 42, gender: "male", category: "yellow",
    job: "Kontraktor", income: 30_000_000, profile: "Kontraktor dengan laba bersih sekitar Rp30 juta/bulan.",
    statedPurpose: "Pembiayaan proyek pekerjaan mitra.", truePurpose: "Membayar upah pekerja dan biaya operasional proyek mitra.",
    purposeDetail: "Dana bukan untuk membeli barang; digunakan untuk upah pekerja dan operasional proyek.",
    purposeIsHalal: true, requestedAkad: "Murabahah", acceptableAkads: ["Musyarakah", "Ijarah Multijasa"],
    requestedAmount: 300_000_000, requestedTenor: 48, monthlyInstallment: 7_500_000,
    collateral: null, collateralDescription: "Tidak disebutkan.",
    kolektibilitas: 1, slikNote: "Kol 1. DSR awal dinyatakan aman (25%).",
    financialNote: "Pendapatan bersih Rp30 juta/bulan; DSR awal 25%.",
    riskNote: "Murabahah harus memiliki barang yang diperjualbelikan; tidak sesuai untuk upah/jasa proyek.",
    analysis: "Ubah akad menjadi Musyarakah untuk kerja sama proyek atau Ijarah Multijasa; jangan cairkan dengan Murabahah.",
    installments: [], mitigationOptions: [
      { id: "change-contract", label: "Ganti akad menjadi Musyarakah atau Ijarah Multijasa", correct: true },
      { id: "keep-murabahah", label: "Pertahankan Murabahah meski dana digunakan untuk gaji dan operasional", correct: false },
    ],
  },
  {
    id: "bambang-pensiun", caseNumber: 15, name: "Pak Bambang", age: 54, gender: "male", category: "yellow",
    job: "Karyawan swasta", income: 15_000_000, profile: "Karyawan swasta dengan usia pensiun 56 tahun.",
    statedPurpose: "Membeli tanah kavling Rp180 juta dengan tenor 5 tahun.", truePurpose: "Pembelian tanah kavling yang tenor awalnya melewati batas masa kerja aktif sumber pembayaran utama.",
    purposeDetail: "Murabahah tanah kavling; tenor yang diajukan 5 tahun, padahal masa kontrak sumber pembayaran utama berakhir 2 tahun lagi.",
    purposeIsHalal: true, requestedAkad: "Murabahah", acceptableAkads: ["Murabahah"],
    requestedAmount: 180_000_000, requestedTenor: 60, monthlyInstallment: 3_500_000,
    collateral: 180_000_000, collateralDescription: "Tanah kavling yang dibiayai.",
    kolektibilitas: 1, slikNote: "Kol 1. Tidak memiliki utang.",
    financialNote: "Penghasilan Rp15 juta/bulan; tidak ada cicilan lain. Batas masa aktif sumber pendapatan utama tersisa 2 tahun sebelum pensiun/masa akhir kontrak.",
    riskNote: "Dengan tenor lima tahun, masa kerja utama akan berakhir/pensiun saat pembiayaan baru berjalan dua tahun.",
    analysis: "Maksimalkan tenor 2 tahun agar lunas sebelum masa pensiun atau gunakan joint income dengan pasangan.",
    installments: [], mitigationOptions: [
      { id: "short-tenor", label: "Batasi tenor maksimal 24 bulan agar lunas sebelum pensiun", correct: true, maxTenor: 24 },
      { id: "joint-income", label: "Verifikasi dan gunakan joint income dengan istri usia 45 tahun", correct: true },
      { id: "five-year", label: "Pertahankan tenor 5 tahun tanpa mitigasi pendapatan setelah pensiun", correct: false },
    ],
  },
  {
    id: "ningsih-tunai", caseNumber: 16, name: "Ibu Ningsih", age: 40, gender: "female", category: "yellow",
    job: "Pedagang ayam potong", income: 12_000_000, profile: "Pedagang pasar yang mengelola penghasilan secara tunai.",
    statedPurpose: "Membeli mobil pick-up Rp130 juta untuk usaha keluarga.", truePurpose: "Membeli mobil pick-up operasional usaha dagang dengan arus kas yang selama ini dikelola tunai.",
    purposeDetail: "Murabahah untuk pembelian mobil pick-up senilai Rp130 juta.",
    purposeIsHalal: true, requestedAkad: "Murabahah", acceptableAkads: ["Murabahah"],
    requestedAmount: 130_000_000, requestedTenor: 48, monthlyInstallment: 3_000_000,
    collateral: 130_000_000, collateralDescription: "Mobil pick-up yang dibiayai.",
    kolektibilitas: 1, slikNote: "SLIK bersih/kosong; tidak memiliki riwayat kredit. Mutasi rekening usaha sangat minim.",
    financialNote: "Menyatakan penghasilan bersih Rp12 juta/bulan, tetapi sebagian besar transaksi dikelola tunai; cicilan baru Rp3 juta/bulan.",
    riskNote: "Pendapatan belum sepenuhnya terverifikasi lewat rekening; perlu survei lapangan dan pembuktian arus kas.",
    analysis: "Setujui bersyarat setelah survei langsung ke lokasi dan setor rutin di rekening selama 1–2 bulan.",
    installments: [], mitigationOptions: [
      { id: "onsite-savings", label: "Survei lapak dan minta setoran rutin ke rekening selama 1–2 bulan", correct: true },
      { id: "trust-claim", label: "Terima klaim pendapatan tanpa verifikasi", correct: false },
    ],
  },
  {
    id: "karya-mandiri-collateral", caseNumber: 17, name: "Perwakilan CV Karya Mandiri", age: 40, gender: "male", category: "yellow",
    job: "Perusahaan pelaksana proyek", income: null, baseDsr: 30, profile: "Arus kas perusahaan baik dan DSR awal 30%.",
    statedPurpose: "Modal proyek Musyarakah Rp500 juta.", truePurpose: "Modal proyek mitra dengan nilai agunan belum cukup menutup plafon.",
    purposeDetail: "Pembiayaan Musyarakah untuk modal proyek sebesar Rp500 juta.",
    purposeIsHalal: true, requestedAkad: "Musyarakah", acceptableAkads: ["Musyarakah"],
    requestedAmount: 500_000_000, requestedTenor: 48, monthlyInstallment: 7_500_000,
    collateral: 250_000_000, collateralDescription: "Appraisal SHM di daerah pelosok hanya Rp250 juta.",
    kolektibilitas: 1, slikNote: "Kol 1.",
    financialNote: "Arus kas proyek bagus dan DSR awal 30%; rincian penghasilan tetap tidak dicantumkan.",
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
    statedPurpose: "KPR Syariah Rp350 juta dengan tenor 15 tahun.", truePurpose: "Pembelian rumah dengan komposisi pendapatan yang bergantung pada insentif/kontrak tahunan.",
    purposeDetail: "KPR Syariah untuk rumah tinggal; porsi besar pendapatan berasal dari kontrak/proyek tahunan yang baru satu kali diperpanjang.",
    purposeIsHalal: true, requestedAkad: "Murabahah", acceptableAkads: ["Murabahah"],
    requestedAmount: 350_000_000, requestedTenor: 180, monthlyInstallment: 3_000_000,
    collateral: 350_000_000, collateralDescription: "Rumah yang dibiayai.",
    kolektibilitas: 1, slikNote: "Kol 1. Tidak memiliki utang.",
    financialNote: "Penghasilan Rp12 juta/bulan dan cicilan baru Rp3 juta/bulan, sebagian bergantung pada perpanjangan kontrak tahunan.",
    riskNote: "Kesinambungan pendapatan dari kontrak/proyek tahunan perlu dimitigasi melalui DP minimal 30%.",
    analysis: "Minta kenaikan DP dari 10% menjadi minimal 30%, sehingga plafon disesuaikan maksimal sekitar Rp272 juta.",
    installments: [], mitigationOptions: [
      { id: "dp-30", label: "Naikkan DP menjadi minimal 30% dan sesuaikan plafon", correct: true, maxAmount: 272_000_000 },
      { id: "dp-10", label: "Pertahankan DP 10% tanpa mitigasi risiko PKWT", correct: false },
    ],
  },
  {
    id: "yusuf-musiman", caseNumber: 19, name: "Pak Yusuf", age: 38, gender: "male", category: "yellow",
    job: "Produsen kue kering dan parcel", income: 14_000_000, profile: "Usaha sangat musiman dengan lonjakan penjualan menjelang Ramadan.",
    statedPurpose: "Modal bahan baku usaha musiman Rp80 juta.", truePurpose: "Modal Mudharabah untuk usaha musiman keluarga menjelang Ramadan.",
    purposeDetail: "Pembelian bahan baku produksi musiman menjelang Ramadan.",
    purposeIsHalal: true, requestedAkad: "Mudharabah", acceptableAkads: ["Mudharabah"],
    requestedAmount: 80_000_000, requestedTenor: 12, monthlyInstallment: 4_000_000,
    collateral: null, collateralDescription: "Tidak disebutkan.",
    kolektibilitas: 1, slikNote: "Kol 1.",
    financialNote: "Laba proyek musiman Rp50 juta/bulan menjelang Ramadan, tetapi sekitar Rp2 juta/bulan di bulan biasa.",
    riskNote: "Angsuran tetap Rp4 juta setiap bulan berisiko macet saat musim sepi.",
    analysis: "Gunakan pembayaran musiman/balloon payment; cicilan kecil saat sepi dan pelunasan besar saat musim puncak.",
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
    financialNote: "Penghasilan Rp6,5 juta/bulan dan cicilan baru Rp900 ribu/bulan.",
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
    statedPurpose: "Ekspansi gudang distribusi mitra Rp1 miliar.", truePurpose: "Memperluas distribusi minuman beralkohol dan unit hiburan malam.",
    purposeDetail: "Objek pembiayaan terkait usaha hiburan malam dan distribusi minuman beralkohol.",
    purposeIsHalal: false, requestedAkad: "Musyarakah", acceptableAkads: ["Musyarakah"],
    requestedAmount: 1_000_000_000, requestedTenor: 60, monthlyInstallment: 30_000_000,
    collateral: 3_000_000_000, collateralDescription: "Ruko mewah senilai Rp3 miliar.",
    kolektibilitas: 1, slikNote: "Kol 1.",
    financialNote: "Arus kas proyek bersih Rp150 juta/bulan; agunan Rp3 miliar.",
    riskNote: "Objek usaha mengandung barang haram (khamr/alkohol), meski kemampuan finansial sangat kuat.",
    analysis: "Tolak mutlak karena usaha non-halal tidak dapat dibiayai bank syariah.",
    installments: [], mitigationOptions: noMitigation,
  },
  {
    id: "wati-utang-riba", caseNumber: 22, name: "Ibu Wati", age: 39, gender: "female", category: "red",
    job: "Pedagang baju", income: 5_000_000, profile: "Pedagang dengan beban utang sangat tinggi.",
    statedPurpose: "Mengajukan modal tambahan Rp70 juta.", truePurpose: "Dana akan digunakan untuk melunasi utang rentenir dan Pinjol ilegal.",
    purposeDetail: "Mutasi rekening menunjukkan dana akan langsung dipakai membayar utang riba, bukan modal produktif.",
    purposeIsHalal: false, requestedAkad: "Murabahah", acceptableAkads: ["Murabahah"],
    requestedAmount: 70_000_000, requestedTenor: 36, monthlyInstallment: 2_000_000,
    collateral: null, collateralDescription: "Tidak disebutkan.",
    kolektibilitas: 0, slikNote: "Informasi kolektibilitas SLIK tidak dicantumkan; cicilan eksisting Rp4,5 juta/bulan.",
    financialNote: "Penghasilan bersih Rp5 juta/bulan dengan cicilan yang sudah berjalan Rp4,5 juta/bulan.",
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
    kolektibilitas: 5, slikNote: "SLIK Kol 5 pada KTA bank lain senilai Rp45 juta, belum dibayar sejak dua tahun lalu (write-off/macet).",
    financialNote: "Penghasilan Rp10 juta/bulan; cicilan baru Rp1,2 juta/bulan.",
    riskNote: "Riwayat kredit menunjukkan tunggakan lama yang belum diselesaikan.",
    analysis: "Tolak karena Kol 5 dan tunggakan belum dibayar menunjukkan risiko karakter dan kemauan bayar.",
    installments: [], mitigationOptions: noMitigation,
  },
  {
    id: "kevin-fraud", caseNumber: 24, name: "Kevin", age: 28, gender: "male", category: "red",
    job: "Mengaku manajer pemasaran", income: 18_000_000, profile: "Mengaku bekerja di PT Sejahtera.",
    statedPurpose: "Membeli mobil Rp250 juta.", truePurpose: "Bukti penghasilan dan dokumen pendukung terindikasi dipalsukan.",
    purposeDetail: "Murabahah mobil. Dokumen lampiran mencantumkan penghasilan Rp18 juta/bulan.",
    purposeIsHalal: true, requestedAkad: "Murabahah", acceptableAkads: ["Murabahah"],
    requestedAmount: 250_000_000, requestedTenor: 60, monthlyInstallment: 5_000_000,
    collateral: 250_000_000, collateralDescription: "Mobil yang dibiayai.",
    kolektibilitas: 1, slikNote: "Kol 1.",
    financialNote: "Hasil verifikasi instansi/pihak terkait menyatakan dokumen penghasilan tidak sesuai catatan resmi dan terlihat diedit.",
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
    financialNote: "Hasil trading bulan lalu untung Rp40 juta, bulan ini rugi Rp35 juta; sumber pelunasan bergantung pada spekulasi.",
    riskNote: "Mengandung unsur Maysir/Gharar dan arus kas sumber pembayaran sangat tidak stabil.",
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
    financialNote: "Penghasilan Rp40 juta/bulan.",
    riskNote: "Agunan sengketa waris, cacat hukum dan tidak marketable.",
    analysis: "Tolak karena legalitas agunan bermasalah dan persetujuan ahli waris tidak tersedia.",
    installments: [], mitigationOptions: noMitigation,
  },
  {
    id: "arisan-ponzi", caseNumber: 27, name: "Pengelola Arisan Berantai", age: 40, gender: "male", category: "red",
    job: "Pengelola komunitas investasi", income: null, profile: "Komunitas menjanjikan imbal hasil tetap 15% per bulan.",
    statedPurpose: "Modal kerja komunitas investasi Rp300 juta.", truePurpose: "Operasional perekrutan anggota arisan berantai tanpa produk riil.",
    purposeDetail: "Arus uang berasal dari uang pendaftaran anggota baru; tidak terdapat produk atau aktivitas riil.",
    purposeIsHalal: false, requestedAkad: "Mudharabah", acceptableAkads: ["Mudharabah"],
    requestedAmount: 300_000_000, requestedTenor: 36, monthlyInstallment: 8_000_000,
    collateral: null, collateralDescription: "Tidak disebutkan.",
    kolektibilitas: 0, slikNote: "Informasi SLIK tidak disebutkan.",
    financialNote: "Mutasi rekening komunitas miliaran rupiah, tetapi seluruhnya berasal dari pendaftaran anggota baru tanpa arus kas usaha riil.",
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
    financialNote: "Penghasilan Rp8 juta/bulan; KPR Rp4 juta, motor Rp1,5 juta, KTA Rp2 juta, cicilan baru Rp800 ribu.",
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
    statedPurpose: "Mengajukan modal warung keluarga Rp50 juta.", truePurpose: "Identitasnya dipinjam oleh keponakan yang memiliki SLIK macet untuk menikmati dana.",
    purposeDetail: "Saat disurvei, usaha warung bukan dikelola pemohon; identitas pemohon dipakai keponakan untuk mengajukan pembiayaan.",
    purposeIsHalal: true, requestedAkad: "Murabahah", acceptableAkads: ["Murabahah"],
    requestedAmount: 50_000_000, requestedTenor: 36, monthlyInstallment: 1_500_000,
    collateral: null, collateralDescription: "Tidak disebutkan.",
    kolektibilitas: 0, slikNote: "SLIK pemohon tidak bermasalah, tetapi SLIK keponakan yang menikmati dana tercatat Kol 5.",
    financialNote: "Pembiayaan tidak didukung arus kas usaha milik pemohon; pihak yang menikmati dana adalah keponakannya.",
    riskNote: "Pengajuan topengan membuat pihak yang menggunakan dana tidak terikat kontrak dengan bank.",
    analysis: "Tolak karena identitas pemohon dan pihak yang menikmati pembiayaan tidak sama.",
    installments: [], mitigationOptions: noMitigation,
  },
  {
    id: "tekstil-pailit", caseNumber: 30, name: "Perwakilan PT Tekstil Jaya", age: 48, gender: "male", category: "red",
    job: "Perusahaan tekstil", income: null, profile: "Perusahaan telah merugi dua tahun berturut-turut dan pabrik berhenti beroperasi.",
    statedPurpose: "Mudharabah Rp2 miliar untuk modal pemulihan unit usaha mitra.", truePurpose: "Pembiayaan untuk unit usaha mitra insolven yang sedang digugat PKPU (dipakai membayar pesangon).",
    purposeDetail: "Dana diminta untuk membayar pesangon karyawan unit usaha mitra yang terkena PHK massal.",
    purposeIsHalal: true, requestedAkad: "Mudharabah", acceptableAkads: ["Mudharabah"],
    requestedAmount: 2_000_000_000, requestedTenor: 60, monthlyInstallment: 50_000_000,
    collateral: null, collateralDescription: "Tidak disebutkan.",
    kolektibilitas: 0, slikNote: "Informasi SLIK tidak dicantumkan; unit usaha yang dibiayai sedang digugat PKPU oleh pemasok.",
    financialNote: "Laporan unit usaha dua tahun berturut-turut merugi; pabrik berhenti beroperasi sejak tiga bulan lalu.",
    riskNote: "Unit usaha tujuan pembiayaan insolven dan tidak memiliki prospek pengembalian dana yang memadai.",
    analysis: "Tolak karena entitas usaha tujuan pembiayaan berada dalam kondisi insolven dan operasional telah berhenti.",
    installments: [], mitigationOptions: noMitigation,
  },
];

export type CharacterPersona = {
  id: string;
  name: string;
  age: number;
  gender: "male" | "female";
  job: string;
  profile: string;
  spriteSrc: string;
};

// 12 karakter nasabah HD unik (bukan SVG) dengan nama dan pekerjaan tetap,
// sementara 30 kasus pengajuan pembiayaan diacak agar tidak bisa dihafal.
export const CHARACTER_PERSONAS: CharacterPersona[] = [
  {
    id: "persona-budi",
    name: "Budi",
    age: 32,
    gender: "male",
    job: "PNS Golongan III/c",
    profile: "PNS tetap di instansi pemerintah daerah dengan masa kerja 7 tahun.",
    spriteSrc: "/game/ao-customers/ao-case-01.webp",
  },
  {
    id: "persona-sinta",
    name: "dr. Sinta",
    age: 29,
    gender: "female",
    job: "Dokter umum RS swasta",
    profile: "Dokter umum aktif dengan Surat Izin Praktik (SIP) resmi.",
    spriteSrc: "/game/ao-customers/ao-case-02.webp",
  },
  {
    id: "persona-aminah",
    name: "Ibu Aminah",
    age: 45,
    gender: "female",
    job: "Pemilik toko sembako",
    profile: "Pedagang sembako dan kebutuhan rumah tangga yang telah berjalan 5 tahun.",
    spriteSrc: "/game/ao-customers/ao-case-03.webp",
  },
  {
    id: "persona-hendra",
    name: "Pak Hendra",
    age: 50,
    gender: "male",
    job: "Guru SMA Negeri bersertifikasi",
    profile: "Guru SMA Negeri bersertifikasi dengan pengabdian tetap.",
    spriteSrc: "/game/ao-customers/ao-case-04.webp",
  },
  {
    id: "persona-rina",
    name: "Rina",
    age: 34,
    gender: "female",
    job: "Pengusaha katering sehat",
    profile: "Pengusaha kuliner dan katering diet bersertifikat halal.",
    spriteSrc: "/game/ao-customers/ao-case-05.webp",
  },
  {
    id: "persona-rizal",
    name: "Pak Rizal",
    age: 42,
    gender: "male",
    job: "Pengelola perusahaan logistik",
    profile: "Pengelola jasa kurir dan logistik di CV Maju Logistik.",
    spriteSrc: "/game/ao-customers/ao-case-06.webp",
  },
  {
    id: "persona-ahmad",
    name: "Ahmad",
    age: 28,
    gender: "male",
    job: "Dosen tetap yayasan",
    profile: "Dosen tetap di perguruan tinggi swasta.",
    spriteSrc: "/game/ao-customers/ao-case-07.webp",
  },
  {
    id: "persona-dimas",
    name: "Dimas",
    age: 31,
    gender: "male",
    job: "Ketua kelompok tani padi",
    profile: "Pelaku agribisnis dengan lahan produktif milik keluarga seluas 3 hektare.",
    spriteSrc: "/game/ao-customers/ao-case-08.webp",
  },
  {
    id: "persona-slamet",
    name: "Bapak Slamet",
    age: 48,
    gender: "male",
    job: "Karyawan BUMN",
    profile: "Karyawan BUMN aktif dengan rekam kerja profesional.",
    spriteSrc: "/game/ao-customers/ao-case-09.webp",
  },
  {
    id: "persona-maya",
    name: "drg. Maya",
    age: 30,
    gender: "female",
    job: "Dokter gigi",
    profile: "Dokter gigi praktik aktif selama 4 tahun.",
    spriteSrc: "/game/ao-customers/ao-case-10.webp",
  },
  {
    id: "persona-andi",
    name: "Andi",
    age: 35,
    gender: "male",
    job: "Manajer IT perusahaan swasta",
    profile: "Profesional bidang teknologi informasi di perusahaan swasta.",
    spriteSrc: "/game/ao-customers/ao-case-11.webp",
  },
  {
    id: "persona-sari",
    name: "Sari",
    age: 33,
    gender: "female",
    job: "Apoteker",
    profile: "Tenaga kesehatan apoteker berlisensi resmi.",
    spriteSrc: "/game/ao-customers/ao-case-12.webp",
  },
];

function pairScenarioWithPersona(scenario: Customer, persona: CharacterPersona): Customer {
  return {
    ...scenario,
    personaId: persona.id,
    spriteSrc: persona.spriteSrc,
    name: persona.name,
    age: persona.age,
    gender: persona.gender,
    job: persona.job,
    profile: persona.profile,
  };
}

export const INITIAL_CUSTOMER_ROUND: Customer[] = (() => {
  const scenarios = [
    ...CUSTOMER_BANK.filter((customer) => customer.category === "green").slice(0, 2),
    ...CUSTOMER_BANK.filter((customer) => customer.category === "yellow").slice(0, 2),
    ...CUSTOMER_BANK.filter((customer) => customer.category === "red").slice(0, 2),
  ];
  return scenarios.map((scenario, index) =>
    pairScenarioWithPersona(scenario, CHARACTER_PERSONAS[index % CHARACTER_PERSONAS.length]),
  );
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

  const randomizedScenarios = shuffle(selectedScenarios);
  const selectedPersonas = shuffle(CHARACTER_PERSONAS).slice(0, randomizedScenarios.length);

  return randomizedScenarios.map((scenario, index) =>
    pairScenarioWithPersona(scenario, selectedPersonas[index]),
  );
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
