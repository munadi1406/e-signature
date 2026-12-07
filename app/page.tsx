import Link from "next/link";
import QRCode from "qrcode";
import type { Metadata } from "next";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  FileText,
  Hash,
  KeyRound,
  QrCode,
  ScanLine,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Reveal } from "@/components/landing/reveal";
import { TiltCard } from "@/components/landing/tilt-card";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

const FAQS = [
  {
    q: "Apakah saya perlu membuat akun?",
    a: "Tidak. QR Sign dirancang untuk publik: Anda langsung mengunggah dokumen tanpa mendaftar, dan hasilnya bisa diverifikasi siapa pun lewat QR code atau link.",
  },
  {
    q: "Format file apa yang didukung?",
    a: "PDF diproses langsung. DOCX (Microsoft Word) dikonversi otomatis menjadi PDF sebelum ditandatangani.",
  },
  {
    q: "Berapa lama link verifikasi berlaku?",
    a: "Selama data dokumen tersimpan. Link bersifat permanen; satu-satunya perubahan yang bisa terjadi adalah status DIBATALKAN oleh penerbit melalui link manajemen yang sekali pakai.",
  },
  {
    q: "Bagaimana QR code membuktikan keaslian dokumen?",
    a: "QR membuka halaman verifikasi yang menampilkan dua hash SHA-256: dokumen asli dan dokumen yang ditandatangani. Jika satu byte pun berubah, hasilnya tidak akan cocok.",
  },
  {
    q: "Apakah QR Sign gratis?",
    a: "Ya. Membuat dokumen, menandatangani, dan memverifikasi semuanya gratis, tanpa batas akun.",
  },
];

const STEPS = [
  {
    title: "Unggah dokumen",
    desc: "PDF atau DOCX. File Word dikonversi otomatis menjadi PDF.",
  },
  {
    title: "Isi detail",
    desc: "Nomor dokumen, tanggal surat, penandatangan, dan tujuan penandatanganan.",
  },
  {
    title: "Tanda tangan",
    desc: "Lampirkan foto tanda tangan bila ada, atau gunakan tanda tangan teks otomatis.",
  },
  {
    title: "Bagikan",
    desc: "Unduh dokumen bertanda tangan beserta QR code dan link verifikasinya.",
  },
  {
    title: "Verifikasi",
    desc: "Penerima memindai QR atau membuka link: status, metadata, dan hash tampil langsung.",
  },
];

export const metadata: Metadata = {
  title: "Tanda Tangan Dokumen, Verifikasi QR",
  description:
    "Tanda tangani dokumen PDF/DOCX dan bagikan QR code serta link verifikasi permanen. Gratis, tanpa akun, integritas terjamin dengan hash SHA-256.",
  openGraph: {
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "QR Sign: tanda tangan dokumen, verifikasi dengan sekali scan",
      },
    ],
  },
};

function qrJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${APP_URL}/#website`,
        name: "QR Sign",
        url: APP_URL,
        description:
          "Sistem tanda tangan dokumen elektronik berbasis QR code: unggah, tanda tangani, dan verifikasi keaslian dokumen secara publik.",
      },
      {
        "@type": "Product",
        name: "QR Sign",
        description:
          "Aplikasi penandatanganan dokumen elektronik. Setiap dokumen mendapat QR code dan link verifikasi permanen dengan bukti integritas SHA-256. Gratis dan tanpa akun.",
        brand: { "@type": "Organization", name: "QR Sign" },
        category: "Application",
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "IDR",
          availability: "https://schema.org/InStock",
        },
      },
      {
        "@type": "FAQPage",
        mainEntity: FAQS.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };
}

async function getQrDataUrl(): Promise<string> {
  "use cache";
  const buf = await QRCode.toBuffer(`${APP_URL}/verify`, {
    margin: 1,
    width: 512,
    color: { dark: "#0a0a0a", light: "#ffffff" },
  });
  return `data:image/png;base64,${buf.toString("base64")}`;
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="truncate text-sm font-medium">{value}</p>
    </div>
  );
}

