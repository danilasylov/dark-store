import { create } from 'zustand';
import { Product } from './api';

export type CartItem = {
  product: Product;
  quantity: number;
};

interface CartState {
  items: CartItem[];
  addItem: (product: Product) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, delta: number) => void;
  clearCart: () => void;
  getTotalItems: () => number;
  getTotalPrice: () => number;
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  addItem: (product) => {
    set((state) => {
      const existingItemIndex = state.items.findIndex(
        (item) => item.product.id === product.id
      );
      if (existingItemIndex >= 0) {
        const newItems = [...state.items];
        newItems[existingItemIndex].quantity += 1;
        return { items: newItems };
      }
      return { items: [...state.items, { product, quantity: 1 }] };
    });
  },
  removeItem: (productId) => {
    set((state) => ({
      items: state.items.filter((item) => item.product.id !== productId),
    }));
  },
  updateQuantity: (productId, delta) => {
    set((state) => {
      const existingItemIndex = state.items.findIndex(
        (item) => item.product.id === productId
      );
      if (existingItemIndex >= 0) {
        const newItems = [...state.items];
        const newQuantity = newItems[existingItemIndex].quantity + delta;
        
        if (newQuantity <= 0) {
           return { items: state.items.filter((item) => item.product.id !== productId) };
        }
        
        newItems[existingItemIndex].quantity = newQuantity;
        return { items: newItems };
      }
      return state;
    });
  },
  clearCart: () => set({ items: [] }),
  getTotalItems: () => {
    return get().items.reduce((total, item) => total + item.quantity, 0);
  },
  getTotalPrice: () => {
    return get().items.reduce((total, item) => total + item.product.price * item.quantity, 0);
  },
}));
