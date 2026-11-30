import { supabase } from '@/lib/supabase';

export type CompareProduct = {
  id: string;
  name: string;
  category: string;
  price: number;
  color?: string;
  description?: string;
  images?: string[];
  sizes?: string[];
};

const maxCompareItems = 3;
let compareItems: CompareProduct[] = [];

export function getCompareItems() {
  return [...compareItems];
}

export function isCompared(productId: string) {
  return compareItems.some((product) => product.id === productId);
}

export function addCompareItem(product: CompareProduct) {
  if (!isCompared(product.id) && compareItems.length < maxCompareItems) compareItems = [...compareItems, product];
  return [...compareItems];
}

export function removeCompareItem(productId: string) {
  compareItems = compareItems.filter((product) => product.id !== productId);
  return [...compareItems];
}

export function canAddCompareItem(productId: string) {
  return isCompared(productId) || compareItems.length < maxCompareItems;
}

export async function hydrateCompare() {
  if (!supabase) return getCompareItems();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) {
    compareItems = [];
    return [];
  }
  const rowsResult = await supabase.from('compare_items').select('product_id, created_at').eq('customer_id', auth.user.id).order('created_at', { ascending: true }).limit(maxCompareItems);
  if (rowsResult.error) throw rowsResult.error;
  const rows = rowsResult.data ?? [];
  if (rows.length === 0) {
    const existingLocalItems = getCompareItems();
    for (const product of existingLocalItems) await persistCompareItem(product.id);
    return existingLocalItems;
  }
  const productsResult = await supabase.from('products').select('*').in('id', rows.map((row) => row.product_id));
  if (productsResult.error) throw productsResult.error;
  const productsById = new Map((productsResult.data ?? []).map((product) => [product.id, product]));
  compareItems = rows.flatMap((row) => {
    const product = productsById.get(row.product_id);
    return product ? [{ ...product, price: Number(product.price) } as CompareProduct] : [];
  });
  return getCompareItems();
}

export async function persistCompareItem(productId: string) {
  if (!supabase) return;
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return;
  const result = await supabase.from('compare_items').upsert({ customer_id: auth.user.id, product_id: productId }, { onConflict: 'customer_id,product_id' });
  if (result.error) throw result.error;
}

export async function removePersistedCompareItem(productId: string) {
  if (!supabase) return;
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return;
  const result = await supabase.from('compare_items').delete().eq('customer_id', auth.user.id).eq('product_id', productId);
  if (result.error) throw result.error;
}
