-- Upgrade after refactor_auth_rbac. Keep existing Auth links and RLS.
alter table public.anggota add aktif boolean not null default true,
 add rek_tag text unique, alter tgl_jatuh_tempo_pilih set default 25,
 alter tgl_jatuh_tempo_pilih set not null,
 add check(tgl_jatuh_tempo_pilih<=28 and kategori_anggota in ('AKTIF_PLN','PENSIUNAN','TAD')
 and peran_sistem in ('ANGGOTA','PENGELOLA','PENGURUS','PENGAWAS')
 and nip_nik ~ '^[A-Z0-9]{1,20}$' and length(trim(nama_lengkap)) between 2 and 100);
create table private.unit_pln(nama text primary key);
insert into private.unit_pln values ('PLN Semarang');
alter table public.anggota alter unit_kerja set not null, add foreign key(unit_kerja) references private.unit_pln;
create index anggota_unit on public.anggota(unit_kerja);
alter table public.aturan_jasa_persus add check(tenor_bulan in (12,24,36,48) and persen_jasa_flat<=1 and persen_swkp>0 and persen_swkp<1 and trim(nomor_persus)<>''),
 add unique(nomor_persus,tenor_bulan);
create unique index satu_tarif on public.aturan_jasa_persus(tenor_bulan) where is_active;
alter table public.pinjaman add request_id uuid unique not null, add tgl_aktif date, add tgl_cair date, add bukti_cair text unique,
 alter plafon_disetujui set not null,alter metode_pencairan set not null,alter tujuan_penggunaan set not null,
 add check(plafon_disetujui>0 and potongan_swkp>0 and dana_cair_bersih>0 and dana_cair_bersih+potongan_swkp=plafon_disetujui
 and metode_pencairan in ('TRANSFER','TUNAI') and length(trim(tujuan_penggunaan)) between 1 and 150
 and status_pinjaman in ('DIAJUKAN','ANALISIS','MENUNGGU_PENGURUS','MENUNGGU_PENGAWAS','AKTIF','LUNAS','MENUNGGAK','DITOLAK'));
alter table public.approval_pinjaman add unique(id_pinjaman,id_penyetuju),
 add check(keputusan in ('DISETUJUI','DITOLAK') and tahap_approval in ('ANALISIS_PENGELOLA','PERSETUJUAN_PENGURUS','VALIDASI_PENGAWAS'));
alter table public.mutasi_bank add referensi text not null unique,add id_anggota text references public.anggota,add periode date not null,
 add alasan_koreksi text,add check(length(trim(referensi)) between 1 and 100 and nominal_mutasi>0 and status_rekonsiliasi in ('COCOK','ANOMALI_SELISIH','BELUM_TERIDENTIFIKASI'));
create index mutasi_pemilik on public.mutasi_bank(id_anggota,periode);
alter table public.angsuran add pokok numeric(15,2) not null,add jasa numeric(15,2) not null,
 add check(denda=0 and pokok>0 and jasa>=0 and status_bayar in ('LUNAS','BELUM_LUNAS') and (status_bayar='LUNAS')=(id_mutasi is not null) and (tgl_bayar is null)=(id_mutasi is null));
alter table public.simpanan add periode date,add bukti text unique,add id_pinjaman text unique references public.pinjaman,
 add id_mutasi integer unique references public.mutasi_bank, add arah int not null default 1,
 add check(nominal>0 and arah in (-1,1) and jenis_simpanan in ('POKOK','WAJIB','SUKARELA','KHUSUS','SWKP')
 and (jenis_simpanan<>'POKOK' or nominal=25000) and (jenis_simpanan<>'WAJIB' or (nominal=200000 and periode is not null))
 and is_locked=(jenis_simpanan in ('POKOK','WAJIB','SWKP')));
create unique index pokok_once on public.simpanan(id_anggota) where jenis_simpanan='POKOK' and arah=1;
create unique index wajib_once on public.simpanan(id_anggota,periode) where jenis_simpanan='WAJIB' and arah=1;
create table public.notifikasi(id bigint generated always as identity primary key,id_anggota text not null references public.anggota,
 pesan jsonb not null,waktu timestamptz not null default now());
