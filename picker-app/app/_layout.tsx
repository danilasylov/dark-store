import React from 'react';
import { PaperProvider } from 'react-native-paper';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { pickerTheme } from '../constants/theme';
import { useColorScheme } from 'react-native';

export default function RootLayout() {
  const scheme = useColorScheme();

  return (
    <PaperProvider theme={pickerTheme}>
      <StatusBar style="light" backgroundColor="#0F0F10" />
      <Stack
        screenOptions={{
          headerStyle: {
            backgroundColor: '#0F0F10',
          },
          headerTintColor: '#FFFFFF',
          headerTitleStyle: {
            fontWeight: 'bold',
          },
          contentStyle: {
            backgroundColor: '#0F0F10',
          },
        }}
      >
        <Stack.Screen 
          name="index" 
          options={{ 
            title: 'Заказы на сборку',
            headerTitleAlign: 'center',
          }} 
        />
        <Stack.Screen 
          name="picking" 
          options={{ 
            title: 'Сборка заказа',
            headerTitleAlign: 'center',
            headerBackTitleVisible: false,
          }} 
        />
      </Stack>
    </PaperProvider>
  );
}
