import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { ShoppingCart, LogOut, User, Shield, Award } from 'lucide-react';

const Navbar = () => {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { cart } = useCart();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getTierColor = (tier) => {
    switch (tier?.toUpperCase()) {
      case 'PLATINUM': return 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white';
      case 'GOLD': return 'bg-gradient-to-r from-yellow-500 to-amber-600 text-white';
      default: return 'bg-gray-200 text-gray-800 dark:bg-gray-700 dark:text-gray-200';
    }
  };

  const cartItemsCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <Link to="/" className="navbar-logo">
          Book<span>Verse</span>
        </Link>

        <div className="navbar-links">
          <Link to="/" className="nav-item">Cửa hàng</Link>
          
          {isAuthenticated && !isAdmin && (
            <Link to="/orders" className="nav-item">Đơn hàng</Link>
          )}

          {isAdmin && (
            <Link to="/admin" className="nav-item admin-link">
              <Shield size={16} /> Quản trị
            </Link>
          )}
        </div>

        <div className="navbar-actions">
          <Link to="/cart" className="cart-badge-container nav-item">
            <ShoppingCart size={20} />
            {cartItemsCount > 0 && (
              <span className="cart-badge">{cartItemsCount}</span>
            )}
          </Link>

          {isAuthenticated ? (
            <div className="user-profile-menu">
              <div className="user-info">
                <span className="user-name">{user.fullName}</span>
                <div className="user-stats">
                  <span className={`tier-badge ${getTierColor(user.tier)}`}>
                    <Award size={10} className="inline mr-1" />
                    {user.tier || 'SILVER'}
                  </span>
                  <span className="points-display">{user.points || 0} pts</span>
                </div>
              </div>
              
              <Link to="/profile" className="profile-icon-btn" title="Hồ sơ cá nhân">
                {user.avatarUrl ? (
                  <img src={user.avatarUrl} alt="" className="navbar-avatar" />
                ) : (
                  <User size={18} />
                )}
              </Link>

              <button onClick={handleLogout} className="logout-btn" title="Đăng xuất">
                <LogOut size={18} />
              </button>
            </div>
          ) : (
            <div className="auth-buttons">
              <Link to="/login" className="btn btn-outline">Đăng nhập</Link>
              <Link to="/register" className="btn btn-primary">Đăng ký</Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
