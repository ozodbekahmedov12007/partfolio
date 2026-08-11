import { Outlet, Navigate, Link, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { LayoutDashboard, LogOut, FolderKanban, FileText, MessageSquare, Code2, Link as LinkIcon, Settings } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { apiGet, apiPost, getAdminToken } from '../../lib/api';

const NAV_ITEMS: { to: string; icon: LucideIcon; label: string }[] = [
  { to: '/admin', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/admin/projects', icon: FolderKanban, label: 'Projects' },
  { to: '/admin/skills', icon: Code2, label: 'Skills' },
  { to: '/admin/socials', icon: LinkIcon, label: 'Social Links' },
  { to: '/admin/articles', icon: FileText, label: 'Articles' },
  { to: '/admin/messages', icon: MessageSquare, label: 'Messages' },
  { to: '/admin/settings', icon: Settings, label: 'Settings' },
];

const navLinkClass =
  'flex items-center gap-3 px-4 py-3 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-colors';

export default function AdminLayout() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const checkAuth = async () => {
      if (!getAdminToken()) {
        setIsAuthenticated(false);
        return;
      }
      try {
        await apiGet('/api/auth/me', { auth: true });
        setIsAuthenticated(true);
      } catch {
        setIsAuthenticated(false);
      }
    };
    checkAuth();
  }, []);

  const handleLogout = async () => {
    await apiPost('/api/auth/logout').catch(() => undefined);
    localStorage.removeItem('adminToken');
    navigate('/admin/login');
  };

  if (isAuthenticated === null) return <div className="p-8 text-center">Loading...</div>;
  if (!isAuthenticated) return <Navigate to="/admin/login" replace />;

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <aside className="w-64 bg-gray-900 text-white flex flex-col">
        <div className="p-6">
          <h2 className="text-2xl font-bold">Admin Panel</h2>
        </div>
        <nav className="flex-1 px-4 space-y-2">
          {NAV_ITEMS.map(({ to, icon: Icon, label }) => (
            <Link key={to} to={to} className={navLinkClass}>
              <Icon size={20} /> {label}
            </Link>
          ))}
        </nav>
        <div className="p-4 border-t border-gray-800">
          <button onClick={handleLogout} className="flex items-center gap-3 px-4 py-2 w-full text-left text-gray-400 hover:text-white transition-colors">
            <LogOut size={20} /> Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        <header className="bg-white shadow-sm px-8 py-4 flex justify-between items-center">
          <h1 className="text-xl font-semibold text-gray-800">Dashboard Overview</h1>
          <Link to="/" className="text-sm text-blue-600 hover:underline">View Public Site &rarr;</Link>
        </header>
        <div className="p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
