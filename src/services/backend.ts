import { authRedirectUrl, supabase } from '@/lib/supabase';
import { getCartTotal, hydrateCart } from '@/services/cart';
import { calculateBudgetRemaining } from '@/lib/business-rules';

export type AppRole = 'customer' | 'seller' | 'admin';
export type SignupRole = 'customer' | 'seller';

export async function recordActivity(action: string, entityType?: string, entityId?: string, metadata: Record<string, unknown> = {}) {
  if (!supabase) return;
  const { data: auth } = await supabase.auth.getSession();
  if (!auth.session?.user) return;
  const result = await supabase.from('activity_logs').insert({ actor_id: auth.session.user.id, action, entity_type: entityType ?? null, entity_id: entityId ?? null, metadata });
  if (result.error) console.warn('Activity history was not recorded:', result.error.message);
}

export async function signIn(email: string, password: string) {
  if (!supabase) throw new Error('Supabase is not configured. Add the EXPO_PUBLIC_SUPABASE variables.');
  const result = await supabase.auth.signInWithPassword({ email, password });
  if (result.error) throw result.error;
  void recordActivity('Signed in', 'auth');
  return result.data;
}

export async function signUp(email: string, password: string, role: SignupRole) {
  if (!supabase) throw new Error('Supabase is not configured. Add the EXPO_PUBLIC_SUPABASE variables.');
  const result = await supabase.auth.signUp({ email, password, options: { data: { role }, emailRedirectTo: authRedirectUrl } });
  if (result.error) throw result.error;
  return result.data;
}

export async function signOut() {
  if (!supabase) return;
  const result = await supabase.auth.signOut();
  if (result.error) throw result.error;
}

export async function changePassword(password: string) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const result = await supabase.auth.updateUser({ password });
  if (result.error) throw result.error;
  await recordActivity('Changed password', 'profile');
}

export async function resetPassword(email: string) {
  if (!supabase) throw new Error('Supabase is not configured. Add the EXPO_PUBLIC_SUPABASE variables.');
  const result = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: authRedirectUrl,
  });
  if (result.error) throw result.error;
}

export async function getProducts() {
  if (!supabase) return [];
  const result = await supabase.from('products').select('*').eq('status', 'approved').order('created_at', { ascending: false });
  if (result.error) throw result.error;
  return result.data;
}

export async function getSellerProducts() {
  if (!supabase) return [];
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('You must be signed in as a seller.');
  const result = await supabase.from('products').select('*').eq('seller_id', auth.user.id).order('created_at', { ascending: false });
  if (result.error) throw result.error;
  return result.data;
}

export async function deleteProduct(productId: string) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('You must be signed in as a seller.');

  const imagePath = `${auth.user.id}/${productId}.jpg`;
  const imageRemoval = await supabase.storage.from('product-images').remove([imagePath]);
  if (imageRemoval.error) console.warn('Product image was not removed:', imageRemoval.error.message);

  const result = await supabase.from('products').delete().eq('id', productId).eq('seller_id', auth.user.id);
  if (result.error) throw result.error;
  await recordActivity('Deleted a product', 'product', productId);
}

export async function getProduct(productId: string) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const result = await supabase.from('products').select('*').eq('id', productId).maybeSingle();
  if (result.error) throw result.error;
  if (result.data) void recordProductView(productId);
  return result.data;
}

export async function recordProductView(productId: string) {
  if (!supabase) return;
  const result = await supabase.rpc('record_product_view', { p_product_id: productId });
  if (result.error) console.warn('Product view was not recorded:', result.error.message);
}

export async function getSellerMetrics() {
  if (!supabase) return [];
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('You must be signed in as a seller.');
  const result = await supabase.rpc('get_seller_metrics');
  if (result.error) throw result.error;
  return result.data ?? [];
}

