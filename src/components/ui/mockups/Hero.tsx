"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";

/**
 * HERO, following the real frontend in `hero-ojk-its/hero`.
 *
 * The path shown is the one the product exists for: a draft regulation goes in,
 * comes back summarised, is compared article by article with what is already in
 * force, and an analyst accepts or rejects each finding before anything can be
 * exported. The interface is in Indonesian because the product is.
 *
 * Every regulation, number and article below is invented, and named "Contoh"
 * (example) so it cannot be mistaken for a real one. The project's own
 * documents are under NDA and none of them appear here.
 */

const RED = "#b91c1c";

type Kind = "baru" | "melengkapi" | "sama" | "menggantikan" | "konflik";
type Verdict = "valid" | "tidak";
type View = "analisa" | "kb";
type Stage = "unggah" | "proses" | "hasil";

const KIND: Record<Kind, { label: string; fg: string; bg: string }> = {
  konflik: { label: "Konflik", fg: "#b91c1c", bg: "#fef2f2" },
  menggantikan: { label: "Menggantikan", fg: "#b45309", bg: "#fffbeb" },
  melengkapi: { label: "Melengkapi", fg: "#1d4ed8", bg: "#eff6ff" },
  sama: { label: "Sama", fg: "#4b5563", bg: "#f3f4f6" },
  baru: { label: "Baru", fg: "#047857", bg: "#ecfdf5" },
};

interface Finding {
  id: number;
  kind: Kind;
  article: string;
  draft: string;
  against?: { doc: string; article: string; text: string };
}

const FINDINGS: Finding[] = [
  {
    id: 1,
    kind: "konflik",
    article: "Pasal 7 ayat (2)",
    draft: "Penyelenggara wajib melaporkan gangguan sistem paling lambat 3 (tiga) hari kerja sejak gangguan diketahui.",
    against: {
      doc: "Peraturan Contoh Nomor 4 Tahun 2023",
      article: "Pasal 12 ayat (1)",
      text: "Gangguan sistem wajib dilaporkan paling lambat 1 x 24 jam sejak gangguan diketahui.",
    },
  },
  {
    id: 2,
    kind: "menggantikan",
    article: "Pasal 31",
    draft: "Pada saat peraturan ini berlaku, Peraturan Contoh Nomor 9 Tahun 2018 dicabut dan dinyatakan tidak berlaku.",
    against: {
      doc: "Peraturan Contoh Nomor 9 Tahun 2018",
      article: "Seluruh ketentuan",
      text: "Tata kelola aplikasi bagi penyelenggara layanan digital.",
    },
  },
  {
    id: 3,
    kind: "melengkapi",
    article: "Pasal 14",
    draft: "Pengujian keamanan aplikasi dilakukan paling sedikit 1 (satu) kali dalam setahun oleh pihak independen.",
    against: {
      doc: "Peraturan Contoh Nomor 4 Tahun 2023",
      article: "Pasal 20",
      text: "Penyelenggara wajib melakukan pengujian keamanan aplikasi secara berkala.",
    },
  },
  {
    id: 4,
    kind: "sama",
    article: "Pasal 5 ayat (1)",
    draft: "Penyelenggara wajib memiliki kebijakan tertulis mengenai pengembangan aplikasi.",
    against: {
      doc: "Peraturan Contoh Nomor 11 Tahun 2021",
      article: "Pasal 6",
      text: "Penyelenggara wajib memiliki kebijakan tertulis mengenai pengembangan aplikasi.",
    },
  },
  {
    id: 5,
    kind: "baru",
    article: "Pasal 18",
    draft: "Penyelenggara wajib menyediakan catatan perubahan untuk setiap rilis aplikasi yang digunakan konsumen.",
  },
];

const TAKEAWAYS = [
  { tag: "Kewajiban", text: "Kebijakan pengembangan aplikasi harus tertulis dan disetujui direksi.", ref: "Pasal 5" },
  { tag: "Pelaporan", text: "Gangguan sistem dilaporkan dalam tiga hari kerja.", ref: "Pasal 7" },
  { tag: "Kewajiban", text: "Uji keamanan oleh pihak independen, sekali setahun.", ref: "Pasal 14" },
  { tag: "Sanksi", text: "Teguran tertulis, lalu pembatasan layanan baru.", ref: "Pasal 27" },
];

