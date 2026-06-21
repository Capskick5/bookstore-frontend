import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';
import { getApiErrorMessage } from '../utils/apiError';
import {
  emptyCart,
  getGuestCartItemsForLogin,
  normalizeCartResponse,
  recalculateGuestCartFromItems,
} from '../utils/cartHelpers';

const CartContext = createContext(null);

const recalculateGuestCart = (items) => {
  const cart = recalculateGuestCartFromItems(items);
  localStorage.setItem('guestCart', JSON.stringify(cart));
  return cart;
};

export const CartProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [cart, setCart] = useState(emptyCart());
  const [loading, setLoading] = useState(false);

  const loadCart = useCallback(async () => {
    setLoading(true);
    if (isAuthenticated) {
      try {
        const guestItems = getGuestCartItemsForLogin();
        if (guestItems?.length) {
          for (const item of guestItems) {
            await api.post('/cart/items', { bookId: item.bookId, quantity: item.quantity });
          }
          localStorage.removeItem('guestCart');
        }

        const response = await api.get('/cart');
        const normalized = normalizeCartResponse(response.data);
        setCart(normalized);
        return normalized;
      } catch (error) {
        console.error('Failed to fetch user cart:', error);
        const empty = emptyCart();
        setCart(empty);
        return empty;
      } finally {
        setLoading(false);
      }
    }

    const guestCartData = localStorage.getItem('guestCart');
    if (guestCartData) {
      try {
        const normalized = normalizeCartResponse(JSON.parse(guestCartData));
        setCart(normalized);
        return normalized;
      } catch {
        localStorage.removeItem('guestCart');
      }
    }

    const empty = emptyCart();
    setCart(empty);
    setLoading(false);
    return empty;
  }, [isAuthenticated]);

  useEffect(() => {
    loadCart();
  }, [loadCart]);

  useEffect(() => {
    const handlePageShow = (event) => {
      if (event.persisted && isAuthenticated) {
        loadCart();
      }
    };

    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, [isAuthenticated, loadCart]);

  const addToCart = async (book, quantity = 1) => {
    setLoading(true);
    if (isAuthenticated) {
      try {
        const response = await api.post('/cart/items', { bookId: book.id, quantity });
        setCart(normalizeCartResponse(response.data));
        return { success: true };
      } catch (error) {
        return {
          success: false,
          message: getApiErrorMessage(error, 'Không thể thêm sản phẩm vào giỏ hàng.'),
        };
      } finally {
        setLoading(false);
      }
    }

    const items = [...cart.items];
    const existingItemIndex = items.findIndex((item) => item.bookId === book.id);

    if (existingItemIndex > -1) {
      const newQty = items[existingItemIndex].quantity + quantity;
      if (newQty > book.stock) {
        setLoading(false);
        return { success: false, message: `Số lượng vượt quá tồn kho của sách (${book.stock} cuốn).` };
      }
      items[existingItemIndex] = {
        ...items[existingItemIndex],
        quantity: newQty,
        lineTotal: items[existingItemIndex].unitPrice * newQty,
      };
    } else {
      if (quantity > book.stock) {
        setLoading(false);
        return { success: false, message: `Số lượng vượt quá tồn kho của sách (${book.stock} cuốn).` };
      }
      items.push({
        bookId: book.id,
        title: book.title,
        author: book.author,
        unitPrice: book.price,
        quantity,
        lineTotal: book.price * quantity,
        active: true,
        book,
      });
    }

    setCart(recalculateGuestCart(items));
    setLoading(false);
    return { success: true };
  };

  const updateQuantity = async (bookId, quantity) => {
    setLoading(true);
    if (isAuthenticated) {
      try {
        const response = await api.put(`/cart/items/${bookId}`, { bookId, quantity });
        setCart(normalizeCartResponse(response.data));
        return { success: true };
      } catch (error) {
        return {
          success: false,
          message: getApiErrorMessage(error, 'Không thể cập nhật số lượng.'),
        };
      } finally {
        setLoading(false);
      }
    }

    const items = cart.items.map((item) => {
      if (item.bookId === bookId) {
        return {
          ...item,
          quantity,
          lineTotal: item.unitPrice * quantity,
        };
      }
      return item;
    });
    setCart(recalculateGuestCart(items));
    setLoading(false);
    return { success: true };
  };

  const removeFromCart = async (bookId) => {
    setLoading(true);
    if (isAuthenticated) {
      try {
        const response = await api.delete(`/cart/items/${bookId}`);
        setCart(normalizeCartResponse(response.data));
        return { success: true };
      } catch (error) {
        return {
          success: false,
          message: getApiErrorMessage(error, 'Không thể xóa sản phẩm khỏi giỏ hàng.'),
        };
      } finally {
        setLoading(false);
      }
    }

    const items = cart.items.filter((item) => item.bookId !== bookId);
    setCart(recalculateGuestCart(items));
    setLoading(false);
    return { success: true };
  };

  const clearCart = () => {
    if (isAuthenticated) {
      setCart(emptyCart());
    } else {
      localStorage.removeItem('guestCart');
      setCart(emptyCart());
    }
  };

  const value = {
    cart,
    loading,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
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
