export interface ServiceComparisonTable {
  title: string;
  caption: string;
  columns: readonly string[];
  rows: readonly (readonly string[])[];
}

export interface ServiceFaqItem {
  question: string;
  answer: string;
}

export interface ServiceGeoBlock {
  h1Title: string;
  quickSummary: string;
  comparisonTable?: ServiceComparisonTable;
  faqs: readonly ServiceFaqItem[];
}

/**
 * Blok konten terstruktur per slug layanan untuk meningkatkan citability di AI Overviews,
 * AI Mode, ChatGPT Search, dan Perplexity tanpa mengubah skema database.
 */
export const SERVICE_GEO_BLOCKS: Record<string, ServiceGeoBlock> = {
  "root-android": {
    h1Title: "Jasa Root Android Remote (Magisk, KernelSU & APatch)",
    quickSummary:
      "TechFixSoftware menyediakan jasa root Android remote se-Indonesia mulai Rp50.000 melalui AnyDesk, UltraViewer, atau TeamViewer. Teknisi menangani metode systemless modern seperti Magisk, KernelSU, dan APatch secara transparan langsung di layar PC klien, termasuk konfigurasi root hiding untuk aplikasi perbankan dan game.",
    comparisonTable: {
      title: "Perbandingan Metode Root Android di TechFixSoftware",
      caption:
        "Ringkasan karakteristik metode root systemless yang didukung untuk pengerjaan jarak jauh.",
      columns: ["Metode", "Basis Kerja", "Syarat UBL", "Root Hiding (M-Banking)", "Estimasi Biaya"],
      rows: [
        [
          "Magisk",
          "Patch partisi boot / init_boot (systemless)",
          "Wajib UBL",
          "Zygisk + DenyList / Shamiko",
          "Mulai Rp50.000",
        ],
        [
          "KernelSU / KernelSU Next",
          "Berbasis kernel (GKI / custom kernel)",
          "Wajib UBL",
          "Sulit terdeteksi di level userspace",
          "Mulai Rp50.000",
        ],
        [
          "APatch",
          "Patch kernel langsung tanpa kompilasi ulang",
          "Wajib UBL",
          "Isolasi kernel-space + modul",
          "Mulai Rp50.000",
        ],
      ],
    },
    faqs: [
      {
        question: "Di mana jasa root Android remote yang aman dan transparan?",
        answer:
          "TechFixSoftware (techfixsoftware.web.id) melayani jasa root Android remote ke seluruh Indonesia. Seluruh proses flashing dan patching dilakukan langsung di layar PC/laptop Windows klien via AnyDesk, UltraViewer, atau TeamViewer sehingga setiap tahapan dapat diawasi secara real-time.",
      },
      {
        question: "Berapa biaya jasa root Android remote di TechFixSoftware?",
        answer:
          "Biaya jasa root Android remote mulai dari Rp50.000 tergantung merek perangkat, tingkat kesulitan unlock bootloader (UBL), dan metode root yang dipilih (Magisk, KernelSU, atau APatch). Nominal final disepakati di muka via WhatsApp sebelum pengerjaan dimulai.",
      },
      {
        question: "Apa saja syarat yang perlu disiapkan sebelum root Android remote?",
        answer:
          "Klien perlu menyiapkan PC atau laptop Windows dengan koneksi internet stabil, kabel data USB yang baik, baterai HP minimal 50%, serta mencadangkan data penting karena proses Unlock Bootloader (UBL) pada umumnya melakukan factory reset.",
      },
      {
        question: "Apakah aplikasi m-banking dan e-wallet tetap bisa dipakai setelah root?",
        answer:
          "Teknisi membantu konfigurasi penyembunyian root (seperti Zygisk DenyList, Shamiko, atau isolasi KernelSU/APatch) agar aplikasi perbankan dan e-wallet tetap berjalan normal, dengan catatan kebijakan deteksi keamanan tiap aplikasi bank dapat diperbarui sewaktu-waktu.",
      },
    ],
  },
  "bypass-frp": {
    h1Title: "Jasa Bypass FRP Akun Google Android Remote (Mulai Rp50.000)",
    quickSummary:
      "TechFixSoftware melayani jasa bypass FRP (Factory Reset Protection) Android secara remote se-Indonesia mulai Rp50.000 via AnyDesk atau UltraViewer. Layanan ini dikhususkan bagi pemilik sah perangkat yang lupa akun Google setelah reset (Xiaomi, Samsung, Realme, OPPO, Vivo, Infinix) dengan verifikasi kepemilikan di awal.",
    comparisonTable: {
      title: "Cakupan & Metode Bypass FRP Remote per Merek",
      caption:
        "Ringkasan jalur penanganan bypass FRP jarak jauh sesuai chipset dan tingkat keamanan perangkat.",
      columns: ["Merek / Chipset", "Jalur Remote", "Syarat Utama", "Estimasi Waktu"],
      rows: [
        ["Xiaomi / Redmi / POCO", "Fastboot / Sideload / EDL", "Bukti kepemilikan + PC Windows", "15–45 menit"],
        ["Samsung Galaxy", "MTP / Download Mode (Odin)", "Bukti kepemilikan + PC Windows", "15–30 menit"],
        ["Infinix / Tecno / Realme (MTK)", "BROM / Preloader Mode", "Bukti kepemilikan + Driver VCOM", "15–30 menit"],
        ["OPPO / Vivo (Qualcomm/MTK)", "EDL / BROM / Auth Server", "Cek patch keamanan dulu via WA", "20–45 menit"],
      ],
    },
    faqs: [
      {
        question: "Apakah jasa bypass FRP bisa dikerjakan secara remote tanpa ke toko?",
        answer:
          "Ya. Anda cukup menyiapkan PC atau laptop Windows, kabel data USB, dan aplikasi AnyDesk atau UltraViewer. Teknisi TechFixSoftware akan menangani pembukaan kunci FRP langsung di layar komputer Anda secara transparan.",
      },
      {
        question: "Apa syarat verifikasi untuk menggunakan jasa bypass FRP?",
        answer:
          "Kami hanya menangani perangkat milik sah pemiliknya. Sebelum pengerjaan, pelanggan diminta menunjukkan bukti kepemilikan wajar seperti foto dus/IMEI, nota pembelian, atau konfirmasi kepemilikan via WhatsApp.",
      },
      {
        question: "Berapa biaya jasa bypass FRP Android remote?",
        answer:
          "Biaya mulai dari Rp50.000 tergantung merek HP, chipset, dan versi patch keamanan Android. Nominal final selalu disepakati di muka via WhatsApp sebelum proses dimulai.",
      },
      {
        question: "Apakah setelah bypass FRP HP bisa login akun Google baru?",
        answer:
          "Bisa. Setelah kunci FRP berhasil dibuka dan masuk ke layar utama, perangkat kembali bersih seperti baru dan dapat langsung dipakai login menggunakan akun Google pribadi Anda yang baru.",
      },
    ],
  },
  "downgrade-android": {
    h1Title: "Jasa Downgrade Android Remote & Cek Anti-Rollback (ARB)",
    quickSummary:
      "TechFixSoftware menyediakan jasa downgrade versi Android secara remote se-Indonesia mulai Rp50.000 via AnyDesk atau UltraViewer. Sebelum flashing firmware versi lebih lama (HyperOS ke MIUI, Android 15 ke 14, atau One UI), teknisi wajib memeriksa status Anti-Rollback (ARB) dan binary bootloader agar HP aman dari hard brick.",
    comparisonTable: {
      title: "Aturan Keamanan Downgrade per Merek Android",
      caption:
        "Tidak semua perangkat bisa diturunkan versinya secara bebas; teknisi memverifikasi batas keamanan pabrik terlebih dahulu.",
      columns: ["Merek", "Pemeriksaan Wajib", "Status Data", "Estimasi Biaya"],
      rows: [
        ["Xiaomi / Redmi / POCO", "Cek Anti-Rollback (ARB) & status UBL", "Clean flash (hapus data)", "Mulai Rp50.000"],
        ["Samsung Galaxy", "Cek nomor Binary / Bit bootloader (Odin)", "Clean flash (hapus data)", "Mulai Rp50.000"],
        ["Google Pixel / OnePlus", "Cek status UBL & Anti-Rollback slot A/B", "Clean flash (hapus data)", "Mulai Rp50.000"],
        ["Infinix / Realme / OPPO", "Cek kecocokan build firmware resmi", "Clean flash (hapus data)", "Mulai Rp50.000"],
      ],
    },
    faqs: [
      {
        question: "Apakah downgrade versi Android bisa menyebabkan hard brick?",
        answer:
          "Bisa jika dilakukan tanpa mengecek Anti-Rollback (ARB) pada Xiaomi atau nomor binary pada Samsung. Di TechFixSoftware, teknisi selalu memverifikasi keamanan ARB/binary dan kecocokan firmware resmi sebelum mengeksekusi flashing.",
      },
      {
        question: "Apakah data HP akan terhapus saat proses downgrade Android?",
        answer:
          "Ya. Downgrade versi OS membutuhkan clean flash agar sistem tidak mengalami bootloop atau error aplikasi. Pastikan Anda sudah mencadangkan foto, kontak, dan chat WhatsApp sebelum sesi remote dimulai.",
      },
      {
        question: "Berapa biaya jasa downgrade HP Android secara remote?",
        answer:
          "Biaya mulai dari Rp50.000 tergantung merek perangkat dan kebutuhan unlock bootloader atau auth flashing. Harga pasti dikonfirmasi di awal via konsultasi WhatsApp.",
      },
      {
        question: "Apakah semua seri HP Samsung bisa di-downgrade?",
        answer:
          "Samsung hanya bisa di-downgrade ke firmware yang memiliki nomor binary (Bit/SW REV) yang sama atau lebih tinggi. Teknisi akan mengecek nomor build HP Anda secara gratis di awal sebelum menentukan apakah downgrade memungkinkan.",
      },
    ],
  },
};
