'use client';
import useSWR from 'swr';
import { useEffect, useState, useRef } from 'react'; 

// 1. FETCHER CHỐNG CACHE
const fetcher = (url: string) => 
  fetch(`${url}?_t=${Date.now()}`, { 
    headers: {
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    }
  }).then((res) => res.json());

export default function TVDisplayPage() {
  const [currentTime, setCurrentTime] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null); 
  
  // ĐÃ SỬA: Dùng số để quản lý trạng thái màn hình
  // 0: Hiện Bảng Tivi
  // 1: Hiện Quảng cáo 1 (image_129424.png)
  // 2: Hiện Quảng cáo 2 (image_2.png)
  const [displayState, setDisplayState] = useState(0);

  // Cập nhật đồng hồ 1 giây / lần
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // ĐÃ SỬA: Logic luân phiên (Tivi 5p -> Quảng cáo 1 1p -> Tivi 5p -> Quảng cáo 2 1p)
  useEffect(() => {
    let timer: NodeJS.Timeout;
    
    if (displayState === 0) {
      // Đang chiếu TV -> Đợi 5 phút (300.000 ms), sau đó kiểm tra xem lần trước chiếu Ad nào
      // Để đơn giản, ta dùng một biến ref lưu lại Ad tiếp theo cần chiếu
      timer = setTimeout(() => {
        setDisplayState((prev) => {
           // Hàm này dùng để xác định sau 5p tivi thì bật Ad nào
           // Thủ thuật: Dùng localStorage hoặc state ngoài, ở đây dùng cách tính chẵn lẻ đơn giản
           // Nhưng để code gọn nhất, ta có chu kỳ: 0 -> 1 -> 0 -> 2 -> lặp lại
           // Vì ta chỉ có 1 state hiện tại, ta cần biết Ad tiếp theo.
           return 1; // Tạm thời set thành 1, logic lặp sẽ được quản lý ở dưới
        });
      }, 300000);
    } else if (displayState === 1) {
      // Đang chiếu Ad 1 -> Đợi 1 phút (60.000 ms) rồi quay lại TV
      timer = setTimeout(() => setDisplayState(10), 60000); // Dùng state 10 làm cờ đánh dấu TV sau Ad 1
    } else if (displayState === 10) {
       // Đang chiếu TV sau Ad 1 -> Đợi 5 phút (300.000 ms) rồi sang Ad 2
       timer = setTimeout(() => setDisplayState(2), 300000);
    } else if (displayState === 2) {
       // Đang chiếu Ad 2 -> Đợi 1 phút (60.000 ms) rồi quay lại TV (state 0)
       timer = setTimeout(() => setDisplayState(0), 60000);
    }

    return () => clearTimeout(timer);
  }, [displayState]);

  // GỌI SWR
  const { data: responseData } = useSWR('/api/admin/documents', fetcher, {
    refreshInterval: 3000, 
    refreshWhenHidden: true, 
    refreshWhenOffline: true,
    revalidateOnFocus: false,
    dedupingInterval: 0 
  });

  const rawDocuments = responseData?.data || [];
  
  // LỌC HỒ SƠ
  const documents = rawDocuments.filter((doc: any) => !doc.status?.includes('9.'));

  // HIỆU ỨNG TỰ ĐỘNG TRƯỢT LÊN / TRƯỢT XUỐNG
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    let step = 1; 
    let delay = 3000; 

    const timer = setInterval(() => {
      if (el.scrollHeight <= el.clientHeight) return;

      if (delay > 0) {
        delay -= 20; 
        return;
      }

      el.scrollTop += step;

      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 1) {
        step = -1; 
        delay = 3000; 
      }
      else if (el.scrollTop <= 0 && step === -1) {
        step = 1; 
        delay = 3000; 
      }
    }, 25); 

    return () => clearInterval(timer);
  }, [documents]); 

  const getStatusColor = (status: string) => {
    if(status?.includes('1.')) return 'bg-gray-100 text-gray-700';
    if(status?.includes('2.')) return 'bg-blue-50 text-blue-700';
    if(status?.includes('3.')) return 'bg-indigo-50 text-indigo-700';
    if(status?.includes('4.')) return 'bg-amber-50 text-amber-700';
    if(status?.includes('5.')) return 'bg-cyan-50 text-cyan-700 font-bold'; 
    if(status?.includes('6.')) return 'bg-purple-50 text-purple-700'; 
    if(status?.includes('7.')) return 'bg-pink-50 text-pink-700'; 
    if(status?.includes('8.')) return 'bg-green-600 text-white font-bold animate-pulse shadow-md'; 
    return 'bg-white';
  };

  const formatStatusForTV = (status: string) => {
    if (!status) return '';
    return status.replace(/^\d+\.\s*/, '');
  };

  const getFirstName = (fullName: string) => {
    if (!fullName || fullName === '-') return '-';
    const nameParts = fullName.trim().split(' ');
    return nameParts[nameParts.length - 1];
  };

  // Xác định ảnh nào đang được chiếu
  const getAdImageSrc = () => {
    if (displayState === 1) return "/image_129424.png";
    if (displayState === 2) return "/image_3.png"; // Thay tên file ảnh 2 của bạn vào đây
    return "";
  };

  // Cờ để ẩn/hiện lớp overlay quảng cáo
  const isAdShowing = displayState === 1 || displayState === 2;

  return (
    <>
      {/* LỚP OVERLAY QUẢNG CÁO KỸ THUẬT SỐ */}
      <div 
        className={`fixed inset-0 z-50 bg-black transition-opacity duration-1000 flex items-center justify-center ${
          isAdShowing ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        {isAdShowing && (
          <img 
            src={getAdImageSrc()} 
            alt="Quảng cáo công chứng" 
            className="w-full h-full object-contain transition-all duration-500" 
          />
        )}
      </div>

      {/* GIAO DIỆN BẢNG TIVI CŨ CHẠY BÊN DƯỚI */}
      <div className="min-h-screen bg-white text-gray-900 font-sans flex flex-col h-screen overflow-hidden">
        {/* HEADER TIVI */}
        <div className="bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center shadow-sm z-20">
          <div className="flex items-center gap-3">
            <div className="bg-blue-700 text-white px-3 py-1 rounded font-black text-xl">VPCC</div>
            <div>
              <h1 className="text-xl font-bold text-gray-800">BẢNG THEO DÕI TIẾN ĐỘ HỒ SƠ</h1>
            </div>
          </div>
          <div className="flex items-center gap-4 text-gray-600">
              <div className="text-right">
                  <div className="text-2xl font-black text-blue-700 leading-none">{currentTime}</div>
                  <div className="text-xs font-bold uppercase tracking-widest text-gray-400 mt-1">
                      {new Date().toLocaleDateString('vi-VN')}
                  </div>
              </div>
              <div className="border-l pl-4 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                  <span className="text-xs font-bold text-green-700 uppercase">Live</span>
              </div>
          </div>
        </div>

        {/* NỘI DUNG BẢNG */}
        <div className="p-6 flex-1 flex flex-col min-h-0">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden flex-1 flex flex-col relative">
            
            <div 
              ref={scrollRef} 
              className="flex-1 overflow-y-auto"
              style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }} 
            >
              <style>{`div::-webkit-scrollbar { display: none; }`}</style>
              
              <table className="w-full text-sm text-left border-collapse bg-white">
                <thead className="text-xs text-gray-600 uppercase bg-gray-50 border-b border-gray-200 sticky top-0 z-10 shadow-sm">
                  <tr>
                    <th className="px-6 py-4 w-28">Mã HS</th>
                    <th className="px-6 py-4">Khách Hàng / Nội Dung</th>
                    <th className="px-6 py-4 w-48">Phụ Trách</th>
                    <th className="px-6 py-4 w-64 text-center">Tiến Độ Hiện Tại</th>
                    <th className="px-6 py-4 w-32 text-right">Thời Gian</th>
                  </tr>
                </thead>
                
                <tbody className="divide-y divide-gray-100">
                  {!responseData ? (
                    <tr><td colSpan={5} className="text-center py-20 text-gray-400">Đang tải dữ liệu...</td></tr>
                  ) : documents.length === 0 ? (
                    <tr><td colSpan={5} className="text-center py-20 text-gray-400 font-bold">Chưa có hồ sơ nào trong ngày</td></tr>
                  ) : documents.map((doc: any) => (
                    <tr key={doc.id} className="hover:bg-blue-50/50 transition bg-white">
                      <td className="px-6 py-5 font-black text-gray-900 text-lg align-top">
                        {doc.code}
                      </td>
                      
                      <td className="px-6 py-5 space-y-1.5 align-top">
                        <div className="font-bold text-gray-800 text-base">
                            {doc.document_name || 'Hồ sơ công chứng'}
                        </div>
                        <div className="flex items-start text-sm">
                          <span className="font-bold text-gray-400 w-6 shrink-0">A:</span> 
                          <span className="font-semibold text-gray-900 truncate">Khách hàng {getFirstName(doc.customer_a)}</span>
                        </div>
                        <div className="flex items-start text-sm">
                          <span className="font-bold text-gray-400 w-6 shrink-0">B:</span> 
                          <span className="font-semibold text-gray-900 truncate">Khách hàng {getFirstName(doc.customer_b)}</span>
                        </div>
                      </td>

                      <td className="px-6 py-5 space-y-2 align-top">
                        <div className="flex items-center text-sm">
                          <span className="font-bold text-gray-400 w-12">CCV:</span> 
                          <span className="font-bold text-blue-700">{doc.notary_public || '-'}</span>
                        </div>
                        <div className="flex items-center text-sm">
                          <span className="font-bold text-gray-400 w-12">Soạn:</span> 
                          <span className="font-semibold text-gray-800">{doc.drafter || '-'}</span>
                        </div>
                        <div className="flex items-center text-sm">
                          <span className="font-bold text-gray-400 w-12">Photo:</span> 
                          <span className="font-semibold text-gray-800">{doc.clerk || '-'}</span>
                        </div>
                      </td>

                      <td className="px-6 py-5 align-top">
                        <div className={`rounded-lg px-4 py-3 text-center font-bold shadow-sm border ${getStatusColor(doc.status)} uppercase tracking-wide`}>
                            {formatStatusForTV(doc.status)}
                        </div>
                      </td>

                      <td className="px-6 py-5 text-right align-top">
                        <div className="text-lg font-black text-gray-800">
                          {new Date(doc.updated_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                        </div>
                        <div className="text-xs text-gray-500">
                            {new Date(doc.updated_at).toLocaleDateString('vi-VN')}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          
          {/* FOOTER */}
          <div className="mt-4 flex justify-between items-center text-gray-500 text-xs font-medium px-2">
              <div>© Văn Phòng Công Chứng Đức Hòa - Hệ thống theo dõi hồ sơ tự động</div>
              <div>Vui lòng liên hệ quầy thu phí nếu hồ sơ của quý khách đã ở trạng thái <span className="font-bold text-gray-700 uppercase">Thu phí và trả hồ sơ</span></div>
          </div>
        </div>
      </div>
    </>
  );
}