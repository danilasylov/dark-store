import React, { useState, useLayoutEffect, useEffect } from 'react';
import { StyleSheet, ScrollView, Image, Pressable, TextInput, Dimensions, FlatList, Platform, ActivityIndicator } from 'react-native';
import { Text, View } from '@/components/Themed';
import { ProductCard } from '@/components/ProductCard';
import { useCartStore } from '@/store/cartStore';
import { useNavigation } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';
import { productsApi, categoriesApi, Product, Category } from '@/store/api';

const { width } = Dimensions.get('window');

// Type for category groups from API
type CategoryGroup = {
  id: string;
  title: string;
  subCategories: Array<{
    id: string;
    name: string;
    imageUrl: string;
  }>;
};

export default function MenuScreen() {
  const navigation = useNavigation();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedSubcategory, setSelectedSubcategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchingCategories, setIsSearchingCategories] = useState(false);
  const [categorySearchQuery, setCategorySearchQuery] = useState('');
  
  // Data from API
  const [products, setProducts] = useState<Product[]>([]);
  const [categoryGroups, setCategoryGroups] = useState<CategoryGroup[]>([]);
  const [loading, setLoading] = useState(true);

  // Load data from API
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [productsData, categoriesData] = await Promise.all([
          productsApi.getAll(),
          categoriesApi.getAll()
        ]);
        
        // Filter only active products
        const activeProducts = productsData.filter(p => p.status === 'active');
        setProducts(activeProducts);
        
        // Transform categories to category groups format
        const groups: CategoryGroup[] = categoriesData.map(cat => ({
          id: cat.id,
          title: cat.name,
          subCategories: (cat.subCategories || []).map(sub => ({
            id: sub.id,
            name: sub.name,
            imageUrl: sub.image_url || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=250&auto=format&fit=crop'
          }))
        }));
        setCategoryGroups(groups);
      } catch (error) {
        console.error('Failed to load data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const handleRetry = () => {
    setProducts([]);
    setCategoryGroups([]);
    setLoading(true);
    const reload = async () => {
      try {
        const [productsData, categoriesData] = await Promise.all([
          productsApi.getAll(),
          categoriesApi.getAll()
        ]);
        const activeProducts = productsData.filter(p => p.status === 'active');
        setProducts(activeProducts);
        const groups: CategoryGroup[] = categoriesData.map(cat => ({
          id: cat.id,
          title: cat.name,
          subCategories: (cat.subCategories || []).map(sub => ({
            id: sub.id,
            name: sub.name,
            imageUrl: sub.image_url || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=250&auto=format&fit=crop'
          }))
        }));
        setCategoryGroups(groups);
      } catch (error) {
        console.error('Failed to reload data:', error);
      } finally {
        setLoading(false);
      }
    };
    reload();
  };

  // Cart state
  const cartItems = useCartStore((state) => state.items);
  const addItem = useCartStore((state) => state.addItem);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const totalPrice = useCartStore((state) => state.getTotalPrice());

  // Hide default header to draw custom pixel-perfect header
  useLayoutEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  // Helper to get quantity of a product in the cart
  const getProductQuantity = (productId: string) => {
    return cartItems.find((item) => item.product.id === productId)?.quantity ?? 0;
  };

  // Title shown for the current product list (subcategory if drilled down, else category)
  const categoryViewTitle = selectedSubcategory || selectedCategory;

  // Filter products by category, subcategory and search query
  const filteredProducts = products.filter((product: Product) => {
    const matchesCategory = selectedCategory
      ? product.category === selectedCategory &&
        (!selectedSubcategory || product.subcategory === selectedSubcategory)
      : true;
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (product.description || '').toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleBackPress = () => {
    if (selectedCategory) {
      setSelectedCategory(null);
      setSelectedSubcategory(null);
      setSearchQuery('');
    } else if (isSearchingCategories) {
      setIsSearchingCategories(false);
      setCategorySearchQuery('');
    }
  };

  // Sticky footer details matching screenshot
  const MIN_ORDER = 1600;
  const deliveryProgress = Math.min(totalPrice / MIN_ORDER, 1);
  const isMinOrderMet = totalPrice >= MIN_ORDER;

  if (loading && products.length === 0 && categoryGroups.length === 0) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#10B981" />
        <Text style={{ color: '#8E8E93', marginTop: 16, fontSize: 14 }}>Загрузка каталога...</Text>
      </View>
    );
  }

  if (!loading && products.length === 0 && categoryGroups.length === 0) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32 }]}>
        <Feather name="wifi-off" size={52} color="#3A3A3C" />
        <Text style={{ color: '#FFFFFF', fontSize: 20, fontWeight: 'bold', marginTop: 20, marginBottom: 8, textAlign: 'center' }}>
          Нет соединения с сервером
        </Text>
        <Text style={{ color: '#8E8E93', fontSize: 14, textAlign: 'center', lineHeight: 20, marginBottom: 32 }}>
          Убедитесь, что бэкенд запущен и вы находитесь в одной сети.
        </Text>
        <Pressable
          onPress={handleRetry}
          style={{ backgroundColor: '#10B981', borderRadius: 14, paddingHorizontal: 28, paddingVertical: 13 }}
        >
          <Text style={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: 15 }}>Попробовать снова</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* HEADER MATCHING THE SCREENSHOT */}
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <Pressable onPress={handleBackPress} style={styles.headerButton}>
            <Feather name="arrow-left" size={24} color="#FFFFFF" />
          </Pressable>
          <Text style={styles.headerTitle}>
            {selectedCategory
              ? categoryViewTitle
              : isSearchingCategories ? 'Поиск' : 'Все категории'}
          </Text>
          <Pressable 
            onPress={() => {
              if (selectedCategory) {
                // Focus search inside category
              } else {
                setIsSearchingCategories(!isSearchingCategories);
              }
            }} 
            style={styles.headerButton}
          >
            <Feather name="search" size={22} color="#FFFFFF" />
          </Pressable>
        </View>

        {/* Dynamic search bar inside header */}
        {(selectedCategory || isSearchingCategories) && (
          <View style={styles.searchBarContainer}>
            <Feather name="search" size={18} color="#8E8E93" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder={selectedCategory ? `Поиск в "${categoryViewTitle}"` : "Найти продукты..."}
              placeholderTextColor="#8E8E93"
              value={selectedCategory ? searchQuery : categorySearchQuery}
              onChangeText={(text) => {
                if (selectedCategory) {
                  setSearchQuery(text);
                } else {
                  setCategorySearchQuery(text);
                }
              }}
            />
            {(selectedCategory ? searchQuery : categorySearchQuery) !== '' && (
              <Pressable 
                onPress={() => selectedCategory ? setSearchQuery('') : setCategorySearchQuery('')}
                style={styles.clearSearchBtn}
              >
                <Feather name="x" size={16} color="#FFFFFF" />
              </Pressable>
            )}
          </View>
        )}
      </View>

      {/* RENDER CATEGORY PRODUCTS GRID IF SELECTED */}
      {selectedCategory ? (
        <ScrollView style={styles.scrollContainer} contentContainerStyle={styles.productGridContainer}>
          <View style={styles.categoryInfoBox}>
            <Text style={styles.categoryInfoTitle}>
              {categoryViewTitle}
            </Text>
            <Text style={styles.categoryInfoCount}>
              {loading ? 'Загрузка...' : `Найдено: ${filteredProducts.length} товаров`}
            </Text>
          </View>

          {loading ? (
            <ActivityIndicator size="large" color="#10B981" style={{ marginTop: 60 }} />
          ) : filteredProducts.length === 0 ? (
            <View style={styles.emptyCategory}>
              <Feather name="package" size={56} color="#2A2A2E" />
              <Text style={styles.emptyCategoryTitle}>Товары не загружены</Text>
              <Text style={styles.emptyCategoryText}>
                Добавьте товары через панель администратора — загрузите Excel-файл с каталогом.
              </Text>
            </View>
          ) : (
            <View style={styles.productsGrid}>
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onAdd={() => addItem(product)}
                  onRemove={() => updateQuantity(product.id, -1)}
                  quantityInCart={getProductQuantity(product.id)}
                />
              ))}
            </View>
          )}
          <View style={{ height: 160 }} />
        </ScrollView>
      ) : isSearchingCategories ? (
        /* CATEGORY SEARCH RESULTS */
        <ScrollView style={styles.scrollContainer} contentContainerStyle={styles.productGridContainer}>
          <Text style={styles.sectionTitle}>Результаты поиска</Text>
          <View style={styles.productsGrid}>
            {products
              .filter((p: Product) => p.name.toLowerCase().includes(categorySearchQuery.toLowerCase()) || (p.description || '').toLowerCase().includes(categorySearchQuery.toLowerCase()))
              .map((product: Product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onAdd={() => addItem(product)}
                  onRemove={() => updateQuantity(product.id, -1)}
                  quantityInCart={getProductQuantity(product.id)}
                />
              ))}
          </View>
          <View style={{ height: 160 }} />
        </ScrollView>
      ) : (
        /* MAIN DASHBOARD MATCHING SCREENSHOT "ВСЕ КАТЕГОРИИ" */
        <ScrollView
          style={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
        >
          
          {/* SECTION: ДЛЯ ВАС */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Для вас</Text>
            <View style={styles.forYouRow}>
              {/* Card 1: Вы покупали */}
              <Pressable style={styles.forYouCard}>
                <Text style={styles.forYouCardText}>Вы покупали</Text>
                <View style={styles.refreshIconBg}>
                  <Feather name="refresh-cw" size={32} color="#0088FF" />
                </View>
              </Pressable>

              {/* Card 2: Скидки и акции */}
              <Pressable style={styles.forYouCard}>
                <Text style={styles.forYouCardText}>Скидки и акции</Text>
                <View style={styles.percentTextContainer}>
                  <Text style={styles.percentText}>%</Text>
                </View>
              </Pressable>

              {/* Card 3: Наши бренды */}
              <Pressable style={styles.forYouCard}>
                <Text style={styles.forYouCardText}>Наши бренды</Text>
                <Image 
                  source={{ uri: 'https://images.unsplash.com/photo-1599490659213-e2b9527bd087?q=80&w=200&auto=format&fit=crop' }} 
                  style={styles.brandImages}
                  resizeMode="cover"
                />
              </Pressable>
            </View>
          </View>

          {/* DYNAMIC CATEGORY GROUPS (ГОТОВАЯ ЕДА, МОЛОКО, ХЛЕБ, ОВОЩИ, МЯСО, etc.) */}
          {categoryGroups.map((group) => (
            <View 
              key={group.id} 
              style={styles.section}
            >
              <Text style={styles.sectionTitle}>{group.title}</Text>
              <View style={styles.readyFoodGrid}>
                {group.subCategories.map((subCat) => (
                  <Pressable
                    key={subCat.id}
                    style={styles.readyFoodCard}
                    onPress={() => {
                      setSelectedCategory(group.title);
                      setSelectedSubcategory(subCat.name);
                    }}
                  >
                    <Text style={styles.readyFoodCardText} numberOfLines={2}>{subCat.name}</Text>
                    <View style={styles.readyFoodCircleImageContainer}>
                      <Image source={{ uri: subCat.imageUrl }} style={styles.readyFoodCircleImage} />
                    </View>
                  </Pressable>
                ))}
              </View>
            </View>
          ))}

          {/* Center closed indicator badge matching screenshot */}
          <View style={styles.closedBadgeContainer}>
            <View style={styles.closedBadge}>
              <Feather name="moon" size={14} color="#8E8E93" style={{ marginRight: 6 }} />
              <Text style={styles.closedBadgeText}>Сейчас закрыто</Text>
            </View>
          </View>

          <View style={{ height: 160 }} />
        </ScrollView>
      )}

      {/* STICKY BOTTOM DELIVERY PROGRESS BAR MATCHING SCREENSHOT */}
      <View style={styles.stickyFooter}>
        <View style={styles.progressTrackerContainer}>
          <View style={styles.trackerTopRow}>
            {/* Bag icon and current price in green */}
            <View style={styles.trackerLeft}>
              <View style={styles.shoppingBagCircle}>
                <Feather name="shopping-bag" size={11} color="#10B981" />
              </View>
              <Text style={styles.currentPriceText}>{totalPrice} ₽</Text>
            </View>

            {/* Slider progress bar */}
            <View style={styles.progressBarWrapper}>
              <View style={[styles.progressBarFill, { width: `${deliveryProgress * 100}%` }]} />
            </View>

            {/* Delivery discount badge */}
            <View style={styles.discountBadge}>
              <Text style={styles.discountBadgeText}>-100% 0₽</Text>
            </View>
          </View>

          {/* Locked / Unlocked dynamic minimum order notice */}
          <View style={styles.trackerBottomRow}>
            {isMinOrderMet ? (
              <Text style={styles.minOrderAlertMet}>
                <Feather name="check-circle" size={12} color="#10B981" /> Минимальный заказ собран!
              </Text>
            ) : (
              <Text style={styles.minOrderAlert}>
                <Feather name="lock" size={12} color="#8E8E93" /> Минимальный заказ от {MIN_ORDER}₽ (не хватает {MIN_ORDER - totalPrice}₽)
              </Text>
            )}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F0F10', // Dark elegant background like the screenshot
  },
  scrollContainer: {
    flex: 1,
  },
  header: {
    paddingTop: Platform.OS === 'ios' ? 64 : 40, // Increased status bar spacing to avoid cuts/notches
    paddingBottom: 12, // More spacious bottom padding
    backgroundColor: '#0F0F10',
    borderBottomWidth: 1,
    borderBottomColor: '#252528',
    paddingHorizontal: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'transparent',
  },
  headerButton: {
    padding: 6,
    borderRadius: 20,
    backgroundColor: '#252528',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    fontFamily: 'System',
  },
  searchBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#252528',
    borderRadius: 12,
    marginTop: 12,
    paddingHorizontal: 12,
    height: 40,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14,
    height: '100%',
  },
  clearSearchBtn: {
    padding: 4,
    backgroundColor: '#3A3A3C',
    borderRadius: 12,
  },
  section: {
    marginTop: 24,
    paddingHorizontal: 16,
    backgroundColor: 'transparent',
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 16,
    fontFamily: 'System',
  },
  forYouRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: 'transparent',
  },
  forYouCard: {
    width: (width - 44) / 3,
    height: 125,
    backgroundColor: '#252528',
    borderRadius: 20,
    padding: 12,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  forYouCardText: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#FFFFFF',
    lineHeight: 16,
  },
  refreshIconBg: {
    backgroundColor: 'transparent',
    alignSelf: 'flex-start',
    marginTop: 12,
  },
  percentTextContainer: {
    backgroundColor: 'transparent',
    alignSelf: 'flex-start',
  },
  percentText: {
    fontSize: 48,
    fontWeight: '900',
    color: '#FF6B00', // 3D-styled orange/red
    marginTop: -8,
  },
  brandImages: {
    width: 60,
    height: 60,
    borderRadius: 12,
    alignSelf: 'flex-end',
    marginTop: -10,
    marginRight: -10,
  },
  readyFoodGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
    gap: 6,
    backgroundColor: 'transparent',
  },
  readyFoodCard: {
    width: (width - 44) / 3,
    height: 125,
    backgroundColor: '#252528',
    borderRadius: 20,
    padding: 12,
    marginBottom: 12,
    justifyContent: 'space-between',
    overflow: 'hidden',
    position: 'relative',
  },
  readyFoodCardText: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#FFFFFF',
    lineHeight: 16,
    zIndex: 2,
  },
  readyFoodCircleImageContainer: {
    position: 'absolute',
    bottom: -15,
    right: -15,
    width: 76,
    height: 76,
    borderRadius: 38,
    overflow: 'hidden',
    backgroundColor: 'transparent',
    zIndex: 1,
  },
  readyFoodCircleImage: {
    width: '100%',
    height: '100%',
  },
  mainCategoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    backgroundColor: 'transparent',
  },
  mainCategoryCard: {
    width: (width - 40) / 2,
    height: 120,
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    justifyContent: 'space-between',
    overflow: 'hidden',
    position: 'relative',
  },
  mainCategoryCardText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
    zIndex: 2,
  },
  mainCategoryCardImage: {
    position: 'absolute',
    bottom: -15,
    right: -15,
    width: 80,
    height: 80,
    borderRadius: 40,
    zIndex: 1,
  },
  productGridContainer: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  categoryInfoBox: {
    marginBottom: 20,
    backgroundColor: 'transparent',
  },
  categoryInfoTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  categoryInfoCount: {
    fontSize: 14,
    color: '#8E8E93',
  },
  productsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
    gap: 8,
    backgroundColor: 'transparent',
  },
  stickyFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#0F0F10',
    paddingTop: 6, // Compact padding
    paddingBottom: 16, // Comfortable spacing above the Tab Bar
    paddingHorizontal: 12,
    borderTopWidth: 1,
    borderTopColor: '#252528',
  },
  progressTrackerContainer: {
    backgroundColor: '#1C1C1E', // Matching dark progress container background
    borderRadius: 16, // Sleeker border radius
    padding: 6, // Minimal padding for extreme slimness
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 5,
  },
  trackerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'transparent',
    marginBottom: 4, // Compact space
  },
  trackerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  shoppingBagCircle: {
    width: 20, // Tiny minimalist circle
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 6,
  },
  currentPriceText: {
    fontSize: 13, // Minimal text size
    fontWeight: 'bold',
    color: '#10B981', // Matching green text
  },
  progressBarWrapper: {
    flex: 1,
    height: 3, // Ultra-thin elegant progress line
    backgroundColor: '#2A2A2E',
    borderRadius: 1.5,
    marginHorizontal: 8,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#10B981',
    borderRadius: 1.5,
  },
  discountBadge: {
    backgroundColor: '#10B981',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  discountBadgeText: {
    color: '#FFFFFF',
    fontSize: 10, // Small text size
    fontWeight: 'bold',
  },
  trackerBottomRow: {
    backgroundColor: 'transparent',
    alignItems: 'center',
  },
  minOrderAlert: {
    fontSize: 10.5, // Tiny text
    color: '#8E8E93',
    fontWeight: '500',
  },
  minOrderAlertMet: {
    fontSize: 10.5, // Tiny text
    color: '#10B981',
    fontWeight: 'bold',
  },
  closedBadgeContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 20,
    backgroundColor: 'transparent',
  },
  closedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E1E20',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#2A2A2D',
  },
  closedBadgeText: {
    color: '#8E8E93',
    fontSize: 13,
    fontWeight: 'bold',
  },
  emptyCategory: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
    paddingHorizontal: 32,
    backgroundColor: 'transparent',
  },
  emptyCategoryTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginTop: 20,
    marginBottom: 10,
    textAlign: 'center',
  },
  emptyCategoryText: {
    fontSize: 14,
    color: '#8E8E93',
    textAlign: 'center',
    lineHeight: 20,
  },
});

