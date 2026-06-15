import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [cart, setCart] = useState({ items: [], subtotal: 0 });
  const [loading, setLoading] = useState(false);

  // Load cart on authentication state change
  useEffect(() => {
    loadCart();
  }, [isAuthenticated]);

  const loadCart = async () => {
    setLoading(true);
    if (isAuthenticated) {
      try {
        const response = await api.get('/cart');
        setCart(response.data);
      } catch (error) {
        console.error('Failed to fetch user cart:', error);
      } finally {
        setLoading(false);
      }
    } else {
      // Load guest cart from localStorage
      const guestCartData = localStorage.getItem('guestCart');
      if (guestCartData) {
        try {
          const parsed = JSON.parse(guestCartData);
          setCart(parsed);
        } catch (e) {
          localStorage.removeItem('guestCart');
          setCart({ items: [], subtotal: 0 });
        }
      } else {
        setCart({ items: [], subtotal: 0 });
      }
      setLoading(false);
    }
  };

  // Merge guest cart to user cart after successful login
  const mergeCartOnLogin = async () => {
    const guestCartData = localStorage.getItem('guestCart');
    if (!guestCartData) return;

    try {
      const parsed = JSON.parse(guestCartData);
      if (parsed.items && parsed.items.length > 0) {
        // Prepare items for backend merge
        const itemsToMerge = parsed.items.map(item => ({
          bookId: item.book.id,
          quantity: item.quantity
        }));

        // Call merge endpoint
        const response = await api.post('/cart/merge', { items: itemsToMerge });
        setCart(response.data);
      }
      // Clear guest cart after successful merge
      localStorage.removeItem('guestCart');
    } catch (error) {
      console.error('Failed to merge guest cart on login:', error);
      // Fallback: load whatever cart the user has on the backend
      loadCart();
    }
  };

  // Helper to update guest cart subtotal locally
  const recalculateGuestCart = (items) => {
    const subtotal = items.reduce((sum, item) => sum + (item.book.price * item.quantity), 0);
    const newCart = { items, subtotal };
    setCart(newCart);
    localStorage.setItem('guestCart', JSON.stringify(newCart));
  };

  const addToCart = async (book, quantity = 1) => {
    setLoading(true);
    if (isAuthenticated) {
      try {
        const response = await api.post('/cart/items', { bookId: book.id, quantity });
        setCart(response.data);
        return { success: true };
      } catch (error) {
        return {
          success: false,
          message: error.response?.data?.message || 'Không thể thêm sản phẩm vào giỏ hàng.',
        };
      } finally {
        setLoading(false);
      }
    } else {
      // Guest logic
      const items = [...cart.items];
      const existingItemIndex = items.findIndex(item => item.book.id === book.id);

      if (existingItemIndex > -1) {
        const newQty = items[existingItemIndex].quantity + quantity;
        if (newQty > book.stock) {
          setLoading(false);
          return { success: false, message: `Số lượng vượt quá tồn kho của sách (${book.stock} cuốn).` };
        }
        items[existingItemIndex].quantity = newQty;
      } else {
        if (quantity > book.stock) {
          setLoading(false);
          return { success: false, message: `Số lượng vượt quá tồn kho của sách (${book.stock} cuốn).` };
        }
        items.push({ book, quantity });
      }

      recalculateGuestCart(items);
      setLoading(false);
      return { success: true };
    }
  };

  const updateQuantity = async (itemId, quantity, bookId) => {
    setLoading(true);
    if (isAuthenticated) {
      try {
        const response = await api.put(`/cart/items/${itemId}`, { quantity });
        setCart(response.data);
        return { success: true };
      } catch (error) {
        return {
          success: false,
          message: error.response?.data?.message || 'Không thể cập nhật số lượng.',
        };
      } finally {
        setLoading(false);
      }
    } else {
      // Guest logic: itemId represents bookId in guest context
      const items = cart.items.map(item => {
        if (item.book.id === itemId) {
          return { ...item, quantity };
        }
        return item;
      });
      recalculateGuestCart(items);
      setLoading(false);
      return { success: true };
    }
  };

  const removeFromCart = async (itemId, bookId) => {
    setLoading(true);
    if (isAuthenticated) {
      try {
        const response = await api.delete(`/cart/items/${itemId}`);
        setCart(response.data);
        return { success: true };
      } catch (error) {
        return {
          success: false,
          message: error.response?.data?.message || 'Không thể xóa sản phẩm khỏi giỏ hàng.',
        };
      } finally {
        setLoading(false);
      }
    } else {
      // Guest logic: itemId represents bookId in guest context
      const items = cart.items.filter(item => item.book.id !== itemId);
      recalculateGuestCart(items);
      setLoading(false);
      return { success: true };
    }
  };

  const clearCart = () => {
    if (isAuthenticated) {
      // Assuming backend has clear cart or we can load empty cart
      setCart({ items: [], subtotal: 0 });
    } else {
      localStorage.removeItem('guestCart');
      setCart({ items: [], subtotal: 0 });
    }
  };

  const value = {
    cart,
    loading,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    mergeCartOnLogin,
    refetchCart: loadCart,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
