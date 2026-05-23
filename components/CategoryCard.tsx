import React from 'react';
import { StyleSheet, Image, Pressable, ViewStyle, StyleProp } from 'react-native';
import { Text, View } from './Themed';
import Colors from '@/constants/Colors';
import { useColorScheme } from './useColorScheme';
import { Category } from '@/data/mock';

interface Props {
  category: Category;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}

export function CategoryCard({ category, onPress, style }: Props) {
  const theme = useColorScheme() ?? 'light';
  
  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: category.color, opacity: pressed ? 0.8 : 1 },
        style,
      ]}
      onPress={onPress}>
      <Text style={styles.name} lightColor="#000" darkColor="#000">{category.name}</Text>
      <Image source={{ uri: category.imageUrl }} style={styles.image} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    height: 120,
    borderRadius: 16,
    padding: 12,
    margin: 6,
    overflow: 'hidden',
    position: 'relative',
  },
  name: {
    fontWeight: 'bold',
    fontSize: 16,
    width: '70%',
    zIndex: 2,
  },
  image: {
    position: 'absolute',
    bottom: -10,
    right: -10,
    width: 80,
    height: 80,
    borderRadius: 40,
    zIndex: 1,
  },
});
