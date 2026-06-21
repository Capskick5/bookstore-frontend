import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ShoppingCart, Star, Trash2 } from 'lucide-react';
import api from '../../services/api';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { mapBookResponse } from '../../utils/cartHelpers';
import { getApiErrorMessage } from '../../utils/apiError';

const BookDetail = () => {
  const { id } = useParams();
  const { addToCart } = useCart();
  const { isAuthenticated, user } = useAuth();
  const [book, setBook] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewMessage, setReviewMessage] = useState({ type: '', text: '' });

  const loadBook = async () => {
    const response = await api.get(`/books/${id}`);
    setBook(mapBookResponse(response.data));
  };

  const loadReviews = async () => {
    const response = await api.get(`/books/${id}/reviews`, { params: { page: 0, size: 20 } });
    setReviews(response.data?.content || []);
  };

  useEffect(() => {
    const load = async () => {
      try {
        await Promise.all([loadBook(), loadReviews()]);
      } catch {
        setError('Không tìm thấy sách hoặc sách đã ngừng bán.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const handleAdd = async () => {
    setAdding(true);
    const result = await addToCart(book, 1);
    setAdding(false);
    if (!result.success) alert(result.message);
  };

  const handleSubmitReview = async (event) => {
    event.preventDefault();
    if (!isAuthenticated) return;
    setReviewSubmitting(true);
    setReviewMessage({ type: '', text: '' });
    try {
      await api.post(`/books/${id}/reviews`, {
        rating: Number(reviewForm.rating),
        comment: reviewForm.comment.trim(),
      });
      setReviewForm({ rating: 5, comment: '' });
      setReviewMessage({ type: 'success', text: 'Đã gửi đánh giá thành công.' });
      await Promise.all([loadBook(), loadReviews()]);
    } catch (err) {
      setReviewMessage({ type: 'error', text: getApiErrorMessage(err, 'Không thể gửi đánh giá.') });
    } finally {
      setReviewSubmitting(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    if (!window.confirm('Xóa đánh giá này?')) return;
    try {
      await api.delete(`/reviews/${reviewId}`);
      await Promise.all([loadBook(), loadReviews()]);
    } catch (err) {
      alert(getApiErrorMessage(err, 'Không thể xóa đánh giá.'));
    }
  };

  if (loading) return <div className="loading-container"><div className="spinner" /><p>Đang tải sách...</p></div>;
  if (error) return <div className="empty-state"><p>{error}</p><Link to="/" className="btn btn-primary mt-4">Về cửa hàng</Link></div>;

  return (
    <div className="book-detail-page">
      <Link to="/" className="book-detail-back"><ArrowLeft size={18} /> Cửa hàng</Link>
      <div className="book-detail-layout">
        <div className="book-detail-cover"><img src={book.coverUrl || 'https://via.placeholder.com/300x450?text=No+Cover'} alt={book.title} /></div>
        <div className="book-detail-content">
          <span className="book-category">{book.category}</span>
          <h1>{book.title}</h1>
          <p className="book-detail-author">Tác giả: {book.author}</p>
          <div className="book-rating"><Star size={16} className="star-icon fill-amber-500 text-amber-500" /><span>{book.ratingAvg ? book.ratingAvg.toFixed(1) : 'Chưa đánh giá'}</span></div>
          <p className="book-detail-description">{book.description || 'Chưa có mô tả cho sách này.'}</p>
          <div className="book-detail-purchase">
            <div><strong>{book.price.toLocaleString('vi-VN')} đ</strong><span>Còn {book.stock} cuốn</span></div>
            <button type="button" className="btn btn-primary" onClick={handleAdd} disabled={adding || book.stock === 0}><ShoppingCart size={18} /> {adding ? 'Đang thêm...' : 'Thêm vào giỏ'}</button>
          </div>
        </div>
      </div>

      <section className="book-reviews-section mt-8">
        <h2 className="text-xl font-semibold mb-4">Đánh giá từ khách hàng</h2>

        {isAuthenticated ? (
          <form onSubmit={handleSubmitReview} className="review-form mb-6 p-4 border rounded-xl bg-white dark:bg-gray-900">
            <p className="text-sm text-gray-500 mb-3">Chỉ khách đã nhận sách (đơn DELIVERED) mới được đánh giá.</p>
            <div className="flex flex-wrap gap-4 items-center mb-3">
              <label className="text-sm font-medium">Số sao</label>
              <select
                value={reviewForm.rating}
                onChange={(e) => setReviewForm((prev) => ({ ...prev, rating: e.target.value }))}
                className="select-control"
              >
                {[5, 4, 3, 2, 1].map((value) => (
                  <option key={value} value={value}>{value} sao</option>
                ))}
              </select>
            </div>
            <textarea
              value={reviewForm.comment}
              onChange={(e) => setReviewForm((prev) => ({ ...prev, comment: e.target.value }))}
              placeholder="Chia sẻ cảm nhận của bạn..."
              rows={3}
              className="w-full border rounded-lg p-3 mb-3 dark:bg-gray-800"
            />
            {reviewMessage.text && (
              <p className={`text-sm mb-3 ${reviewMessage.type === 'error' ? 'text-red-600' : 'text-emerald-600'}`}>
                {reviewMessage.text}
              </p>
            )}
            <button type="submit" className="btn btn-primary btn-sm" disabled={reviewSubmitting}>
              {reviewSubmitting ? 'Đang gửi...' : 'Gửi đánh giá'}
            </button>
          </form>
        ) : (
          <p className="text-sm text-gray-500 mb-6">
            <Link to="/login" className="text-primary-600 underline">Đăng nhập</Link> để viết đánh giá.
          </p>
        )}

        {reviews.length === 0 ? (
          <p className="text-gray-500">Chưa có đánh giá nào.</p>
        ) : (
          <ul className="reviews-list space-y-4">
            {reviews.map((review) => (
              <li key={review.id} className="review-item border rounded-lg p-4 bg-white dark:bg-gray-900">
                <div className="flex justify-between items-start gap-3">
                  <div>
                    <strong>{review.reviewerName}</strong>
                    <span className="ml-2 text-amber-500">{'★'.repeat(review.rating)}</span>
                    <p className="text-sm text-gray-500 mt-1">
                      {review.createdAt ? new Date(review.createdAt).toLocaleDateString('vi-VN') : ''}
                    </p>
                  </div>
                  {(user?.fullName === review.reviewerName || user?.role === 'ADMIN') && (
                    <button
                      type="button"
                      className="text-red-500 hover:text-red-700"
                      title="Xóa đánh giá"
                      onClick={() => handleDeleteReview(review.id)}
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
                {review.comment && <p className="mt-2 text-gray-700 dark:text-gray-300">{review.comment}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};

export default BookDetail;
