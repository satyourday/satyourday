"use client";

import { ArrowUpRight, Instagram } from "lucide-react";

interface AboutViewProps {
  onGoWork: () => void;
  onGoReferences: () => void;
}

const SERVICES = [
  {
    num: "01",
    title: "Visual Direction",
    desc: "Menentukan konsep foto, lighting, palet warna, serta moodboard kampanye dan branding agar tetap konsisten dari awal sampai hasil akhir.",
  },
  {
    num: "02",
    title: "Motion & Video",
    desc: "Produksi Reels, kinetic typography, transisi editorial, dan pacing video pendek yang tajam serta enak ditonton di feed.",
  },
  {
    num: "03",
    title: "Graphic Design",
    desc: "Desain poster, layout editorial, sistem tipografi, serta deck presentasi yang rapi dan siap dipakai klien.",
  },
];

const WORKFLOW = [
  {
    step: "01",
    title: "Pilih Referensi",
    desc: "Telusuri halaman References atau buka link moodboard yang kami kirim untuk menyamakan arah visual.",
  },
  {
    step: "02",
    title: "Diskusi Konsep",
    desc: "Kirim link referensi pilihanmu lewat DM Instagram @satyourday.io beserta gambaran singkat project.",
  },
  {
    step: "03",
    title: "Produksi & Delivery",
    desc: "Kita susun timeline, eksekusi visual/motion, lalu kirim hasil akhir siap tayang.",
  },
];

export function AboutView({ onGoWork, onGoReferences }: AboutViewProps) {
  return (
    <main className="min-h-[calc(100dvh-65px)] bg-[#FAFAFA] px-6 py-14 sm:px-10 md:py-20">
      <div className="mx-auto max-w-5xl">
        <p className="font-mono-editorial text-[10px] uppercase tracking-[0.14em] text-[#6B6B68]">
          About · Satyourday.
        </p>

        <h1 className="mt-4 max-w-3xl text-[clamp(2.2rem,5vw,3.9rem)] font-black leading-[0.98] tracking-[-0.04em] text-[#181818]">
          Studio kreatif untuk{" "}
          <span className="font-serif-editorial font-normal italic text-[#6B6B68]">
            visual, motion & direction
          </span>{" "}
          yang tepat sasaran.
        </h1>

        <p className="mt-6 max-w-2xl text-base leading-relaxed text-[#6B6B68]">
          <strong className="font-bold text-[#181818]">Satyourday.</strong>{" "}
          membantu brand, kreator, dan tim merancang visual yang kuat — mulai
          dari penyusunan moodboard referensi, arahan pemotretan, motion
          graphic, hingga sistem desain grafis yang rapi.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <a
            href="https://www.instagram.com/satyourday.io/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-[#181818] px-6 py-3 text-xs font-bold text-[#F5F5F2] transition-colors hover:bg-[#0B0B0D]"
          >
            <Instagram className="h-4 w-4" />
            <span>DM @satyourday.io</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          <button
            type="button"
            onClick={onGoWork}
            className="rounded-full border border-[#D8D7D0] bg-white px-5 py-3 text-xs font-semibold text-[#181818] transition-colors hover:border-[#181818]"
          >
            Lihat Selected Work
          </button>
          <button
            type="button"
            onClick={onGoReferences}
            className="rounded-full border border-[#D8D7D0] bg-white px-5 py-3 text-xs font-semibold text-[#181818] transition-colors hover:border-[#181818]"
          >
            Buka References
          </button>
        </div>

        {/* Services */}
        <section className="mt-20 border-t border-[#D8D7D0] pt-12">
          <p className="font-mono-editorial text-[10px] uppercase tracking-[0.14em] text-[#6B6B68]">
            Layanan Utama
          </p>
          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
            {SERVICES.map((s) => (
              <div
                key={s.num}
                className="rounded-[10px] border border-[#D8D7D0] bg-[#F3F2EC]/55 p-6"
              >
                <span className="font-mono-editorial text-[10px] uppercase tracking-[0.1em] text-[#6B6B68]">
                  {s.num}
                </span>
                <h2 className="mt-3 text-lg font-bold tracking-[-0.02em] text-[#181818]">
                  {s.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#6B6B68]">
                  {s.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Simple Collaboration Flow */}
        <section className="mt-16 border-t border-[#D8D7D0] pt-12">
          <p className="font-mono-editorial text-[10px] uppercase tracking-[0.14em] text-[#6B6B68]">
            Cara Kolaborasi
          </p>
          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
            {WORKFLOW.map((w) => (
              <div
                key={w.step}
                className="rounded-[10px] border border-[#D8D7D0] bg-white p-6"
              >
                <span className="font-mono-editorial text-[10px] font-bold text-[#181818]">
                  STEP {w.step}
                </span>
                <h3 className="mt-2 text-base font-bold tracking-[-0.02em] text-[#181818]">
                  {w.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#6B6B68]">
                  {w.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Footer */}
        <footer className="mt-16 flex flex-col items-start justify-between gap-3 border-t border-[#D8D7D0] pt-6 sm:flex-row sm:items-center">
          <span className="font-mono-editorial text-[10px] uppercase tracking-[0.1em] text-[#6B6B68]">
            © {new Date().getFullYear()} Satyourday.
          </span>
          <a
            href="https://www.instagram.com/satyourday.io/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-mono-editorial text-[10px] uppercase tracking-[0.1em] text-[#181818] transition-colors hover:text-[#6B6B68]"
          >
            <span>instagram.com/satyourday.io</span>
            <ArrowUpRight className="h-3 w-3" />
          </a>
        </footer>
      </div>
    </main>
  );
}
