import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Lock, Mail, User, AlertCircle, Sparkles, CheckCircle2 } from 'lucide-react';

const Register = () => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!fullName || !email || !password || !confirmPassword) {
      setErrorMsg('Vui lòng điền đầy đủ tất cả thông tin.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg('Mật khẩu nhập lại không khớp.');
      return;
    }

    setErrorMsg('');
    setSubmitting(true);

    const result = await register(fullName, email, password);
    if (result.success) {
      setSuccess(true);
      setSubmitting(false);
      setTimeout(() => {
        navigate('/login');
      }, 2000);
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
          <h2>Tạo tài khoản mới</h2>
          <p>Tham gia cộng đồng để nhận điểm thưởng và mua sắm</p>
        </div>

        {success ? (
          <div className="auth-success-state">
            <CheckCircle2 size={48} className="text-emerald-500 mb-2 animate-bounce" />
            <h3>Đăng ký thành công!</h3>
            <p>Đang chuyển hướng bạn tới trang đăng nhập...</p>
          </div>
        ) : (
          <>
            {errorMsg && (
              <div className="auth-error-alert">
                <AlertCircle size={16} />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="auth-form">
              <div className="form-group">
                <label htmlFor="fullName">Họ và Tên</label>
                <div className="input-with-icon">
                  <User size={18} className="input-icon" />
                  <input
                    id="fullName"
                    type="text"
                    placeholder="Nguyễn Văn A"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    disabled={submitting}
                    required
                  />
                </div>
              </div>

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
                    placeholder="Tối thiểu 6 ký tự"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={submitting}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="confirmPassword">Nhập lại Mật khẩu</label>
                <div className="input-with-icon">
                  <Lock size={18} className="input-icon" />
                  <input
                    id="confirmPassword"
                    type="password"
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={submitting}
                    required
                  />
                </div>
              </div>

              <button type="submit" disabled={submitting} className="btn btn-primary btn-block">
                {submitting ? 'Đang xử lý...' : 'Đăng Ký'}
              </button>
            </form>

            <div className="auth-footer">
              Đã có tài khoản? <Link to="/login">Đăng nhập</Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Register;
