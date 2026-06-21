export const getOrderStatusBadgeClass = (status) => {
  switch (status?.toUpperCase()) {
    case 'DELIVERED':
      return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300';
    case 'PENDING':
      return 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300';
    case 'PAID':
      return 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300';
    case 'SHIPPED':
      return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300';
    case 'CANCELLED':
      return 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300';
    default:
      return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300';
  }
};

export const translateOrderStatus = (status, paymentMethod) => {
  const normalized = status?.toUpperCase();
  if (normalized === 'PENDING' && paymentMethod?.toLowerCase() === 'cod') {
    return 'Chờ admin xác nhận';
  }

  switch (normalized) {
    case 'PENDING':
      return 'Chờ thanh toán';
    case 'PAID':
      return paymentMethod?.toLowerCase() === 'cod' ? 'Đã xác nhận (COD)' : 'Đã thanh toán';
    case 'SHIPPED':
      return 'Đang vận chuyển';
    case 'DELIVERED':
      return 'Đã giao hàng';
    case 'CANCELLED':
      return 'Đã hủy';
    default:
      return status;
  }
};

export const translatePaymentMethod = (paymentMethod) => {
  switch (paymentMethod?.toLowerCase()) {
    case 'cod':
      return 'Thanh toán khi nhận hàng (COD)';
    case 'mock':
      return 'Mock Payment';
    case 'payos':
      return 'PayOS';
    default:
      return paymentMethod || 'Không rõ';
  }
};

export const canCancelOrder = (status) => {
  const normalized = status?.toUpperCase();
  return normalized === 'PENDING' || normalized === 'PAID';
};

export const formatCurrency = (amount) =>
  (amount ?? 0).toLocaleString('vi-VN') + ' đ';

export const parseAddressSnapshot = (snapshot) => {
  if (!snapshot) return null;
  try {
    return JSON.parse(snapshot);
  } catch {
    return { line: snapshot };
  }
};

export const isCodOrder = (order) => order?.paymentMethod?.toLowerCase() === 'cod';

/** Mock payment URL points at backend webhook — call in background instead of opening a new tab. */
export const triggerMockPayment = async (paymentUrl) => {
  const response = await fetch(paymentUrl, { method: 'GET', redirect: 'follow' });
  if (!response.ok) {
    throw new Error(`Mock payment failed (${response.status})`);
  }
  return true;
};

export const shouldOpenPaymentInNewTab = (paymentMethod) =>
  paymentMethod?.toLowerCase() !== 'mock';

export const canAdminConfirm = (order) =>
  isCodOrder(order) && order?.status === 'PENDING';

export const canAdminShip = (order) => order?.status === 'PAID';

export const canAdminDeliver = (order) => order?.status === 'SHIPPED';
