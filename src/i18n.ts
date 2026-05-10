import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

const resources = {
  en: {
    translation: {
      "app_name": "SnapCliply",
      "tagline": "Fast, Free, No Watermark - mediasnap.us",
      "placeholder": "Paste link here (TikTok, YouTube, Twitter, etc.)",
      "download": "Download",
      "how_it_works": "How it works",
      "step_1": "Copy the URL of the video without watermark.",
      "step_2": "Paste the link into the input field above.",
      "step_3": "Click Download and choose the 'No Watermark' format.",
      "faq": "Frequently Asked Questions",
      "faq_1_q": "Is it really without watermark?",
      "faq_1_a": "Yes, our TikTok downloader extracts the original HD video without any logo.",
      "privacy": "Privacy Policy",
      "terms": "Terms of Service",
      "contact": "Contact",
      "unsupported": "Platform not supported yet.",
      "loading": "Processing your link...",
      "error": "Something went wrong. Please check the URL.",
    }
  },
  fr: {
    translation: {
      "app_name": "SnapCliply",
      "tagline": "Rapide, Gratuit, Sans Filigrane - mediasnap.us",
      "placeholder": "Collez le lien ici (TikTok, YouTube, Twitter, etc.)",
      "download": "Télécharger",
      "how_it_works": "Comment ça marche",
      "step_1": "Copiez l'URL de la vidéo que vous souhaitez.",
      "step_2": "Collez le lien dans le champ ci-dessus.",
      "step_3": "Cliquez sur Télécharger et choisissez le format 'Sans Filigrane'.",
      "faq": "Foire Aux Questions",
      "faq_1_q": "Est-ce vraiment sans filigrane ?",
      "faq_1_a": "Oui, notre outil TikTok extrait la vidéo HD originale sans aucun logo.",
      "privacy": "Politique de confidentialité",
      "terms": "Conditions d'utilisation",
      "contact": "Contact",
      "unsupported": "Plateforme non supportée pour le moment.",
      "loading": "Traitement de votre lien...",
      "error": "Une erreur est survenue. Vérifiez l'URL.",
    }
  },
  es: {
    translation: {
      "app_name": "SnapMedia",
      "tagline": "Descarga vídeos y audios de redes sociales",
      "placeholder": "Pega el enlace aquí (TikTok, YouTube, IG, etc.)",
      "download": "Descargar",
      "how_it_works": "Cómo funciona",
      "step_1": "Copia la URL del vídeo que quieras descargar.",
      "step_2": "Pega el enlace en el campo de arriba.",
      "step_3": "Haz clic en Descargar y elige tu formato.",
      "faq": "Preguntas frecuentes",
      "faq_1_q": "¿Es gratis?",
      "faq_1_a": "Sí, nuestro servicio es completamente gratuito e ilimitado.",
    }
  },
  ar: {
    translation: {
      "app_name": "SnapMedia",
      "tagline": "تحميل الفيديو والصوت من وسائل التواصل الاجتماعي",
      "placeholder": "أدخل الرابط هنا (تيك توك، يوتيوب، إنستقرام، إلخ)",
      "download": "تحميل",
      "how_it_works": "كيف يعمل",
      "step_1": "انسخ رابط الفيديو الذي تريد تحميله.",
      "step_2": "الصق الرابط في الحقل أعلاه.",
      "step_3": "انقر فوق تحميل واختر التنسيق الخاص بك.",
      "faq": "الأسئلة الشائعة",
      "faq_1_q": "هل هو مجاني؟",
      "faq_1_a": "نعم، خدمتنا مجانية بالكامل وغير محدودة.",
    }
  }
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false
    }
  });

export default i18n;
