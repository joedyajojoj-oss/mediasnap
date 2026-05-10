import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Globe, Download, Sun, Moon } from 'lucide-react';

const languages = [
  { code: 'en', name: 'English' },
  { code: 'fr', name: 'Français' },
  { code: 'es', name: 'Español' },
  { code: 'ar', name: 'العربية' },
  { code: 'pt', name: 'Português' },
  { code: 'id', name: 'Indonesia' },
  { code: 'ru', name: 'Русский' },
  { code: 'ja', name: '日本語' },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  const { t, i18n } = useTranslation();
  const [isDark, setIsDark] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('theme');
      return saved === 'dark' || (!saved && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }
    return false;
  });

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  const toggleTheme = () => setIsDark(!isDark);

  return (
    <div className="min-h-screen bg-[#F5F5F5] dark:bg-gray-950 font-sans text-gray-900 dark:text-gray-100 flex flex-col transition-colors duration-300">
      {/* Top Ad */}
      <div className="w-full bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 py-2 flex justify-center sticky top-0 z-[60]">
        <div id="ad-header" className="w-full max-w-[728px] h-[60px] bg-gray-100 dark:bg-gray-800 border border-dashed border-gray-300 dark:border-gray-700 flex items-center justify-center text-[10px] text-gray-400 dark:text-gray-500 uppercase tracking-widest mx-4">
          Advertisement - 728x90
        </div>
      </div>

      {/* Navigation */}
      <nav className="bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 px-4 md:px-12 py-4 flex justify-between items-center sticky top-[76px] z-50">
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center group-hover:scale-105 transition-transform">
            <Download className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight text-gray-900 dark:text-white">
            Media<span className="text-blue-600">Snap</span>
          </span>
        </Link>
        <div className="hidden md:flex gap-8 items-center">
          <Link to="/tiktok-downloader" className="text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 tracking-tight transition-colors">TikTok</Link>
          <Link to="/youtube-downloader" className="text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 tracking-tight transition-colors">YouTube</Link>
          <Link to="/instagram-downloader" className="text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 tracking-tight transition-colors">Instagram</Link>
          <Link to="/twitter-downloader" className="text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 tracking-tight transition-colors">Twitter</Link>
        </div>
        
        <div className="flex items-center gap-2 md:gap-4">
          <button 
            onClick={toggleTheme}
            className="p-2 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-xl text-gray-500 dark:text-gray-400 transition-colors active:scale-95"
            aria-label="Toggle Theme"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <div className="relative group">
            <button className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-xl text-xs font-bold text-gray-500 dark:text-gray-400 cursor-pointer transition-colors">
              <Globe className="w-3 h-3" />
              <span>{i18n.language.toUpperCase()}</span>
            </button>
            <div className="absolute top-full right-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all w-40 overflow-hidden z-[70]">
              {languages.map((lang) => (
                <button
                  key={lang.code}
                  onClick={() => i18n.changeLanguage(lang.code)}
                  className={`w-full text-left px-4 py-2 text-xs font-semibold hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors ${i18n.language === lang.code ? 'text-blue-600 bg-blue-50 dark:bg-blue-900/40' : 'text-gray-600 dark:text-gray-400'}`}
                >
                  {lang.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </nav>

      <main className="flex-grow">
        {children}
      </main>

      {/* Footer */}
      <footer className="bg-gray-50 dark:bg-gray-950 border-t border-gray-200 dark:border-gray-800">
        <div className="max-w-7xl mx-auto px-12 py-10">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6 text-[11px] text-gray-400 dark:text-gray-500 uppercase tracking-widest font-semibold text-center md:text-left">
            <div className="flex flex-wrap justify-center md:justify-start gap-8">
              <Link to="/terms-of-service" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Terms of Service</Link>
              <Link to="/privacy-policy" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Privacy Policy</Link>
              <Link to="/dashboard" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Live Stats</Link>
              <Link to="/contact" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">FAQ / Contact</Link>
            </div>
            <div className="flex items-center gap-3 bg-white dark:bg-gray-900 px-4 py-2 rounded-full border border-gray-100 dark:border-gray-800 shadow-sm transition-colors">
              <span>© {new Date().getFullYear()} MediaSnap Inc.</span>
              <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></div>
              <span className="text-green-600 font-bold">Servers Online</span>
            </div>
          </div>
          
          <div id="ad-footer" className="mt-8 bg-gray-100 dark:bg-gray-900 border border-dashed border-gray-300 dark:border-gray-700 rounded-xl min-h-[90px] flex items-center justify-center text-[10px] text-gray-400 dark:text-gray-500 uppercase tracking-widest">
            Bottom Ads - Universal
          </div>
        </div>
      </footer>
    </div>
  );
}
