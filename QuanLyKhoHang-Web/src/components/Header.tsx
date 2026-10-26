import React from 'react';
import { Search, Bell, RefreshCw } from 'lucide-react';
import { useApp } from '../context/AppContext';

const titles: Record<string, string> = {
  dashboard: 'Tổng quan hệ thống',
  products:  'Danh mục Sản phẩm',
  import:    'Phiếu Nhập kho',
  export:    'Phiếu Xuất kho',
  inventory: 'Báo cáo tồn kho & IMEI',
  approvals: 'Duyệt phiếu & Nhà cung cấp',
  reports:   'Báo cáo & Chốt sổ',
  suppliers: 'Quản lý Nhà cung cấp',
  monthLock: 'Khóa sổ kỳ kế toán',
  staff:     'Nhân viên & Phân quyền',
  audit:     'Nhật ký kiểm toán',
};

interface HeaderProps {
  search?: string;
  onSearch?: (val: string) => void;
}

export default function Header({ search = '', onSearch = () => {} }: HeaderProps) {
  const { page, receipts, refreshData, loading, showToast } = useApp();
  const pendingCount = (receipts || []).filter(r => r.status === 'CHO_DUYET' || r.rawStatus === 'CHO_DUYET').length;

  return (
    <header style={{
      height: 64,
      borderBottom: '1px solid rgba(148,163,184,.07)',
      background: 'rgba(8,14,30,.85)',
      backdropFilter: 'blur(20px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 28px',
      gap: 20,
      flexShrink: 0,
      position: 'sticky',
      top: 0,
      zIndex: 50,
    }}>
      {/* Left: page title */}
      <div>
        <h1 style={{ fontSize: 16, fontWeight: 700, color: '#f1f5f9', margin: 0, letterSpacing: '-0.2px' }}>
          {titles[page] || 'Quản lý kho'}
        </h1>
      </div>

      {/* Center: search */}
      <div style={{ flex: 1, maxWidth: 380, position: 'relative' }}>
        <Search size={14} style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: '#475569' }} />
        <input
          className="input-dark"
          style={{ paddingLeft: 36, paddingTop: 8, paddingBottom: 8, fontSize: 13 }}
          placeholder="Tìm kiếm mã phiếu, SKU, sản phẩm..."
          value={search}
          onChange={e => onSearch(e.target.value)}
        />
      </div>

      {/* Right: actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        {/* Refresh button */}
        <button
          onClick={async () => {
            await refreshData();
            showToast('Đã làm mới dữ liệu từ máy chủ Backend!', 'info');
          }}
          disabled={loading}
          title="Đồng bộ lại từ Backend"
          style={{
            background: 'rgba(255,255,255,.05)',
            border: '1px solid rgba(255,255,255,.08)',
            color: '#94a3b8',
            width: 36, height: 36, borderRadius: 10,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer',
            transition: 'all .2s',
          }}
          onMouseOver={e => e.currentTarget.style.color = '#fff'}
          onMouseOut={e => e.currentTarget.style.color = '#94a3b8'}
        >
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
        </button>

        {/* Bell */}
        <button
          onClick={() => showToast(`Có ${pendingCount} phiếu kho đang chờ phê duyệt!`, pendingCount > 0 ? 'warning' : 'info')}
          style={{
            position: 'relative',
            background: 'rgba(255,255,255,.05)',
            border: '1px solid rgba(255,255,255,.08)',
            color: '#94a3b8',
            width: 36, height: 36, borderRadius: 10,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer',
            transition: 'all .2s',
          }}
          onMouseOver={e => e.currentTarget.style.color = '#fff'}
          onMouseOut={e => e.currentTarget.style.color = '#94a3b8'}
        >
          <Bell size={15} />
          {pendingCount > 0 && (
            <span style={{
              position: 'absolute', top: 5, right: 5,
              width: 8, height: 8, borderRadius: '50%',
              background: '#f43f5e',
              boxShadow: '0 0 6px #f43f5e',
            }} />
          )}
        </button>
      </div>
    </header>
  );
}
