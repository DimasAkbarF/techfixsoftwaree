import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// MetaTitle padat <=60 karakter agar tidak terpotong di SERP mobile (78,5% tayangan GSC).
const META_TITLE_UPDATES = {
  "jasa-root-samsung-galaxy-a14-a54-s23-magisk":
    "Jasa Root Samsung Galaxy A14, A54 & S23 — TechFixSoftware",
  "jasa-root-hp-gaming-optimasi-performa-android":
    "Jasa Root HP Gaming & Optimasi Android — TechFixSoftware",
  "jasa-bypass-frp-lupa-akun-google-android-remote":
    "Jasa Bypass FRP Akun Google Android Remote — TechFix",
  "jasa-unbrick-poco-x3-pro-f5-redmi-note-12-edl-9008":
    "Jasa Unbrick POCO & Redmi EDL 9008 Remote — TechFix",
  "jasa-pasang-custom-rom-android-online-terpercaya":
    "Panduan Jasa Pasang Custom ROM Android Remote — TechFix",
  "jasa-root-android-remote-magisk-kernelsu":
    "Jasa Root Android Remote Magisk & KernelSU — TechFix",
  "soft-brick-vs-hard-brick-perbedaan-dan-solusi":
    "Soft Brick vs Hard Brick Android (EDL 9008): Solusi",
  "cara-mengatasi-hp-samsung-stuck-di-logo":
    "Cara Mengatasi HP Samsung Stuck di Logo & Bootloop",
  "cara-mengatasi-the-system-has-been-destroyed-xiaomi-poco":
    "Fix The System Has Been Destroyed Xiaomi & POCO (EDL)",
  "solusi-limit-kuota-ubl-unlock-bootloader-xiaomi-hyperos":
    "Solusi Limit Kuota UBL Xiaomi HyperOS — TechFixSoftware",
  "kernelsu-next-vs-apatch-vs-magisk-root-android":
    "KernelSU Next vs APatch vs Magisk: Mana Lebih Aman?",
  "risiko-root-hp-untuk-aplikasi-kerja-dan-ojol":
    "Risiko Root HP untuk Aplikasi Kerja & Ojol (Jujur)",
  "rekomendasi-custom-rom-terbaik-ringan-dan-stabil":
    "Custom ROM Android Terbaik, Ringan & Stabil (2026)",
  "cara-downgrade-versi-android-tanpa-hard-brick-anti-rollback":
    "Cara Downgrade Android Aman & Cek Anti-Rollback (ARB)",
  "apa-itu-partisi-a-b-dan-dynamic-partitions-android":
    "Apa Itu Partisi A/B & Dynamic Partitions Android?",
  "panduan-pasang-twrp-recovery-tanpa-bootloop":
    "Panduan Pasang TWRP & OrangeFox Tanpa Bootloop",
  "cara-mengatasi-hp-infinix-dan-tecno-bootloop-restart-terus":
    "Cara Mengatasi HP Infinix & Tecno Bootloop Restart",
  "kenapa-aplikasi-m-banking-terdeteksi-root":
    "Cara Mengatasi M-Banking Deteksi Root (Magisk & KernelSU)",
};

