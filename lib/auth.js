// Alur Auth Supabase di luar siklus React: signUp (registrasi), lupa sandi, perbarui sandi.
// Dua hal yang SENGAJA tidak dilakukan di sini:
//   1) Tidak menyimpan sandi di mana pun (store hanya menyimpan sesi hasil Auth).
//   2) Tidak memberi akses koperasi — pendaftaran Auth ≠ keanggotaan. Aktivasi dilakukan
//      Pengelola lewat aksi Edge `daftar` (verifikasi email terkonfirmasi + identitas).
import { supabase, pesanKonfigurasi } from "./supabase.js";

// URL kembali untuk konfirmasi email & pemulihan sandi pada static export.
// URL ini WAJIB diizinkan admin di Supabase (Authentication → URL Configuration):
//   Site URL        : https://<akun>.github.io/NOMENA/
//   Redirect URLs   : https://<akun>.github.io/NOMENA/ , http://localhost:3000/NOMENA/
export function urlKembaliAuth(lokasi = typeof window !== "undefined" ? window.location : null) {
  if (!lokasi || !lokasi.origin) return "/NOMENA/";
  return `${lokasi.origin}/NOMENA/`;
}

const PESAN_JARINGAN = "Jaringan bermasalah. Periksa koneksi Anda.";

// Petakan error Auth menjadi pesan yang bisa ditindaklanjuti tanpa membocorkan isi mentah.
function pesanGagal(error, fallback) {
  const t = String(error?.message || "").toLowerCase();
  if (Number(error?.status) === 0 || /fetch|network|load failed/.test(t)) return PESAN_JARINGAN;
  return fallback;
}

// Klasifikasi alasan sesi dari error aksi `saya`. Dipakai store saat resolusi profil.
export function alasanSesi(error) {
  const status = Number(error?.status) || 0;
  if (status === 403)
    return { alasan: "belum_taut", pesan: "Akun Anda belum ditautkan ke koperasi. Hubungi Pengelola." };
  if (status === 401)
    return { alasan: "kedaluwarsa", pesan: "Sesi berakhir. Silakan masuk lagi." };
  return { alasan: "gagal", pesan: error?.message || "Gagal memuat profil." };
}

// Factory agar dapat diuji dengan klien mock.
export function buatAuth(client = supabase) {
  const klien = () => {
    if (!client) throw new Error(pesanKonfigurasi);
    return client;
  };

  // Registrasi Auth saja (belum aktivasi koperasi).
  async function daftar(email, sandi, lokasi) {
    const surel = String(email || "").trim().toLowerCase();
    if (!surel || !sandi) return { error: "Email dan kata sandi wajib diisi" };
    if (String(sandi).length < 6) return { error: "Kata sandi minimal 6 karakter" };
    const { data, error } = await klien().auth.signUp({
      email: surel,
      password: sandi,
      options: { emailRedirectTo: urlKembaliAuth(lokasi) },
    });
    if (error) {
      const t = String(error.message || "").toLowerCase();
      if (/already registered|already exists|user already/.test(t))
        return { error: "Email sudah terdaftar. Gunakan lupa sandi." };
      return { error: pesanGagal(error, "Pendaftaran gagal. Coba lagi.") };
    }
    // Bila konfirmasi email aktif: session null. Supabase mengembalikan user dengan
    // `identities` kosong bila email sudah terdaftar (anti-enumerasi).
    if (!data?.session && Array.isArray(data?.user?.identities) && data.user.identities.length === 0)
      return { error: "Email sudah terdaftar. Gunakan lupa sandi." };
    return { perluKonfirmasi: !data?.session };
  }

  // Kirim tautan pemulihan sandi.
  async function lupa(email, lokasi) {
    const surel = String(email || "").trim().toLowerCase();
    if (!surel) return { error: "Email wajib diisi" };
    const { error } = await klien().auth.resetPasswordForEmail(surel, {
      redirectTo: urlKembaliAuth(lokasi),
    });
    if (error) return { error: pesanGagal(error, "Gagal mengirim tautan pemulihan.") };
    return { terkirim: true };
  }

  // Perbarui sandi memakai sesi PASSWORD_RECOVERY (hanya untuk akun sendiri).
  async function perbarui(sandi) {
    if (String(sandi || "").length < 6) return { error: "Kata sandi minimal 6 karakter" };
    const { error } = await klien().auth.updateUser({ password: sandi });
    if (error) {
      const t = String(error.message || "").toLowerCase();
      if (/expired|invalid|otp|token/.test(t))
        return { error: "Tautan pemulihan kedaluwarsa. Minta tautan baru." };
      return { error: pesanGagal(error, "Gagal memperbarui kata sandi.") };
    }
    return { ok: true };
  }

  return { daftar, lupa, perbarui };
}

export const auth = buatAuth();
