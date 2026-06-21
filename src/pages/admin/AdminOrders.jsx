import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { getApiErrorMessage } from '../../utils/apiError';
import {
  canAdminConfirm,
  canAdminDeliver,
  canAdminShip,
  formatCurrency,
  getOrderStatusBadgeClass,
  parseAddressSnapshot,
  translateOrderStatus,
  translatePaymentMethod,
} from '../../utils/orderHelpers';
import { Package, Truck, CheckCircle2, ShieldCheck } from 'lucide-react';

const STATUS_FILTERS = [
  { value: '', label: 'Tất cả' },
  { value: 'PENDING', label: 'Chờ xử lý' },
  { value: 'PAID', label: 'Đã xác nhận / thanh toán' },
  { value: 'SHIPPED', label: 'Đang giao' },
  { value: 'DELIVERED', label: 'Đã giao' },
  { value: 'CANCELLED', label: 'Đã hủy' },
];

const AdminOrders = () => {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionId, setActionId] = useState(null);
  const [detailOrder, setDetailOrder] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    fetchOrders();
  }, [statusFilter]);

  const fetchOrders = async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page: 0, size: 30 };
      if (statusFilter) params.status = statusFilter;
      const response = await api.get('/admin/orders', { params });
      setOrders(response.data.items || []);
    } catch (err) {
      setOrders([]);
      setError(getApiErrorMessage(err, 'Không thể tải danh sách đơn hàng.'));
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async (orderId) => {
    setActionId(orderId);
    try {
      await api.post(`/admin/orders/${orderId}/confirm`);
      await fetchOrders();
    } catch (err) {
      alert(getApiErrorMessage(err, 'Không thể xác nhận đơn COD.'));
    } finally {
      setActionId(null);
    }
  };

  const handleStatusUpdate = async (orderId, status) => {
    setActionId(orderId);
    try {
      await api.patch(`/admin/orders/${orderId}/status`, { status });
      await fetchOrders();
      if (detailOrder?.id === orderId) {
        await openOrderDetail(orderId);
      }
    } catch (err) {
      alert(getApiErrorMessage(err, 'Không thể cập nhật trạng thái đơn.'));
    } finally {
      setActionId(null);
    }
  };

  const openOrderDetail = async (orderId) => {
    setDetailLoading(true);
    try {
      const data = await api.get(`/admin/orders/${orderId}`);
      setDetailOrder(data);
    } catch (err) {
      alert(getApiErrorMessage(err, 'Không thể tải chi tiết đơn hàng.'));
      setDetailOrder(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const closeOrderDetail = () => setDetailOrder(null);

  return (
    <div className="admin-dashboard-page">
      <div className="dashboard-header flex justify-between items-center mb-6 flex-wrap gap-4">
        <div>
          <h2>Quản lý đơn hàng</h2>
          <p className="text-sm text-gray-500">
            COD: xác nhận đơn → giao hàng → hoàn tất (khách trả tiền mặt khi nhận)
          </p>
        </div>
        <Link to="/admin" className="btn btn-outline btn-sm">
          Về Dashboard
        </Link>
      </div>

      <div className="filter-bar mb-6">
        <div className="select-container">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="select-control"
          >
            {STATUS_FILTERS.map((option) => (
              <option key={option.value || 'all'} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Đang tải đơn hàng...</p>
        </div>
      ) : error ? (
        <div className="auth-error-alert">{error}</div>
      ) : orders.length > 0 ? (
        <div className="orders-list">
          {orders.map((order) => {
            const address = parseAddressSnapshot(order.addressSnapshot);
            const busy = actionId === order.id;

            return (
              <div key={order.id} className="order-card">
                <div className="order-card-header">
                  <div className="order-info-meta">
                    <span className="order-id">Đơn #{order.id}</span>
                    <span className="text-sm text-gray-500">
                      {order.customerFullName} · {order.customerEmail}
                    </span>
                    <span className="text-sm text-gray-500">
                      {translatePaymentMethod(order.paymentMethod)} ·{' '}
                      {new Date(order.createdAt).toLocaleString('vi-VN')}
                    </span>
                    {address && (
                      <span className="text-sm text-gray-500">
                        Giao đến: {address.recipient} · {address.phone} · {address.line}, {address.city}
                      </span>
                    )}
                  </div>
                  <span className={`status-badge ${getOrderStatusBadgeClass(order.status)}`}>
                    {translateOrderStatus(order.status, order.paymentMethod)}
                  </span>
                </div>

                <div className="order-card-body">
                  {order.items?.map((item, idx) => (
                    <div key={`${order.id}-${idx}`} className="order-item-row">
                      <span>
                        {item.titleSnapshot} <strong className="text-gray-400">x{item.quantity}</strong>
                      </span>
                      <span>{formatCurrency(item.unitPrice * item.quantity)}</span>
                    </div>
                  ))}
                </div>

                <div className="order-card-footer">
                  <span className="text-lg font-bold text-primary-600">
                    {formatCurrency(order.total)}
                  </span>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={detailLoading}
                      onClick={() => openOrderDetail(order.id)}
                      className="btn btn-outline btn-sm"
                    >
                      Chi tiết
                    </button>

                    {canAdminConfirm(order) && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleConfirm(order.id)}
                        className="btn btn-primary btn-sm"
                      >
                        <ShieldCheck size={16} />
                        <span>Xác nhận COD</span>
                      </button>
                    )}

                    {canAdminShip(order) && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleStatusUpdate(order.id, 'SHIPPED')}
                        className="btn btn-outline btn-sm"
                      >
                        <Truck size={16} />
                        <span>Chuyển đang giao</span>
                      </button>
                    )}

                    {canAdminDeliver(order) && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleStatusUpdate(order.id, 'DELIVERED')}
                        className="btn btn-outline btn-sm"
                      >
                        <CheckCircle2 size={16} />
                        <span>Hoàn tất giao hàng</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="empty-orders-state">
          <Package size={48} className="mx-auto mb-4 text-gray-300" />
          <p>Không có đơn hàng phù hợp bộ lọc.</p>
        </div>
      )}

      {(detailOrder || detailLoading) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={closeOrderDetail}
        >
          <div
            className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl dark:bg-gray-900"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 className="text-lg font-semibold">Chi tiết đơn #{detailOrder?.id ?? '...'}</h3>
              <button type="button" className="btn btn-outline btn-sm" onClick={closeOrderDetail}>
                Đóng
              </button>
            </div>

            {detailLoading ? (
              <p className="text-sm text-gray-500">Đang tải chi tiết...</p>
            ) : detailOrder ? (
              <div className="space-y-3 text-sm">
                <p><strong>Trạng thái:</strong> {translateOrderStatus(detailOrder.status, detailOrder.paymentMethod)}</p>
                <p><strong>Thanh toán:</strong> {translatePaymentMethod(detailOrder.paymentMethod)}</p>
                <p><strong>Khách hàng:</strong> {detailOrder.customerFullName} ({detailOrder.customerEmail})</p>
                {detailOrder.voucherCode && (
                  <p><strong>Voucher:</strong> {detailOrder.voucherCode}</p>
                )}
                {detailOrder.pointsUsed > 0 && (
                  <p><strong>Điểm đã dùng:</strong> {detailOrder.pointsUsed}</p>
                )}
                {detailOrder.pointsEarned > 0 && (
                  <p><strong>Điểm tích lũy:</strong> {detailOrder.pointsEarned}</p>
                )}
                <div>
                  <strong>Sản phẩm:</strong>
                  <ul className="mt-1 space-y-1">
                    {detailOrder.items?.map((item) => (
                      <li key={`${item.bookId}-${item.titleSnapshot}`}>
                        {item.titleSnapshot} x{item.quantity} — {formatCurrency(item.unitPrice * item.quantity)}
                      </li>
                    ))}
                  </ul>
                </div>
                <p><strong>Tạm tính:</strong> {formatCurrency(detailOrder.subtotal)}</p>
                <p><strong>Giảm giá:</strong> {formatCurrency(detailOrder.discount)}</p>
                <p><strong>Phí ship:</strong> {formatCurrency(detailOrder.shippingFee)}</p>
                <p><strong>Tổng cộng:</strong> {formatCurrency(detailOrder.total)}</p>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminOrders;
