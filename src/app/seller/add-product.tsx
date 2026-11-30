import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { createProduct, getSellerProducts, updateProduct } from '@/services/backend';

type SizeRow = { id: string; size: string; stock: string };

export default function AddProductScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const editing = Boolean(id);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('10');
  const [color, setColor] = useState('');
  const [description, setDescription] = useState('');
  const [dimensions, setDimensions] = useState('');
  const [compatibility, setCompatibility] = useState('');
  const [usageGuide, setUsageGuide] = useState('');
  const [sizeRows, setSizeRows] = useState<SizeRow[]>([]);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageChanged, setImageChanged] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    getSellerProducts().then((items) => {
      const product = (items ?? []).find((item) => item.id === id) as Record<string, unknown> | undefined;
      if (!product) throw new Error('Product not found.');
      setName(String(product.name ?? ''));
      setCategory(String(product.category ?? ''));
      setPrice(String(product.price ?? ''));
      setStock(String(product.stock_quantity ?? 0));
      setColor(String(product.color ?? ''));
      setDescription(String(product.description ?? ''));
      setDimensions(String((product.dimensions as { text?: string } | undefined)?.text ?? ''));
      setCompatibility(((product.compatibility as { items?: string[] } | undefined)?.items ?? []).join(', '));
      setUsageGuide(String(product.usage_guide ?? ''));
      const sizeStock = (product.size_stock as Record<string, number> | undefined) ?? {};
      setSizeRows(Object.keys(sizeStock).map((size) => ({ id: `${size}-${Date.now()}`, size, stock: String(sizeStock[size] ?? 0) })));
      setImageUri(((product.images as string[] | undefined) ?? [])[0] ?? null);
    }).catch((loadError) => setError(getErrorMessage(loadError)));
  }, [id]);

  function addSizeRow() {
    setSizeRows((current) => [...current, { id: `${Date.now()}-${current.length}`, size: '', stock: '' }]);
  }

  function updateSizeRow(id: string, field: 'size' | 'stock', value: string) {
    setSizeRows((current) => current.map((row) => row.id === id ? { ...row, [field]: value } : row));
  }

  function removeSizeRow(id: string) {
    setSizeRows((current) => current.filter((row) => row.id !== id));
  }

  async function saveProduct() {
    setError('');
    if (!name.trim() || !category.trim() || !price.trim()) return setError('Product name, category, and price are required.');
    const numericPrice = Number(price);
    if (!Number.isFinite(numericPrice) || numericPrice < 0) return setError('Enter a valid price.');
    const numericStock = Number(stock);
    if (!Number.isInteger(numericStock) || numericStock < 0) return setError('Enter a whole number for stock.');
    const filledSizeRows = sizeRows.filter((row) => row.size.trim() || row.stock.trim());
    const sizeStock: Record<string, number> = {};
    const sizes: string[] = [];
    for (const row of filledSizeRows) {
      const normalizedSize = row.size.trim();
      const numericSizeStock = Number(row.stock);
      if (!normalizedSize || !Number.isInteger(numericSizeStock) || numericSizeStock < 0) return setError('Enter a size and a whole-number stock quantity for every size.');
      if (sizes.some((size) => size.toLowerCase() === normalizedSize.toLowerCase())) return setError('Each size can only be added once.');
      sizes.push(normalizedSize);
      sizeStock[normalizedSize] = numericSizeStock;
    }
    const totalStock = sizes.length ? Object.values(sizeStock).reduce((total, quantity) => total + quantity, 0) : numericStock;
    try {
      setSaving(true);
      const productInput = {
        name: name.trim(),
        category: category.trim(),
        price: numericPrice,
        stockQuantity: totalStock,
        sizes,
        sizeStock,
        color: color.trim(),
        description: description.trim(),
        dimensions: dimensions.trim() ? { text: dimensions.trim() } : undefined,
        compatibility: compatibility.trim() ? { items: compatibility.split(',').map((item) => item.trim()).filter(Boolean) } : undefined,
        usageGuide: usageGuide.trim(),
        imageUri: imageChanged ? imageUri ?? undefined : undefined,
      };
      if (editing && id) await updateProduct(id, productInput);
      else await createProduct(productInput);
      router.replace('/seller/products');
    } catch (saveError) {
      setError(getErrorMessage(saveError));
    } finally { setSaving(false); }
  }

  async function chooseProductImage() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return setError('Photo access is required to add a product image.');
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.9 });
    if (!result.canceled) { setImageUri(result.assets[0]?.uri ?? null); setImageChanged(true); }
  }

  return <ThemedView style={styles.screen}><SafeAreaView style={styles.safe}><ScrollView contentContainerStyle={styles.content}>
    <Pressable onPress={() => router.back()}><ThemedText style={styles.back}>← Back to seller dashboard</ThemedText></Pressable>
    <ThemedText style={styles.overline}>SELLER PORTAL</ThemedText><ThemedText type="title" style={styles.title}>{editing ? 'Edit product' : 'Add a product'}</ThemedText><ThemedText themeColor="textSecondary" style={styles.subtitle}>{editing ? 'Update your listing details and keep shoppers informed.' : 'Give shoppers the details they need to make a confident decision.'}</ThemedText>
    <Field label="Product name" placeholder="e.g. your product name" value={name} onChangeText={setName} />
    <Field label="Category" placeholder="Furniture, clothing, appliance..." value={category} onChangeText={setCategory} />
    <Field label="Price" placeholder="0.00" value={price} onChangeText={setPrice} keyboardType="decimal-pad" />
    <Field label="Available stock" placeholder="e.g. 10" value={stock} onChangeText={setStock} keyboardType="number-pad" />
    <ThemedText style={sizeStyles.sectionTitle}>Sizes and stock</ThemedText>
    <ThemedText themeColor="textSecondary" style={styles.hint}>Add sizes and the quantity available for each one. Leave empty for one-size products.</ThemedText>
    {sizeRows.map((row) => <View key={row.id} style={sizeStyles.sizeRow}><TextInput value={row.size} onChangeText={(value) => updateSizeRow(row.id, 'size', value)} placeholder="Size (e.g. M)" placeholderTextColor="#8A646A" style={sizeStyles.sizeInput} /><TextInput value={row.stock} onChangeText={(value) => updateSizeRow(row.id, 'stock', value)} placeholder="Stock" placeholderTextColor="#8A646A" keyboardType="number-pad" style={sizeStyles.stockInput} /><Pressable onPress={() => removeSizeRow(row.id)} style={sizeStyles.removeSize}><ThemedText style={sizeStyles.removeSizeText}>×</ThemedText></Pressable></View>)}
    <Pressable onPress={addSizeRow} style={sizeStyles.addSize}><ThemedText style={sizeStyles.addSizeText}>+ Add size</ThemedText></Pressable>
    <Field label="Color or finish" placeholder="e.g. Sage green" value={color} onChangeText={setColor} />
    <Field label="Description" placeholder="Describe the product, use, and compatibility" value={description} onChangeText={setDescription} multiline />
    <Field label="Size or dimensions" placeholder="e.g. 120 cm wide × 80 cm deep" value={dimensions} onChangeText={setDimensions} />
    <Field label="Compatible with" placeholder="Separate items with commas" value={compatibility} onChangeText={setCompatibility} />
    <Field label="How to use it" placeholder="Simple usage or care instructions" value={usageGuide} onChangeText={setUsageGuide} multiline />
    <ThemedText style={styles.label}>Product photo</ThemedText>
    <Pressable onPress={chooseProductImage} style={styles.imagePicker}>
      {imageUri ? <Image source={imageUri} style={styles.preview} contentFit="cover" /> : <ThemedText style={styles.imagePickerText}>Add a clear product photo</ThemedText>}
    </Pressable>
    <ThemedText themeColor="textSecondary" style={styles.hint}>Use a clear product photo so shoppers can preview it manually.</ThemedText>
    {error ? <ThemedText style={styles.error}>{error}</ThemedText> : null}
    <Pressable onPress={saveProduct} disabled={saving} style={({ pressed }) => [styles.primary, pressed && styles.pressed]}><ThemedText style={styles.primaryText}>{saving ? 'Saving product...' : editing ? 'Save changes' : 'Submit product'}</ThemedText><ThemedText style={styles.arrow}>→</ThemedText></Pressable>
  </ScrollView></SafeAreaView></ThemedView>;
}

