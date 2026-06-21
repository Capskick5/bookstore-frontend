import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../../services/api';
import { getApiErrorMessage } from '../../utils/apiError';
import {
  canCancelOrder,
  formatCurrency,
  getOrderStatusBadgeClass,
  isCodOrder,
  parseAddressSnapshot,
  shouldOpenPaymentInNewTab,
  translateOrderStatus,
  translatePaymentMethod,
  triggerMockPayment,
} from '../../utils/orderHelpers';
import { ArrowLeft, Calendar, Clock, CreditCard, RefreshCw, Trash2 } from 'lucide-react';

const OrderDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    fetchOrder();
  }, [id]);

  const fetchOrder = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get(`/orders/${id}`);
      setOrder(response.data);
    } catch (err) {
      setOrder(null);
      setError(getApiErrorMessage(err, 'Không thể tải chi tiết đơn hàng.'));
    } finally {
      setLoading(false);
    }
  };

  const handleCancelOrder = async () => {
    const isPaid = order?.status?.toUpperCase() === 'PAID';
    const confirmMessage = isPaid
      ? 'Đơn hàng đã thanh toán. Hủy đơn có thể cần xử lý hoàn tiền. Bạn có chắc chắn muốn hủy?'
      : 'Bạn có chắc chắn muốn hủy đơn hàng này?';
    if (!window.confirm(confirmMessage)) return;

    setCancelling(true);
    try {
      await api.post(`/orders/${id}/cancel`);
      await fetchOrder();
    } catch (err) {
      alert(getApiErrorMessage(err, 'Không thể hủy đơn hàng.'));
    } finally {
      setCancelling(false);
    }
  };

  const handlePayNow = async () => {
    if (!order?.paymentUrl) return;

    if (shouldOpenPaymentInNewTab(order.paymentMethod)) {
      window.open(order.paymentUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    try {
      await triggerMockPayment(order.paymentUrl);
      await fetchOrder();
    } catch (err) {
      alert(getApiErrorMessage(err, 'Không thể hoàn tất thanh toán mock.'));
    }
  };

  if (loading) {
    return (
      <div className="orders-page">
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Đang tải chi tiết đơn hàng...</p>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="orders-page">
        <Link to="/orders" className="inline-flex items-center gap-2 text-sm text-primary-600 mb-4">
          <ArrowLeft size={16} />
          Quay lại lịch sử đơn
        </Link>
        <div className="auth-error-alert">{error || 'Không tìm thấy đơn hàng.'}</div>
      </div>
    );
  }

  return (
    <div className="orders-page">
      <Link to="/orders" className="inline-flex items-center gap-2 text-sm text-primary-600 mb-4">
        <ArrowLeft size={16} />
        Quay lại lịch sử đơn
      </Link>

      <div className="order-card">
        <div className="order-card-header">
          <div className="order-info-meta">
            <h2 className="order-id">Chi tiết đơn #{order.id}</h2>
            <span className="order-date">
              <Calendar size={14} />
              {new Date(order.createdAt).toLocaleString('vi-VN')}
            </span>
            {order.status === 'PENDING' && order.expiresAt && (
              <span className="order-date text-amber-600">
                <Clock size={14} />
                Hết hạn thanh toán: {new Date(order.expiresAt).toLocaleString('vi-VN')}
              </span>
            )}
          </div>
          <span className={`status-badge ${getOrderStatusBadgeClass(order.status)}`}>
            {translateOrderStatus(order.status, order.paymentMethod)}
          </span>
        </div>

        <div className="order-card-body">
          <p className="text-sm text-gray-500 mb-4">
            Thanh toán: <strong>{translatePaymentMethod(order.paymentMethod)}</strong>
          </p>

          {parseAddressSnapshot(order.addressSnapshot) && (
            <div className="mb-4 p-3 rounded-lg border border-gray-200 dark:border-gray-700 text-sm">
              <strong>Địa chỉ giao hàng:</strong>{' '}
              {(() => {
                const addr = parseAddressSnapshot(order.addressSnapshot);
                return `${addr.recipient} · ${addr.phone} · ${addr.line}, ${addr.city}`;
              })()}
            </div>
          )}

          <h3 className="font-semibold mb-3">Sản phẩm</h3>
          <div className="order-items-mini-list">
            {order.items?.map((item, idx) => (
              <div key={`${order.id}-${item.bookId}-${idx}`} className="order-item-row">
                <span>
                  {item.titleSnapshot}{' '}
                  <strong className="text-gray-400">x{item.quantity}</strong>
                </span>
                <span>{formatCurrency(item.unitPrice * item.quantity)}</span>
              </div>
            ))}
          </div>

          <div className="summary-section mt-6 bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
            <div className="math-row">
              <span>Tạm tính</span>
              <span>{formatCurrency(order.subtotal)}</span>
            </div>
            {order.discount > 0 && (
              <div className="math-row text-emerald-600">
                <span>Giảm giá</span>
                <span>-{formatCurrency(order.discount)}</span>
              </div>
            )}
            <div className="math-row">
              <span>Phí vận chuyển</span>
              <span>{formatCurrency(order.shippingFee)}</span>
            </div>
            {order.voucherCode && (
              <div className="math-row text-sm text-gray-500">
                <span>Voucher</span>
                <span>{order.voucherCode}</span>
              </div>
            )}
            {order.pointsUsed > 0 && (
              <div className="math-row text-sm text-gray-500">
                <span>Điểm đã dùng</span>
                <span>{order.pointsUsed} pts</span>
              </div>
            )}
            {order.pointsEarned > 0 && (
              <div className="math-row text-sm text-emerald-600">
                <span>Điểm tích lũy</span>
                <span>+{order.pointsEarned} pts</span>
              </div>
            )}
            <div className="math-row border-t pt-2 mt-2 font-bold text-lg">
              <span>Tổng thanh toán</span>
              <span className="text-primary-600 dark:text-primary-400">
                {formatCurrency(order.total)}
              </span>
            </div>
          </div>

          {order.manualRefundRequired && (
            <div className="auth-error-alert mt-4">
              Đơn hàng cần xử lý hoàn tiền thủ công. Vui lòng liên hệ hỗ trợ.
            </div>
          )}
        </div>

        <div className="order-card-footer">
          <button
            type="button"
            onClick={fetchOrder}
            className="btn btn-outline btn-sm mr-2"
          >
            <RefreshCw size={16} />
            <span>Tải lại trạng thái</span>
          </button>

          {order.status === 'PENDING' && order.paymentUrl && (
            <button onClick={handlePayNow} className="btn btn-primary btn-sm mr-2">
              <CreditCard size={16} />
              <span>Thanh toán ngay (Mock/PayOS)</span>
            </button>
          )}

          {canCancelOrder(order.status) && (
            <button
              onClick={handleCancelOrder}
              disabled={cancelling}
              className="btn btn-outline btn-icon text-red-600 border-red-200 hover:bg-red-50 dark:hover:bg-red-950"
            >
              <Trash2 size={16} />
              <span>{cancelling ? 'Đang hủy...' : order.status?.toUpperCase() === 'PAID' ? 'Hủy đơn đã thanh toán' : 'Yêu cầu hủy'}</span>
            </button>
          )}

          {order.status?.toUpperCase() === 'PAID' && canCancelOrder(order.status) && (
            <p className="text-xs text-gray-500 mt-3 w-full">
              Đơn đã thanh toán vẫn có thể hủy trước khi được giao. Điểm tích lũy (nếu có) sẽ được hoàn lại theo chính sách.
            </p>
          )}

          {order.status === 'PENDING' && isCodOrder(order) && (
            <p className="text-xs text-amber-700 dark:text-amber-300 mt-3 w-full">
              Đơn COD đang chờ admin xác nhận. Bạn sẽ trả tiền mặt khi nhận hàng.
            </p>
          )}

          {order.status === 'PENDING' && order.paymentUrl && (
            <p className="text-xs text-gray-500 mt-3 w-full">
              Với Mock Payment: bấm &quot;Thanh toán ngay&quot; để hoàn tất thanh toán thử nghiệm, sau đó tải lại trang.
            </p>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={() => navigate('/')}
        className="btn btn-outline mt-6"
      >
        Tiếp tục mua sắm
      </button>
    </div>
  );
};

export default OrderDetail;