export async function createProduct(input: { name: string; category: string; price: number; description: string; color: string; stockQuantity: number; sizes?: string[]; sizeStock?: Record<string, number>; compatibility?: Record<string, unknown>; dimensions?: Record<string, unknown>; usageGuide?: string; imageUri?: string }) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) throw new Error('You must be signed in as a seller.');
  const { imageUri, usageGuide, stockQuantity, sizeStock, ...productInput } = input;
  const result = await supabase.from('products').insert({ seller_id: user.user.id, ...productInput, stock_quantity: stockQuantity, sizes: input.sizes ?? [], size_stock: sizeStock ?? {}, usage_guide: usageGuide?.trim() || null, status: 'pending' }).select().single();
  if (result.error) throw result.error;
  if (imageUri) {
    const imageUrl = await addProductImage(result.data.id, imageUri);
    return { ...result.data, images: [imageUrl] };
  }
  return result.data;
}

export async function updateProduct(productId: string, input: { name: string; category: string; price: number; description: string; color: string; stockQuantity: number; sizes?: string[]; sizeStock?: Record<string, number>; compatibility?: Record<string, unknown>; dimensions?: Record<string, unknown>; usageGuide?: string; imageUri?: string }) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) throw new Error('You must be signed in as a seller.');
  const { imageUri, usageGuide, stockQuantity, sizeStock, ...productInput } = input;
  const result = await supabase.from('products').update({ ...productInput, stock_quantity: stockQuantity, sizes: input.sizes ?? [], size_stock: sizeStock ?? {}, usage_guide: usageGuide?.trim() || null, updated_at: new Date().toISOString() }).eq('id', productId).eq('seller_id', user.user.id).select().single();
  if (result.error) throw result.error;
  if (imageUri) await addProductImage(productId, imageUri);
  await recordActivity('Edited a product', 'product', productId);
  return result.data;
}

export async function updateProductInventory(productId: string, stockQuantity: number) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('You must be signed in as a seller.');
  const quantity = Math.max(0, Math.floor(stockQuantity));
  const result = await supabase.from('products').update({ stock_quantity: quantity, updated_at: new Date().toISOString() }).eq('id', productId).eq('seller_id', auth.user.id);
  if (result.error) throw result.error;
  await recordActivity('Updated product inventory', 'product', productId, { stock_quantity: quantity });
}

async function uploadLocalImage(bucket: string, uri: string, path: string, upsert = false) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const response = await fetch(uri);
  if (!response.ok) throw new Error('Unable to read the selected image.');
  const blob = await response.blob();
  const upload = await supabase.storage.from(bucket).upload(path, blob, {
    contentType: blob.type || 'image/jpeg',
    upsert,
  });
  if (upload.error) throw upload.error;
  return upload.data.path;
}

export async function addProductImage(productId: string, uri: string) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('You must be signed in as a seller.');
  const path = `${auth.user.id}/${productId}.jpg`;
  await uploadLocalImage('product-images', uri, path);
  const publicUrl = supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl;
  const result = await supabase.from('products').update({ images: [publicUrl] }).eq('id', productId).eq('seller_id', auth.user.id);
  if (result.error) throw result.error;
  return publicUrl;
}

export async function uploadProfileImage(uri: string) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('You must be signed in.');
  const path = `${auth.user.id}/avatar.jpg`;
  await uploadLocalImage('profile-images', uri, path, true);
  const publicUrl = `${supabase.storage.from('profile-images').getPublicUrl(path).data.publicUrl}?v=${Date.now()}`;
  const result = await supabase.from('profiles').update({ avatar_url: publicUrl, updated_at: new Date().toISOString() }).eq('id', auth.user.id);
  if (result.error) throw result.error;
  await recordActivity('Updated profile photo', 'profile');
  return publicUrl;
}


export async function saveToWishlist(productId: string) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data: user } = await supabase.auth.getSession();
  if (!user.session?.user) throw new Error('You must be signed in.');
  const result = await supabase.from('wishlists').upsert({ customer_id: user.session.user.id, product_id: productId }, { onConflict: 'customer_id,product_id' });
  if (result.error) throw result.error;
  await recordActivity('Saved a product', 'product', productId);
}

export async function isProductSaved(productId: string) {
  if (!supabase) return false;
  const { data: user } = await supabase.auth.getSession();
  if (!user.session?.user) return false;
  const result = await supabase.from('wishlists').select('id').eq('customer_id', user.session.user.id).eq('product_id', productId).maybeSingle();
  if (result.error) throw result.error;
  return Boolean(result.data);
}