const DOCS = [
  { title: "Tata Kelola Teknologi Informasi", no: "Peraturan Contoh 4/2023", field: "Teknologi Informasi", year: 2023, live: true },
  { title: "Pengembangan Aplikasi oleh Penyelenggara", no: "Peraturan Contoh 11/2021", field: "Teknologi Informasi", year: 2021, live: true },
  { title: "Tata Kelola Aplikasi Layanan Digital", no: "Peraturan Contoh 9/2018", field: "Teknologi Informasi", year: 2018, live: false },
  { title: "Perlindungan Data Konsumen", no: "Peraturan Contoh 6/2022", field: "Perlindungan Konsumen", year: 2022, live: true },
  { title: "Penanganan Pengaduan Konsumen", no: "Peraturan Contoh 3/2020", field: "Perlindungan Konsumen", year: 2020, live: true },
  { title: "Penyampaian Laporan Berkala", no: "Surat Edaran Contoh 15/2019", field: "Pelaporan", year: 2019, live: true },
];

const STEPS = ["Membaca naskah", "Memecah bab, pasal, dan ayat", "Mencari peraturan terkait", "Membandingkan per pasal"];

function Pill({ children, fg, bg }: { children: ReactNode; fg: string; bg: string }) {
  return (
    <span
      className="inline-flex shrink-0 items-center rounded-full px-2 py-[3px] text-[11px] font-semibold"
      style={{ color: fg, background: bg }}
    >
      {children}
    </span>
  );
}

function Button({
  children,
  onClick,
  primary,
  disabled,
}: {
  children: ReactNode;
  onClick: () => void;
  primary?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="rounded-lg px-4 py-2 text-[13px] font-semibold transition-colors disabled:cursor-not-allowed"
      style={
        disabled
          ? { background: "#f3f4f6", color: "#6b7280" }
          : primary
            ? { background: RED, color: "#fff" }
            : { background: "#fff", color: "#374151", boxShadow: "inset 0 0 0 1px #d1d5db" }
      }
    >
      {children}
    </button>
  );
}

