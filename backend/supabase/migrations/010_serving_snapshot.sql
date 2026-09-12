-- New entries keep the nutrient values used at save time. Existing history is untouched.
begin;
alter table public.meal_log_entries add column if not exists nutrition_snapshot jsonb;
alter table public.meal_log_entries drop constraint if exists meal_log_entries_nutrition_basis_check;
alter table public.meal_log_entries add constraint meal_log_entries_nutrition_basis_check
  check (nutrition_basis in ('per_100g', 'package', 'serving'));
alter table public.meal_log_entries drop constraint if exists meal_log_entries_basis_quantity_consistency;
alter table public.meal_log_entries add constraint meal_log_entries_basis_quantity_consistency check (
  (nutrition_basis = 'per_100g' and basis_quantity is null and basis_quantity_unit is null)
  or (nutrition_basis in ('package', 'serving') and basis_quantity is not null and basis_quantity_unit is not null)
);
notify pgrst, 'reload schema';
commit;
