-- Test sab class / dono board ke liye bhi lag sake, aur LKG/UKG bhi.
-- Supabase SQL Editor mein paste karke Run karo. Save karne ki zaroorat nahi.
alter table public.tests drop constraint if exists tests_class_name_check;
alter table public.tests add constraint tests_class_name_check
  check (class_name in ('PG','LKG','UKG','Class 1','Class 2','Class 3','Class 4','Class 5','Class 6','Class 7','Class 8','Class 9','Class 10','All Classes'));
alter table public.tests drop constraint if exists tests_board_check;
alter table public.tests add constraint tests_board_check
  check (board in ('CBSE','UP Board','Both Boards'));
select 'Test all-classes ready — sab class / dono board test lag sakta hai' as status;
