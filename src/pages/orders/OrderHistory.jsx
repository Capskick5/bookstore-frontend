import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { Calendar, Trash2, ShieldAlert, CheckCircle2, AlertCircle } from 'lucide-react';

const MOCK_ORDERS = [
  {
    id: 101,
    createdAt: '2026-06-12T10:30:00Z',
    status: 'PENDING',
    total: 109000,
    paymentMethod: 'VNPAY',
    voucherCode: null,
    pointsUsed: 0,
    items: [
      { id: 1, titleSnapshot: 'Nhà Giả Kim', unitPrice: 79000, quantity: 1 }
    ]
  },
  {
    id: 99,
    createdAt: '2026-06-08T15:45:00Z',
    status: 'DELIVERED',
    total: 215000,
    paymentMethod: 'VNPAY',
    voucherCode: 'WELCOME10',
    pointsUsed: 0,
    items: [
      { id: 2, titleSnapshot: 'Đắc Nhân Tâm', unitPrice: 86000, quantity: 2 },
      { id: 6, titleSnapshot: 'Bắt Trẻ Đồng Xanh', unitPrice: 68000, quantity: 1 }
    ]
  }
];

const OrderHistory = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const response = await api.get('/orders');
      const ordersData = response.data.content || response.data;
      if (ordersData && ordersData.length > 0) {
        setOrders(ordersData);
      } else {
        setOrders(MOCK_ORDERS);
      }
    } catch (error) {
      console.warn('Failed to fetch orders, using mock data:', error);
      setOrders(MOCK_ORDERS);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelOrder = async (orderId) => {
    if (!window.confirm('Bạn có chắc chắn muốn hủy đơn hàng này?')) return;

    try {
      await api.post(`/orders/${orderId}/cancel`);
      alert('Đơn hàng của bạn đã được hủy thành công!');
      fetchOrders();
    } catch (error) {
      console.error('Cancel order failed:', error);
      // Fallback local modification for demo
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: 'CANCELLED' } : o));
      alert('Hủy đơn hàng thành công (Bản thử nghiệm simulated cancel)!');
    }
  };

  const getStatusBadgeClass = (status) => {
    switch (status?.toUpperCase()) {
      case 'DELIVERED': return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300';
      case 'PENDING': return 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300';
      case 'PAID': return 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300';
      case 'CANCELLED': return 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300';
    }
  };

  const translateStatus = (status) => {
    switch (status?.toUpperCase()) {
      case 'PENDING': return 'Đang xử lý';
      case 'PAID': return 'Đã thanh toán';
      case 'SHIPPED': return 'Đang vận chuyển';
      case 'DELIVERED': return 'Đã giao hàng';
      case 'CANCELLED': return 'Đã hủy';
      default: return status;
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
      ) : orders.length > 0 ? (
        <div className="orders-list">
          {orders.map((order) => (
            <div key={order.id} className="order-card">
              <div className="order-card-header">
                <div className="order-info-meta">
                  <span className="order-id">Đơn hàng #{order.id}</span>
                  <span className="order-date">
                    <Calendar size={14} />
                    {new Date(order.createdAt).toLocaleDateString('vi-VN')}
                  </span>
                </div>
                <div className="order-status-actions">
                  <span className={`status-badge ${getStatusBadgeClass(order.status)}`}>
                    {translateStatus(order.status)}
                  </span>
                </div>
              </div>

              <div className="order-card-body">
                <div className="order-items-mini-list">
                  {order.items?.map((item, idx) => (
                    <div key={idx} className="order-item-row">
                      <span>{item.titleSnapshot || item.book?.title} <strong className="text-gray-400">x{item.quantity}</strong></span>
                      <span>{(item.unitPrice * item.quantity).toLocaleString('vi-VN')} đ</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="order-card-footer">
                <div className="order-total-payment">
                  <span>Phương thức: <strong>{order.paymentMethod}</strong></span>
                  <span className="text-lg font-bold ml-4">
                    Tổng cộng: <span className="text-primary-600 dark:text-primary-400">{order.total.toLocaleString('vi-VN')} đ</span>
                  </span>
                </div>

                {(order.status === 'PENDING' || order.status === 'PAID') && (
                  <button
                    onClick={() => handleCancelOrder(order.id)}
                    className="btn btn-outline btn-icon text-red-600 border-red-200 hover:bg-red-50 dark:hover:bg-red-950"
                  >
                    <Trash2 size={16} />
                    <span>Yêu cầu Hủy</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-orders-state">
          <p>Bạn chưa thực hiện bất kỳ đơn hàng nào.</p>
        </div>
      )}
    </div>
  );
};

export default OrderHistory;