export async function removeFromWishlist(productId: string) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data: user } = await supabase.auth.getSession();
  if (!user.session?.user) throw new Error('You must be signed in.');
  const result = await supabase.from('wishlists').delete().eq('customer_id', user.session.user.id).eq('product_id', productId);
  if (result.error) throw result.error;
  await recordActivity('Removed a saved product', 'product', productId);
}

export async function getSavedProducts() {
  if (!supabase) return [];
  const { data: user } = await supabase.auth.getSession();
  if (!user.session?.user) return [];
  const wishlistResult = await supabase.from('wishlists').select('product_id, created_at').eq('customer_id', user.session.user.id).order('created_at', { ascending: false });
  if (wishlistResult.error) throw wishlistResult.error;
  const ids = (wishlistResult.data ?? []).map((row) => row.product_id);
  if (ids.length === 0) return [];
  const productsResult = await supabase.from('products').select('*').in('id', ids);
  if (productsResult.error) throw productsResult.error;
  const byId = new Map((productsResult.data ?? []).map((product) => [product.id, product]));
  return ids.flatMap((id) => {
    const product = byId.get(id);
    return product ? [product] : [];
  });
}

export async function recordLogin(role: AppRole) {
  if (!supabase) return;
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) return;
  const profile = await supabase.from('profiles').select('role').eq('id', user.user.id).maybeSingle();
  const actualRole = (profile.data?.role as AppRole | undefined) ?? role;
  await supabase.from('login_records').insert({ user_id: user.user.id, role: actualRole, platform: 'web' });
}

export async function getProfile() {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('You must be signed in.');
  const result = await supabase.from('profiles').select('*').eq('id', auth.user.id).single();
  if (result.error) throw result.error;
  const identityEmail = auth.user.identities?.find((identity) => identity.identity_data?.email)?.identity_data?.email;
  return { ...result.data, email: auth.user.email ?? identityEmail ?? '' };
}

export async function updateProfile(fullName: string, preferences: Record<string, unknown>, avatarUrl?: string | null) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('You must be signed in.');
  const result = await supabase.from('profiles').update({ full_name: fullName, preferences, ...(avatarUrl === undefined ? {} : { avatar_url: avatarUrl }), updated_at: new Date().toISOString() }).eq('id', auth.user.id);
  if (result.error) throw result.error;
  await recordActivity('Updated profile settings', 'profile');
}

export type BudgetSummary = { budget: number; spent: number; planned: number; remaining: number };

export async function getBudgetSummary(): Promise<BudgetSummary> {
  await hydrateCart();
  if (!supabase) {
    const planned = getCartTotal();
    return { budget: 0, spent: 0, planned, remaining: -planned };
  }
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('You must be signed in.');
  const budgetResult = await supabase.from('budgets').select('amount').eq('customer_id', auth.user.id).order('created_at', { ascending: false }).limit(1).maybeSingle();
  if (budgetResult.error) throw budgetResult.error;
  const orders = await getCustomerOrders();
  // Count every order that is still active or completed. A new COD or simulated
  // payment order starts as pending, so it should affect the budget immediately.
  const spent = orders.filter((order) => order.status !== 'cancelled').reduce((total, order) => total + Number(order.total_amount || 0), 0);
  const planned = getCartTotal();
  const budget = Number(budgetResult.data?.amount ?? 0);
  return { budget, spent, planned, remaining: calculateBudgetRemaining(budget, spent, planned) };
}

export async function saveBudget(amount: number) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('You must be signed in.');
  const normalizedAmount = Math.max(0, Number(amount));
  if (!Number.isFinite(normalizedAmount)) throw new Error('Enter a valid budget amount.');
  const existing = await supabase.from('budgets').select('id').eq('customer_id', auth.user.id).order('created_at', { ascending: false }).limit(1).maybeSingle();
  if (existing.error) throw existing.error;
  const result = existing.data
    ? await supabase.from('budgets').update({ amount: normalizedAmount }).eq('id', existing.data.id).eq('customer_id', auth.user.id)
    : await supabase.from('budgets').insert({ customer_id: auth.user.id, amount: normalizedAmount, spent: 0 });
  if (result.error) throw result.error;
  await recordActivity('Updated shopping budget', 'budget', undefined, { amount: normalizedAmount });
}

