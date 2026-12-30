import { Platform } from 'react-native';

// Ưu tiên biến môi trường EXPO_PUBLIC_API_URL khi chạy dev hoặc build APK qua EAS.
// - Android Emulator local dùng 10.0.2.2:3000
// - Thiết bị thật Expo Go nên đặt EXPO_PUBLIC_API_URL=http://<IP_LAN>:3000 trong mobile/.env
const fallbackLocal =
  Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';

export const API_BASE_URL = (process.env.EXPO_PUBLIC_API_URL || fallbackLocal).replace(
  /\/+$/,
  ''
);

export const REQUEST_TIMEOUT_MS = 25000;
