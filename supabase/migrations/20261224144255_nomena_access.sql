-- Role assignment is admin-only in SQL Editor, never derived from user metadata.
create function private.petugas_baru(email_login text, nip text, nama text, peran text, unit text default 'PLN Semarang', kategori text default 'AKTIF_PLN')
returns text language plpgsql set search_path='' as $$
declare u uuid; m text;
begin
 if peran not in ('PENGELOLA','PENGURUS','PENGAWAS') then raise exception 'Peran petugas tidak valid'; end if;
 select id into strict u from auth.users where lower(email)=lower(trim(email_login)) and email_confirmed_at is not null and deleted_at is null;
 insert into public.anggota(user_id,nip_nik,nama_lengkap,peran_sistem,unit_kerja,kategori_anggota)
 values(u,nip,nama,peran,unit,kategori) returning id_anggota into m;
 return m;
end $$;
revoke all on function private.petugas_baru(text,text,text,text,text,text) from public,anon,authenticated,service_role;
create function private.info_status() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.status_pinjaman in ('LUNAS','MENUNGGAK') or old.status_pinjaman='MENUNGGAK' then
 insert into public.notifikasi(id_anggota,pesan) values(new.id_anggota,jsonb_build_object('pinjaman',new.id_pinjaman,'status',new.status_pinjaman));
 end if;
 return new;
end $$;
revoke all on function private.info_status() from public,anon,authenticated;
create trigger info_status after update of status_pinjaman on public.pinjaman for each row
 when (old.status_pinjaman is distinct from new.status_pinjaman) execute function private.info_status();
alter table public.anggota add constraint anggota_identitas check(peran_sistem<>'ANGGOTA' or (no_rekening_enc is not null and rek_tag is not null and user_id is not null)) not valid;
alter table public.anggota validate constraint anggota_identitas;
alter table public.anggota alter user_id set not null;
drop policy anggota_ubah_tgl on public.anggota;
alter policy anggota_baca on public.anggota using ((aktif and user_id=(select auth.uid())) or 'anggota.baca' in (select private.izin_saya()));
do $$ begin
 if to_regprocedure('public.rls_auto_enable()') is not null then
  revoke execute on function public.rls_auto_enable() from public,anon,authenticated;
 end if;
end $$;
