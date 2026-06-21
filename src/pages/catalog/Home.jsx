import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useCart } from '../../context/CartContext';
import { mapBookResponse } from '../../utils/cartHelpers';
import { Search, ShoppingCart, Star, Filter, ArrowUpDown } from 'lucide-react';

const Home = () => {
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState(['Tất cả']);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Tất cả');
  const [sortBy, setSortBy] = useState('title_asc');
  const { addToCart } = useCart();
  const [cartFeedback, setCartFeedback] = useState({});

  useEffect(() => {
    fetchBooks();
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const response = await api.get('/categories');
      const names = (response.data || []).map((category) => category.name);
      setCategories(['Tất cả', ...names]);
    } catch (err) {
      console.warn('Failed to fetch categories:', err);
    }
  };

  const fetchBooks = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/books', {
        params: { page: 0, size: 50 },
      });
      const booksData = response.data?.content || response.data || [];
      setBooks(booksData.map(mapBookResponse));
    } catch (err) {
      console.error('Failed to fetch books from API:', err);
      setBooks([]);
      setError('Không thể tải danh sách sách từ backend. Hãy kiểm tra backend đang chạy.');
    } finally {
      setLoading(false);
    }
  };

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

  const filteredBooks = books
    .filter((book) => {
      const matchesSearch =
        book.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        book.author.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesCategory =
        selectedCategory === 'Tất cả' ||
        book.category === selectedCategory ||
        book.category?.name === selectedCategory;

      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      if (sortBy === 'title_asc') return a.title.localeCompare(b.title);
      if (sortBy === 'price_asc') return a.price - b.price;
      if (sortBy === 'price_desc') return b.price - a.price;
      if (sortBy === 'rating') return (b.ratingAvg || 0) - (a.ratingAvg || 0);
      return 0;
    });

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
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="select-control"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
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
      ) : filteredBooks.length > 0 ? (
        <div className="books-grid">
          {filteredBooks.map((book) => (
            <div key={book.id} className="book-card">
              <Link to={`/books/${book.id}`} className="book-card-image">
                <img
                  src={book.coverUrl || 'https://via.placeholder.com/200x300?text=No+Cover'}
                  alt={book.title}
                />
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

                <div className="book-card-footer">
                  <span className="book-price">{book.price.toLocaleString('vi-VN')} đ</span>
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
          ))}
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
