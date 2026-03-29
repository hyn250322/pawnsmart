
import React, { useState, useEffect } from 'react';
import { ShopSettings } from '../types';
import { Save, Store, MapPin, Phone, FileText, Image as ImageIcon, Moon, Sun, Monitor, Upload, X, Database, Download, RefreshCw, AlertCircle } from 'lucide-react';
import { DataService } from '../services/dataService';

interface SettingsProps {
  settings: ShopSettings;
  onUpdateSettings: (newSettings: ShopSettings) => void;
  // Fix: Added userId to props to support database operations
  userId: string;
}

const Settings: React.FC<SettingsProps> = ({ settings, onUpdateSettings, userId }) => {
  const [formData, setFormData] = useState<ShopSettings>(settings);
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    setFormData(settings);
  }, [settings]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target as HTMLInputElement;
    const checked = (e.target as HTMLInputElement).checked;

    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    setIsSaved(false);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
        if (file.size > 2 * 1024 * 1024) {
            alert("File ảnh quá lớn! Vui lòng chọn ảnh dưới 2MB.");
            return;
        }
        const reader = new FileReader();
        reader.onloadend = () => {
            setFormData(prev => ({ ...prev, logoUrl: reader.result as string }));
            setIsSaved(false);
        };
        reader.readAsDataURL(file);
    }
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      // Fix: Added async to handle async DataService.importData
      reader.onload = async (event) => {
        const content = event.target?.result as string;
        // Fix: Pass userId and await the importData call
        if (await DataService.importData(content, userId)) {
          alert("Khôi phục dữ liệu thành công! Ứng dụng sẽ tải lại.");
          window.location.reload();
        } else {
          alert("File không hợp lệ hoặc bị hỏng.");
        }
      };
      reader.readAsText(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings(formData);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20">
      <div>
          <h2 className="text-2xl font-black text-slate-800 tracking-tight uppercase">Cài đặt hệ thống</h2>
          <p className="text-sm font-medium text-slate-500 mt-1">Cấu hình cửa hàng và quản lý cơ sở dữ liệu</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Thông tin cửa hàng */}
        <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 p-8">
            <h3 className="text-sm font-black uppercase text-slate-400 tracking-widest mb-6 flex items-center gap-2">
                <Store className="w-4 h-4 text-blue-500" /> Thông tin cửa hàng
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Tên cửa hàng</label>
                    <input type="text" name="shopName" value={formData.shopName} onChange={handleChange} className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-3.5 font-bold text-slate-700 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all" required />
                </div>
                <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Số điện thoại</label>
                    <input type="text" name="phone" value={formData.phone} onChange={handleChange} className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-3.5 font-bold text-slate-700 outline-none focus:ring-2 focus:ring-blue-500/20 transition-all" />
                </div>
                <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Mã số thuế</label>
                    <input type="text" name="taxId" value={formData.taxId} onChange={handleChange} className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-3.5 font-bold text-slate-700 outline-none focus:ring-2 focus:ring-blue-500/20 transition-all" />
                </div>
            </div>
        </div>

        {/* Quản lý Dữ liệu - QUAN TRỌNG */}
        <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 p-8">
            <h3 className="text-sm font-black uppercase text-slate-400 tracking-widest mb-6 flex items-center gap-2">
                <Database className="w-4 h-4 text-amber-500" /> An toàn dữ liệu & Sao lưu
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 hover:border-blue-200 transition-all group">
                    <div className="flex items-center gap-4 mb-4">
                        <div className="p-3 bg-blue-500 text-white rounded-xl shadow-lg shadow-blue-100">
                            <Download className="w-5 h-5" />
                        </div>
                        <div>
                            <p className="font-black text-slate-800 text-sm">Sao lưu (Backup)</p>
                            <p className="text-[10px] font-bold text-slate-400">Tải toàn bộ dữ liệu về máy tính</p>
                        </div>
                    </div>
                    {/* Fix: Passed userId and handle async call */}
                    <button type="button" onClick={() => DataService.exportData(userId)} className="w-full py-2.5 bg-white border border-slate-200 rounded-xl font-black text-xs text-blue-600 hover:bg-blue-600 hover:text-white transition-all shadow-sm">
                        XUẤT FILE .JSON
                    </button>
                </div>

                <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 hover:border-emerald-200 transition-all group">
                    <div className="flex items-center gap-4 mb-4">
                        <div className="p-3 bg-emerald-500 text-white rounded-xl shadow-lg shadow-emerald-100">
                            <RefreshCw className="w-5 h-5" />
                        </div>
                        <div>
                            <p className="font-black text-slate-800 text-sm">Phục hồi (Restore)</p>
                            <p className="text-[10px] font-bold text-slate-400">Ghi đè dữ liệu từ file backup</p>
                        </div>
                    </div>
                    <label className="block w-full text-center py-2.5 bg-white border border-slate-200 rounded-xl font-black text-xs text-emerald-600 hover:bg-emerald-600 hover:text-white transition-all shadow-sm cursor-pointer">
                        CHỌN FILE BACKUP
                        <input type="file" accept=".json" className="hidden" onChange={handleImport} />
                    </label>
                </div>
            </div>

            <div className="mt-6 p-4 bg-rose-50 border border-rose-100 rounded-2xl flex items-start gap-4">
                <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                <div>
                    <p className="text-xs font-black text-rose-700 uppercase tracking-tight">Khu vực nguy hiểm</p>
                    <p className="text-[11px] font-bold text-rose-500/80 mb-3">Xóa toàn bộ dữ liệu và đưa ứng dụng về trạng thái ban đầu. Hãy sao lưu trước khi thực hiện!</p>
                    {/* Fix: Added userId and handle async call correctly */}
                    <button type="button" onClick={async () => { if(confirm("XÓA SẠCH DỮ LIỆU?\nHành động này không thể hoàn tác!")) { await DataService.clearAll(userId); window.location.reload(); } }} className="text-[10px] font-black text-rose-600 underline decoration-2 underline-offset-4 hover:text-rose-800">
                        XÓA TOÀN BỘ CƠ SỞ DỮ LIỆU
                    </button>
                </div>
            </div>
        </div>

        <div className="flex justify-end gap-4">
            <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white px-10 py-4 rounded-2xl font-black text-sm shadow-xl shadow-blue-200 flex items-center gap-2 transition-all active:scale-95">
                <Save className="w-5 h-5" /> {isSaved ? 'ĐÃ LƯU THÀNH CÔNG' : 'LƯU TẤT CẢ THAY ĐỔI'}
            </button>
        </div>
      </form>
    </div>
  );
};

export default Settings;
