import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Search, Loader2, PlayCircle, Download, CheckCircle2, Instagram, Youtube, Twitter, Facebook, Linkedin, Music2, Share2, HelpCircle, AlertTriangle, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import axios from 'axios';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, addDoc, Timestamp, doc, onSnapshot } from 'firebase/firestore';
import { Trash2, History, ExternalLink, Clock } from 'lucide-react';

interface DownloadFormat {
  quality: string;
  url: string;
  type: string;
  ext: string;
}

interface ResultData {
  title: string;
  thumbnail: string;
  platform: string;
  formats: DownloadFormat[];
}

interface AppConfig {
  announcement?: string;
  maintenanceMode?: boolean;
}

interface HistoryItem {
  id: string;
  title: string;
  thumbnail: string;
  platform: string;
  quality: string;
  timestamp: number;
  url: string;
}

const socialIcons = [
  { name: 'YouTube', icon: Youtube, color: 'text-red-600', url: '/youtube-downloader' },
  { name: 'TikTok', icon: Music2, color: 'text-black', url: '/tiktok-downloader' },
  { name: 'Instagram', icon: Instagram, color: 'text-pink-600', url: '/instagram-downloader' },
  { name: 'Twitter', icon: Twitter, color: 'text-blue-400', url: '/twitter-downloader' },
  { name: 'Facebook', icon: Facebook, color: 'text-blue-700', url: '/facebook-downloader' },
  { name: 'LinkedIn', icon: Linkedin, color: 'text-blue-800', url: '/linkedin-downloader' },
  { name: 'Pinterest', icon: Share2, color: 'text-red-500', url: '/pinterest-downloader' },
];

const CustomLoader = () => (
  <div className="relative flex items-center justify-center w-5 h-5">
    <motion.div
      animate={{ rotate: 360 }}
      transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
      className="absolute inset-0 border-2 border-white/20 border-t-white rounded-full"
    />
    <motion.div
      animate={{ scale: [1, 1.2, 1] }}
      transition={{ repeat: Infinity, duration: 1.5 }}
      className="w-1.5 h-1.5 bg-white rounded-full shadow-[0_0_8px_white]"
    />
  </div>
);