alter table public.notifikasi enable row level security;
create index inbox on public.notifikasi(id_anggota,id);
create policy inbox on public.notifikasi for select to authenticated using(id_anggota=(select private.id_anggota_saya()));
revoke all on public.notifikasi from anon,authenticated;
grant select on public.notifikasi to authenticated;
revoke update(tgl_jatuh_tempo_pilih) on public.anggota from authenticated;
revoke select on public.anggota from authenticated;
grant select(id_anggota,user_id,nip_nik,nama_lengkap,kategori_anggota,unit_kerja,peran_sistem,klaster_risiko,tgl_jatuh_tempo_pilih,created_at,aktif) on public.anggota to authenticated;
insert into private.izin_peran select r,p from unnest(array['PENGELOLA','PENGURUS','PENGAWAS']) r
 cross join unnest(array['anggota.baca','simpanan.baca','pinjaman.baca','mutasi.baca','audit.baca']) p on conflict do nothing;
create or replace function private.izin_saya() returns setof text language sql stable security definer set search_path='' as $$
select i.izin from private.izin_peran i join public.anggota a using(peran_sistem) where user_id=(select auth.uid()) and aktif $$;
create or replace function private.id_anggota_saya() returns text language sql stable security definer set search_path='' as $$
select id_anggota from public.anggota where user_id=(select auth.uid()) and aktif $$;

create function private.jurnal() returns trigger language plpgsql security definer set search_path='' as $$
declare mask text[]:=array['nip_nik','no_rekening_enc','rek_tag','keterangan_mutasi'];
begin
 if tg_op='DELETE' or tg_table_name='audit_log' then raise exception 'Append only'; end if;
 insert into public.audit_log(id_pelaku,tabel_terdampak,detail_perubahan) values
 (nullif(current_setting('nomena.actor',true),''),tg_table_name,jsonb_build_object('old',to_jsonb(old)-mask,'new',to_jsonb(new)-mask));
 return new;
end $$;
do $$ declare t text; begin
 foreach t in array array['anggota','aturan_jasa_persus','simpanan','pinjaman','angsuran','approval_pinjaman','mutasi_bank'] loop
 execute format('create trigger jurnal after insert or update or delete on public.%I for each row execute function private.jurnal()',t);
 end loop;
end $$;
create trigger permanen before update or delete on public.audit_log for each row execute function private.jurnal();

-- Key stays in Vault and Edge memory. No key in migration outputs.
do $$ begin perform vault.create_secret(encode(extensions.gen_random_bytes(32),'base64'),'nomena_v1'); end $$;
create function public.nomena_key() returns text language sql security definer set search_path='' as $$
select decrypted_secret from vault.decrypted_secrets where name='nomena_v1' $$;
revoke all on function public.nomena_key() from public,anon,authenticated;
grant execute on function public.nomena_key() to service_role;

create function private.hari() returns date language sql stable set search_path='' as $$ select (now() at time zone 'Asia/Jakarta')::date $$;
create function private.tagihan(bln date) returns table(mid text, wajib numeric, cicilan numeric) language sql stable set search_path=public,pg_temp as $$
 select a.id_anggota,case when exists(select from simpanan s where s.id_anggota=a.id_anggota and s.periode=bln and jenis_simpanan='WAJIB') then 0 else 200000 end::numeric,
 coalesce((select sum(g.pokok+g.jasa) from pinjaman p join angsuran g using(id_pinjaman)
 where p.id_anggota=a.id_anggota and g.id_mutasi is null and g.tgl_jatuh_tempo>=bln and g.tgl_jatuh_tempo<bln+interval '1 month'),0)
 from anggota a where a.aktif and a.peran_sistem='ANGGOTA' and (a.created_at at time zone 'Asia/Jakarta')::date<bln+interval '1 month' $$;

-- Count consecutive missed instalments, independent of import frequency.
create function private.evaluasi() returns void language sql set search_path=public,pg_temp as $$
 with hit as (select id_pinjaman,count(*) filter(where id_mutasi is null) sisa,
 coalesce(max(angsuran_ke) filter(where tgl_jatuh_tempo<private.hari()),0) akhir,
 coalesce(max(angsuran_ke) filter(where id_mutasi is not null),0) bayar from angsuran group by 1),
 hasil as(select *,greatest(0,akhir-bayar) n from hit)
 update pinjaman p set bulan_menunggak=n,status_pinjaman=case when sisa=0 then 'LUNAS' when n>=3 then 'MENUNGGAK' else 'AKTIF' end
 from hasil h where h.id_pinjaman=p.id_pinjaman and p.status_pinjaman in ('AKTIF','MENUNGGAK')
 and (p.bulan_menunggak<>n or sisa=0) $$;

