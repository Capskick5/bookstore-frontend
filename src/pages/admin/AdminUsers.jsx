import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { getApiErrorMessage } from '../../utils/apiError';

const AdminUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const loadUsers = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/admin/users', { params: { page: 0, size: 30 } });
      setUsers(response.data?.content || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể tải danh sách người dùng.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const updateUser = async (userId, payload) => {
    setBusyId(userId);
    try {
      await api.patch(`/admin/users/${userId}`, payload);
      await loadUsers();
    } catch (err) {
      alert(getApiErrorMessage(err, 'Không thể cập nhật người dùng.'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="admin-dashboard-page">
      <div className="dashboard-header flex justify-between items-center mb-6 flex-wrap gap-4">
        <div>
          <h2>Quản lý người dùng</h2>
          <p className="text-sm text-gray-500">Đổi role hoặc vô hiệu hóa tài khoản khách hàng.</p>
        </div>
        <Link to="/admin" className="btn btn-outline btn-sm">Về Dashboard</Link>
      </div>

      {error && <div className="alert alert-error mb-4">{error}</div>}
      {loading ? (
        <div className="loading-container"><div className="spinner" /></div>
      ) : (
        <div className="table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Email</th>
                <th>Họ tên</th>
                <th>Role</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>{user.email}</td>
                  <td>{user.fullName}</td>
                  <td>
                    <select
                      value={user.role}
                      disabled={busyId === user.id}
                      onChange={(e) => updateUser(user.id, { role: e.target.value, enabled: user.enabled })}
                      className="select-control"
                    >
                      <option value="CUSTOMER">CUSTOMER</option>
                      <option value="ADMIN">ADMIN</option>
                    </select>
                  </td>
                  <td>{user.enabled ? 'Đang hoạt động' : 'Đã khóa'}</td>
                  <td>
                    <button
                      type="button"
                      className={`btn btn-sm ${user.enabled ? 'btn-outline' : 'btn-primary'}`}
                      disabled={busyId === user.id}
                      onClick={() => updateUser(user.id, { role: user.role, enabled: !user.enabled })}
                    >
                      {user.enabled ? 'Khóa' : 'Mở khóa'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AdminUsers;