// Tambahan blok AEO (heading pertanyaan + jawaban langsung 40-55 kata + tabel perbandingan <=4 kolom).
const CONTENT_ADDITIONS = {
  "rekomendasi-custom-rom-terbaik-ringan-dan-stabil": {
    marker: "## Perbandingan Custom ROM Terbaik untuk Harian",
    block: `

## Perbandingan Custom ROM Terbaik untuk Harian
Pilihan Custom ROM paling ringan dan stabil bergantung pada prioritas Anda: LineageOS unggul untuk kestabilan jangka panjang tanpa bloatware, PixelOS menonjolkan pengalaman antarmuka ala Google Pixel, sedangkan crDroid dan Evolution X cocok bagi pengguna yang menginginkan kustomisasi lengkap serta opsi tuning performa harian.

| Custom ROM | Karakter Utama | Kestabilan | Cocok Untuk |
| --- | --- | --- | --- |
| LineageOS | Sangat ringan, bersih, fokus privasi | Sangat tinggi | HP lawas & harian tanpa bloatware |
| PixelOS | Tampilan Pixel murni, GApps bawaan | Tinggi | Pengguna harian & kamera stabil |
| crDroid | Kustomisasi luas, ringan & cepat | Tinggi | Gaming ringan & kustomisasi UI |
| Evolution X | Fitur Pixel lengkap + tweak performa | Sedang-tinggi | Pengguna fitur lengkap & oprek |`,
  },
  "kernelsu-next-vs-apatch-vs-magisk-root-android": {
    marker: "## Tabel Perbandingan Magisk vs KernelSU Next vs APatch",
    block: `

## Tabel Perbandingan Magisk vs KernelSU Next vs APatch
Magisk bekerja di level userspace (ramdisk/boot) sehingga mendukung hampir semua perangkat Android, sedangkan KernelSU Next dan APatch bekerja di level kernel untuk menyembunyikan akses root lebih rapat dari deteksi aplikasi perbankan. Pemilihan metode terbaik harus menyesuaikan versi kernel (GKI/non-GKI) dan kebutuhan modul perangkat Anda.

| Metode Root | Level Kerja | Syarat Kernel | Deteksi M-Banking |
| --- | --- | --- | --- |
| Magisk | Userspace (boot/init_boot) | Semua Android | Butuh konfigurasi modul tambahan |
| KernelSU Next | Kernel space | GKI 5.10+ atau port khusus | Lebih mudah disembunyikan |
| APatch | Kernel patching (boot.img) | Kernel ARM64 Linux 3.18+ | Tinggi, fleksibel tanpa GKI |`,
  },
  "soft-brick-vs-hard-brick-perbedaan-dan-solusi": {
    marker: "## Tabel Perbedaan Soft Brick vs Hard Brick Android",
    block: `

## Tabel Perbedaan Soft Brick vs Hard Brick Android
Soft brick terjadi ketika sistem Android gagal masuk ke layar utama (bootloop atau stuck logo) tetapi perangkat masih bisa masuk Fastboot atau Recovery. Sebaliknya, hard brick membuat HP mati total tanpa tampilan layar dan umumnya hanya terdeteksi di PC sebagai Qualcomm HS-USB QDLoader 9008 atau MediaTek BROM.

| Aspek | Soft Brick | Hard Brick (Software) |
| --- | --- | --- |
| Tampilan Layar | Stuck logo / bootloop / Fastboot | Layar gelap / mati total |
| Deteksi di PC | ADB / Fastboot / Download Mode | Qualcomm EDL 9008 / MTK BROM |
| Risiko Data | Bisa diselamatkan pada kasus ringan | Umumnya memerlukan wipe/flash bersih |
| Metode Pemulihan | Flash stock ROM / perbaikan partisi | Flashing EDL/BROM dengan firmware resmi |`,
  },
  "cara-downgrade-versi-android-tanpa-hard-brick-anti-rollback": {
    marker: "## Tabel Risiko Anti-Rollback (ARB) Berdasarkan Merek Android",
    block: `

## Tabel Risiko Anti-Rollback (ARB) Berdasarkan Merek Android
Sebelum melakukan downgrade Android, Anda wajib mengecek indeks Anti-Rollback (ARB) atau versi Binary Bootloader. Jika firmware target memiliki indeks keamanan lebih rendah daripada sistem yang terpasang, proses flashing bisa gagal atau langsung menyebabkan hard brick permanen pada perangkat tertentu.

| Merek | Mekanisme Proteksi | Cara Cek Sebelum Downgrade | Risiko Salah Versi |
| --- | --- | --- | --- |
| Xiaomi / POCO | Anti-Rollback Index (ARB) | Perintah fastboot getvar anti | Hard brick EDL 9008 |
| Samsung Galaxy | Binary / SW REV Bootloader | Cek digit ke-5 dari belakang kode PDA | Gagal flash di Odin (SW REV FAIL) |
| Google Pixel | Anti-Rollback Bootloader | Cek catatan rilis Factory Image resmi | Bootloop / gagal verifikasi |`,
  },
  "solusi-limit-kuota-ubl-unlock-bootloader-xiaomi-hyperos": {
    marker: "## Perbandingan Syarat UBL MIUI vs HyperOS",
    block: `

## Perbandingan Syarat UBL MIUI vs HyperOS
Proses Unlock Bootloader (UBL) pada Xiaomi HyperOS jauh lebih ketat dibanding MIUI lama karena mewajibkan izin melalui aplikasi Xiaomi Community dengan kuota harian global yang sangat terbatas. Memahami perbedaan syarat dan persiapan akun mencegah kegagalan berulang saat mengajukan izin UBL.

| Aspek | MIUI Lama | Xiaomi HyperOS |
| --- | --- | --- |
| Pengajuan Izin | Langsung di Opsi Pengembang | Wajib lewat aplikasi Xiaomi Community |
| Kuota Harian | Tidak ada kuota harian | Terbatas kuota global harian |
| Usia Akun Mi | Bebas / singkat | Minimal 30 hari aktif |
| Risiko Data | Menghapus seluruh data | Menghapus seluruh data (Factory Reset) |`,
  },
  "jasa-pasang-custom-rom-android-online-terpercaya": {
    marker: "## Ringkasan Paket & Persiapan Jasa Pasang Custom ROM Remote",
    block: `

## Ringkasan Paket & Persiapan Jasa Pasang Custom ROM Remote
Jasa pasang Custom ROM online dikerjakan secara remote menggunakan PC Windows dan aplikasi AnyDesk sehingga Anda tidak perlu mengirim HP ke luar kota. Seluruh proses — mulai dari pengecekan status bootloader, pemasangan Custom Recovery (TWRP/OrangeFox), hingga instalasi ROM pilihan — dapat dipantau langsung di layar Anda dengan biaya mulai Rp50.000.

| Tahap Pengerjaan | Syarat di Sisi Pelanggan | Estimasi & Catatan |
| --- | --- | --- |
| 1. Cek Kompatibilitas | Info tipe HP & status UBL via WA | Gratis konsultasi sebelum sepakat |
| 2. Persiapan Remote | PC Windows, kabel USB original, AnyDesk | Baterai HP disarankan minimal 50% |
| 3. Flashing Custom ROM | Koneksi internet stabil untuk file ROM | Data internal terhapus (wajib backup) |
| 4. Uji Nyala & Selesai | Verifikasi sinyal, Wi-Fi, dan layar | Pembayaran sesuai kesepakatan awal |`,
  },
  "jasa-unbrick-poco-x3-pro-f5-redmi-note-12-edl-9008": {
    marker: "## Panduan Cepat Kondisi Unbrick POCO & Redmi (EDL 9008 vs Fastboot)",
    block: `

## Panduan Cepat Kondisi Unbrick POCO & Redmi (EDL 9008 vs Fastboot)
Penanganan unbrick pada POCO X3 Pro, POCO F5, dan seri Redmi Note dibedakan dari respons perangkat saat dihubungkan ke PC Windows. Jika masih masuk Fastboot, pemulihan cukup memakai firmware resmi Fastboot; sedangkan perangkat mati total yang terbaca sebagai QDLoader 9008 memerlukan flashing mode EDL dengan verifikasi kesehatan IC memori terlebih dahulu.

| Kondisi Perangkat | Deteksi di Device Manager PC | Kemungkinan Penyebab | Metode Penanganan |
| --- | --- | --- | --- |
| Stuck Fastboot / Logo | Android Bootloader Interface | Salah flash / gagal update HyperOS | Flash Fastboot ROM resmi |
| The System Has Been Destroyed | Fastboot / EDL | Partisi boot/vbmeta korup | Flash ulang firmware sesuai region |
| Mati Total (Software) | Qualcomm HS-USB QDLoader 9008 | Hard brick pasca downgrade/salah ROM | Unbrick mode EDL 9008 remote |`,
  },
};

