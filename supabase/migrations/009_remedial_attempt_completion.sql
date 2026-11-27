create table if not exists public.remedial_attempt_completion (
  id_mahasiswa bigint not null references public.mahasiswa (id_mahasiswa) on delete cascade,
  id_modul bigint not null references public.modul (id_modul) on delete cascade,
  after_attempt_ke bigint not null,
  completed_at timestamptz not null default now(),
  constraint uq_remedial_attempt_completion
    unique (id_mahasiswa, id_modul, after_attempt_ke)
);

alter table public.remedial_attempt_completion enable row level security;

drop policy if exists "Students read own remedial completion"
  on public.remedial_attempt_completion;
create policy "Students read own remedial completion"
  on public.remedial_attempt_completion
  for select to authenticated
  using (public.is_current_student(id_mahasiswa));

drop policy if exists "Students insert own remedial completion"
  on public.remedial_attempt_completion;
create policy "Students insert own remedial completion"
  on public.remedial_attempt_completion
  for insert to authenticated
  with check (public.is_current_student(id_mahasiswa));

drop policy if exists "Students update own remedial completion"
  on public.remedial_attempt_completion;
create policy "Students update own remedial completion"
  on public.remedial_attempt_completion
  for update to authenticated
  using (public.is_current_student(id_mahasiswa))
  with check (public.is_current_student(id_mahasiswa));

revoke all on public.remedial_attempt_completion from anon, authenticated;
grant select, insert, update on public.remedial_attempt_completion to authenticated;
grant all on public.remedial_attempt_completion to service_role;
