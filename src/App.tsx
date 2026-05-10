import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useEffect } from 'react';
import { HelmetProvider } from 'react-helmet-async';
import './i18n';
import Layout from './components/Layout';
import Home from './components/Home';
import PlatformPage from './components/PlatformPage';
import LegalPage from './components/LegalPage';
import Dashboard from './components/Dashboard';

function App() {
  const { i18n } = useTranslation();

  // Detect RTL for Arabic
  useEffect(() => {
    document.dir = i18n.language === 'ar' ? 'rtl' : 'ltr';
  }, [i18n.language]);

  return (
    <HelmetProvider>
      <Router>
        <Layout>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/:platform-downloader" element={<PlatformPage />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/privacy-policy" element={<LegalPage type="privacy" />} />
            <Route path="/terms-of-service" element={<LegalPage type="terms" />} />
            <Route path="/contact" element={<LegalPage type="contact" />} />
          </Routes>
        </Layout>
      </Router>
    </HelmetProvider>
  );
}

export default App;
