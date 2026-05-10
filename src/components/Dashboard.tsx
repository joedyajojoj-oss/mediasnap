import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, AreaChart, Area 
} from 'recharts';
import { 
  TrendingUp, Users, Download, Zap, 
  Globe, Clock, ShieldCheck, Activity, LogIn, Lock, CheckCircle2, AlertCircle, Trash2, Save
} from 'lucide-react';
import { motion } from 'motion/react';
import { auth, googleProvider, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { signInWithPopup, signOut, onAuthStateChanged, User } from 'firebase/auth';
import { 
  collection, query, orderBy, limit, onSnapshot, doc, getDoc, setDoc, updateDoc,
  Timestamp, getDocs
} from 'firebase/firestore';

interface DownloadLog {
  id: string;
  platform: string;
  url: string;
  timestamp: any;
  success: boolean;
}

interface AppConfig {
  announcement?: string;
  maintenanceMode?: boolean;
}

export default function Dashboard() {
  const { t } = useTranslation();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [adminKey, setAdminKey] = useState('');
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Stats Data
  const [logs, setLogs] = useState<DownloadLog[]>([]);
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [stats, setStats] = useState({
    total: 0,
    platforms: { TikTok: 0, YouTube: 0, Instagram: 0, Twitter: 0, Others: 0 } as Record<string, number>
  });

  // Admin Config State
  const [newAnnouncement, setNewAnnouncement] = useState('');
  const [maintenance, setMaintenance] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (isAuthorized) {
      // Listen to logs
      const q = query(collection(db, 'downloads'), orderBy('timestamp', 'desc'), limit(50));
      const unsubLogs = onSnapshot(q, (snapshot) => {
        const fetchedLogs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as DownloadLog));
        setLogs(fetchedLogs);
        
        // Calculate basic stats for display
        const platformCounts = fetchedLogs.reduce((acc: Record<string, number>, log) => {
          const p = log.platform || 'Others';
          acc[p] = (acc[p] || 0) + 1;
          return acc;
        }, { TikTok: 0, YouTube: 0, Instagram: 0, Twitter: 0, Others: 0 });
        
        setStats({ total: fetchedLogs.length, platforms: platformCounts });
      }, (err) => handleFirestoreError(err, OperationType.LIST, 'downloads'));

      // Listen to config
      const docRef = doc(db, 'config', 'global');
      const unsubConfig = onSnapshot(docRef, (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          setConfig(data);
          setNewAnnouncement(data.announcement || '');
          setMaintenance(data.maintenanceMode || false);
        }
      });

      return () => {
        unsubLogs();
        unsubConfig();
      };
    }
  }, [isAuthorized]);

  const handleLogin = async () => {
    try {
      setAuthError(null);
      const result = await signInWithPopup(auth, googleProvider);
      if (result.user.email !== 'joedyajojoj@gmail.com') {
        await signOut(auth);
        setAuthError('Only joedyajojoj@gmail.com can access this dashboard.');
      }
    } catch (err) {
      setAuthError('Authentication failed.');
    }
  };

  const verifyKey = () => {
    if (adminKey === 'Eredia1998') {
      setIsAuthorized(true);
    } else {
      setAuthError('Invalid Admin Key.');
    }
  };

  const updateConfig = async () => {
    try {
      const docRef = doc(db, 'config', 'global');
      await setDoc(docRef, {
        announcement: newAnnouncement,
        maintenanceMode: maintenance,
        updatedAt: Timestamp.now()
      }, { merge: true });
      alert('Config updated successfully!');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'config/global');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Activity className="w-10 h-10 text-blue-600 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto mt-20 px-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-gray-900 p-8 rounded-3xl shadow-xl dark:shadow-black/40 border border-gray-100 dark:border-gray-800 text-center transition-colors"
        >
          <div className="w-16 h-16 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <Lock className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-black text-gray-900 dark:text-white mb-2">Admin Access</h2>
          <p className="text-gray-500 dark:text-gray-400 mb-8 font-medium">Please sign in with your authorized Gmail account.</p>
          
          {authError && (
            <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 p-4 rounded-xl mb-6 flex items-center gap-2 text-sm font-bold">
              <AlertCircle className="w-4 h-4" />
              {authError}
            </div>
          )}

          <button 
            onClick={handleLogin}
            className="w-full flex items-center justify-center gap-3 bg-gray-900 dark:bg-black hover:bg-black dark:hover:bg-gray-800 text-white p-4 rounded-2xl font-bold transition-all"
          >
            <LogIn className="w-5 h-5" />
            Connect with Gmail
          </button>
        </motion.div>
      </div>
    );
  }

  if (user && !isAuthorized) {
    return (
      <div className="max-w-md mx-auto mt-20 px-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-gray-900 p-8 rounded-3xl shadow-xl dark:shadow-black/40 border border-gray-100 dark:border-gray-800 text-center"
        >
          <div className="w-16 h-16 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-black text-gray-900 dark:text-white mb-2">Verification Required</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-8 font-medium">Log in successful as {user.email}.<br/>Please enter your private admin key.</p>
          
          <input 
            type="password"
            value={adminKey}
            onChange={(e) => setAdminKey(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && verifyKey()}
            placeholder="Enter Admin Key"
            className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-4 rounded-2xl mb-4 text-center text-lg focus:ring-2 focus:ring-blue-600 outline-none text-gray-900 dark:text-white"
          />

          {authError && (
            <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 p-4 rounded-xl mb-4 text-xs font-bold">
              {authError}
            </div>
          )}

          <button 
            onClick={verifyKey}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white p-4 rounded-2xl font-bold transition-all shadow-lg shadow-blue-200 dark:shadow-none"
          >
            Verify & Unlock
          </button>
          
          <button 
            onClick={() => signOut(auth)}
            className="mt-6 text-sm font-bold text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-400"
          >
            Sign Out
          </button>
        </motion.div>
      </div>
    );
  }

  const [isDark, setIsDark] = useState(document.documentElement.classList.contains('dark'));

  useEffect(() => {
    const observer = new MutationObserver(() => {
      setIsDark(document.documentElement.classList.contains('dark'));
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  // Authorized Dashboard
  const pieData = Object.entries(stats.platforms).map(([name, value]) => ({ name, value }));

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <div className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight flex items-center gap-3">
            <Activity className="text-blue-600 dark:text-blue-400" />
            Admin Dashboard
          </h1>
          <p className="text-gray-500 dark:text-gray-400 font-medium">Welcome back, {user.displayName || 'Admin'}.</p>
        </div>
        <button 
          onClick={() => {
            signOut(auth);
            setIsAuthorized(false);
          }}
          className="px-6 py-3 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400 rounded-xl font-bold text-sm transition-all"
        >
          Sign Out
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
        <div className="md:col-span-2 bg-white dark:bg-gray-900 p-8 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-800 transition-colors">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
            <Save className="text-blue-600 dark:text-blue-400 w-5 h-5" />
            Global Settings
          </h3>
          <div className="space-y-6">
            <div>
              <label className="block text-xs font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-2">Banner Announcement</label>
              <input 
                type="text"
                value={newAnnouncement}
                onChange={(e) => setNewAnnouncement(e.target.value)}
                placeholder="e.g. New update! Server maintenance on Sunday."
                className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-4 rounded-xl focus:ring-2 focus:ring-blue-600 outline-none text-gray-900 dark:text-white"
              />
            </div>
            <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
              <div>
                <p className="text-sm font-bold text-gray-900 dark:text-white">Maintenance Mode</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Temporarily disable download functionality</p>
              </div>
              <button 
                onClick={() => setMaintenance(!maintenance)}
                className={`w-12 h-6 rounded-full transition-all relative ${maintenance ? 'bg-red-500' : 'bg-gray-300 dark:bg-gray-700'}`}
              >
                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${maintenance ? 'right-1' : 'left-1'}`} />
              </button>
            </div>
            <button 
              onClick={updateConfig}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white p-4 rounded-xl font-bold transition-all shadow-lg dark:shadow-none"
            >
              Save Configuration
            </button>
          </div>
        </div>
        
        <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-800 transition-colors">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
            <ShieldCheck className="text-blue-600 dark:text-blue-400 w-5 h-5" />
            Security Info
          </h3>
          <div className="space-y-4">
            <div className="p-4 bg-blue-50 dark:bg-blue-900/40 rounded-xl">
              <p className="text-[10px] font-black text-blue-600 dark:text-blue-400 uppercase mb-1">Authenticated As</p>
              <p className="text-sm font-bold text-gray-900 dark:text-white truncate">{user.email}</p>
            </div>
            <div className="p-4 bg-green-50 dark:bg-green-900/40 rounded-xl">
              <p className="text-[10px] font-black text-green-600 dark:text-green-400 uppercase mb-1">Access Level</p>
              <p className="text-sm font-bold text-gray-900 dark:text-white">Super Administrator</p>
            </div>
            <div className="text-xs text-gray-400 dark:text-gray-500 p-2">
              All actions are logged for security purposes.
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
        {[
          { label: 'Session Logs', value: logs.length, icon: Download, color: 'text-blue-600', bg: 'bg-blue-50 dark:bg-blue-900/30' },
          { label: 'Platform Success', value: '100%', icon: ShieldCheck, color: 'text-green-600', bg: 'bg-green-50 dark:bg-green-900/30' },
          { label: 'Active Admins', value: '1', icon: Users, color: 'text-purple-600', bg: 'bg-purple-50 dark:bg-purple-900/30' },
          { label: 'Server Status', value: 'Online', icon: Activity, color: 'text-yellow-600', bg: 'bg-yellow-50 dark:bg-yellow-900/30' },
        ].map((stat, i) => (
          <motion.div 
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-white dark:bg-gray-900 p-6 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-800 transition-colors"
          >
            <div className={`w-12 h-12 ${stat.bg} ${stat.color} dark:text-current rounded-2xl flex items-center justify-center mb-4`}>
              <stat.icon className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest">{stat.label}</p>
            <p className="text-3xl font-black text-gray-900 dark:text-white mt-1">{stat.value}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white dark:bg-gray-900 p-8 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-800 transition-colors">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-8 flex items-center gap-2">
            <TrendingUp className="text-blue-600 dark:text-blue-400 w-5 h-5" />
            Download Activity
          </h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={logs.slice(0, 10).reverse().map((l, i) => ({ x: i, v: 1 }))}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? "#374151" : "#F0F0F0"} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: isDark ? '#111827' : '#FFFFFF',
                    borderColor: isDark ? '#374151' : '#F3F4F6',
                    color: isDark ? '#FFFFFF' : '#000000'
                  }} 
                />
                <Area type="monotone" dataKey="v" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.1} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-800 transition-colors">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-8 flex items-center gap-2">
            <Globe className="text-blue-600 dark:text-blue-400 w-5 h-5" />
            Platform Split
          </h3>
          <div className="h-[250px] w-full mb-6">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={8}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#6366F1'][index % 5]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: isDark ? '#111827' : '#FFFFFF',
                    borderColor: isDark ? '#374151' : '#F3F4F6',
                    color: isDark ? '#FFFFFF' : '#000000'
                  }} 
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-3">
            {pieData.map((platform, i) => (
              <div key={i} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-blue-600 dark:bg-blue-400"></div>
                  <span className="text-xs font-bold text-gray-600 dark:text-gray-400">{platform.name}</span>
                </div>
                <span className="text-xs font-black text-gray-900 dark:text-white">{platform.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-12 bg-white dark:bg-gray-900 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-800 transition-colors overflow-hidden">
        <div className="p-8 border-b border-gray-50 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/20 flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Clock className="text-blue-600 dark:text-blue-400 w-5 h-5" />
            Recent Logs
          </h3>
          <span className="text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-gray-500">Past {logs.length} events</span>
        </div>
        <div className="divide-y divide-gray-50 dark:divide-gray-800 max-h-[600px] overflow-y-auto">
          {logs.map((log) => (
            <div key={log.id} className="p-6 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center font-bold text-xs text-gray-400 dark:text-gray-500">
                  {log.platform.charAt(0)}
                </div>
                <div className="max-w-md">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-gray-900 dark:text-white">{log.platform}</span>
                    <span className="text-[10px] font-black bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 px-2 py-0.5 rounded tracking-tighter uppercase">Success</span>
                  </div>
                  <p className="text-xs text-gray-400 dark:text-gray-500 font-medium truncate">{log.url}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-[10px] text-gray-400 dark:text-gray-500 font-bold">
                  {log.timestamp?.toDate ? log.timestamp.toDate().toLocaleString() : 'Just now'}
                </p>
              </div>
            </div>
          ))}
          {logs.length === 0 && (
            <div className="p-12 text-center text-gray-400 font-medium">
              No download logs found yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
