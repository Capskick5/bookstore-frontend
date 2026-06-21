import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Lock, Mail, User, AlertCircle, Sparkles, CheckCircle2, ShieldCheck } from 'lucide-react';

const Register = () => {
  const [step, setStep] = useState('form');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);

  const { register, verifyRegistration, resendRegistrationOtp } = useAuth();
  const navigate = useNavigate();

  const handleRegisterSubmit = async (e) => {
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
    setInfoMsg('');
    setSubmitting(true);

    const result = await register(fullName, email, password);
    if (result.success) {
      setStep('verify');
      setInfoMsg('Mã xác minh 6 số đã được gửi tới email của bạn. Vui lòng kiểm tra hộp thư (và thư rác).');
      setSubmitting(false);
    } else {
      setErrorMsg(result.message);
      setSubmitting(false);
    }
  };

  const handleVerifySubmit = async (e) => {
    e.preventDefault();
    if (!otp.trim()) {
      setErrorMsg('Vui lòng nhập mã xác minh.');
      return;
    }

    setErrorMsg('');
    setInfoMsg('');
    setSubmitting(true);

    const result = await verifyRegistration(email, otp.trim());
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

  const handleResendOtp = async () => {
    setResending(true);
    setErrorMsg('');
    const result = await resendRegistrationOtp(email);
    if (result.success) {
      setInfoMsg('Đã gửi lại mã xác minh mới tới email của bạn.');
    } else {
      setErrorMsg(result.message);
    }
    setResending(false);
  };

  return (
    <div className="auth-page-container">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-brand">
            <Sparkles size={24} className="text-primary-500 animate-pulse" />
            <span>BookVerse</span>
          </div>
          <h2>{step === 'form' ? 'Tạo tài khoản mới' : 'Xác minh email'}</h2>
          <p>
            {step === 'form'
              ? 'Tham gia cộng đồng để nhận điểm thưởng và mua sắm'
              : `Nhập mã 6 số đã gửi tới ${email}`}
          </p>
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

            {infoMsg && (
              <div className="auth-info-alert">
                <ShieldCheck size={16} />
                <span>{infoMsg}</span>
              </div>
            )}

            {step === 'form' ? (
              <form onSubmit={handleRegisterSubmit} className="auth-form">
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
                      placeholder="Tối thiểu 8 ký tự, có chữ và số"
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
                  {submitting ? 'Đang gửi mã...' : 'Gửi mã xác minh'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifySubmit} className="auth-form">
                <div className="form-group">
                  <label htmlFor="otp">Mã xác minh</label>
                  <div className="input-with-icon">
                    <ShieldCheck size={18} className="input-icon" />
                    <input
                      id="otp"
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]{6}"
                      maxLength={6}
                      placeholder="123456"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      disabled={submitting}
                      required
                    />
                  </div>
                </div>

                <button type="submit" disabled={submitting} className="btn btn-primary btn-block">
                  {submitting ? 'Đang xác minh...' : 'Xác minh và tạo tài khoản'}
                </button>

                <button
                  type="button"
                  className="btn btn-outline btn-block mt-2"
                  onClick={handleResendOtp}
                  disabled={resending || submitting}
                >
                  {resending ? 'Đang gửi lại...' : 'Gửi lại mã'}
                </button>

                <button
                  type="button"
                  className="btn btn-link btn-block mt-2"
                  onClick={() => {
                    setStep('form');
                    setOtp('');
                    setErrorMsg('');
                    setInfoMsg('');
                  }}
                  disabled={submitting}
                >
                  Quay lại sửa thông tin
                </button>
              </form>
            )}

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
