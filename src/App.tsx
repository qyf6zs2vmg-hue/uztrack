import React, { createContext, useContext, useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation, Link } from 'react-router-dom';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc, onSnapshot, setDoc, Timestamp } from 'firebase/firestore';
import { auth, db } from './lib/firebase';
import { UserProfile } from './lib/types';
import { Package, LayoutDashboard, PlusCircle, History, Settings, LogOut } from 'lucide-react';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import CreateOrder from './pages/CreateOrder';
import OrderDetails from './pages/OrderDetails';
import PublicOrder from './pages/PublicOrder';
import { Logo, PoweredBy } from './components/Branding';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isAuthReady: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  loading: true,
  isAuthReady: false,
});

export const useAuth = () => useContext(AuthContext);

function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAuthReady, setIsAuthReady] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        const docRef = doc(db, 'users', u.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setProfile(docSnap.data() as UserProfile);
        } else {
          // Profile doesn't exist yet (might happen if registration failed halfway)
          setProfile(null);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
      setIsAuthReady(true);
    });

    return () => unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={{ user, profile, loading, isAuthReady }}>
      {children}
    </AuthContext.Provider>
  );
}

function Layout({ children }: { children: React.ReactNode }) {
  const { profile, user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    auth.signOut();
    navigate('/login');
  };

  const navItems = [
    { label: 'Bosh sahifa', icon: LayoutDashboard, path: '/dashboard' },
    ...(profile?.role === 'manager' ? [{ label: 'Yangi buyurtma', icon: PlusCircle, path: '/dashboard/create' }] : []),
  ];

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-slate-50 font-sans text-slate-900">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-8 py-4 flex justify-between items-center z-10">
        <div className="flex flex-col">
          <div className="flex items-center gap-2 font-black text-2xl tracking-tight text-slate-900 leading-none">
            UZTRACK
          </div>
          <PoweredBy />
        </div>
        <div className="hidden lg:block bg-slate-50 border border-slate-100 rounded-md px-4 py-1.5 font-mono text-[10px] text-slate-400 w-[400px] truncate">
          {window.location.origin}{location.pathname}
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-1">
              {profile?.role === 'manager' ? 'MENEJER' : profile?.role === 'warehouse' ? 'OMBORMERGAN' : 'HAYDOVCHI'}
            </p>
            <p className="text-sm font-bold leading-none">{profile?.email?.split('@')[0].toUpperCase()}</p>
          </div>
          <button 
            onClick={handleLogout}
            className="p-2 hover:bg-slate-100 rounded-lg text-slate-400 transition-colors"
            title="Chiqish"
          >
            <LogOut size={20} />
          </button>
        </div>
      </header>

      {/* Main Grid */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside className="w-72 bg-white border-r-2 border-slate-200 p-6 flex flex-col hidden lg:flex">
          <nav className="flex-1 space-y-1">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              const Icon = item.icon;
              return (
                <Link
                  key={item.label}
                  to={item.path}
                  className={`geo-sidebar-item ${isActive ? 'geo-sidebar-item-active' : 'text-slate-600 hover:bg-slate-50'}`}
                >
                  <Icon size={18} />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="pt-6 border-t border-slate-200">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Tizim holati</p>
            <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
              Firebase bog'langan
            </div>
          </div>
        </aside>

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-8 lg:p-10">
          {children}
        </main>
      </div>
    </div>
  );
}

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return (
    <div className="flex h-screen items-center justify-center bg-slate-50">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-4 border-slate-900 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">UzTrack • Vantorix OS</p>
      </div>
    </div>
  );
  
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;

  return <Layout>{children}</Layout>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          
          <Route path="/dashboard" element={
            <PrivateRoute>
              <Dashboard />
            </PrivateRoute>
          } />
          
          <Route path="/dashboard/create" element={
            <PrivateRoute>
              <CreateOrder />
            </PrivateRoute>
          } />

          <Route path="/dashboard/order/:id" element={
            <PrivateRoute>
              <OrderDetails />
            </PrivateRoute>
          } />

          {/* Public Order Tracking */}
          <Route path="/order/:id" element={<PublicOrder />} />

          {/* Redirects */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
