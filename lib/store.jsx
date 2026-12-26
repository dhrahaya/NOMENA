"use client";
// Sesi memakai Supabase Auth; peran bisnis berasal dari aksi Edge `saya` (peran_sistem).
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { supabase, pesanKonfigurasi } from "./supabase.js";
import { api } from "./api.js";
import { auth as authApi, alasanSesi } from "./auth.js";

const KUNCI_DEMO_LAMA = "nomena2"; // cache demo lama; dibersihkan agar tidak tampil di sesi nyata
const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

const init = { session: null };

// Deteksi tautan pemulihan sandi pada URL hash (static export + detectSessionInUrl).
const hashPemulihan = () => {
  try {
    return /(^|[#&])type=recovery/.test(
      typeof window !== "undefined" ? window.location.hash : "",
    );
  } catch {
    return false;
  }
};

export function Providers({ children }) {
  const [s, setS] = useState(init);
  const [ready, setReady] = useState(false);
  const [pesan, setPesan] = useState(supabase ? "" : pesanKonfigurasi);
  const [alasan, setAlasan] = useState(supabase ? "" : "konfigurasi");
  const [pemulihan, setPemulihan] = useState(hashPemulihan);
  const pemulihanRef = useRef(hashPemulihan());
  const [msg, setMsg] = useState("");
  const tm = useRef(null);

  const toast = useCallback((t) => {
    clearTimeout(tm.current);
    setMsg(t);
    tm.current = setTimeout(() => setMsg(""), 2200);
  }, []);

  // Bersihkan data sesi + cache demo agar tidak bocor antar akun.
  const bersihkan = useCallback(() => {
    setS({ ...init });
    try {
      localStorage.removeItem(KUNCI_DEMO_LAMA);
    } catch {}
  }, []);

  // Resolusi profil: panggil `saya` setelah sesi Auth valid.
  // 403 = akun belum ditautkan (sesi tetap), 401 = sesi kedaluwarsa (keluar).
  const selesaikan = useCallback(
    async (authSession) => {
      if (pemulihanRef.current) return { peran: null };
      if (!authSession) {
        bersihkan();
        setAlasan("");
        setPesan("");
        return { peran: null };
      }
      try {
        const profil = await api.panggil("saya");
        const peran = typeof profil?.peran_sistem === "string" ? profil.peran_sistem.toLowerCase() : "";
        if (!peran) {
          setS({ ...init });
          setAlasan("belum_taut");
          const m = "Akun Anda belum ditautkan ke koperasi. Hubungi Pengelola.";
          setPesan(m);
          return { error: m };
        }
        setS({ ...init, session: { role: peran, user: profil.id_anggota, profil } });
        setAlasan("");
        setPesan("");
        return { peran };
      } catch (e) {
        const k = alasanSesi(e);
        if (k.alasan === "kedaluwarsa") {
          try {
            await supabase.auth.signOut();
          } catch {}
        }
        setS({ ...init });
        setAlasan(k.alasan);
        setPesan(k.pesan);
        return { error: k.pesan };
      }
    },
    [bersihkan],
  );

  useEffect(() => {
    if (!supabase) {
      setReady(true);
      return;
    }
    let aktif = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!aktif) return;
      await selesaikan(data?.session ?? null);
      if (aktif) setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((peristiwa, sesi) => {
      if (!aktif) return;
      // Tautan pemulihan sandi: tampilkan layar perbarui sandi, jangan muat profil.
      if (peristiwa === "PASSWORD_RECOVERY") {
        pemulihanRef.current = true;
        setPemulihan(true);
        return;
      }
      if (peristiwa === "SIGNED_OUT") {
        pemulihanRef.current = false;
        setPemulihan(false);
        bersihkan();
        setAlasan("");
        setPesan("");
      } else if (sesi) {
        selesaikan(sesi);
      } else {
        bersihkan();
      }
    });
    return () => {
      aktif = false;
      data.subscription.unsubscribe();
    };
  }, [selesaikan, bersihkan]);

  // Login email/password di portal anggota (/), staf (/staf). Salah portal ditolak.
  const masuk = useCallback(
    async (email, sandi, staf) => {
      if (!supabase) return { error: pesanKonfigurasi };
      const surel = (email || "").trim();
      if (!surel || !sandi) return { error: "Email dan kata sandi wajib diisi" };
      const { data, error } = await supabase.auth.signInWithPassword({
        email: surel,
        password: sandi,
      });
      if (error) {
        const t = (error.message || "").toLowerCase();
        if (error.status === 0 || /fetch|network|load failed/.test(t))
          return { error: "Jaringan bermasalah. Periksa koneksi Anda." };
        if (/email not confirmed/.test(t))
          return { error: "Email belum dikonfirmasi. Cek kotak masuk Anda." };
        return { error: "Email atau kata sandi salah." };
      }
      const hasil = await selesaikan(data?.session ?? null);
      if (!hasil?.peran) return { error: hasil?.error || "Tidak dapat memuat profil." };
      const peran = hasil.peran;
      if (staf && peran === "anggota") {
        try {
          await supabase.auth.signOut();
        } catch {}
        bersihkan();
        return { error: "Gunakan portal anggota untuk akun ini." };
      }
      if (!staf && peran !== "anggota") {
        try {
          await supabase.auth.signOut();
        } catch {}
        bersihkan();
        return { error: "Gunakan portal staf untuk akun ini." };
      }
      return { peran };
    },
    [selesaikan, bersihkan],
  );

  // Keluar: putus sesi Auth + bersihkan subscription/data.
  const logout = useCallback(async () => {
    try {
      await supabase?.auth.signOut();
    } catch {}
    bersihkan();
    setAlasan("");
    setPesan("");
  }, [bersihkan]);

  // Alur Auth di luar siklus React. Hanya hasil sesi yang dikembalikan; sandi tidak disimpan.
  const authDaftar = useCallback(async (email, sandi) => {
    try {
      return await authApi.daftar(email, sandi);
    } catch {
      return { error: pesanKonfigurasi };
    }
  }, []);

  const lupaSandi = useCallback(async (email) => {
    try {
      return await authApi.lupa(email);
    } catch {
      return { error: pesanKonfigurasi };
    }
  }, []);

  const perbaruiSandi = useCallback(async (sandi) => {
    try {
      return await authApi.perbarui(sandi);
    } catch {
      return { error: pesanKonfigurasi };
    }
  }, []);

  // Tutup mode pemulihan: putus sesi pemulihan, buang hash dari URL, kosongkan data.
  const selesaiPemulihan = useCallback(async () => {
    pemulihanRef.current = false;
    setPemulihan(false);
    try {
      await supabase?.auth.signOut();
    } catch {}
    try {
      if (typeof window !== "undefined" && window.history?.replaceState)
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
    } catch {}
    bersihkan();
    setAlasan("");
    setPesan("");
  }, [bersihkan]);

  return (
    <Ctx.Provider
      value={{
        s,
        ready,
        pesan,
        alasan,
        toast,
        masuk,
        logout,
        pemulihan,
        authDaftar,
        lupaSandi,
        perbaruiSandi,
        selesaiPemulihan,
      }}
    >
      {children}
      {msg && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-xs text-white">
          {msg}
        </div>
      )}
    </Ctx.Provider>
  );
}
