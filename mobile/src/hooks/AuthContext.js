import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { deleteToken, getToken, saveToken } from '../storage/authStorage';
import { setUnauthorizedHandler } from '../services/api';
import { getMeApi, loginApi } from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [bootstrapping, setBootstrapping] = useState(true);

  const logout = useCallback(async () => {
    // CHỈ xóa token đăng nhập ở SecureStore.
    // GIỮ NGUYÊN AsyncStorage drafts & favorites tách riêng theo từng userId!
    await deleteToken();
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const token = await getToken();
        if (!token) return;
        const me = await getMeApi();
        if (active) setUser(me);
      } catch (err) {
        // Nếu lỗi 401 token hết hạn thì interceptor đã xóa token;
        // nếu mất mạng khi khởi động thì vẫn đưa về Login an toàn mà không crash.
        if (err?.status === 401) {
          await deleteToken();
        }
        if (active) setUser(null);
      } finally {
        if (active) setBootstrapping(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email, password) => {
    const data = await loginApi(email.trim().toLowerCase(), password);
    await saveToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const refreshProfile = useCallback(async () => {
    const me = await getMeApi();
    setUser(me);
    return me;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        bootstrapping,
        login,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
