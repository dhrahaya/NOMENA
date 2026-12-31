"use client";
import { useState } from "react";
import { api, useBaca } from "@/lib/api";
import {
  KATEGORI_ANGGOTA,
  UNIT_DEFAULT,
  UKURAN_HALAMAN_ANGGOTA,
  labelKategori,
  validasiDaftar,
  validasiProfil,
  muatDaftarAnggota,
} from "@/lib/anggota";
import {
  JENIS_SIMPANAN,
  JENIS_SETOR_MANUAL,
  LABEL_JENIS_SIMPANAN,
  ATURAN_PELEPASAN_SIMPANAN,
  validasiTransaksiSimpanan,
} from "@/lib/simpanan";
import { LABEL_KLASTER, filterAnggotaKlaster, nadaKlaster } from "@/lib/analitik";
import { useStore } from "@/lib/store";
import { Card, Row, Muted, Tag, Btn, H, Field, rp } from "@/components/ui";

const FORM_DAFTAR_AWAL = {
  email: "",
  nip_nik: "",
  nama: "",
  kategori: "AKTIF_PLN",
  unit: UNIT_DEFAULT,
  rekening: "",
  bukti: "",
};

const SelKategori = ({ value, onChange, disabled }) => (
  <label className="block text-[10px] text-slate-500">
    Kategori
    <select
      value={value}
      onChange={onChange}
      disabled={disabled}
      className="mb-2 mt-1 w-full rounded-lg border bg-white p-2.5 text-[13px]"
    >
      {KATEGORI_ANGGOTA.map((k) => (
        <option key={k.kode} value={k.kode}>
          {k.label} ({k.kode})
        </option>
      ))}
    </select>
  </label>
);