export function HeroMockup() {
  const [view, setView] = useState<View>("analisa");
  const [stage, setStage] = useState<Stage>("hasil");

  return (
    <div className="flex h-full flex-col text-[#111827]" style={{ background: "#f9fafb", fontFamily: "var(--font-inter)" }}>
      <header className="flex h-[56px] shrink-0 items-center justify-between border-b border-gray-200 bg-white px-6">
        <span className="text-[21px] font-bold tracking-tight">
          HERO<span style={{ color: RED }}>.</span>
        </span>
        <span className="text-[12.5px] text-gray-600">
          Analis Contoh <span className="text-gray-400">·</span> Analis
        </span>
      </header>

      <div className="flex min-h-0 flex-1">
        <nav aria-label="HERO" className="w-[208px] shrink-0 space-y-1 border-r border-gray-200 bg-white px-3 py-4">
          {(
            [
              ["analisa", "Analisa Regulasi"],
              ["kb", "Knowledge Base"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setView(id)}
              aria-current={view === id ? "page" : undefined}
              className="block w-full rounded-lg px-3 py-2.5 text-left text-[13.5px] transition-colors"
              style={
                view === id
                  ? { background: "#fef2f2", color: RED, fontWeight: 600 }
                  : { color: "#4b5563", fontWeight: 500 }
              }
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="min-w-0 flex-1 overflow-y-auto p-6">
          {view === "kb" ? <KnowledgeBase /> : <Analysis stage={stage} setStage={setStage} />}
        </div>
      </div>
    </div>
  );
}

function Analysis({ stage, setStage }: { stage: Stage; setStage: (s: Stage) => void }) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (stage !== "proses") return;
    const t = setTimeout(() => (step < STEPS.length ? setStep(step + 1) : setStage("hasil")), 620);
    return () => clearTimeout(t);
  }, [stage, step, setStage]);

  if (stage === "hasil") return <Findings onRestart={() => setStage("unggah")} />;

  return (
    <div>
      <h2 className="text-[22px] font-bold tracking-tight">Analisa Regulasi</h2>
      <div className="mt-5 grid h-[470px] place-items-center rounded-xl border border-dashed border-gray-300 bg-white">
        {stage === "unggah" ? (
          <div className="text-center">
            <p className="text-[16px] font-semibold">Unggah rancangan peraturan</p>
            <p className="mt-1.5 text-[13px] text-gray-500">Hanya PDF. Rancangan tidak masuk ke Knowledge Base.</p>
            <div className="mt-6">
              <Button
                primary
                onClick={() => {
                  setStep(0);
                  setStage("proses");
                }}
              >
                Pakai rancangan contoh
              </Button>
            </div>
          </div>
        ) : (
          <ol className="w-[320px] space-y-4" aria-live="polite">
            {STEPS.map((label, i) => (
              <li key={label} className="flex items-center gap-3 text-[14px]" style={{ color: i <= step ? "#111827" : "#6b7280" }}>
                <span
                  className="grid h-5 w-5 place-items-center rounded-full text-[11px] text-white transition-colors"
                  style={{ background: i < step ? "#047857" : i === step ? RED : "#e5e7eb" }}
                >
                  {i < step ? "✓" : ""}
                </span>
                {label}
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}

function Findings({ onRestart }: { onRestart: () => void }) {
  const [filter, setFilter] = useState<Kind | null>(null);
  const [verdicts, setVerdicts] = useState<Record<number, Verdict>>({ 4: "valid" });
  const [open, setOpen] = useState(1);
  const [exported, setExported] = useState(false);

  const judged = Object.keys(verdicts).length;
  const complete = judged === FINDINGS.length;
  const shown = FINDINGS.filter((f) => !filter || f.kind === filter);

  const judge = (id: number, v: Verdict) => {
    setVerdicts((all) => ({ ...all, [id]: v }));
    setExported(false);
    const next = FINDINGS.find((f) => f.id !== id && !verdicts[f.id] && (!filter || f.kind === filter));
    if (next) setOpen(next.id);
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_292px] items-start gap-5">
      <div>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-[20px] font-bold leading-snug tracking-tight">
              Rancangan Peraturan Contoh tentang Pengembangan Aplikasi
            </h2>
            <p className="mt-1 text-[12.5px] text-gray-500">32 pasal, dibandingkan dengan 6 peraturan. Mode deterministik.</p>
          </div>
          <Pill fg="#92400e" bg="#fef3c7">
            Draft / Rekomendasi
          </Pill>
        </div>

        <div className="mt-4 inline-flex gap-0.5 rounded-lg bg-gray-100 p-0.5">
          {([null, ...(Object.keys(KIND) as Kind[])] as const).map((k) => {
            const on = filter === k;
            const n = k ? FINDINGS.filter((f) => f.kind === k).length : FINDINGS.length;
            return (
              <button
                key={k ?? "semua"}
                aria-pressed={on}
                onClick={() => {
                  setFilter(k);
                  const first = FINDINGS.find((f) => !k || f.kind === k);
                  if (first) setOpen(first.id);
                }}
                className="h-8 rounded-md px-2.5 text-[12px] transition-colors"
                style={on ? { background: "#fff", color: "#111827", fontWeight: 600 } : { color: "#4b5563" }}
              >
                {k ? KIND[k].label : "Semua"} ({n})
              </button>
            );
          })}
        </div>

        <ul className="mt-3 space-y-2">
          {shown.map((f) => {
            const on = open === f.id;
            const verdict = verdicts[f.id];
            return (
              <li key={f.id} className="rounded-xl border border-gray-200 bg-white">
                <button
                  aria-expanded={on}
                  onClick={() => setOpen(on ? 0 : f.id)}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left"
                >
                  <Pill {...KIND[f.kind]}>{KIND[f.kind].label}</Pill>
                  <span className="text-[13.5px] font-semibold">{f.article}</span>
                  <span className="min-w-0 flex-1 truncate text-[12.5px] text-gray-500">{on ? "" : f.draft}</span>
                  {verdict && (
                    <span className="text-[12px] font-semibold" style={{ color: verdict === "valid" ? "#047857" : "#6b7280" }}>
                      {verdict === "valid" ? "Valid" : "Tidak relevan"}
                    </span>
                  )}
                </button>

                {on && (
                  <div className="border-t border-gray-100 px-4 pb-4 pt-3">
                    <div className={`grid gap-4 ${f.against ? "grid-cols-2" : ""}`}>
                      <div>
                        <p className="text-[11.5px] font-semibold text-gray-500">Rancangan, {f.article}</p>
                        <p className="mt-1.5 text-[13px] leading-relaxed">{f.draft}</p>
                      </div>
                      {f.against ? (
                        <div>
                          <p className="text-[11.5px] font-semibold text-gray-500">
                            {f.against.doc}, {f.against.article}
                          </p>
                          <p className="mt-1.5 text-[13px] leading-relaxed">{f.against.text}</p>
                        </div>
                      ) : (
                        <p className="text-[12.5px] text-gray-500">Tidak ada pasal pembanding di Knowledge Base.</p>
                      )}
                    </div>
                    <div className="mt-4 flex gap-2">
                      <Button primary={verdict === "valid"} onClick={() => judge(f.id, "valid")}>
                        Valid
                      </Button>
                      <Button primary={verdict === "tidak"} onClick={() => judge(f.id, "tidak")}>
                        Tidak relevan
                      </Button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      <aside className="space-y-4">
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <p className="text-[13.5px] font-semibold">Penilaian analis</p>
          <p className="mt-1 text-[12.5px] text-gray-500">
            {judged} dari {FINDINGS.length} temuan dinilai
          </p>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-gray-100">
            <div
              className="h-full origin-left rounded-full transition-transform duration-500"
              style={{ background: complete ? "#047857" : RED, transform: `scaleX(${judged / FINDINGS.length})` }}
            />
          </div>
          <div className="mt-4">
            <Button primary disabled={!complete} onClick={() => setExported(true)}>
              Ekspor Catatan Dinas
            </Button>
          </div>
          <p role="status" className="mt-3 text-[12px] leading-relaxed text-gray-500">
            {exported
              ? "Draf catatan dinas siap. Keputusan akhir tetap di tangan unit terkait."
              : complete
                ? "Semua temuan sudah dinilai."
                : "Bisa diekspor setelah semua temuan dinilai."}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <p className="text-[13.5px] font-semibold">Key Takeaways</p>
          <ul className="mt-3 space-y-3">
            {TAKEAWAYS.map((k) => (
              <li key={k.text} className="text-[12.5px] leading-relaxed">
                {k.text}
                <span className="block text-[11.5px] text-gray-500">
                  {k.tag}, {k.ref}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <Button onClick={onRestart}>Analisa rancangan lain</Button>
      </aside>
    </div>
  );
}

function KnowledgeBase() {
  const [query, setQuery] = useState("");
  const [field, setField] = useState("");
  const fields = useMemo(() => [...new Set(DOCS.map((d) => d.field))], []);
  const rows = DOCS.filter(
    (d) => (!field || d.field === field) && `${d.title} ${d.no}`.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <div>
      <h2 className="text-[22px] font-bold tracking-tight">Knowledge Base</h2>
      <div className="mt-5 flex gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari judul atau nomor peraturan"
          aria-label="Cari judul atau nomor peraturan"
          className="h-10 flex-1 rounded-lg border border-gray-300 bg-white px-3 text-[13.5px] outline-none placeholder:text-gray-500 focus:border-red-700"
        />
        <select
          value={field}
          onChange={(e) => setField(e.target.value)}
          aria-label="Bidang"
          className="h-10 rounded-lg border border-gray-300 bg-white px-3 text-[13.5px]"
        >
          <option value="">Semua bidang</option>
          {fields.map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
      </div>

      <table className="mt-4 w-full overflow-hidden rounded-xl bg-white text-left text-[13px] shadow-[0_0_0_1px_#e5e7eb]">
        <thead className="text-[12px] text-gray-500">
          <tr className="border-b border-gray-200">
            <th className="px-4 py-3 font-semibold">Peraturan</th>
            <th className="px-4 py-3 font-semibold">Bidang</th>
            <th className="px-4 py-3 font-semibold">Tahun</th>
            <th className="px-4 py-3 font-semibold">Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((d) => (
            <tr key={d.no} className="border-b border-gray-100 last:border-0">
              <td className="px-4 py-3.5">
                <span className="block font-semibold">{d.title}</span>
                <span className="text-[12px] text-gray-500">{d.no}</span>
              </td>
              <td className="px-4 py-3.5 text-gray-600">{d.field}</td>
              <td className="px-4 py-3.5 tabular-nums text-gray-600">{d.year}</td>
              <td className="px-4 py-3.5">
                {d.live ? (
                  <Pill fg="#047857" bg="#ecfdf5">Berlaku</Pill>
                ) : (
                  <Pill fg="#b91c1c" bg="#fef2f2">Dicabut</Pill>
                )}
              </td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={4} className="px-4 py-12 text-center text-gray-500">
                Tidak ada peraturan yang cocok.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
