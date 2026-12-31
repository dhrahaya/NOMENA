-- Jalankan setelah migrasi pada basis data uji dengan akun contoh.
begin;
do $$
declare uid uuid; mid text; pid text; b jsonb; r jsonb; kas numeric; awal numeric;
begin
 select user_id into strict uid from public.anggota where aktif and peran_sistem='PENGELOLA' and user_id is not null limit 1;
 select id_anggota into strict mid from public.anggota a where aktif and peran_sistem='ANGGOTA'
 and not exists(select from public.pinjaman p where p.id_anggota=a.id_anggota and status_pinjaman in ('AKTIF','MENUNGGAK')) limit 1;
 perform set_config('nomena.actor',(select id_anggota from public.anggota where user_id=uid),true);
 insert into public.pinjaman(id_anggota,id_aturan,request_id,plafon_disetujui,metode_pencairan,tujuan_penggunaan,status_pinjaman)
 values(mid,(select id_aturan from public.aturan_jasa_persus limit 1),gen_random_uuid(),300000,'TRANSFER','Uji','AKTIF') returning id_pinjaman into pid;
 insert into public.angsuran(id_pinjaman,angsuran_ke,tgl_jatuh_tempo,pokok,jasa,status_bayar)
 select pid,i,private.hari()+i-3,100000,5000,'BELUM_LUNAS' from generate_series(1,3) i;
 select coalesce(sum(v),0) into kas from private.kas;
 select coalesce(sum(nominal*arah),0) into awal from public.simpanan where id_anggota=mid and jenis_simpanan='SUKARELA';
 b:=jsonb_build_object('id_anggota',mid,'jenis','KHUSUS','nominal',300000,'bukti',gen_random_uuid());
 perform public.nomena_api(uid,'setor',b);
 b:=b||jsonb_build_object('jenis','SUKARELA','nominal',104999,'bukti',gen_random_uuid());
 r:=public.nomena_api(uid,'setor',b);
 assert (r->>'dipotong')::numeric=0;
 b:=b||jsonb_build_object('nominal',105000,'bukti',gen_random_uuid());
 r:=public.nomena_api(uid,'setor',b);
 assert (r->>'jumlah_lunas')::int=1 and (r->>'sisa_setoran')::numeric=0;
 assert (select status_bayar='LUNAS' and nominal_bayar=105000 and id_debit_simpanan is not null from public.angsuran where id_pinjaman=pid and angsuran_ke=1);
 begin
   perform public.nomena_api(uid,'setor',b);
   raise exception 'Bukti duplikat diterima';
 exception when unique_violation then null;
 end;
 r:=public.nomena_api(uid,'setor',b||jsonb_build_object('nominal',250000,'bukti',gen_random_uuid()));
 assert (r->>'sisa_setoran')::numeric=145000;
 assert (select status_pinjaman='AKTIF' and bulan_menunggak=0 from public.pinjaman where id_pinjaman=pid);
 assert (select sum(v) from private.kas)=kas+759999;
 assert (select sum(nominal*arah) from public.simpanan where id_anggota=mid and jenis_simpanan='SUKARELA')=awal+249999;
 update public.angsuran set tgl_jatuh_tempo=private.hari()-1 where id_pinjaman=pid and angsuran_ke=3;
 insert into public.angsuran(id_pinjaman,angsuran_ke,tgl_jatuh_tempo,pokok,jasa,status_bayar)
 values(pid,4,private.hari()-1,100000,5000,'BELUM_LUNAS');
 r:=public.nomena_api(uid,'setor',b||jsonb_build_object('nominal',210000,'bukti',gen_random_uuid()));
 assert (r->>'jumlah_lunas')::int=2 and (r->>'sisa_setoran')::numeric=0;
 assert not exists(select from private.tagihan(date_trunc('month',private.hari()-1)::date) t
   where t.mid=b->>'id_anggota' and t.cicilan>0);
 assert (select status_pinjaman='LUNAS' from public.pinjaman where id_pinjaman=pid);
end $$;
rollback;
