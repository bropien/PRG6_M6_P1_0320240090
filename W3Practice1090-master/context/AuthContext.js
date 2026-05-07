import React, { createContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const data = await AsyncStorage.getItem("userData");
        if (data) {
          setUserData(JSON.parse(data));
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    loadUser();
  }, []);

  const login = async (data) => {
    if (!data) return;
    
    // Pastikan data memiliki field yang diperlukan
    const userWithFields = {
      nimMhs: data.mhsNim,  // Untuk entity Presensi
      mhsNim: data.mhsNim,  // Untuk entity User
      nama: data.mhsName,
      mhsName: data.mhsName,
      prodi: data.prodi,
      ...data
    };
    
    setUserData(userWithFields);
    await AsyncStorage.setItem("userData", JSON.stringify(userWithFields));
  };

  const logout = async () => {
    setUserData(null);
    await AsyncStorage.removeItem("userData");
  };

  return (
    <AuthContext.Provider value={{ userData, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};