function Field({ label, placeholder, value, onChangeText, multiline, keyboardType }: { label: string; placeholder: string; value: string; onChangeText: (value: string) => void; multiline?: boolean; keyboardType?: 'default' | 'decimal-pad' | 'number-pad' }) { return <><ThemedText style={styles.label}>{label}</ThemedText><TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#8A646A" style={[styles.input, multiline && styles.multiline]} multiline={multiline} keyboardType={keyboardType} /></>; }

function getErrorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  if (error && typeof error === 'object' && 'message' in error) return String(error.message);
  return 'Unable to save this product.';
}

const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: '#FFFFFF' }, safe: { flex: 1 }, content: { padding: 24, paddingBottom: 48, gap: 10, maxWidth: 600, width: '100%', alignSelf: 'center' }, back: { color: '#6B1F2A', fontWeight: '800', marginBottom: 18 }, overline: { color: '#6B1F2A', fontSize: 11, fontWeight: '800', letterSpacing: 1.4, marginTop: 8 }, title: { color: '#4C121C', fontSize: 38, lineHeight: 43 }, subtitle: { fontSize: 15, lineHeight: 22, marginBottom: 12 }, label: { color: '#4C121C', fontSize: 13, fontWeight: '800', marginTop: 8, marginBottom: -2 }, input: { height: 52, borderWidth: 1, borderColor: '#EBDDE0', borderRadius: 13, paddingHorizontal: 16, color: '#4C121C', fontSize: 15, backgroundColor: '#FFFFFF' }, multiline: { height: 110, paddingTop: 14, textAlignVertical: 'top' }, imagePicker: { height: 150, borderRadius: 15, borderWidth: 1, borderColor: '#EBDDE0', backgroundColor: '#F9F2F3', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, preview: { width: '100%', height: '100%' }, imagePickerText: { color: '#6B1F2A', fontWeight: '800' }, hint: { fontSize: 12, lineHeight: 17 }, error: { color: '#A12A3B', fontSize: 13, lineHeight: 19, marginTop: 5 }, primary: { height: 56, borderRadius: 16, backgroundColor: '#6B1F2A', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, marginTop: 14 }, primaryText: { color: '#FFFFFF', fontWeight: '800' }, arrow: { color: '#FFFFFF', fontSize: 21 }, pressed: { opacity: 0.72 } });

const sizeStyles = StyleSheet.create({ sectionTitle: { color: '#4C121C', fontSize: 16, fontWeight: '800', marginTop: 10 }, sizeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 }, sizeInput: { flex: 1, height: 46, borderWidth: 1, borderColor: '#EBDDE0', borderRadius: 12, paddingHorizontal: 12, color: '#4C121C', backgroundColor: '#FFFFFF' }, stockInput: { width: 92, height: 46, borderWidth: 1, borderColor: '#EBDDE0', borderRadius: 12, paddingHorizontal: 12, color: '#4C121C', backgroundColor: '#FFFFFF' }, removeSize: { width: 34, height: 34, borderRadius: 10, backgroundColor: '#F9F2F3', alignItems: 'center', justifyContent: 'center' }, removeSizeText: { color: '#A12A3B', fontSize: 22, lineHeight: 24 }, addSize: { height: 42, borderRadius: 12, borderWidth: 1, borderColor: '#6B1F2A', alignItems: 'center', justifyContent: 'center', marginTop: 2 }, addSizeText: { color: '#6B1F2A', fontWeight: '800', fontSize: 13 } });
