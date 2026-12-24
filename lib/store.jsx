"use client";
// Sesi memakai Supabase Auth; peran bisnis berasal dari aksi Edge `saya` (peran_sistem).
// Bentuk `s` dipertahankan agar modul yang belum dimigrasikan (FE-05..FE-16) tetap kompilasi.
// Tidak ada lagi akun demo maupun data contoh.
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

export const STAGES = [
  "Menunggu Pengelola",
  "Menunggu Pengurus",
  "Menunggu Pengawas",
  "Disetujui & cair",
];
export const STAGE_ROLE = ["pengelola", "pengurus", "pengawas"];
const NOTE = [
  "Pengajuan dianalisis Pengelola dan diteruskan ke Pengurus",
  "Pengajuan disetujui Pengurus, menunggu validasi Pengawas",
  "Pengajuan divalidasi Pengawas. Dana dicairkan dan jadwal angsuran dibuat",
];
const KUNCI_DEMO_LAMA = "nomena2"; // cache demo lama; dibersihkan agar tidak tampil di sesi nyata
const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

// Data lokal kosong untuk modul yang belum dimigrasikan. Tanpa anggota/apps contoh.
// Tidak ada penyimpanan sandi di store.
const init = {
  session: null,
  jt: 25,
  loans: [],
  notif: [],
  audit: [],
  apps: [],
  anggota: [],
};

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

const fmt = (d) =>
  d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
const jadwal = (t, jt) => {
  const n = new Date();
  return Array.from({ length: t }, (_, i) => ({
    n: i + 1,
    due: fmt(new Date(n.getFullYear(), n.getMonth() + 1 + i, jt)),
    paid: false,
  }));
};
const note = (st, u, text) => ({
  ...st,
  notif: [
    { id: Date.now() + Math.random(), u, text, t: new Date().toLocaleString("id-ID"), read: false },
    ...st.notif,
  ],
});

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

  const upd = (a, fn, by) =>
    setS((st) => {
      const n = fn(st);
      return {
        ...n,
        audit: [
          { a, by: by || st.session?.role || "umum", t: new Date().toLocaleString("id-ID") },
          ...n.audit,
        ],
      };
    });
  const role = s.session?.role;

  // --- Aksi lokal modul yang belum dimigrasikan (diganti di FE-06..FE-16). ---
  // Pendaftaran anggota tidak lagi lewat store: registrasi memakai Supabase Auth
  // (authDaftar); aktivasi keanggotaan dilakukan Pengelola via aksi Edge `daftar`.
  const X = {
    verif(u) {
      upd("Verifikasi anggota " + u, (st) => ({
        ...st,
        acc: { ...st.acc, [u]: { ...st.acc[u], ok: true } },
        anggota: st.anggota.map((x) => (x.u === u ? { ...x, st: "Aktif" } : x)),
      }));
    },
    tambah(n, u, p, k, unit) {
      if (!n || !u || !p) return "Nama, email, dan password wajib diisi";
      if (p.length < 6) return "Password minimal 6 karakter";
      if (Object.prototype.hasOwnProperty.call(s.acc, u)) return "Akun sudah dipakai";
      upd("Pengelola menambah anggota: " + n, (st) => ({
        ...st,
        acc: { ...st.acc, [u]: { p, r: "anggota", ok: true } },
        anggota: [...st.anggota, { n, unit: unit || "PLN Semarang", k, st: "Aktif", u }],
      }));
      return null;
    },
    ubah(u, n, unit, k) {
      if (!n) return "Nama wajib diisi";
      upd("Ubah data anggota " + u, (st) => ({
        ...st,
        anggota: st.anggota.map((x) => (x.u === u ? { ...x, n, unit, k } : x)),
      }));
      return null;
    },
    resetPw(u, p) {
      if ((p || "").length < 6) return "Password minimal 6 karakter";
      upd("Reset password anggota " + u, (st) => ({
        ...st,
        acc: { ...st.acc, [u]: { ...st.acc[u], p } },
      }));
      return null;
    },
    nonaktif(u, off) {
      upd((off ? "Nonaktifkan" : "Aktifkan") + " anggota " + u, (st) => ({
        ...st,
        acc: { ...st.acc, [u]: { ...st.acc[u], off } },
        anggota: st.anggota.map((x) => (x.u === u ? { ...x, st: off ? "Nonaktif" : "Aktif" } : x)),
      }));
    },
    ajukan(tenor) {
      const u = s.session?.user,
        me = s.anggota.find((x) => x.u === u);
      upd("Pengajuan KTA baru dari " + u, (st) => ({
        ...st,
        apps: [
          ...st.apps,
          { no: "KTA-" + String(st.apps.length + 1).padStart(4, "0"), u, who: me?.n || u, amt: 12000000, tenor, stage: 0 },
        ],
      }));
    },
    advance(no) {
      const a = s.apps.find((x) => x.no === no);
      if (!a || a.rej || STAGE_ROLE[a.stage] !== role) return toast("Tidak berwenang");
      upd(no + " → " + STAGES[a.stage + 1], (st) => {
        let n = { ...st, apps: st.apps.map((x) => (x.no === no ? { ...x, stage: x.stage + 1 } : x)) };
        n = note(n, a.u, no + ": " + NOTE[a.stage]);
        if (a.stage === 2) {
          const pk = a.amt / a.tenor,
            j = pk * 0.1;
          n.loans = [...n.loans, { no, u: a.u, amt: a.amt, tenor: a.tenor, pk, j, tot: pk + j, jadwal: jadwal(a.tenor, st.jt) }];
        }
        return n;
      });
      toast(STAGES[a.stage + 1]);
    },
    tolak(no, alasan) {
      const a = s.apps.find((x) => x.no === no);
      if (!a || a.rej || STAGE_ROLE[a.stage] !== role) return toast("Tidak berwenang");
      if ((alasan || "").trim().length < 5) return toast("Alasan penolakan wajib diisi (min. 5 karakter)");
      upd(no + " ditolak: " + alasan, (st) =>
        note({ ...st, apps: st.apps.map((x) => (x.no === no ? { ...x, rej: { by: role, alasan: alasan.trim() } } : x)) }, a.u, no + " ditolak " + role + ". Alasan: " + alasan.trim()),
      );
      toast("Pengajuan ditolak");
    },
    bayar(no) {
      upd("Angsuran dibayar " + no, (st) => ({
        ...st,
        loans: st.loans.map((l) => {
          if (l.no !== no) return l;
          const i = l.jadwal.findIndex((j) => !j.paid);
          return { ...l, jadwal: l.jadwal.map((j, k) => (k === i ? { ...j, paid: true } : j)) };
        }),
      }));
      toast("Angsuran tercatat lunas (simulasi)");
    },
    markRead(u) {
      setS((st) => ({ ...st, notif: st.notif.map((n) => (n.u === u ? { ...n, read: true } : n)) }));
    },
    setJt(d) {
      upd("Ubah jatuh tempo ke " + d, (st) => ({ ...st, jt: d }));
    },
  };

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
        ...X,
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