export async function getActivityHistory() {
  if (!supabase) return [];
  const { data: auth } = await supabase.auth.getSession();
  if (!auth.session?.user) return [];
  const result = await supabase.from('activity_logs').select('id, action, entity_type, entity_id, metadata, created_at').eq('actor_id', auth.session.user.id).order('created_at', { ascending: false }).limit(100);
  if (result.error) throw result.error;
  return result.data;
}

export type CheckoutItem = { productId: string; size: string; quantity: number };
export type PaymentMethod = 'cod' | 'simulated';
export type OrderItem = { id: string; order_id: string; product_id?: string | null; seller_id?: string | null; product_name: string; unit_price: number; size: string; quantity: number; image_url?: string | null; created_at: string };
export type CustomerOrder = { id: string; customer_id: string; status: string; payment_method: PaymentMethod; payment_status: string; payment_reference?: string | null; total_amount: number; shipping_name: string; shipping_contact: string; shipping_address: string; created_at: string; updated_at: string; items: OrderItem[] };
export type SellerSale = OrderItem & { order: { id: string; status: string; payment_method: PaymentMethod; payment_status: string; total_amount: number; shipping_name: string; shipping_contact: string; shipping_address: string; created_at: string; updated_at: string } };

export async function createOrder(items: CheckoutItem[], shipping: { name: string; contact: string; address: string }, paymentMethod: PaymentMethod) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const result = await supabase.rpc('create_order_with_payment', {
    p_shipping_name: shipping.name.trim(),
    p_shipping_contact: shipping.contact.trim(),
    p_shipping_address: shipping.address.trim(),
    p_items: items.map((item) => ({ product_id: item.productId, size: item.size, quantity: item.quantity })),
    p_payment_method: paymentMethod,
  });
  if (result.error) throw new Error(result.error.message);
  const orderId = String(result.data);
  await recordActivity('Placed an order', 'order', orderId);
  return orderId;
}

export async function getCustomerOrders(): Promise<CustomerOrder[]> {
  if (!supabase) return [];
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('You must be signed in.');
  const ordersResult = await supabase.from('orders').select('*').eq('customer_id', auth.user.id).order('created_at', { ascending: false });
  if (ordersResult.error) throw ordersResult.error;
  const orders = (ordersResult.data ?? []) as Omit<CustomerOrder, 'items'>[];
  if (orders.length === 0) return [];
  const itemsResult = await supabase.from('order_items').select('*').in('order_id', orders.map((order) => order.id)).order('created_at', { ascending: true });
  if (itemsResult.error) throw itemsResult.error;
  const items = (itemsResult.data ?? []) as OrderItem[];
  return orders.map((order) => ({ ...order, items: items.filter((item) => item.order_id === order.id) }));
}

export async function getSellerSales(): Promise<SellerSale[]> {
  if (!supabase) return [];
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('You must be signed in as a seller.');
  const itemsResult = await supabase.from('order_items').select('*').eq('seller_id', auth.user.id).order('created_at', { ascending: false });
  if (itemsResult.error) throw formatOrdersError(itemsResult.error, 'order_items');
  const items = (itemsResult.data ?? []) as OrderItem[];
  if (items.length === 0) return [];
  const orderIds = [...new Set(items.map((item) => item.order_id))];
  const ordersResult = await supabase.from('orders').select('id, status, payment_method, payment_status, total_amount, shipping_name, shipping_contact, shipping_address, created_at, updated_at').in('id', orderIds);
  if (ordersResult.error) throw formatOrdersError(ordersResult.error, 'orders');
  const orders = new Map((ordersResult.data ?? []).map((order) => [order.id, order]));
  return items.flatMap((item) => { const order = orders.get(item.order_id); return order ? [{ ...item, order }] : []; });
}

