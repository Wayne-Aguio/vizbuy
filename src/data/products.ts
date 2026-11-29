export type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  color: string;
  compatibility: string;
  useCase: string;
  seller: string;
};

export const products: Product[] = [
  { id: '1', name: 'Luna Accent Chair', category: 'Furniture', price: 129, color: 'Sage green', compatibility: 'Small rooms', useCase: 'Reading corner', seller: 'North & Pine' },
  { id: '2', name: 'Everyday Linen Set', category: 'Clothing', price: 68, color: 'Natural beige', compatibility: 'Smart casual', useCase: 'Daily wear', seller: 'Good Form Studio' },
  { id: '3', name: 'Brew Mini Coffee Maker', category: 'Appliances', price: 84, color: 'Matte black', compatibility: 'Small kitchens', useCase: 'Morning coffee', seller: 'Kettle & Co.' },
];
