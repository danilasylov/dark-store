import React from 'react';
import { StyleSheet, ScrollView, Image, Pressable, Dimensions, TextInput, Platform, Modal, Switch, ActivityIndicator } from 'react-native';
import { Text, View } from '@/components/Themed';
import { useCartStore } from '@/store/cartStore';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import Feather from '@expo/vector-icons/Feather';
import { router, useNavigation } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ordersApi } from '@/store/api';

const { width } = Dimensions.get('window');

export default function CartScreen() {
  const theme = useColorScheme() ?? 'light';
  const customTheme = Colors[theme];
  const isDark = theme === 'dark';

  const navigation = useNavigation();
  const insets = useSafeAreaInsets();

  // State for comment to store
  const [comment, setComment] = React.useState('');
  const [isCommentModalVisible, setIsCommentModalVisible] = React.useState(false);
  const [tempComment, setTempComment] = React.useState('');

  // Dynamic store hooks
  const cartItems = useCartStore((state) => state.items);
  const subtotal = useCartStore((state) => state.getTotalPrice());
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const clearCart = useCartStore((state) => state.clearCart);

  // States for Promo Code
  const [promoCode, setPromoCode] = React.useState('');
  const [isPromoApplied, setIsPromoApplied] = React.useState(false);
  const [promoDiscount, setPromoDiscount] = React.useState(0);

  // Checkout flow states
  const [isCheckout, setIsCheckout] = React.useState(false);
  const [isOrderPlaced, setIsOrderPlaced] = React.useState(false);
  const [isPlacingOrder, setIsPlacingOrder] = React.useState(false);

  React.useEffect(() => {
    navigation.setOptions({
      headerShown: !isCheckout,
    });
  }, [navigation, isCheckout]);

  // Delivery details
  const [deliveryTab, setDeliveryTab] = React.useState<'delivery' | 'pickup'>('delivery');
  const [address, setAddress] = React.useState('Горная улица, д. 6');
  const [entrance, setEntrance] = React.useState('этаж 3, кв. 1322');
  const [entranceNum, setEntranceNum] = React.useState('');
  const [intercomCode, setIntercomCode] = React.useState('');
  const [courierComment, setCourierComment] = React.useState('Вход серая дверь между горная 4 и горная 6. Оставьте у двери');
  const [phone, setPhone] = React.useState('+7 996 256-72-73');

  // Payment card states
  const [selectedCard, setSelectedCard] = React.useState('ya');
  const [cardsList, setCardsList] = React.useState([
    { id: 'ya', type: 'ya', last4: '9432', label: 'Карта Pro' }
  ]);
  const [newCardNumber, setNewCardNumber] = React.useState('');
  const [newCardExpiry, setNewCardExpiry] = React.useState('');
  const [newCardCvv, setNewCardCvv] = React.useState('');

  // Toggles
  const [isSplitEnabled, setIsSplitEnabled] = React.useState(false);
  const [isRoundUpEnabled, setIsRoundUpEnabled] = React.useState(false);

  // Universal Modal Editor State
  const [editingField, setEditingField] = React.useState<'storeComment' | 'courierComment' | 'phone' | 'address' | 'addCard' | null>(null);
  const [modalInputValue, setModalInputValue] = React.useState('');

  const handleApplyPromo = () => {
    const code = promoCode.trim().toUpperCase();
    if (code === 'WELCOME' || code === 'DARKSTORE') {
      setIsPromoApplied(true);
      setPromoDiscount(Math.round(subtotal * 0.1));
    } else {
      alert('Неверный промокод. Попробуйте WELCOME или DARKSTORE');
    }
  };

  React.useEffect(() => {
    if (isPromoApplied) {
      setPromoDiscount(Math.round(subtotal * 0.1));
    }
  }, [subtotal, isPromoApplied]);

  const deliveryFee = 149;
  const serviceFee = 59;
  const currentPromoDiscount = isPromoApplied ? promoDiscount : 0;

  // Base checkout total
  const checkoutTotal = subtotal + deliveryFee + serviceFee - currentPromoDiscount;

  const total = isCheckout ? checkoutTotal : (isPromoApplied ? Math.max(subtotal - promoDiscount, 0) : subtotal);

  // Delivery limits
  const MIN_ORDER = 1600;
  const isMinOrderMet = subtotal >= MIN_ORDER;

  if (cartItems.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: isDark ? '#0F0F10' : '#F9F9F9' }]}>
        <View style={styles.emptyContainer}>
          <Feather name="shopping-bag" size={80} color={isDark ? '#2A2A2E' : '#E5E5EA'} style={{ marginBottom: 20 }} />
          <Text style={[styles.emptyTitle, { color: isDark ? '#FFFFFF' : '#1C1C1E' }]}>В корзине пусто</Text>
          <Text style={styles.emptySub}>Добавьте товары из каталога, чтобы собрать ваш первый заказ.</Text>
          <Pressable 
            style={styles.exploreButton}
            onPress={() => router.push('/')}
          >
            <Text style={styles.exploreText}>Перейти в меню</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (isOrderPlaced) {
    return (
      <View style={[styles.container, { backgroundColor: '#0F0F10', justifyContent: 'center', alignItems: 'center', padding: 24 }]}>
        <View style={{ backgroundColor: 'transparent', marginBottom: 24, alignItems: 'center' }}>
          <FontAwesome name="check-circle" size={100} color="#10B981" />
        </View>
        <Text style={styles.successTitle}>Заказ успешно оплачен!</Text>
        <Text style={styles.successSub}>
          Мы уже собираем ваши продукты на складе! Они приедут к вам в течение 70-80 минут по адресу:
        </Text>
        <Text style={styles.successAddress}>
          {address}{entranceNum ? `, под. ${entranceNum}` : ''}{intercomCode ? `, домофон ${intercomCode}` : ''}
        </Text>
        <View style={styles.successCard}>
          <Text style={styles.successCardLabel}>Итого списано с карты:</Text>
          <Text style={styles.successCardValue}>{checkoutTotal} ₽</Text>
        </View>
        <Pressable 
          style={styles.successBtn}
          onPress={() => {
            clearCart();
            setIsOrderPlaced(false);
            setIsCheckout(false);
            router.push('/');
          }}
        >
          <Text style={styles.successBtnText}>Вернуться в меню</Text>
        </Pressable>
      </View>
    );
  }

  if (isCheckout) {
    return (
      <View style={[styles.container, { backgroundColor: '#0F0F10' }]}>
        {/* Header */}
        <View style={[styles.checkoutHeader, { paddingTop: insets.top + 16, paddingBottom: 16 }]}>
          <Pressable onPress={() => setIsCheckout(false)} style={styles.checkoutBackBtn}>
            <Feather name="arrow-left" size={24} color="#FFFFFF" />
          </Pressable>
          <Text style={{ fontSize: 18, fontWeight: 'bold', color: '#FFFFFF', flex: 1, textAlign: 'center', marginRight: 40 }}>
            Оформление заказа
          </Text>
        </View>

        <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
          {/* Section: Куда */}
          <View style={styles.checkoutGroup}>
            <Text style={styles.checkoutGroupTitle}>Куда</Text>
            
            <Pressable 
              style={styles.checkoutRowItem}
              onPress={() => {
                setModalInputValue(address);
                setEditingField('address');
              }}
            >
              <Feather name="home" size={18} color="#8E8E93" style={{ marginRight: 12 }} />
              <View style={{ flex: 1, backgroundColor: 'transparent' }}>
                <Text style={styles.rowMainText}>{address}</Text>
                <Text style={styles.rowSubText}>{entrance ? entrance : 'Указать этаж, квартиру...'}</Text>
              </View>
              <Feather name="chevron-down" size={16} color="#8E8E93" />
            </Pressable>
            
            <View style={styles.checkoutDivider} />

            <View style={styles.inlineInputsRow}>
              <View style={styles.inlineInputWrapper}>
                <TextInput
                  style={styles.inlineInput}
                  placeholder="Подъезд"
                  placeholderTextColor="#636366"
                  value={entranceNum}
                  onChangeText={setEntranceNum}
                />
              </View>
              <View style={styles.inlineInputDivider} />
              <View style={styles.inlineInputWrapper}>
                <TextInput
                  style={styles.inlineInput}
                  placeholder="Домофон"
                  placeholderTextColor="#636366"
                  value={intercomCode}
                  onChangeText={setIntercomCode}
                />
              </View>
            </View>

            <View style={styles.checkoutDivider} />

            <Pressable 
              style={styles.checkoutRowItem}
              onPress={() => {
                setModalInputValue(courierComment);
                setEditingField('courierComment');
              }}
            >
              <FontAwesome name="comment" size={18} color="#8E8E93" style={{ marginRight: 12 }} />
              <View style={{ flex: 1, backgroundColor: 'transparent' }}>
                <Text style={styles.rowLabelText}>Комментарий курьеру</Text>
                <Text style={styles.rowMainText} numberOfLines={1}>{courierComment}</Text>
              </View>
              <Feather name="chevron-right" size={16} color="#8E8E93" />
            </Pressable>

            <View style={styles.checkoutDivider} />

            <Pressable 
              style={styles.checkoutRowItem}
              onPress={() => {
                setModalInputValue(phone);
                setEditingField('phone');
              }}
            >
              <Feather name="phone" size={18} color="#8E8E93" style={{ marginRight: 12 }} />
              <View style={{ flex: 1, backgroundColor: 'transparent' }}>
                <Text style={styles.rowLabelText}>Телефон получателя</Text>
                <Text style={styles.rowMainText}>{phone}</Text>
              </View>
              <Feather name="chevron-right" size={16} color="#8E8E93" />
            </Pressable>
          </View>

          {/* Section: Оплата */}
          <View style={styles.checkoutGroup}>
            <Text style={styles.checkoutGroupTitle}>Оплата</Text>
            
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.cardsScroll} contentContainerStyle={{ paddingRight: 16 }}>
              {cardsList.map((card) => (
                <Pressable 
                  key={card.id}
                  style={[
                    styles.paymentCardItem,
                    selectedCard === card.id && styles.paymentCardItemActive
                  ]}
                  onPress={() => setSelectedCard(card.id)}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, backgroundColor: 'transparent' }}>
                    {card.type === 'mc' ? (
                      <View style={{ flexDirection: 'row', backgroundColor: 'transparent' }}>
                        <View style={[styles.mcCircle, { backgroundColor: '#FF5F00', marginRight: -8, zIndex: 2 }]} />
                        <View style={[styles.mcCircle, { backgroundColor: '#F79E1B', opacity: 0.8 }]} />
                      </View>
                    ) : (
                      <View style={styles.yaLogoWrapper}>
                        <Text style={styles.yaLogoText}>Y</Text>
                      </View>
                    )}
                    {selectedCard === card.id && (
                      <FontAwesome name="check-circle" size={14} color="#FAD118" />
                    )}
                  </View>
                  <Text style={styles.cardDigits}>• {card.last4}</Text>
                  <Text style={styles.cardLabel}>{card.label}</Text>
                </Pressable>
              ))}
              
              <Pressable 
                style={styles.addCardPressable}
                onPress={() => {
                  setNewCardNumber('');
                  setNewCardExpiry('');
                  setNewCardCvv('');
                  setEditingField('addCard');
                }}
              >
                <Feather name="credit-card" size={20} color="#FFFFFF" style={{ marginBottom: 6 }} />
                <Text style={styles.addCardText}>Добавить карту</Text>
              </Pressable>
            </ScrollView>
          </View>

          {/* Section: Что в цене */}
          <View style={styles.checkoutGroup}>
            <Text style={styles.checkoutGroupTitle}>Что в цене</Text>
            
            <View style={styles.summaryRow}>
              <Text style={styles.summaryText}>Товары в корзине</Text>
              <Text style={styles.summaryTextBold}>{subtotal} ₽</Text>
            </View>
            
            <View style={styles.summaryRow}>
              <Text style={styles.summaryText}>Доставка</Text>
              <Text style={styles.summaryTextBold}>{deliveryFee} ₽</Text>
            </View>

            <View style={styles.summaryRow}>
              <Text style={styles.summaryText}>Сервисный сбор</Text>
              <Text style={styles.summaryTextBold}>{serviceFee} ₽</Text>
            </View>

            {isPromoApplied && (
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryText, { color: '#FF3358' }]}>Скидка по промокоду (10%)</Text>
                <Text style={[styles.summaryTextBold, { color: '#FF3358' }]}>-{promoDiscount} ₽</Text>
              </View>
            )}
          </View>

          <View style={{ height: 140 }} />
        </ScrollView>

        {/* Footer */}
        <View style={[styles.footer, { backgroundColor: '#0F0F10', borderTopColor: '#252528' }]}>
          <View style={styles.checkoutFooterTotalRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: 'transparent' }}>
              <Text style={styles.checkoutFooterTotalLabel}>Всего </Text>
              <Feather name="chevron-right" size={14} color="#FFFFFF" />
            </View>
            <Text style={styles.checkoutFooterTotalPrice}>{checkoutTotal} ₽</Text>
          </View>
          
          <Pressable
            disabled={isPlacingOrder}
            style={[styles.checkoutButton, { backgroundColor: '#FAD118' }]}
            onPress={async () => {
              setIsPlacingOrder(true);
              try {
                const orderNumber = `№ ${Math.floor(Math.random() * 9000) + 1000}`;
                const paymentLabel = cardsList.find(c => c.id === selectedCard)?.label ?? 'Карта';
                await ordersApi.create({
                  order_number: orderNumber,
                  address,
                  entrance,
                  entrance_num: entranceNum,
                  intercom_code: intercomCode,
                  courier_comment: courierComment,
                  phone,
                  payment_method: paymentLabel,
                  delivery_fee: deliveryFee,
                  service_fee: serviceFee,
                  total_price: checkoutTotal,
                  items: cartItems.map(item => ({
                    product_id: item.product.id,
                    product_name: item.product.name,
                    quantity: item.quantity,
                    price: item.product.price,
                    image_url: item.product.image_url || '',
                  })),
                });
              } catch (_err) {
                // Backend unavailable — still confirm the order on the client
              } finally {
                setIsPlacingOrder(false);
                setIsOrderPlaced(true);
              }
            }}
          >
            {isPlacingOrder ? (
              <ActivityIndicator color="#000000" size="small" />
            ) : (
              <Text style={[styles.checkoutText, { color: '#000000' }]}>Оплатить</Text>
            )}
          </Pressable>
        </View>

        {/* Universal Edit Modal */}
        <Modal
          animationType="fade"
          transparent={true}
          visible={editingField !== null}
          onRequestClose={() => setEditingField(null)}
        >
          <Pressable style={styles.modalOverlay} onPress={() => setEditingField(null)}>
            <Pressable style={styles.modalContent} onPress={(e) => e.stopPropagation()}>
              <Text style={styles.modalTitle}>
                {editingField === 'courierComment' && 'Комментарий курьеру'}
                {editingField === 'phone' && 'Телефон получателя'}
                {editingField === 'address' && 'Адрес доставки'}
                {editingField === 'addCard' && 'Добавить карту'}
              </Text>
              
              {editingField === 'addCard' ? (
                <View style={{ backgroundColor: 'transparent' }}>
                  <TextInput
                    style={[styles.modalInput, { height: 48, marginBottom: 12 }]}
                    placeholder="Номер карты (16 цифр)"
                    placeholderTextColor="#8E8E93"
                    value={newCardNumber}
                    onChangeText={(val) => setNewCardNumber(val.replace(/\s?/g, '').slice(0, 16))}
                    keyboardType="numeric"
                  />
                  <View style={{ flexDirection: 'row', backgroundColor: 'transparent', marginBottom: 20 }}>
                    <TextInput
                      style={[styles.modalInput, { flex: 1, height: 48, marginRight: 8, marginBottom: 0 }]}
                      placeholder="ММ/ГГ"
                      placeholderTextColor="#8E8E93"
                      value={newCardExpiry}
                      onChangeText={setNewCardExpiry}
                      keyboardType="numeric"
                    />
                    <TextInput
                      style={[styles.modalInput, { flex: 1, height: 48, marginBottom: 0 }]}
                      placeholder="CVV"
                      placeholderTextColor="#8E8E93"
                      value={newCardCvv}
                      onChangeText={setNewCardCvv}
                      keyboardType="numeric"
                      secureTextEntry={true}
                    />
                  </View>
                </View>
              ) : (
                <TextInput
                  style={styles.modalInput}
                  placeholder="Введите значение..."
                  placeholderTextColor="#8E8E93"
                  multiline={editingField === 'courierComment' || editingField === 'address'}
                  value={modalInputValue}
                  onChangeText={setModalInputValue}
                  autoFocus={true}
                />
              )}
              
              <View style={styles.modalButtons}>
                <Pressable 
                  style={styles.modalCancelBtn}
                  onPress={() => setEditingField(null)}
                >
                  <Text style={styles.modalCancelText}>Отмена</Text>
                </Pressable>
                
                <Pressable 
                  style={styles.modalSaveBtn}
                  onPress={() => {
                    if (editingField === 'courierComment') {
                      setCourierComment(modalInputValue);
                    } else if (editingField === 'phone') {
                      setPhone(modalInputValue);
                    } else if (editingField === 'address') {
                      setAddress(modalInputValue);
                    } else if (editingField === 'addCard') {
                      if (newCardNumber.length === 16) {
                        const newId = `card_${Date.now()}`;
                        const last4 = newCardNumber.slice(-4);
                        const newCard = { id: newId, type: 'mc', last4, label: 'Новая карта' };
                        setCardsList([...cardsList, newCard]);
                        setSelectedCard(newId);
                      } else {
                        alert('Пожалуйста, введите корректный номер карты.');
                        return;
                      }
                    }
                    setEditingField(null);
                  }}
                >
                  <Text style={styles.modalSaveText}>Сохранить</Text>
                </Pressable>
              </View>
            </Pressable>
          </Pressable>
        </Modal>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: isDark ? '#0F0F10' : '#F9F9F9' }]}>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Clear cart button */}
        <View style={styles.clearCartRow}>
          <Text style={styles.cartCountTitle}>Товары в заказе ({cartItems.reduce((acc, i) => acc + i.quantity, 0)})</Text>
          <Pressable onPress={() => clearCart()} style={styles.clearBtn}>
            <Feather name="trash-2" size={16} color="#FF3358" style={{ marginRight: 6 }} />
            <Text style={styles.clearBtnText}>Очистить</Text>
          </Pressable>
        </View>

        <View style={styles.cartGroup}>
          {cartItems.map((item, index) => (
            <View 
              key={item.product.id} 
              style={[
                styles.cartItem, 
                { 
                  backgroundColor: 'transparent', 
                  borderBottomColor: isDark ? 'rgba(255,255,255,0.05)' : '#F2F2F7',
                  borderBottomWidth: index === cartItems.length - 1 ? 0 : 1
                }
              ]}
            >
              <Image source={{ uri: item.product.image_url }} style={styles.image} />
              <View style={styles.info}>
                <Text style={[styles.name, { color: isDark ? '#FFFFFF' : '#1C1C1E' }]} numberOfLines={2}>
                  {item.product.name}
                </Text>
                <Text style={styles.weight}>
                  {
                    (item.product.name.toLowerCase().includes('банан') || 
                     item.product.name.toLowerCase().includes('картоф') || 
                     item.product.name.toLowerCase().includes('яблок') ||
                     item.product.name.toLowerCase().includes('томат') ||
                     item.product.name.toLowerCase().includes('огур')) ? '1 кг' : `${item.product.weight_g} г`
                  }
                </Text>
                <Text style={[styles.price, { color: isDark ? '#FFFFFF' : '#1C1C1E' }]}>{item.product.price} ₽</Text>
              </View>
              <View style={[styles.controls, { backgroundColor: isDark ? '#252528' : '#F2F2F7' }]}>
                <Pressable 
                  style={styles.btn}
                  onPress={() => updateQuantity(item.product.id, -1)}
                >
                  <FontAwesome name="minus" size={12} color={isDark ? '#FFFFFF' : '#1C1C1E'} />
                </Pressable>
                <Text style={[styles.quantity, { color: isDark ? '#FFFFFF' : '#1C1C1E' }]}>
                  {item.quantity}
                  {
                    (item.product.name.toLowerCase().includes('банан') || 
                     item.product.name.toLowerCase().includes('картоф') || 
                     item.product.name.toLowerCase().includes('яблок') ||
                     item.product.name.toLowerCase().includes('томат') ||
                     item.product.name.toLowerCase().includes('огур')) ? ' кг' : ''
                  }
                </Text>
                <Pressable 
                  style={styles.btn}
                  onPress={() => updateQuantity(item.product.id, 1)}
                >
                  <FontAwesome name="plus" size={12} color={isDark ? '#FFFFFF' : '#1C1C1E'} />
                </Pressable>
              </View>
            </View>
          ))}
        </View>
        
        {/* Comment block in the list matching screenshot */}
        <Pressable 
          style={styles.commentRowCard}
          onPress={() => {
            setTempComment(comment);
            setIsCommentModalVisible(true);
          }}
        >
          <View style={styles.commentRowLeft}>
            <FontAwesome name="comment" size={20} color="#FFFFFF" style={{ marginRight: 12 }} />
            <Text style={styles.commentRowText} numberOfLines={1}>
              {comment ? comment : 'Комментарий магазину'}
            </Text>
          </View>
          <Feather name="chevron-right" size={16} color="#8E8E93" />
        </Pressable>

        {/* Promo code block in the list */}
        <View style={styles.promoRowCard}>
          <View style={styles.promoLeft}>
            <Feather name="tag" size={20} color="#FFFFFF" style={{ marginRight: 12 }} />
            <TextInput
              style={styles.promoInput}
              placeholder="Промокод (WELCOME)"
              placeholderTextColor="#8E8E93"
              value={promoCode}
              onChangeText={(text) => {
                setPromoCode(text);
                if (isPromoApplied) {
                  setIsPromoApplied(false);
                  setPromoDiscount(0);
                }
              }}
              autoCapitalize="characters"
              editable={!isPromoApplied}
            />
          </View>
          
          <Pressable 
            style={[
              styles.promoApplyBtn, 
              { backgroundColor: isPromoApplied ? '#10B981' : '#FAD118' }
            ]}
            onPress={isPromoApplied ? null : handleApplyPromo}
          >
            <Text style={[styles.promoApplyText, { color: isPromoApplied ? '#FFFFFF' : '#000000' }]}>
              {isPromoApplied ? 'Применен' : 'Применить'}
            </Text>
          </Pressable>
        </View>
        
        {/* SUMMARY SECTION */}
        <View style={[styles.summary, { backgroundColor: isDark ? '#1C1C1E' : '#FFFFFF' }]}>
          <View style={styles.summaryRow}>
             <Text style={[styles.summaryText, { color: isDark ? '#8E8E93' : '#8E8E93' }]}>Товары</Text>
             <Text style={[styles.summaryTextBold, { color: isDark ? '#FFFFFF' : '#1C1C1E' }]}>{subtotal} ₽</Text>
          </View>
          
          {isPromoApplied && (
            <View style={styles.summaryRow}>
               <Text style={[styles.summaryText, { color: '#FF3358' }]}>Скидка по промокоду (10%)</Text>
               <Text style={[styles.summaryTextBold, { color: '#FF3358' }]}>-{promoDiscount} ₽</Text>
            </View>
          )}

          <View style={styles.summaryRow}>
             <Text style={[styles.summaryText, { color: isDark ? '#8E8E93' : '#8E8E93' }]}>Доставка</Text>
             <Text style={[styles.summaryTextBold, { color: '#10B981' }]}>Бесплатно</Text>
          </View>
          
          <View style={[styles.divider, { backgroundColor: isDark ? '#252528' : '#F2F2F7' }]} />
          
          <View style={styles.summaryRow}>
             <Text style={[styles.totalLabel, { color: isDark ? '#FFFFFF' : '#1C1C1E' }]}>Итого</Text>
             <Text style={[styles.totalPrice, { color: isDark ? '#FFFFFF' : '#1C1C1E' }]}>{total} ₽</Text>
          </View>
        </View>

        {!isMinOrderMet && (
          <View style={styles.alertBox}>
            <Feather name="info" size={16} color="#FF9500" style={{ marginRight: 8 }} />
            <Text style={styles.alertText}>
              Для оформления заказа не хватает {MIN_ORDER - subtotal} ₽. Минимальный заказ составляет {MIN_ORDER} ₽.
            </Text>
          </View>
        )}
        
        {/* Perfectly calculated bottom spacer so list stops exactly above the footer */}
        <View style={{ height: 96 }} />
      </ScrollView>

      {/* FIXED FOOTER CHECKOUT AREA MATCHING THE SCREENSHOT */}
      <View style={[
        styles.footer, 
        { 
          backgroundColor: '#0F0F10', 
          borderTopColor: '#252528',
        }
      ]}>
        
        {/* Massive full-width yellow payment button */}
        <Pressable 
          disabled={!isMinOrderMet}
          style={[
            styles.checkoutButton, 
            { 
              backgroundColor: isMinOrderMet ? '#FAD118' : '#2A2A2E',
            }
          ]}
          onPress={() => setIsCheckout(true)}
        >
          <Text style={[styles.checkoutText, { color: isMinOrderMet ? '#000000' : '#8E8E93' }]}>К оплате</Text>
          <Feather name="chevron-right" size={16} color={isMinOrderMet ? '#000000' : '#8E8E93'} style={{ marginLeft: 4 }} />
        </Pressable>
      </View>

      {/* POPUP COMMENT MODAL */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={isCommentModalVisible}
        onRequestClose={() => setIsCommentModalVisible(false)}
      >
        <Pressable 
          style={styles.modalOverlay}
          onPress={() => setIsCommentModalVisible(false)}
        >
          <Pressable style={styles.modalContent} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.modalTitle}>Комментарий магазину</Text>
            
            <TextInput
              style={styles.modalInput}
              placeholder="Напишите пожелание по сборке или доставке..."
              placeholderTextColor="#8E8E93"
              multiline={true}
              value={tempComment}
              onChangeText={setTempComment}
              autoFocus={true}
            />
            
            <View style={styles.modalButtons}>
              <Pressable 
                style={styles.modalCancelBtn}
                onPress={() => setIsCommentModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>Отмена</Text>
              </Pressable>
              
              <Pressable 
                style={styles.modalSaveBtn}
                onPress={() => {
                  setComment(tempComment);
                  setIsCommentModalVisible(false);
                }}
              >
                <Text style={styles.modalSaveText}>Сохранить</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  clearCartRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: 'transparent',
  },
  cartCountTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#8E8E93',
  },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: 'rgba(255, 51, 88, 0.1)',
    borderRadius: 12,
  },
  clearBtnText: {
    fontSize: 14,
    color: '#FF3358',
    fontWeight: 'bold',
  },
  cartGroup: {
    marginHorizontal: 16,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#1C1C1E',
  },
  cartItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  image: {
    width: 64,
    height: 64,
    borderRadius: 12,
    marginRight: 12,
  },
  info: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  name: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 2,
    lineHeight: 18,
  },
  weight: {
    fontSize: 12,
    color: '#8E8E93',
    marginBottom: 4,
  },
  price: {
    fontWeight: '800',
    fontSize: 15,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  btn: {
    padding: 8,
  },
  quantity: {
    fontWeight: 'bold',
    marginHorizontal: 8,
    fontSize: 14,
  },
  summary: {
    marginTop: 20,
    marginHorizontal: 16,
    padding: 16,
    borderRadius: 20,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
    backgroundColor: 'transparent',
    alignItems: 'center',
  },
  summaryText: {
    fontSize: 14,
  },
  summaryTextBold: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  divider: {
    height: 1,
    marginVertical: 12,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  totalPrice: {
    fontSize: 20,
    fontWeight: '900',
  },
  alertBox: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 149, 0, 0.1)',
    borderRadius: 16,
    padding: 12,
    margin: 16,
    alignItems: 'flex-start',
  },
  alertText: {
    color: '#FF9500',
    fontSize: 13,
    flex: 1,
    lineHeight: 18,
    fontWeight: '500',
  },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 100,
  },
  commentRowCard: {
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 24,
    backgroundColor: '#1C1C1E',
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  commentRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    flex: 1,
    marginRight: 16,
  },
  commentRowText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  promoRowCard: {
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 24,
    backgroundColor: '#1C1C1E',
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  promoLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    flex: 1,
    marginRight: 12,
  },
  promoInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    height: 40,
    paddingVertical: 0,
  },
  promoApplyBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  promoApplyText: {
    fontSize: 13,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '85%',
    backgroundColor: '#1C1C1E',
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  modalInput: {
    backgroundColor: '#2A2A2E',
    color: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    height: 100,
    textAlignVertical: 'top',
    fontSize: 14,
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    backgroundColor: 'transparent',
  },
  modalCancelBtn: {
    flex: 1,
    height: 48,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#3A3A3E',
  },
  modalCancelText: {
    color: '#8E8E93',
    fontSize: 15,
    fontWeight: 'bold',
  },
  modalSaveBtn: {
    flex: 1,
    backgroundColor: '#FAD118',
    height: 48,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalSaveText: {
    color: '#000000',
    fontSize: 15,
    fontWeight: 'bold',
  },
  checkoutButton: {
    width: '100%',
    height: 52,
    borderRadius: 26,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 0,
  },
  checkoutText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    backgroundColor: 'transparent',
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  emptySub: {
    fontSize: 14,
    color: '#8E8E93',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  exploreButton: {
    backgroundColor: '#10B981',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 16,
  },
  exploreText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
  checkoutHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    backgroundColor: '#0F0F10',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#252528',
  },
  checkoutBackBtn: {
    marginRight: 16,
  },
  checkoutTabContainer: {
    flexDirection: 'row',
    backgroundColor: '#1C1C1E',
    borderRadius: 20,
    padding: 2,
    flex: 1,
    maxWidth: 240,
    alignSelf: 'center',
  },
  checkoutTab: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  checkoutTabActive: {
    backgroundColor: '#FFFFFF',
  },
  checkoutTabText: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#8E8E93',
  },
  checkoutTabTextActive: {
    color: '#000000',
  },
  checkoutBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginTop: 16,
    backgroundColor: 'transparent',
  },
  standardBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginRight: 8,
  },
  standardBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: 'bold',
  },
  timeBadgeText: {
    color: '#8E8E93',
    fontSize: 13,
    fontWeight: '500',
  },
  restaurantWarningRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: 'transparent',
    paddingHorizontal: 16,
    marginTop: 12,
    marginBottom: 8,
  },
  restaurantWarningText: {
    color: '#8E8E93',
    fontSize: 11,
    lineHeight: 15,
    flex: 1,
  },
  checkoutGroup: {
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 24,
    backgroundColor: '#1C1C1E',
    padding: 16,
  },
  checkoutGroupRow: {
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 24,
    backgroundColor: '#1C1C1E',
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  checkoutGroupTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  checkoutRowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    paddingVertical: 8,
  },
  rowMainText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  rowSubText: {
    fontSize: 13,
    color: '#8E8E93',
    marginTop: 2,
  },
  rowLabelText: {
    fontSize: 12,
    color: '#8E8E93',
    marginBottom: 2,
  },
  checkoutDivider: {
    height: 1,
    backgroundColor: '#252528',
    marginVertical: 12,
  },
  inlineInputsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    paddingVertical: 8,
  },
  inlineInputWrapper: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  inlineInput: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
    height: 36,
    paddingVertical: 6,
    paddingHorizontal: 0,
  },
  inlineInputDivider: {
    width: 1,
    height: 20,
    backgroundColor: '#252528',
    marginHorizontal: 16,
  },
  cardsScroll: {
    flexDirection: 'row',
    backgroundColor: 'transparent',
    marginTop: 4,
  },
  paymentCardItem: {
    backgroundColor: '#2A2A2E',
    borderRadius: 16,
    padding: 14,
    width: 120,
    height: 80,
    marginRight: 10,
    justifyContent: 'space-between',
  },
  paymentCardItemActive: {
    borderWidth: 2,
    borderColor: '#FAD118',
  },
  mcCircle: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  yaLogoWrapper: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FAD118',
    justifyContent: 'center',
    alignItems: 'center',
  },
  yaLogoText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#000000',
  },
  cardDigits: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  cardLabel: {
    color: '#8E8E93',
    fontSize: 11,
  },
  addCardPressable: {
    backgroundColor: '#2A2A2E',
    borderRadius: 16,
    padding: 14,
    width: 120,
    height: 80,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addCardText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  checkoutRowLabelBold: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  splitPill: {
    backgroundColor: '#2A2A2E',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginLeft: 6,
    borderWidth: 1,
    borderColor: '#3A3A3E',
  },
  splitPillText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: 'bold',
  },
  roundUpDesc: {
    color: '#8E8E93',
    fontSize: 12,
    lineHeight: 16,
    marginTop: 4,
  },
  checkoutFooterTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    backgroundColor: 'transparent',
  },
  checkoutFooterTotalLabel: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  checkoutFooterTotalPrice: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  successTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 12,
    textAlign: 'center',
  },
  successSub: {
    fontSize: 14,
    color: '#8E8E93',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 8,
  },
  successAddress: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 24,
  },
  successCard: {
    backgroundColor: '#1C1C1E',
    borderRadius: 20,
    padding: 20,
    width: '100%',
    alignItems: 'center',
    marginBottom: 32,
  },
  successCardLabel: {
    fontSize: 13,
    color: '#8E8E93',
    marginBottom: 6,
  },
  successCardValue: {
    fontSize: 28,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  successBtn: {
    backgroundColor: '#10B981',
    height: 52,
    borderRadius: 26,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  successBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
