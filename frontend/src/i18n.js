import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import Backend from 'i18next-http-backend';
import LanguageDetector from 'i18next-browser-languagedetector';

i18n
  .use(Backend)
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    fallbackLng: 'en',
    debug: false,
    interpolation: {
      escapeValue: false, 
    },
    resources: {
      en: {
        translation: {
          "welcome": "Welcome",
          "dashboard": "Dashboard",
          "report_issue": "Report Issue",
          "public_transparency": "Public Transparency",
        }
      },
      ta: {
        translation: {
          "welcome": "வரவேற்கிறோம்",
          "dashboard": "முகப்புப்பலகை",
          "report_issue": "சிக்கலை புகாரளிக்கவும்",
          "public_transparency": "பொது வெளிப்படைத்தன்மை",
        }
      },
      hi: {
        translation: {
          "welcome": "स्वागत है",
          "dashboard": "डैशबोर्ड",
          "report_issue": "समस्या दर्ज करें",
          "public_transparency": "सार्वजनिक पारदर्शिता",
        }
      }
    }
  });

export default i18n;
