'use client';
import { useState } from 'react';
import useSWR from 'swr';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

const NOTARIES = ['Trần Văn Châu', 'Lê Văn Giúp', 'Trần Thanh Vũ'];
const DOC_TYPES = ['Chuyển nhượng - Mua bán', 'Tặng cho', 'Thuê - Mượn', 'Thế chấp', 'Cầm cố', 'Bảo lãnh', 'Ủy quyền', 'Chuyển đổi - Trao đổi', 'Góp vốn', 'Di chúc', 'Thừa kế', 'Tài sản vợ chồng', 'Vay', 'Giao dịch khác'];
const DRAFTERS = ['Lê Trần Thiện Toàn', 'Trần Quỳnh Hương', 'Nguyễn Thị Kim Thoa', 'Trần Hồng Ngọc', 'Nguyễn Thị Thu Thủy', 'Trần Lệ Xuân', 'Nguyễn Tâm Lý Em', 'Phạm Tiến Dương'];
const CLERKS = ['Trần Văn Hòa', 'Nguyễn Văn Nhanh', 'Trần Văn Khanh', 'Ngô Ngọc Toàn', 'Trần Trường Huy', 'Hà Thanh Tùng','Lê Trần Thiện Thắng', 'Trần Lệ Xuân'];

const STATUSES = [
  '1. Tiếp nhận yêu cầu', '2. Soạn thảo', '3. Photo', 
  '4. Khách ký', '5. In lời chứng', '6. Công chứng viên ký', '7. Đóng dấu', '8. Thu phí và trả hồ sơ', '9. Hoàn thành'
];

const BANKS = [
  'Sacombank', 'Nam A Bank', 'BVBank', 'MB Bank', 'MTV Shinhan', 
  'Agribank', 'Vietcombank', 'TP Bank', 'VietBank', 'SaigonBank', 
  'OCB', 'Vietinbank', 'BIDV', 'Techcombank'
];