create function private.rekon(b jsonb) returns jsonb language plpgsql set search_path=public,pg_temp as $$
declare x jsonb; m text; d date; t date; n numeric; ref text; ket text; st text; h record; k int; hasil jsonb:='{}'; lama mutasi_bank; koreksi boolean:=b?'id_mutasi';
begin
 if jsonb_typeof(b->'rows') is distinct from 'array' or jsonb_array_length(b->'rows') not between 1 and 1000 then raise exception 'Batch tidak valid'; end if;
 perform pg_advisory_xact_lock(951220);
 if koreksi then
  select * into strict lama from mutasi_bank where id_mutasi=(b->>'id_mutasi')::int for update;
  if lama.status_rekonsiliasi='COCOK' or jsonb_array_length(b->'rows')<>1 or coalesce(trim(b->>'alasan'),'')='' then raise exception 'Koreksi tidak valid'; end if;
 end if;
 for x in select value from jsonb_array_elements(b->'rows') loop
  if koreksi then
   t:=lama.tgl_transaksi; n:=lama.nominal_mutasi; ref:=lama.referensi; ket:=lama.keterangan_mutasi;
  else
   t:=(x->>'tanggal')::date; n:=(x->>'nominal')::numeric; ref:=trim(x->>'referensi'); ket:=x->>'keterangan';
  end if;
  d:=coalesce((x->>'periode')::date,date_trunc('month',t)::date);
  if t>private.hari() or d>t or extract(day from d)<>1 or n<>round(n,2) or n not between 0.01 and 9999999999999
   or coalesce(x->>'nip_nik',x->>'tag','')='' then raise exception 'Baris mutasi tidak valid'; end if;
  select id_anggota into m from anggota where aktif and peran_sistem='ANGGOTA'
   and (x->>'nip_nik' is null or nip_nik=x->>'nip_nik') and (x->>'tag' is null or rek_tag=x->>'tag') for update;
  select * into h from private.tagihan(d) where mid=m;
  st:=case when m is null then 'BELUM_TERIDENTIFIKASI' when n=h.wajib+h.cicilan then 'COCOK' else 'ANOMALI_SELISIH' end;
  if koreksi then
   if st<>'COCOK' then raise exception 'Koreksi belum cocok'; end if;
   update mutasi_bank set id_anggota=m,periode=d,status_rekonsiliasi=st,alasan_koreksi=b->>'alasan' where id_mutasi=lama.id_mutasi returning id_mutasi into k;
  else
   insert into mutasi_bank(referensi,id_anggota,periode,tgl_transaksi,keterangan_mutasi,nominal_mutasi,status_rekonsiliasi)
   values(ref,m,d,t,ket,n,st) returning id_mutasi into k;
  end if;
  if st='COCOK' then
   if h.wajib>0 then
    insert into simpanan(id_anggota,jenis_simpanan,nominal,is_locked,tgl_transaksi,periode,id_mutasi) values(m,'WAJIB',200000,true,t,d,k);
   end if;
   update angsuran g set id_mutasi=k,tgl_bayar=t,nominal_bayar=pokok+jasa,status_bayar='LUNAS'
   from pinjaman p where p.id_pinjaman=g.id_pinjaman and p.id_anggota=m and g.id_mutasi is null
   and tgl_jatuh_tempo>=d and tgl_jatuh_tempo<d+interval '1 month';
   insert into notifikasi(id_anggota,pesan) values(m,jsonb_build_object('periode',d,'wajib',h.wajib,'angsuran',h.cicilan,'mutasi',k));
  end if;
  hasil:=hasil||jsonb_build_object(st,coalesce((hasil->>st)::int,0)+1);
 end loop;
 perform private.evaluasi();
 return hasil;
end $$;

