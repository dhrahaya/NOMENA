// Lapisan baca (Supabase RLS) dan pemanggilan Edge Function `nomena`.
// Aturan: baca langsung via RLS dengan kolom eksplisit + urutan stabil + range inklusif;
// semua mutasi bisnis melalui Edge `nomena`; tidak ada retry otomatis untuk transaksi.
import { useCallback, useEffect, useRef, useState } from "react";
import { supabase, pesanKonfigurasi } from "./supabase.js";

// Error terkelola untuk UI. Menyimpan status HTTP tanpa membocorkan isi respons.
export class ApiError extends Error {
  constructor(pesan, { status = 0, jenis = "" } = {}) {
    super(pesan);
    this.name = "ApiError";
    this.status = status;
    this.jenis = jenis; // FunctionsHttpError | FunctionsRelayError | FunctionsFetchError
  }
}

const PESAN_DEFAULT = "Terjadi kesalahan. Coba lagi atau hubungi Pengelola.";
const PESAN_STATUS = {
  400: "Input tidak valid.",
  401: "Sesi tidak valid. Silakan masuk ulang.",
  403: "Akses ditolak untuk peran Anda.",
  409: "Data duplikat.",
  413: "Berkas terlalu besar.",
  503: "Layanan sedang tidak tersedia. Coba lagi nanti.",
};
const PESAN_JARINGAN = "Jaringan bermasalah. Periksa koneksi Anda.";

// Ubah error mentah SDK menjadi ApiError.
// `error.context` berupa Response untuk FunctionsHttpError/FunctionsRelayError
// dan error fetch untuk FunctionsFetchError. Hanya field teks `error` dari server
// yang diambil; isi respons lain (yang mungkin sensitif) tidak pernah dikembalikan.
async function jadikanApiError(error) {
  if (error instanceof ApiError) return error;
  const jenis = error?.name || "";
  const ctx = error?.context;
  let status = Number(error?.status) || 0;
  let pesan = "";

  if (ctx && typeof ctx.status === "number") status = ctx.status;
  if (ctx && typeof ctx.clone === "function") {
    try {
      const body = await ctx.clone().json();
      if (body && typeof body.error === "string") pesan = body.error;
    } catch {
      pesan = "";
    }
  }
  if (!pesan && !ctx && typeof error?.message === "string") {
    pesan = /fetch|network|load failed/i.test(error.message) ? PESAN_JARINGAN : error.message;
  }
  if (!pesan) {
    pesan =
      jenis === "FunctionsFetchError"
        ? PESAN_JARINGAN
        : PESAN_STATUS[status] || PESAN_DEFAULT;
  }
  return new ApiError(pesan, { status, jenis });
}

// Normalkan hasil unduhan: Blob (xlsx/pdf) diteruskan, teks (csv) dibungkus Blob.
export function siapkanUnduhan(data) {
  if (typeof Blob !== "undefined" && data instanceof Blob) return data;
  const teks = typeof data === "string" ? data : data == null ? "" : String(data);
  return new Blob([teks], { type: "text/csv;charset=utf-8" });
}

// Simpan hasil unduhan sebagai berkas. Hanya berjalan di browser.
export function simpanUnduhan(data, nama) {
  if (typeof document === "undefined") return false;
  const blob = siapkanUnduhan(data);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nama;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  return true;
}

// Buat instance API. `client` dapat diinjeksi untuk pengujian (mock).
export function buatApi(client = supabase) {
  const klien = () => {
    if (!client) throw new ApiError(pesanKonfigurasi);
    return client;
  };

  // Jalur JSON: body {aksi, ...payload}.
  async function panggil(aksi, payload = {}) {
    const { data, error } = await klien().functions.invoke("nomena", {
      body: { aksi, ...payload },
    });
    if (error) throw await jadikanApiError(error);
    return data;
  }

  // Jalur FormData: kirim berkas apa adanya (boundary diatur SDK).
  async function unggah(form) {
    const { data, error } = await klien().functions.invoke("nomena", { body: form });
    if (error) throw await jadikanApiError(error);
    return data;
  }

  // Jalur unduhan: Blob (xlsx/pdf) atau teks (csv) dari Edge.
  async function unduh(aksi, payload = {}) {
    return panggil(aksi, payload);
  }

  // Baca tabel via RLS: kolom eksplisit, urutan stabil, range inklusif.
  async function baca(tabel, kolom, { dari = 0, sampai = 49, urut, naik = true } = {}) {
    if (!Array.isArray(kolom) || kolom.length === 0) {
      throw new ApiError("Kolom baca wajib eksplisit.");
    }
    const kunci = urut || kolom[0];
    const { data, error } = await klien()
      .from(tabel)
      .select(kolom.join(","))
      .order(kunci, { ascending: naik })
      .range(dari, sampai);
    if (error) throw await jadikanApiError(error);
    return data ?? [];
  }

  return { panggil, unggah, unduh, baca };
}

// Instance default untuk aplikasi (memakai klien dari lib/supabase.js).
export const api = buatApi();

// Hook baca yang memisahkan keadaan: idle | memuat | kosong | gagal | sukses.
// Permintaan lama yang batal tidak boleh menimpa hasil yang lebih baru.
export function useBaca(muat, deps = []) {
  const [keadaan, setKeadaan] = useState({ status: "idle", data: null, error: null });
  const [penanda, setPenanda] = useState(0);
  const hidup = useRef(true);
  useEffect(() => {
    hidup.current = true;
    return () => {
      hidup.current = false;
    };
  }, []);
  useEffect(() => {
    let batal = false;
    setKeadaan({ status: "memuat", data: null, error: null });
    Promise.resolve()
      .then(muat)
      .then(
        (data) => {
          if (batal || !hidup.current) return;
          const kosong = data == null || (Array.isArray(data) && data.length === 0);
          setKeadaan({ status: kosong ? "kosong" : "sukses", data, error: null });
        },
        (error) => {
          if (batal || !hidup.current) return;
          setKeadaan({ status: "gagal", data: null, error });
        },
      );
    return () => {
      batal = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, penanda]);
  const ulang = useCallback(() => setPenanda((x) => x + 1), []);
  return { ...keadaan, ulang };
}
