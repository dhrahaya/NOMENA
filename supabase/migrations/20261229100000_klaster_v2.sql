-- NOMENA · Klasterisasi v2 (Tahap 2)
-- Menambahkan transparansi fitur, guardrail pelabelan, penanganan outlier log1p,
-- serta snapshot riwayat bulanan. Tetap bersifat informatif (bukan penentu kredit).
-- Aman dijalankan tanpa mengubah migrasi sebelumnya maupun kontrak Edge `nomena`.

alter table private.fitur
  add column if not exists raw_telat numeric(6,4) not null default 0,
  add column if not exists raw_kredit int not null default 0,
  add column if not exists raw_saldo numeric(15,2) not null default 0;

create table if not exists public.klaster_hasil (
  id_anggota text primary key references public.anggota,
  klaster text not null check (klaster in ('RENDAH','SEDANG','TINGGI')),
  klaster_awal text not null check (klaster_awal in ('RENDAH','SEDANG','TINGGI')),
  rasio_telat numeric(6,4) not null check (rasio_telat between 0 and 1),
  frekuensi_kredit int not null check (frekuensi_kredit >= 0),
  saldo_sukarela numeric(15,2) not null check (saldo_sukarela >= 0),
  skor_risiko numeric(6,4) not null check (skor_risiko between 0 and 1),
  alasan text not null,
  dihitung_pada timestamptz not null default now()
);

create index if not exists klaster_hasil_label_idx on public.klaster_hasil(klaster, skor_risiko desc);

alter table public.klaster_hasil enable row level security;
drop policy if exists klaster_hasil_baca on public.klaster_hasil;
create policy klaster_hasil_baca on public.klaster_hasil
  for select to authenticated
  using ('anggota.baca' in (select private.izin_saya()));
revoke all on public.klaster_hasil from anon, authenticated;
grant select on public.klaster_hasil to authenticated;

create table if not exists public.klaster_riwayat (
  id bigint generated always as identity primary key,
  periode date not null check (extract(day from periode) = 1),
  id_anggota text not null references public.anggota,
  klaster text not null check (klaster in ('RENDAH','SEDANG','TINGGI')),
  rasio_telat numeric(6,4) not null check (rasio_telat between 0 and 1),
  frekuensi_kredit int not null check (frekuensi_kredit >= 0),
  saldo_sukarela numeric(15,2) not null check (saldo_sukarela >= 0),
  skor_risiko numeric(6,4) not null check (skor_risiko between 0 and 1),
  dihitung_pada timestamptz not null default now(),
  unique (periode, id_anggota)
);

create index if not exists klaster_riwayat_periode_idx on public.klaster_riwayat(periode desc, id_anggota);

alter table public.klaster_riwayat enable row level security;
drop policy if exists klaster_riwayat_baca on public.klaster_riwayat;
create policy klaster_riwayat_baca on public.klaster_riwayat
  for select to authenticated
  using ('anggota.baca' in (select private.izin_saya()));
revoke all on public.klaster_riwayat from anon, authenticated;
grant select on public.klaster_riwayat to authenticated;

create or replace function private.klaster() returns int
language plpgsql set search_path = public, pg_temp as $$
declare
  j int;
  jumlah int;
  hari date := private.hari();
  awal date := (hari - interval '6 months')::date;
  periode_bln date := date_trunc('month', hari)::date;
  kini timestamptz := now();
