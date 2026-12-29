"use client";
import { useState } from "react";
import { api, useBaca } from "@/lib/api";
import {
  LABEL_STATUS_PINJAMAN,
  aksiUntukPinjaman,
  muatPinjaman,
  validasiPutus,
  validasiCair,
} from "@/lib/pinjaman";
import { nadaKlaster } from "@/lib/analitik";
import { useStore } from "@/lib/store";
import { Card, Row, Muted, Tag, Btn, H, Field, rp } from "@/components/ui";

const TITLE = ["Analisis kredit & pencairan", "Persetujuan Pengurus", "Validasi akhir Pengawas"];
const STAGE_FILTER = [
  (p) => ["DIAJUKAN", "ANALISIS"].includes(p.status_pinjaman) || (p.status_pinjaman === "AKTIF" && !p.tgl_cair),
  (p) => p.status_pinjaman === "MENUNGGU_PENGURUS",
  (p) => p.status_pinjaman === "MENUNGGU_PENGAWAS",
];

function Item({ p, role, ulang }) {
  const { toast } = useStore();
  const [sedang, setSedang] = useState(false);
  const [modeTolak, setModeTolak] = useState(false);
  const [catatan, setCatatan] = useState("");
  const [bukti, setBukti] = useState("");
  const aksi = aksiUntukPinjaman(role, p);

  const jalankanAnalisis = async () => {
    if (sedang || aksi !== "analisis") return;
    setSedang(true);
    try {
      await api.panggil("analisis", { id_pinjaman: p.id_pinjaman });
      toast("Pinjaman masuk tahap ANALISIS.");
      ulang();
    } catch (err) {
      toast(err?.message || "Gagal memulai analisis.");
      ulang();
    } finally {
      setSedang(false);
    }
  };

  const jalankanPutus = async (keputusan) => {
    if (sedang || aksi !== "putus") return;
    const cek = validasiPutus({ id_pinjaman: p.id_pinjaman, keputusan, catatan });
    if (!cek.ok) return toast(cek.error);
    setSedang(true);
    try {
      await api.panggil("putus", cek.payload);
      toast(
        keputusan === "DISETUJUI"
          ? role === "pengawas"
            ? "Validasi akhir disetujui. Pencairan fisik dicatat terpisah oleh Pengelola."
            : "Keputusan DISETUJUI tersimpan."
          : "Pengajuan DITOLAK.",
      );
      setModeTolak(false);
      setCatatan("");
      ulang();
    } catch (err) {
      toast(err?.message || "Gagal menyimpan keputusan. Antrean disegarkan.");
      ulang();
    } finally {
      setSedang(false);
    }
  };

  const jalankanCair = async (e) => {
    e.preventDefault();
    if (sedang || aksi !== "cair") return;
    const cek = validasiCair({ id_pinjaman: p.id_pinjaman, bukti });
    if (!cek.ok) return toast(cek.error);
    setSedang(true);
    try {
      await api.panggil("cair", cek.payload);
      toast("Bukti pencairan fisik dicatat.");
      setBukti("");
      ulang();
    } catch (err) {
      toast(err?.message || "Gagal mencatat pencairan. Antrean disegarkan.");
      ulang();
    } finally {
      setSedang(false);
    }
  };

  return (
    <Card>
      <Row>
        <div>
          <b>{p.id_pinjaman}</b>
          <div>
            <Muted>
              {rp(Number(p.plafon) || 0)} · {p.tenor_bulan} bln · {p.metode_pencairan || "—"}
            </Muted>
          </div>
        </div>
        <Tag t={p.status_pinjaman === "AKTIF" ? "ok" : "warn"}>
          {LABEL_STATUS_PINJAMAN[p.status_pinjaman] || p.status_pinjaman}
        </Tag>
      </Row>
      {p.flag_plafon_khusus && (
        <div className="my-1 rounded-lg bg-amber-50 p-2 text-xs text-amber-800">
          Flag plafon khusus (&gt; Rp30.000.000).
        </div>
      )}
      <Row>
        <Muted>{p.nama_peminjam ? `Peminjam · ${p.nama_peminjam}` : "Klaster risiko (informatif)"}</Muted>
        <Tag t={nadaKlaster(p.klaster_risiko ?? "Belum dinilai")}>
          Risiko: {p.klaster_risiko ?? "Belum dinilai"}
        </Tag>
      </Row>
      <Row>
        <Muted>Potongan SWKP</Muted>
        <b>{rp(Number(p.swkp_nominal) || 0)}</b>
      </Row>
      <Row>
        <Muted>Dana bersih</Muted>
        <b>{rp(Number(p.dana_bersih) || 0)}</b>
      </Row>
      {p.tujuan && (
        <Row>
          <Muted>Tujuan</Muted>
          <span className="text-xs">{p.tujuan}</span>
        </Row>
      )}

      {aksi === "analisis" && (
        <Btn disabled={sedang} onClick={jalankanAnalisis}>
          {sedang ? "Memproses..." : "Mulai analisis"}
        </Btn>
      )}

      {aksi === "putus" && !modeTolak && (
        <>
          <Btn disabled={sedang} onClick={() => jalankanPutus("DISETUJUI")}>
            {sedang
              ? "Memproses..."
              : role === "pengawas"
                ? "Setujui validasi akhir"
                : role === "pengurus"
                  ? "Setujui pengajuan"
                  : "Teruskan ke Pengurus"}
          </Btn>
          <Btn v="bad" disabled={sedang} onClick={() => setModeTolak(true)}>
            Tolak pengajuan
          </Btn>
        </>
      )}

      {aksi === "putus" && modeTolak && (
        <div className="mt-2 border-t pt-2">
          <label className="block text-[10px] text-slate-500">
            Alasan penolakan (wajib, min. 5 karakter)
            <textarea
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              rows={3}
              disabled={sedang}
              className="mt-1 w-full rounded-lg border p-2 text-[13px] text-slate-800"
              placeholder="Tuliskan alasan penolakan"
            />
          </label>
          <Btn v="bad" disabled={sedang || catatan.trim().length < 5} onClick={() => jalankanPutus("DITOLAK")}>
            {sedang ? "Mengirim..." : "Konfirmasi tolak"}
          </Btn>
          <Btn v="line" disabled={sedang} onClick={() => setModeTolak(false)}>
            Batal
          </Btn>
        </div>
      )}

      {aksi === "cair" && (
        <form onSubmit={jalankanCair} className="mt-2 border-t pt-2">
          <Muted>
            Persetujuan akhir sudah selesai. Catat nomor bukti pencairan fisik unik setelah
            penyerahan/transfer dana dilakukan. Aplikasi tidak memindahkan uang otomatis.
          </Muted>
          <Field
            label="Nomor referensi bukti pencairan fisik"
            placeholder="CAIR-2026-001"
            value={bukti}
            onChange={(e) => setBukti(e.target.value)}
            disabled={sedang}
          />
          <Btn type="submit" disabled={sedang}>
            {sedang ? "Mencatat..." : "Catat pencairan fisik"}
          </Btn>
        </form>
      )}
    </Card>
  );
}

export function Approval({ stage }) {
  const { s } = useStore();
  const role = s.session?.role;
  const { status, data, error, ulang } = useBaca(() => muatPinjaman(api), [stage]);
  const semua = Array.isArray(data) ? data : [];
  const list = semua.filter(STAGE_FILTER[stage] || (() => false));

  return (
    <>
      <H>{TITLE[stage] || "Persetujuan"}</H>
      {status === "memuat" && (
        <Card>
          <Muted>Memuat antrean pinjaman...</Muted>
        </Card>
      )}
      {status === "gagal" && (
        <Card>
          <div className="text-xs text-red-700">
            {error?.message || "Gagal memuat antrean."}
          </div>
          <Btn v="line" onClick={ulang}>
            Muat ulang
          </Btn>
        </Card>
      )}
      {status !== "memuat" && status !== "gagal" && list.length === 0 && (
        <Card>
          <Muted>Tidak ada pengajuan menunggu pada tahap ini.</Muted>
        </Card>
      )}
      {list.map((p) => (
        <Item key={p.id_pinjaman} p={p} role={role} ulang={ulang} />
      ))}
    </>
  );
}
