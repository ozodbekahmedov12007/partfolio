import { Outlet, Navigate, Link, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { LayoutDashboard, LogOut, FolderKanban, FileText, MessageSquare, Code2, Link as LinkIcon, Settings } from 'lucide-react';
import { ApiError, apiFetch, authHeaders, getAdminToken, getErrorMessage } from '../../lib/api';

type AuthState = 'checking' | 'authenticated' | 'unauthenticated' | 'error';

export default function AdminLayout() {
  const [authState, setAuthState] = useState<AuthState>('checking');
  const [authError, setAuthError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const checkAuth = async () => {
      if (!getAdminToken()) {
        setAuthState('unauthenticated');
        return;
      }
      try {
        await apiFetch('/api/auth/me', { headers: authHeaders() });
        setAuthState('authenticated');
      } catch (error) {
        console.error('Admin session check failed:', error);
        // Only an explicit rejection means the session is gone; anything else
        // (server down, network failure) must be surfaced, not treated as logout.
        if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
          setAuthState('unauthenticated');
          return;
        }
        setAuthError(getErrorMessage(error));
        setAuthState('error');
      }
    };
    checkAuth();
  }, []);

  const handleLogout = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch (error) {
      // The local session is dropped regardless, but the failure must be visible.
      console.error('Server-side logout failed:', error);
    } finally {
      localStorage.removeItem('adminToken');
      navigate('/admin/login');
    }
  };

  if (authState === 'checking') return <div className="p-8 text-center">Loading...</div>;
  if (authState === 'error') return (
    <div className="p-8 text-center space-y-4">
      <p className="text-red-600">Could not verify your session: {authError}</p>
      <button onClick={() => window.location.reload()} className="px-4 py-2 bg-gray-900 text-white rounded-md hover:bg-gray-800 transition-colors">
        Retry
      </button>
    </div>
  );
  if (authState === 'unauthenticated') return <Navigate to="/admin/login" replace />;

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <aside className="w-64 bg-gray-900 text-white flex flex-col">
        <div className="p-6">
          <h2 className="text-2xl font-bold">Admin Panel</h2>
        </div>
        <nav className="flex-1 px-4 space-y-2">
          <Link to="/admin" className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-colors">
            <LayoutDashboard size={20} /> Dashboard
          </Link>
          <Link to="/admin/projects" className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-colors">
            <FolderKanban size={20} /> Projects
          </Link>
          <Link to="/admin/skills" className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-colors">
            <Code2 size={20} /> Skills
          </Link>
          <Link to="/admin/socials" className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-colors">
            <LinkIcon size={20} /> Social Links
          </Link>
          <Link to="/admin/articles" className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-colors">
            <FileText size={20} /> Articles
          </Link>
          <Link to="/admin/messages" className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-colors">
            <MessageSquare size={20} /> Messages
          </Link>
          <Link to="/admin/settings" className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-colors">
            <Settings size={20} /> Settings
          </Link>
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