export function Keanggotaan() {
  const { toast } = useStore();
  const [halaman, setHalaman] = useState(0);
  const [q, setQ] = useState("");
  const [filterRisiko, setFilterRisiko] = useState("SEMUA");
  const [open, setOpen] = useState(false);
  const [f, setF] = useState(FORM_DAFTAR_AWAL);
  const [galatForm, setGalatForm] = useState("");
  const [sedang, setSedang] = useState(false);
  const [editId, setEditId] = useState(null);
  const [g, setG] = useState({ nama: "", unit: UNIT_DEFAULT, kategori: "AKTIF_PLN" });
  const [kasId, setKasId] = useState(null);
  const [tk, setTk] = useState({ aksi: "setor", jenis: "SUKARELA", nominal: "", bukti: "" });

  const { status, data, error, ulang } = useBaca(
    () => muatDaftarAnggota(api, halaman, UKURAN_HALAMAN_ANGGOTA),
    [halaman],
  );

  const daftar = Array.isArray(data) ? data : [];
  const list = filterAnggotaKlaster(daftar, { label: filterRisiko, q });

  const set = (k) => (e) => setF((prev) => ({ ...prev, [k]: e.target.value }));
  const setg = (k) => (e) => setG((prev) => ({ ...prev, [k]: e.target.value }));

  const simpanDaftar = async (e) => {
    e.preventDefault();
    if (sedang) return;
    setGalatForm("");
    const cek = validasiDaftar(f);
    if (!cek.ok) {
      setGalatForm(cek.error);
      return toast(cek.error);
    }
    setSedang(true);
    try {
      await api.panggil("daftar", cek.payload);
      toast("Anggota diaktifkan. Setoran pokok Rp25.000 dicatat sekali.");
      setF(FORM_DAFTAR_AWAL);
      setOpen(false);
      ulang();
    } catch (err) {
      const pesan = err?.message || "Gagal mendaftarkan anggota.";
      setGalatForm(pesan);
      toast(pesan);
    } finally {
      setSedang(false);
    }
  };

  const mulaiEdit = (x) => {
    setEditId(x.id_anggota);
    setGalatForm("");
    setG({
      nama: x.nama_lengkap || "",
      unit: x.unit_kerja || UNIT_DEFAULT,
      kategori: x.kategori_anggota || "AKTIF_PLN",
    });
  };

  const simpanProfil = async (e, id_anggota) => {
    e.preventDefault();
    if (sedang) return;
    setGalatForm("");
    const cek = validasiProfil({ id_anggota, ...g });
    if (!cek.ok) {
      setGalatForm(cek.error);
      return toast(cek.error);
    }
    setSedang(true);
    try {
      await api.panggil("profil", cek.payload);
      toast("Profil anggota diperbarui.");
      setEditId(null);
      ulang();
    } catch (err) {
      const pesan = err?.message || "Gagal memperbarui profil anggota.";
      setGalatForm(pesan);
      toast(pesan);
    } finally {
      setSedang(false);
    }
  };

  const mulaiKas = (x) => {
    setKasId(x.id_anggota);
    setEditId(null);
    setGalatForm("");
    setTk({ aksi: "setor", jenis: "SUKARELA", nominal: "", bukti: "" });
  };

  const simpanKas = async (e, id_anggota) => {
    e.preventDefault();
    if (sedang) return;
    setGalatForm("");
    const cek = validasiTransaksiSimpanan({ id_anggota, ...tk });
    if (!cek.ok) {
      setGalatForm(cek.error);
      return toast(cek.error);
    }
    setSedang(true);
    try {
      const hasil = await api.panggil(cek.aksi, cek.payload);
      toast(
        hasil?.jumlah_lunas > 0
          ? `${hasil.jumlah_lunas} cicilan lunas. Potongan ${rp(hasil.dipotong)}. Sisa setoran ${rp(hasil.sisa_setoran)}.`
          : cek.aksi === "setor"
          ? "Setoran simpanan berhasil dicatat."
          : "Penarikan simpanan berhasil dicatat.",
      );
      setKasId(null);
      ulang();
    } catch (err) {
      const pesan = err?.message || "Gagal memproses transaksi simpanan.";
      setGalatForm(pesan);
      toast(pesan);
    } finally {
      setSedang(false);
    }
  };

  const prosesKeluar = async (x) => {
    if (sedang) return;
    const konfirmasi = confirm(
      `Keluarkan ${x.nama_lengkap} dari keanggotaan?\n\nDampak: akses bisnis anggota akan dinonaktifkan. Pastikan tidak ada kredit terbuka/aktif.`,
    );
    if (!konfirmasi) return;
    setSedang(true);
    try {
      await api.panggil("keluar", { id_anggota: x.id_anggota });
      toast("Anggota berhasil dinonaktifkan (keluar).");
      ulang();
    } catch (err) {
      toast(err?.message || "Gagal memproses keluar anggota.");
    } finally {
      setSedang(false);
    }
  };

  if (open) {
    return (
      <form onSubmit={simpanDaftar}>
        <H>Keanggotaan</H>
        <Card>
          <b>Aktifkan / daftar anggota</b>
          <Muted>
            Email harus sudah terkonfirmasi di Supabase Auth. Setoran pokok Rp25.000
            dicatat otomatis sekali saat berhasil. Rekening disimpan sebagai teks dan
            tidak di-cache di browser.
          </Muted>
          <div className="mt-2">
            <Field
              label="Email terkonfirmasi"
              type="email"
              placeholder="nama@contoh.id"
              value={f.email}
              onChange={set("email")}
              disabled={sedang}
            />
            <Field
              label="NIP / NIK (teks kapital/angka)"
              placeholder="contoh: 1234567890"
              value={f.nip_nik}
              onChange={set("nip_nik")}
              disabled={sedang}
            />
            <Field
              label="Nama lengkap"
              placeholder="Nama sesuai identitas"
              value={f.nama}
              onChange={set("nama")}
              disabled={sedang}
            />
            <SelKategori value={f.kategori} onChange={set("kategori")} disabled={sedang} />
            <Field
              label="Unit kerja"
              placeholder="PLN Semarang"
              value={f.unit}
              onChange={set("unit")}
              disabled={sedang}
            />
            <Field
              label="Nomor rekening (teks 6–30 digit)"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder="001234567890"
              value={f.rekening}
              onChange={set("rekening")}
              disabled={sedang}
            />
            <Field
              label="Nomor referensi bukti setoran pokok"
              placeholder="BUKTI-POKOK-001"
              value={f.bukti}
              onChange={set("bukti")}
              disabled={sedang}
            />
          </div>
          {galatForm && (
            <div className="mb-2 rounded-lg bg-red-50 p-2 text-xs text-red-700">
              {galatForm}
            </div>
          )}
          <Btn type="submit" disabled={sedang}>
            {sedang ? "Menyimpan..." : "Aktifkan anggota"}
          </Btn>
          <Btn
            type="button"
            v="line"
            disabled={sedang}
            onClick={() => {
              setOpen(false);
              setGalatForm("");
            }}
          >
            Batal
          </Btn>
        </Card>
      </form>
    );
  }

  return (
    <>
      <H>Keanggotaan</H>
      <Field
        label="Cari"
        placeholder="Nama, NIP/NIK, atau unit kerja"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <div className="mb-2 flex flex-wrap gap-1.5">
        {["SEMUA", ...LABEL_KLASTER].map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setFilterRisiko(k)}
            className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${
              filterRisiko === k
                ? "border-brand bg-brand text-white"
                : "border-slate-200 bg-white text-slate-600"
            }`}
          >
            {k === "SEMUA" ? "Semua risiko" : k}
          </button>
        ))}
      </div>

      {status === "memuat" && (
        <Card>
          <Muted>Memuat daftar anggota...</Muted>
        </Card>
      )}

      {status === "gagal" && (
        <Card>
          <div className="text-xs text-red-700">
            {error?.message || "Gagal memuat daftar anggota."}
          </div>
          <Btn v="line" onClick={ulang}>
            Muat ulang
          </Btn>
        </Card>
      )}

      {status === "kosong" && (
        <Card>
          <Muted>Belum ada data anggota pada halaman ini.</Muted>
        </Card>
      )}

      {status === "sukses" && list.length === 0 && (
        <Card>
          <Muted>Tidak ada anggota yang cocok dengan pencarian.</Muted>
        </Card>
      )}

      {list.map((x) => (
        <Card key={x.id_anggota}>
          <Row>
            <div>
              <b>{x.nama_lengkap}</b>
              <div>
                <Muted>
                  {x.nip_nik} · {x.unit_kerja || "—"} · {labelKategori(x.kategori_anggota)}
                </Muted>
              </div>
              <div className="mt-1">
                <Tag t={nadaKlaster(x.klaster_risiko ?? "Belum dinilai")}>
                  Risiko: {x.klaster_risiko ?? "Belum dinilai"}
                </Tag>
              </div>
            </div>
            <Tag t={x.aktif ? "ok" : "bad"}>{x.aktif ? "Aktif" : "Nonaktif"}</Tag>
          </Row>
          {x.aktif && (
            <div className="mt-1 flex gap-1.5 text-[11px]">
              <button
                type="button"
                disabled={sedang}
                onClick={() => mulaiEdit(x)}
                className="flex-1 rounded-lg border border-brand py-1.5 text-brand disabled:opacity-50"
              >
                Ubah profil
              </button>
              <button
                type="button"
                disabled={sedang}
                onClick={() => mulaiKas(x)}
                className="flex-1 rounded-lg border border-brand py-1.5 text-brand disabled:opacity-50"
              >
                Simpanan
              </button>
              <button
                type="button"
                disabled={sedang}
                onClick={() => prosesKeluar(x)}
                className="flex-1 rounded-lg border border-red-600 py-1.5 text-red-600 disabled:opacity-50"
              >
                Keluar
              </button>
            </div>
          )}
          {kasId === x.id_anggota && (
            <form onSubmit={(e) => simpanKas(e, x.id_anggota)} className="mt-2 border-t pt-2">
              <label className="block text-[10px] text-slate-500">
                Aksi
                <select
                  value={tk.aksi}
                  onChange={(e) => {
                    const aksi = e.target.value;
                    setTk((prev) => ({
                      ...prev,
                      aksi,
                      jenis:
                        aksi === "setor" && !JENIS_SETOR_MANUAL.includes(prev.jenis)
                          ? "SUKARELA"
                          : prev.jenis,
                    }));
                  }}
                  disabled={sedang}
                  className="mb-2 mt-1 w-full rounded-lg border bg-white p-2.5 text-[13px]"
                >
                  <option value="setor">Setor (manual: SUKARELA / KHUSUS)</option>
                  <option value="tarik">Tarik</option>
                </select>
              </label>
              <label className="block text-[10px] text-slate-500">
                Jenis simpanan
                <select
                  value={tk.jenis}
                  onChange={(e) => setTk((prev) => ({ ...prev, jenis: e.target.value }))}
                  disabled={sedang}
                  className="mb-2 mt-1 w-full rounded-lg border bg-white p-2.5 text-[13px]"
                >
                  {(tk.aksi === "setor" ? JENIS_SETOR_MANUAL : JENIS_SIMPANAN).map((j) => (
                    <option key={j} value={j}>
                      {LABEL_JENIS_SIMPANAN[j]} ({j})
                    </option>
                  ))}
                </select>
              </label>
              <Muted>{ATURAN_PELEPASAN_SIMPANAN[tk.jenis]}</Muted>
              {tk.aksi === "setor" && tk.jenis === "SUKARELA" && (
                <Muted>
                  Setoran ini otomatis melunasi cicilan lewat jatuh tempo, mulai
                  dari yang tertua. Jika sisanya kurang untuk satu cicilan penuh,
                  sisanya masuk ke saldo sukarela. Saldo lama tetap utuh.
                </Muted>
              )}
              <Field
                label="Nominal (Rp)"
                type="number"
                min="1"
                placeholder="100000"
                value={tk.nominal}
                onChange={(e) => setTk((prev) => ({ ...prev, nominal: e.target.value }))}
                disabled={sedang}
              />
              <Field
                label="Nomor referensi bukti unik"
                placeholder="BUKTI-SMP-001"
                value={tk.bukti}
                onChange={(e) => setTk((prev) => ({ ...prev, bukti: e.target.value }))}
                disabled={sedang}
              />
              {galatForm && (
                <div className="mb-2 rounded-lg bg-red-50 p-2 text-xs text-red-700">
                  {galatForm}
                </div>
              )}
              <Btn type="submit" disabled={sedang}>
                {sedang ? "Memproses..." : tk.aksi === "setor" ? "Catat setoran" : "Catat penarikan"}
              </Btn>
              <Btn
                type="button"
                v="line"
                disabled={sedang}
                onClick={() => {
                  setKasId(null);
                  setGalatForm("");
                }}
              >
                Batal
              </Btn>
            </form>
          )}
          {editId === x.id_anggota && (
            <form onSubmit={(e) => simpanProfil(e, x.id_anggota)} className="mt-2 border-t pt-2">
              <Field
                label="Nama lengkap"
                value={g.nama}
                onChange={setg("nama")}
                disabled={sedang}
              />
              <Field
                label="Unit kerja"
                value={g.unit}
                onChange={setg("unit")}
                disabled={sedang}
              />
              <SelKategori value={g.kategori} onChange={setg("kategori")} disabled={sedang} />
              {galatForm && (
                <div className="mb-2 rounded-lg bg-red-50 p-2 text-xs text-red-700">
                  {galatForm}
                </div>
              )}
              <Btn type="submit" disabled={sedang}>
                {sedang ? "Menyimpan..." : "Simpan profil"}
              </Btn>
              <Btn
                type="button"
                v="line"
                disabled={sedang}
                onClick={() => {
                  setEditId(null);
                  setGalatForm("");
                }}
              >
                Batal
              </Btn>
            </form>
          )}
        </Card>
      ))}

      <div className="mt-2 flex items-center justify-between gap-2 text-xs">
        <button
          type="button"
          disabled={halaman === 0 || status === "memuat"}
          onClick={() => setHalaman((p) => Math.max(0, p - 1))}
          className="rounded-lg border px-3 py-1.5 disabled:opacity-50"
        >
          Sebelumnya
        </button>
        <Muted>Halaman {halaman + 1}</Muted>
        <button
          type="button"
          disabled={daftar.length < UKURAN_HALAMAN_ANGGOTA || status === "memuat"}
          onClick={() => setHalaman((p) => p + 1)}
          className="rounded-lg border px-3 py-1.5 disabled:opacity-50"
        >
          Berikutnya
        </button>
      </div>

      <Btn onClick={() => setOpen(true)}>Tambah / aktifkan anggota</Btn>
    </>
  );
}
