export const getApiErrorMessage = (error, fallback = 'Đã xảy ra lỗi. Vui lòng thử lại.') => {
  if (!error?.response) {
    return 'Không thể kết nối backend. Kiểm tra server đang chạy và cấu hình CORS.';
  }

  const message = error.response?.data?.message;
  if (typeof message === 'string' && message.trim()) {
    return message;
  }
  return fallback;
};