export default function AdminPage() {
  const [formData, setFormData] = useState({
    code: '', notary_public: '', document_name: '', customer_a: '',
    customer_b: '', content: '', note: '', drafter: '', clerk: '',
    status: '1. Tiếp nhận yêu cầu' 
  });
  const [message, setMessage] = useState({ type: '', text: '' });
  const [editingId, setEditingId] = useState<any>(null); 
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [sortConfig, setSortConfig] = useState<{key: string | null, direction: 'asc' | 'desc'}>({ key: null, direction: 'asc' });

  const { data: responseData, mutate } = useSWR('/api/admin/documents', fetcher, {
    refreshInterval: 2000, 
    revalidateOnFocus: true,
  });
  
  const rawDocuments = responseData?.data || [];
  
  const searchedDocs = rawDocuments.filter((doc: any) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    
    // Thông tin cơ bản
    const customerA = (doc.customer_a || '').toLowerCase();
    const customerB = (doc.customer_b || '').toLowerCase();
    const code = (doc.code || '').toLowerCase();
    const docName = (doc.document_name || '').toLowerCase();
    
    // Thông tin nhân sự
    const notaryPublic = (doc.notary_public || '').toLowerCase();
    const drafter = (doc.drafter || '').toLowerCase();
    const clerk = (doc.clerk || '').toLowerCase();
    
    // ĐÃ THÊM: Trạng thái tiến độ
    const status = (doc.status || '').toLowerCase();

    return (
      customerA.includes(term) || 
      customerB.includes(term) || 
      code.includes(term) || 
      docName.includes(term) ||
      notaryPublic.includes(term) || 
      drafter.includes(term) ||      
      clerk.includes(term) ||
      status.includes(term) // Cho phép tìm kiếm theo trạng thái (VD: gõ "9" hoặc "hoàn thành")
    );
  });
  
  let documents = [...searchedDocs];
  if (sortConfig.key) {
    documents.sort((a, b) => {
      const aVal = String(a[sortConfig.key!] || '').toLowerCase();
      const bVal = String(b[sortConfig.key!] || '').toLowerCase();
      
      return sortConfig.direction === 'asc' 
        ? aVal.localeCompare(bVal, undefined, { numeric: true })
        : bVal.localeCompare(aVal, undefined, { numeric: true });
    });
  } else {
    const activeDocs = documents.filter((doc: any) => !doc.status?.includes('9.'));
    const completedDocs = documents.filter((doc: any) => doc.status?.includes('9.'));
    documents = [...activeDocs, ...completedDocs];
  }

  const handleSort = (key: string) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    if (sortConfig.key === key && sortConfig.direction === 'desc') {
      setSortConfig({ key: null, direction: 'asc' });
      return;
    }
    setSortConfig({ key, direction });
  };

  const handleChange = (e: any) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    setMessage({ type: '', text: '' });

    const method = editingId ? 'PUT' : 'POST';
    const payload = editingId ? { ...formData, id: editingId } : formData;

    const res = await fetch('/api/admin/documents', {
      method: method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();

    if (res.ok) {
      setMessage({ type: 'success', text: editingId ? 'Cập nhật thành công!' : 'Tạo hồ sơ thành công!' });
      handleCloseForm(); 
      mutate(); 
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    } else {
      setMessage({ type: 'error', text: data.error || 'Có lỗi xảy ra.' });
    }
  };

  const handleOpenCreateForm = () => {
    setEditingId(null);
    setFormData({ 
      code: '', notary_public: '', document_name: '', customer_a: '', 
      customer_b: '', content: '', note: '', drafter: '', clerk: '', 
      status: '1. Tiếp nhận yêu cầu' 
    });
    setIsFormOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEditClick = (doc: any) => {
    setEditingId(doc.id);
    setFormData({
      code: doc.code, notary_public: doc.notary_public || '', document_name: doc.document_name || '',
      customer_a: doc.customer_a || '', customer_b: doc.customer_b || '', content: doc.content || '',
      note: doc.note || '', drafter: doc.drafter || '', clerk: doc.clerk || '',
      status: doc.status || '1. Tiếp nhận yêu cầu' 
    });
    setIsFormOpen(true); 
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingId(null);
    setFormData({ 
      code: '', notary_public: '', document_name: '', customer_a: '', 
      customer_b: '', content: '', note: '', drafter: '', clerk: '', 
      status: '1. Tiếp nhận yêu cầu' 
    });
  };

  const handleDelete = async (id: any) => {
    if (window.confirm("CẢNH BÁO: Xóa hồ sơ này vĩnh viễn?")) {
      await fetch(`/api/admin/documents?id=${id}`, { method: 'DELETE' });
      mutate();
    }
  };

  const handleQuickStatusChange = async (id: any, currentNote: any, newStatus: any) => {
    await fetch('/api/admin/documents', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status: newStatus, note: currentNote }),
    });
    mutate();
  };

  const handleNextStatus = (doc: any) => {
    const currentIndex = STATUSES.indexOf(doc.status);
    if (currentIndex !== -1 && currentIndex < STATUSES.length - 1) {
      const nextStatus = STATUSES[currentIndex + 1];
      handleQuickStatusChange(doc.id, doc.note, nextStatus);
    }
  };

  const handleQuickNoteChange = async (id: any, currentStatus: any, newNote: any) => {
    await fetch('/api/admin/documents', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status: currentStatus, note: newNote }),
    });
    mutate();
  };

  const getStatusColor = (status: any) => {
    if(status?.includes('1.')) return 'bg-slate-100 text-slate-700 border-slate-200';
    if(status?.includes('2.')) return 'bg-blue-50 text-blue-700 border-blue-200';
    if(status?.includes('3.')) return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    if(status?.includes('4.')) return 'bg-amber-50 text-amber-700 border-amber-200';
    if(status?.includes('5.')) return 'bg-cyan-50 text-cyan-700 font-bold border-cyan-200';
    if(status?.includes('6.')) return 'bg-purple-50 text-purple-700 border-purple-200';
    if(status?.includes('7.')) return 'bg-pink-50 text-pink-700 border-pink-200';
    if(status?.includes('8.')) return 'bg-emerald-50 text-emerald-700 font-bold border-emerald-200';
    if(status?.includes('9.')) return 'bg-slate-200 text-slate-600 font-bold border-slate-300';
    return 'bg-white border-slate-200';
  };

  const renderSortIcon = (columnKey: string) => {
    if (sortConfig.key !== columnKey) return <span className="text-slate-300 font-bold ml-1.5 opacity-0 group-hover:opacity-100 transition-opacity">↕</span>;
    return sortConfig.direction === 'asc' ? <span className="text-indigo-600 font-black ml-1.5 drop-shadow-sm">↑</span> : <span className="text-indigo-600 font-black ml-1.5 drop-shadow-sm">↓</span>;
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] p-4 font-sans selection:bg-indigo-100 selection:text-indigo-900">
      <div className="max-w-7xl mx-auto space-y-4">
        
        {/* HEADER & TOP BAR */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center bg-white p-5 rounded-2xl shadow-[0_4px_20px_rgb(0,0,0,0.03)] border border-slate-100 gap-5">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center shadow-md shadow-indigo-200">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div>
              <h1 className="text-2xl font-black bg-clip-text text-transparent bg-gradient-to-r from-slate-800 to-slate-600 tracking-tight">
                Quản Lý Tiến Độ Hồ Sơ
              </h1>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Đồng bộ Real-time</span>
              </div>
            </div>
          </div>
          
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 w-full lg:w-auto">
            
            {/* SEARCH BAR */}
            <div className="relative w-full sm:w-72 group">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-slate-400 group-focus-within:text-indigo-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <input
                type="text"
                placeholder="Tìm khách hàng, mã HS..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-9 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-base text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
              />
              {searchTerm && (
                <button 
                  onClick={() => setSearchTerm('')}
                  className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-rose-500 transition-colors"
                >
                  <div className="bg-slate-200 hover:bg-rose-100 p-1 rounded-full">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </div>
                </button>
              )}
            </div>

            {!isFormOpen && (
              <button 
                onClick={handleOpenCreateForm}
                className="bg-slate-900 hover:bg-indigo-600 text-white text-base font-bold px-5 py-2.5 rounded-xl shadow-md shadow-slate-900/10 hover:shadow-indigo-600/20 transition-all flex items-center justify-center gap-2 shrink-0"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                </svg>
                Tạo Hồ Sơ Mới
              </button>
            )}
          </div>
        </div>

        {/* THÔNG BÁO FLOAT */}
        {message.text && (
          <div className={`fixed bottom-6 right-6 z-50 px-6 py-4 rounded-xl text-base font-bold shadow-xl flex items-center gap-2 animate-bounce ${message.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-emerald-500/10' : 'bg-rose-50 text-rose-700 border border-rose-200 shadow-rose-500/10'}`}>
            {message.type === 'success' ? '✨' : '⚠️'} {message.text}
          </div>
        )}

        {/* BẢNG NHẬP LIỆU */}
        {isFormOpen && (
          <div className={`bg-white/90 backdrop-blur-md rounded-2xl shadow-[0_10px_40px_-10px_rgba(0,0,0,0.05)] border border-white p-6 md:p-8 animate-fadeIn relative overflow-hidden`}>
            <div className={`absolute top-0 right-0 w-48 h-48 bg-gradient-to-br ${editingId ? 'from-amber-200/20' : 'from-indigo-200/20'} rounded-full blur-2xl -z-10 transform translate-x-1/2 -translate-y-1/2`}></div>

            <div className="flex justify-between items-center mb-8">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${editingId ? 'bg-amber-100 text-amber-600' : 'bg-indigo-100 text-indigo-600'}`}>
                  {editingId ? (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                  )}
                </div>
                <h2 className="text-xl font-black text-slate-800">
                  {editingId ? 'Cập Nhật Hồ Sơ Hiện Tại' : 'Khởi Tạo Hồ Sơ Mới'}
                </h2>
              </div>
              <button onClick={handleCloseForm} className="w-10 h-10 bg-slate-100 hover:bg-rose-100 text-slate-500 hover:text-rose-600 rounded-lg flex items-center justify-center transition-all">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              <div className="space-y-4 bg-slate-50/50 p-5 rounded-xl border border-slate-100/50">
                <div className="font-bold text-xs text-indigo-500 uppercase tracking-widest mb-2 border-b border-indigo-100 pb-2">1. Phân loại</div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5 ml-1 uppercase">Loại Hồ Sơ</label>
                  <select name="document_name" value={formData.document_name} onChange={handleChange} className="w-full bg-white border border-slate-200 rounded-lg px-4 py-2.5 text-base text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium appearance-none shadow-sm">
                    <option value="">-- Lựa chọn --</option>
                    {DOC_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5 ml-1 uppercase">Công Chứng Viên</label>
                  <select name="notary_public" value={formData.notary_public} onChange={handleChange} className="w-full bg-white border border-slate-200 rounded-lg px-4 py-2.5 text-base text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium appearance-none shadow-sm">
                    <option value="">-- Chỉ định CCV --</option>
                    {NOTARIES.map(n => <option key={n} value={n}>{n}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5 ml-1 uppercase">Trạng Thái Bắt Đầu</label>
                  <select name="status" value={formData.status} onChange={handleChange} className="w-full bg-white border border-slate-200 rounded-lg px-4 py-2.5 text-base text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-bold text-indigo-700 appearance-none shadow-sm">
                    {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>

              <div className="space-y-4 bg-slate-50/50 p-5 rounded-xl border border-slate-100/50">
                <div className="font-bold text-xs text-emerald-500 uppercase tracking-widest mb-2 border-b border-emerald-100 pb-2">2. Chủ thể</div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5 ml-1 uppercase">Khách Hàng A</label>
                  <input 
                    name="customer_a" type="text" list={formData.document_name === 'Thế chấp' ? 'bank-list' : undefined}
                    placeholder={formData.document_name === 'Thế chấp' ? "Nhập tên Ngân hàng..." : "Bên Bán / Bên Tặng Cho..."} 
                    value={formData.customer_a} onChange={handleChange} 
                    className="w-full bg-white border border-slate-200 rounded-lg px-4 py-2.5 text-base text-slate-800 placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all font-medium shadow-sm" 
                  />
                  {formData.document_name === 'Thế chấp' && (
                    <datalist id="bank-list">{BANKS.map(bank => <option key={bank} value={bank} />)}</datalist>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5 ml-1 uppercase">Khách Hàng B</label>
                  <input name="customer_b" type="text" placeholder="Bên Mua / Bên Nhận..." value={formData.customer_b} onChange={handleChange} className="w-full bg-white border border-slate-200 rounded-lg px-4 py-2.5 text-base text-slate-800 placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all font-medium shadow-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5 ml-1 uppercase">Tóm tắt nội dung</label>
                  <input name="content" type="text" placeholder="Thửa đất số..., Giấy đăng ký..." value={formData.content} onChange={handleChange} className="w-full bg-white border border-slate-200 rounded-lg px-4 py-2.5 text-base text-slate-800 placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all font-medium shadow-sm" />
                </div>
              </div>

              <div className="space-y-4 bg-slate-50/50 p-5 rounded-xl border border-slate-100/50">
                <div className="font-bold text-xs text-amber-500 uppercase tracking-widest mb-2 border-b border-amber-100 pb-2">3. Trách nhiệm</div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5 ml-1 uppercase">NV Soạn Thảo</label>
                  <select name="drafter" value={formData.drafter} onChange={handleChange} className="w-full bg-white border border-slate-200 rounded-lg px-4 py-2.5 text-base text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all font-medium appearance-none shadow-sm">
                    <option value="">-- Phân công --</option>
                    {DRAFTERS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5 ml-1 uppercase">NV Photo</label>
                  <select name="clerk" value={formData.clerk} onChange={handleChange} className="w-full bg-white border border-slate-200 rounded-lg px-4 py-2.5 text-base text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all font-medium appearance-none shadow-sm">
                    <option value="">-- Phân công --</option>
                    {CLERKS.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5 ml-1 uppercase">Ghi chú Nội bộ</label>
                  <input name="note" type="text" placeholder="Lưu ý khách..." value={formData.note} onChange={handleChange} className="w-full bg-amber-50/50 border border-amber-200 rounded-lg px-4 py-2.5 text-base text-slate-800 placeholder-amber-700/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all font-medium shadow-sm" />
                </div>
              </div>

              <div className="md:col-span-3 flex justify-end gap-4 mt-2 pt-6 border-t border-slate-100">
                <button type="button" onClick={handleCloseForm} className="bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 font-bold px-8 py-3 rounded-xl text-base transition-all shadow-sm">
                  Đóng / Hủy
                </button>
                <button type="submit" className={`${editingId ? 'bg-amber-500 hover:bg-amber-600 shadow-amber-500/20' : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/20'} text-white font-bold px-10 py-3 rounded-xl text-base transition-all shadow-md flex items-center gap-2`}>
                  {editingId ? 'LƯU CẬP NHẬT' : 'TẠO HỒ SƠ'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* BẢNG THEO DÕI */}
        <div className="bg-white rounded-2xl shadow-[0_4px_20px_rgb(0,0,0,0.03)] border border-slate-100 overflow-hidden relative">
          <div className="overflow-x-auto pb-2">
            <table className="w-full text-left align-top min-w-[1250px]">
              <thead className="text-xs text-slate-500 uppercase bg-slate-50/80 backdrop-blur-sm border-b border-slate-200 select-none sticky top-0 z-10">
                <tr>
                  <th 
                    className="px-5 py-4 w-28 cursor-pointer hover:bg-slate-200/50 transition-colors group"
                    onClick={() => handleSort('code')}
                  >
                    <div className="flex items-center font-bold tracking-wider text-slate-700">
                      MÃ HS {renderSortIcon('code')}
                    </div>
                  </th>
                  
                  <th className="px-5 py-4 font-bold tracking-wider">Khách Hàng & Nội Dung</th>
                  <th className="px-5 py-4 font-bold tracking-wider">Phân Công</th>
                  
                  <th 
                    className="px-5 py-4 w-72 cursor-pointer hover:bg-slate-200/50 transition-colors group"
                    onClick={() => handleSort('status')}
                  >
                    <div className="flex items-center font-bold tracking-wider text-slate-700">
                      Tiến Độ & Cảnh Báo {renderSortIcon('status')}
                    </div>
                  </th>
                  
                  <th className="px-5 py-4 w-32 font-bold tracking-wider">Ghi Nhận</th>
                  <th className="px-5 py-4 text-center w-32 font-bold tracking-wider">Tác Vụ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {!responseData ? (
                  <tr><td colSpan={6} className="text-center py-10 text-slate-400 font-medium animate-pulse text-base">Đang đồng bộ...</td></tr>
                ) : documents.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-12">
                      <div className="inline-flex flex-col items-center">
                        <div className="w-14 h-14 bg-slate-50 rounded-full flex items-center justify-center mb-3">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                        </div>
                        <span className="text-slate-500 font-semibold text-base">Không có hồ sơ nào</span>
                      </div>
                    </td>
                  </tr>
                ) : documents.map((doc: any) => (
                  <tr key={doc.id} className={`hover:bg-slate-50 transition-colors group ${doc.status?.includes('9.') ? 'opacity-60 bg-slate-50/50 hover:opacity-100' : ''}`}>
                    <td className="px-5 py-4">
                      <div className="font-black text-slate-800 text-lg">{doc.code}</div>
                    </td>
                    
                    <td className="px-5 py-4 space-y-2">
                      <div className="inline-flex items-center px-2.5 py-1 rounded text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-100/50">
                        {doc.document_name || 'Chưa phân loại'}
                      </div>
                      
                      <div className="flex flex-col gap-1.5 mt-1.5">
                        <div className="flex items-start text-sm">
                          <span className="font-black text-slate-400 w-6 shrink-0 mt-0.5">A:</span> 
                          <span className="font-bold text-slate-800">{doc.customer_a || '-'}</span>
                        </div>
                        <div className="flex items-start text-sm">
                          <span className="font-black text-slate-400 w-6 shrink-0 mt-0.5">B:</span> 
                          <span className="font-bold text-slate-800">{doc.customer_b || '-'}</span>
                        </div>
                      </div>
                      
                      {doc.content && (
                        <div className="text-sm text-slate-500 mt-2 font-medium bg-slate-50/80 p-2 rounded border border-slate-100">
                          {doc.content}
                        </div>
                      )}
                    </td>

                    <td className="px-5 py-4 space-y-3">
                      <div className="flex items-center text-sm">
                        <span className="font-bold text-slate-400 w-12 text-xs uppercase tracking-wider">CCV</span> 
                        <span className="font-black text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100/50">{doc.notary_public || '-'}</span>
                      </div>
                      <div className="flex items-center text-sm">
                        <span className="font-bold text-slate-400 w-12 text-xs uppercase tracking-wider">Soạn</span> 
                        <span className="font-bold text-slate-700">{doc.drafter || '-'}</span>
                      </div>
                      <div className="flex items-center text-sm">
                        <span className="font-bold text-slate-400 w-12 text-xs uppercase tracking-wider">Photo</span> 
                        <span className="font-bold text-slate-700">{doc.clerk || '-'}</span>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2 mb-3">
                        <select
                          value={doc.status}
                          onChange={(e) => handleQuickStatusChange(doc.id, doc.note, e.target.value)}
                          className={`flex-1 border rounded-lg px-3 py-2.5 font-bold text-sm focus:ring-2 focus:ring-indigo-500/20 outline-none cursor-pointer appearance-none shadow-sm transition-all ${getStatusColor(doc.status)}`}
                          style={{ backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`, backgroundPosition: 'right 0.5rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em 1.25em', paddingRight: '2rem' }}
                        >
                          {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>

                        {STATUSES.indexOf(doc.status) < STATUSES.length - 1 && (
                          <button
                            onClick={() => handleNextStatus(doc)}
                            title="Đẩy sang bước tiếp theo"
                            className="bg-white hover:bg-indigo-600 text-indigo-600 hover:text-white w-8 h-8 rounded-lg shadow-sm flex items-center justify-center border border-indigo-200 hover:border-indigo-600 shrink-0 transition-colors"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M13 5l7 7-7 7M5 5l7 7-7 7" /></svg>
                          </button>
                        )}
                      </div>

                      <div className="relative group/note">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-slate-400 group-focus-within/note:text-amber-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                        </div>
                        <input 
                          type="text"
                          defaultValue={doc.note || ''}
                          onBlur={(e) => { if (e.target.value !== doc.note) handleQuickNoteChange(doc.id, doc.status, e.target.value); }}
                          className="w-full bg-slate-50 border border-slate-200 hover:border-slate-300 focus:bg-amber-50/30 focus:border-amber-400 focus:ring-2 focus:ring-amber-400/10 rounded-lg pl-9 pr-3 py-2.5 text-sm font-medium text-slate-700 placeholder-slate-400 transition-all outline-none"
                          placeholder="Nhập ghi chú..."
                        />
                      </div>
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-500 font-medium">
                      <div className="font-black text-slate-800 text-base mb-1">
                        {new Date(doc.updated_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                      </div>
                      <div className="text-xs text-slate-400">
                        {new Date(doc.updated_at).toLocaleDateString('vi-VN')}
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center justify-center gap-2">
                        <button 
                          onClick={() => handleEditClick(doc)} 
                          title="Sửa hồ sơ"
                          className="p-2 bg-slate-50 text-indigo-600 hover:bg-indigo-600 hover:text-white rounded-lg transition-colors border border-slate-200 hover:border-indigo-600 shadow-sm"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                        </button>

                        <button 
                          onClick={() => handleDelete(doc.id)} 
                          title="Xóa hồ sơ"
                          className="p-2 bg-slate-50 text-rose-500 hover:bg-rose-500 hover:text-white rounded-lg transition-colors border border-slate-200 hover:border-rose-500 shadow-sm"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        
      </div>
    </div>
  );
}