export default async function Home() {
  const qrUrl = await getQrDataUrl();

  return (
    <div className="flex flex-1 flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(qrJsonLd()) }}
      />

      {/* Nav */}
      <header className="sticky top-0 z-50 w-full border-b border-border/60 bg-background/80 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-950 text-white dark:bg-zinc-50 dark:text-zinc-950">
              <QrCode className="h-4 w-4" />
            </span>
            <span className="text-[15px] font-bold tracking-tight">
              QR Sign
            </span>
          </Link>
          <nav className="hidden items-center gap-7 text-sm text-muted-foreground md:flex">
            <a
              href="#cara-kerja"
              className="transition-colors hover:text-foreground"
            >
              Cara kerja
            </a>
            <a
              href="#fitur"
              className="transition-colors hover:text-foreground"
            >
              Fitur
            </a>
            <a
              href="#keamanan"
              className="transition-colors hover:text-foreground"
            >
              Keamanan
            </a>
            <a
              href="#faq"
              className="transition-colors hover:text-foreground"
            >
              FAQ
            </a>
          </nav>
          <div className="flex items-center gap-3">
            <Link href="/verify" className="hidden sm:block">
              <Button variant="outline" size="sm">
                Verifikasi
              </Button>
            </Link>
            <Link href="/documents/create">
              <Button size="sm">
                Buat Dokumen
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto w-full max-w-6xl px-4 pt-16 pb-20 sm:px-6 lg:pt-24">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <span className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1 text-xs font-medium text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Tanda tangan elektronik · Verifikasi QR
            </span>
            <h1 className="mt-6 text-4xl leading-[1.08] font-bold tracking-tighter sm:text-5xl">
              Tanda tangani dokumen.
              <br />
              Buktikan keasliannya dengan sekali scan.
            </h1>
            <p className="mt-5 max-w-[46ch] text-lg leading-relaxed text-muted-foreground">
              Tanda tangani dokumen dalam hitungan menit. Setiap dokumen
              mendapat QR code, link verifikasi permanen, dan bukti hash
              SHA-256. Tanpa akun.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/documents/create">
                <Button size="lg">
                  Buat Dokumen
                  <ArrowRight className="ml-1.5 h-4 w-4" />
                </Button>
              </Link>
              <Link href="/verify">
                <Button variant="outline" size="lg">
                  Verifikasi Dokumen
                </Button>
              </Link>
            </div>
          </Reveal>

          {/* Preview hasil verifikasi */}
          <Reveal delay={150} className="mx-auto w-full max-w-sm">
            <TiltCard>
              <Card className="rounded-2xl border-border/60 shadow-lg shadow-zinc-950/5 dark:shadow-none">
              <CardContent className="space-y-4 p-5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    VALID
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">
                    QR-202612-0417
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  <div className="shrink-0 rounded-xl bg-white p-2.5 ring-1 ring-zinc-200">
                    <img
                      src={qrUrl}
                      alt="QR code contoh menuju halaman verifikasi"
                      className="h-28 w-28"
                    />
                  </div>
                  <div className="flex-1 space-y-2.5">
                    <MetaRow label="Penandatangan" value="Dewi Lestari" />
                    <MetaRow label="Tanggal" value="7 Des 2026" />
                    <MetaRow label="Tujuan" value="Pemberitahuan" />
                  </div>
                </div>
                <div className="space-y-1.5 rounded-lg bg-zinc-50 p-3 ring-1 ring-zinc-100 dark:bg-zinc-900/40 dark:ring-zinc-800">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <Hash className="h-3 w-3" />
                    Integritas SHA-256
                  </div>
                  <p className="truncate font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                    9dc8ed57f2554ddf…4254ccfdd58d4ed
                  </p>
                  <p className="truncate font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                    ed4a74b1d2805716…46c0a8eb9197b60
                  </p>
                </div>
              </CardContent>
              </Card>
            </TiltCard>
            <p className="mt-3 text-center text-xs text-muted-foreground">
              Contoh pratinjau hasil verifikasi
            </p>
          </Reveal>
        </div>
      </section>

      {/* Cara kerja */}
      <section
        id="cara-kerja"
        className="scroll-mt-20 border-t border-border/60 bg-muted/40 dark:bg-muted/20"
      >
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <Reveal>
            <div className="max-w-2xl">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Dari unggah sampai terverifikasi
              </h2>
              <p className="mt-3 leading-relaxed text-muted-foreground">
                Lima langkah tanpa akun. Di sisi penerima, cukup memindai QR
                code untuk memeriksa status dan integritas dokumen.
              </p>
            </div>
          </Reveal>
          <div className="mt-12 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-5">
            {STEPS.map((s, i) => (
              <Reveal
                key={s.title}
                delay={i * 80}
                className="border-t border-border pt-5"
              >
                <span className="font-mono text-xs text-emerald-600 dark:text-emerald-400">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-2 font-semibold">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  {s.desc}
                </p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Fitur */}
      <section id="fitur" className="scroll-mt-20">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <Reveal>
            <div className="max-w-2xl">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Dibuat untuk dokumen yang beredar
              </h2>
              <p className="mt-3 leading-relaxed text-muted-foreground">
                QR code bukan tempelan dekoratif; ia adalah gerbang verifikasi
                yang menunjukkan status dan bukti hash.
              </p>
            </div>
          </Reveal>
          <Reveal delay={120}>
          <div className="mt-12 grid gap-4 lg:grid-cols-6">
            {/* QR + link permanen */}
            <div className="rounded-2xl bg-zinc-950 p-6 text-zinc-50 dark:ring-1 dark:ring-zinc-800 lg:col-span-3">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10">
                    <ScanLine className="h-4.5 w-4.5" />
                  </div>
                  <h3 className="mt-4 font-semibold">
                    QR code + link permanen
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">
                    Setiap dokumen dipasangi QR code dan URL verifikasi yang
                    selalu bisa dibuka. Penerima tidak perlu aplikasi khusus;
                    cukup kamera atau browser.
                  </p>
                </div>
                <div className="shrink-0 rounded-lg bg-white p-2">
                  <img
                    src={qrUrl}
                    alt="Contoh QR code dokumen"
                    className="h-14 w-14"
                  />
                </div>
              </div>
            </div>
            {/* SHA-256 */}
            <div className="rounded-2xl border border-border p-6 lg:col-span-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-100 dark:bg-zinc-800">
                <Hash className="h-4.5 w-4.5" />
              </div>
              <h3 className="mt-4 font-semibold">Integritas SHA-256</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                Dua hash dicatat saat penandatanganan: dokumen asli dan
                dokumen yang ditandatangani. Ubah satu byte saja, hasilnya
                tidak akan cocok.
              </p>
              <div className="mt-4 space-y-1 rounded-lg bg-zinc-50 p-3 font-mono text-[11px] text-zinc-500 ring-1 ring-zinc-100 dark:bg-zinc-900 dark:text-zinc-400 dark:ring-zinc-800">
                <p>asli&nbsp;&nbsp;&nbsp;&nbsp;9dc8ed57f2554ddf…</p>
                <p>tanda&nbsp;&nbsp;ed4a74b1d2805716…</p>
                <p className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-3 w-3" /> cocok
                </p>
              </div>
            </div>
            {/* Pencabutan */}
            <div className="rounded-2xl border border-border p-6 lg:col-span-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-100 dark:bg-zinc-800">
                <KeyRound className="h-4.5 w-4.5" />
              </div>
              <h3 className="mt-4 text-[15px] font-semibold">
                Pencabutan sekali pakai
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                Penerbit memegang link manajemen dengan token sekali pakai.
                Setelah dicabut, status menjadi DIBATALKAN dan permanen.
              </p>
            </div>
            {/* Tanpa akun */}
            <div className="rounded-2xl border border-border p-6 lg:col-span-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-100 dark:bg-zinc-800">
                <ShieldCheck className="h-4.5 w-4.5" />
              </div>
              <h3 className="mt-4 text-[15px] font-semibold">
                Tanpa akun, tanpa biaya
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                Tidak perlu mendaftar untuk apa pun. Dokumen tetap bisa
                diterbitkan dan diverifikasi siapa saja.
              </p>
            </div>
            {/* PDF & DOCX */}
            <div className="rounded-2xl bg-muted p-6 lg:col-span-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-background ring-1 ring-border">
                <FileText className="h-4.5 w-4.5" />
              </div>
              <h3 className="mt-4 text-[15px] font-semibold">
                PDF & DOCX
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                File Word dikonversi otomatis ke PDF. File PDF diproses apa
                adanya.
              </p>
            </div>
          </div>
          </Reveal>
        </div>
      </section>

      {/* Keamanan */}
      <section
        id="keamanan"
        className="scroll-mt-20 border-t border-border/60 bg-muted/40 dark:bg-muted/20"
      >
        <div className="mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2">
          <Reveal>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Keamanan di setiap level
            </h2>
            <p className="mt-3 max-w-[46ch] leading-relaxed text-muted-foreground">
              Tidak ada kata sandi untuk dijaga dan tidak ada akun yang bisa
              diretas. Kepercayaan QR Sign dibangun dari kriptografi yang
              bisa dicek ulang oleh siapa pun.
            </p>
          </Reveal>
          <Reveal delay={120}>
          <div className="divide-y divide-border">
            <div className="flex gap-4 py-5 first:pt-0 last:pb-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <Hash className="h-4.5 w-4.5" />
              </div>
              <div>
                <h3 className="font-semibold">Integritas terverifikasi</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  Hash SHA-256 dokumen asli dan dokumen tertanda disimpan
                  permanen, dan dapat dibandingkan ulang kapan saja.
                </p>
              </div>
            </div>
            <div className="flex gap-4 py-5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <KeyRound className="h-4.5 w-4.5" />
              </div>
              <div>
                <h3 className="font-semibold">Pencabutan terkendali</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  Hanya penerbit yang memegang link manajemen. Token sekali
                  pakai disimpan sebagai hash; setelah dipakai, tidak bisa
                  digunakan lagi.
                </p>
              </div>
            </div>
            <div className="flex gap-4 py-5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <ScanLine className="h-4.5 w-4.5" />
              </div>
              <div>
                <h3 className="font-semibold">Verifikasi independen</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  Halaman verifikasi bersifat publik dan tidak menuntut
                  login. Penerima memeriksa status langsung dari sumber.
                </p>
              </div>
            </div>
          </div>
          </Reveal>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-20">
        <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
          <Reveal>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Pertanyaan umum
            </h2>
          </Reveal>
          <div className="mt-8 border-y border-border divide-y divide-border">
            {FAQS.map((f, i) => (
              <Reveal key={f.q} delay={i * 60}>
                <details className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-medium [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    {f.a}
                  </p>
                </details>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* CTA akhir */}
      <section className="bg-zinc-950">
        <Reveal className="mx-auto max-w-6xl px-4 py-20 text-center sm:px-6">
          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Siap untuk dokumen berikutnya?
          </h2>
          <p className="mt-3 text-zinc-400">
            Buat, tanda tangani, dan bagikan QR code dalam beberapa menit.
          </p>
          <Link href="/documents/create" className="mt-8 inline-block">
            <Button
              size="lg"
              className="bg-white text-zinc-950 hover:bg-zinc-200"
            >
              Buat Dokumen
              <ArrowRight className="ml-1.5 h-4 w-4" />
            </Button>
          </Link>
        </Reveal>
      </section>

      {/* Footer */}
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-zinc-950 text-white dark:bg-zinc-50 dark:text-zinc-950">
              <QrCode className="h-3.5 w-3.5" />
            </span>
            <span className="text-sm font-semibold">QR Sign</span>
            <span className="text-sm text-muted-foreground">
              © 2026
            </span>
          </div>
          <nav className="flex flex-wrap items-center gap-6 text-sm text-muted-foreground">
            <Link
              href="/documents/create"
              className="transition-colors hover:text-foreground"
            >
              Buat Dokumen
            </Link>
            <Link
              href="/verify"
              className="transition-colors hover:text-foreground"
            >
              Verifikasi
            </Link>
            <Link
              href="/#faq"
              className="transition-colors hover:text-foreground"
            >
              FAQ
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
