import React, { useState, useMemo } from 'react';
import { View, StyleSheet, ScrollView, Image, TouchableOpacity } from 'react-native';
import { 
  Text, 
  ProgressBar, 
  Card, 
  Button, 
  Avatar, 
  IconButton, 
  Portal, 
  Modal, 
  RadioButton,
  TextInput,
  HelperText,
  useTheme,
  FAB,
  Divider
} from 'react-native-paper';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';

interface PickerItem {
  id: string;
  name: string;
  category: string;
  image: string;
  barcode: string;
  quantity: number;
  assembled: boolean;
  substituted?: boolean;
  originalName?: string;
}

// Seed data that strictly aligns with client-side dark store catalog
const INITIAL_ITEMS: PickerItem[] = [
  {
    id: '1',
    name: 'Сет "Токио Нео"',
    category: 'Сеты',
    image: 'https://images.unsplash.com/photo-1553621042-f6e147245754?q=80&w=800&auto=format&fit=crop',
    barcode: '4607001234561',
    quantity: 1,
    assembled: false,
  },
  {
    id: '3',
    name: 'Классическая Филадельфия',
    category: 'Классические',
    image: 'https://images.unsplash.com/photo-1611143669185-af224c5e3252?q=80&w=800&auto=format&fit=crop',
    barcode: '4607001234563',
    quantity: 2,
    assembled: false,
  },
  {
    id: '4',
    name: 'Запеченный с крабом',
    category: 'Запеченные',
    image: 'https://images.unsplash.com/photo-1583623025817-d180a2221d0a?q=80&w=800&auto=format&fit=crop',
    barcode: '4607001234564',
    quantity: 1,
    assembled: false,
  },
  {
    id: '5',
    name: 'Острый Тунец Маки',
    category: 'Острые',
    image: 'https://images.unsplash.com/photo-1628198622839-aee141151608?q=80&w=800&auto=format&fit=crop',
    barcode: '4607001234565',
    quantity: 1,
    assembled: false,
  },
];

// Available alternative items for quick Material Substitution
const MOCK_SUBSTITUTIONS = [
  { id: 'sub_1', name: 'Абокадо Сяке', barcode: '4607001234571' },
  { id: 'sub_2', name: 'Ролл "Черный Дракон"', barcode: '4607001234572' },
];

