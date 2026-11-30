import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, PanResponder, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { getProducts } from '@/services/backend';
import { findOutfitMatches } from '@/lib/business-rules';

type Product = { id: string; name: string; category: string; color?: string; images?: string[] };
type VisualizeMode = 'person' | 'room';
type VisualLayer = { product: Product; scale: number; verticalOffset: number; horizontalOffset: number; opacity: number; rotation: number };

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(maximum, Math.max(minimum, value));
}

function overlayStyle(layer: VisualLayer, mode: VisualizeMode) {
  return mode === 'room'
    ? { width: `${58 * layer.scale}%`, height: `${58 * layer.scale}%`, top: `${24 + layer.verticalOffset}%`, left: `${21 + layer.horizontalOffset}%` }
    : { width: `${72 * layer.scale}%`, height: `${72 * layer.scale}%`, top: `${14 + layer.verticalOffset}%`, left: `${14 - ((layer.scale - 1) * 36) + layer.horizontalOffset}%` };
}

export default function VisualizeScreen() {
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [layers, setLayers] = useState<VisualLayer[]>([]);
  const [activeLayerId, setActiveLayerId] = useState<string | null>(null);
  const [mode, setMode] = useState<VisualizeMode>('person');
  const [tryOnActive, setTryOnActive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const layersRef = useRef<VisualLayer[]>([]);
  const activeLayerIdRef = useRef<string | null>(null);
  const dragStartRef = useRef({ x: 0, y: 0 });

  useEffect(() => { layersRef.current = layers; }, [layers]);
  useEffect(() => { activeLayerIdRef.current = activeLayerId; }, [activeLayerId]);

  useEffect(() => {
    getProducts()
      .then((items) => setProducts((items ?? []) as Product[]))
      .catch((loadError) => setError(loadError instanceof Error ? loadError.message : 'Unable to load products.'))
      .finally(() => setLoading(false));
  }, []);

  async function choosePhoto() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return setError('Photo access is required to visualize a product.');
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: false, quality: 0.9 });
    if (!result.canceled) setPhotoUri(result.assets[0]?.uri ?? null);
  }

  async function takePhoto() {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return setError('Camera access is required to take a photo.');
    const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], allowsEditing: false, quality: 0.9 });
    if (!result.canceled) setPhotoUri(result.assets[0]?.uri ?? null);
  }

  function activateLayer(productId: string) {
    activeLayerIdRef.current = productId;
    setActiveLayerId(productId);
  }

  function chooseProduct(product: Product) {
    const existing = layers.find((layer) => layer.product.id === product.id);
    if (existing) {
      activateLayer(product.id);
      return;
    }
    setLayers((current) => [...current, { product, scale: 1, verticalOffset: 0, horizontalOffset: 0, opacity: 0.88, rotation: 0 }]);
    activateLayer(product.id);
    setTryOnActive(mode === 'person' || Boolean(photoUri));
  }

  function updateActiveLayer(patch: Partial<Omit<VisualLayer, 'product'>>) {
    if (!activeLayerId) return;
    setLayers((current) => current.map((layer) => layer.product.id === activeLayerId ? { ...layer, ...patch } : layer));
  }

  function removeLayer(productId: string) {
    const remaining = layers.filter((layer) => layer.product.id !== productId);
    setLayers(remaining);
    const nextActive = remaining[remaining.length - 1]?.product.id ?? null;
    activeLayerIdRef.current = nextActive;
    setActiveLayerId(nextActive);
    if (remaining.length === 0) setTryOnActive(false);
  }

  const dragResponder = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: () => {
      const active = layersRef.current.find((layer) => layer.product.id === activeLayerIdRef.current);
      dragStartRef.current = { x: active?.horizontalOffset ?? 0, y: active?.verticalOffset ?? 0 };
    },
    onPanResponderMove: (_event, gestureState) => {
      const id = activeLayerIdRef.current;
      if (!id) return;
      const nextX = clamp(dragStartRef.current.x + gestureState.dx / 3, -12, 12);
      const nextY = clamp(dragStartRef.current.y + gestureState.dy / 3, -12, 12);
      setLayers((current) => current.map((layer) => layer.product.id === id ? { ...layer, horizontalOffset: nextX, verticalOffset: nextY } : layer));
    },
  })).current;

  const activeLayer = layers.find((layer) => layer.product.id === activeLayerId) ?? layers[layers.length - 1];
  const canPreview = mode === 'person' || Boolean(photoUri);
  const roomProducts = products.filter((product) => /furniture|home|decor|table|chair|sofa|cabinet|shelf|lamp/i.test(product.category) || /furniture|home|decor|table|chair|sofa|cabinet|shelf|lamp/i.test(product.name));
  const visibleProducts = mode === 'room' ? roomProducts : products;
  const outfitSuggestions = mode === 'person' && layers.length > 0 ? findOutfitMatches(products, layers.map((layer) => layer.product)) : [];

  function changeMode(nextMode: VisualizeMode) {
    setMode(nextMode);
    setLayers([]);
    setActiveLayerId(null);
    activeLayerIdRef.current = null;
    setTryOnActive(false);
  }

  return <ThemedView style={styles.screen}><SafeAreaView style={styles.safe}><ScrollView contentContainerStyle={styles.content}>
    <Pressable onPress={() => router.replace('/customer')}><ThemedText style={styles.back}>← Back to home</ThemedText></Pressable>
    <ThemedText style={styles.overline}>VIZBUY VISUALIZER</ThemedText>
    <ThemedText type="title" style={styles.title}>Build your look.</ThemedText>
    <ThemedText themeColor="textSecondary" style={styles.subtitle}>{mode === 'person' ? 'Start with the VizBuy model or upload your own photo, then add several products and arrange each layer.' : 'Upload a room photo, add furniture, and arrange each layer before you decide.'}</ThemedText>

    <View style={styles.modeRow}><Pressable onPress={() => changeMode('person')} style={[styles.modeButton, mode === 'person' && styles.modeButtonSelected]}><ThemedText style={[styles.modeText, mode === 'person' && styles.modeTextSelected]}>On me</ThemedText></Pressable><Pressable onPress={() => changeMode('room')} style={[styles.modeButton, mode === 'room' && styles.modeButtonSelected]}><ThemedText style={[styles.modeText, mode === 'room' && styles.modeTextSelected]}>In my room</ThemedText></Pressable></View>

    <View style={styles.photoStage}>
      {photoUri ? <Image source={photoUri} style={styles.photo} contentFit="contain" /> : mode === 'person' ? <DefaultModel /> : <><ThemedText style={styles.photoIcon}>◎</ThemedText><ThemedText style={styles.photoTitle}>Add a room photo</ThemedText><ThemedText themeColor="textSecondary" style={styles.photoHint}>Choose a room photo with enough space to preview furniture.</ThemedText></>}
      {canPreview && tryOnActive ? layers.map((layer) => <View key={layer.product.id} onTouchStart={() => activateLayer(layer.product.id)} {...dragResponder.panHandlers} style={[styles.draggableOverlay, overlayStyle(layer, mode), { opacity: layer.opacity, transform: [{ rotate: `${layer.rotation}deg` }] }, activeLayer?.product.id === layer.product.id && styles.activeOverlay]}>{layer.product.images?.[0] ? <Image source={layer.product.images[0]} style={styles.productOverlayImage} contentFit="contain" /> : <View style={styles.overlayPlaceholder}><ThemedText style={styles.overlayText}>{layer.product.name}</ThemedText></View>}</View>) : null}
    </View>

    <View style={styles.photoActions}><Pressable onPress={takePhoto} style={styles.secondary}><ThemedText style={styles.secondaryText}>Take photo</ThemedText></Pressable><Pressable onPress={choosePhoto} style={styles.secondary}><ThemedText style={styles.secondaryText}>Choose photo</ThemedText></Pressable></View>

    <ThemedText style={styles.sectionTitle}>{mode === 'room' ? 'Choose furniture or home product' : 'Choose clothes and accessories'}</ThemedText>
    {loading ? <View style={styles.state}><ActivityIndicator color="#6B1F2A" /></View> : error ? <ThemedText style={styles.error}>{error}</ThemedText> : visibleProducts.length === 0 ? <ThemedText themeColor="textSecondary">{mode === 'room' ? 'No approved furniture or home products are available yet.' : 'Approved products will appear here.'}</ThemedText> : <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.productRow}>{visibleProducts.map((product) => { const added = layers.some((layer) => layer.product.id === product.id); return <Pressable key={product.id} onPress={() => chooseProduct(product)} style={[styles.productChoice, added && styles.productChoiceSelected]}><ThemedText style={styles.productCategory}>{product.category}</ThemedText><ThemedText style={styles.productName}>{product.name}</ThemedText><ThemedText style={styles.productAction}>{added ? 'Added · tap to adjust' : '+ Add layer'}</ThemedText></Pressable>; })}</ScrollView>}

    {outfitSuggestions.length > 0 ? <><ThemedText style={styles.sectionTitle}>Matching suggestions</ThemedText><ThemedText themeColor="textSecondary" style={styles.matchHint}>Based on the layers and colors in your current look.</ThemedText><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.productRow}>{outfitSuggestions.map((product) => <Pressable key={product.id} onPress={() => chooseProduct(product)} style={styles.suggestionChoice}><ThemedText style={styles.productCategory}>{product.category}</ThemedText><ThemedText style={styles.productName}>{product.name}</ThemedText><ThemedText style={styles.productAction}>+ Add match</ThemedText></Pressable>)}</ScrollView></> : null}

    {layers.length > 0 ? <View style={styles.layerCard}><ThemedText style={styles.selectedLabel}>LAYERS IN THIS PREVIEW</ThemedText>{layers.map((layer, index) => <View key={layer.product.id} style={styles.layerRow}><Pressable onPress={() => activateLayer(layer.product.id)} style={styles.layerSelect}><ThemedText style={[styles.layerNumber, activeLayer?.product.id === layer.product.id && styles.activeLayerText]}>{index + 1}</ThemedText><ThemedText style={[styles.layerName, activeLayer?.product.id === layer.product.id && styles.activeLayerText]}>{layer.product.name}</ThemedText></Pressable><Pressable onPress={() => removeLayer(layer.product.id)}><ThemedText style={styles.removeLayer}>Remove</ThemedText></Pressable></View>)}</View> : null}

    {activeLayer ? <ThemedView style={styles.selectedCard}><ThemedText style={styles.selectedLabel}>ACTIVE LAYER</ThemedText><ThemedText style={styles.selectedName}>{activeLayer.product.name}</ThemedText><ThemedText themeColor="textSecondary">{tryOnActive ? 'Drag this layer on the preview or use the controls below.' : mode === 'person' ? 'The default VizBuy model is ready. Show the layered preview when you are ready.' : 'Add a room photo to start the preview.'}</ThemedText>{canPreview && <Pressable onPress={() => setTryOnActive((active) => !active)} style={styles.manualButton}><ThemedText style={styles.manualText}>{tryOnActive ? 'Hide layered preview' : 'Show layered preview'}</ThemedText></Pressable>}{canPreview && tryOnActive && <><View style={styles.controls}><Pressable onPress={() => updateActiveLayer({ scale: Math.max(0.6, activeLayer.scale - 0.1) })} style={styles.control}><ThemedText style={styles.controlText}>−</ThemedText></Pressable><Pressable onPress={() => updateActiveLayer({ horizontalOffset: Math.max(-12, activeLayer.horizontalOffset - 2) })} style={styles.control}><ThemedText style={styles.controlText}>←</ThemedText></Pressable><Pressable onPress={() => updateActiveLayer({ verticalOffset: Math.max(-12, activeLayer.verticalOffset - 2) })} style={styles.control}><ThemedText style={styles.controlText}>↑</ThemedText></Pressable><Pressable onPress={() => updateActiveLayer({ verticalOffset: Math.min(12, activeLayer.verticalOffset + 2) })} style={styles.control}><ThemedText style={styles.controlText}>↓</ThemedText></Pressable><Pressable onPress={() => updateActiveLayer({ horizontalOffset: Math.min(12, activeLayer.horizontalOffset + 2) })} style={styles.control}><ThemedText style={styles.controlText}>→</ThemedText></Pressable><Pressable onPress={() => updateActiveLayer({ scale: Math.min(1.5, activeLayer.scale + 0.1) })} style={styles.control}><ThemedText style={styles.controlText}>+</ThemedText></Pressable></View><View style={styles.adjustmentRow}><ThemedText themeColor="textSecondary" style={styles.adjustmentLabel}>Blend and angle</ThemedText><Pressable onPress={() => updateActiveLayer({ opacity: Math.max(0.55, Number((activeLayer.opacity - 0.05).toFixed(2))) })} style={styles.adjustmentButton}><ThemedText style={styles.adjustmentText}>Fade −</ThemedText></Pressable><Pressable onPress={() => updateActiveLayer({ opacity: Math.min(1, Number((activeLayer.opacity + 0.05).toFixed(2))) })} style={styles.adjustmentButton}><ThemedText style={styles.adjustmentText}>Fade +</ThemedText></Pressable></View><View style={styles.adjustmentRow}><Pressable onPress={() => updateActiveLayer({ rotation: Math.max(-12, activeLayer.rotation - 2) })} style={styles.adjustmentButton}><ThemedText style={styles.adjustmentText}>Rotate ←</ThemedText></Pressable><Pressable onPress={() => updateActiveLayer({ rotation: Math.min(12, activeLayer.rotation + 2) })} style={styles.adjustmentButton}><ThemedText style={styles.adjustmentText}>Rotate →</ThemedText></Pressable></View><ThemedText themeColor="textSecondary" style={styles.realismHint}>Each layer can be selected, moved, resized, faded, rotated, or removed independently.</ThemedText></>}</ThemedView> : null}
  </ScrollView></SafeAreaView></ThemedView>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFFFFF' }, safe: { flex: 1 }, content: { padding: 24, gap: 12, paddingBottom: 48, maxWidth: 700, width: '100%', alignSelf: 'center' },
  back: { color: '#6B1F2A', fontWeight: '800', marginBottom: 12 }, overline: { color: '#6B1F2A', fontSize: 11, fontWeight: '800', letterSpacing: 1.4 }, title: { color: '#4C121C', fontSize: 34, lineHeight: 40 }, subtitle: { fontSize: 15, lineHeight: 22, marginBottom: 8 },
  modeRow: { flexDirection: 'row', gap: 8, backgroundColor: '#F9F2F3', borderRadius: 14, padding: 4 }, modeButton: { flex: 1, height: 40, borderRadius: 11, alignItems: 'center', justifyContent: 'center' }, modeButtonSelected: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#6B1F2A' }, modeText: { color: '#8A646A', fontSize: 13, fontWeight: '800' }, modeTextSelected: { color: '#6B1F2A' },
  photoStage: { height: 360, borderRadius: 22, backgroundColor: '#F9F2F3', borderWidth: 1, borderColor: '#EBDDE0', overflow: 'hidden', alignItems: 'center', justifyContent: 'center', gap: 8, position: 'relative' }, photo: { width: '100%', height: '100%' }, modelCanvas: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center' }, modelHead: { position: 'absolute', top: 34, width: 62, height: 72, borderRadius: 32, backgroundColor: '#D9A184', borderWidth: 2, borderColor: '#C48970' }, modelHair: { position: 'absolute', top: 28, width: 68, height: 42, borderRadius: 34, backgroundColor: '#432B2B' }, modelEyeLeft: { position: 'absolute', top: 64, left: '46%', width: 6, height: 8, borderRadius: 4, backgroundColor: '#432B2B' }, modelEyeRight: { position: 'absolute', top: 64, right: '46%', width: 6, height: 8, borderRadius: 4, backgroundColor: '#432B2B' }, modelNose: { position: 'absolute', top: 72, width: 5, height: 10, borderRadius: 4, backgroundColor: '#C48970' }, modelMouth: { position: 'absolute', top: 88, width: 17, height: 4, borderRadius: 4, backgroundColor: '#9B5262' }, modelNeck: { position: 'absolute', top: 99, width: 25, height: 30, backgroundColor: '#D9A184' }, modelBody: { position: 'absolute', top: 119, width: 132, height: 145, borderRadius: 42, backgroundColor: '#EBDDE0', borderWidth: 2, borderColor: '#D8AAB2' }, modelArmLeft: { position: 'absolute', top: 130, left: '27%', width: 30, height: 132, borderRadius: 18, backgroundColor: '#D9A184', transform: [{ rotate: '10deg' }] }, modelArmRight: { position: 'absolute', top: 130, right: '27%', width: 30, height: 132, borderRadius: 18, backgroundColor: '#D9A184', transform: [{ rotate: '-10deg' }] }, modelLegLeft: { position: 'absolute', top: 246, left: '43%', width: 40, height: 106, borderRadius: 18, backgroundColor: '#6B1F2A' }, modelLegRight: { position: 'absolute', top: 246, right: '43%', width: 40, height: 106, borderRadius: 18, backgroundColor: '#6B1F2A' }, modelShoeLeft: { position: 'absolute', top: 338, left: '40%', width: 48, height: 14, borderRadius: 9, backgroundColor: '#432B2B' }, modelShoeRight: { position: 'absolute', top: 338, right: '40%', width: 48, height: 14, borderRadius: 9, backgroundColor: '#432B2B' }, modelLabel: { position: 'absolute', bottom: 10, color: '#8A646A', fontSize: 11, fontWeight: '800', letterSpacing: 0.8 }, photoIcon: { color: '#6B1F2A', fontSize: 54 }, photoTitle: { color: '#4C121C', fontSize: 18, fontWeight: '800' }, photoHint: { textAlign: 'center', maxWidth: 250, lineHeight: 19 },
  draggableOverlay: { position: 'absolute', backgroundColor: 'transparent' }, activeOverlay: { borderWidth: 1, borderColor: 'rgba(107,31,42,0.7)' }, productOverlayImage: { width: '100%', height: '100%' }, overlayPlaceholder: { width: '100%', height: '100%', borderRadius: 70, backgroundColor: 'rgba(107,31,42,0.72)', justifyContent: 'center', alignItems: 'center', padding: 20 }, overlayText: { color: '#FFFFFF', textAlign: 'center', fontWeight: '800' },
  photoActions: { flexDirection: 'row', gap: 10 }, secondary: { flex: 1, height: 48, borderRadius: 14, borderWidth: 1, borderColor: '#6B1F2A', alignItems: 'center', justifyContent: 'center' }, secondaryText: { color: '#6B1F2A', fontWeight: '800', fontSize: 13 }, sectionTitle: { color: '#4C121C', fontSize: 18, fontWeight: '800', marginTop: 12 }, matchHint: { fontSize: 12, lineHeight: 18, marginTop: -5 }, productRow: { gap: 10 }, productChoice: { width: 160, minHeight: 88, padding: 12, borderRadius: 14, backgroundColor: '#F9F2F3', borderWidth: 1, borderColor: '#F9F2F3', gap: 5 }, suggestionChoice: { width: 160, minHeight: 82, padding: 12, borderRadius: 14, backgroundColor: '#FFF8F9', borderWidth: 1, borderColor: '#D8AAB2', gap: 5 }, productChoiceSelected: { backgroundColor: '#EBDDE0', borderColor: '#6B1F2A' }, productCategory: { color: '#6B1F2A', fontSize: 10, fontWeight: '800' }, productName: { color: '#4C121C', fontSize: 13, fontWeight: '800' }, productAction: { color: '#8A646A', fontSize: 11, fontWeight: '700' },
  layerCard: { backgroundColor: '#FFF8F9', borderRadius: 16, padding: 14, gap: 8, borderWidth: 1, borderColor: '#EBDDE0' }, selectedLabel: { color: '#6B1F2A', fontSize: 10, fontWeight: '800', letterSpacing: 1 }, layerRow: { minHeight: 38, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#EBDDE0', paddingTop: 7, gap: 8 }, layerSelect: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }, layerNumber: { width: 23, height: 23, borderRadius: 12, backgroundColor: '#EBDDE0', color: '#6B1F2A', textAlign: 'center', textAlignVertical: 'center', fontSize: 12, fontWeight: '800' }, layerName: { color: '#4C121C', fontSize: 13, fontWeight: '800' }, activeLayerText: { color: '#6B1F2A' }, removeLayer: { color: '#A12A3B', fontSize: 12, fontWeight: '800' },
  selectedCard: { backgroundColor: '#F9F2F3', borderRadius: 16, padding: 16, gap: 7, marginTop: 4 }, selectedName: { color: '#4C121C', fontSize: 17, fontWeight: '800' }, manualButton: { height: 42, borderRadius: 13, backgroundColor: '#6B1F2A', alignItems: 'center', justifyContent: 'center', marginTop: 8 }, manualText: { color: '#FFFFFF', fontWeight: '800' }, controls: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 4 }, control: { width: 38, height: 36, borderRadius: 11, backgroundColor: '#EBDDE0', alignItems: 'center', justifyContent: 'center' }, controlText: { color: '#6B1F2A', fontSize: 20, fontWeight: '800' }, adjustmentRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 3 }, adjustmentLabel: { fontSize: 12, marginRight: 2 }, adjustmentButton: { minHeight: 32, paddingHorizontal: 10, borderRadius: 10, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EBDDE0', alignItems: 'center', justifyContent: 'center' }, adjustmentText: { color: '#6B1F2A', fontSize: 11, fontWeight: '800' }, realismHint: { fontSize: 11, lineHeight: 16, marginTop: 3 }, state: { minHeight: 80, justifyContent: 'center', alignItems: 'center' }, error: { color: '#A12A3B' },
});

function DefaultModel() {
  return <View style={styles.modelCanvas}><View style={styles.modelHair} /><View style={styles.modelHead} /><View style={styles.modelEyeLeft} /><View style={styles.modelEyeRight} /><View style={styles.modelNose} /><View style={styles.modelMouth} /><View style={styles.modelNeck} /><View style={styles.modelBody} /><View style={styles.modelArmLeft} /><View style={styles.modelArmRight} /><View style={styles.modelLegLeft} /><View style={styles.modelLegRight} /><View style={styles.modelShoeLeft} /><View style={styles.modelShoeRight} /><ThemedText style={styles.modelLabel}>VIZBUY PERSON MODEL</ThemedText></View>;
}
