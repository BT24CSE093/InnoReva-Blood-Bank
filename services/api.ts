import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { Platform } from 'react-native';

const getAPIUrl = () => {
  // Use local machine IP for both Android and Web/iOS to ensure connectivity on physical devices
  return 'http://192.168.109.160:5000/api';
};

export const API_URL = getAPIUrl();

const api = axios.create({
  baseURL: API_URL,
  timeout: 10000,
});

api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('userToken');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      console.warn('Unauthorized access, logging out...');
      await AsyncStorage.removeItem('userToken');
      // Optional: Trigger a global broadcast or use the context to logout
    }
    return Promise.reject(error);
  }
);

export default api;
