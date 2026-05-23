import React from 'react';
import { StyleSheet, ScrollView, Pressable } from 'react-native';
import { Text, View } from '@/components/Themed';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import FontAwesome from '@expo/vector-icons/FontAwesome';

export default function ProfileScreen() {
  const theme = useColorScheme() ?? 'light';
  const customTheme = Colors[theme];

  const menuItems = [
    { icon: 'history', title: 'История заказов' },
    { icon: 'map-marker', title: 'Мои адреса' },
    { icon: 'credit-card', title: 'Способы оплаты' },
    { icon: 'heart-o', title: 'Избранное' },
    { icon: 'headphones', title: 'Служба поддержки' },
    { icon: 'gear', title: 'Настройки' },
  ];

  return (
    <ScrollView style={[styles.container, { backgroundColor: customTheme.background }]}>
      <View style={[styles.header, { backgroundColor: customTheme.cardBackground }]}>
        <View style={[styles.avatar, { backgroundColor: customTheme.background }]}>
          <FontAwesome name="user" size={32} color={customTheme.tint} />
        </View>
        <View style={styles.userInfo}>
          <Text style={styles.name}>Иван Иванов</Text>
          <Text style={styles.phone}>+7 999 123-45-67</Text>
        </View>
      </View>

      <View style={[styles.menu, { backgroundColor: customTheme.cardBackground }]}>
        {menuItems.map((item, index) => (
          <Pressable 
            key={index}
            style={({ pressed }) => [
               styles.menuItem, 
               { 
                 borderBottomColor: customTheme.border,
                 borderBottomWidth: index === menuItems.length - 1 ? 0 : StyleSheet.hairlineWidth,
                 opacity: pressed ? 0.7 : 1
               }
            ]}>
            <View style={styles.menuItemLeft}>
              <FontAwesome name={item.icon as any} size={20} color={customTheme.text} style={styles.menuIcon} />
              <Text style={styles.menuItemTitle}>{item.title}</Text>
            </View>
            <FontAwesome name="chevron-right" size={14} color="#8E8E93" />
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16, // Sleeker padding
    marginBottom: 12, // Reduced margin
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  userInfo: {
    backgroundColor: 'transparent',
  },
  name: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  phone: {
    fontSize: 14,
    color: '#8E8E93',
  },
  menu: {
    borderRadius: 16,
    marginHorizontal: 16,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: 'transparent',
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  menuIcon: {
    width: 28,
  },
  menuItemTitle: {
    fontSize: 16,
  },
});