async function main() {
  let titleUpdated = 0;
  let contentUpdated = 0;

  for (const [slug, newMetaTitle] of Object.entries(META_TITLE_UPDATES)) {
    const existing = await prisma.article.findUnique({
      where: { slug },
      select: { id: true, metaTitle: true, content: true },
    });
    if (!existing) {
      console.log(`SKIP (not found): ${slug}`);
      continue;
    }

    const updateData = {};
    if (existing.metaTitle !== newMetaTitle) {
      updateData.metaTitle = newMetaTitle;
      titleUpdated += 1;
    }

    const addition = CONTENT_ADDITIONS[slug];
    if (addition && !existing.content.includes(addition.marker)) {
      updateData.content = `${existing.content.trimEnd()}${addition.block}`;
      contentUpdated += 1;
    }

    if (Object.keys(updateData).length > 0) {
      await prisma.article.update({
        where: { id: existing.id },
        data: updateData,
      });
      console.log(
        `UPDATED ${slug} | metaTitle(${newMetaTitle.length} chars) | addedTable=${Boolean(
          updateData.content
        )}`
      );
    } else {
      console.log(`NO CHANGE: ${slug}`);
    }
  }

  console.log(`\nDONE: ${titleUpdated} metaTitles updated, ${contentUpdated} articles enriched with AEO tables.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
