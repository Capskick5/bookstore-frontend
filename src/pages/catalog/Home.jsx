import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useCart } from '../../context/CartContext';
import { mapBookResponse, discountPercent } from '../../utils/cartHelpers';
import { Search, ShoppingCart, Star, Filter, ArrowUpDown } from 'lucide-react';

const SORT_MAP = {
  title_asc: 'title_asc',
  price_asc: 'price_asc',
  price_desc: 'price_desc',
  rating: 'rating_desc',
};

const Home = () => {
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([{ id: null, name: 'Tất cả' }]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [sortBy, setSortBy] = useState('title_asc');
  const { addToCart } = useCart();
  const [cartFeedback, setCartFeedback] = useState({});

  const fetchCategories = useCallback(async () => {
    try {
      const response = await api.get('/categories');
      const items = (response.data || []).map((category) => ({
        id: category.id,
        name: category.name,
      }));
      setCategories([{ id: null, name: 'Tất cả' }, ...items]);
    } catch (err) {
      console.warn('Failed to fetch categories:', err);
    }
  }, []);

  const fetchBooks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        page: 0,
        size: 50,
        sort: SORT_MAP[sortBy] || 'title_asc',
      };
      if (searchTerm.trim()) {
        params.q = searchTerm.trim();
      }
      if (selectedCategoryId) {
        params.categoryId = selectedCategoryId;
      }

      const response = await api.get('/books', { params });
      const booksData = response.data?.content || response.data || [];
      setBooks(booksData.map(mapBookResponse));
    } catch (err) {
      console.error('Failed to fetch books from API:', err);
      setBooks([]);
      setError('Không thể tải danh sách sách từ backend. Hãy kiểm tra backend đang chạy.');
    } finally {
      setLoading(false);
    }
  }, [searchTerm, selectedCategoryId, sortBy]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchBooks();
    }, searchTerm ? 300 : 0);
    return () => clearTimeout(timer);
  }, [fetchBooks, searchTerm]);

  const handleAddToCart = async (book) => {
    const res = await addToCart(book, 1);
    if (res.success) {
      setCartFeedback((prev) => ({ ...prev, [book.id]: 'Đã thêm!' }));
      setTimeout(() => {
        setCartFeedback((prev) => ({ ...prev, [book.id]: null }));
      }, 1500);
    } else {
      alert(res.message);
    }
  };

  return (
    <div className="home-page">
      <section className="hero-banner">
        <div className="hero-content">
          <h1>
            Khám Phá Tri Thức Tại <span className="text-primary-500">BookVerse</span>
          </h1>
          <p>
            Nhà sách trực tuyến thế hệ mới, hỗ trợ tư vấn và gợi ý sách thông qua Trợ lý ảo RAG thông minh.
          </p>
        </div>
      </section>

      <div className="filter-bar">
        <div className="search-input-container">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            placeholder="Tìm kiếm sách theo tiêu đề hoặc tác giả..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>

        <div className="filter-controls">
          <div className="select-container">
            <Filter size={14} className="select-icon" />
            <select
              value={selectedCategoryId}
              onChange={(e) => setSelectedCategoryId(e.target.value)}
              className="select-control"
            >
              {categories.map((cat) => (
                <option key={cat.id ?? 'all'} value={cat.id ?? ''}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="select-container">
            <ArrowUpDown size={14} className="select-icon" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="select-control"
            >
              <option value="title_asc">Tên sách (A-Z)</option>
              <option value="price_asc">Giá tăng dần</option>
              <option value="price_desc">Giá giảm dần</option>
              <option value="rating">Đánh giá cao nhất</option>
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div className="auth-error-alert mb-4">
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Đang tải sách...</p>
        </div>
      ) : books.length > 0 ? (
        <div className="books-grid">
          {books.map((book) => {
            const discount = discountPercent(book.price, book.originalPrice);
            return (
            <div key={book.id} className="book-card">
              <Link to={`/books/${book.id}`} className="book-card-image">
                <img
                  src={book.coverUrl || 'https://via.placeholder.com/200x300?text=No+Cover'}
                  alt={book.title}
                />
                {discount != null && <span className="book-discount-badge">-{discount}%</span>}
                {book.stock === 0 && <span className="out-of-stock-label">Hết hàng</span>}
              </Link>
              <div className="book-card-info">
                <span className="book-category">{book.category?.name || book.category}</span>
                <h3 className="book-title" title={book.title}><Link to={`/books/${book.id}`}>{book.title}</Link></h3>
                <p className="book-author">Tác giả: {book.author}</p>

                <div className="book-rating">
                  <Star size={14} className="star-icon fill-amber-500 text-amber-500" />
                  <span>{book.ratingAvg ? book.ratingAvg.toFixed(1) : 'Chưa đánh giá'}</span>
                </div>

                {book.soldCount > 0 && (
                  <p className="book-sold-count">Đã bán {book.soldCount.toLocaleString('vi-VN')}</p>
                )}

                <div className="book-card-footer">
                  <div className="book-price-block">
                    <span className="book-price">{book.price.toLocaleString('vi-VN')} đ</span>
                    {book.originalPrice != null && book.originalPrice > book.price && (
                      <span className="book-original-price">{book.originalPrice.toLocaleString('vi-VN')} đ</span>
                    )}
                  </div>
                  <button
                    onClick={() => handleAddToCart(book)}
                    disabled={book.stock === 0}
                    className={`btn btn-icon ${book.stock === 0 ? 'btn-disabled' : 'btn-primary'}`}
                  >
                    <ShoppingCart size={16} />
                    <span>{cartFeedback[book.id] || 'Thêm'}</span>
                  </button>
                </div>
              </div>
            </div>
            );
          })}
        </div>
      ) : (
        <div className="empty-state">
          <p>Không tìm thấy sách nào khớp với tìm kiếm của bạn.</p>
        </div>
      )}
    </div>
  );
};

export default Home;
