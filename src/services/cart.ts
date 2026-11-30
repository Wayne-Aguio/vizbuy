import { supabase } from '@/lib/supabase';

export type CartItem = {
  productId: string;
  name: string;
  category: string;
  price: number;
  size: string;
  image?: string;
  quantity: number;
};

let cartItems: CartItem[] = [];

export function addCartItem(item: Omit<CartItem, 'quantity'>) {
  const existing = cartItems.find((cartItem) => cartItem.productId === item.productId && cartItem.size === item.size);
  if (existing) existing.quantity += 1;
  else cartItems = [...cartItems, { ...item, quantity: 1 }];
  return [...cartItems];
}

export function getCartItems() {
  return [...cartItems];
}

export function removeCartItem(productId: string, size: string) {
  cartItems = cartItems.filter((item) => !(item.productId === productId && item.size === size));
  return [...cartItems];
}

export function getCartTotal() {
  return cartItems.reduce((total, item) => total + item.price * item.quantity, 0);
}

export function clearCart() {
  cartItems = [];
}

export async function hydrateCart() {
  if (!supabase) return getCartItems();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) {
    cartItems = [];
    return [];
  }

  const rowsResult = await supabase.from('cart_items').select('product_id, size, quantity, created_at').eq('customer_id', auth.user.id).order('created_at', { ascending: true });
  if (rowsResult.error) throw rowsResult.error;
  const rows = rowsResult.data ?? [];
  if (rows.length === 0) {
    const existingLocalItems = getCartItems();
    for (const item of existingLocalItems) await persistCartItem(item);
    return existingLocalItems;
  }

  const productsResult = await supabase.from('products').select('*').in('id', rows.map((row) => row.product_id));
  if (productsResult.error) throw productsResult.error;
  const productsById = new Map((productsResult.data ?? []).map((product) => [product.id, product]));
  cartItems = rows.flatMap((row) => {
    const product = productsById.get(row.product_id);
    return product ? [{ productId: product.id, name: product.name, category: product.category, price: Number(product.price), size: row.size, image: product.images?.[0], quantity: row.quantity }] : [];
  });
  return getCartItems();
}

export async function persistCartItem(item: CartItem) {
  if (!supabase) return;
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return;
  const result = await supabase.from('cart_items').upsert({ customer_id: auth.user.id, product_id: item.productId, size: item.size, quantity: item.quantity, updated_at: new Date().toISOString() }, { onConflict: 'customer_id,product_id,size' });
  if (result.error) throw result.error;
}

export async function removePersistedCartItem(productId: string, size: string) {
  if (!supabase) return;
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return;
  const result = await supabase.from('cart_items').delete().eq('customer_id', auth.user.id).eq('product_id', productId).eq('size', size);
  if (result.error) throw result.error;
}

export async function clearPersistedCart() {
  if (!supabase) return;
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return;
  const result = await supabase.from('cart_items').delete().eq('customer_id', auth.user.id);
  if (result.error) throw result.error;
}