create function private.kredit(a public.anggota,aksi text,b jsonb) returns jsonb language plpgsql set search_path=public,pg_temp as $$
declare r aturan_jasa_persus;p pinjaman; m anggota; n numeric; w numeric; pok numeric; j numeric; f boolean; tahap text; status text; putus text:=b->>'keputusan'; hari date:=private.hari();
begin
 if aksi in ('simulasi','ajukan') and a.peran_sistem='ANGGOTA' then
  perform from anggota where id_anggota=a.id_anggota for update;
  n:=(b->>'plafon')::numeric;
  if n is null or n not between 1 and 9999999999999 or n<>round(n,2) then raise exception 'Plafon tidak valid'; end if;
  select * into r from aturan_jasa_persus where is_active and tenor_bulan=(b->>'tenor')::int for share;
  if not found then raise exception 'Tenor atau PerSus tidak aktif'; end if;
  w:=round(n*r.persen_swkp,2);pok:=round(n/r.tenor_bulan,2);j:=round(n*r.persen_jasa_flat/r.tenor_bulan,2);
  if w<=0 or w>=n or n<=pok*(r.tenor_bulan-1) or round(n*r.persen_jasa_flat,2)<j*(r.tenor_bulan-1) then raise exception 'Nilai terlalu kecil'; end if;
  select n+coalesce(sum(plafon_disetujui),0)>30000000 into f from pinjaman where id_anggota=a.id_anggota and status_pinjaman in ('AKTIF','MENUNGGAK');
  if aksi='simulasi' then return jsonb_build_object('id_aturan',r.id_aturan,'pokok',pok,'jasa',j,'swkp',w,'bersih',n-w,'flag_plafon_khusus',f); end if;
  if r.id_aturan is distinct from (b->>'id_aturan')::int then raise exception 'Simulasikan kembali'; end if;
  insert into pinjaman(id_anggota,id_aturan,plafon_disetujui,metode_pencairan,tujuan_penggunaan,potongan_swkp,dana_cair_bersih,angsuran_pokok_bln,angsuran_jasa_bln,flag_plafon_khusus,status_pinjaman,request_id)
  values(a.id_anggota,r.id_aturan,n,b->>'metode',b->>'tujuan',w,n-w,pok,j,f,'DIAJUKAN',(b->>'request_id')::uuid) returning * into p;
  return to_jsonb(p);
 end if;
 if a.peran_sistem='ANGGOTA' then raise insufficient_privilege; end if;
 select * into strict p from pinjaman where id_pinjaman=b->>'id_pinjaman' for update;
 select * into strict m from anggota where id_anggota=p.id_anggota and aktif for update;
 if a.id_anggota=m.id_anggota then raise insufficient_privilege; end if;
 if aksi='cair' and a.peran_sistem='PENGELOLA' and p.status_pinjaman='AKTIF' and p.tgl_cair is null and trim(b->>'bukti')<>'' then
  update pinjaman set tgl_cair=hari,bukti_cair=b->>'bukti' where id_pinjaman=p.id_pinjaman returning * into p;
  return to_jsonb(p);
 elsif aksi='analisis' and a.peran_sistem='PENGELOLA' and p.status_pinjaman='DIAJUKAN' then status:='ANALISIS';
 elsif aksi='putus' then
  case
  when p.status_pinjaman='ANALISIS' and a.peran_sistem='PENGELOLA' then tahap:='ANALISIS_PENGELOLA'; status:='MENUNGGU_PENGURUS';
  when p.status_pinjaman='MENUNGGU_PENGURUS' and a.peran_sistem='PENGURUS' then tahap:='PERSETUJUAN_PENGURUS';status:='MENUNGGU_PENGAWAS';
  when p.status_pinjaman='MENUNGGU_PENGAWAS' and a.peran_sistem='PENGAWAS' then tahap:='VALIDASI_PENGAWAS';status:='AKTIF';
  else raise insufficient_privilege; end case;
  insert into approval_pinjaman(id_pinjaman,id_penyetuju,tahap_approval,keputusan,catatan)
   values(p.id_pinjaman,a.id_anggota,tahap,putus,b->>'catatan');
  if putus='DITOLAK' then status:='DITOLAK'; end if;
 else raise insufficient_privilege; end if;
 if status='AKTIF' then
  select * into strict r from aturan_jasa_persus where id_aturan=p.id_aturan;
  insert into simpanan(id_anggota,jenis_simpanan,nominal,is_locked,tgl_transaksi,id_pinjaman) values(m.id_anggota,'SWKP',p.potongan_swkp,true,hari,p.id_pinjaman);
  insert into angsuran(id_pinjaman,angsuran_ke,tgl_jatuh_tempo,pokok,jasa,status_bayar)
  select p.id_pinjaman,i,(date_trunc('month',hari)+make_interval(months=>i))::date+m.tgl_jatuh_tempo_pilih-1,
   case when i=r.tenor_bulan then p.plafon_disetujui-p.angsuran_pokok_bln*(i-1) else p.angsuran_pokok_bln end,
   case when i=r.tenor_bulan then round(p.plafon_disetujui*r.persen_jasa_flat,2)-p.angsuran_jasa_bln*(i-1) else p.angsuran_jasa_bln end,'BELUM_LUNAS'
   from generate_series(1,r.tenor_bulan)i;
  select sum(plafon_disetujui)>30000000 into f from pinjaman where id_anggota=m.id_anggota and (status_pinjaman in ('AKTIF','MENUNGGAK') or id_pinjaman=p.id_pinjaman);
 end if;
 update pinjaman set status_pinjaman=status,flag_plafon_khusus=flag_plafon_khusus or coalesce(f,false),tgl_aktif=case when status='AKTIF' then hari end
 where id_pinjaman=p.id_pinjaman returning * into p;
 insert into notifikasi(id_anggota,pesan) values(m.id_anggota,jsonb_build_object('pinjaman',p.id_pinjaman,'status',status));
 return to_jsonb(p);
