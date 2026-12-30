import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../hooks/AuthContext';
import LoadingView from '../components/LoadingView';
import LoginScreen from '../screens/LoginScreen';
import AdminRestrictedScreen from '../screens/AdminRestrictedScreen';
import ContractListScreen from '../screens/ContractListScreen';
import ContractDetailScreen from '../screens/ContractDetailScreen';
import ContractFormScreen from '../screens/ContractFormScreen';
import MyRequestsScreen from '../screens/MyRequestsScreen';
import RequestFormScreen from '../screens/RequestFormScreen';
import FavoritesScreen from '../screens/FavoritesScreen';
import ProfileScreen from '../screens/ProfileScreen';
import { COLORS } from '../theme/tokens';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: COLORS.surface },
        headerTitleStyle: { fontWeight: '800', color: COLORS.text },
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: {
          borderTopColor: COLORS.border,
          backgroundColor: COLORS.surface,
          height: 60,
          paddingBottom: 6,
        },
        tabBarIcon: ({ color, size, focused }) => {
          const icons = {
            ContractsTab: focused ? 'document-text' : 'document-text-outline',
            RequestsTab: focused ? 'paper-plane' : 'paper-plane-outline',
            FavoritesTab: focused ? 'bookmark' : 'bookmark-outline',
            ProfileTab: focused ? 'person' : 'person-outline',
          };
          return <Ionicons name={icons[route.name] || 'ellipse'} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="ContractsTab"
        component={ContractListScreen}
        options={{ title: 'Hợp đồng', tabBarLabel: 'Hợp đồng' }}
      />
      <Tab.Screen
        name="RequestsTab"
        component={MyRequestsScreen}
        options={{ title: 'Yêu cầu & Đề nghị', tabBarLabel: 'Yêu cầu' }}
      />
      <Tab.Screen
        name="FavoritesTab"
        component={FavoritesScreen}
        options={{ title: 'Đang theo dõi', tabBarLabel: 'Theo dõi' }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileScreen}
        options={{ title: 'Tài khoản', tabBarLabel: 'Cá nhân' }}
      />
    </Tab.Navigator>
  );
}

export default function RootNavigator() {
  const { user, bootstrapping } = useAuth();

  if (bootstrapping) {
    return <LoadingView message="Đang kiểm tra phiên đăng nhập..." />;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: COLORS.surface },
          headerTitleStyle: { fontWeight: '700', color: COLORS.text },
          headerTintColor: COLORS.primary,
        }}
      >
        {!user ? (
          <Stack.Screen
            name="Login"
            component={LoginScreen}
            options={{ headerShown: false }}
          />
        ) : user.role === 'ADMIN' ? (
          <Stack.Screen
            name="AdminRestricted"
            component={AdminRestrictedScreen}
            options={{ headerShown: false }}
          />
        ) : (
          <>
            <Stack.Screen
              name="MainTabs"
              component={MainTabs}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="ContractDetail"
              component={ContractDetailScreen}
              options={{ title: 'Chi tiết hợp đồng' }}
            />
            <Stack.Screen
              name="ContractForm"
              component={ContractFormScreen}
              options={{ title: 'Soạn hợp đồng (DRAFT)' }}
            />
            <Stack.Screen
              name="RequestForm"
              component={RequestFormScreen}
              options={{ title: 'Gửi yêu cầu thay đổi' }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
