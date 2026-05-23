import React from 'react';
import { StyleSheet, Image, Pressable, ViewStyle, StyleProp, View, Text } from 'react-native';
import Colors from '@/constants/Colors';
import { useColorScheme } from './useColorScheme';
import { Product } from '@/store/api';
import Feather from '@expo/vector-icons/Feather';

interface Props {
  product: Product;
  onAdd: () => void;
  onRemove?: () => void;
  quantityInCart?: number;
  style?: StyleProp<ViewStyle>;
}

export function ProductCard({ product, onAdd, onRemove, quantityInCart = 0, style }: Props) {
  const theme = useColorScheme() ?? 'light';
  const isDark = theme === 'dark';

  // Helper to determine if product is weight-based (sold by kg)
  const isWeight = product.name.toLowerCase().includes('банан') || 
                   product.name.toLowerCase().includes('картоф') || 
                   product.name.toLowerCase().includes('яблок') ||
                   product.name.toLowerCase().includes('томат') ||
                   product.name.toLowerCase().includes('огур');

  return (
    <View style={[
      styles.card, 
      { 
        backgroundColor: isDark ? '#1C1C1E' : '#FFFFFF', 
        shadowColor: isDark ? '#000000' : '#E5E5EA' 
      }, 
      style
    ]}>
      {/* Image container with absolute overlays */}
      <View style={styles.imageContainer}>
        <Image source={{ uri: product.image_url }} style={styles.image} resizeMode="cover" />
        
        {/* Discount badge top-left */}
        {product.old_price && (
          <View style={styles.discountBadge}>
            <Text style={styles.discountText}>
              -{Math.round(((product.old_price - product.price) / product.old_price) * 100)}%
            </Text>
          </View>
        )}

        {/* Quantity Controls Overlay matching screenshot pill */}
        {quantityInCart > 0 ? (
          <View style={styles.quantityPill}>
            <Pressable onPress={onRemove} style={styles.pillButton} hitSlop={8}>
              <Feather name="minus" size={14} color="#000000" />
            </Pressable>
            
            <Text style={styles.pillText}>
              {quantityInCart}{isWeight ? ' кг' : ''}
            </Text>
            
            <Pressable onPress={onAdd} style={styles.pillButton} hitSlop={8}>
              <Feather name="plus" size={14} color="#000000" />
            </Pressable>
          </View>
        ) : (
          /* Simple white circular add button at bottom-right of image container */
          <Pressable 
            onPress={onAdd}
            style={({ pressed }) => [
              styles.imageAddButton,
              { opacity: pressed ? 0.8 : 1 }
            ]}
          >
            <Feather name="plus" size={16} color="#000000" />
          </Pressable>
        )}
      </View>

      {/* Product Info Below Image */}
      <View style={styles.info}>
        <View style={styles.priceContainer}>
          <Text style={[styles.price, { color: isDark ? '#FFFFFF' : '#1C1C1E' }]}>{product.price} ₽</Text>
          {product.old_price && (
            <Text style={styles.oldPrice}>{product.old_price} ₽</Text>
          )}
        </View>
        
        <Text style={[styles.name, { color: isDark ? '#E5E5EA' : '#1C1C1E' }]} numberOfLines={2}>
          {product.name}
        </Text>
        
        <Text style={styles.weight}>
          {isWeight ? '1 кг' : `${product.weight_g || 0} г`}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '47%',
    borderRadius: 20,
    padding: 12,
    marginBottom: 16,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 3,
    position: 'relative',
    justifyContent: 'space-between',
    minHeight: 220,
  },
  imageContainer: {
    width: '100%',
    height: 120,
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#2A2A2E',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  discountBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: '#FF3358',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 8,
    zIndex: 5,
  },
  discountText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  imageAddButton: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 4,
    zIndex: 10,
  },
  quantityPill: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    right: 8,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 4,
    zIndex: 10,
  },
  pillButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  pillText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#000000',
  },
  info: {
    flex: 1,
    marginTop: 8,
    backgroundColor: 'transparent',
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 4,
    backgroundColor: 'transparent',
  },
  price: {
    fontWeight: '800',
    fontSize: 16,
  },
  oldPrice: {
    fontSize: 12,
    textDecorationLine: 'line-through',
    color: '#8E8E93',
    marginLeft: 6,
  },
  name: {
    fontSize: 13,
    lineHeight: 16,
    fontWeight: '500',
    marginBottom: 4,
  },
  weight: {
    fontSize: 12,
    color: '#8E8E93',
    fontWeight: '500',
  },
});
