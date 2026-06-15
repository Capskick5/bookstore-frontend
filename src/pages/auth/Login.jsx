import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { Lock, Mail, AlertCircle, Sparkles } from 'lucide-react';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  
  const { login } = useAuth();
  const { mergeCartOnLogin } = useCart();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setErrorMsg('Vui lòng điền đầy đủ email và mật khẩu.');
      return;
    }

    setErrorMsg('');
    setSubmitting(true);

    const result = await login(email, password);
    if (result.success) {
      // Automatically merge cart on login
      await mergeCartOnLogin();
      navigate('/');
    } else {
      setErrorMsg(result.message);
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page-container">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-brand">
            <Sparkles size={24} className="text-primary-500 animate-pulse" />
            <span>BookVerse</span>
          </div>
          <h2>Đăng nhập tài khoản</h2>
          <p>Chào mừng bạn trở lại với vũ trụ sách</p>
        </div>

        {errorMsg && (
          <div className="auth-error-alert">
            <AlertCircle size={16} />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label htmlFor="email">Địa chỉ Email</label>
            <div className="input-with-icon">
              <Mail size={18} className="input-icon" />
              <input
                id="email"
                type="email"
                placeholder="ten@viethu.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={submitting}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="password">Mật khẩu</label>
            <div className="input-with-icon">
              <Lock size={18} className="input-icon" />
              <input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={submitting}
                required
              />
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn btn-primary btn-block">
            {submitting ? 'Đang xử lý...' : 'Đăng Nhập'}
          </button>
        </form>

        <div className="auth-footer">
          Chưa có tài khoản? <Link to="/register">Đăng ký ngay</Link>
          <div className="demo-accounts-hint mt-4 text-xs text-gray-500 dark:text-gray-400">
            <p className="font-semibold">Tài khoản demo có sẵn:</p>
            <p>• CUSTOMER: test@example.com / password123</p>
            <p>• ADMIN: admin@example.com / adminpassword123</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
