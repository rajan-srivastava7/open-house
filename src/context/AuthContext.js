'use client';

import React, { createContext, useState, useEffect, useContext } from 'react';
import { api } from '@/lib/api';
import { toast } from 'sonner';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadUserFromToken = async () => {
      const token = localStorage.getItem('authToken');
      if (token) {
        try {
          const result = await api('/api/me');
          if (!result.success) {
            throw new Error(result.message || "Failed to get user data");
          }
          setUser(result.data);
          console.log("User loaded from token:", result.data);
        } catch (error) {
          toast.error(error)
          localStorage.removeItem('authToken');
          setUser(null);
        }
      }
      setLoading(false);
    };

    loadUserFromToken();
  }, []);

  const login = (userData, token) => {
    localStorage.setItem('authToken', token);
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem('authToken');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, setUser, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  return useContext(AuthContext);
};