end $$;

-- Six-month cohort. Features oriented toward higher risk, scaled to [0,1].
create table private.fitur(mid text primary key,x float,y float,z float,k int);
create function private.klaster() returns int language plpgsql set search_path=public,pg_temp as $$
declare j int; jumlah int; awal date:=(private.hari()-interval '6 months')::date;
begin
 perform pg_advisory_xact_lock(951221);
 delete from private.fitur;
 insert into private.fitur
 with raw as (select id_anggota,
 (select avg((g.tgl_bayar is null or g.tgl_bayar>g.tgl_jatuh_tempo)::int) from angsuran g join pinjaman p using(id_pinjaman)
 where p.id_anggota=a.id_anggota and g.tgl_jatuh_tempo>=awal and g.tgl_jatuh_tempo<private.hari()) x,
 (select count(*) from pinjaman p where p.id_anggota=a.id_anggota and p.tgl_aktif>=awal) y,
 (select coalesce(sum(nominal*arah),0) from simpanan s where s.id_anggota=a.id_anggota and jenis_simpanan='SUKARELA') z
 from anggota a where aktif and peran_sistem='ANGGOTA' and created_at<=awal and exists(select from simpanan s where s.id_anggota=a.id_anggota and tgl_transaksi<=awal)),
 scaled as(select id_anggota,coalesce(x,0) x,y::float/greatest(max(y) over(),1) y,1-z/greatest(max(z) over(),1) z from raw)
 select *,ntile(3) over(order by x+y+z,id_anggota) from scaled;
 get diagnostics jumlah=row_count;
 if jumlah<3 then return 0; end if;
 for i in 1..30 loop
  with centers as(select k,avg(x) x,avg(y)y,avg(z)z from private.fitur group by k),
  nearest as(select distinct on(f.mid) f.mid,c.k from private.fitur f cross join centers c
  order by f.mid,(f.x-c.x)^2+(f.y-c.y)^2+(f.z-c.z)^2,(c.k=f.k) desc,c.k)
  update private.fitur f set k=n.k from nearest n where f.mid=n.mid and f.k<>n.k;
  get diagnostics j=row_count; exit when j=0;
 end loop;
 with labels as(select k,(array['RENDAH','SEDANG','TINGGI'])[row_number() over(order by avg(x+y+z),k)] label from private.fitur group by k)
 update anggota set klaster_risiko=label from private.fitur join labels using(k) where id_anggota=mid and klaster_risiko is distinct from label;
 return jumlah;
end $$;

create view private.kas with(security_invoker=true) as
 select tgl_transaksi tanggal,nominal*arah v from public.simpanan where jenis_simpanan<>'SWKP'
 union all select tgl_bayar,nominal_bayar from public.angsuran where id_mutasi is not null
 union all select tgl_cair,-dana_cair_bersih from public.pinjaman where tgl_cair is not null;

