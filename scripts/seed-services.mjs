import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";

// Simple .env.local / .env loader if dotenv is not installed
function loadEnv() {
  const envFiles = [".env.local", ".env"];
  for (const file of envFiles) {
    const fullPath = path.resolve(process.cwd(), file);
    if (fs.existsSync(fullPath)) {
      const content = fs.readFileSync(fullPath, "utf-8");
      for (const line of content.split("\n")) {
        const trimmed = line.trim();
        if (trimmed && !trimmed.startsWith("#")) {
          const eqIdx = trimmed.indexOf("=");
          if (eqIdx !== -1) {
            const key = trimmed.slice(0, eqIdx).trim();
            const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
            if (!process.env[key]) {
              process.env[key] = val;
            }
          }
        }
      }
    }
  }
}

loadEnv();

const prisma = new PrismaClient();

const PRICE = "mulai dari Rp50.000";

// Konten diambil dari repo situs lama (github.com/DimasAkbarF/techfixsoftware):
// src/data/services.ts, src/data/serviceFaq.ts, src/data/author.ts.
// Tidak ada fakta baru yang ditambahkan di sini.
const services = [
  {
    slug: "root-android",
    name: "Root Android",
    category: "System Modification",
    icon: "IconBrandAndroid",
    sortOrder: 1,
    description: "Layanan Jasa Root Android & HP Online di TechFix Software hadir sebagai solusi profesional bagi Anda yang membutuhkan hak akses superuser (su) penuh secara aman, terkontrol, dan dengan upaya memperkecil risiko kerusakan sistem permanen. Berbeda dengan konter servis konvensional yang kerap menggunakan tool berbahaya atau mengharuskan Anda meninggalkan HP berhari-hari, seluruh proses di TechFix Software dikerjakan langsung secara online via remote AnyDesk di hadapan Anda.\n\nKami menerapkan rekayasa systemless root modern menggunakan Magisk v27+, KernelSU (GKI Linux kernel-level), atau APatch. Metode ini bekerja murni pada ramdisk boot.img atau init_boot.img tanpa pernah memodifikasi partisi sistem (/system atau /vendor) yang read-only. Hasilnya, integritas firmware bawaan pabrik tetap terjaga utuh, ponsel terhindar dari resiko hard brick, dan perangkat umumnya bisa di-unroot kembali ke standar pabrik kapan saja jika diperlukan.\n\nSelain melayani asistensi online jarak jauh via AnyDesk ke seluruh pelosok Indonesia, TechFix Software juga melayani konsultasi dan penanganan jasa root Android langsung secara tatap muka (onsite) untuk pengguna di area Rangkasbitung, Kabupaten Lebak, Banten, dan sekitarnya dengan konfirmasi jadwal via WhatsApp.\n\nLayanan ini dirancang untuk menjawab berbagai kebutuhan nyata pengguna Android di Indonesia:\n- Pengguna dengan kebutuhan kustomisasi sistem yang sah pada perangkat yang kompatibel.\n- Pengguna yang paham risiko: root dapat membuat sebagian aplikasi perbankan atau e-wallet menolak dibuka. Kami menjelaskan risikonya secara jujur dan menyarankan HP terpisah.\n- Aplikasi kerja yang sensitif root: kompatibilitas bisa berubah sewaktu-waktu tanpa jaminan dari pengembang aplikasi.\n- Pembersihan Bloatware & Iklan Bawaan: Hapus tuntas aplikasi sistem yang rakus penyimpanan dan memicu lag (seperti MSA dan GetApps pada MIUI/HyperOS, atau Palm Store pada Transsion Infinix/Tecno).\n- Backup Menyeluruh Level Partisi: Mengamankan seluruh data game dan aplikasi kerja via Swift Backup atau Neo Backup tanpa kehilangan progres saat ganti perangkat.\n- Tuning Audio & Performa Gaming: Instalasi modul audiophile Viper4Android FX / Dolby Atmos serta bypass thermal throttling untuk unlock framerate 90Hz/120Hz yang stabil.\n\nBiaya jasa root Android di TechFix Software sangat terjangkau, transparan, dan kompetitif sesuai dengan merek perangkat dan paket modul yang dipilih. Sebelum pengerjaan dimulai, teknisi kami selalu melakukan backup stock boot.img orisinal sebagai jaminan proteksi anti-bootloop. Konsultasi kelayakan dan verifikasi tipe chipset gratis di awal.\n\n## Penyebab Umum\n- Kebutuhan hak akses superuser (su binary) untuk menjalankan modul kustomisasi dan otomatisasi sistem.\n- Beban penyimpanan internal dan RAM yang terkuras oleh tumpukan aplikasi bloatware dan adware bawaan vendor.\n- Kegagalan instalasi modul root secara mandiri yang memicu bootloop atau status Play Integrity gagal (FAIL).\n- Kebutuhan kustomisasi performa CPU/GPU dan profil audio yang tidak difasilitasi oleh firmware standar pabrik.\n\n## Untuk Siapa Layanan Ini\n- Pengguna yang memahami risiko root dan kompatibilitas aplikasi sensitif root.\n- Pengguna yang ingin membersihkan bloatware, mengoptimalkan kinerja hardware, atau melakukan backup data menyeluruh.\n- Pemilik HP Android yang bootloadernya sudah di-unlock (UBL) atau tipe perangkat yang mendukung proses unlock.\n- Pengguna yang menginginkan root systemless bersih dengan kemampuan unroot kembali ke setelan pabrik sewaktu-waktu.\n\n## Bukan untuk Kasus Ini\n- Perangkat dengan bootloader yang dikunci permanen oleh operator luar negeri (misal sebagian varian US Carrier Verizon/AT&T).\n- Pengguna yang tidak memiliki akses ke PC/laptop dengan kabel USB untuk sesi remote AnyDesk.\n- Pengguna yang menolak verifikasi kompatibilitas firmware sebelum proses eksekusi.\n\n## Cakupan Pengerjaan\n- Jasa root Android online remote untuk perangkat yang didukung.\n- Pemasangan modul kustomisasi yang dipilih bersama pengguna, dengan penjelasan risiko kompatibilitas.\n- Pembersihan total iklan dan bloatware bawaan pabrik (Xiaomi HyperOS, MIUI, Infinix XOS, Samsung One UI).\n- Instalasi modul audio tingkat studio (Viper4Android FX, Dolby Atmos, JamesDSP).\n- Tweak kernel dan pelepasan thermal limit untuk meningkatkan kestabilan FPS gaming Android.\n- Pencadangan dan migrasi partisi data aplikasi penting via Swift Backup.\n- Jasa unroot bersih untuk mengembalikan perangkat ke kondisi standar pabrik sebelum klaim garansi atau penjualan unit.\n\n## Perangkat yang Didukung\n- Xiaomi / Poco / Redmi (MIUI & HyperOS)\n- Samsung Galaxy (One UI, Knox Patching)\n- Google Pixel (Factory Image Patching)\n- Infinix & Tecno (Transsion HiOS & XOS)\n- Realme / Oppo / OnePlus (OxygenOS)\n- Motorola & Asus ROG / Zenfone\n- Chipset: Qualcomm Snapdragon (semua seri), MediaTek Dimensity & Helio, Google Tensor (Pixel 6 - 9 Pro), Samsung Exynos (model tertentu)\n- Estimasi waktu: 30 – 45 Menit via Remote AnyDesk\n\n## Proses Pengerjaan\n- Konsultasi Gratis via WhatsApp: Sampaikan merek, model HP, versi Android, dan tujuan utama Anda melakukan root.\n- Cek Kompatibilitas & Status Bootloader: Teknisi memverifikasi apakah bootloader sudah terbuka dan ketersediaan boot image yang cocok.\n- Persiapan Alat & Koneksi Remote: Anda menyambungkan HP ke laptop via USB dan membuka AnyDesk.\n- Pencadangan Stock Boot Image: Teknisi mencadangkan partisi boot original ke PC Anda sebagai proteksi anti-bootloop.\n- Patching & Flashing Systemless: Eksekusi patching ramdisk via Magisk atau KernelSU dan flashing via Fastboot interface.\n- Setup Modul & Verifikasi: Pemasangan modul sesuai kebutuhan dan pengecekan hasil sebelum serah terima.\n\n## Penjelasan Teknis\n### Arsitektur Root Modern: Magisk Systemless, KernelSU GKI, & APatch\nMetode root di TechFix Software meninggalkan cara lama yang merusak partisi /system. Kami memanfaatkan teknologi systemless modern yang bekerja di ramdisk boot.img atau kernel level. Dengan pendekatan ini, partisi sistem tetap dalam kondisi read-only asli, proteksi integritas Android Verified Boot (AVB) dikelola dengan benar, dan perangkat dapat di-unroot kembali ke kondisi pabrik tanpa jejak modifikasi kapan pun Anda inginkan.\n- Ekstraksi dan verifikasi SHA256 boot.img orisinal yang sesuai dengan nomor build firmware aktif.\n- Injeksi Magisk v27+ systemless ramdisk atau integrasi KernelSU langsung pada Generic Kernel Image (GKI Linux 5.10+).\n- Flashing partisi boot atau init_boot melalui protokol Android Fastboot interface dengan cadangan file tersimpan aman di PC Anda.\n\n### Kompatibilitas Aplikasi & Play Integrity\nSebagian aplikasi (termasuk perbankan dan aplikasi kerja) memeriksa integritas perangkat. Setelah root, perilaku aplikasi tersebut bisa berubah dan dapat berubah kapan saja mengikuti pembaruan aplikasi atau Google Play Integrity. Kami tidak menjamin kompatibilitas aplikasi tertentu, dan kami menjelaskan kondisi ini sebelum pengerjaan.\n- Cek status Play Integrity sebelum dan sesudah root sebagai acuan.\n- Jelaskan kemungkinan aplikasi yang menolak dibuka sebelum eksekusi.\n- Sarankan HP terpisah untuk aplikasi keuangan yang wajib berjalan normal.\n\n### Standar Keamanan Anti-Bootloop: Protokol Cadangan Stock Image\nPrinsip utama pengerjaan di TechFix Software adalah meminimalkan risiko permanent brick. Sebelum perintah flashing dieksekusi, teknisi kami selalu memverifikasi ketersediaan dan mencadangkan file boot.img stok asli. Jika terjadi ketidaksesuaian kernel yang menyebabkan perangkat gagal booting, teknisi dapat langsung memulihkan partisi stock boot dalam hitungan detik sehingga ponsel kembali menyala normal.\n\n## Hal yang Perlu Diketahui\n- Boot image bawaan pabrik dicadangkan terlebih dahulu untuk memperkecil risiko kerusakan permanen. Risiko tidak bisa dihilangkan sepenuhnya dan hasilnya bergantung pada kondisi perangkat.\n- Jika bootloader belum di-unlock (UBL), prosedur unlock resmi OEM akan memicu factory reset data internal.\n- Standar Google Play Integrity bersifat dinamis sehingga penyesuaian modul berkala mungkin diperlukan di masa mendatang.\n- Status garansi software pabrikan berpotensi terpengaruh bergantung pada kebijakan masing-masing produsen.\n- Kami transparan mengenai setiap tahapan teknis dan tidak pernah meminta akses akun pribadi atau perbankan Anda.\n\n## Pertanyaan Umum\n### Berapa biaya jasa root Android di TechFix Software?\nBiaya tergantung merek, tipe, dan tingkat kesulitan; dikonfirmasi sebelum pengerjaan dimulai. Konsultasi awal gratis.\n\n### Apakah data foto dan chat WhatsApp akan hilang saat HP di-root?\nJika bootloader HP Anda sudah dalam status unlock (UBL), proses root systemless menggunakan Magisk atau KernelSU TIDAK menghapus data pribadi Anda sama sekali. Namun jika bootloader masih terkunci dan harus di-unlock terlebih dahulu, prosedur resmi OEM akan menghapus memori internal sehingga teknisi kami akan memandu Anda melakukan backup data menyeluruh sebelum eksekusi.\n\n### Apakah HP yang di-root masih bisa membuka aplikasi M-Banking?\nTidak ada jaminan. Aplikasi perbankan dan e-wallet dapat menolak dibuka di HP yang sudah di-root, dan perilakunya bisa berubah sewaktu-waktu mengikuti pembaruan aplikasi. Kami menjelaskan risiko ini sebelum pengerjaan dan menyarankan HP terpisah untuk aplikasi keuangan.\n\n### Apakah root HP cocok untuk aplikasi kerja yang sensitif root?\nKompatibilitas aplikasi kerja tergantung perangkat dan pembaruan aplikasinya, dan bisa berubah kapan saja tanpa jaminan. Sebelum root, kami menjelaskan kemungkinan dampaknya. Baca artikel risiko root untuk aplikasi kerja di panduan kami.\n\n### Apakah HP yang sudah di-root bisa di-unroot kembali ke kondisi standar pabrik?\nUmumnya bisa. Karena kami menggunakan metode systemless root modern (Magisk atau KernelSU) tanpa merusak partisi sistem asli, perangkat umumnya dapat dikembalikan ke kondisi unroot mendekati pabrik kapan saja cukup dengan me-restore file boot image asli atau melalui menu unroot di aplikasi manajer.\n\n### Bagaimana proses pengerjaan jasa root online via remote AnyDesk?\nProses sangat praktis: Anda cukup menyiapkan laptop/PC dengan koneksi internet dan kabel data USB. Teknisi kami akan terhubung via AnyDesk untuk memandu dan mengeksekusi patching boot image serta instalasi modul di hadapan Anda secara transparan dalam waktu 30-45 menit. Anda tidak perlu repot keluar rumah atau meninggalkan HP di konter.\n\n### Apakah melayani jasa root Android langsung di Rangkasbitung (tatap muka)?\nYa, bagi Anda yang berdomisili di Rangkasbitung, Kabupaten Lebak, Banten dan sekitarnya, kami melayani penanganan tatap muka (onsite) dengan konfirmasi jadwal terlebih dahulu via WhatsApp. Bagi pelanggan di luar Rangkasbitung atau luar kota, layanan jasa root dilakukan secara online remote via AnyDesk.",
    symptoms: [
      "Ingin memasang modul kustomisasi sistem yang sah dengan pendampingan teknisi.",
      "Aplikasi tertentu menolak dibuka setelah HP di-root. Ini risiko umum, bukan sesuatu yang dijamin bisa dihindari.",
      "Ingin membersihkan aplikasi bawaan pabrik (bloatware) dan iklan sistem yang membuat HP lambat dan memori penuh.",
      "Membutuhkan backup penuh data aplikasi dan progres game secara offline menggunakan Swift Backup atau Neo Backup.",
      "Ingin meningkatkan kualitas suara dengan modul Viper4Android atau bypass thermal throttling untuk gaming.",
      "Perangkat mengalami bootloop atau stuck logo setelah gagal memasang Magisk atau modul root secara mandiri.",
      "Membutuhkan jasa root remote terpercaya yang dipandu langsung oleh teknisi berpengalaman tanpa harus keluar rumah."
    ],
    preparation: [
      "PC atau laptop berbasis Windows dengan koneksi internet yang stabil.",
      "Kabel data USB original atau berkualitas tinggi yang mendukung transfer data lancar.",
      "Baterai ponsel terisi minimal 50% untuk keamanan suplai daya selama proses.",
      "Aplikasi AnyDesk terpasang di PC/laptop untuk sesi asistensi remote.",
      "Pencadangan data penting terlebih dahulu jika bootloader perangkat belum dalam status unlock (UBL)."
    ],
  },
  {
    slug: "unlock-bootloader",
    name: "Unlock Bootloader",
    category: "System Modification",
    icon: "IconShieldCheck",
    sortOrder: 2,
    description: "Unlock bootloader adalah langkah awal yang menjadi pintu masuk menuju proses teknis Android tingkat lanjut seperti root, custom recovery, atau custom ROM. Tidak semua perangkat dapat di-unlock secara resmi. Kebijakan unlock berbeda-beda antar merek, dan pada sebagian besar perangkat prosesnya otomatis menghapus data atau berdampak pada garansi. Tim kami membantu Anda memahami apakah perangkat Anda mendukung proses ini, apa konsekuensinya, dan bagaimana menjalankannya dengan benar.\n\n## Penyebab Umum\n- Kebijakan keamanan OEM yang mengunci verifikasi tanda tangan partisi (Signature Verification).\n- Kebutuhan persiapan memasang Custom Recovery (TWRP/OrangeFox), Root Magisk, atau Ganti ROM.\n- Kendala limit kuota harian atau error perizinan akun resmi Xiaomi Community pada sistem HyperOS.\n- Perangkat terjebak error 'Device is locked' saat mencoba instalasi pembaruan firmware pihak ketiga.\n\n## Untuk Siapa Layanan Ini\n- Pengguna yang berencana melakukan root, pasang TWRP, atau custom ROM.\n- Pemilik perangkat yang merek dan chipsetnya mendukung pembukaan bootloader.\n\n## Bukan untuk Kasus Ini\n- Pengguna yang tidak bersedia seluruh data memori internalnya terhapus (factory reset).\n- Perangkat dengan bootloader yang dikunci mati secara hardware oleh pabrikan.\n\n## Cakupan Pengerjaan\n- Ingin mempersiapkan perangkat untuk root atau custom ROM.\n- Ingin memasang custom recovery (TWRP/OrangeFox).\n- Membutuhkan penjelasan apakah perangkat bisa di-unlock secara resmi.\n- Mengalami kendala saat mencoba proses unlock sendiri.\n\n## Perangkat yang Didukung\n- Xiaomi / Poco / Redmi (MIUI & HyperOS Global/ID/China)\n- Google Pixel (Semua varian non-carrier-locked)\n- OnePlus & Motorola\n- Transsion (Infinix & Tecno varian tertentu)\n- Sony Xperia & Asus Zenfone / ROG Phone\n- Chipset: Qualcomm Snapdragon, MediaTek Helio & Dimensity, Google Tensor\n- Estimasi waktu: 20 – 45 Menit (Asistensi Bind Akun & Eksekusi Fastboot)\n\n## Proses Pengerjaan\n- Hubungi CS dan jelaskan merek serta model spesifik perangkat.\n- CS mengecek kebijakan dan metode unlock untuk varian Anda.\n- Proses, konsekuensi data, dan langkah dibahas secara terbuka.\n- Kesepakatan metode dan waktu eksekusi dicapai.\n- Perangkat disiapkan sesuai panduan CS.\n- Proses dijalankan dengan panduan remote aman.\n\n## Penjelasan Teknis\n### Prosedur Unlock Resmi vs Kebijakan Vendor Android\nUnlock Bootloader (UBL) adalah proses membuka kunci cryptographical pada partisi aboot/xbl/abl. Ketika bootloader tidak terkunci, kernel mengizinkan eksekusi boot image pihak ketiga. Setiap vendor memiliki alur resmi yang berbeda: Xiaomi menggunakan Mi Unlock Tool dengan persyaratan pengikatan Mi Account dan kartu SIM aktif; Google Pixel dan OnePlus menggunakan perintah Fastboot murni (fastboot flashing unlock); sementara Motorola membutuhkan kode token resmi.\n- Verifikasi status OEM Unlocking di Developer Options dan driver Android Bootloader Interface pada Windows.\n- Asistensi mengatasi kendala 'Error 20091 / Account not bound' dan antrean akun Xiaomi HyperOS.\n- Pengecekan device identifier token dan eksekusi unlock via fastboot dengan upaya memperkecil risiko soft brick.\n\n### Protokol Keamanan Data & Factory Reset Otomatis\nSesuai regulasi keamanan Android (Android Verified Boot / AVB), eksekusi perintah unlock bootloader akan menghapus cryptographic keys pada partisi userdata, yang secara otomatis memicu factory reset penuh. Kami mewajibkan dan memandu backup seluruh file pribadi (foto, chat WhatsApp, dokumen) sebelum tombol konfirmasi dieksekusi.\n\n## Hal yang Perlu Diketahui\n- Unlock bootloader menghapus seluruh data perangkat pada prosedur standar Android.\n- Garansi pabrik berpotensi terpengaruh tergantung kebijakan masing-masing merek.\n- Sebagian merek mewajibkan periode antrean akun resmi sebelum proses eksekusi.\n- Tidak ada janji kelulusan sebelum tipe chipset dievaluasi.",
    symptoms: [
      "Perangkat masih dalam status bootloader terkunci sehingga menolak custom boot image.",
      "Gagal saat mencoba proses Unlock Bootloader mandiri di fastboot.",
      "Membutuhkan panduan pengikatan akun vendor (misal Mi Account) untuk izin unlock."
    ],
    preparation: [
      "Kabel USB berkualitas dan PC/laptop dengan Windows.",
      "Koneksi internet stabil.",
      "Baterai terisi minimal 50%.",
      "Memahami bahwa proses unlock menghapus data internal (backup terlebih dahulu)."
    ],
  },
  {
    slug: "fix-bootloop",
    name: "Fix Bootloop",
    category: "Repair & Pemulihan",
    icon: "IconRefreshAlert",
    sortOrder: 3,
    description: "Bootloop adalah kondisi ketika perangkat Android gagal menyelesaikan proses booting, entah berhenti di logo, restart berulang tanpa henti, atau mental kembali ke recovery. Penyebabnya beragam: update sistem yang terputus, memori internal penuh, modifikasi software yang bentrok, atau partisi sistem korup. Layanan Fix Bootloop membantu Anda mengidentifikasi kemungkinan penyebab pada perangkat tertentu dan menentukan langkah pemulihan yang paling masuk akal.\n\n## Penyebab Umum\n- Pembaruan sistem OTA (Over The Air) yang terinterupsi atau korup saat proses instalasi partisi.\n- Kapasitas penyimpanan memori internal (userdata) yang penuh sehingga sistem gagal membuat cache boot.\n- Konflik modul Magisk, Xposed/LSPosed, atau patch kernel yang tidak kompatibel dengan versi Android terpasang.\n- Kerusakan partisi super (system, vendor, product, odm) akibat salah mengeksekusi file update atau flashing mandiri.\n\n## Untuk Siapa Layanan Ini\n- Ponsel yang mengalami kegagalan sistem setelah update, crash, atau modifikasi.\n- Pengguna yang ingin memulihkan perangkat agar bisa menyala normal kembali.\n\n## Bukan untuk Kasus Ini\n- Kerusakan hardware fisik seperti chip eMMC/UFS mati permanen atau IC power short.\n\n## Cakupan Pengerjaan\n- HP berhenti di logo merek dan tidak masuk ke sistem.\n- Perangkat restart berulang sebelum selesai boot.\n- Muncul error setelah update sistem.\n- Masalah boot dimulai setelah mencoba modifikasi atau root.\n- Butuh konsultasi apakah kondisi data masih bisa diupayakan selamat.\n\n## Perangkat yang Didukung\n- Xiaomi / Poco / Redmi (MIUI & HyperOS)\n- Samsung Galaxy (One UI, seri A, M, S, Z)\n- Oppo & Realme (ColorOS & Realme UI)\n- Vivo & iQOO (Funtouch OS & OriginOS)\n- Infinix, Tecno, & Itel (Transsion XOS/HiOS)\n- Google Pixel, Asus ROG/Zenfone, & Motorola\n- Chipset: Qualcomm Snapdragon (semua seri), MediaTek Dimensity & Helio (termasuk BROM repair), Samsung Exynos (semua generasi), Unisoc T-Series / Spreadtrum, Google Tensor\n- Estimasi waktu: 30 – 60 Menit via Remote AnyDesk\n\n## Proses Pengerjaan\n- Hubungi CS dan jelaskan gejala serta kronologi awal masalah.\n- CS melakukan asesmen awal atas kemungkinan penyebab software.\n- Diskusi opsi pemulihan dan potensi dampaknya terhadap data.\n- Persetujuan atas metode penanganan yang disepakati bersama.\n- Persiapan perangkat dan software pendukung sesuai instruksi.\n- Proses pemulihan dijalankan dan dipantau hingga unit menyala.\n\n## Penjelasan Teknis\n### Diagnosis Tingkat Rendah & Penyelamatan Data (Data Preservation)\nPada kasus bootloop, prinsip utama TechFix Software adalah mengupayakan keselamatan data bila kondisi enkripsi partisi userdata masih memungkinkan. Kami membedakan apakah ponsel mengalami Soft Bootloop (hanya crash Zygote framework) atau Hard Bootloop (partisi kernel/fstab korup). Jika memungkinkan, kami menerapkan metode dirty flash atau flashing firmware stok non-wipe tanpa menghapus direktori pengguna.\n- Identifikasi status respon perangkat melalui Fastboot Mode, Samsung Download Mode, atau Recovery.\n- Verifikasi kode nomor model (product board ID) dan region firmware (misalnya ID, Global, EEA, RU) untuk mencegah salah flashing.\n- Eksekusi pemulihan partisi sistem secara presisi dipantau langsung di layar komputer Anda.\n\n### Penanganan Khusus Xiaomi HyperOS & Samsung Odin\nUntuk perangkat Xiaomi modern yang terjebak 'The system has been destroyed' atau recovery loop 'NV Data is Corrupted', teknisi kami menggunakan prosedur penulisan partisi fastboot clean. Pada perangkat Samsung yang stuck di logo Knox, kami menggunakan firmware resmi 4-file (BL, AP, CP, CSC/HOME_CSC) melalui jalur Odin resmi untuk memulihkan integritas signature sistem tanpa memicu knox void palsu.\n\n## Hal yang Perlu Diketahui\n- Hasil pemulihan dinilai secara jujur setelah pemeriksaan tipe dan respon unit.\n- Data berpotensi hilang tergantung tingkat kerusakan partisi userdata.\n- Percobaan flashing acak tanpa panduan berisiko memperburuk kondisi bootloop.\n- Metode penanganan disesuaikan dengan status bootloader perangkat.",
    symptoms: [
      "HP berhenti di logo merek dan tidak pernah masuk ke layar kunci.",
      "Perangkat restart terus-menerus setiap beberapa detik atau menit.",
      "Ponsel mendadak mati dan hanya menampilkan logo setelah update sistem.",
      "HP masuk ke menu recovery bawaan dan menampilkan error sistem."
    ],
    preparation: [
      "Kabel USB dan PC/laptop dengan internet stabil.",
      "Baterai perangkat terisi (hubungkan ke charger jika perlu).",
      "Informasi kronologi: kapan masalah mulai terjadi dan apa aktivitas terakhir.",
      "Memahami bahwa pemulihan bootloop memprioritaskan pemulihan sistem operasi."
    ],
  },
  {
    slug: "unbrick",
    name: "Unbrick / Pemulihan Soft Brick",
    category: "Repair & Pemulihan",
    icon: "IconFlame",
    sortOrder: 4,
    description: "Soft brick adalah kondisi ketika perangkat tidak dapat masuk ke sistem operasi normal karena kerusakan software tingkat rendah, biasanya setelah flashing yang salah file, interupsi daya saat penulisan partisi, atau firmware region berbeda. Layanan Unbrick melakukan asesmen kondisi respon perangkat, menjelaskan kemungkinan pemulihan secara jujur, dan menjalankan prosedur pemulihan darurat bila hardware masih merespons.\n\n## Penyebab Umum\n- Flashing firmware yang salah model, salah varian SoC, atau salah kode board produk.\n- Pemadaman listrik atau kabel USB terputus saat proses penulisan partisi bootloader primer (xbl, abl, sbl1).\n- Downgrade firmware yang melanggar indeks Anti-Rollback (ARB) hardware pabrikan.\n- Kerusakan Master Boot Record atau GUID Partition Table (GPT) tingkat rendah.\n\n## Untuk Siapa Layanan Ini\n- Perangkat yang mengalami kegagalan parah pasca oprek, flash gagal, atau pemadaman listrik saat flashing.\n- Perangkat yang port USB-nya masih merespons saat dicolokkan ke komputer.\n\n## Bukan untuk Kasus Ini\n- Perangkat yang motherboard-nya rusak fisik terbakar, konslet kena air, atau chip memori pecah.\n\n## Cakupan Pengerjaan\n- Perangkat tidak bisa boot setelah flashing firmware yang salah.\n- Modifikasi software gagal dan perangkat tidak merespons layar.\n- Butuh penilaian apakah kondisi masih dapat dipulihkan melalui jalur software.\n- Ingin memahami opsi pemulihan sebelum memutuskan tindakan hardware.\n\n## Perangkat yang Didukung\n- Xiaomi / Poco / Redmi\n- Samsung Galaxy (Download Mode unbrick)\n- Realme / Oppo / OnePlus\n- Vivo & iQOO\n- Infinix & Tecno (MediaTek Transsion)\n- Asus ROG Phone & Zenfone\n- Chipset: Qualcomm Snapdragon (Protokol Emergency Download EDL 9008 Sahara / Firehose), MediaTek Dimensity & Helio (Mode Boot ROM BROM / Preloader SLA & DAA), Samsung Exynos (Emergency UART / EUB Mode), Unisoc Spreadtrum (SPRD Protocol)\n- Estimasi waktu: 45 – 90 Menit via Remote AnyDesk\n\n## Proses Pengerjaan\n- Hubungi CS dan jelaskan riwayat lengkap kejadian sebelum perangkat brick.\n- CS mengidentifikasi apakah port USB di komputer masih membaca sinyal perangkat.\n- Diskusi terbuka mengenai peluang keberhasilan, risiko, dan estimasi waktu.\n- Persetujuan bersama untuk memulai proses flashing darurat.\n- Proses recovery dijalankan dengan panduan teknis intensif.\n\n## Penjelasan Teknis\n### Protokol Pemulihan Qualcomm EDL 9008 & MediaTek BROM\nKetika ponsel mengalami Soft Brick parah dan tidak merespons tombol fisik maupun layar (layar hitam pekat), prosesor SoC masuk ke mode darurat pabrik. Pada chipset Qualcomm, SoC masuk ke mode Emergency Download (EDL) dengan ID perangkat 'Qualcomm HS-USB QDLoader 9008'. Pada MediaTek, SoC mengeksekusi Boot ROM (BROM) menunggu komunikasi handshake via USB. Di TechFix Software, kami memiliki alat diagnostik dan file programmer (firehose ELF/MBN dan DA payload) yang tepat untuk menulis ulang partisi vital tanpa membongkar motherboard jika testpoint tidak diwajibkan.\n- Verifikasi komunikasi handshake COM Port pada Device Manager komputer Anda.\n- Injeksi payload programmer sah untuk menginisialisasi controller RAM (LPDDR) dan penyimpanan eMMC/UFS.\n- Flashing partisi partisi kritis: partition-table (gpt.bin), xbl, abl, boot, dan recovery.\n- Menghidupkan kembali display dan mengembalikan unit ke status Fastboot normal.\n\n### Transparansi Pembedaan Soft Brick vs Hard Brick Fisik\nKami menjunjung tinggi etika transparansi. Jika saat pengetesan USB port sama sekali tidak mengeluarkan respon hardware (0 ampere pada USB tester atau tidak ada suara connect di Windows), kami akan menyatakan secara jujur bahwa unit mengalami kerusakan hardware (IC Power short, chip UFS mati, atau kerusakan jalur PCB) sehingga Anda tidak membuang waktu dan biaya untuk tindakan software yang sia-sia.\n\n## Hal yang Perlu Diketahui\n- Tidak semua kondisi brick dapat dipulihkan hanya lewat jalur software.\n- Kondisi soft brick mewajibkan penulisan ulang partisi yang menghapus data.\n- Hasil dan kelayakan dinilai secara transparan setelah uji respon driver di PC.",
    symptoms: [
      "HP layar hitam pekat atau hanya bergetar sesaat setelah salah flash.",
      "Perangkat terdeteksi di komputer sebagai port darurat (EDL 9008, BROM, VCOM, atau Download Mode).",
      "Lampu notifikasi berkedip tetapi layar tidak menampilkan gambar sama sekali."
    ],
    preparation: [
      "Kabel USB original dan PC/laptop dengan Windows.",
      "Koneksi internet stabil untuk pengunduhan file dump/firmware resmi.",
      "Informasi detail riwayat: file apa yang terakhir diflash ke perangkat.",
      "Mengetahui varian model persis (misalnya versi chipset MediaTek atau Snapdragon)."
    ],
  },
  {
    slug: "flash-firmware",
    name: "Flash Firmware",
    category: "Firmware Stock",
    icon: "IconCpu",
    sortOrder: 5,
    description: "Layanan Flash Firmware membantu Anda menginstal ulang atau mengembalikan firmware resmi (stock ROM) pabrikan pada perangkat Android. Layanan ini sangat berguna ketika sistem operasi rusak, ingin membersihkan bug setelah update, mengatasi malware/adware bandel, atau ingin restore ponsel ke kondisi awal pabrik. Tim kami memastikan file firmware yang digunakan dicocokkan dengan kode model dan region perangkat Anda.\n\n## Penyebab Umum\n- Penumpukan file residu sistem dan bug sistemik setelah beberapa kali update OS berturut-turut.\n- Infeksi adware, malware, atau aplikasi pihak ketiga yang menempel pada partisi sistem.\n- Keinginan kembali ke sistem resmi pabrikan (Stock ROM) setelah mencoba Custom ROM atau Root.\n- Kebutuhan mengganti wilayah ROM (misal dari ROM China/Telco ke ROM Global Resmi Indonesia).\n\n## Untuk Siapa Layanan Ini\n- Pengguna yang menginginkan sistem Android bersih dan stabil seperti baru keluar dari kardus.\n- Pengguna yang ingin mengembalikan kondisi ponsel ke standar resmi pabrikan.\n\n## Bukan untuk Kasus Ini\n- Permintaan downgrade yang melanggar batasan Anti-Rollback (ARB) hardware pabrikan.\n\n## Cakupan Pengerjaan\n- Ingin mengembalikan firmware stock setelah masalah sistem.\n- Update sistem gagal dan ingin memulihkan versi stabil.\n- Ingin melakukan upgrade atau downgrade versi yang didukung.\n- Membutuhkan file firmware resmi yang terverifikasi sesuai varian perangkat.\n\n## Perangkat yang Didukung\n- Samsung Galaxy (Flash Odin 4-File: BL, AP, CP, CSC/HOME_CSC)\n- Xiaomi / Poco / Redmi (Mi Flash Fastboot TGZ)\n- Realme & Oppo (OFP / OZIP & Fastboot ROM)\n- Vivo & iQOO (Fastboot & EDL official package)\n- Infinix & Tecno (Transsion SP Flash Tool / MDT)\n- Google Pixel (Factory Image Fastboot Script)\n- Chipset: Qualcomm Snapdragon, MediaTek Helio & Dimensity, Samsung Exynos, Unisoc Spreadtrum, Google Tensor\n- Estimasi waktu: 30 – 60 Menit via Remote AnyDesk\n\n## Proses Pengerjaan\n- Hubungi CS dengan menyertakan kode model dan varian perangkat.\n- Konfirmasi tujuan: instal ulang bersih, upgrade, atau downgrade.\n- Pemeriksaan kompatibilitas firmware dan konfirmasi risiko data.\n- Persiapan file official dan driver pada komputer Anda.\n- Proses flashing dijalankan dan dipantau hingga proses selesai.\n\n## Penjelasan Teknis\n### Integritas Sumber ROM & Verifikasi Checksum Resmi\nDalam proses flashing firmware resmi, TechFix Software hanya mengunduh paket firmware langsung dari server CDN resmi pabrikan atau repositori terverifikasi. Kami melakukan pengujian hash SHA-256 / MD5 sebelum file dieksekusi ke perangkat Anda, guna meniadakan risiko file korup yang dapat merusak memori internal.\n- Verifikasi kesesuaian Product Model Name dan CSC/Region Code secara ketat.\n- Analisis Anti-Rollback Protection (ARB Index) untuk memastikan downgrade aman tanpa memicu hardware freeze.\n- Instalasi driver USB resmi (Samsung Smart Switch Driver, Google Android USB Driver, MediaTek VCOM Driver) yang terverifikasi.\n\n### Pemilihan Opsi Clean Flash vs Non-Wipe Restore\nJika Anda ingin memulihkan sistem namun masih ingin mempertahankan data, kami dapat memandu prosedur flash dengan CSC HOME (pada Samsung) atau skrip 'flash_all_except_storage.bat' (pada Xiaomi), asalkan partisi data belum mengalami korupsi enkripsi parah. Jika instalasi bersih (Clean Flash) diwajibkan demi stabilitas, kami memastikan Anda telah memahami konsekuensinya terlebih dahulu.\n\n## Hal yang Perlu Diketahui\n- Penggunaan file firmware yang salah varian berisiko menimbulkan masalah baru.\n- Proses clean flash pabrikan akan menghapus seluruh data memori internal.\n- Downgrade versi hanya dapat dilakukan jika indeks Anti-Rollback (ARB) mengizinkan.",
    symptoms: [
      "Sistem Android terasa lambat, lag ekstrem, atau terinfeksi iklan yang tidak bisa di-uninstall.",
      "Ingin kembali ke versi OS resmi setelah mencoba custom ROM.",
      "Pembaruan sistem resmi gagal terinstal atau meninggalkan bug mengganggu.",
      "Ingin melakukan downgrade versi Android yang masih didukung oleh anti-rollback."
    ],
    preparation: [
      "Kabel USB dan PC/laptop dengan internet stabil.",
      "Baterai minimal 50% untuk menjaga kestabilan transfer data.",
      "Backup data penting jika perangkat masih bisa diakses.",
      "Mengetahui nomor model lengkap perangkat."
    ],
  },
  {
    slug: "custom-rom",
    name: "Custom ROM",
    category: "Customization",
    icon: "IconDeviceMobile",
    sortOrder: 6,
    description: "Custom ROM memberikan pengalaman baru di perangkat Android Anda: menikmati versi Android yang lebih modern pada HP yang sudah tidak di-update pabrik, performa yang jauh lebih ringan tanpa bloatware, atau kustomisasi tampilan mendalam. Layanan Custom ROM membantu Anda memilih ROM yang stabil, memeriksa kompatibilitas kernel, melakukan instalasi yang benar, hingga troubleshooting modul Play Integrity pasca-pemasangan.\n\n## Penyebab Umum\n- Ponsel sudah mencapai End-of-Life (EOL) dan tidak lagi menerima update keamanan Android dari pabrikan.\n- Antarmuka bawaan pabrik terasa sangat berat, penuh bloatware, dan boros baterai.\n- Keinginan merasakan pengalaman Android murni ala Google Pixel (PixelOS / Pixel Experience).\n- Kebutuhan kustomisasi tingkat lanjut tanpa batas (crDroid, Evolution X, LineageOS).\n\n## Untuk Siapa Layanan Ini\n- Pengguna yang ingin menyegarkan performa ponsel lamanya agar kencang kembali.\n- Pecinta tampilan murni Android (AOSP) atau fitur kustomisasi mendalam.\n\n## Bukan untuk Kasus Ini\n- Pengguna yang tidak siap jika ada fitur minor pabrikan (misal kamera proprietary) berubah kualitas.\n\n## Cakupan Pengerjaan\n- Ingin memakai versi Android lebih baru di perangkat yang tidak di-update pabrik.\n- Mencari tampilan atau performa sistem yang lebih ringan dan irit baterai.\n- Ingin migrasi dari satu custom ROM ke ROM lain yang lebih stabil.\n- Mengalami kendala instalasi ROM dan membutuhkan pendampingan teknisi.\n\n## Perangkat yang Didukung\n- Xiaomi / Poco / Redmi (dukungan ROM komunitas terluas)\n- Google Pixel (LineageOS, GrapheneOS, CalyxOS)\n- OnePlus (OxygenOS alternative / Paranoid Android)\n- Realme & Asus Zenfone / ROG Phone\n- Samsung Galaxy (model dengan SoC Exynos/Snapdragon unlockable)\n- Chipset: Qualcomm Snapdragon (rekomendasi terbaik untuk custom ROM), MediaTek Dimensity (pada model dengan source code kernel resmi), Google Tensor\n- Estimasi waktu: 45 – 75 Menit via Remote AnyDesk\n\n## Proses Pengerjaan\n- Konsultasikan model perangkat dan tujuan Anda ke CS.\n- Diskusi opsi ROM yang stabil dan didukung aktif oleh maintainer resmi.\n- Penjelasan terbuka mengenai kelebihan, kekurangan, dan risiko.\n- Persiapan custom recovery (TWRP/OrangeFox) dan paket ROM.\n- Eksekusi flashing dipandu secara remote.\n- Pemeriksaan fungsionalitas dan konfigurasi aplikasi pasca-instalasi.\n\n## Penjelasan Teknis\n### Pemilihan ROM Resmi (Official Build) & Stabilitas Kernel\nTechFix Software mengutamakan keselamatan harian Anda. Kami hanya merekomendasikan varian Custom ROM yang berstatus 'Official' dengan pohon sumber (device tree) dan kernel yang dirilis oleh maintainer tepercaya. Kami memeriksa kesesuaian firmware vendor base (misalnya MIUI/HyperOS vendor firmware) sebelum paket ROM diflash untuk mencegah kamera mati (camera dead), sensor sidik jari error, atau hilangnya konektivitas sinyal seluler.\n- Verifikasi ketersediaan Custom Recovery modern (TWRP / OrangeFox) yang mendukung dekripsi Android 13/14/15.\n- Prosedur Clean Flash terstandarisasi: Format Data (F2FS/ext4) untuk menghapus residu enkripsi lama.\n- Flashing paket Google Apps (NikGApps / MindTheGapps) dan modul modem radio yang kompatibel.\n\n### Penyesuaian Play Integrity & Sertifikasi Perangkat\nBanyak pengguna ragu beralih ke Custom ROM karena khawatir aplikasi m-banking atau e-wallet tidak bisa dibuka. Teknisi kami memandu langkah konfigurasi Play Integrity Fix sehingga perangkat Anda lulus pengujian Basic dan Device Integrity, memungkinkan aplikasi perbankan berjalan normal tanpa hambatan.\n\n## Hal yang Perlu Diketahui\n- Garansi pabrik berpotensi terpengaruh saat berpindah ke custom ROM.\n- Instalasi custom ROM mewajibkan clean flash (penghapusan data internal total).\n- Tidak semua perangkat memiliki dukungan custom ROM yang stabil.",
    symptoms: [
      "HP terasa berat karena antarmuka pabrikan penuh bloatware dan iklan sistem.",
      "Versi Android resmi mentok di versi lama padahal ingin mencoba fitur Android terbaru.",
      "Mengalami bootloop setelah mencoba memasang ROM secara mandiri."
    ],
    preparation: [
      "Kabel USB dan PC/laptop dengan internet stabil.",
      "Baterai terisi penuh.",
      "Pencadangan data penting di luar ponsel (instalasi ROM menghapus data internal).",
      "Perangkat sudah dalam status bootloader terbuka (unlocked)."
    ],
  },
  {
    slug: "recovery",
    name: "Recovery / Custom Recovery",
    category: "Customization",
    icon: "IconHistory",
    sortOrder: 7,
    description: "Mode recovery adalah lingkungan sistem darurat untuk memelihara partisi sistem, flashing file zip, dan backup NANDroid. Layanan Recovery membantu Anda memasang custom recovery populer seperti TWRP, OrangeFox, atau PBRP pada perangkat yang kompatibel, serta membantu Anda yang terjebak di mode recovery loop tanpa bisa kembali ke sistem normal.\n\n## Penyebab Umum\n- Perangkat mengalami recovery boot loop (selalu restart kembali ke menu recovery bawaan).\n- Memori internal terenkripsi dengan tampilan 0 MB atau nama folder acak di menu recovery.\n- Kebutuhan memasang TWRP, OrangeFox, atau PBRP untuk mem-flash zip magisk atau rom.\n- Kegagalan mounting partisi partisi sistem (unable to mount /system, /vendor, atau /data).\n\n## Untuk Siapa Layanan Ini\n- Pengguna yang memerlukan custom recovery untuk modifikasi lanjutan.\n- Pengguna yang ponselnya terjebak di mode recovery bawaan.\n\n## Bukan untuk Kasus Ini\n- Perangkat dengan sistem dinamis tertutup yang belum memiliki porting custom recovery yang valid.\n\n## Cakupan Pengerjaan\n- Terjebak di mode recovery dan butuh bantuan keluar ke sistem normal.\n- Ingin memasang custom recovery yang didukung perangkat secara aman.\n- Membutuhkan penjelasan cara backup dan restore partisi melalui recovery.\n- Recovery bermasalah setelah proses modifikasi sebelumnya.\n\n## Perangkat yang Didukung\n- Xiaomi / Poco / Redmi\n- Samsung Galaxy (TWRP Odin TAR)\n- Realme & Oppo\n- Google Pixel\n- OnePlus & Motorola\n- Infinix & Tecno (chipset MTK)\n- Chipset: Qualcomm Snapdragon, MediaTek Helio & Dimensity, Samsung Exynos\n- Estimasi waktu: 30 – 50 Menit via Remote AnyDesk\n\n## Proses Pengerjaan\n- Hubungi CS dan jelaskan kendala atau kebutuhan recovery Anda.\n- Identifikasi keperluan: perbaikan boot loop recovery atau pemasangan baru.\n- Penjelasan langkah, kompatibilitas, dan pencegahan risiko bootloop.\n- Proses penanganan dipandu langsung via remote.\n\n## Penjelasan Teknis\n### Penanganan Partisi A/B, Virtual A/B (VAB), & Dynamic Partitions\nPada arsitektur Android modern (Android 10 ke atas), partisi recovery seringkali digabungkan ke dalam boot.img atau vendor_boot.img daripada memiliki partisi khusus /recovery terpisah. Kesalahan mem-flash file recovery ke partisi boot konvensional dapat menyebabkan bootloop total. Teknisi kami memastikan metode instalasi disesuaikan dengan skema partisi perangkat Anda.\n- Identifikasi skema partisi: Dedicated Recovery vs A/B Ramdisk Boot vs Vendor Boot Recovery.\n- Flashing recovery via Fastboot dengan sintaks yang tepat (fastboot flash recovery vs fastboot flash vendor_boot).\n- Konfigurasi kunci dekripsi FBE (File-Based Encryption) untuk mengembalikan akses penyimpanan internal.\n- Pencegahan recovery ter-overwrite kembali oleh stock recovery pabrikan melalui patching disable-dm-verity.\n\n## Hal yang Perlu Diketahui\n- Penggunaan perintah wipe atau format di recovery secara keliru dapat menghapus file pribadi.\n- Custom recovery hanya dipasang pada perangkat yang bootloadernya telah terbuka.",
    symptoms: [
      "Setiap kali HP dinyalakan, selalu masuk ke mode recovery secara otomatis.",
      "Ingin memasang TWRP atau OrangeFox untuk persiapan flashing ROM atau Magisk.",
      "Penyimpanan di recovery terbaca terenkripsi (0 MB) dan tidak bisa membaca file zip."
    ],
    preparation: [
      "Kabel USB dan PC/laptop.",
      "Baterai terisi cukup.",
      "Informasi model dan kondisi saat ini."
    ],
  },
  {
    slug: "software-repair",
    name: "Software Repair",
    category: "Repair & Pemulihan",
    icon: "IconTool",
    sortOrder: 8,
    description: "Tidak semua kerusakan ponsel berasal dari komponen hardware. Sebagian besar masalah seperti aplikasi sering force close mendadak, sistem mendadak tidak responsif, error 'System UI has stopped', atau crash setelah update berasal dari kerusakan tingkat software. Layanan Software Repair membantu mendiagnosis akar masalah dan memulihkan kestabilan sistem perangkat Anda.\n\n## Penyebab Umum\n- Konflik berkas shared library (so file) atau dalvik-cache korup setelah pembaruan sistem tidak sempurna.\n- Layanan framework 'com.android.systemui' mengalami crash loop yang menyebabkan layar berkedip hitam.\n- Infeksi adware/malware tersembunyi yang berjalan sebagai Device Administrator.\n- Fragmentasi partisi memori internal yang memicu freeze ekstrem dan restart berkala.\n\n## Untuk Siapa Layanan Ini\n- Pengguna yang mengalami gangguan performa dan error software tanpa tahu penyebab pastinya.\n- Pengguna yang ingin memastikan apakah masalah HP mereka berasal dari software atau hardware.\n\n## Bukan untuk Kasus Ini\n- Kerusakan fisik layar retak, baterai kembung, atau port charger rusak fisik.\n\n## Cakupan Pengerjaan\n- Aplikasi atau sistem sering force close berulang.\n- Update sistem gagal dan berhenti di tengah proses.\n- Perangkat terasa lambat, lag tidak wajar, atau tidak stabil.\n- Muncul notifikasi error sistem yang tidak bisa dijelaskan.\n- Bingung menentukan kategori layanan mana yang cocok untuk kondisi HP Anda.\n\n## Perangkat yang Didukung\n- Semua merek Android: Xiaomi, Poco, Redmi\n- Samsung Galaxy (semua seri)\n- Oppo, Vivo, Realme, & iQOO\n- Infinix, Tecno, & Itel\n- Google Pixel, Asus, Motorola, Huawei, Sony\n- Chipset: Qualcomm Snapdragon, MediaTek Helio & Dimensity, Samsung Exynos, Unisoc Spreadtrum, Google Tensor\n- Estimasi waktu: 30 – 60 Menit via Remote AnyDesk\n\n## Proses Pengerjaan\n- Hubungi CS dan ceritakan detail pesan error atau gejala yang timbul.\n- CS membantu mengidentifikasi apakah masalah berada pada level aplikasi atau partisi sistem.\n- Diskusi rekomendasi penanganan dan estimasi dampaknya.\n- Tindakan perbaikan dijalankan dengan panduan teknisi.\n\n## Penjelasan Teknis\n### Diagnosis Logcat & Triage Kerusakan Sistemik\nDalam penanganan software repair, teknisi kami tidak sekadar melakukan reset sembarangan. Kami memanfaatkan antarmuka ADB (Android Debug Bridge) untuk membaca stream 'logcat' secara real-time. Dengan menganalisis stack trace dari error Fatal Exception atau NullPointerException, kami dapat mengidentifikasi paket aplikasi atau dependensi sistem mana yang memicu ketidakstabilan perangkat.\n- Inspeksi status integritas partisi sistem dan beban proses CPU/RAM di background.\n- Pembersihan cache dalvik dan reinisialisasi permission paket tanpa menghapus data pribadi.\n- Penghapusan paksa (debloat) aplikasi berbahaya atau residu malware via adb shell pm uninstall.\n- Restorasi file konfigurasi sistem dan pengujian kestabilan perangkat.\n\n## Hal yang Perlu Diketahui\n- Kelayakan perbaikan bergantung pada kondisi riil respon software perangkat.\n- Jika terindikasi kerusakan fisik komponen memori (hardware), kami sampaikan secara transparan.",
    symptoms: [
      "Aplikasi sistem atau antarmuka terus memunculkan pesan 'Telah Berhenti'.",
      "Perangkat mengalami panas berlebih dan baterai boros karena proses sistem yang crash berulang.",
      "Muncul notifikasi error aneh setelah pembaharuan keamanan berkala."
    ],
    preparation: [
      "Kabel USB dan PC/laptop bila diperlukan tindakan mendalam.",
      "Baterai terisi minimal 40%.",
      "Pencadangan data penting bila perangkat masih dapat dioperasikan.",
      "Catatan kronologi kemunculan error."
    ],
  },
  {
    slug: "bypass-frp",
    name: "Bypass FRP Akun Google",
    category: "Repair & Pemulihan",
    icon: "IconShieldCheck",
    sortOrder: 9,
    description: "Layanan Jasa Bypass FRP (Factory Reset Protection) Akun Google di TechFixSoftware membantu pemilik sah perangkat Android yang terkunci di layar verifikasi akun Google setelah melakukan factory reset karena lupa email atau sandi lama. Seluruh proses dilakukan secara remote via AnyDesk/UltraViewer di hadapan Anda dengan syarat verifikasi kepemilikan perangkat.\n\n## Syarat Kepemilikan Perangkat\n- Layanan hanya menerima perangkat milik pribadi yang sah (bukan HP temuan atau hasil curian).\n- Pemilik wajib melampirkan bukti kepemilikan wajar sebelum eksekusi (foto dus/IMEI, nota pembelian, atau verifikasi singkat via WhatsApp).\n\n## Penyebab Umum\n- Melakukan factory reset lewat Recovery Mode tanpa menghapus akun Google terlebih dahulu.\n- Lupa kata sandi atau alamat email Gmail lama yang terhubung di perangkat.\n- Membeli perangkat bekas dari keluarga/rekan namun akun Google sebelumnya belum dikeluarkan.\n\n## Perangkat yang Didukung\n- Xiaomi / Redmi / POCO (MIUI & HyperOS)\n- Samsung Galaxy (Android 11–15 / One UI)\n- Realme, OPPO, Vivo, iQOO\n- Infinix, Tecno, Itel (MediaTek & Unisoc)\n- Estimasi waktu: 15 – 45 Menit via Remote AnyDesk / UltraViewer\n\n## Proses Pengerjaan\n- Konsultasi via WhatsApp dengan info merek, tipe HP, versi Android/patch keamanan, dan verifikasi kepemilikan.\n- Teknisi memastikan metode remote yang paling aman dan mengonfirmasi estimasi biaya di muka.\n- Koneksi remote via PC Windows dan kabel USB; seluruh tahapan dipantau langsung di layar Anda.\n- Pengujian masuk menu utama dan login akun Google baru sebelum serah terima.",
    symptoms: [
      "HP tertahan di layar 'Verifikasi akun Anda' setelah reset pabrik.",
      "Lupa email atau password Google lama yang pernah terpasang di perangkat.",
      "Tidak bisa melewati layar penyiapan awal (Setup Wizard) meski sudah terhubung Wi-Fi."
    ],
    preparation: [
      "Bukti kepemilikan perangkat yang sah (dus/IMEI/nota atau konfirmasi pemilik).",
      "PC atau laptop berbasis Windows dengan koneksi internet stabil.",
      "Kabel data USB original atau berkualitas baik.",
      "Baterai perangkat terisi minimal 50%."
    ],
  },
  {
    slug: "downgrade-android",
    name: "Downgrade Android",
    category: "Firmware & OS",
    icon: "IconHistory",
    sortOrder: 10,
    description: "Layanan Jasa Downgrade Android Remote di TechFixSoftware membantu menurunkan versi sistem operasi (seperti HyperOS ke MIUI, Android 15 ke 14, atau One UI terbaru ke versi stabil sebelumnya) secara aman setelah melakukan pengecekan Anti-Rollback (ARB) dan versi binary bootloader agar perangkat terhindar dari hard brick.\n\n## Penyebab Umum\n- Performa HP menurun, lag, cepat panas, atau baterai boros setelah pembaruan OTA terbaru.\n- Bug sistem atau aplikasi kerja/game tidak kompatibel dengan versi Android terbaru.\n- Kebutuhan kembali ke firmware pabrik versi stabil sebelumnya.\n\n## Cek Keamanan Anti-Rollback (ARB) & Binary\n- Xiaomi/POCO/Redmi: pengecekan indeks ARB (`fastboot getvar anti`) sebelum flashing.\n- Samsung Galaxy: pengecekan nomor binary (SW REV / Bit) karena downgrade lintas binary yang lebih rendah tidak dimungkinkan di bootloader Samsung.\n- Jika perangkat tidak aman di-downgrade karena batasan hardware/binary, teknisi akan menyampaikan secara jujur sebelum eksekusi.\n\n## Proses Pengerjaan\n- Konsultasi tipe HP, versi OS saat ini, dan target versi yang diinginkan via WhatsApp.\n- Cek status ARB/binary dan kecocokan firmware resmi (Stock ROM) sebelum kesepakatan biaya.\n- Backup data pribadi (downgrade wajib clean flash / hapus data internal).\n- Eksekusi flashing remote via AnyDesk/UltraViewer dipantau langsung sampai perangkat booting normal.",
    symptoms: [
      "HP terasa berat, lag, atau baterai boros setelah update sistem operasi terbaru.",
      "Muncul bug kamera, jaringan, atau aplikasi penting force close pasca-update OTA.",
      "Ingin kembali ke versi MIUI/HyperOS atau Android sebelumnya tanpa risiko hard brick."
    ],
    preparation: [
      "Backup seluruh data penting (foto, kontak, chat WA) karena downgrade menghapus data internal.",
      "PC atau laptop berbasis Windows dengan ruang kosong minimal 15 GB untuk firmware.",
      "Kabel data USB berkualitas baik dan koneksi internet stabil.",
      "Baterai HP minimal 50%."
    ],
  },
];

async function main() {
  const results = await Promise.all(
    services.map((service) =>
      prisma.service.upsert({
        where: { slug: service.slug },
        update: { ...service, priceFromLabel: PRICE, isPublished: true },
        create: { ...service, priceFromLabel: PRICE, isPublished: true },
      })
    )
  );

  console.log(`Berhasil menyimpan ${results.length} layanan.`);
  for (const service of results) {
    console.log(`- ${service.slug} (${service.category})`);
  }
}

main()
  .catch((error) => {
    console.error("Gagal menyimpan layanan:", error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
