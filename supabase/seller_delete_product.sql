-- Allow sellers to delete only products that belong to their own account.
-- Run this once in Supabase SQL Editor.

drop policy if exists "Sellers can delete their products" on public.products;

create policy "Sellers can delete their products"
on public.products
for delete
using (
  seller_id = auth.uid()
  and public.current_user_role() = 'seller'
);