create function public.nomena_api(uid uuid,aksi text,b jsonb) returns jsonb
language plpgsql security definer set search_path=public,pg_temp as $$
declare a anggota;m anggota; r aturan_jasa_persus; hasil jsonb; mid text:=b->>'id_anggota'; jenis text:=b->>'jenis';
 n numeric; d date; akhir date; t int; bukti text:=trim(b->>'bukti'); role_name text;
begin
 select * into a from anggota where aktif and user_id=uid;
 if not found then raise insufficient_privilege; end if;
 role_name:=a.peran_sistem;
 perform set_config('nomena.actor',a.id_anggota,true);
 if role_name='ANGGOTA' and mid is not null and mid<>a.id_anggota then raise insufficient_privilege; end if;
 if aksi='saya' then return to_jsonb(a)-'rek_tag'-'no_rekening_enc';
 elsif aksi in ('simulasi','ajukan','analisis','putus','cair') then return private.kredit(a,aksi,b);
 elsif aksi='tanggal' and role_name='ANGGOTA' then
  t:=(b->>'tanggal')::int;
  perform from anggota where id_anggota=a.id_anggota for update;
  if exists(select from pinjaman where id_anggota=a.id_anggota and status_pinjaman not in ('LUNAS','DITOLAK')) then raise exception 'Tanggal terkunci selama kredit berjalan'; end if;
  update anggota set tgl_jatuh_tempo_pilih=t where id_anggota=a.id_anggota;
 elsif aksi='tarif' and role_name='PENGURUS' then
  t:=(b->>'tenor')::int;
  update aturan_jasa_persus set is_active=false where tenor_bulan=t and is_active;
  insert into aturan_jasa_persus(nomor_persus,tenor_bulan,persen_jasa_flat,persen_swkp)
  values(b->>'nomor',t,coalesce((b->>'jasa')::numeric,case t when 12 then .10 when 24 then .12 when 36 then .16 when 48 then .24 end),(b->>'swkp')::numeric) returning * into r;
  return to_jsonb(r);
 elsif aksi='dashboard' and role_name<>'ANGGOTA' then
  d:=coalesce((b->>'mulai')::date,date_trunc('quarter',private.hari())::date); akhir:=coalesce((b->>'akhir')::date,private.hari());
  if akhir<d or akhir-d>366 then raise exception 'Periode tidak valid'; end if;
  return jsonb_build_object('mulai',d,'akhir',akhir,'saldo_kas',(select coalesce(sum(v),0) from private.kas where tanggal<=akhir),
   'simpanan',(select jsonb_object_agg(jenis_simpanan,total) from (select jenis_simpanan,sum(arah*nominal) total from simpanan where tgl_transaksi<=akhir group by 1)s),
   'arus',(select jsonb_agg(s order by tanggal) from (select tanggal,sum(greatest(v,0)) masuk,sum(greatest(-v,0)) keluar from private.kas where tanggal between d and akhir group by tanggal)s),
   'npl_saat_ini',(select jsonb_agg(s) from (select id_pinjaman,id_anggota,bulan_menunggak,sum(pokok) sisa from pinjaman join angsuran using(id_pinjaman) where status_pinjaman='MENUNGGAK' and id_mutasi is null group by 1,2,3)s));
 elsif role_name<>'PENGELOLA' then raise insufficient_privilege;
 elsif aksi='daftar' then
  if coalesce(bukti,'')='' or b->>'enc' is null or b->>'tag' is null then raise exception 'Bukti dan rekening wajib'; end if;
  insert into anggota(user_id,nip_nik,nama_lengkap,kategori_anggota,unit_kerja,peran_sistem,no_rekening_enc,rek_tag)
  values((select id from auth.users where lower(email)=lower(trim(b->>'email')) and email_confirmed_at is not null and deleted_at is null),
   b->>'nip_nik',b->>'nama',b->>'kategori',b->>'unit','ANGGOTA',decode(b->>'enc','base64'),b->>'tag') returning * into m;
  if m.user_id is null then raise exception 'Akun belum dikonfirmasi'; end if;
  insert into simpanan(id_anggota,jenis_simpanan,nominal,is_locked,bukti,tgl_transaksi) values(m.id_anggota,'POKOK',25000,true,bukti,private.hari());
  return jsonb_build_object('id_anggota',m.id_anggota);
 elsif aksi in ('profil','setor','tarik','keluar') then
  select * into strict m from anggota where id_anggota=mid and peran_sistem='ANGGOTA' for update;
  if aksi='profil' then
   update anggota set nama_lengkap=coalesce(b->>'nama',nama_lengkap),kategori_anggota=coalesce(b->>'kategori',kategori_anggota),unit_kerja=coalesce(b->>'unit',unit_kerja) where id_anggota=mid;
  elsif aksi='keluar' then
   if exists(select from pinjaman where id_anggota=mid and status_pinjaman not in ('LUNAS','DITOLAK')) then raise exception 'Pinjaman belum selesai'; end if;
   update anggota set aktif=false where id_anggota=mid;
  else
   n:=(b->>'nominal')::numeric;
   if coalesce(bukti,'')='' or n<>round(n,2) or n not between .01 and 9999999999999 then raise exception 'Bukti atau nominal tidak valid'; end if;
   if aksi='setor' and (not m.aktif or jenis not in ('SUKARELA','KHUSUS')) then raise insufficient_privilege; end if;
   if aksi='tarik' then
    if (m.aktif and jenis in ('POKOK','WAJIB')) or (jenis='SWKP' and exists(select from pinjaman where id_anggota=mid and status_pinjaman in ('AKTIF','MENUNGGAK')))
     or n>(select coalesce(sum(arah*nominal),0) from simpanan where id_anggota=mid and jenis_simpanan=jenis) then raise exception 'Saldo terkunci atau kurang'; end if;
   end if;
   insert into simpanan(id_anggota,jenis_simpanan,nominal,is_locked,bukti,arah,tgl_transaksi,periode)
    values(mid,jenis,n,jenis in ('POKOK','WAJIB','SWKP'),bukti,case aksi when 'tarik' then -1 else 1 end,private.hari(),date_trunc('month',private.hari())::date);
  end if;
 elsif aksi='impor' then return private.rekon(b);
 elsif aksi='klaster' then return to_jsonb(private.klaster());
 elsif aksi='tagihan' then
  d:=(b->>'periode')::date;t:=coalesce((b->>'tanggal')::int,25);
  if d is null or extract(day from d)<>1 or t not between 1 and 28 then raise exception 'Periode tidak valid'; end if;
  select jsonb_agg(jsonb_build_object('nip_nik',nip_nik,'enc',encode(no_rekening_enc,'base64'),'wajib',wajib,'angsuran',cicilan,'total',wajib+cicilan,'tanggal',d+t-1)) into hasil
  from private.tagihan(d) as tags(mid_tag,wajib,cicilan) join anggota on id_anggota=mid_tag where tgl_jatuh_tempo_pilih=t and wajib+cicilan>0;
  return coalesce(hasil,'[]');
 else raise insufficient_privilege; end if;
 return '{"ok":true}';
end $$;
revoke all on function public.nomena_api(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.nomena_api(uuid,text,jsonb) to service_role;
revoke all on function private.kredit(public.anggota,text,jsonb),private.rekon(jsonb),private.evaluasi(),private.klaster(),private.tagihan(date),private.jurnal() from public,anon,authenticated;

create extension if not exists pg_cron;
create table private.tagihan_25(periode date, id_anggota text references public.anggota, wajib numeric, cicilan numeric,primary key(periode,id_anggota));
create index tagihan_pemilik on private.tagihan_25(id_anggota);
do $$ begin
 perform cron.schedule('nomena-evaluasi','5 17 * * *','select private.evaluasi()');
 perform cron.schedule('nomena-klaster','10 18 25 * *','select private.klaster()');
 perform cron.schedule('nomena-tagihan','0 22 24 * *',$job$
 insert into private.tagihan_25 select date_trunc('month',private.hari())::date,mid,wajib,cicilan
 from private.tagihan(date_trunc('month',private.hari())::date) join public.anggota on id_anggota=mid
 where tgl_jatuh_tempo_pilih=25 and wajib+cicilan>0 on conflict do nothing $job$);
end $$;
