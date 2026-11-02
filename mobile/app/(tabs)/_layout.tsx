import { Tabs } from 'expo-router';
import {
  Car,
  ClipboardCheck,
  Receipt,
  ShieldCheck,
  User,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/theme';

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, 8);
  const tabHeight = 54 + bottomInset;

  return (
    <Tabs
      screenOptions={{
        headerStyle: {
          backgroundColor: colors.surface,
        },
        headerTitleStyle: {
          color: colors.ink,
          fontWeight: '800',
          fontSize: 18,
        },
        headerShadowVisible: false,
        tabBarActiveTintColor: colors.maroon,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.borderSubtle,
          borderTopWidth: 1,
          height: tabHeight,
          paddingBottom: bottomInset,
          paddingTop: 8,
          elevation: 8,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.06,
          shadowRadius: 4,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
          marginTop: 2,
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Trips',
          headerTitle: 'FTMS Driver Portal',
          tabBarIcon: ({ color, size }) => (
            <Car color={color} size={size ?? 22} />
          ),
        }}
      />
      <Tabs.Screen
        name="inspection"
        options={{
          title: 'Inspection',
          headerTitle: 'Vehicle Inspection',
          tabBarIcon: ({ color, size }) => (
            <ClipboardCheck color={color} size={size ?? 22} />
          ),
        }}
      />
      <Tabs.Screen
        name="receipts"
        options={{
          title: 'Receipts',
          headerTitle: 'Fuel & Expenses',
          tabBarIcon: ({ color, size }) => (
            <Receipt color={color} size={size ?? 22} />
          ),
        }}
      />
      <Tabs.Screen
        name="safety"
        options={{
          title: 'Safety',
          headerTitle: 'Telemetry & Safety',
          tabBarIcon: ({ color, size }) => (
            <ShieldCheck color={color} size={size ?? 22} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          headerTitle: 'Driver Profile',
          tabBarIcon: ({ color, size }) => (
            <User color={color} size={size ?? 22} />
          ),
        }}
      />
      {/* Retain history route without duplicate bottom tab */}
      <Tabs.Screen
        name="history"
        options={{
          href: null,
          title: 'Trip History',
        }}
      />
    </Tabs>
  );
}