function formatOrdersError(error: { message?: string; details?: string; hint?: string; code?: string }, table: string) {
  const message = error.message || error.details || 'The database returned an unknown error.';
  const context = [error.code ? `Code: ${error.code}` : '', error.details ? `Details: ${error.details}` : '', error.hint ? `Hint: ${error.hint}` : ''].filter(Boolean).join(' · ');
  const normalized = message.toLowerCase();
  if (normalized.includes('could not find the table') || (normalized.includes('relation') && normalized.includes('does not exist'))) {
    return new Error(`Supabase cannot expose ${table} to the app. ${message}${context ? ` (${context})` : ''}`);
  }
  return new Error(`Sales query failed: ${message}${context ? ` (${context})` : ''}`);
}

export async function updateOrderStatus(orderId: string, status: 'processing' | 'shipped' | 'completed' | 'cancelled') {
  if (!supabase) throw new Error('Supabase is not configured.');
  const result = await supabase.from('orders').update({ status, updated_at: new Date().toISOString() }).eq('id', orderId);
  if (result.error) throw result.error;
  await recordActivity(`Updated order to ${status}`, 'order', orderId);
}

export type AdminOverview = {
  profiles: Array<{ id: string; email?: string | null; full_name?: string | null; role: AppRole; created_at: string }>;
  products: Array<{ id: string; name: string; status: string; seller_id: string; created_at: string }>;
  loginRecords: Array<{ id: string; user_id: string; role: AppRole; user_name?: string | null; user_email?: string | null; platform?: string | null; approximate_location?: string | null; created_at: string }>;
  activities: Array<{ id: string; actor_id?: string | null; actor_name?: string | null; actor_email?: string | null; action: string; entity_type?: string | null; metadata?: Record<string, unknown> | null; created_at: string }>;
};

async function requireAdmin() {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('You must be signed in as an administrator.');
  const result = await supabase.from('profiles').select('role').eq('id', auth.user.id).single();
  if (result.error) throw result.error;
  if (result.data?.role !== 'admin') throw new Error('Administrator access is required.');
  return auth.user;
}

export async function getAdminOverview(): Promise<AdminOverview> {
  await requireAdmin();
  const [profiles, products, loginRecords, activities] = await Promise.all([
    supabase!.from('profiles').select('id, email, full_name, role, created_at').order('created_at', { ascending: false }),
    supabase!.from('products').select('id, name, status, seller_id, created_at').order('created_at', { ascending: false }),
    supabase!.from('login_records').select('id, user_id, role, platform, approximate_location, created_at').order('created_at', { ascending: false }).limit(20),
    supabase!.from('activity_logs').select('id, actor_id, action, entity_type, metadata, created_at').order('created_at', { ascending: false }).limit(10),
  ]);
  const failed = [profiles, products, loginRecords, activities].find((result) => result.error);
  if (failed?.error) throw failed.error;
  const profileMap = new Map((profiles.data ?? []).map((profile) => [profile.id, profile]));
  const identifiedLogins = (loginRecords.data ?? []).map((login) => ({ ...login, user_name: profileMap.get(login.user_id)?.full_name ?? null, user_email: profileMap.get(login.user_id)?.email ?? null }));
  const identifiedActivities = (activities.data ?? []).map((activity) => ({ ...activity, actor_name: activity.actor_id ? profileMap.get(activity.actor_id)?.full_name ?? null : null, actor_email: activity.actor_id ? profileMap.get(activity.actor_id)?.email ?? null : null }));
  return {
    profiles: (profiles.data ?? []) as AdminOverview['profiles'],
    products: (products.data ?? []) as AdminOverview['products'],
    loginRecords: identifiedLogins as AdminOverview['loginRecords'],
    activities: identifiedActivities as AdminOverview['activities'],
  };
}

export function subscribeToAdminChanges(onChange: () => void) {
  if (!supabase) return () => undefined;
  const channel = supabase.channel('vizbuy-admin-monitoring')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'login_records' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'activity_logs' }, onChange);
  void channel.subscribe();
  return () => { void supabase?.removeChannel(channel); };
}

export async function updateProductStatus(productId: string, status: 'approved' | 'rejected' | 'archived') {
  await requireAdmin();
  const result = await supabase!.from('products').update({ status, updated_at: new Date().toISOString() }).eq('id', productId);
  if (result.error) throw result.error;
}
