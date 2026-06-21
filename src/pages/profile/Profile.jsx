import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { getApiErrorMessage } from '../../utils/apiError';
import { User, Award, Plus, Trash2, Key, MapPin, History, ChevronLeft, ChevronRight, Pencil, Star, X } from 'lucide-react';

const POINTS_PAGE_SIZE = 10;

const translatePointReason = (reason) => {
  switch (reason) {
    case 'points_redeemed':
      return 'Đổi điểm';
    case 'points_refunded':
      return 'Hoàn điểm';
    case 'order_delivered':
      return 'Tích điểm đơn hàng';
    case 'order_cancelled':
      return 'Hủy tích điểm';
    default:
      return reason || 'Giao dịch điểm';
  }
};

const Profile = () => {
  const { user, updateProfile, uploadAvatar } = useAuth();
  const [activeTab, setActiveTab] = useState('account');
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarMsg, setAvatarMsg] = useState({ type: '', text: '' });
  
  // Profile update state
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [profileMsg, setProfileMsg] = useState({ type: '', text: '' });
  
  // Password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdMsg, setPwdMsg] = useState({ type: '', text: '' });
  
  // Address state
  const [addresses, setAddresses] = useState([]);
  const [newRecipient, setNewRecipient] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newLine, setNewLine] = useState('');
  const [newCity, setNewCity] = useState('');
  const [addrMsg, setAddrMsg] = useState('');
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [editRecipient, setEditRecipient] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editLine, setEditLine] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editIsDefault, setEditIsDefault] = useState(false);

  const [pointsHistory, setPointsHistory] = useState([]);
  const [pointsPage, setPointsPage] = useState(0);
  const [pointsTotalPages, setPointsTotalPages] = useState(0);
  const [pointsBalance, setPointsBalance] = useState(null);
  const [pointsLoading, setPointsLoading] = useState(false);
  const [pointsError, setPointsError] = useState('');

  useEffect(() => {
    if (user) {
      setFullName(user.fullName);
      fetchAddresses();
    }
  }, [user]);

  useEffect(() => {
    if (activeTab === 'points' && user) {
      fetchPointsHistory(pointsPage);
    }
  }, [activeTab, pointsPage, user]);

  const fetchPointsHistory = async (page) => {
    setPointsLoading(true);
    setPointsError('');
    try {
      const res = await api.get('/auth/me/points', {
        params: { page, size: POINTS_PAGE_SIZE },
      });
      const data = res.data;
      setPointsHistory(data.transactions || []);
      setPointsBalance(data.balance ?? user?.points ?? 0);
      setPointsTotalPages(data.totalPages ?? 0);
    } catch (err) {
      setPointsHistory([]);
      setPointsError(getApiErrorMessage(err, 'Không thể tải lịch sử điểm.'));
    } finally {
      setPointsLoading(false);
    }
  };

  const fetchAddresses = async () => {
    try {
      const res = await api.get('/auth/me/addresses');
      setAddresses(res.data);
    } catch (err) {
      console.warn('Failed to fetch addresses:', err);
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setProfileMsg({ type: '', text: '' });
    
    const res = await updateProfile({ fullName });
    if (res.success) {
      setProfileMsg({ type: 'success', text: 'Cập nhật thông tin thành công!' });
    } else {
      setProfileMsg({ type: 'error', text: res.message });
    }
  };

  const handleAvatarChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setAvatarUploading(true);
    setAvatarMsg({ type: '', text: '' });
    const res = await uploadAvatar(file);
    if (res.success) {
      setAvatarMsg({ type: 'success', text: 'Đã cập nhật ảnh đại diện.' });
    } else {
      setAvatarMsg({ type: 'error', text: res.message });
    }
    setAvatarUploading(false);
    event.target.value = '';
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwdMsg({ type: '', text: '' });

    if (newPassword !== confirmPassword) {
      setPwdMsg({ type: 'error', text: 'Mật khẩu mới nhập lại không khớp.' });
      return;
    }

    try {
      await api.put('/auth/me/password', { currentPassword, newPassword });
      setPwdMsg({ type: 'success', text: 'Đổi mật khẩu thành công!' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPwdMsg({
        type: 'error',
        text: err.response?.data?.message || 'Không thể đổi mật khẩu. Vui lòng thử lại.'
      });
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    setAddrMsg('');

    if (!newRecipient || !newPhone || !newLine || !newCity) {
      setAddrMsg('Vui lòng nhập đầy đủ các thông tin địa chỉ.');
      return;
    }

    try {
      const response = await api.post('/auth/me/addresses', {
        recipient: newRecipient,
        phone: newPhone,
        line: newLine,
        city: newCity,
        isDefault: addresses.length === 0
      });
      setAddresses(prev => [...prev, response.data]);
      setNewRecipient('');
      setNewPhone('');
      setNewLine('');
      setNewCity('');
    } catch (err) {
      console.error(err);
      setAddrMsg(getApiErrorMessage(err, 'Không thể thêm địa chỉ.'));
    }
  };

  const handleDeleteAddress = async (id) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa địa chỉ này?')) return;
    try {
      await api.delete(`/auth/me/addresses/${id}`);
      setAddresses(prev => prev.filter(a => a.id !== id));
      if (editingAddressId === id) {
        cancelEditAddress();
      }
    } catch (err) {
      setAddrMsg(getApiErrorMessage(err, 'Không thể xóa địa chỉ.'));
    }
  };

  const startEditAddress = (addr) => {
    setEditingAddressId(addr.id);
    setEditRecipient(addr.recipient);
    setEditPhone(addr.phone);
    setEditLine(addr.line);
    setEditCity(addr.city);
    setEditIsDefault(Boolean(addr.isDefault));
    setAddrMsg('');
  };

  const cancelEditAddress = () => {
    setEditingAddressId(null);
    setEditRecipient('');
    setEditPhone('');
    setEditLine('');
    setEditCity('');
    setEditIsDefault(false);
  };

  const handleUpdateAddress = async (e) => {
    e.preventDefault();
    setAddrMsg('');

    if (!editRecipient || !editPhone || !editLine || !editCity) {
      setAddrMsg('Vui lòng nhập đầy đủ các thông tin địa chỉ.');
      return;
    }

    try {
      const response = await api.put(`/auth/me/addresses/${editingAddressId}`, {
        recipient: editRecipient,
        phone: editPhone,
        line: editLine,
        city: editCity,
        isDefault: editIsDefault,
      });
      setAddresses((prev) => {
        const updated = prev.map((a) => (a.id === editingAddressId ? response.data : a));
        if (response.data.isDefault) {
          return updated.map((a) =>
            a.id === response.data.id ? a : { ...a, isDefault: false }
          );
        }
        return updated;
      });
      cancelEditAddress();
      setAddrMsg('');
    } catch (err) {
      setAddrMsg(getApiErrorMessage(err, 'Không thể cập nhật địa chỉ.'));
    }
  };

  const handleSetDefaultAddress = async (addr) => {
    if (addr.isDefault) return;
    setAddrMsg('');
    try {
      const response = await api.put(`/auth/me/addresses/${addr.id}`, {
        recipient: addr.recipient,
        phone: addr.phone,
        line: addr.line,
        city: addr.city,
        isDefault: true,
      });
      setAddresses((prev) =>
        prev.map((a) => ({
          ...a,
          isDefault: a.id === response.data.id,
        }))
      );
    } catch (err) {
      setAddrMsg(getApiErrorMessage(err, 'Không thể đặt địa chỉ mặc định.'));
    }
  };

  const getTierBadgeClass = (tier) => {
    switch (tier?.toUpperCase()) {
      case 'PLATINUM': return 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white';
      case 'GOLD': return 'bg-gradient-to-r from-yellow-500 to-amber-600 text-white';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200';
    }
  };

  return (
    <div className="profile-page">
      <h2>Tài khoản cá nhân</h2>

      {user && (
        <>
          <div className="profile-tabs mt-4" role="tablist">
            <button
              type="button"
              className={activeTab === 'account' ? 'active' : ''}
              onClick={() => setActiveTab('account')}
            >
              Thông tin tài khoản
            </button>
            <button
              type="button"
              className={activeTab === 'points' ? 'active' : ''}
              onClick={() => setActiveTab('points')}
            >
              <History size={14} className="inline mr-1" />
              Lịch sử điểm
            </button>
          </div>

          {activeTab === 'points' && (
            <div className="profile-section mt-4">
              <h3>
                <History size={18} className="inline mr-2" />
                Lịch sử điểm
              </h3>
              <p className="text-sm text-gray-500 mt-1">
                Số dư hiện tại: <strong>{pointsBalance ?? user.points ?? 0} pts</strong>
              </p>

              {pointsError && <p className="alert-text error mt-3">{pointsError}</p>}

              {pointsLoading ? (
                <p className="text-sm text-gray-500 mt-4">Đang tải lịch sử điểm...</p>
              ) : pointsHistory.length === 0 ? (
                <p className="text-sm text-gray-500 mt-4">Chưa có giao dịch điểm nào.</p>
              ) : (
                <div className="points-history-list mt-4 space-y-2">
                  {pointsHistory.map((tx) => (
                    <div key={tx.id} className="points-history-item">
                      <div>
                        <p className="font-semibold text-sm">{translatePointReason(tx.reason)}</p>
                        <p className="text-xs text-gray-500">
                          {new Date(tx.createdAt).toLocaleString('vi-VN')}
                          {tx.orderId ? ` · Đơn #${tx.orderId}` : ''}
                        </p>
                      </div>
                      <span className={`points-delta ${tx.delta >= 0 ? 'positive' : 'negative'}`}>
                        {tx.delta >= 0 ? '+' : ''}{tx.delta} pts
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {pointsTotalPages > 1 && (
                <div className="profile-pagination mt-4 flex items-center justify-between">
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    disabled={pointsPage === 0 || pointsLoading}
                    onClick={() => setPointsPage((p) => Math.max(0, p - 1))}
                  >
                    <ChevronLeft size={16} />
                    Trước
                  </button>
                  <span className="text-sm text-gray-500">
                    Trang {pointsPage + 1} / {pointsTotalPages}
                  </span>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    disabled={pointsPage >= pointsTotalPages - 1 || pointsLoading}
                    onClick={() => setPointsPage((p) => p + 1)}
                  >
                    Sau
                    <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === 'account' && (
        <div className="profile-dashboard-grid mt-6">
          {/* User Overview Box */}
          <div className="profile-section card-summary-flat text-center">
            <div className="avatar-placeholder mx-auto mb-4">
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.fullName} className="profile-avatar-img" />
              ) : (
                <User size={36} className="text-primary-500" />
              )}
            </div>
            <label className="btn btn-outline btn-sm avatar-upload-btn">
              {avatarUploading ? 'Đang tải...' : 'Đổi ảnh đại diện'}
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleAvatarChange} disabled={avatarUploading} hidden />
            </label>
            {avatarMsg.text && (
              <p className={`alert-text ${avatarMsg.type} mt-2 text-xs`}>{avatarMsg.text}</p>
            )}
            <h3 className="mt-4">{user.fullName}</h3>
            <p className="text-sm text-gray-500">{user.email}</p>

            <div className="tier-display-box mt-4 flex items-center justify-center space-x-2">
              <span className={`tier-badge px-3 py-1 text-sm rounded ${getTierBadgeClass(user.tier)}`}>
                <Award size={14} className="inline mr-1" />
                Hạng: {user.tier || 'SILVER'}
              </span>
            </div>

            <div className="points-display-box mt-4 p-3 bg-primary-50 dark:bg-primary-950 rounded-lg">
              <p className="text-xs text-gray-400">Điểm tích lũy hiện tại</p>
              <h4 className="text-2xl font-bold text-primary-600 dark:text-primary-400">{user.points || 0} pts</h4>
              <p className="text-[10px] text-gray-500 mt-1">Trọn đời: {user.lifetimePoints || 0} pts</p>
            </div>
          </div>

          {/* Edit Profile Form */}
          <div className="profile-section">
            <h3>Cập nhật thông tin cá nhân</h3>
            {profileMsg.text && (
              <p className={`alert-text ${profileMsg.type} mt-2`}>{profileMsg.text}</p>
            )}
            <form onSubmit={handleUpdateProfile} className="profile-form mt-4">
              <div className="form-group">
                <label>Họ và tên</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label>Địa chỉ Email (Không được đổi)</label>
                <input
                  type="email"
                  value={user.email}
                  disabled
                  className="bg-gray-100 dark:bg-gray-800 cursor-not-allowed"
                />
              </div>
              <button type="submit" className="btn btn-primary mt-2">Cập nhật hồ sơ</button>
            </form>
          </div>

          {/* Change Password */}
          <div className="profile-section">
            <h3>
              <Key size={18} className="inline mr-2" />
              Đổi mật khẩu
            </h3>
            {pwdMsg.text && (
              <p className={`alert-text ${pwdMsg.type} mt-2`}>{pwdMsg.text}</p>
            )}
            <form onSubmit={handleChangePassword} className="profile-form mt-4">
              <div className="form-group">
                <label>Mật khẩu hiện tại</label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />
              </div>
              <div className="form-group">
                <label>Mật khẩu mới</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Tối thiểu 6 ký tự"
                  required
                />
              </div>
              <div className="form-group">
                <label>Nhập lại mật khẩu mới</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary mt-2">Thay đổi mật khẩu</button>
            </form>
          </div>

          {/* Shipping Addresses CRUD */}
          <div className="profile-section address-management-box">
            <h3>
              <MapPin size={18} className="inline mr-2" />
              Sổ địa chỉ giao hàng
            </h3>
            
            <div className="addresses-list mt-4">
              {addresses.length === 0 ? (
                <p className="text-sm text-gray-500">Chưa có địa chỉ nào được lưu.</p>
              ) : (
                <div className="space-y-3">
                  {addresses.map((addr) => (
                    <div key={addr.id} className="address-item-card">
                      {editingAddressId === addr.id ? (
                        <form onSubmit={handleUpdateAddress} className="address-edit-form w-full">
                          <h4 className="font-semibold text-sm mb-3">Sửa địa chỉ</h4>
                          <div className="form-row">
                            <input
                              type="text"
                              placeholder="Người nhận"
                              value={editRecipient}
                              onChange={(e) => setEditRecipient(e.target.value)}
                              className="text-xs"
                              required
                            />
                            <input
                              type="tel"
                              placeholder="Số điện thoại"
                              value={editPhone}
                              onChange={(e) => setEditPhone(e.target.value)}
                              className="text-xs"
                              required
                            />
                          </div>
                          <input
                            type="text"
                            placeholder="Địa chỉ nhà (Số nhà, đường...)"
                            value={editLine}
                            onChange={(e) => setEditLine(e.target.value)}
                            className="text-xs mt-2 w-full"
                            required
                          />
                          <input
                            type="text"
                            placeholder="Tỉnh/Thành phố"
                            value={editCity}
                            onChange={(e) => setEditCity(e.target.value)}
                            className="text-xs mt-2 w-full"
                            required
                          />
                          <label className="flex items-center gap-2 mt-3 text-xs cursor-pointer">
                            <input
                              type="checkbox"
                              checked={editIsDefault}
                              onChange={(e) => setEditIsDefault(e.target.checked)}
                            />
                            Đặt làm địa chỉ mặc định
                          </label>
                          <div className="address-edit-actions mt-3 flex gap-2">
                            <button type="submit" className="btn btn-primary btn-sm text-xs">Lưu thay đổi</button>
                            <button type="button" onClick={cancelEditAddress} className="btn btn-outline btn-sm text-xs">
                              <X size={14} className="inline mr-1" />
                              Hủy
                            </button>
                          </div>
                        </form>
                      ) : (
                        <>
                          <div className="address-item-info">
                            <p className="font-semibold text-sm">
                              {addr.recipient} {addr.isDefault && <span className="default-address-tag">Mặc định</span>}
                            </p>
                            <p className="text-xs text-gray-500">SĐT: {addr.phone}</p>
                            <p className="text-xs text-gray-400">{addr.line}, {addr.city}</p>
                          </div>
                          <div className="address-item-actions flex gap-1">
                            {!addr.isDefault && (
                              <button
                                onClick={() => handleSetDefaultAddress(addr)}
                                className="edit-address-btn"
                                title="Đặt làm mặc định"
                              >
                                <Star size={14} />
                              </button>
                            )}
                            <button
                              onClick={() => startEditAddress(addr)}
                              className="edit-address-btn"
                              title="Sửa địa chỉ"
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              onClick={() => handleDeleteAddress(addr.id)}
                              className="delete-address-btn"
                              title="Xóa địa chỉ"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <form onSubmit={handleAddAddress} className="add-address-form mt-6 pt-6 border-t">
              <h4 className="font-semibold text-sm mb-3">Thêm địa chỉ mới</h4>
              {addrMsg && <p className="text-xs text-red-500 mb-2">{addrMsg}</p>}
              
              <div className="form-row">
                <input
                  type="text"
                  placeholder="Người nhận"
                  value={newRecipient}
                  onChange={(e) => setNewRecipient(e.target.value)}
                  className="text-xs"
                />
                <input
                  type="tel"
                  placeholder="Số điện thoại"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  className="text-xs"
                />
              </div>
              <input
                type="text"
                placeholder="Địa chỉ nhà (Số nhà, đường...)"
                value={newLine}
                onChange={(e) => setNewLine(e.target.value)}
                className="text-xs mt-2 w-full"
              />
              <input
                type="text"
                placeholder="Tỉnh/Thành phố"
                value={newCity}
                onChange={(e) => setNewCity(e.target.value)}
                className="text-xs mt-2 w-full"
              />
              <button type="submit" className="btn btn-outline text-xs mt-3 flex items-center justify-center w-full">
                <Plus size={14} className="mr-1" />
                Lưu địa chỉ
              </button>
            </form>
          </div>
        </div>
          )}
        </>
      )}
    </div>
  );
};

export default Profile;
