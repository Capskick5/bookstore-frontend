import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { useCart } from '../../context/CartContext';
import { Search, ShoppingCart, Star, Filter, ArrowUpDown } from 'lucide-react';

// Mock dataset mapping what the bookstore would have
const MOCK_BOOKS = [
  { id: 1, title: 'Nhà Giả Kim', author: 'Paulo Coelho', price: 79000, stock: 15, category: 'Văn học', ratingAvg: 4.8, coverUrl: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400&q=80', description: 'Một cuốn sách triết lý sâu sắc kể về hành trình tìm kiếm kho báu của chàng chăn cừu Santiago.' },
  { id: 2, title: 'Đắc Nhân Tâm', author: 'Dale Carnegie', price: 86000, stock: 20, category: 'Kỹ năng', ratingAvg: 4.7, coverUrl: 'https://images.unsplash.com/photo-1589829085413-56de8ae18c73?w=400&q=80', description: 'Cuốn sách bán chạy nhất mọi thời đại về nghệ thuật đối nhân xử thế.' },
  { id: 3, title: 'Lược Sử Loài Người', author: 'Yuval Noah Harari', price: 185000, stock: 8, category: 'Lịch sử', ratingAvg: 4.9, coverUrl: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=400&q=80', description: 'Hành trình tiến hóa của loài người từ thời tiền sử đến kỷ nguyên hiện đại.' },
  { id: 4, title: 'Tư Duy Nhanh Và Chậm', author: 'Daniel Kahneman', price: 198000, stock: 12, category: 'Kinh tế', ratingAvg: 4.5, coverUrl: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=400&q=80', description: 'Khám phá hai hệ thống tư duy chi phối quyết định của con người.' },
  { id: 5, title: 'Vũ Trụ', author: 'Carl Sagan', price: 145000, stock: 5, category: 'Khoa học', ratingAvg: 4.9, coverUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=400&q=80', description: 'Chuyến du hành vĩ đại khám phá không gian và nguồn gốc sự sống.' },
  { id: 6, title: 'Bắt Trẻ Đồng Xanh', author: 'J.D. Salinger', price: 68000, stock: 0, category: 'Văn học', ratingAvg: 4.2, coverUrl: 'https://images.unsplash.com/photo-1476275466078-4007374efbbe?w=400&q=80', description: 'Cuộc khủng hoảng tuổi nổi loạn của thiếu niên Holden Caulfield.' },
  { id: 7, title: 'Cha Giàu Cha Nghèo', author: 'Robert Kiyosaki', price: 92000, stock: 18, category: 'Kinh tế', ratingAvg: 4.6, coverUrl: 'https://images.unsplash.com/photo-1506880018603-83d5b814b5a6?w=400&q=80', description: 'Những bài học tài chính cơ bản để dẫn tới độc lập tài chính.' },
  { id: 8, title: 'Súng, Vi Trùng Và Thép', author: 'Jared Diamond', price: 210000, stock: 4, category: 'Lịch sử', ratingAvg: 4.8, coverUrl: 'https://images.unsplash.com/photo-1447069387593-a5de0862481e?w=400&q=80', description: 'Giải thích số phận của các xã hội loài người qua yếu tố địa lý.' }
];

const MOCK_CATEGORIES = ['Tất cả', 'Văn học', 'Kỹ năng', 'Lịch sử', 'Kinh tế', 'Khoa học'];

const Home = () => {
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState(MOCK_CATEGORIES);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Tất cả');
  const [sortBy, setSortBy] = useState('title_asc');
  const { addToCart } = useCart();
  const [cartFeedback, setCartFeedback] = useState({});

  useEffect(() => {
    fetchBooks();
  }, []);

  const fetchBooks = async () => {
    setLoading(true);
    try {
      // API call to Spring Boot
      const response = await api.get('/books', {
        params: { page: 0, size: 50 }
      });
      // API return: content array or plain array
      const booksData = response.data.content || response.data;
      if (booksData && booksData.length > 0) {
        setBooks(booksData);
      } else {
        setBooks(MOCK_BOOKS);
      }
    } catch (error) {
      console.warn('Failed to fetch books from API, falling back to mock data:', error);
      setBooks(MOCK_BOOKS);
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = async (book) => {
    const res = await addToCart(book, 1);
    if (res.success) {
      setCartFeedback(prev => ({ ...prev, [book.id]: 'Đã thêm!' }));
      setTimeout(() => {
        setCartFeedback(prev => ({ ...prev, [book.id]: null }));
      }, 1500);
    } else {
      alert(res.message);
    }
  };

  // Local filtering & sorting logic
  const filteredBooks = books
    .filter(book => {
      const matchesSearch = 
        book.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        book.author.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesCategory = 
        selectedCategory === 'Tất cả' || 
        book.category === selectedCategory ||
        book.category?.name === selectedCategory; // support API object category

      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      if (sortBy === 'title_asc') return a.title.localeCompare(b.title);
      if (sortBy === 'price_asc') return a.price - b.price;
      if (sortBy === 'price_desc') return b.price - a.price;
      if (sortBy === 'rating') return b.ratingAvg - a.ratingAvg;
      return 0;
    });

  return (
    <div className="home-page">
      {/* Hero Section */}
      <section className="hero-banner">
        <div className="hero-content">
          <h1>Khám Phá Tri Thức Tại <span className="text-primary-500">BookVerse</span></h1>
          <p>Nhà sách trực tuyến thế hệ mới, hỗ trợ tư vấn và gợi ý sách thông qua Trợ lý ảo RAG thông minh.</p>
        </div>
      </section>

      {/* Catalog Search & Filters Bar */}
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
              {categories.map((cat, idx) => (
                <option key={idx} value={cat}>{cat}</option>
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

      {/* Books Grid */}
      {loading ? (
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Đang tải sách...</p>
        </div>
      ) : filteredBooks.length > 0 ? (
        <div className="books-grid">
          {filteredBooks.map((book) => (
            <div key={book.id} className="book-card">
              <div className="book-card-image">
                <img src={book.coverUrl || 'https://via.placeholder.com/200x300?text=No+Cover'} alt={book.title} />
                {book.stock === 0 && (
                  <span className="out-of-stock-label">Hết hàng</span>
                )}
              </div>
              <div className="book-card-info">
                <span className="book-category">{book.category?.name || book.category}</span>
                <h3 className="book-title" title={book.title}>{book.title}</h3>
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
