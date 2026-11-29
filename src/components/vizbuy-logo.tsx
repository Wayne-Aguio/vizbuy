import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';

export function VizBuyLogo() {
  return (
    <View style={styles.row}>
      <View style={styles.mark}>
        <ThemedText style={styles.v}>V</ThemedText>
        <View style={styles.cartHandle} />
        <View style={styles.cartBasket} />
        <View style={[styles.wheel, styles.leftWheel]} />
        <View style={[styles.wheel, styles.rightWheel]} />
      </View>
      <ThemedText type="subtitle" style={styles.wordmark}>VizBuy</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  mark: { width: 38, height: 38, borderRadius: 12, backgroundColor: '#6B1F2A', position: 'relative', overflow: 'hidden' },
  v: { color: '#FFFFFF', fontSize: 21, lineHeight: 38, fontWeight: '800', textAlign: 'center', paddingRight: 9 },
  cartHandle: { position: 'absolute', top: 10, right: 5, width: 8, height: 2, backgroundColor: '#FFFFFF', transform: [{ rotate: '25deg' }] },
  cartBasket: { position: 'absolute', top: 13, right: 4, width: 10, height: 7, borderBottomWidth: 2, borderLeftWidth: 2, borderRightWidth: 2, borderColor: '#FFFFFF', transform: [{ skewX: '-12deg' }] },
  wheel: { position: 'absolute', top: 22, width: 3, height: 3, borderRadius: 2, backgroundColor: '#FFFFFF' },
  leftWheel: { right: 11 }, rightWheel: { right: 5 },
  wordmark: { color: '#4C121C', fontWeight: '800' },
});
