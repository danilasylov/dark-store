import React from 'react';
import Feather from '@expo/vector-icons/Feather';
import { Tabs } from 'expo-router';
import { Platform, View, Text } from 'react-native';

import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { useCartStore } from '@/store/cartStore';

function TabBarIcon(props: {
  name: React.ComponentProps<typeof Feather>['name'];
  color: string;
}) {
  return <Feather size={22} style={{ marginBottom: 0 }} {...props} />;
}

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const totalItems = useCartStore((state) => state.getTotalItems());

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors[colorScheme ?? 'light'].primary,
        tabBarInactiveTintColor: Colors[colorScheme ?? 'light'].tabIconDefault,
        headerShown: true,
        tabBarStyle: {
          borderTopWidth: 1,
          borderTopColor: Colors[colorScheme ?? 'light'].border,
          backgroundColor: Colors[colorScheme ?? 'light'].cardBackground,
          height: Platform.OS === 'ios' ? 88 : 68, // Spacious bottom tab bar height
          paddingBottom: Platform.OS === 'ios' ? 24 : 12, // Perfect bottom padding for vertical centering
          paddingTop: Platform.OS === 'ios' ? 12 : 8, // Balanced top padding
          elevation: 0,
          shadowOpacity: 0,
        },
        headerStyle: {
          backgroundColor: Colors[colorScheme ?? 'light'].cardBackground,
          borderBottomWidth: 1,
          borderBottomColor: Colors[colorScheme ?? 'light'].border,
          shadowOpacity: 0,
          elevation: 0,
          height: Platform.OS === 'ios' ? 96 : 64, // Modern spacious native header height
        },
        headerTitleStyle: {
          fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
          fontWeight: '700',
          fontSize: 16, // Beautiful clean font size
          color: Colors[colorScheme ?? 'light'].text,
        },
        tabBarLabelStyle: {
          fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
          fontSize: 11,
          fontWeight: '600',
        }
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Меню',
          tabBarIcon: ({ color }) => <TabBarIcon name="menu" color={color} />,
        }}
      />
      <Tabs.Screen
        name="cart"
        options={{
          title: 'Корзина',
          tabBarIcon: ({ color }) => (
            <View>
              <TabBarIcon name="shopping-bag" color={color} />
              {totalItems > 0 && (
                <View
                  style={{
                    position: 'absolute',
                    right: -6,
                    top: -4,
                    backgroundColor: Colors[colorScheme ?? 'light'].primary,
                    borderRadius: 10,
                    minWidth: 16,
                    height: 16,
                    justifyContent: 'center',
                    alignItems: 'center',
                    paddingHorizontal: 4,
                  }}>
                  <Text style={{ color: Colors[colorScheme ?? 'light'].cardBackground, fontSize: 10, fontWeight: 'bold' }}>
                    {totalItems}
                  </Text>
                </View>
              )}
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Профиль',
          tabBarIcon: ({ color }) => <TabBarIcon name="user" color={color} />,
        }}
      />
    </Tabs>
  );
}
