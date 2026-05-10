import { useParams } from 'react-router-dom';
import Home from './Home';
import { Helmet } from 'react-helmet-async';
import { Download } from 'lucide-react';
import AdSense from './AdSense';

export default function PlatformPage() {
  const { 'platform-downloader': platformParam } = useParams();
  const platform = platformParam?.split('-')[0] || '';
  const platformName = platform.charAt(0).toUpperCase() + platform.slice(1);

  return (
    <>
      <Helmet>
        <title>{platformName} Downloader - No Watermark | SnapMedia</title>
        <meta name="description" content={`Download ${platformName} videos, audio and photos for free online with SnapMedia.`} />
      </Helmet>
      
      <div className="bg-blue-600 py-16 mb-[-100px] relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute translate-x-1/2 translate-y-1/2 right-10 bottom-10">
            <Download className="w-64 h-64 text-white" />
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 text-center text-white relative z-10">
          <h2 className="text-3xl md:text-4xl font-extrabold mb-3 uppercase tracking-tighter">{platformName} Downloader</h2>
          <p className="text-blue-100 font-medium text-lg">Fast, Free, and No Watermark</p>
        </div>
      </div>

      <Home />

      <div className="max-w-4xl mx-auto px-4 pb-20 mt-[-40px]">
        {/* Platform Specific Ad */}
        <div className="mb-12 bg-white dark:bg-gray-900 rounded-2xl min-h-[90px] overflow-hidden border border-gray-100 dark:border-gray-800 flex items-center justify-center">
          <AdSense slot="platform_banner" style={{ display: 'block', width: '100%', height: '90px' }} />
        </div>

        <div className="bg-white dark:bg-gray-900 rounded-3xl p-8 md:p-12 shadow-sm border border-gray-100 dark:border-gray-800 transition-colors">
          <h2 className="text-2xl md:text-3xl font-extrabold text-gray-900 dark:text-white mb-6 tracking-tight">How to download from {platformName}?</h2>
          <p className="text-gray-500 dark:text-gray-400 mb-8 leading-relaxed font-medium">
            Downloading media from {platformName} has never been easier. Our universal extraction tool ensures you get the highest quality available, whether it's 1080p video or high-fidelity audio. Just copy the link of your favorite content and paste it into our search bar.
          </p>
          
          <div className="grid md:grid-cols-2 gap-12 text-sm">
            <div>
              <h3 className="font-bold text-gray-900 dark:text-white mb-3 uppercase tracking-wider text-[10px] flex items-center gap-2">
                <span className="w-4 h-[2px] bg-blue-600"></span>
                Why use SnapMedia?
              </h3>
              <ul className="space-y-3 text-gray-400 dark:text-gray-500 font-medium">
                <li className="flex items-center gap-2"><div className="w-1 h-1 bg-blue-600 rounded-full"></div> No software installation required</li>
                <li className="flex items-center gap-2"><div className="w-1 h-1 bg-blue-600 rounded-full"></div> Unlimited downloads at no cost</li>
                <li className="flex items-center gap-2"><div className="w-1 h-1 bg-blue-600 rounded-full"></div> Original quality preserved</li>
                <li className="flex items-center gap-2"><div className="w-1 h-1 bg-blue-600 rounded-full"></div> Compatible with all devices</li>
              </ul>
            </div>
            <div>
              <h3 className="font-bold text-gray-900 dark:text-white mb-3 uppercase tracking-wider text-[10px] flex items-center gap-2">
                <span className="w-4 h-[2px] bg-blue-600"></span>
                Is it safe?
              </h3>
              <p className="text-gray-400 dark:text-gray-500 leading-relaxed font-medium">
                Absolutely. We do not store any transmitted files or track your download history. Your privacy is our priority. No registration is required to use our {platformName} downloader.
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
