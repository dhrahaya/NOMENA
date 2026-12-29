begin;
do $$
declare a uuid:=gen_random_uuid(); l uuid:=gen_random_uuid(); r uuid:=gen_random_uuid(); w uuid:=gen_random_uuid();
 b jsonb; m text; p text; j jsonb; i int; d date:=date_trunc('month',private.hari())::date; mulai timestamptz;
begin
 if has_function_privilege('authenticated','public.nomena_key()','EXECUTE') or has_function_privilege('anon','public.nomena_api(uuid,text,jsonb)','EXECUTE') then raise exception 'grants'; end if;
 insert into auth.users(id,email,email_confirmed_at) select u,u::text||'@example.invalid',now() from unnest(array[a,l,r,w])u;
 insert into anggota(user_id,nip_nik,nama_lengkap,unit_kerja,kategori_anggota,peran_sistem)
 select u,k,k,'PLN Semarang','TAD',k from (values(l,'PENGELOLA'),(r,'PENGURUS'),(w,'PENGAWAS')) v(u,k);
 m:=public.nomena_api(l,'daftar',jsonb_build_object('email',a||'@example.invalid','nip_nik','TEST01','nama','Test','unit','PLN Semarang','kategori','TAD','enc','YWJj','tag','test','bukti','test')) ->>'id_anggota';
 begin perform public.nomena_api(a,'dashboard','{}'); raise exception 'IDOR'; exception when insufficient_privilege then null;end;
 begin perform public.nomena_api(l,'tarik',jsonb_build_object('id_anggota',m,'jenis','POKOK','nominal',25000,'bukti','tarik'));raise exception 'unlocked';exception when raise_exception then if sqlerrm='unlocked' then raise;end if;end;
 j:=public.nomena_api(r,'tarif','{"tenor":12,"swkp":0.02,"nomor":"test"}');
 b:=jsonb_build_object('id_aturan',j->'id_aturan','plafon',12000000,'tenor',12,'metode','TUNAI','tujuan','test','request_id',gen_random_uuid());
 j:=public.nomena_api(a,'simulasi',b);
 assert (j->>'jasa')::numeric=100000 and (j->>'pokok')::numeric=1000000;
 p:=public.nomena_api(a,'ajukan',b)->>'id_pinjaman';
 b:=jsonb_build_object('id_pinjaman',p,'keputusan','DISETUJUI');
 begin perform public.nomena_api(w,'putus',b); raise exception 'skip';exception when insufficient_privilege then null; end;
 perform public.nomena_api(l,'analisis',b);
 perform public.nomena_api(l,'putus',b);
 perform public.nomena_api(r,'putus',b);
 perform public.nomena_api(w,'putus',b);
 perform public.nomena_api(l,'cair',b||'{"bukti":"test"}');
 assert (select sum(pokok+jasa)=13200000 from angsuran where id_pinjaman=p);
 perform public.nomena_api(l,'tagihan',jsonb_build_object('periode',d));
 update anggota set created_at=d-interval '1 year' where id_anggota=m;
 update angsuran set tgl_jatuh_tempo=d-make_interval(months=>13-angsuran_ke) where id_pinjaman=p;
 perform private.evaluasi();
 assert (select status_pinjaman='MENUNGGAK' from pinjaman where id_pinjaman=p);
 b:=jsonb_build_object('nip_nik','TEST01','tanggal',private.hari(),'nominal',1300000,'referensi','dup');
 begin perform public.nomena_api(l,'impor',jsonb_build_object('rows',jsonb_build_array(b,b)));raise exception 'dup';exception when unique_violation then null;end;
 assert not exists(select from mutasi_bank where referensi='dup');
 for i in 1..12 loop
 j:=public.nomena_api(l,'impor',jsonb_build_object('rows',jsonb_build_array(b||jsonb_build_object('periode',(d-make_interval(months=>13-i))::date,'referensi','test'||i))));
 assert j->>'COCOK'='1';
 end loop;
 assert (select status_pinjaman='LUNAS' from pinjaman where id_pinjaman=p);
 perform public.nomena_api(w,'dashboard','{}');
 perform set_config('request.jwt.claim.sub',a::text,true);
 set local role authenticated;
 assert (select count(id_anggota)=1 from public.anggota);
 assert not exists(select from public.mutasi_bank);
 assert not exists(select from public.audit_log);
 reset role;
 with tmp as (insert into auth.users(id,email,email_confirmed_at) select gen_random_uuid(),'testx'||i2||'@example.invalid',now() from generate_series(1,133)i2 returning id,email)
 insert into anggota(user_id,nip_nik,nama_lengkap,unit_kerja,kategori_anggota,peran_sistem,created_at,no_rekening_enc,rek_tag)
 select id,upper(split_part(email,'@',1)),'Test','PLN Semarang','TAD','ANGGOTA',d-interval '1 year','test',email from tmp;
 insert into simpanan(id_anggota,jenis_simpanan,nominal,is_locked,tgl_transaksi) select id_anggota,'POKOK',25000,true,d-interval '1 year' from anggota where nip_nik like 'TESTX%';
 mulai:=clock_timestamp();
 perform private.klaster();
 perform set_config('test.cluster',(clock_timestamp()-mulai)::text,true);
 assert (select count(*)>0 from public.klaster_hasil);
 assert (select count(*)>0 from public.klaster_riwayat);
 assert not exists(select from public.klaster_hasil where rasio_telat=0 and klaster='TINGGI');
 perform set_config('request.jwt.claim.sub',a::text,true);
 set local role authenticated;
 assert not exists(select from public.klaster_hasil);
 assert not exists(select from public.klaster_riwayat);
 reset role;
 select jsonb_build_object('rows',jsonb_agg(jsonb_build_object('nip_nik','TESTX'||i2,'nominal',200000,'tanggal',private.hari(),'referensi','bench'||i2))) into b from generate_series(1,133)i2;
 mulai:=clock_timestamp();
 j:=public.nomena_api(l,'impor',b);
 assert j->>'COCOK'='133';
 perform set_config('test.batch',(clock_timestamp()-mulai)::text,true);
end $$;
select current_setting('test.cluster') as kmeans,current_setting('test.batch') as import;
rollback;
