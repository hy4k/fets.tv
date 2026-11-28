// Runs the TV Channel migrations up to the 3D spotlight against a throwaway database.
// PGLITE_MODULE=/path/to/@electric-sql/pglite/dist/index.js node scripts/verify-tv-spotlight.mjs
const {PGlite} = await import(process.env.PGLITE_MODULE || '@electric-sql/pglite');
import {readFileSync} from 'node:fs'; import assert from 'node:assert/strict';
const db = new PGlite();
const A = '11111111-1111-4111-8111-111111111111', B = '33333333-3333-4333-8333-333333333333';
await db.exec(`create role anon;create role authenticated;create role service_role;
create schema auth; create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql as $$ select null::uuid $$;
create schema storage; create table storage.buckets(id text primary key, file_size_limit bigint);
create table storage.objects(id uuid primary key default gen_random_uuid(), bucket_id text, name text);
create function storage.foldername(name text) returns text[] language sql as $$ select string_to_array(name, '/') $$;
create type user_role as enum ('admin','tca','front_office','lab_staff','viewer');
create table centers(id uuid primary key,name text);
insert into centers values('${A}','Calicut'),('${B}','Cochin');
create function current_center_id() returns uuid language sql as $$ select '${A}'::uuid $$;
create function fets_guard(p uuid, r user_role[]) returns void language sql as $$ select $$;
create publication supabase_realtime;`);
const run = (f) => db.exec(readFileSync(new URL(`../supabase/migrations/${f}`, import.meta.url), 'utf8'));
await run('20261020090000_fets_tv_channel.sql');
await run('20261029090000_fets_tv_ads_ticker.sql');
await run('20261128090000_fets_tv_spotlight.sql');
// Running it twice is harmless.
await run('20261128090000_fets_tv_spotlight.sql');
const save = async (center, slide) => (await db.query('select * from fets_save_slide($1,$2::jsonb)', [center, JSON.stringify(slide)])).rows[0];
const refuses = async (center, slide, re) => assert.rejects(save(center, slide), re);

const bare = await save(A, { kind: 'spotlight', fields: { word: ' Exam ready ' }, link: 'https://fets.in/testdrive/' });
assert.equal(bare.kind, 'spotlight'); assert.deepEqual(bare.fields, { word: 'Exam ready' }); assert.equal(bare.media_path, null);
const photo = `${A}/slides/0b0c4c1e-2a7b-4f7e-9d3a-6d6f3f1f9a10.webp`;
const withPhoto = await save(A, { id: bare.id, kind: 'spotlight', media_path: photo, media_kind: 'image' });
assert.equal(withPhoto.media_path, photo); assert.equal(withPhoto.media_kind, 'image');
await refuses(A, { kind: 'spotlight', media_path: `${A}/slides/0b0c4c1e-2a7b-4f7e-9d3a-6d6f3f1f9a11.mp4`, media_kind: 'video' }, /picture, not a video/);
await refuses(A, { kind: 'spotlight', media_path: `${B}/slides/0b0c4c1e-2a7b-4f7e-9d3a-6d6f3f1f9a12.webp`, media_kind: 'image' }, /another centre/);
// The designs that were there carry on.
assert.equal((await save(A, { kind: 'ticker', fields: { text: 'Mock exams every Saturday' } })).kind, 'ticker');
await refuses(A, { kind: 'ad' }, /needs its video/);
await refuses(A, { kind: 'banner' }, /unknown slide design/);
await assert.rejects(db.query(`insert into display_slides(center_id, kind) values ('${A}', 'banner')`), /check constraint/);
console.log('3D spotlight SQL: all checks passed');
