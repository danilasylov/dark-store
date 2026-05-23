import React from 'react';
import { View, FlatList, StyleSheet } from 'react-native';
import { Card, Text, Button, Chip, useTheme } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';

interface MockOrder {
  id: string;
  orderNumber: string;
  itemsCount: number;
  timeLeft: string;
  status: 'pending' | 'picking' | 'completed';
  statusLabel: string;
  address: string;
}

const MOCK_ORDERS: MockOrder[] = [
  {
    id: '101',
    orderNumber: '№ 4821',
    itemsCount: 5,
    timeLeft: '12 мин осталась',
    status: 'pending',
    statusLabel: 'Ожидает сборки',
    address: 'ул. Ленина 42, кв. 15',
  },
  {
    id: '102',
    orderNumber: '№ 4822',
    itemsCount: 3,
    timeLeft: '28 мин осталась',
    status: 'pending',
    statusLabel: 'Ожидает сборки',
    address: 'пр. Мира 10, кв. 89',
  },
  {
    id: '103',
    orderNumber: '№ 4823',
    itemsCount: 8,
    timeLeft: '45 мин осталась',
    status: 'pending',
    statusLabel: 'Ожидает сборки',
    address: 'ул. Гагарина 156, кв. 4',
  },
];

export default function OrdersScreen() {
  const router = useRouter();
  const theme = useTheme();

  const renderOrderItem = ({ item }: { item: MockOrder }) => (
    <Card style={styles.card} mode="elevated">
      <Card.Content style={styles.cardContent}>
        <View style={styles.cardHeader}>
          <Text variant="titleLarge" style={styles.orderNumber}>
            {item.orderNumber}
          </Text>
          <Chip
            icon={() => <MaterialCommunityIcons name="clock-outline" size={14} color="#FF9800" />}
            style={styles.timerChip}
            textStyle={styles.timerChipText}
          >
            {item.timeLeft}
          </Chip>
        </View>

        <Text variant="bodyMedium" style={styles.addressText}>
          {item.address}
        </Text>

        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <MaterialCommunityIcons name="basket-outline" size={18} color="#8E8E93" style={styles.metaIcon} />
            <Text variant="bodyLarge" style={styles.metaText}>
              {item.itemsCount} товаров
            </Text>
          </View>
          <Chip style={styles.statusChip} textStyle={styles.statusText}>
            {item.statusLabel}
          </Chip>
        </View>
      </Card.Content>

      <Card.Actions style={styles.cardActions}>
        <Button
          mode="contained"
          buttonColor="#5A6B5D"
          textColor="#FFFFFF"
          contentStyle={styles.buttonContent}
          labelStyle={styles.buttonLabel}
          style={styles.button}
          onPress={() => router.push({
            pathname: '/picking',
            params: { orderId: item.id, orderNumber: item.orderNumber }
          })}
        >
          Взять в работу
        </Button>
      </Card.Actions>
    </Card>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <FlatList
        data={MOCK_ORDERS}
        keyExtractor={(item) => item.id}
        renderItem={renderOrderItem}
        contentContainerStyle={styles.listContainer}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <MaterialCommunityIcons name="clipboard-check-outline" size={64} color="#8E8E93" />
            <Text variant="titleMedium" style={styles.emptyText}>
              Нет активных заказов на сборку
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContainer: {
    padding: 16,
    paddingBottom: 32,
  },
  card: {
    marginBottom: 16,
    backgroundColor: '#1C1C1E',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#252528',
  },
  cardContent: {
    paddingBottom: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  orderNumber: {
    fontWeight: '800',
    color: '#FFFFFF',
  },
  timerChip: {
    backgroundColor: 'rgba(255, 152, 0, 0.15)',
    borderRadius: 8,
  },
  timerChipText: {
    color: '#FF9800',
    fontSize: 12,
    fontWeight: 'bold',
  },
  addressText: {
    color: '#8E8E93',
    marginBottom: 16,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaIcon: {
    marginRight: 6,
  },
  metaText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  statusChip: {
    backgroundColor: '#252528',
    borderRadius: 8,
  },
  statusText: {
    color: '#8E8E93',
    fontSize: 12,
    fontWeight: '600',
  },
  cardActions: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    paddingTop: 8,
  },
  button: {
    flex: 1,
    borderRadius: 12,
  },
  buttonContent: {
    height: 48, // Touch target matching MD guidelines
  },
  buttonLabel: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 120,
  },
  emptyText: {
    color: '#8E8E93',
    marginTop: 16,
    textAlign: 'center',
  },
});
