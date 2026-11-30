export type MatchableProduct = { id: string; name: string; category: string; color?: string };

export function calculateBudgetRemaining(budget: number, purchased: number, planned: number) {
  return Number(budget) - Number(purchased) - Number(planned);
}

export function getAvailableStock(stockQuantity: number, sizeStock: Record<string, number> | undefined, size: string) {
  return sizeStock && Object.keys(sizeStock).length ? Number(sizeStock[size] ?? 0) : Number(stockQuantity ?? 0);
}

export function isClothing(product: MatchableProduct) {
  return /cloth|shirt|dress|top|bottom|pants|jean|skirt|jacket|hoodie|shorts/i.test(`${product.category} ${product.name}`);
}

export function isAccessory(product: MatchableProduct) {
  return /accessor|shoe|sneaker|bag|hat|cap|watch|jewel|necklace|belt|scarf|glass/i.test(`${product.category} ${product.name}`);
}

export function colorsMatch(first = '', second = '') {
  const a = first.toLowerCase();
  const b = second.toLowerCase();
  if (!a || !b || a === b || a.includes(b) || b.includes(a)) return true;
  const neutrals = ['black', 'white', 'gray', 'grey', 'beige', 'brown', 'cream', 'navy'];
  if (neutrals.some((color) => a.includes(color)) || neutrals.some((color) => b.includes(color))) return true;
  return (a.includes('blue') && (b.includes('orange') || b.includes('yellow'))) || (b.includes('blue') && (a.includes('orange') || a.includes('yellow')));
}

export function findOutfitMatches(products: MatchableProduct[], selectedProducts: MatchableProduct[], limit = 5) {
  return products.filter((product) => !selectedProducts.some((selected) => selected.id === product.id) && (isClothing(product) || isAccessory(product)) && selectedProducts.some((selected) => isClothing(selected) !== isClothing(product) && colorsMatch(selected.color, product.color))).slice(0, limit);
}

export function hasCompatibilityMatch(query: string, supportedItems: string[]) {
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) return false;
  return supportedItems.some((item) => {
    const normalizedItem = item.toLowerCase();
    return normalizedItem.includes(normalizedQuery) || normalizedQuery.includes(normalizedItem) || normalizedQuery.split(/\s+/).some((word) => word.length > 2 && normalizedItem.includes(word));
  });
}
