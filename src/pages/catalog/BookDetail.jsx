import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ShoppingCart, Star } from 'lucide-react';
import api from '../../services/api';
import { useCart } from '../../context/CartContext';
import { mapBookResponse } from '../../utils/cartHelpers';

const BookDetail = () => {
  const { id } = useParams();
  const { addToCart } = useCart();
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    const loadBook = async () => {
      try {
        const response = await api.get(`/books/${id}`);
        setBook(mapBookResponse(response.data));
      } catch {
        setError('Không tìm thấy sách hoặc sách đã ngừng bán.');
      } finally {
        setLoading(false);
      }
    };
    loadBook();
  }, [id]);

  const handleAdd = async () => {
    setAdding(true);
    const result = await addToCart(book, 1);
    setAdding(false);
    if (!result.success) alert(result.message);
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
    </div>
  );
};

export default BookDetail;
