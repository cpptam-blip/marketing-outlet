\set ON_ERROR_STOP 1
insert into rev_outlets(id,name,vat_eff) values ('KALA','K',0.095),('1920','L',0.096),('OTR','O',0.099);
insert into rev_members(email,role_id) values ('a@x.vn','admin');
insert into rev_daily(o,d,status,data) values
 ('KALA','2026-12-01','entered','{"g":{"beer":1000000,"food":500001},"disc":10000,"vat":140000,"pax":10}'),
 ('KALA','2026-12-02','approved','{"g":{"beer":1000000},"pos":1090000,"svc":47000,"vat":90000,"pax":8}'),
 ('OTR','2026-12-01','entered','{"g":{"beer":700},"pax":1}'), ('KALA','2026-12-03','draft','{"g":{"beer":5},"pax":1}');
insert into mkt_members(email,role_id,outlets) values ('a@x.vn','admin','{*}'),('m@x.vn','mkt','{*}'),('k@x.vn','mgmt_kala','{*}'),('o@x.vn','mgmt_otr','{OTR}');
create function pg_temp.fails(q text, pat text) returns void language plpgsql as $$ begin
  begin execute q; exception when others then if sqlerrm ilike '%'||pat||'%' then return; end if; raise exception 'SAI LỖI: % <- %', sqlerrm, q; end;
  raise exception 'ĐÁNG LẼ PHẢI CHẶN: %', q; end $$;
