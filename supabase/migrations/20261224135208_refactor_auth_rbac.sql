alter table public.anggota drop constraint anggota_user_id_fkey;
alter table public.anggota add constraint anggota_user_id_fkey
  foreign key (user_id) references auth.users(id) on delete restrict;

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

create table private.izin_peran (
  peran_sistem text not null,
  izin text not null check (izin in ('anggota.baca','simpanan.baca','pinjaman.baca','mutasi.baca','audit.baca')),
  primary key (peran_sistem, izin)
);
alter table private.izin_peran enable row level security;
grant all on private.izin_peran to service_role;

create function private.id_anggota_saya() returns text
language sql stable security definer set search_path = '' as $$
  select id_anggota from public.anggota where user_id = (select auth.uid())
$$;

create function private.izin_saya() returns setof text
language sql stable security definer set search_path = '' as $$
  select i.izin from private.izin_peran i
  join public.anggota a on a.peran_sistem = i.peran_sistem
  where a.user_id = (select auth.uid())
$$;

revoke execute on function private.id_anggota_saya(), private.izin_saya() from public;
grant execute on function private.id_anggota_saya(), private.izin_saya() to authenticated;

create function public.izin_saya() returns setof text
language sql stable security invoker set search_path = '' as $$
  select private.izin_saya()
$$;
revoke execute on function public.izin_saya() from public, anon;
grant execute on function public.izin_saya() to authenticated;

drop policy anggota_baca_sendiri on public.anggota;
drop policy aturan_baca on public.aturan_jasa_persus;
drop policy simpanan_baca_sendiri on public.simpanan;
drop policy pinjaman_baca_sendiri on public.pinjaman;
drop policy approval_baca_sendiri on public.approval_pinjaman;
drop policy angsuran_baca_sendiri on public.angsuran;

create policy anggota_baca on public.anggota for select to authenticated using (
  user_id = (select auth.uid()) or 'anggota.baca' in (select private.izin_saya()));
create policy aturan_baca on public.aturan_jasa_persus for select to authenticated using (
  (select private.id_anggota_saya()) is not null);
create policy simpanan_baca on public.simpanan for select to authenticated using (
  id_anggota = (select private.id_anggota_saya()) or 'simpanan.baca' in (select private.izin_saya()));
create policy pinjaman_baca on public.pinjaman for select to authenticated using (
  id_anggota = (select private.id_anggota_saya()) or 'pinjaman.baca' in (select private.izin_saya()));
create policy approval_baca on public.approval_pinjaman for select to authenticated using (
  id_pinjaman in (select id_pinjaman from public.pinjaman));
create policy angsuran_baca on public.angsuran for select to authenticated using (
  id_pinjaman in (select id_pinjaman from public.pinjaman));

grant select on public.mutasi_bank, public.audit_log to authenticated;
create policy mutasi_baca on public.mutasi_bank for select to authenticated using (
  'mutasi.baca' in (select private.izin_saya()));
create policy audit_baca on public.audit_log for select to authenticated using (
  'audit.baca' in (select private.izin_saya()));

grant update (tgl_jatuh_tempo_pilih) on public.anggota to authenticated;
create policy anggota_ubah_tgl on public.anggota for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
;
