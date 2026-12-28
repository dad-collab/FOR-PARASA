-- Mohit Teaching Institute — Admission live sync update
-- Supabase SQL Editor mein poori file paste karke Run karo.
-- Save karne ki zaroorat nahi, file Muse ke paas hai.
--
-- Rule: admin panel se bachhe ki detail (naam, class, board, school,
-- guardian, mobile, address) badlo to bachhe ke app mein live badal
-- jayegi. App har 15 second mein aur app khulte/wapas aate hi apna
-- status check karta hai — is function se poori detail milti hai.
-- Bachha sirf apne token wali request dekh sakta hai, kisi aur ki nahi.

-- Approve ke baad bachha dobara form bhejkar detail nahi badal sakta.
create or replace function public.submit_admission(
  p_token text,
  p_student_name text,
  p_class_name text,
  p_board text,
  p_guardian_name text default null,
  p_mobile text default null,
  p_school_name text default null,
  p_address text default null
) returns table (status text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status text;
begin
  if p_token is null or char_length(p_token) < 16 then
    raise exception 'Token sahi nahi hai';
  end if;
  if p_board not in ('CBSE','UP Board') then
    raise exception 'Board sahi chuno';
  end if;
  select a.status into v_status
    from public.admission_requests a
   where a.device_token = p_token;
  if v_status = 'approved' then
    return query select 'approved'::text;
    return;
  end if;
  insert into public.admission_requests as a
    (device_token, student_name, class_name, board,
     guardian_name, mobile, school_name, address, status, admin_note, decided_at)
  values
    (p_token, trim(p_student_name), p_class_name, p_board,
     nullif(trim(coalesce(p_guardian_name,'')),''),
     nullif(trim(coalesce(p_mobile,'')),''),
     nullif(trim(coalesce(p_school_name,'')),''),
     nullif(trim(coalesce(p_address,'')),''),
     'pending', null, null)
  on conflict (device_token) do update set
    student_name = excluded.student_name,
    class_name   = excluded.class_name,
    board        = excluded.board,
    guardian_name= excluded.guardian_name,
    mobile       = excluded.mobile,
    school_name  = excluded.school_name,
    address      = excluded.address,
    status       = 'pending',
    admin_note   = null,
    decided_at   = null,
    updated_at   = now()
  where a.status <> 'approved';
  return query select 'pending'::text;
end;
$$;

-- Status mein poori detail milegi, taaki admin ka har badlav
-- bachhe ke app mein live sync ho jaye.
drop function if exists public.admission_status(text);
create function public.admission_status(p_token text)
returns table (
  status text,
  student_name text,
  class_name text,
  board text,
  school_name text,
  guardian_name text,
  mobile text,
  address text,
  admin_note text,
  created_at timestamptz,
  updated_at timestamptz,
  decided_at timestamptz
)
language sql
security definer
set search_path = public
as $$
  select a.status, a.student_name, a.class_name, a.board,
         a.school_name, a.guardian_name, a.mobile, a.address,
         a.admin_note, a.created_at, a.updated_at, a.decided_at
  from public.admission_requests a
  where a.device_token = p_token
  limit 1;
$$;

revoke all on function public.submit_admission(text,text,text,text,text,text,text,text) from public;
revoke all on function public.admission_status(text) from public;
grant execute on function public.submit_admission(text,text,text,text,text,text,text,text) to anon, authenticated;
grant execute on function public.admission_status(text) to anon, authenticated;

select 'Admission live sync ready — admin detail badlega, bachhe ke app mein live badal jayegi' as status;
