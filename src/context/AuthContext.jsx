import { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';
import { getApiErrorMessage } from '../utils/apiError';
import { getGuestCartItemsForLogin } from '../utils/cartHelpers';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = async () => {
    try {
      const response = await api.get('/auth/me');
      setUser(response.data);
    } catch (error) {
      console.error('Failed to fetch user profile:', error);
      logout();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('accessToken');
      if (token) {
        await fetchProfile();
      } else {
        setLoading(false);
      }
    };

    initAuth();

    const handleGlobalLogout = () => {
      logout();
    };

    window.addEventListener('auth_logout', handleGlobalLogout);
    return () => {
      window.removeEventListener('auth_logout', handleGlobalLogout);
    };
  }, []);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const guestCartItems = getGuestCartItemsForLogin();
      const payload = guestCartItems?.length
        ? { email, password, guestCartItems }
        : { email, password };

      const response = await api.post('/auth/login', payload);
      const { accessToken, refreshToken, user: userData } = response.data;

      localStorage.setItem('accessToken', accessToken);
      localStorage.setItem('refreshToken', refreshToken);

      if (guestCartItems?.length) {
        localStorage.removeItem('guestCart');
      }

      if (userData) {
        setUser(userData);
        setLoading(false);
      } else {
        await fetchProfile();
      }
      return { success: true };
    } catch (error) {
      setLoading(false);
      return {
        success: false,
        message: getApiErrorMessage(error, 'Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.'),
      };
    }
  };

  const register = async (fullName, email, password) => {
    setLoading(true);
    try {
      await api.post('/auth/register', { fullName, email, password });
      setLoading(false);
      return { success: true };
    } catch (error) {
      setLoading(false);
      return {
        success: false,
        message: getApiErrorMessage(error, 'Không thể gửi mã xác minh. Email có thể đã được sử dụng.'),
      };
    }
  };

  const verifyRegistration = async (email, otp) => {
    setLoading(true);
    try {
      await api.post('/auth/register/verify', { email, otp });
      setLoading(false);
      return { success: true };
    } catch (error) {
      setLoading(false);
      return {
        success: false,
        message: getApiErrorMessage(error, 'Mã xác minh không hợp lệ hoặc đã hết hạn.'),
      };
    }
  };

  const resendRegistrationOtp = async (email) => {
    try {
      await api.post('/auth/register/resend', { email });
      return { success: true };
    } catch (error) {
      return {
        success: false,
        message: getApiErrorMessage(error, 'Không thể gửi lại mã xác minh.'),
      };
    }
  };

  const logout = async () => {
    const refreshToken = localStorage.getItem('refreshToken');
    if (refreshToken) {
      try {
        await api.post('/auth/logout', { refreshToken });
      } catch (error) {
        console.warn('Backend logout failed:', error);
      }
    }
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    setUser(null);
  };

  const updateProfile = async (profileData) => {
    try {
      const response = await api.put('/auth/me', profileData);
      setUser(response.data);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        message: getApiErrorMessage(error, 'Cập nhật thông tin thất bại.'),
      };
    }
  };

  const uploadAvatar = async (file) => {
    try {
      const formData = new FormData();
      formData.append('file', file);
      const response = await api.post('/auth/me/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setUser(response.data);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        message: getApiErrorMessage(error, 'Không thể tải ảnh đại diện. Kiểm tra Cloudinary hoặc thử lại sau.'),
      };
    }
  };

  const value = {
    user,
    loading,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'ADMIN',
    login,
    register,
    verifyRegistration,
    resendRegistrationOtp,
    logout,
    updateProfile,
    uploadAvatar,
    refetchProfile: fetchProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
