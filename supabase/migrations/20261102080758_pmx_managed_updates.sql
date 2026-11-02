-- Signed metadata only. Existing private Storage and existing membership/RLS remain unchanged.
alter table public.releases add column if not exists update_manifest text;
alter table public.releases add column if not exists update_signature text;
alter table public.releases add column if not exists update_release_number bigint;

create or replace function public.publish_pmx_release(p_release_id uuid,p_manifest text,p_signature text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare r public.releases%rowtype; current_version text; m jsonb; next_parts int[]; previous_parts int[]; maximum_release bigint;
begin
 if not coalesce(public.is_master(),false) then raise exception 'Master approval required' using errcode='42501'; end if;
 if length(p_manifest)>65536 or length(p_signature)>8192 or p_manifest is null or p_signature is null then raise exception 'Invalid signed release'; end if;
 select latest_version into current_version from public.programs where code='pmx' and is_active for update;
 if not found then raise exception 'PMX program unavailable'; end if;
 select * into r from public.releases where id=p_release_id and program_code='pmx' for update;
 if not found or r.approval_status<>'pending' or r.file_path is null or r.file_size is null then raise exception 'Pending PMX file required'; end if;
 if r.version !~ '^[0-9]{1,5}(\.[0-9]{1,5}){1,3}$' then raise exception 'Numeric extension version required'; end if;
 next_parts:=string_to_array(r.version,'.')::int[];
 if exists(select 1 from unnest(next_parts) as n where n>65535) then raise exception 'Invalid version component'; end if;
 next_parts:=next_parts||array_fill(0,array[4-cardinality(next_parts)]);
 if current_version is not null then
  if current_version !~ '^[0-9]{1,5}(\.[0-9]{1,5}){1,3}$' then raise exception 'Current PMX version must be numeric'; end if;
  previous_parts:=string_to_array(current_version,'.')::int[];
  previous_parts:=previous_parts||array_fill(0,array[4-cardinality(previous_parts)]);
  if next_parts<=previous_parts then raise exception 'Publish a newer PMX version'; end if;
 end if;
 m:=p_manifest::jsonb;
 if not (m ?& array['schema','releaseId','version','extensionId','releaseNumber','package']) or m#>>'{package,url}' is null or m#>>'{package,sha256}' is null or m#>>'{package,size}' is null or m->>'releaseNumber' is null then raise exception 'Signed metadata fields required'; end if;
 if (m->>'schema') is distinct from '1' or (m->>'releaseId')::uuid<>r.id or m->>'version'<>r.version or m->>'extensionId'<>'ilolaggoolbeffkgfmaidhdnpknolpik'
  or (m#>>'{package,size}')::bigint<>r.file_size or m#>>'{package,sha256}' !~ '^[0-9a-f]{64}$'
  or m#>>'{package,url}' !~ '^https://gs-pmx-release-channel\.vercel\.app/packages/[a-zA-Z0-9-]+\.zip$' then raise exception 'Signed metadata does not match the release'; end if;
 select coalesce(max(update_release_number),0) into maximum_release from public.releases where program_code='pmx';
 if (m->>'releaseNumber')::bigint<=maximum_release then raise exception 'Release number must increase'; end if;
 update public.releases set approval_status='approved',approved_by=auth.uid(),approved_at=now(),published_at=now(),rejection_reason=null,
  update_manifest=p_manifest,update_signature=p_signature,update_release_number=(m->>'releaseNumber')::bigint where id=r.id;
 update public.programs set current_version=r.version,latest_version=r.version,download_url=m#>>'{package,url}',updated_at=now() where code='pmx';
 return jsonb_build_object('releaseId',r.id,'version',r.version,'releaseNumber',(m->>'releaseNumber')::bigint);
end $$;
revoke all on function public.publish_pmx_release(uuid,text,text) from public,anon;
grant execute on function public.publish_pmx_release(uuid,text,text) to authenticated;
