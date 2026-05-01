import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { User, UserRole, BloodRequest, BloodInventory } from './data';
import api from '../services/api';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface AppContextType {
  user: User | null;
  isLoggedIn: boolean;
  activeRole: UserRole;
  requests: BloodRequest[];
  donors: User[];
  inventory: BloodInventory[];
  loading: Record<string, boolean>;
  refreshing: boolean;
  
  login: (email: string, password: string) => Promise<{ success: boolean; message?: string }>;
  register: (data: any) => Promise<{ success: boolean; message?: string }>;
  logout: () => void;
  setRole: (role: UserRole) => void;
  updateAvailability: (val: boolean) => void;
  fetchHomeData: () => Promise<void>;
  fetchDonors: (params?: any) => Promise<void>;
  fetchRequests: () => Promise<void>;
  setRequests: React.Dispatch<React.SetStateAction<BloodRequest[]>>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [activeRole, setActiveRole] = useState<UserRole>('donor');
  
  const [requests, setRequests] = useState<BloodRequest[]>([]);
  const [donors, setDonors] = useState<User[]>([]);
  const [inventory, setInventory] = useState<BloodInventory[]>([]);
  
  const [loading, setLoading] = useState<Record<string, boolean>>({});
  const [refreshing, setRefreshing] = useState(false);

  const setLoad = (key: string, val: boolean) => setLoading(prev => ({ ...prev, [key]: val }));

  useEffect(() => {
    const initApp = async () => {
      const token = await AsyncStorage.getItem('userToken');
      if (token) {
        try {
          const res = await api.get('/users/me');
          const u = res.data;
          u.id = u._id;
          setUser(u);
          setActiveRole(u.role);
          setIsLoggedIn(true);
          // Initial data fetch
          fetchHomeData();
          fetchDonors();
        } catch (err) {
          console.error("Session init failed", err);
          await AsyncStorage.removeItem('userToken');
        }
      }
    };
    initApp();
  }, []);

  const fetchHomeData = async () => {
    setRefreshing(true);
    try {
      const [reqs, invs] = await Promise.all([
        api.get('/requests'),
        api.get('/inventory')
      ]);
      setRequests(reqs.data.map((r: any) => ({ ...r, id: r._id })));
      setInventory(invs.data);
    } catch (err) {
      console.error('Home data fetch error', err);
    } finally {
      setRefreshing(false);
    }
  };

  const fetchDonors = async (params = {}) => {
    setLoad('donors', true);
    try {
      const res = await api.get('/users/search', { params });
      setDonors(res.data.map((d: any) => ({ ...d, id: d._id })));
    } catch (err) {
      console.error('Donors fetch error', err);
    } finally {
      setLoad('donors', false);
    }
  };

  const fetchRequests = async () => {
    setLoad('requests', true);
    try {
      const res = await api.get('/requests');
      setRequests(res.data.map((r: any) => ({ ...r, id: r._id })));
    } catch (err) {
      console.error('Requests fetch error', err);
    } finally {
      setLoad('requests', false);
    }
  };

  const login = async (email: string, pw: string) => {
    try {
      const res = await api.post('/auth/login', { email, password: pw });
      await AsyncStorage.setItem('userToken', res.data.token);
      const u = res.data.user;
      u.id = u._id;
      setUser(u);
      setActiveRole(u.role);
      setIsLoggedIn(true);
      fetchHomeData();
      fetchDonors();
      return { success: true };
    } catch (err: any) {
      const message = err.response?.data?.message || 'Login failed. Please check credentials.';
      return { success: false, message };
    }
  };

  const register = async (data: any) => {
    try {
      const res = await api.post('/auth/register', data);
      await AsyncStorage.setItem('userToken', res.data.token);
      const u = res.data.user;
      u.id = u._id;
      setUser(u);
      setActiveRole(u.role);
      setIsLoggedIn(true);
      fetchHomeData();
      fetchDonors();
      return { success: true };
    } catch (err: any) {
      const message = err.response?.data?.message || 'Registration failed.';
      return { success: false, message };
    }
  };

  const logout = async () => {
    try {
      await AsyncStorage.removeItem('userToken');
    } catch (e) {}
    setUser(null);
    setIsLoggedIn(false);
  };

  const setRole = (role: UserRole) => setActiveRole(role);

  const updateAvailability = async (val: boolean) => {
    if (user) {
      try {
        await api.put('/users/me', { isAvailable: val });
        setUser({ ...user, isAvailable: val });
      } catch(err) {
        console.error('Failed to update availability', err);
      }
    }
  };

  return (
    <AppContext.Provider value={{ 
      user, isLoggedIn, activeRole, requests, donors, inventory, loading, refreshing,
      login, register, logout, setRole, updateAvailability, fetchHomeData, fetchDonors, fetchRequests, setRequests
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
};
