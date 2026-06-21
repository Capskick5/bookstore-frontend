import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { getApiErrorMessage } from '../../utils/apiError';
import { shouldOpenPaymentInNewTab, triggerMockPayment } from '../../utils/orderHelpers';
import { Ticket, Check, MapPin } from 'lucide-react';

const Checkout = () => {
  const { cart, refetchCart, loading: cartLoading } = useCart();
  const { user, refetchProfile } = useAuth();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [addressError, setAddressError] = useState('');

  const [voucherCode, setVoucherCode] = useState('');
  const [appliedVoucherCode, setAppliedVoucherCode] = useState('');
  const [voucherPreview, setVoucherPreview] = useState(null);
  const [voucherError, setVoucherError] = useState('');
  const [applyingVoucher, setApplyingVoucher] = useState(false);
  const [pointsToUse, setPointsToUse] = useState(0);
  const [pointsApplied, setPointsApplied] = useState(0);

  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');

  useEffect(() => {
    refetchCart();
  }, [refetchCart]);

  useEffect(() => {
    fetchAddresses();
  }, []);

  const fetchAddresses = async () => {
    setLoadingAddresses(true);
    setAddressError('');
    try {
      const res = await api.get('/auth/me/addresses');
      const list = res.data || [];
      setAddresses(list);
      const defaultAddress = list.find((address) => address.isDefault) || list[0];
      setSelectedAddressId(defaultAddress?.id ?? null);
      if (!list.length) {
        setAddressError('Bạn chưa có địa chỉ giao hàng. Vui lòng thêm địa chỉ trong trang Hồ sơ.');
      }
    } catch (error) {
      setAddressError(getApiErrorMessage(error, 'Không thể tải danh sách địa chỉ.'));
    } finally {
      setLoadingAddresses(false);
    }
  };

  if (cartLoading) {
    return (
      <div className="checkout-empty-state">
        <div className="spinner"></div>
        <p>Đang đồng bộ giỏ hàng...</p>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="checkout-empty-state">
        <p>Giỏ hàng trống. Không thể thực hiện đặt hàng.</p>
        <button onClick={() => navigate('/')} className="btn btn-primary mt-4">
          Về trang chủ
        </button>
      </div>
    );
  }

  const subtotal = cart.subtotal;
  const maxPointsAllowed = Math.min(user?.points || 0, Math.floor((subtotal * 0.2) / 100));
  const pointsDiscount = pointsApplied * 100;
  const shippingFee = voucherPreview
    ? voucherPreview.estimatedShippingFee
    : subtotal - pointsDiscount >= 300000
      ? 0
      : 30000;
  const voucherDiscount = voucherPreview?.discount || 0;
  const estimatedTotal = voucherPreview
    ? voucherPreview.estimatedTotal
    : Math.max(0, subtotal - pointsDiscount) + shippingFee;

  const handleApplyVoucher = async () => {
    const code = voucherCode.trim().toUpperCase();
    if (!code) return;
    setApplyingVoucher(true);
    setVoucherError('');
    try {
      const res = await api.post('/vouchers/apply', {
        code,
        cartSubtotal: subtotal,
      });
      setAppliedVoucherCode(res.data.code);
      setVoucherPreview(res.data);
      setPointsApplied(0);
      setPointsToUse(0);
    } catch (error) {
      setAppliedVoucherCode('');
      setVoucherPreview(null);
      setVoucherError(getApiErrorMessage(error, 'Không thể áp dụng voucher.'));
    } finally {
      setApplyingVoucher(false);
    }
  };

  const handleApplyPoints = (e) => {
    e.preventDefault();
    const pts = parseInt(pointsToUse, 10) || 0;
    if (pts < 0 || pts > maxPointsAllowed) {
      alert(`Số điểm sử dụng không hợp lệ (Tối đa: ${maxPointsAllowed} pts).`);
      return;
    }
    setPointsApplied(pts);
    setAppliedVoucherCode('');
    setVoucherCode('');
    setVoucherPreview(null);
    setVoucherError('');
  };

  const handleCheckoutSubmit = async (e) => {
    e.preventDefault();
    setCheckoutError('');

    if (!selectedAddressId) {
      setCheckoutError('Vui lòng chọn địa chỉ giao hàng.');
      return;
    }

    setSubmitting(true);

    try {
      const freshCartRes = await api.get('/cart');
      const serverItems = freshCartRes.data?.items || [];
      if (!serverItems.length) {
        setCheckoutError(
          'Giỏ hàng trên hệ thống đang trống. Vui lòng quay lại cửa hàng và thêm sách trước khi thanh toán.'
        );
        await refetchCart();
        return;
      }

      const checkoutPayload = {
        addressId: selectedAddressId,
        paymentMethod,
        voucherCode: appliedVoucherCode || null,
        pointsToRedeem: pointsApplied > 0 ? pointsApplied : null,
      };

      const response = await api.post('/orders/checkout', checkoutPayload, {
        headers: {
          'Idempotency-Key': `checkout-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        },
        params: {
          returnUrl: `${window.location.origin}/orders`,
        },
      });

      await refetchCart();
      await refetchProfile();

      const orderId = response.data.id;

      if (response.data.paymentUrl) {
        if (shouldOpenPaymentInNewTab(paymentMethod)) {
          window.open(response.data.paymentUrl, '_blank', 'noopener,noreferrer');
        } else {
          await triggerMockPayment(response.data.paymentUrl);
        }
      }

      navigate(`/orders/${orderId}`);
    } catch (error) {
      setCheckoutError(getApiErrorMessage(error, 'Có lỗi xảy ra trong quá trình đặt hàng.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="checkout-page">
      <h2>Thanh toán đơn hàng</h2>

      <div className="checkout-grid">
        <form onSubmit={handleCheckoutSubmit} className="checkout-form-column">
          <div className="checkout-section">
            <h3>1. Địa chỉ giao hàng</h3>

            {loadingAddresses ? (
              <p>Đang tải địa chỉ...</p>
            ) : addresses.length > 0 ? (
              <div className="space-y-3">
                {addresses.map((address) => (
                  <label
                    key={address.id}
                    className={`payment-option-card ${selectedAddressId === address.id ? 'selected' : ''}`}
                  >
                    <input
                      type="radio"
                      name="addressId"
                      value={address.id}
                      checked={selectedAddressId === address.id}
                      onChange={() => setSelectedAddressId(address.id)}
                    />
                    <div>
                      <div className="font-semibold flex items-center gap-2">
                        <MapPin size={14} />
                        {address.recipient} | {address.phone}
                      </div>
                      <p className="text-sm text-gray-500">
                        {address.line}, {address.city}
                        {address.isDefault ? ' (Mặc định)' : ''}
                      </p>
                    </div>
                  </label>
                ))}
              </div>
            ) : (
              <p className="text-red-500">{addressError}</p>
            )}
          </div>

          <div className="checkout-section mt-6">
            <h3>2. Phương thức thanh toán</h3>
            <div className="payment-options">
              <label className={`payment-option-card ${paymentMethod === 'cod' ? 'selected' : ''}`}>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="cod"
                  checked={paymentMethod === 'cod'}
                  onChange={() => setPaymentMethod('cod')}
                />
                <span className="payment-logo font-bold text-emerald-600">COD</span>
                <span className="payment-desc">
                  Thanh toán tiền mặt khi nhận hàng — admin xác nhận đơn trước khi giao
                </span>
              </label>

              <label className={`payment-option-card ${paymentMethod === 'mock' ? 'selected' : ''}`}>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="mock"
                  checked={paymentMethod === 'mock'}
                  onChange={() => setPaymentMethod('mock')}
                />
                <span className="payment-logo font-bold text-blue-600">Mock Payment</span>
                <span className="payment-desc">Thanh toán thử nghiệm cho môi trường dev</span>
              </label>

              <label className={`payment-option-card ${paymentMethod === 'payos' ? 'selected' : ''}`}>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="payos"
                  checked={paymentMethod === 'payos'}
                  onChange={() => setPaymentMethod('payos')}
                />
                <span className="payment-logo font-bold text-orange-600">PayOS</span>
                <span className="payment-desc">
                  Chuyển khoản QR qua PayOS 
                </span>
              </label>
            </div>
          </div>

          {checkoutError && <div className="auth-error-alert mt-4">{checkoutError}</div>}

          <button type="submit" disabled={submitting || !selectedAddressId} className="btn btn-primary btn-block mt-8 py-3 font-semibold">
            {submitting ? 'Đang tạo đơn hàng...' : `Xác nhận đặt hàng (${estimatedTotal.toLocaleString('vi-VN')} đ)`}
          </button>
        </form>

        <div className="checkout-summary-column">
          <div className="summary-section">
            <h3>Đơn hàng của bạn</h3>
            <div className="checkout-items-mini">
              {cart.items.map((item) => (
                <div key={item.bookId} className="mini-item-card">
                  <span>
                    {item.book.title} <strong className="text-gray-500">x{item.quantity}</strong>
                  </span>
                  <span>{item.lineTotal.toLocaleString('vi-VN')} đ</span>
                </div>
              ))}
            </div>
          </div>

          <div className="summary-section mt-4">
            <div className="discount-tabs-header flex space-x-4 border-b pb-2 mb-4">
              <span className="font-semibold text-sm">Khuyến mãi & Điểm thưởng</span>
            </div>

            <div className="voucher-input-group">
              <div className="input-with-icon">
                <Ticket size={16} className="input-icon" />
                <input
                  type="text"
                  placeholder="Mã voucher (SAVE10K, MINI5K, SAVE50K, CHEAPSHIP...)"
                  value={voucherCode}
                  onChange={(e) => setVoucherCode(e.target.value)}
                />
              </div>
              <button type="button" onClick={handleApplyVoucher} disabled={applyingVoucher} className="btn btn-outline">
                {applyingVoucher ? 'Đang kiểm tra...' : 'Áp dụng'}
              </button>
            </div>

            {voucherError && <p className="text-red-500 text-xs mt-2">{voucherError}</p>}

            {appliedVoucherCode && voucherPreview && (
              <div className="applied-discount-box mt-2">
                <Check size={14} className="text-emerald-500" />
                <span>
                  Mã <strong>{appliedVoucherCode}</strong> — {voucherPreview.description}
                  {voucherPreview.discount > 0 && (
                    <> (giảm {voucherPreview.discount.toLocaleString('vi-VN')} đ)</>
                  )}
                </span>
              </div>
            )}

            {user?.points > 0 && (
              <form onSubmit={handleApplyPoints} className="points-redeem-form mt-4 pt-4 border-t">
                <div className="flex justify-between text-xs mb-2">
                  <span>
                    Điểm tích lũy hiện có: <strong>{user.points} pts</strong>
                  </span>
                  <span>
                    Tối đa dùng: <strong>{maxPointsAllowed} pts</strong> (-
                    {(maxPointsAllowed * 100).toLocaleString('vi-VN')} đ)
                  </span>
                </div>
                <div className="flex space-x-2">
                  <input
                    type="number"
                    min="0"
                    max={maxPointsAllowed}
                    value={pointsToUse}
                    onChange={(e) =>
                      setPointsToUse(Math.min(maxPointsAllowed, parseInt(e.target.value, 10) || 0))
                    }
                    className="flex-1"
                  />
                  <button type="submit" className="btn btn-outline text-xs">
                    Dùng điểm
                  </button>
                </div>
                {pointsApplied > 0 && (
                  <div className="applied-discount-box mt-2">
                    <Check size={14} className="text-emerald-500" />
                    <span>
                      Sẽ dùng <strong>{pointsApplied} điểm</strong> (-
                      {(pointsApplied * 100).toLocaleString('vi-VN')} đ)
                    </span>
                  </div>
                )}
                <p className="text-[10px] text-gray-400 mt-2">
                  * Không cộng dồn voucher và điểm thưởng trong một đơn.
                </p>
              </form>
            )}
          </div>

          <div className="summary-section mt-4 bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
            <div className="math-row">
              <span>Tạm tính sách:</span>
              <span>{subtotal.toLocaleString('vi-VN')} đ</span>
            </div>
            {voucherPreview && voucherPreview.discount > 0 && (
              <div className="math-row text-emerald-600 font-medium">
                <span>Giảm từ voucher:</span>
                <span>-{voucherDiscount.toLocaleString('vi-VN')} đ</span>
              </div>
            )}
            {pointsApplied > 0 && (
              <div className="math-row text-emerald-600 font-medium">
                <span>Giảm từ điểm:</span>
                <span>-{pointsDiscount.toLocaleString('vi-VN')} đ</span>
              </div>
            )}
            <div className="math-row">
              <span>Phí vận chuyển (ước tính):</span>
              <span>{shippingFee.toLocaleString('vi-VN')} đ</span>
            </div>
            <div className="math-row border-t pt-2 mt-2 font-bold text-lg text-primary-600 dark:text-primary-400">
              <span>Tổng thanh toán (ước tính):</span>
              <span>{estimatedTotal.toLocaleString('vi-VN')} đ</span>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              Số tiền chính xác sẽ do backend tính khi tạo đơn, bao gồm voucher nếu hợp lệ.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
