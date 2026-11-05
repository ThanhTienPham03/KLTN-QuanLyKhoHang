import React from 'react';
import {
  LayoutDashboard, Package, ClipboardCheck,
  FileSpreadsheet, Users, LogOut, Boxes,
  Keyboard, ChevronRight, Activity, LucideIcon,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

interface NavItem {
  key: string;
  label: string;
  icon: LucideIcon;
  role: 'ALL' | 'QUAN_LY_KHO';
}

const NAV: NavItem[] = [
  { key: 'dashboard', label: 'Tổng quan',          icon: LayoutDashboard, role: 'ALL' },
  { key: 'products',  label: 'Danh mục Sản phẩm',  icon: Package,         role: 'ALL' },
  { key: 'inventory', label: 'Nhập / Xuất & IMEI',  icon: Keyboard,        role: 'ALL' },
  { key: 'approvals', label: 'Duyệt phiếu & NCC',   icon: ClipboardCheck,  role: 'QUAN_LY_KHO' },
  { key: 'reports',   label: 'Báo cáo & Chốt sổ',   icon: FileSpreadsheet, role: 'QUAN_LY_KHO' },
  { key: 'staff',     label: 'Nhân viên & Nhật ký', icon: Users,           role: 'QUAN_LY_KHO' },
];

interface SidebarProps {
  onLogout?: () => void;
}

export default function Sidebar({ onLogout }: SidebarProps) {
  const { page, setPage, currentUser, logout } = useApp();

  const isManager = currentUser?.role === 'QUAN_LY_KHO';
  const roleName = isManager ? 'Quản lý kho' : 'Nhân viên kho';

  const getInitials = (name?: string) => {
    if (!name) return 'WMS';
    const parts = name.trim().split(' ');
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const handleLogout = () => {
    if (onLogout) {
      onLogout();
    } else {
      logout();
    }
  };

  return (
    <aside style={{
      width: 260,
      minWidth: 260,
      height: '100vh',
      background: 'linear-gradient(180deg, #080f24 0%, #060d1f 100%)',
      borderRight: '1px solid rgba(148,163,184,.07)',
      display: 'flex',
      flexDirection: 'column',
      overflowY: 'auto',
      flexShrink: 0,
    }}>
      {/* Logo */}
      <div style={{ padding: '22px 20px 18px', borderBottom: '1px solid rgba(148,163,184,.07)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 40, height: 40, borderRadius: 12,
            background: 'linear-gradient(135deg,#6366f1,#8b5cf6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 4px 15px rgba(99,102,241,.4)',
            flexShrink: 0,
          }}>
            <Boxes size={20} color="#fff" />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15, color: '#f1f5f9', letterSpacing: '-0.2px' }}>TechWMS Pro</div>
            <div style={{ fontSize: 11, color: '#475569', marginTop: 1 }}>Quản lý kho công nghệ</div>
          </div>
        </div>

        {/* Backend status pill */}
        <div style={{
          marginTop: 12,
          padding: '4px 10px',
          borderRadius: 20,
          background: 'rgba(34,197,94,.1)',
          border: '1px solid rgba(34,197,94,.25)',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          fontSize: 10.5,
          fontWeight: 600,
          color: '#4ade80',
        }}>
          <Activity size={12} />
          <span>Spring Boot: ĐÃ KẾT NỐI</span>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ padding: '14px 12px', flex: 1 }}>
        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', color: '#334155', textTransform: 'uppercase', padding: '0 8px 10px' }}>
          Chức năng hệ thống
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          {NAV.map(({ key, label, icon: Icon, role }) => {
            const hasAccess = role === 'ALL' || (role === 'QUAN_LY_KHO' && isManager);
            if (!hasAccess) return null;

            return (
              <div
                key={key}
                className={`nav-item ${page === key ? 'active' : ''}`}
                onClick={() => setPage(key)}
              >
                <Icon size={16} />
                <span style={{ flex: 1 }}>{label}</span>
                {page === key && <ChevronRight size={13} style={{ color: '#818cf8' }} />}
              </div>
            );
          })}
        </div>
      </nav>

      {/* User Footer */}
      <div style={{ padding: '14px 12px', borderTop: '1px solid rgba(148,163,184,.07)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 10px' }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: isManager ? 'linear-gradient(135deg,rgba(99,102,241,.4),rgba(139,92,246,.3))' : 'linear-gradient(135deg,rgba(16,185,129,.4),rgba(5,150,105,.3))',
            border: isManager ? '1px solid rgba(99,102,241,.5)' : '1px solid rgba(16,185,129,.5)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 12, fontWeight: 700, color: isManager ? '#a5b4fc' : '#6ee7b7', flexShrink: 0,
          }}>
            {getInitials(currentUser?.fullName)}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#e2e8f0', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {currentUser?.fullName || 'Người dùng'}
            </div>
            <div style={{ fontSize: 11, color: isManager ? '#818cf8' : '#34d399', marginTop: 2, display: 'flex', alignItems: 'center', gap: 4 }}>
              <div style={{ width: 5, height: 5, borderRadius: '50%', background: isManager ? '#818cf8' : '#34d399' }} />
              {roleName}
            </div>
          </div>
          <button
            onClick={handleLogout}
            title="Đăng xuất"
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: '#475569', padding: 6, borderRadius: 8, transition: 'all .2s',
              display: 'flex',
            }}
            onMouseOver={e => e.currentTarget.style.color = '#fb7185'}
            onMouseOut={e => e.currentTarget.style.color = '#475569'}
          >
            <LogOut size={15} />
          </button>
        </div>
      </div>
    </aside>
  );
}