create function pg_temp.eq(a anyelement, b anyelement, m text) returns void language plpgsql as $$ begin if a is distinct from b then raise exception 'FAIL %: % <> %', m,a,b; end if; raise notice 'ok %', m; end $$;
create function pg_temp.ch(p_o text, p text) returns uuid language sql security definer as $$ select id from public.mkt_channels where outlets = string_to_array(p_o,',') and platform = p $$;
create function pg_temp.n(t text) returns bigint language plpgsql as $$ declare c bigint; begin execute 'select count(*) from '||t into c; return c; end $$;
set role authenticated;
set request.jwt.claims='{"email":"la@x.vn"}';
select pg_temp.eq(pg_temp.n(t),0::bigint,'người lạ không đọc được '||t) from unnest(array['mkt_outlets','mkt_roles','mkt_members','mkt_channels','mkt_targets','mkt_costs','mkt_audit','mkt_imports']) t;
select pg_temp.eq(jsonb_array_length(mkt_revenue()->'days'),0,'người lạ không có doanh thu');
select pg_temp.fails($$select mkt_save_booking('{"o":"KALA","d":"2026-12-01","pax":2}')$$,'quyền');
select pg_temp.fails(format('insert into mkt_channel_daily(channel_id,d) values (%L,%L)',pg_temp.ch('KALA','facebook'),'2026-12-01'),'row-level');
set request.jwt.claims='{}';
select pg_temp.eq(pg_temp.n('mkt_channels'),0::bigint,'không có email thì không đọc được');
-- marketing: có mọi outlet, không có doanh thu
set request.jwt.claims='{"email":"M@x.vn"}';
select pg_temp.eq(pg_temp.n('mkt_channels'),35::bigint,'marketing thấy mọi link');
select pg_temp.eq(jsonb_array_length(mkt_revenue()->'days'),0,'marketing không đọc được doanh thu');
select mkt_save_booking('{"o":"KALA","d":"2026-12-01","pax":4,"source":"kol","came":3,"bill":2000000}');
select pg_temp.eq(pg_temp.n('mkt_booking_bills'),0::bigint,'marketing không đọc được tiền bill');
select pg_temp.fails($$insert into mkt_booking_bills select id,o,5 from mkt_bookings$$,'permission denied');
select pg_temp.fails($$update mkt_bookings set pax=1$$,'permission denied');
select pg_temp.fails($$insert into mkt_targets(o,ym,data) values ('KALA','2027-01','{"budget":1}')$$,'row-level');
select pg_temp.fails($$insert into mkt_members(email,role_id) values ('z@x.vn','admin')$$,'row-level');
select pg_temp.fails($$select mkt_private.put_booking('{}',null)$$,'permission denied');
-- import, chạy lại, hoàn tác
select pg_temp.fails(format('select mkt_import(%L,%L,%L)','f','channel',jsonb_build_array(jsonb_build_object('channel_id',pg_temp.ch('KALA','facebook'),'d','2026-12-01','data','{"views":-1}'::jsonb))),'check constraint');
select pg_temp.fails(format('select mkt_import(%L,%L,%L)','f','channel',jsonb_build_array(jsonb_build_object('channel_id',pg_temp.ch('KALA','facebook'),'d','2036-12-01','data','{"views":1}'::jsonb))),'không hợp lệ');
insert into mkt_channel_daily(channel_id,d,src,data) values (pg_temp.ch('KALA','facebook'),'2026-12-01','auto','{"views":7}');
select pg_temp.eq((select src from mkt_channel_daily),'manual','người dùng không giả được nguồn tự động');
select mkt_import('f1','channel',jsonb_build_array(jsonb_build_object('channel_id',pg_temp.ch('KALA','facebook'),'d','2026-12-01','data','{"views":100}'::jsonb)));
select mkt_import('f1','channel',jsonb_build_array(jsonb_build_object('channel_id',pg_temp.ch('KALA','facebook'),'d','2026-12-01','data','{"views":120,"eng":5}'::jsonb)));
select pg_temp.eq((select count(*) from mkt_channel_daily),2::bigint,'import lại không nhân đôi');
select mkt_undo_import((select id from mkt_imports order by at desc, n limit 1)) from (select 1) x where (select count(distinct at) from mkt_imports)=2;
select pg_temp.eq((select data from mkt_channel_daily where src='import'),'{"views":100}'::jsonb,'hoàn tác trả lại số cũ');
select mkt_undo_import((select id from mkt_imports where undone_at is null));
select pg_temp.eq((select data from mkt_channel_daily),'{"views":7}'::jsonb,'hoàn tác hết, số nhập tay còn nguyên');
select pg_temp.fails($$select mkt_undo_import((select id from mkt_imports limit 1))$$,'không còn hoàn tác');
select mkt_import('p','posts',jsonb_build_array(jsonb_build_object('channel_id',pg_temp.ch('OTR','instagram'),'ext','u1','d','2026-12-02','title','x','data','{"views":10}'::jsonb),jsonb_build_object('channel_id',pg_temp.ch('1920,OTR','youtube'),'ext','y1','d','2026-12-02','data','{"views":10}'::jsonb)));
select pg_temp.eq((select o from mkt_posts where ext='u1'),'OTR','bài tự gán outlet');
select pg_temp.eq((select o from mkt_posts where ext='y1'),null::text,'bài kênh chung chưa gán');
select pg_temp.eq((select count(*) from mkt_post_snapshots),2::bigint,'có ảnh chụp số');
select mkt_undo_import((select id from mkt_imports where kind='posts')); select pg_temp.eq(pg_temp.n('mkt_posts'),0::bigint,'hoàn tác bài');
select mkt_import('b','bookings','[{"o":"KALA","ext":"B1","d":"2026-12-05","pax":2,"source":"facebook","bill":500000}]');
select mkt_import('b','bookings','[{"o":"KALA","ext":"B1","d":"2026-12-05","pax":6,"source":"facebook","bill":900000}]');
select pg_temp.eq((select pax from mkt_bookings where ext='B1'),6,'đặt bàn cập nhật, không nhân đôi');
select mkt_undo_import((select id from mkt_imports where kind='bookings' order by at desc limit 1));
select pg_temp.eq((select pax from mkt_bookings where ext='B1'),2,'hoàn tác đặt bàn');
select mkt_import('a','ads','[{"o":"KALA","platform":"meta_ads","campaign":"C","d":"2026-12-01","data":{"spend":100}}]');
select mkt_undo_import((select id from mkt_imports where kind='ads')); select pg_temp.eq(pg_temp.n('mkt_ads_daily'),0::bigint,'hoàn tác quảng cáo');
-- team Kala: sửa Kala, chỉ xem outlet khác
set request.jwt.claims='{"email":"k@x.vn"}';
select pg_temp.eq((select sum(amount) from mkt_booking_bills),2500000::numeric,'team Kala đọc được bill');
select pg_temp.eq(pg_temp.n('mkt_channels'),35::bigint,'team Kala xem được outlet khác');
select pg_temp.fails($$select mkt_save_booking('{"o":"OTR","d":"2026-12-01","pax":2}')$$,'quyền');
select pg_temp.fails($$select mkt_import('a','ads','[{"o":"OTR","platform":"meta_ads","campaign":"C","d":"2026-12-01","data":{"spend":100}}]')$$,'quyền');
select pg_temp.fails($$insert into mkt_costs(o,d,item,kind,amount) values ('OTR','2026-12-01','x','kol',5)$$,'row-level');
insert into mkt_costs(o,d,item,kind,amount) values ('KALA','2026-12-01','x','kol',5);
update mkt_channels set url='https://x.vn'; select pg_temp.eq((select count(*) from mkt_channels where url='https://x.vn'),0::bigint,'team không sửa được link');
-- đối chiếu công thức với js/calc.js (tests/calc.test.js dùng cùng số)
select pg_temp.eq((select jsonb_agg(x-'ok') from jsonb_array_elements(mkt_revenue()->'days') x where x->>'o'='KALA'),'[{"o":"KALA","d":"2026-12-01","net":1419049,"dt":1630001,"pax":10},{"o":"KALA","d":"2026-12-02","net":953000,"dt":1090000,"pax":8}]'::jsonb,'doanh thu khớp, bỏ bản nháp');
-- team OTR chỉ được giao OTR
set request.jwt.claims='{"email":"o@x.vn"}';
select pg_temp.eq((select count(*) from mkt_outlets),1::bigint,'chỉ thấy OTR');
select pg_temp.eq((select count(*) from mkt_bookings),0::bigint,'không thấy đặt bàn Kala');
select pg_temp.eq((select count(*) from jsonb_array_elements(mkt_revenue()->'days') x where x->>'o'<>'OTR'),0::bigint,'không thấy doanh thu Kala');
select pg_temp.fails(format('insert into mkt_channel_daily(channel_id,d,data) values (%L,%L,%L)',pg_temp.ch('1920,OTR','youtube'),'2026-12-01','{}'),'row-level');
-- quản trị
set request.jwt.claims='{"email":"a@x.vn"}';
select pg_temp.fails($$delete from mkt_members where role_id='admin'$$,'ít nhất một');
insert into mkt_targets(o,ym,data) values ('KALA','2027-01','{"budget":1}');
select pg_temp.eq(pg_temp.n('mkt_audit')>5,true,'có nhật ký');
reset role; set role anon;
select pg_temp.fails('select count(*) from mkt_channels','permission denied'); select pg_temp.fails('select mkt_revenue()','permission denied');
reset role; select 'TAT CA DAT' kq;