begin
  perform pg_advisory_xact_lock(951221);
  delete from private.fitur;

  -- Skala [0,1] berorientasi risiko tinggi dengan log1p untuk meredam outlier.
  insert into private.fitur (mid, x, y, z, k, raw_telat, raw_kredit, raw_saldo)
  with raw as (
    select
      a.id_anggota,
      coalesce(
        (select avg((g.tgl_bayar is null or g.tgl_bayar > g.tgl_jatuh_tempo)::int)
         from public.angsuran g
         join public.pinjaman p using (id_pinjaman)
         where p.id_anggota = a.id_anggota
           and g.tgl_jatuh_tempo >= awal
           and g.tgl_jatuh_tempo < hari),
        0
      )::numeric as raw_telat,
      (select count(*)
       from public.pinjaman p
       where p.id_anggota = a.id_anggota
         and p.tgl_aktif >= awal)::int as raw_kredit,
      greatest(
        0,
        coalesce(
          (select sum(s.nominal * s.arah)
           from public.simpanan s
           where s.id_anggota = a.id_anggota
             and s.jenis_simpanan = 'SUKARELA'),
          0
        )
      )::numeric as raw_saldo
    from public.anggota a
    where a.aktif
      and a.peran_sistem = 'ANGGOTA'
      and a.created_at <= awal
      and exists (
        select 1 from public.simpanan s
        where s.id_anggota = a.id_anggota
          and s.tgl_transaksi <= awal
      )
  ),
  logged as (
    select
      id_anggota,
      least(1, greatest(0, raw_telat)) as raw_telat,
      raw_kredit,
      raw_saldo,
      ln(1 + raw_kredit::double precision) as log_kredit,
      ln(1 + raw_saldo::double precision) as log_saldo
    from raw
  ),
  scaled as (
    select
      id_anggota,
      raw_telat::double precision as x,
      case
        when max(log_kredit) over () > 0 then log_kredit / max(log_kredit) over ()
        else 0
      end as y,
      case
        when max(log_saldo) over () > 0 then 1 - (log_saldo / max(log_saldo) over ())
        else 0
      end as z,
      round(raw_telat, 4) as raw_telat,
      raw_kredit,
      round(raw_saldo, 2) as raw_saldo
    from logged
  )
  select
    id_anggota,
    x,
    y,
    z,
    ntile(3) over (order by x + y + z, id_anggota),
    raw_telat,
    raw_kredit,
    raw_saldo
  from scaled;

  get diagnostics jumlah = row_count;
  if jumlah < 3 then
    return 0;
  end if;

  for i in 1..30 loop
    with centers as (
      select k, avg(x) as x, avg(y) as y, avg(z) as z
      from private.fitur
      group by k
    ),
    nearest as (
      select distinct on (f.mid) f.mid, c.k
      from private.fitur f
      cross join centers c
      order by
        f.mid,
        (f.x - c.x)^2 + (f.y - c.y)^2 + (f.z - c.z)^2,
        (c.k = f.k) desc,
        c.k
    )
    update private.fitur f
    set k = n.k
    from nearest n
    where f.mid = n.mid and f.k <> n.k;
    get diagnostics j = row_count;
    exit when j = 0;
  end loop;

  create temp table if not exists _klaster_final (
    mid text primary key,
    klaster text not null,
    klaster_awal text not null,
    raw_telat numeric(6,4) not null,
    raw_kredit int not null,
    raw_saldo numeric(15,2) not null,
    skor numeric(6,4) not null,
    alasan text not null
  ) on commit drop;
  truncate _klaster_final;

  -- Guardrail absolut mencegah bias relatif ketika seluruh peserta sehat.
  insert into _klaster_final (mid, klaster, klaster_awal, raw_telat, raw_kredit, raw_saldo, skor, alasan)
  with labels as (
    select
      k,
      (array['RENDAH','SEDANG','TINGGI'])[row_number() over (order by avg(x + y + z), k)] as label_awal
    from private.fitur
    group by k
  ),
  finalized as (
    select
      f.mid,
      l.label_awal as klaster_awal,
      case
        when f.raw_telat >= 0.50 then 'TINGGI'
        when f.raw_telat = 0 and f.raw_kredit = 0 then 'RENDAH'
        when f.raw_telat = 0 and l.label_awal = 'TINGGI' then 'SEDANG'
        else l.label_awal
      end as klaster,
      f.raw_telat,
      f.raw_kredit,
      f.raw_saldo,
      round(least(1, greatest(0, (f.x + f.y + f.z) / 3))::numeric, 4) as skor
    from private.fitur f
    join labels l using (k)
  )
  select
    mid,
    klaster,
    klaster_awal,
    raw_telat,
    raw_kredit,
    raw_saldo,
    skor,
    format(
      'Telat %s%% · %s kredit baru (6 bln) · Saldo sukarela Rp %s%s',
      round(raw_telat * 100)::int,
      raw_kredit,
      to_char(raw_saldo, 'FM999G999G999G990'),
      case
        when klaster <> klaster_awal then format(' · Disesuaikan dari %s oleh guardrail', klaster_awal)
        else ''
      end
    ) as alasan
  from finalized;

  update public.anggota a
  set klaster_risiko = f.klaster
  from _klaster_final f
  where a.id_anggota = f.mid
    and a.klaster_risiko is distinct from f.klaster;

  delete from public.klaster_hasil
  where id_anggota not in (select mid from _klaster_final);

  insert into public.klaster_hasil (
    id_anggota, klaster, klaster_awal, rasio_telat, frekuensi_kredit, saldo_sukarela, skor_risiko, alasan, dihitung_pada
  )
  select mid, klaster, klaster_awal, raw_telat, raw_kredit, raw_saldo, skor, alasan, kini
  from _klaster_final
  on conflict (id_anggota) do update set
    klaster = excluded.klaster,
    klaster_awal = excluded.klaster_awal,
    rasio_telat = excluded.rasio_telat,
    frekuensi_kredit = excluded.frekuensi_kredit,
    saldo_sukarela = excluded.saldo_sukarela,
    skor_risiko = excluded.skor_risiko,
    alasan = excluded.alasan,
    dihitung_pada = excluded.dihitung_pada;

  insert into public.klaster_riwayat (
    periode, id_anggota, klaster, rasio_telat, frekuensi_kredit, saldo_sukarela, skor_risiko, dihitung_pada
  )
  select periode_bln, mid, klaster, raw_telat, raw_kredit, raw_saldo, skor, kini
  from _klaster_final
  on conflict (periode, id_anggota) do update set
    klaster = excluded.klaster,
    rasio_telat = excluded.rasio_telat,
    frekuensi_kredit = excluded.frekuensi_kredit,
    saldo_sukarela = excluded.saldo_sukarela,
    skor_risiko = excluded.skor_risiko,
    dihitung_pada = excluded.dihitung_pada;

  return jumlah;
end $$;

revoke all on function private.klaster() from public, anon, authenticated;