export default function PickingScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const theme = useTheme();

  const orderNumber = params.orderNumber || '№ 4821';

  const [items, setItems] = useState<PickerItem[]>(INITIAL_ITEMS);
  
  // Scanning state
  const [isScanOpen, setIsScanOpen] = useState(false);
  const [selectedItemForScan, setSelectedItemForScan] = useState<PickerItem | null>(null);
  const [barcodeInput, setBarcodeInput] = useState('');
  const [scanError, setScanError] = useState('');

  // Substitution state
  const [isSubOpen, setIsSubOpen] = useState(false);
  const [selectedItemForSub, setSelectedItemForSub] = useState<PickerItem | null>(null);
  const [subSelectedValue, setSubSelectedValue] = useState('');

  // Computed assembly progress
  const progress = useMemo(() => {
    if (items.length === 0) return 0;
    const completed = items.filter(i => i.assembled).length;
    return completed / items.length;
  }, [items]);

  const itemsCompleted = useMemo(() => {
    return items.filter(i => i.assembled).length;
  }, [items]);

  // Section divisions for picker lists
  const pendingItems = useMemo(() => items.filter(i => !i.assembled), [items]);
  const assembledItems = useMemo(() => items.filter(i => i.assembled), [items]);

  // Main Barcode Validation logic
  const handleValidateBarcode = (scannedBarcode: string) => {
    if (!selectedItemForScan) return;

    // Check code matches item's barcode standard
    if (scannedBarcode.trim() === selectedItemForScan.barcode) {
      // Mark as assembled and reset
      setItems(prev => 
        prev.map(i => i.id === selectedItemForScan.id ? { ...i, assembled: true } : i)
      );
      setIsScanOpen(false);
      setSelectedItemForScan(null);
      setBarcodeInput('');
      setScanError('');
    } else {
      setScanError('Штрих-код не совпадает с товаром!');
    }
  };

  // Substitution replacement execution
  const handleApplySubstitution = () => {
    if (!selectedItemForSub) return;

    if (subSelectedValue === 'delete') {
      // Remove item completely from active assembly order
      setItems(prev => prev.filter(i => i.id !== selectedItemForSub.id));
    } else {
      // Find substitution replacement
      const replacement = MOCK_SUBSTITUTIONS.find(s => s.id === subSelectedValue);
      if (replacement) {
        setItems(prev => 
          prev.map(i => 
            i.id === selectedItemForSub.id 
              ? { 
                  ...i, 
                  name: replacement.name, 
                  barcode: replacement.barcode, 
                  substituted: true, 
                  originalName: i.name,
                  assembled: true // Auto complete on substitution swap
                } 
              : i
          )
        );
      }
    }

    setIsSubOpen(false);
    setSelectedItemForSub(null);
    setSubSelectedValue('');
  };

  const handleOpenScanner = (item: PickerItem) => {
    setSelectedItemForScan(item);
    setIsScanOpen(true);
    setBarcodeInput('');
    setScanError('');
  };

  const handleOpenSub = (item: PickerItem) => {
    setSelectedItemForSub(item);
    setIsSubOpen(true);
    setSubSelectedValue('sub_1'); // Default select first
  };

  const handleFinishPicking = () => {
    // Notify or complete state triggers back to index screen
    router.replace('/');
  };

  return (
    <View style={styles.container}>
      {/* ProgressBar and stats section */}
      <View style={styles.headerProgressCard}>
        <View style={styles.progressTextRow}>
          <Text variant="titleMedium" style={styles.whiteText}>
            Сборка заказа {orderNumber}
          </Text>
          <Text variant="titleMedium" style={styles.progressCountText}>
            {itemsCompleted} из {items.length} собранно
          </Text>
        </View>
        <ProgressBar 
          progress={progress} 
          color="#10B981" 
          style={styles.progressBar} 
        />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {/* SECTION 1: Pending Items */}
        {pendingItems.length > 0 && (
          <View style={styles.sectionContainer}>
            <Text variant="titleSmall" style={styles.sectionTitle}>
              ОСТАЛОСЬ СОБРАТЬ ({pendingItems.length})
            </Text>
            {pendingItems.map((item) => (
              <Card key={item.id} style={styles.itemCard}>
                <Card.Content style={styles.cardLayout}>
                  <Image source={{ uri: item.image }} style={styles.itemImage} />
                  
                  <View style={styles.itemDetails}>
                    <Text variant="titleMedium" style={styles.itemTitle}>
                      {item.name}
                    </Text>
                    <Text variant="bodyMedium" style={styles.itemSubtitle}>
                      Категория: {item.category}
                    </Text>
                    <View style={styles.barcodeRow}>
                      <MaterialCommunityIcons name="barcode" size={16} color="#8E8E93" />
                      <Text variant="bodySmall" style={styles.barcodeText}>
                        {item.barcode}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.quantityContainer}>
                    <Text variant="headlineSmall" style={styles.quantityText}>
                      {item.quantity}
                    </Text>
                    <Text variant="bodySmall" style={styles.quantityLabel}>
                      шт
                    </Text>
                  </View>
                </Card.Content>

                <Card.Actions style={styles.cardActions}>
                  <Button 
                    mode="outlined" 
                    textColor="#EF4444" 
                    borderColor="#EF4444"
                    style={[styles.actionBtn, styles.borderDanger]}
                    labelStyle={styles.btnLabel}
                    contentStyle={styles.btnContent}
                    onPress={() => handleOpenSub(item)}
                  >
                    Товара нет
                  </Button>
                  <Button 
                    mode="contained" 
                    buttonColor="#5A6B5D"
                    textColor="#FFFFFF"
                    icon="barcode-scan"
                    style={styles.actionBtn}
                    labelStyle={styles.btnLabel}
                    contentStyle={styles.btnContent}
                    onPress={() => handleOpenScanner(item)}
                  >
                    Сканировать
                  </Button>
                </Card.Actions>
              </Card>
            ))}
          </View>
        )}

        {/* SECTION 2: Already Assembled Items */}
        {assembledItems.length > 0 && (
          <View style={styles.sectionContainer}>
            <Text variant="titleSmall" style={[styles.sectionTitle, styles.greenText]}>
              УЖЕ СОБРАНО ({assembledItems.length})
            </Text>
            {assembledItems.map((item) => (
              <Card key={item.id} style={[styles.itemCard, styles.assembledCard]}>
                <Card.Content style={styles.cardLayout}>
                  <View style={styles.imageOverlayContainer}>
                    <Image source={{ uri: item.image }} style={[styles.itemImage, styles.opacityImage]} />
                    <View style={styles.checkmarkBadge}>
                      <MaterialCommunityIcons name="check" size={14} color="#FFFFFF" />
                    </View>
                  </View>
                  
                  <View style={styles.itemDetails}>
                    <Text variant="titleMedium" style={[styles.itemTitle, styles.opacityText]}>
                      {item.name}
                    </Text>
                    {item.substituted && (
                      <Chip style={styles.subbedChip} textStyle={styles.subbedChipText}>
                        Заменено: {item.originalName}
                      </Chip>
                    )}
                    <Text variant="bodyMedium" style={[styles.itemSubtitle, styles.opacityText]}>
                      Категория: {item.category}
                    </Text>
                    <View style={styles.barcodeRow}>
                      <MaterialCommunityIcons name="barcode" size={16} color="#8E8E93" />
                      <Text variant="bodySmall" style={styles.barcodeText}>
                        {item.barcode}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.quantityContainer}>
                    <Text variant="headlineSmall" style={[styles.quantityText, styles.opacityText]}>
                      {item.quantity}
                    </Text>
                    <Text variant="bodySmall" style={[styles.quantityLabel, styles.opacityText]}>
                      шт
                    </Text>
                  </View>
                </Card.Content>
              </Card>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Floating Action Button Scanner for instant scanner access */}
      {pendingItems.length > 0 && (
        <FAB
          icon="barcode-scan"
          style={styles.fab}
          color="#000000"
          theme={{ colors: { primaryContainer: '#FFFFFF' } }}
          onPress={() => handleOpenScanner(pendingItems[0])}
        />
      )}

      {/* Bottom Completion Banner Action */}
      {pendingItems.length === 0 && (
        <View style={styles.bottomCompleteBar}>
          <Button
            mode="contained"
            buttonColor="#10B981"
            textColor="#FFFFFF"
            contentStyle={styles.completeBtnContent}
            labelStyle={styles.completeBtnLabel}
            onPress={handleFinishPicking}
          >
            Завершить сборку
          </Button>
        </View>
      )}

      {/* PORTAL 1: Barcode Scan Simulator Modal */}
      <Portal>
        <Modal
          visible={isScanOpen}
          onDismiss={() => setIsScanOpen(false)}
          contentContainerStyle={styles.modalContent}
        >
          {selectedItemForScan && (
            <View style={styles.modalWrapper}>
              <View style={styles.modalHeader}>
                <Text variant="titleLarge" style={styles.modalTitle}>
                  Сканирование штрих-кода
                </Text>
                <IconButton 
                  icon="close" 
                  iconColor="#FFFFFF" 
                  size={24} 
                  onPress={() => setIsScanOpen(false)} 
                />
              </View>

              <View style={styles.scanTargetInfo}>
                <Image source={{ uri: selectedItemForScan.image }} style={styles.modalProductImage} />
                <Text variant="titleMedium" style={styles.modalProductTitle}>
                  {selectedItemForScan.name}
                </Text>
                <Text variant="bodyMedium" style={styles.targetBarcodeText}>
                  Штрих-код товара: {selectedItemForScan.barcode}
                </Text>
              </View>

              {/* Simulated Camera Scan Box */}
              <View style={styles.cameraBoxSimulator}>
                <View style={styles.cameraFrameIndicator}>
                  <MaterialCommunityIcons name="crop-free" size={120} color="rgba(255, 255, 255, 0.4)" />
                </View>
                <View style={styles.laserRedLine} />
                <Text variant="bodySmall" style={styles.cameraHint}>
                  [Симуляция камеры сканирования]
                </Text>
                
                {/* Instant validation tap target button */}
                <Button
                  mode="contained"
                  buttonColor="#10B981"
                  textColor="#FFFFFF"
                  style={styles.quickScanBtn}
                  onPress={() => handleValidateBarcode(selectedItemForScan.barcode)}
                >
                  Имитировать успешное сканирование
                </Button>
              </View>

              <Divider style={styles.modalDivider} />

              {/* Manual Input Entry Field */}
              <View style={styles.manualEntryContainer}>
                <Text variant="bodyMedium" style={styles.manualEntryLabel}>
                  Или введите штрих-код вручную одной рукой:
                </Text>
                <TextInput
                  mode="outlined"
                  value={barcodeInput}
                  onChangeText={(val) => {
                    setBarcodeInput(val);
                    setScanError('');
                  }}
                  keyboardType="numeric"
                  placeholder="Пример: 4607001234561"
                  textColor="#FFFFFF"
                  activeOutlineColor="#FFFFFF"
                  style={styles.textInput}
                />
                {scanError !== '' && (
                  <HelperText type="error" visible={true} style={styles.errorText}>
                    {scanError}
                  </HelperText>
                )}
                
                <Button
                  mode="contained"
                  buttonColor="#5A6B5D"
                  textColor="#FFFFFF"
                  style={styles.submitManualBtn}
                  onPress={() => handleValidateBarcode(barcodeInput)}
                >
                  Подтвердить код
                </Button>
              </View>
            </View>
          )}
        </Modal>
      </Portal>

      {/* PORTAL 2: Item Substitution Modal */}
      <Portal>
        <Modal
          visible={isSubOpen}
          onDismiss={() => setIsSubOpen(false)}
          contentContainerStyle={styles.modalContent}
        >
          {selectedItemForSub && (
            <View style={styles.modalWrapper}>
              <View style={styles.modalHeader}>
                <Text variant="titleLarge" style={styles.modalTitle}>
                  Замена товара
                </Text>
                <IconButton 
                  icon="close" 
                  iconColor="#FFFFFF" 
                  size={24} 
                  onPress={() => setIsSubOpen(false)} 
                />
              </View>

              <Text variant="bodyMedium" style={styles.subHeadline}>
                Товара "{selectedItemForSub.name}" нет на полке. Выберите альтернативу:
              </Text>

              <RadioButton.Group 
                onValueChange={newValue => setSubSelectedValue(newValue)} 
                value={subSelectedValue}
              >
                {MOCK_SUBSTITUTIONS.map((sub) => (
                  <View key={sub.id} style={styles.radioRow}>
                    <RadioButton value={sub.id} color="#FFFFFF" uncheckedColor="#8E8E93" />
                    <View style={styles.radioLabelCol}>
                      <Text variant="titleMedium" style={styles.whiteText}>
                        {sub.name}
                      </Text>
                      <Text variant="bodySmall" style={styles.grayText}>
                        Код замены: {sub.barcode}
                      </Text>
                    </View>
                  </View>
                ))}

                <View style={styles.radioRow}>
                  <RadioButton value="delete" color="#EF4444" uncheckedColor="#8E8E93" />
                  <View style={styles.radioLabelCol}>
                    <Text variant="titleMedium" style={styles.dangerText}>
                      Удалить из заказа
                    </Text>
                    <Text variant="bodySmall" style={styles.grayText}>
                      Позиция будет полностью отменена
                    </Text>
                  </View>
                </View>
              </RadioButton.Group>

              <Button
                mode="contained"
                buttonColor="#5A6B5D"
                textColor="#FFFFFF"
                style={styles.applySubBtn}
                contentStyle={styles.subBtnContent}
                labelStyle={styles.subBtnLabel}
                onPress={handleApplySubstitution}
              >
                Применить изменения
              </Button>
            </View>
          )}
        </Modal>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F0F10',
  },
  scrollContainer: {
    padding: 16,
    paddingBottom: 100,
  },
  headerProgressCard: {
    backgroundColor: '#1C1C1E',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#252528',
  },
  progressTextRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  whiteText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  grayText: {
    color: '#8E8E93',
  },
  dangerText: {
    color: '#EF4444',
    fontWeight: '700',
  },
  progressCountText: {
    color: '#10B981',
    fontWeight: '700',
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#252528',
  },
  sectionContainer: {
    marginBottom: 24,
  },
  sectionTitle: {
    color: '#8E8E93',
    fontWeight: '700',
    marginBottom: 12,
    letterSpacing: 1,
  },
  greenText: {
    color: '#10B981',
  },
  itemCard: {
    backgroundColor: '#1C1C1E',
    borderRadius: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#252528',
  },
  assembledCard: {
    borderColor: 'rgba(16, 185, 129, 0.2)',
  },
  cardLayout: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 8,
  },
  itemImage: {
    width: 68,
    height: 68,
    borderRadius: 10,
    marginRight: 14,
  },
  imageOverlayContainer: {
    position: 'relative',
    marginRight: 14,
  },
  opacityImage: {
    opacity: 0.4,
  },
  checkmarkBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    backgroundColor: '#10B981',
    borderRadius: 10,
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#1C1C1E',
  },
  itemDetails: {
    flex: 1,
    justifyContent: 'center',
  },
  itemTitle: {
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  itemSubtitle: {
    color: '#8E8E93',
    fontSize: 13,
    marginBottom: 4,
  },
  opacityText: {
    opacity: 0.5,
  },
  barcodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  barcodeText: {
    color: '#8E8E93',
    marginLeft: 4,
    fontWeight: '600',
  },
  quantityContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 40,
  },
  quantityText: {
    fontWeight: '800',
    color: '#FFFFFF',
  },
  quantityLabel: {
    color: '#8E8E93',
    marginTop: -2,
  },
  cardActions: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#252528',
  },
  actionBtn: {
    flex: 1,
    borderRadius: 10,
  },
  borderDanger: {
    borderColor: '#EF4444',
  },
  btnContent: {
    height: 48, // Standard MD comfortable touch target
  },
  btnLabel: {
    fontWeight: 'bold',
    fontSize: 14,
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomCompleteBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#1C1C1E',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#252528',
  },
  completeBtnContent: {
    height: 54,
  },
  completeBtnLabel: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  modalContent: {
    backgroundColor: '#1C1C1E',
    margin: 20,
    borderRadius: 16,
    maxHeight: '90%',
  },
  modalWrapper: {
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  scanTargetInfo: {
    alignItems: 'center',
    marginBottom: 20,
  },
  modalProductImage: {
    width: 100,
    height: 100,
    borderRadius: 12,
    marginBottom: 10,
  },
  modalProductTitle: {
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 4,
  },
  targetBarcodeText: {
    color: '#8E8E93',
  },
  cameraBoxSimulator: {
    height: 200,
    backgroundColor: '#0F0F10',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#252528',
    marginBottom: 16,
  },
  cameraFrameIndicator: {
    opacity: 0.8,
  },
  laserRedLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: '#EF4444',
  },
  cameraHint: {
    position: 'absolute',
    bottom: 8,
    color: '#8E8E93',
    fontWeight: 'bold',
  },
  quickScanBtn: {
    position: 'absolute',
    borderRadius: 8,
  },
  modalDivider: {
    backgroundColor: '#252528',
    marginVertical: 12,
  },
  manualEntryContainer: {
    marginTop: 8,
  },
  manualEntryLabel: {
    color: '#FFFFFF',
    marginBottom: 8,
  },
  textInput: {
    backgroundColor: '#0F0F10',
    marginBottom: 4,
  },
  errorText: {
    color: '#EF4444',
  },
  submitManualBtn: {
    borderRadius: 10,
    marginTop: 10,
  },
  subHeadline: {
    color: '#8E8E93',
    marginBottom: 20,
  },
  radioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F0F10',
    padding: 14,
    borderRadius: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#252528',
  },
  radioLabelCol: {
    marginLeft: 12,
    flex: 1,
  },
  subbedChip: {
    backgroundColor: 'rgba(90, 107, 93, 0.3)',
    alignSelf: 'flex-start',
    marginTop: 2,
    marginBottom: 4,
    borderRadius: 6,
  },
  subbedChipText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: 'bold',
  },
  applySubBtn: {
    borderRadius: 12,
    marginTop: 20,
  },
  subBtnContent: {
    height: 52,
  },
  subBtnLabel: {
    fontSize: 16,
    fontWeight: 'bold',
  },
});