export default function Home() {
  const { t } = useTranslation();
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ResultData | null>(null);
  const [downloading, setDownloading] = useState<{ idx: number; progress: number; eta: string | null; speed: string | null; totalSize?: string } | null>(null);
  const [completedIdx, setCompletedIdx] = useState<number | null>(null);
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  useEffect(() => {
    // Load history from localStorage
    const savedHistory = localStorage.getItem('download_history');
    if (savedHistory) {
      try {
        setHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error('Failed to parse history', e);
      }
    }

    // Listen to global config (announcements, maintenance)
    const unsub = onSnapshot(doc(db, 'config', 'global'), (docSnap) => {
      if (docSnap.exists()) {
        setConfig(docSnap.data() as AppConfig);
      }
    });
    return () => unsub();
  }, []);

  const handleDownload = async (format: DownloadFormat, idx: number) => {
    if (downloading) return;
    if (config?.maintenanceMode) {
      setError('System is currently under maintenance. Please try again later.');
      return;
    }
    
    setDownloading({ idx, progress: 0, eta: null, speed: null });
    const startTime = Date.now();
    let lastUpdate = startTime;
    let lastLoaded = 0;

    try {
      const filename = `${result?.title || 'media'}.${format.ext}`.replace(/[^a-z0-9.]/gi, '_');
      const response = await fetch(`/api/proxy?url=${encodeURIComponent(format.url)}&filename=${encodeURIComponent(filename)}`);
      
      if (!response.ok) throw new Error('Download failed');

      const contentLengthBuffer = response.headers.get('content-length');
      const total = contentLengthBuffer ? parseInt(contentLengthBuffer, 10) : 0;
      
      let totalSizeStr = '';
      if (total > 1024 * 1024) totalSizeStr = `${(total / (1024 * 1024)).toFixed(1)} MB`;
      else if (total > 1024) totalSizeStr = `${(total / 1024).toFixed(1)} KB`;
      else if (total > 0) totalSizeStr = `${total} B`;

      const reader = response.body?.getReader();
      if (!reader) throw new Error('ReadableStream not supported');

      let loaded = 0;
      const chunks = [];

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        chunks.push(value);
        loaded += value.length;

        const now = Date.now();
        // Update UI every 100ms or so to keep it smooth but not overloading
        if (now - lastUpdate > 150 || loaded === total) {
          if (total > 0) {
            const progress = Math.round((loaded / total) * 100);
            
            // Calculate instant speed (last window)
            const timeDiff = (now - lastUpdate) / 1000;
            const loadedDiff = loaded - lastLoaded;
            const instantSpeed = loadedDiff / timeDiff; // bytes/sec
            
            // Smoothed speed (moving average)
            const avgSpeed = loaded / ((now - startTime) / 1000);
            const displaySpeed = (instantSpeed * 0.7) + (avgSpeed * 0.3);
            
            const remaining = (total - loaded) / displaySpeed;
            
            let speedStr = null;
            if (displaySpeed > 1024 * 1024) {
              speedStr = `${(displaySpeed / (1024 * 1024)).toFixed(1)} MB/s`;
            } else if (displaySpeed > 1024) {
              speedStr = `${(displaySpeed / 1024).toFixed(1)} KB/s`;
            } else {
              speedStr = `${Math.round(displaySpeed)} B/s`;
            }

            let etaStr = null;
            if (remaining > 3600) {
              etaStr = `${Math.floor(remaining / 3600)}h ${Math.floor((remaining % 3600) / 60)}m`;
            } else if (remaining > 60) {
              etaStr = `${Math.floor(remaining / 60)}m ${Math.floor(remaining % 60)}s`;
            } else if (remaining > 0) {
              etaStr = `${Math.ceil(remaining)}s`;
            }

            setDownloading({ idx, progress, eta: etaStr, speed: speedStr, totalSize: totalSizeStr });
            lastUpdate = now;
            lastLoaded = loaded;
          }
        }
      }

      // Finalize history and download...
      setCompletedIdx(idx);
      setTimeout(() => setCompletedIdx(null), 3000); // Reset after 3 seconds

      // Log success to Firebase
      try {
        await addDoc(collection(db, 'downloads'), {
          platform: result?.platform || 'Unknown',
          url: url,
          timestamp: Timestamp.now(),
          success: true,
          quality: format.quality
        });
      } catch (logErr) {
        console.warn('Logging failed:', logErr);
      }

      // Save to local history
      const newHistoryItem: HistoryItem = {
        id: Math.random().toString(36).substr(2, 9),
        title: result?.title || 'Unknown Video',
        thumbnail: result?.thumbnail || '',
        platform: result?.platform || 'Unknown',
        quality: format.quality,
        timestamp: Date.now(),
        url: url
      };

      const updatedHistory = [newHistoryItem, ...history.filter(h => h.url !== url).slice(0, 19)];
      setHistory(updatedHistory);
      localStorage.setItem('download_history', JSON.stringify(updatedHistory));

      const blob = new Blob(chunks);
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(blobUrl);

    } catch (err) {
      console.error('Download error:', err);
      setError('Unable to download file. Please try the direct link.');
    } finally {
      setDownloading(null);
    }
  };

  const clearHistory = () => {
    if (confirm('Are you sure you want to clear your download history?')) {
      setHistory([]);
      localStorage.removeItem('download_history');
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url) return;
    if (config?.maintenanceMode) {
      setError('System is currently under maintenance.');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await axios.post('/api/download', { url });
      setResult(response.data);
    } catch (err: any) {
      setError(err.response?.data?.error || t('error'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 flex flex-col items-center">
      {/* Announcement Banner */}
      {config?.announcement && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full bg-blue-600 text-white px-6 py-3 rounded-2xl mb-8 flex items-center justify-center gap-3 font-bold text-sm shadow-lg shadow-blue-100 dark:shadow-none"
        >
          <Zap className="w-4 h-4" />
          {config.announcement}
        </motion.div>
      )}

      {/* Hero Section */}
      <div className="text-center mb-6">
        <motion.h1 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-3xl md:text-4xl font-extrabold text-gray-900 dark:text-white tracking-tight mb-2"
        >
          {t('app_name')} - YouTube, TikTok, Reels & Twitter/X
        </motion.h1>
        <motion.p 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-md text-gray-500 dark:text-gray-400 font-medium"
        >
          Fast & secure downloader for Videos, Reels, and Shorts.
        </motion.p>
      </div>
        
      {/* Search Bar */}
      <motion.form 
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        onSubmit={handleSearch}
        className="w-full max-w-2xl bg-white dark:bg-gray-900 p-1.5 rounded-2xl shadow-xl dark:shadow-2xl dark:shadow-black/20 flex flex-col sm:flex-row gap-2 border border-gray-100 dark:border-gray-800"
      >
        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder={t('placeholder')}
          className="flex-1 px-5 py-3 text-gray-700 dark:text-gray-200 bg-transparent outline-none text-base placeholder-gray-400 dark:placeholder-gray-600"
        />
        <button
          type="submit"
          disabled={loading}
          className="relative overflow-hidden bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-xl font-bold transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-70 group active:scale-95"
        >
          <AnimatePresence mode="wait">
            {loading ? (
              <motion.div
                key="loader"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="flex items-center gap-2"
              >
                <CustomLoader />
                <span className="text-sm">Searching...</span>
              </motion.div>
            ) : (
              <motion.div
                key="content"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="flex items-center gap-2"
              >
                <span>{t('download')}</span>
                <Download className="w-5 h-5 group-hover:translate-y-0.5 transition-transform" />
              </motion.div>
            )}
          </AnimatePresence>
        </button>
      </motion.form>
      
      {/* Search Tip */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="mt-4 flex items-center gap-2"
      >
        <div className="flex -space-x-2">
          {socialIcons.slice(0, 4).map((s, i) => (
            <div key={i} className="w-5 h-5 rounded-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 flex items-center justify-center">
              <s.icon className={`w-2.5 h-2.5 ${s.color}`} />
            </div>
          ))}
        </div>
        <p className="text-[10px] text-gray-400 dark:text-gray-500 font-bold uppercase tracking-[0.1em]">
          All formats supported: Reels, Shorts, 4K Video, and HQ Audio
        </p>
      </motion.div>

      {/* Platform Selection Icons */}
      <div className="flex flex-wrap justify-center gap-6 mt-12 mb-20">
        {socialIcons.map((social) => (
          <a key={social.name} href={social.url} className="group flex flex-col items-center gap-2 cursor-pointer transition-transform active:scale-95">
            <div className="w-12 h-12 bg-white dark:bg-gray-900 rounded-xl shadow-sm flex items-center justify-center border border-gray-100 dark:border-gray-800 group-hover:border-blue-500 transition-colors duration-300">
              <social.icon className={`w-6 h-6 ${social.color}`} />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 group-hover:text-gray-900 dark:group-hover:text-white transition-colors">
              {social.name}
            </span>
          </a>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {error && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="w-full bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/30 text-red-600 dark:text-red-400 px-6 py-4 rounded-2xl mb-8 flex items-center gap-3 font-semibold text-sm"
          >
            <HelpCircle className="w-4 h-4 flex-shrink-0" />
            {error}
          </motion.div>
        )}

        {result && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full bg-white dark:bg-gray-900 rounded-2xl p-6 shadow-2xl dark:shadow-black/40 border border-gray-100 dark:border-gray-800 mb-20 relative overflow-hidden"
          >
            <div className="flex flex-col md:flex-row gap-8">
              <div className="w-full md:w-56 flex-shrink-0">
                <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-800 group shadow-md">
                  <img src={result.thumbnail} alt={result.title} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-blue-600/10 flex items-center justify-center">
                    <PlayCircle className="text-white w-12 h-12 drop-shadow-lg" />
                  </div>
                </div>
              </div>
              <div className="flex-grow">
                <div className="flex items-center gap-2 mb-2">
                  <span className="px-2 py-0.5 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 text-[10px] font-black uppercase rounded tracking-widest">{result.platform}</span>
                </div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-6 leading-tight line-clamp-2">{result.title}</h3>
                
                <motion.div 
                  initial="hidden"
                  animate="visible"
                  variants={{
                    hidden: { opacity: 0 },
                    visible: {
                      opacity: 1,
                      transition: {
                        staggerChildren: 0.08
                      }
                    }
                  }}
                  className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                >
                    {result.formats.map((format, idx) => {
                      const isDownloading = downloading?.idx === idx;
                      const isCompleted = completedIdx === idx;
                      return (
                        <motion.button
                          variants={{
                            hidden: { opacity: 0, y: 10 },
                            visible: { opacity: 1, y: 0 }
                          }}
                          whileHover={{ scale: 1.01 }}
                          whileTap={{ scale: 0.99 }}
                          key={idx}
                          onClick={() => handleDownload(format, idx)}
                          disabled={!!downloading}
                          className={`relative flex items-center justify-between transition-all px-5 py-4 rounded-2xl border shadow-sm overflow-hidden disabled:opacity-80 disabled:cursor-not-allowed group ${isCompleted ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800' : 'bg-white dark:bg-gray-800 border-gray-100 dark:border-gray-700 hover:border-blue-200 dark:hover:border-blue-800 hover:shadow-md'}`}
                        >
                          {/* Smooth Progress Bar Background */}
                          <AnimatePresence>
                            {isDownloading && (
                              <motion.div 
                                initial={{ width: 0 }}
                                animate={{ 
                                  width: `${downloading.progress}%`,
                                  transition: { type: "spring", bounce: 0, duration: 0.8 }
                                }}
                                exit={{ opacity: 0 }}
                                className="absolute inset-0 bg-blue-50 dark:bg-blue-900/40 border-r-2 border-blue-400/20 z-0"
                              />
                            )}
                          </AnimatePresence>

                          <div className="relative z-10 flex flex-col text-left">
                            <div className="flex items-center gap-2 mb-0.5">
                              <span className={`text-[9px] font-black uppercase tracking-widest ${isCompleted ? 'text-green-600 dark:text-green-400' : 'text-blue-500 dark:text-blue-400'}`}>
                                {isCompleted ? 'Finished' : format.type}
                              </span>
                              {isDownloading && (
                                <motion.span 
                                  animate={{ opacity: [0.4, 1, 0.4] }}
                                  transition={{ repeat: Infinity, duration: 2 }}
                                  className="text-[8px] font-black text-blue-600 dark:text-blue-400 uppercase flex items-center gap-1"
                                >
                                  <span className="w-1 h-1 bg-blue-600 dark:bg-blue-400 rounded-full animate-pulse" />
                                  Active
                                </motion.span>
                              )}
                              {downloading?.totalSize && isDownloading && (
                                <span className="text-[8px] font-black text-gray-400 dark:text-gray-500 uppercase">
                                  {downloading.totalSize}
                                </span>
                              )}
                            </div>
                            <span className={`font-bold transition-colors ${isCompleted ? 'text-green-700 dark:text-green-400' : 'text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400'}`}>
                              {isDownloading ? `Downloading ${downloading.progress}%` : isCompleted ? 'Success' : format.quality}
                            </span>
                            
                            {/* Detailed Stats Overlay */}
                            <AnimatePresence>
                              {isDownloading && (
                                <motion.div 
                                  initial={{ opacity: 0, y: 5 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  exit={{ opacity: 0, y: 5 }}
                                  className="flex gap-3 items-center mt-1.5"
                                >
                                  {downloading.speed && (
                                    <div className="flex flex-col">
                                      <span className="text-[7px] uppercase text-gray-400 dark:text-gray-500 font-bold leading-none">Speed</span>
                                      <span className="text-[10px] font-black text-gray-700 dark:text-gray-300">{downloading.speed}</span>
                                    </div>
                                  )}
                                  {downloading.eta && (
                                    <div className="flex flex-col border-l border-gray-200 dark:border-gray-700 pl-3">
                                      <span className="text-[7px] uppercase text-gray-400 dark:text-gray-500 font-bold leading-none">ETA</span>
                                      <span className="text-[10px] font-black text-gray-700 dark:text-gray-300">{downloading.eta}</span>
                                    </div>
                                  )}
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>

                          <div className={`relative z-10 flex items-center justify-center w-10 h-10 rounded-xl transition-all ${isCompleted ? 'bg-green-100 dark:bg-green-900/40 text-green-600 dark:text-green-400' : 'bg-gray-50 dark:bg-gray-700 group-hover:bg-blue-600 group-hover:scale-105'}`}>
                            {isDownloading ? (
                              <Loader2 className="w-5 h-5 animate-spin text-blue-600 dark:text-blue-400" />
                            ) : isCompleted ? (
                              <CheckCircle2 className="w-5 h-5" />
                            ) : (
                              <Download className="w-5 h-5 text-gray-300 dark:text-gray-500 group-hover:text-white transition-colors" />
                            )}
                          </div>
                        </motion.button>
                      );
                    })}
                </motion.div>
              </div>
            </div>

            {/* Results Ad Unit */}
            <div className="mt-8 pt-8 border-t border-gray-50 dark:border-gray-800">
              <div className="flex items-center justify-between mb-4">
                <span className="text-[9px] font-black text-gray-300 dark:text-gray-600 uppercase tracking-[0.2em]">Sponsored Property</span>
                <span className="text-[8px] text-gray-400 font-bold italic">Advertisement</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4 flex items-center gap-4 group cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                  <div className="w-12 h-12 bg-blue-600/10 rounded-lg flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                    <Zap className="w-6 h-6 text-blue-600" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-gray-900 dark:text-white truncate">Fastest VPN 2024</h4>
                    <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-1">Secure your downloads with 256-bit encryption.</p>
                  </div>
                </div>
                <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4 flex items-center gap-4 group cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                  <div className="w-12 h-12 bg-purple-600/10 rounded-lg flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                    <Share2 className="w-6 h-6 text-purple-600" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-gray-900 dark:text-white truncate">Cloud Storage Pro</h4>
                    <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-1">Get 1TB free for your social media backups.</p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Ad Middle */}
      <div id="ad-middle" className="w-full mb-20 bg-white dark:bg-gray-900 border border-dashed border-gray-300 dark:border-gray-700 rounded-2xl min-h-[250px] flex flex-col items-center justify-center gap-2 text-[10px] text-gray-300 dark:text-gray-600 uppercase tracking-[0.2em]">
        <span>Rectangle Advertisement</span>
        <span className="text-[8px]">300x250 pixels</span>
      </div>

      {/* How it Works Section */}
      <div className="w-full bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800 p-8 md:p-12 mb-20 rounded-3xl shadow-sm transition-colors">
        <div className="grid md:grid-cols-3 gap-12">
          {[
            { step: '1', title: 'Copy URL', desc: t('step_1') },
            { step: '2', title: 'Paste & Click', desc: t('step_2') },
            { step: '3', title: 'Save File', desc: t('step_3') },
          ].map((item, i) => (
            <div key={i} className="flex items-start gap-4">
              <div className="w-10 h-10 flex-shrink-0 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-black flex items-center justify-center rounded-full text-sm">
                {item.step}
              </div>
              <div>
                <h4 className="text-sm font-bold text-gray-900 dark:text-white mb-1 uppercase tracking-tight">{item.title}</h4>
                <p className="text-xs text-gray-500 dark:text-gray-400 font-medium leading-relaxed">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Download History Section */}
      {history.length > 0 && (
        <section className="w-full mb-20">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-black tracking-tight text-gray-900 dark:text-white flex items-center gap-3">
              <History className="text-blue-600 dark:text-blue-400 w-6 h-6" />
              Your Recent Downloads
            </h2>
            <button 
              onClick={clearHistory}
              className="text-xs font-bold text-gray-400 dark:text-gray-500 hover:text-red-500 transition-colors flex items-center gap-1"
            >
              <Trash2 className="w-3 h-3" />
              Clear All
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {history.map((item) => (
              <motion.div 
                key={item.id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm flex gap-4 items-center group hover:border-blue-100 dark:hover:border-blue-900 transition-all"
              >
                <div className="w-20 h-14 bg-gray-100 dark:bg-gray-800 rounded-lg overflow-hidden flex-shrink-0 relative">
                  <img src={item.thumbnail} alt="" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/10 dark:bg-black/20 transition-opacity group-hover:opacity-0" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-1.5 py-0.5 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 text-[8px] font-black uppercase rounded tracking-widest">{item.platform}</span>
                    <span className="text-[8px] text-gray-400 dark:text-gray-500 font-bold flex items-center gap-1">
                      <Clock className="w-2 h-2" />
                      {new Date(item.timestamp).toLocaleDateString()}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-gray-900 dark:text-white truncate mb-1">{item.title}</h4>
                  <div className="flex items-center gap-3">
                    <button 
                      onClick={() => { setUrl(item.url); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                      className="text-[10px] font-black text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 flex items-center gap-1 uppercase tracking-tighter"
                    >
                      <Search className="w-2.5 h-2.5" />
                      Re-search
                    </button>
                    <span className="text-[10px] font-black text-gray-300 dark:text-gray-600 uppercase tracking-tighter">{item.quality}</span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {/* FAQ Section */}
      <section className="w-full max-w-2xl">
        <h2 className="text-2xl font-black text-center mb-10 tracking-tight text-gray-900 dark:text-white">{t('faq')}</h2>
        <div className="space-y-3">
          {[1,2,3,4,5].map((i) => (
            <details key={i} className="group bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 shadow-sm overflow-hidden transition-colors">
              <summary className="flex items-center justify-between p-5 cursor-pointer font-bold select-none text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors text-sm">
                {t(`faq_1_q`)}
                <span className="group-open:rotate-180 transition-transform text-xs opacity-40">▼</span>
              </summary>
              <div className="px-5 pb-5 text-gray-500 dark:text-gray-400 font-medium leading-relaxed text-xs">
                {t(`faq_1_a`)}
              </div>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
