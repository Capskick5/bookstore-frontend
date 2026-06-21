import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { LayoutDashboard, BookOpen, Layers, Users, ShoppingBag, Sparkles, RefreshCw } from 'lucide-react';

const REINDEX_POLL_MS = 3000;

const mapTaskStatus = (status) => {
  switch (status) {
    case 'PENDING':
    case 'RUNNING':
      return 'RUNNING';
    case 'COMPLETED':
      return 'SUCCESS';
    case 'FAILED':
      return 'FAILED';
    default:
      return 'IDLE';
  }
};

const Dashboard = () => {
  const [stats, setStats] = useState({
    totalBooks: 0,
    totalCategories: 0,
    totalUsers: 0,
    totalOrders: 0,
    totalRevenue: 0,
    topBooks: [],
  });

  const [reindexing, setReindexing] = useState(false);
  const [reindexStatus, setReindexStatus] = useState('IDLE');
  const [reindexError, setReindexError] = useState('');
  const [lastIndexedAt, setLastIndexedAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statsError, setStatsError] = useState('');

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setLoading(true);
    setStatsError('');
    try {
      const response = await api.get('/admin/stats');
      setStats(response.data);
    } catch (err) {
      setStatsError('Không thể tải số liệu dashboard từ backend.');
      console.warn('Failed to fetch stats:', err);
    } finally {
      setLoading(false);
    }
  };

  const pollReindexStatus = useCallback(async () => {
    try {
      const tasks = await api.get('/admin/ai/reindex/status');
      const latest = Array.isArray(tasks) ? tasks[0] : null;
      if (!latest) {
        return;
      }

      const mapped = mapTaskStatus(latest.status);
      setReindexStatus(mapped);
      if (latest.lastIndexedAt) {
        setLastIndexedAt(latest.lastIndexedAt);
      }

      if (mapped === 'SUCCESS' || mapped === 'FAILED') {
        setReindexing(false);
      }
    } catch (err) {
      console.warn('Failed to poll reindex status:', err);
      setReindexError('Không thể lấy trạng thái reindex từ backend.');
      setReindexing(false);
    }
  }, []);

  useEffect(() => {
    pollReindexStatus();
  }, [pollReindexStatus]);

  useEffect(() => {
    if (!reindexing) {
      return undefined;
    }

    const intervalId = setInterval(pollReindexStatus, REINDEX_POLL_MS);
    return () => clearInterval(intervalId);
  }, [reindexing, pollReindexStatus]);

  const handleReindex = async () => {
    if (reindexing) return;
    setReindexing(true);
    setReindexStatus('RUNNING');
    setReindexError('');

    try {
      await api.post('/admin/ai/reindex');
      await pollReindexStatus();
    } catch (err) {
      console.warn('Reindex trigger failed:', err);
      setReindexError('Không thể kích hoạt reindex. Vui lòng thử lại sau.');
      setReindexStatus('FAILED');
      setReindexing(false);
    }
  };

  return (
    <div className="admin-dashboard-page">
      <div className="dashboard-header flex justify-between items-center mb-6">
        <div>
          <h2>Bảng Quản Trị Hệ Thống</h2>
          <p className="text-sm text-gray-500">Quản lý kho hàng, đơn hàng, người dùng và dịch vụ RAG AI</p>
        </div>

        <button
          onClick={handleReindex}
          disabled={reindexing}
          className={`btn flex items-center space-x-2 ${reindexing ? 'btn-disabled bg-gray-100' : 'btn-primary'}`}
        >
          <RefreshCw size={16} className={reindexStatus === 'RUNNING' ? 'animate-spin' : ''} />
          <span>{reindexStatus === 'RUNNING' ? 'Đang Reindexing...' : 'Kích hoạt Reindex RAG'}</span>
        </button>
      </div>

      {statsError && (
        <div className="bg-red-50 text-red-800 border border-red-200 dark:bg-red-950 dark:text-red-300 dark:border-red-900 p-3 rounded-lg mb-6 text-sm">
          {statsError}
        </div>
      )}

      {loading && (
        <div className="bg-blue-50 text-blue-800 border border-blue-200 dark:bg-blue-950 dark:text-blue-300 dark:border-blue-900 p-3 rounded-lg mb-6 text-sm">
          Đang tải số liệu dashboard...
        </div>
      )}

      {reindexError && (
        <div className="bg-red-50 text-red-800 border border-red-200 dark:bg-red-950 dark:text-red-300 dark:border-red-900 p-3 rounded-lg mb-6 text-sm">
          {reindexError}
        </div>
      )}

      {reindexStatus === 'SUCCESS' && (
        <div className="bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-900 p-3 rounded-lg mb-6 flex items-center space-x-2 text-sm">
          <Sparkles size={16} className="text-emerald-500" />
          <span>
            Hệ thống RAG đã được đồng bộ hóa thành công
            {lastIndexedAt ? ` (lần cuối: ${new Date(lastIndexedAt).toLocaleString('vi-VN')})` : ''}.
          </span>
        </div>
      )}

      {reindexStatus === 'FAILED' && !reindexError && (
        <div className="bg-red-50 text-red-800 border border-red-200 dark:bg-red-950 dark:text-red-300 dark:border-red-900 p-3 rounded-lg mb-6 text-sm">
          Reindex thất bại. Kiểm tra dịch vụ RAG và thử lại.
        </div>
      )}

      <div className="stats-counters-grid">
        <div className="stat-card">
          <div className="stat-card-icon bg-blue-100 text-blue-600 dark:bg-blue-950 dark:text-blue-300">
            <BookOpen size={20} />
          </div>
          <div className="stat-card-data">
            <span className="stat-label">Tổng đầu sách</span>
            <span className="stat-value">{stats.totalBooks}</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-icon bg-purple-100 text-purple-600 dark:bg-purple-950 dark:text-purple-300">
            <Layers size={20} />
          </div>
          <div className="stat-card-data">
            <span className="stat-label">Danh mục</span>
            <span className="stat-value">{stats.totalCategories}</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-icon bg-yellow-100 text-yellow-600 dark:bg-yellow-950 dark:text-yellow-300">
            <Users size={20} />
          </div>
          <div className="stat-card-data">
            <span className="stat-label">Khách hàng</span>
            <span className="stat-value">{stats.totalUsers}</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-icon bg-green-100 text-green-600 dark:bg-green-950 dark:text-green-300">
            <ShoppingBag size={20} />
          </div>
          <div className="stat-card-data">
            <span className="stat-label">Đơn hàng</span>
            <span className="stat-value">{stats.totalOrders}</span>
          </div>
        </div>
      </div>

      <div className="dashboard-charts-grid mt-8">
        <div className="chart-panel bg-gradient-to-br from-primary-600 to-indigo-700 text-white rounded-xl p-6 relative overflow-hidden">
          <div className="relative z-10">
            <span className="text-xs text-primary-200 uppercase tracking-wider">Tổng doanh thu thực tế</span>
            <h3 className="text-3xl font-extrabold mt-1">
              {stats.totalRevenue.toLocaleString('vi-VN')} đ
            </h3>
            <p className="text-xs text-primary-200 mt-4">* Không tính các đơn hàng có trạng thái ĐÃ HỦY (CANCELLED).</p>

            <div className="admin-quick-links mt-6 flex space-x-3">
              <Link to="/admin/catalog" className="btn btn-outline text-white border-white hover:bg-white hover:text-primary-700 text-xs">
                Quản lý Sách
              </Link>
              <Link to="/admin/orders" className="btn btn-outline text-white border-white hover:bg-white hover:text-primary-700 text-xs">
                Quản lý Đơn hàng
              </Link>
              <Link to="/admin/users" className="btn btn-outline text-white border-white hover:bg-white hover:text-primary-700 text-xs">
                Quản lý Người dùng
              </Link>
            </div>
          </div>
          <div className="absolute right-[-20px] bottom-[-20px] opacity-10 text-white pointer-events-none">
            <LayoutDashboard size={200} />
          </div>
        </div>

        <div className="chart-panel border rounded-xl p-6 bg-white dark:bg-gray-900">
          <h3 className="font-semibold text-base mb-4">Sách bán chạy nhất (Top 5)</h3>
          <div className="table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Tên sách</th>
                  <th>Số lượng đã bán</th>
                </tr>
              </thead>
              <tbody>
                {stats.topBooks.length === 0 ? (
                  <tr><td colSpan={2} className="text-gray-500">Chưa có dữ liệu bán hàng trong 30 ngày gần nhất.</td></tr>
                ) : (
                  stats.topBooks.map((book, idx) => (
                  <tr key={book.id}>
                    <td>
                      <span className="font-medium">{idx + 1}. {book.title}</span>
                    </td>
                    <td>
                      <span className="badge badge-primary">{book.soldCount} cuốn</span>
                    </td>
                  </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
