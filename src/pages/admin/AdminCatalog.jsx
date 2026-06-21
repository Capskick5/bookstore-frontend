import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, Pencil, Plus, Save, Trash2, Upload } from 'lucide-react';
import api from '../../services/api';
import { getApiErrorMessage } from '../../utils/apiError';

const emptyBook = {
  title: '', author: '', categoryId: '', price: '', originalPrice: '', stock: '',
  description: '', coverUrl: '', isbn: '', publisher: '', publishedYear: '', pageCount: '',
  language: '', active: true,
};

const emptyVoucher = {
  code: '', type: 'FIXED', value: '', minOrder: '0', maxDiscount: '',
  usageLimit: '', perUserLimit: '1', startsAt: '', endsAt: '', active: true,
};

const toDatetimeLocal = (iso) => {
  if (!iso) return '';
  const date = new Date(iso);
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const voucherPayload = (form) => ({
  code: form.code,
  type: form.type,
  value: Number(form.value),
  minOrder: Number(form.minOrder),
  maxDiscount: form.maxDiscount === '' ? null : Number(form.maxDiscount),
  usageLimit: form.usageLimit === '' ? null : Number(form.usageLimit),
  perUserLimit: Number(form.perUserLimit),
  startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null,
  endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : null,
  active: form.active,
});

const AdminCatalog = () => {
  const [tab, setTab] = useState('books');
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [vouchers, setVouchers] = useState([]);
  const [categoryName, setCategoryName] = useState('');
  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [editCategoryName, setEditCategoryName] = useState('');
  const [bookForm, setBookForm] = useState(emptyBook);
  const [editingBookId, setEditingBookId] = useState(null);
  const [voucherForm, setVoucherForm] = useState(emptyVoucher);
  const [editingVoucherId, setEditingVoucherId] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);
  const [coverUploading, setCoverUploading] = useState(false);

  const loadData = async () => {
    try {
      const [bookRes, categoryRes, voucherRes] = await Promise.all([
        api.get('/admin/books'),
        api.get('/admin/categories'),
        api.get('/admin/vouchers'),
      ]);
      setBooks(bookRes.data || []);
      setCategories(categoryRes.data || []);
      setVouchers(voucherRes.data || []);
    } catch (error) {
      setMessage({ type: 'error', text: getApiErrorMessage(error, 'Không thể tải dữ liệu quản trị.') });
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const notify = (text) => setMessage({ type: 'success', text });

  const submitCategory = async (event) => {
    event.preventDefault();
    if (!categoryName.trim()) return;
    setBusy(true);
    try {
      await api.post('/admin/categories', { name: categoryName.trim() });
      setCategoryName('');
      notify('Đã tạo danh mục.');
      await loadData();
    } catch (error) {
      setMessage({ type: 'error', text: getApiErrorMessage(error, 'Không thể tạo danh mục.') });
    } finally {
      setBusy(false);
    }
  };

  const startEditCategory = (category) => {
    setEditingCategoryId(category.id);
    setEditCategoryName(category.name);
  };

  const cancelEditCategory = () => {
    setEditingCategoryId(null);
    setEditCategoryName('');
  };

  const submitEditCategory = async (event) => {
    event.preventDefault();
    if (!editCategoryName.trim() || !editingCategoryId) return;
    setBusy(true);
    try {
      await api.put(`/admin/categories/${editingCategoryId}`, { name: editCategoryName.trim() });
      cancelEditCategory();
      notify('Đã cập nhật danh mục.');
      await loadData();
    } catch (error) {
      setMessage({ type: 'error', text: getApiErrorMessage(error, 'Không thể cập nhật danh mục.') });
    } finally {
      setBusy(false);
    }
  };

  const deleteCategory = async (category) => {
    if (!window.confirm(`Xóa danh mục "${category.name}"? Chỉ xóa được khi không còn sách thuộc danh mục.`)) return;
    setBusy(true);
    try {
      await api.delete(`/admin/categories/${category.id}`);
      if (editingCategoryId === category.id) cancelEditCategory();
      notify('Đã xóa danh mục.');
      await loadData();
    } catch (error) {
      setMessage({ type: 'error', text: getApiErrorMessage(error, 'Không thể xóa danh mục. Có thể danh mục đang được sử dụng.') });
    } finally {
      setBusy(false);
    }
  };

  const bookPayload = (form) => ({
    ...form,
    categoryId: Number(form.categoryId),
    price: Number(form.price),
    originalPrice: form.originalPrice === '' ? null : Number(form.originalPrice),
    stock: Number(form.stock),
    isbn: form.isbn?.trim() || null,
    publisher: form.publisher?.trim() || null,
    publishedYear: form.publishedYear === '' ? null : Number(form.publishedYear),
    pageCount: form.pageCount === '' ? null : Number(form.pageCount),
    language: form.language?.trim() || null,
  });

  const uploadCoverFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setCoverUploading(true);
    setMessage({ type: '', text: '' });
    try {
      const formData = new FormData();
      formData.append('file', file);
      const response = await api.post('/admin/media/cover', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setBookForm((prev) => ({ ...prev, coverUrl: response.data.url }));
      notify('Đã tải ảnh bìa lên Cloudinary.');
    } catch (error) {
      setMessage({
        type: 'error',
        text: getApiErrorMessage(error, 'Không thể tải ảnh. Kiểm tra Cloudinary hoặc dán URL thủ công.'),
      });
    } finally {
      setCoverUploading(false);
      event.target.value = '';
    }
  };

  const submitBook = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      const payload = bookPayload(bookForm);
      if (editingBookId) {
        await api.put(`/admin/books/${editingBookId}`, payload);
        notify('Đã cập nhật sách.');
      } else {
        await api.post('/admin/books', payload);
        notify('Đã tạo sách.');
      }
      setBookForm(emptyBook);
      setEditingBookId(null);
      await loadData();
    } catch (error) {
      setMessage({ type: 'error', text: getApiErrorMessage(error, 'Không thể lưu sách.') });
    } finally {
      setBusy(false);
    }
  };

  const editBook = (book) => {
    setEditingBookId(book.id);
    setBookForm({
      title: book.title, author: book.author, categoryId: String(book.category?.id || ''),
      price: String(book.price), originalPrice: book.originalPrice == null ? '' : String(book.originalPrice),
      stock: String(book.stock), description: book.description || '', coverUrl: book.coverUrl || '',
      isbn: book.isbn || '', publisher: book.publisher || '',
      publishedYear: book.publishedYear == null ? '' : String(book.publishedYear),
      pageCount: book.pageCount == null ? '' : String(book.pageCount),
      language: book.language || '',
      active: book.active,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleBook = async (book) => {
    setBusy(true);
    try {
      await api.put(`/admin/books/${book.id}`, bookPayload({
        title: book.title, author: book.author, categoryId: book.category?.id,
        price: book.price, originalPrice: book.originalPrice, stock: book.stock,
        description: book.description, coverUrl: book.coverUrl,
        isbn: book.isbn, publisher: book.publisher, publishedYear: book.publishedYear,
        pageCount: book.pageCount, language: book.language,
        active: !book.active,
      }));
      notify(book.active ? 'Đã ẩn sách khỏi cửa hàng.' : 'Đã hiện lại sách.');
      await loadData();
    } catch (error) {
      setMessage({ type: 'error', text: getApiErrorMessage(error, 'Không thể đổi trạng thái sách.') });
    } finally {
      setBusy(false);
    }
  };

  const submitVoucher = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      const payload = voucherPayload(voucherForm);
      if (editingVoucherId) {
        await api.put(`/admin/vouchers/${editingVoucherId}`, payload);
        notify('Đã cập nhật voucher.');
      } else {
        await api.post('/admin/vouchers', payload);
        notify('Đã tạo voucher.');
      }
      setVoucherForm(emptyVoucher);
      setEditingVoucherId(null);
      await loadData();
    } catch (error) {
      setMessage({ type: 'error', text: getApiErrorMessage(error, editingVoucherId ? 'Không thể cập nhật voucher.' : 'Không thể tạo voucher.') });
    } finally {
      setBusy(false);
    }
  };

  const editVoucher = (voucher) => {
    setEditingVoucherId(voucher.id);
    setVoucherForm({
      code: voucher.code,
      type: voucher.type,
      value: String(voucher.value),
      minOrder: String(voucher.minOrder ?? 0),
      maxDiscount: voucher.maxDiscount == null ? '' : String(voucher.maxDiscount),
      usageLimit: voucher.usageLimit == null ? '' : String(voucher.usageLimit),
      perUserLimit: String(voucher.perUserLimit ?? 1),
      startsAt: toDatetimeLocal(voucher.startsAt),
      endsAt: toDatetimeLocal(voucher.endsAt),
      active: voucher.active !== false,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleVoucherActive = async (voucher) => {
    setBusy(true);
    try {
      await api.patch(`/admin/vouchers/${voucher.id}/active`, { active: !voucher.active });
      notify(voucher.active ? 'Đã vô hiệu hóa voucher.' : 'Đã kích hoạt lại voucher.');
      await loadData();
    } catch (error) {
      setMessage({ type: 'error', text: getApiErrorMessage(error, 'Không thể đổi trạng thái voucher.') });
    } finally {
      setBusy(false);
    }
  };

  const deleteBook = async (book) => {
    const hasOrders = book.soldCount > 0;
    const message = hasOrders
      ? `"${book.title}" đã có trong đơn hàng — hệ thống sẽ ẩn sách (soft-delete). Tiếp tục?`
      : `Xóa vĩnh viễn "${book.title}"? Hành động này không thể hoàn tác.`;
    if (!window.confirm(message)) return;

    setBusy(true);
    try {
      await api.delete(`/admin/books/${book.id}`);
      notify(hasOrders ? 'Đã ẩn sách khỏi cửa hàng.' : 'Đã xóa sách.');
      if (editingBookId === book.id) {
        setBookForm(emptyBook);
        setEditingBookId(null);
      }
      await loadData();
    } catch (error) {
      setMessage({ type: 'error', text: getApiErrorMessage(error, 'Không thể xóa sách.') });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin-catalog-page">
      <div className="admin-page-heading">
        <div>
          <h2>Quản lý cửa hàng</h2>
          <p>Danh mục, sách và voucher dùng trực tiếp trong luồng demo.</p>
        </div>
        <Link to="/admin" className="btn btn-outline btn-sm">Về Dashboard</Link>
      </div>

      <div className="admin-tabs" role="tablist">
        {[
          ['books', 'Sách'], ['categories', 'Danh mục'], ['vouchers', 'Voucher'],
        ].map(([value, label]) => (
          <button key={value} type="button" className={tab === value ? 'active' : ''} onClick={() => setTab(value)}>
            {label}
          </button>
        ))}
      </div>

      {message.text && <div className={`admin-message ${message.type}`}>{message.text}</div>}

      {tab === 'categories' && (
        <section className="admin-workspace">
          <form onSubmit={submitCategory} className="admin-inline-form">
            <input value={categoryName} onChange={(event) => setCategoryName(event.target.value)} placeholder="Tên danh mục mới" required />
            <button className="btn btn-primary" disabled={busy}><Plus size={16} /> Tạo danh mục</button>
          </form>
          <div className="admin-list-grid">
            {categories.map((category) => (
              <div className="admin-list-item admin-list-item-actions" key={category.id}>
                {editingCategoryId === category.id ? (
                  <form onSubmit={submitEditCategory} className="admin-inline-form w-full">
                    <input
                      value={editCategoryName}
                      onChange={(event) => setEditCategoryName(event.target.value)}
                      placeholder="Tên danh mục"
                      required
                    />
                    <button className="btn btn-primary btn-sm" disabled={busy} type="submit">
                      <Save size={16} /> Lưu
                    </button>
                    <button className="btn btn-outline btn-sm" type="button" disabled={busy} onClick={cancelEditCategory}>
                      Hủy
                    </button>
                  </form>
                ) : (
                  <>
                    <div>
                      <strong>{category.name}</strong>
                      <span>{category.slug}</span>
                    </div>
                    <div className="admin-row-actions">
                      <button type="button" title="Sửa danh mục" onClick={() => startEditCategory(category)}>
                        <Pencil size={16} />
                      </button>
                      <button type="button" title="Xóa danh mục" onClick={() => deleteCategory(category)}>
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === 'books' && (
        <section className="admin-workspace">
          <form onSubmit={submitBook} className="admin-form-grid">
            <input value={bookForm.title} onChange={(e) => setBookForm({ ...bookForm, title: e.target.value })} placeholder="Tên sách" required />
            <input value={bookForm.author} onChange={(e) => setBookForm({ ...bookForm, author: e.target.value })} placeholder="Tác giả" required />
            <select value={bookForm.categoryId} onChange={(e) => setBookForm({ ...bookForm, categoryId: e.target.value })} required>
              <option value="">Chọn danh mục</option>
              {categories.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}
            </select>
            <input type="number" min="0" value={bookForm.price} onChange={(e) => setBookForm({ ...bookForm, price: e.target.value })} placeholder="Giá bán" required />
            <input type="number" min="0" value={bookForm.originalPrice} onChange={(e) => setBookForm({ ...bookForm, originalPrice: e.target.value })} placeholder="Giá gốc" />
            <input type="number" min="0" value={bookForm.stock} onChange={(e) => setBookForm({ ...bookForm, stock: e.target.value })} placeholder="Tồn kho" required />
            <input value={bookForm.isbn} onChange={(e) => setBookForm({ ...bookForm, isbn: e.target.value })} placeholder="ISBN" />
            <input value={bookForm.publisher} onChange={(e) => setBookForm({ ...bookForm, publisher: e.target.value })} placeholder="Nhà xuất bản" />
            <input type="number" min="1000" value={bookForm.publishedYear} onChange={(e) => setBookForm({ ...bookForm, publishedYear: e.target.value })} placeholder="Năm xuất bản" />
            <input type="number" min="1" value={bookForm.pageCount} onChange={(e) => setBookForm({ ...bookForm, pageCount: e.target.value })} placeholder="Số trang" />
            <input value={bookForm.language} onChange={(e) => setBookForm({ ...bookForm, language: e.target.value })} placeholder="Ngôn ngữ" />
            <div className="admin-cover-upload">
              <input value={bookForm.coverUrl} onChange={(e) => setBookForm({ ...bookForm, coverUrl: e.target.value })} placeholder="URL ảnh bìa (hoặc upload bên dưới)" />
              <label className="btn btn-outline btn-sm admin-upload-btn">
                <Upload size={16} />
                {coverUploading ? 'Đang tải...' : 'Upload ảnh bìa'}
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadCoverFile} disabled={coverUploading} hidden />
              </label>
              {bookForm.coverUrl && (
                <img src={bookForm.coverUrl} alt="Xem trước bìa sách" className="admin-cover-preview" />
              )}
            </div>
            <textarea value={bookForm.description} onChange={(e) => setBookForm({ ...bookForm, description: e.target.value })} placeholder="Mô tả sách" />
            <div className="admin-form-actions">
              <button className="btn btn-primary" disabled={busy}><Save size={16} /> {editingBookId ? 'Lưu thay đổi' : 'Tạo sách'}</button>
              {editingBookId && <button type="button" className="btn btn-outline" onClick={() => { setBookForm(emptyBook); setEditingBookId(null); }}>Hủy sửa</button>}
            </div>
          </form>

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Sách</th><th>Danh mục</th><th>Giá</th><th>Kho</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
              <tbody>{books.map((book) => (
                <tr key={book.id}>
                  <td><strong>{book.title}</strong><br /><span>{book.author}</span></td>
                  <td>{book.category?.name}</td><td>{book.price.toLocaleString('vi-VN')} đ</td><td>{book.stock}</td>
                  <td>{book.active ? 'Đang bán' : 'Đã ẩn'}</td>
                  <td><div className="admin-row-actions"><button type="button" title="Sửa sách" onClick={() => editBook(book)}><Pencil size={16} /></button><button type="button" title={book.active ? 'Ẩn sách' : 'Hiện sách'} onClick={() => toggleBook(book)}>{book.active ? <EyeOff size={16} /> : <Eye size={16} />}</button><button type="button" title="Xóa sách" onClick={() => deleteBook(book)}><Trash2 size={16} /></button></div></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'vouchers' && (
        <section className="admin-workspace">
          <form onSubmit={submitVoucher} className="admin-form-grid">
            <input value={voucherForm.code} onChange={(e) => setVoucherForm({ ...voucherForm, code: e.target.value.toUpperCase() })} placeholder="Mã voucher" required />
            <select value={voucherForm.type} onChange={(e) => setVoucherForm({ ...voucherForm, type: e.target.value })}><option value="FIXED">Giảm tiền</option><option value="PERCENT">Giảm phần trăm</option><option value="SHIP">Miễn phí ship</option></select>
            <input type="number" min="0" value={voucherForm.value} onChange={(e) => setVoucherForm({ ...voucherForm, value: e.target.value })} placeholder="Giá trị" required />
            <input type="number" min="0" value={voucherForm.minOrder} onChange={(e) => setVoucherForm({ ...voucherForm, minOrder: e.target.value })} placeholder="Đơn tối thiểu" required />
            <input type="number" min="0" value={voucherForm.maxDiscount} onChange={(e) => setVoucherForm({ ...voucherForm, maxDiscount: e.target.value })} placeholder="Giảm tối đa" />
            <input type="number" min="1" value={voucherForm.usageLimit} onChange={(e) => setVoucherForm({ ...voucherForm, usageLimit: e.target.value })} placeholder="Tổng lượt dùng" />
            <input type="number" min="1" value={voucherForm.perUserLimit} onChange={(e) => setVoucherForm({ ...voucherForm, perUserLimit: e.target.value })} placeholder="Lượt mỗi khách" required />
            <input type="datetime-local" value={voucherForm.startsAt} onChange={(e) => setVoucherForm({ ...voucherForm, startsAt: e.target.value })} aria-label="Bắt đầu" />
            <input type="datetime-local" value={voucherForm.endsAt} onChange={(e) => setVoucherForm({ ...voucherForm, endsAt: e.target.value })} aria-label="Kết thúc" />
            <label className="admin-checkbox-row">
              <input
                type="checkbox"
                checked={voucherForm.active}
                onChange={(e) => setVoucherForm({ ...voucherForm, active: e.target.checked })}
              />
              Kích hoạt voucher
            </label>
            <div className="admin-form-actions">
              <button className="btn btn-primary" disabled={busy}>
                {editingVoucherId ? <Save size={16} /> : <Plus size={16} />}
                {editingVoucherId ? 'Lưu thay đổi' : 'Tạo voucher'}
              </button>
              {editingVoucherId && (
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => { setVoucherForm(emptyVoucher); setEditingVoucherId(null); }}
                >
                  Hủy sửa
                </button>
              )}
            </div>
          </form>
          <div className="admin-list-grid">
            {vouchers.map((voucher) => (
              <div className="admin-list-item admin-list-item-actions" key={voucher.id}>
                <div>
                  <strong>{voucher.code}</strong>
                  <span>
                    {voucher.type} · đã dùng {voucher.usedCount}/{voucher.usageLimit ?? '∞'} · {voucher.active ? 'Đang hoạt động' : 'Đã vô hiệu'}
                  </span>
                </div>
                <div className="admin-row-actions">
                  <button type="button" title="Sửa voucher" onClick={() => editVoucher(voucher)}>
                    <Pencil size={16} />
                  </button>
                  <button
                    type="button"
                    title={voucher.active ? 'Vô hiệu hóa voucher' : 'Kích hoạt voucher'}
                    onClick={() => toggleVoucherActive(voucher)}
                    disabled={busy}
                  >
                    {voucher.active ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default AdminCatalog;
