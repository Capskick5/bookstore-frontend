import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { getApiErrorMessage } from '../../utils/apiError';
import {
  canCancelOrder,
  formatCurrency,
  getOrderStatusBadgeClass,
  shouldOpenPaymentInNewTab,
  translateOrderStatus,
  triggerMockPayment,
} from '../../utils/orderHelpers';
import { Calendar, Eye, Trash2 } from 'lucide-react';

const OrderHistory = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [payingOrderId, setPayingOrderId] = useState(null);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/orders', {
        params: { page: 0, size: 20 },
      });
      setOrders(response.data.items || []);
    } catch (err) {
      console.error('Failed to fetch orders:', err);
      setOrders([]);
      setError(getApiErrorMessage(err, 'Không thể tải lịch sử đơn hàng.'));
    } finally {
      setLoading(false);
    }
  };

  const handlePayNow = async (order) => {
    if (!order.paymentUrl) return;

    if (shouldOpenPaymentInNewTab(order.paymentMethod)) {
      window.open(order.paymentUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    setPayingOrderId(order.id);
    try {
      await triggerMockPayment(order.paymentUrl);
      await fetchOrders();
    } catch (err) {
      alert(getApiErrorMessage(err, 'Không thể hoàn tất thanh toán mock.'));
    } finally {
      setPayingOrderId(null);
    }
  };

  const handleCancelOrder = async (orderId) => {
    if (!window.confirm('Bạn có chắc chắn muốn hủy đơn hàng này?')) return;

    try {
      await api.post(`/orders/${orderId}/cancel`);
      alert('Đơn hàng của bạn đã được hủy thành công!');
      fetchOrders();
    } catch (err) {
      alert(getApiErrorMessage(err, 'Không thể hủy đơn hàng.'));
    }
  };

  return (
    <div className="orders-page">
      <h2>Lịch sử đơn hàng</h2>

      {loading ? (
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Đang tải danh sách đơn hàng...</p>
        </div>
      ) : error ? (
        <div className="auth-error-alert">{error}</div>
      ) : orders.length > 0 ? (
        <div className="orders-list">
          {orders.map((order) => (
            <div key={order.id} className="order-card">
              <div className="order-card-header">
                <div className="order-info-meta">
                  <Link to={`/orders/${order.id}`} className="order-id hover:text-primary-600">
                    Đơn hàng #{order.id}
                  </Link>
                  <span className="order-date">
                    <Calendar size={14} />
                    {new Date(order.createdAt).toLocaleDateString('vi-VN')}
                  </span>
                </div>
                <div className="order-status-actions">
                  <span className={`status-badge ${getOrderStatusBadgeClass(order.status)}`}>
                    {translateOrderStatus(order.status, order.paymentMethod)}
                  </span>
                </div>
              </div>

              <div className="order-card-body">
                <div className="order-items-mini-list">
                  {order.items?.slice(0, 3).map((item, idx) => (
                    <div key={`${order.id}-${item.bookId}-${idx}`} className="order-item-row">
                      <span>
                        {item.titleSnapshot}{' '}
                        <strong className="text-gray-400">x{item.quantity}</strong>
                      </span>
                      <span>{formatCurrency(item.unitPrice * item.quantity)}</span>
                    </div>
                  ))}
                  {order.items?.length > 3 && (
                    <p className="text-xs text-gray-500 mt-2">
                      +{order.items.length - 3} sản phẩm khác
                    </p>
                  )}
                </div>
              </div>

              <div className="order-card-footer">
                <div className="order-total-payment">
                  {order.voucherCode && (
                    <span className="mr-4">
                      Voucher: <strong>{order.voucherCode}</strong>
                    </span>
                  )}
                  {order.pointsUsed > 0 && (
                    <span className="mr-4">
                      Điểm dùng: <strong>{order.pointsUsed}</strong>
                    </span>
                  )}
                  <span className="text-lg font-bold ml-4">
                    Tổng cộng:{' '}
                    <span className="text-primary-600 dark:text-primary-400">
                      {formatCurrency(order.total)}
                    </span>
                  </span>
                </div>

                <Link to={`/orders/${order.id}`} className="btn btn-outline btn-sm mr-2">
                  <Eye size={16} />
                  <span>Chi tiết</span>
                </Link>

                {order.paymentUrl && order.status === 'PENDING' && (
                  <button
                    type="button"
                    onClick={() => handlePayNow(order)}
                    disabled={payingOrderId === order.id}
                    className="btn btn-primary btn-sm mr-2"
                  >
                    {payingOrderId === order.id ? 'Đang thanh toán...' : 'Thanh toán ngay'}
                  </button>
                )}

                {canCancelOrder(order.status) && (
                  <button
                    onClick={() => handleCancelOrder(order.id)}
                    className="btn btn-outline btn-icon text-red-600 border-red-200 hover:bg-red-50 dark:hover:bg-red-950"
                  >
                    <Trash2 size={16} />
                    <span>Yêu cầu hủy</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-orders-state">
          <p>Bạn chưa thực hiện bất kỳ đơn hàng nào.</p>
          <Link to="/" className="btn btn-primary mt-4">
            Mua sắm ngay
          </Link>
        </div>
      )}
    </div>
  );
};

export default OrderHistory;
