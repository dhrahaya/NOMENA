// Satu klien browser Supabase untuk seluruh aplikasi.
// URL dan publishable key dibaca STATIS dari NEXT_PUBLIC_* agar ter-inline saat build.
// Tidak memakai window saat impor; sesi hanya disentuh dari useEffect (lihat lib/store.jsx).
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// Nama variabel yang wajib diisi (dokumentasi tanpa nilai). Lihat .env.example.
export const SUPABASE_VARS = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
];

// Pesan yang bisa ditindaklanjuti saat konfigurasi kosong. Tidak ada mode demo.
export const pesanKonfigurasi =
  `Konfigurasi Supabase belum lengkap. Isi ${SUPABASE_VARS.join(" dan ")} ` +
  "sebagai variabel build (lokal: .env.local; CI: GitHub Actions Variables) lalu build ulang.";

export const supabaseSiap = Boolean(url && key);

// Klien tunggal; null bila konfigurasi belum lengkap (bukan mode demo).
export const supabase = supabaseSiap
  ? createClient(url, key, {
      // functions-js decodes XLSX as text unless served as octet-stream.
      global: {
        async fetch(input, init) {
          const res = await fetch(input, init);
          if (!res.headers.get("content-type")?.startsWith("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")) return res;
          const headers = new Headers(res.headers);
          headers.set("content-type","application/octet-stream");
          return new Response(res.body, { status:res.status, headers });
        }
      },
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

// Ambil klien atau lemparkan pesan yang bisa ditindaklanjuti.
export function wajibSupabase() {
  if (!supabase) throw new Error(pesanKonfigurasi);
  return supabase;
}
