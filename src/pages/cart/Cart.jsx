import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { Trash2, ShoppingBag, ArrowRight } from 'lucide-react';

const Cart = () => {
  const { cart, updateQuantity, removeFromCart, loading } = useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const handleQuantityChange = async (item, newQty) => {
    if (newQty < 1) return;
    
    // For guest cart, itemId is bookId. For member cart, it is cartItem.id
    const itemId = isAuthenticated ? item.id : item.book.id;
    const res = await updateQuantity(itemId, newQty, item.book.id);
    if (!res.success) {
      alert(res.message);
    }
  };

  const handleRemoveItem = async (item) => {
    const itemId = isAuthenticated ? item.id : item.book.id;
    const res = await removeFromCart(itemId, item.book.id);
    if (!res.success) {
      alert(res.message);
    }
  };

  const handleCheckout = () => {
    if (!isAuthenticated) {
      // Prompt user to log in before checking out
      alert('Vui lòng đăng nhập để thực hiện thanh toán.');
      navigate('/login');
    } else {
      navigate('/checkout');
    }
  };

  return (
    <div className="cart-page">
      <h2>Giỏ hàng của bạn</h2>

      {cart.items.length === 0 ? (
        <div className="empty-cart-state">
          <ShoppingBag size={64} className="text-gray-300 dark:text-gray-600 mb-4" />
          <h3>Giỏ hàng trống</h3>
          <p>Bạn chưa thêm sản phẩm nào vào giỏ hàng.</p>
          <Link to="/" className="btn btn-primary mt-4">Tiếp tục mua sắm</Link>
        </div>
      ) : (
        <div className="cart-container">
          <div className="cart-items-list">
            {cart.items.map((item) => (
              <div key={item.id || item.book.id} className="cart-item-card">
                <img
                  src={item.book.coverUrl || 'https://via.placeholder.com/100x150?text=No+Cover'}
                  alt={item.book.title}
                  className="cart-item-cover"
                />
                
                <div className="cart-item-details">
                  <h4 className="cart-item-title">{item.book.title}</h4>
                  <p className="cart-item-author">Tác giả: {item.book.author}</p>
                  <p className="cart-item-price">{item.book.price.toLocaleString('vi-VN')} đ</p>
                </div>

                <div className="cart-item-actions">
                  <div className="quantity-selector">
                    <button
                      onClick={() => handleQuantityChange(item, item.quantity - 1)}
                      disabled={loading || item.quantity <= 1}
                      className="qty-btn"
                    >
                      -
                    </button>
                    <span className="qty-value">{item.quantity}</span>
                    <button
                      onClick={() => handleQuantityChange(item, item.quantity + 1)}
                      disabled={loading}
                      className="qty-btn"
                    >
                      +
                    </button>
                  </div>

                  <button
                    onClick={() => handleRemoveItem(item)}
                    disabled={loading}
                    className="delete-item-btn"
                    title="Xóa khỏi giỏ"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="cart-summary-card">
            <h3>Tóm tắt đơn hàng</h3>
            
            <div className="summary-row">
              <span>Tạm tính ({cart.items.reduce((s, i) => s + i.quantity, 0)} sản phẩm)</span>
              <span className="font-semibold">{cart.subtotal.toLocaleString('vi-VN')} đ</span>
            </div>

            <div className="summary-info-box">
              <p>• Phí giao hàng: 30.000 đ (Miễn phí cho đơn hàng thanh toán thực tế từ 300.000 đ trở lên)</p>
            </div>

            <button
              onClick={handleCheckout}
              disabled={loading}
              className="btn btn-primary btn-block checkout-btn mt-6"
            >
              <span>Tiến hành đặt hàng</span>
              <ArrowRight size={18} />
            </button>

            <Link to="/" className="continue-shopping-link">
              Quay lại cửa hàng
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default Cart;
