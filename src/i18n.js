import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";

const resources = {
  en: {
    translation: {
      reportIssue: "Report a Civic Issue",
      category: "Category",
      description: "Description",
      or: "── OR ──",
      recordVoice: "🎤 Record Issue with Voice",
      attachPhoto: "📷 Attach/Click Photo",
      location: "Location Selection",
      gpsLocation: "🎯 GPS Location",
      openMap: "🗺️ Open Map",
      submit: "Submit Complaint",
      checkingDuplicates: "Checking duplicates..."
    }
  },
  hi: {
    translation: {
      reportIssue: "नागरिक समस्या दर्ज करें",
      category: "श्रेणी",
      description: "विवरण",
      or: "── या ──",
      recordVoice: "🎤 अपनी आवाज़ में बोलकर दर्ज करें",
      attachPhoto: "📷 फोटो संलग्न करें / खींचें",
      location: "स्थान चयन",
      gpsLocation: "🎯 जीपीएस लोकेशन",
      openMap: "🗺️ नक्शा खोलें",
      submit: "शिकायत दर्ज करें",
      checkingDuplicates: "डुप्लिकेट की जाँच हो रही है..."
    }
  },
  bn: {
    translation: {
      reportIssue: "নাগরিক সমস্যা রিপোর্ট করুন",
      category: "বিভাগ",
      description: "বিবরণ",
      or: "── অথবা ──",
      recordVoice: "🎤 ভয়েস রেকর্ড করুন",
      attachPhoto: "📷 ছবি তুলুন বা আপলোড করুন",
      location: "অবস্থান নির্বাচন",
      gpsLocation: "🎯 জিপিএস লোকেশন",
      openMap: "🗺️ ম্যাপ খুলুন",
      submit: "অভিযোগ জমা দিন",
      checkingDuplicates: "পরীক্ষা করা হচ্ছে..."
    }
  }
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: "en",
    interpolation: {
      escapeValue: false
    }
  });

export default i18n;