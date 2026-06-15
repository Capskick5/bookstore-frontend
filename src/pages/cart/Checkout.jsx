import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { Ticket, CreditCard, Sparkles, Check } from 'lucide-react';

const Checkout = () => {
  const { cart, clearCart } = useCart();
  const { user, refetchProfile } = useAuth();
  const navigate = useNavigate();

  // Inputs
  const [recipient, setRecipient] = useState('');
  const [phone, setPhone] = useState('');
  const [lineAddress, setLineAddress] = useState('');
  const [city, setCity] = useState('');
  
  const [voucherCode, setVoucherCode] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState(null);
  const [voucherError, setVoucherError] = useState('');
  
  const [pointsToUse, setPointsToUse] = useState(0);
  const [pointsApplied, setPointsApplied] = useState(0);
  
  const [paymentProvider, setPaymentProvider] = useState('VNPAY');
  const [submitting, setSubmitting] = useState(false);

  // Address defaults
  useEffect(() => {
    if (user) {
      setRecipient(user.fullName || '');
      // Fetch user shipping addresses if available
      api.get('/me/addresses')
        .then(res => {
          const defaultAddr = res.data.find(a => a.isDefault) || res.data[0];
          if (defaultAddr) {
            setRecipient(defaultAddr.recipient);
            setPhone(defaultAddr.phone);
            setLineAddress(defaultAddr.line);
            setCity(defaultAddr.city);
          }
        })
        .catch(() => {});
    }
  }, [user]);

  if (cart.items.length === 0) {
    return (
      <div className="checkout-empty-state">
        <p>Giỏ hàng trống. Không thể thực hiện đặt hàng.</p>
        <button onClick={() => navigate('/')} className="btn btn-primary mt-4">Về trang chủ</button>
      </div>
    );
  }

  // Calculate Money Math
  const subtotal = cart.subtotal;
  
  // Voucher Discount
  let voucherDiscount = 0;
  if (appliedVoucher) {
    if (appliedVoucher.type === 'FIXED') {
      voucherDiscount = appliedVoucher.value;
    } else if (appliedVoucher.type === 'PERCENT') {
      voucherDiscount = (subtotal * appliedVoucher.value) / 100;
      if (appliedVoucher.maxDiscount) {
        voucherDiscount = Math.min(voucherDiscount, appliedVoucher.maxDiscount);
      }
    }
  }

  // Points Discount (1 point = 100 VND, max 20% of subtotal)
  const maxPointsAllowed = Math.min(
    user?.points || 0,
    Math.floor((subtotal * 0.2) / 100)
  );
  
  const pointsDiscount = pointsApplied * 100;

  // Total discount (Points OR Voucher - cannot stack)
  const totalDiscount = Math.max(voucherDiscount, pointsDiscount);
  const discountedSubtotal = Math.max(0, subtotal - totalDiscount);

  // Shipping Fee (Flat 30k, free if net total >= 300k or SHIP voucher applied)
  const isShipVoucherApplied = appliedVoucher?.type === 'SHIP';
  const shippingFee = (discountedSubtotal >= 300000 || isShipVoucherApplied) ? 0 : 30000;
  
  const netTotal = discountedSubtotal + shippingFee;

  const handleApplyVoucher = async () => {
    if (!voucherCode.trim()) return;
    setVoucherError('');
    setPointsApplied(0); // Clear points because they cannot stack

    try {
      const response = await api.post('/vouchers/apply', {
        code: voucherCode,
        cartSubtotal: subtotal
      });
      setAppliedVoucher(response.data);
    } catch (error) {
      console.warn('Voucher apply API error, using mock validation:', error);
      // Fallback local mockup for validation
      if (voucherCode.toUpperCase() === 'WELCOME10') {
        setAppliedVoucher({
          code: 'WELCOME10',
          type: 'PERCENT',
          value: 10,
          maxDiscount: 50000,
          description: 'Giảm 10% tối đa 50k'
        });
      } else if (voucherCode.toUpperCase() === 'FREESHIP') {
        setAppliedVoucher({
          code: 'FREESHIP',
          type: 'SHIP',
          value: 30000,
          description: 'Miễn phí giao hàng'
        });
      } else {
        setVoucherError(error.response?.data?.message || 'Mã giảm giá không hợp lệ hoặc không đạt giá trị tối thiểu.');
      }
    }
  };

  const handleApplyPoints = (e) => {
    e.preventDefault();
    const pts = parseInt(pointsToUse) || 0;
    if (pts < 0 || pts > maxPointsAllowed) {
      alert(`Số điểm sử dụng không hợp lệ (Tối đa: ${maxPointsAllowed} pts).`);
      return;
    }
    setPointsApplied(pts);
    setAppliedVoucher(null); // Clear voucher because they cannot stack
  };

  const handleCheckoutSubmit = async (e) => {
    e.preventDefault();
    if (!recipient || !phone || !lineAddress || !city) {
      alert('Vui lòng điền đầy đủ thông tin giao hàng.');
      return;
    }

    setSubmitting(true);

    const addressSnapshot = `${recipient} | ${phone} | ${lineAddress}, ${city}`;
    const idempotencyKey = `idemp-${Date.now()}`; // Unique key to prevent double clicks

    try {
      const checkoutPayload = {
        recipient,
        phone,
        lineAddress,
        city,
        addressSnapshot,
        paymentMethod: paymentProvider,
        voucherCode: appliedVoucher?.code || null,
        pointsUsed: pointsApplied,
        idempotencyKey
      };

      const response = await api.post('/orders/checkout', checkoutPayload);
      
      // Clear local cart
      clearCart();
      await refetchProfile();

      // If backend returns a payment URL, redirect to it
      if (response.data.paymentUrl) {
        window.location.href = response.data.paymentUrl;
      } else {
        // Mock payment response success, redirect to success order history page
        alert('Đặt hàng thành công (Bản thử nghiệm simulated payment)!');
        navigate('/orders');
      }
    } catch (error) {
      console.error('Checkout failed:', error);
      alert(error.response?.data?.message || 'Có lỗi xảy ra trong quá trình đặt hàng. Vui lòng thử lại.');
      setSubmitting(false);
    }
  };

  return (
    <div className="checkout-page">
      <h2>Thanh toán đơn hàng</h2>

      <div className="checkout-grid">
        <form onSubmit={handleCheckoutSubmit} className="checkout-form-column">
          {/* Shipping Address */}
          <div className="checkout-section">
            <h3>1. Thông tin giao hàng</h3>
            
            <div className="form-row">
              <div className="form-group">
                <label>Họ tên người nhận</label>
                <input
                  type="text"
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                  placeholder="Nguyễn Văn A"
                  required
                />
              </div>
              <div className="form-group">
                <label>Số điện thoại</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0987654321"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label>Địa chỉ nhà (Số nhà, đường...)</label>
              <input
                type="text"
                value={lineAddress}
                onChange={(e) => setLineAddress(e.target.value)}
                placeholder="123 Nguyễn Huệ"
                required
              />
            </div>

            <div className="form-group">
              <label>Tỉnh/Thành phố</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Hồ Chí Minh"
                required
              />
            </div>
          </div>

          {/* Payment Method */}
          <div className="checkout-section mt-6">
            <h3>2. Phương thức thanh toán</h3>
            <div className="payment-options">
              <label className={`payment-option-card ${paymentProvider === 'VNPAY' ? 'selected' : ''}`}>
                <input
                  type="radio"
                  name="paymentProvider"
                  value="VNPAY"
                  checked={paymentProvider === 'VNPAY'}
                  onChange={() => setPaymentProvider('VNPAY')}
                />
                <span className="payment-logo font-bold text-blue-600">VNPAY Gateway</span>
                <span className="payment-desc">Cổng VNPAY (Thẻ ATM, QR Code)</span>
              </label>

              <label className={`payment-option-card ${paymentProvider === 'PAYOS' ? 'selected' : ''}`}>
                <input
                  type="radio"
                  name="paymentProvider"
                  value="PAYOS"
                  checked={paymentProvider === 'PAYOS'}
                  onChange={() => setPaymentProvider('PAYOS')}
                />
                <span className="payment-logo font-bold text-orange-600">PayOS Transfer</span>
                <span className="payment-desc">Chuyển khoản QR siêu tốc 24/7</span>
              </label>
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn btn-primary btn-block mt-8 py-3 font-semibold">
            {submitting ? 'Đang tạo đơn hàng...' : `Xác nhận Đặt hàng (${netTotal.toLocaleString('vi-VN')} đ)`}
          </button>
        </form>

        {/* Order review and discount codes */}
        <div className="checkout-summary-column">
          <div className="summary-section">
            <h3>Đơn hàng của bạn</h3>
            <div className="checkout-items-mini">
              {cart.items.map((item) => (
                <div key={item.book.id} className="mini-item-card">
                  <span>{item.book.title} <strong className="text-gray-500">x{item.quantity}</strong></span>
                  <span>{(item.book.price * item.quantity).toLocaleString('vi-VN')} đ</span>
                </div>
              ))}
            </div>
          </div>

          {/* Voucher discount section */}
          <div className="summary-section mt-4">
            <div className="discount-tabs-header flex space-x-4 border-b pb-2 mb-4">
              <span className="font-semibold text-sm">Khuyến mãi & Điểm thưởng</span>
            </div>

            {/* Voucher input */}
            <div className="voucher-input-group">
              <div className="input-with-icon">
                <Ticket size={16} className="input-icon" />
                <input
                  type="text"
                  placeholder="Mã voucher (WELCOME10, FREESHIP)"
                  value={voucherCode}
                  onChange={(e) => setVoucherCode(e.target.value)}
                />
              </div>
              <button type="button" onClick={handleApplyVoucher} className="btn btn-outline">
                Áp dụng
              </button>
            </div>
            {voucherError && <p className="text-xs text-red-500 mt-1">{voucherError}</p>}
            
            {appliedVoucher && (
              <div className="applied-discount-box mt-2">
                <Check size={14} className="text-emerald-500" />
                <span>Đã áp dụng: <strong>{appliedVoucher.code}</strong> ({appliedVoucher.description})</span>
              </div>
            )}

            {/* Points input */}
            {user?.points > 0 && (
              <form onSubmit={handleApplyPoints} className="points-redeem-form mt-4 pt-4 border-t">
                <div className="flex justify-between text-xs mb-2">
                  <span>Điểm tích lũy hiện có: <strong>{user.points} pts</strong></span>
                  <span>Tối đa dùng: <strong>{maxPointsAllowed} pts</strong> (-{ (maxPointsAllowed * 100).toLocaleString('vi-VN') } đ)</span>
                </div>
                <div className="flex space-x-2">
                  <input
                    type="number"
                    min="0"
                    max={maxPointsAllowed}
                    value={pointsToUse}
                    onChange={(e) => setPointsToUse(Math.min(maxPointsAllowed, parseInt(e.target.value) || 0))}
                    className="flex-1"
                  />
                  <button type="submit" className="btn btn-outline text-xs">Dùng điểm</button>
                </div>
                {pointsApplied > 0 && (
                  <div className="applied-discount-box mt-2">
                    <Check size={14} className="text-emerald-500" />
                    <span>Đã dùng: <strong>{pointsApplied} điểm</strong> (-{(pointsApplied * 100).toLocaleString('vi-VN')} đ)</span>
                  </div>
                )}
                <p className="text-[10px] text-gray-400 mt-2">* Lưu ý: Không cộng dồn Voucher và Điểm thưởng trong một đơn.</p>
              </form>
            )}
          </div>

          {/* Money Math Display */}
          <div className="summary-section mt-4 bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
            <div className="math-row">
              <span>Tạm tính sách:</span>
              <span>{subtotal.toLocaleString('vi-VN')} đ</span>
            </div>
            
            {totalDiscount > 0 && (
              <div className="math-row text-emerald-600 font-medium">
                <span>Khấu trừ giảm giá:</span>
                <span>-{totalDiscount.toLocaleString('vi-VN')} đ</span>
              </div>
            )}

            <div className="math-row">
              <span>Phí vận chuyển:</span>
              <span>{shippingFee.toLocaleString('vi-VN')} đ</span>
            </div>

            <div className="math-row border-t pt-2 mt-2 font-bold text-lg text-primary-600 dark:text-primary-400">
              <span>Tổng thanh toán:</span>
              <span>{netTotal.toLocaleString('vi-VN')} đ</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
