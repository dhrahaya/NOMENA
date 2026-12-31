-- Setoran dan debit internal dicatat dalam transaksi yang sama.
alter table public.simpanan add id_setoran integer references public.simpanan(id_simpanan),
 add check (id_setoran is null or (arah=-1 and jenis_simpanan='SUKARELA' and id_mutasi is null));
alter table public.angsuran drop constraint angsuran_check,
 add id_debit_simpanan integer unique references public.simpanan(id_simpanan),
 add constraint angsuran_check check (
   denda=0 and pokok>0 and jasa>=0 and status_bayar in ('LUNAS','BELUM_LUNAS')
   and num_nonnulls(id_mutasi,id_debit_simpanan)=case when status_bayar='LUNAS' then 1 else 0 end
   and (tgl_bayar is not null)=(status_bayar='LUNAS')
   and (id_debit_simpanan is null or nominal_bayar is not distinct from pokok+jasa)
 );

create or replace function private.tagihan(bln date) returns table(mid text, wajib numeric, cicilan numeric) language sql stable set search_path=public,pg_temp as $$
 select a.id_anggota,case when exists(select from simpanan s where s.id_anggota=a.id_anggota and s.periode=bln and jenis_simpanan='WAJIB') then 0 else 200000 end::numeric,
 coalesce((select sum(g.pokok+g.jasa) from pinjaman p join angsuran g using(id_pinjaman)
 where p.id_anggota=a.id_anggota and g.status_bayar='BELUM_LUNAS' and g.tgl_jatuh_tempo>=bln and g.tgl_jatuh_tempo<bln+interval '1 month'),0)
 from anggota a where a.aktif and a.peran_sistem='ANGGOTA' and (a.created_at at time zone 'Asia/Jakarta')::date<bln+interval '1 month' $$;

-- Count consecutive missed instalments, independent of import frequency.

create function private.evaluasi_anggota(target text) returns void language sql set search_path=public,pg_temp as $$
 with hit as (
   select p.id_pinjaman,count(*) filter(where g.status_bayar='BELUM_LUNAS') sisa,
     count(*) filter(where g.status_bayar='BELUM_LUNAS' and g.tgl_jatuh_tempo<private.hari()) n
   from pinjaman p join angsuran g using(id_pinjaman)
   where (target is null or p.id_anggota=target) and p.status_pinjaman in ('AKTIF','MENUNGGAK')
   group by p.id_pinjaman
 )
 update pinjaman p set bulan_menunggak=n,
   status_pinjaman=case when sisa=0 then 'LUNAS' when n>=3 then 'MENUNGGAK' else 'AKTIF' end
 from hit h where h.id_pinjaman=p.id_pinjaman and p.status_pinjaman in ('AKTIF','MENUNGGAK')
 and (p.bulan_menunggak<>n or sisa=0)
$$;
create or replace function private.evaluasi() returns void language sql set search_path='' as $$
 select private.evaluasi_anggota(null)
$$;

create or replace function private.rekon(b jsonb) returns jsonb language plpgsql set search_path=public,pg_temp as $$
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
   from pinjaman p where p.id_pinjaman=g.id_pinjaman and p.id_anggota=m and g.status_bayar='BELUM_LUNAS'
   and tgl_jatuh_tempo>=d and tgl_jatuh_tempo<d+interval '1 month';
   insert into notifikasi(id_anggota,pesan) values(m,jsonb_build_object('periode',d,'wajib',h.wajib,'angsuran',h.cicilan,'mutasi',k));
  end if;
  hasil:=hasil||jsonb_build_object(st,coalesce((hasil->>st)::int,0)+1);
 end loop;
 perform private.evaluasi();
 return hasil;
end $$;


-- Hanya setoran eksternal menambah kas.
create or replace view private.kas with(security_invoker=true) as
 select tgl_transaksi tanggal,nominal*arah v from public.simpanan where jenis_simpanan<>'SWKP' and id_setoran is null
 union all select tgl_bayar,nominal_bayar from public.angsuran where id_mutasi is not null
 union all select tgl_cair,-dana_cair_bersih from public.pinjaman where tgl_cair is not null;


-- nomena_api sudah mengunci anggota yang sama dengan rekonsiliasi bank.
create function private.lunasi_setoran(sid integer) returns jsonb
language plpgsql set search_path=public,pg_temp as $$
declare s simpanan; g record; sisa numeric; jumlah int:=0; debit int;
begin
 select * into strict s from simpanan where id_simpanan=sid and arah=1 and jenis_simpanan='SUKARELA';
 sisa:=s.nominal;
 for g in
   select a.id_angsuran,a.pokok+a.jasa total from angsuran a join pinjaman p using(id_pinjaman)
   where p.id_anggota=s.id_anggota and p.status_pinjaman in ('AKTIF','MENUNGGAK')
     and a.status_bayar='BELUM_LUNAS' and a.tgl_jatuh_tempo<private.hari()
   order by a.tgl_jatuh_tempo,a.id_angsuran for update of a
 loop
   exit when sisa<g.total;
   insert into simpanan(id_anggota,jenis_simpanan,nominal,is_locked,arah,tgl_transaksi,id_setoran)
   values(s.id_anggota,'SUKARELA',g.total,false,-1,private.hari(),sid)
   returning id_simpanan into debit;
   update angsuran set status_bayar='LUNAS',tgl_bayar=private.hari(),nominal_bayar=g.total,
     id_debit_simpanan=debit where id_angsuran=g.id_angsuran;
   sisa:=sisa-g.total;
   jumlah:=jumlah+1;
 end loop;
 if jumlah>0 then perform private.evaluasi_anggota(s.id_anggota); end if;
 return jsonb_build_object('ok',true,'jumlah_lunas',jumlah,'dipotong',s.nominal-sisa,'sisa_setoran',sisa);
end $$;
revoke all on function private.lunasi_setoran(integer),private.evaluasi_anggota(text) from public,anon,authenticated,service_role;

create or replace function public.nomena_api(uid uuid,aksi text,b jsonb) returns jsonb
language plpgsql security definer set search_path=public,pg_temp as $$
declare sid integer; a anggota;m anggota; r aturan_jasa_persus; hasil jsonb; mid text:=b->>'id_anggota'; jenis text:=b->>'jenis';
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
   'npl_saat_ini',(select jsonb_agg(s) from (select id_pinjaman,id_anggota,bulan_menunggak,sum(pokok) sisa from pinjaman join angsuran using(id_pinjaman) where status_pinjaman='MENUNGGAK' and status_bayar='BELUM_LUNAS' group by 1,2,3)s));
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
    values(mid,jenis,n,jenis in ('POKOK','WAJIB','SWKP'),bukti,case aksi when 'tarik' then -1 else 1 end,private.hari(),date_trunc('month',private.hari())::date)
    returning id_simpanan into sid;
   if aksi='setor' and jenis='SUKARELA' then return private.lunasi_setoran(sid); end if;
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
