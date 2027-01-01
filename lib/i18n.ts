// Lightweight i18n: English (default), Hindi, Gujarati. No library — a flat dictionary with English fallback.
// The chosen language lives in the `qcin_lang` cookie so server pages (app area) and client widgets agree across reloads.
// Technical terms and brand names (QCIN, NCR, CAPA, 8D, SPC, FPY, PPM, Cpk, ISO 9001) are intentionally kept in English.
export const LOCALES = ["en", "hi", "gu"] as const;
export type Locale = (typeof LOCALES)[number];
export const LANG_COOKIE = "qcin_lang";
export const LOCALE_NAMES: Record<Locale, string> = { en: "English", hi: "हिन्दी", gu: "ગુજરાતી" };
export const isLocale = (x: unknown): x is Locale => LOCALES.includes(x as Locale);

const en = {
  "nav.solutions": "Solutions", "nav.industries": "Industries", "nav.pricing": "Pricing", "nav.resources": "Resources", "nav.contact": "Contact",
  "nav.signin": "Sign in", "nav.guide": "Guidelines", "nav.learn": "Learning Centre", "nav.demo": "Live demo",
  "app.launchpad": "Launchpad", "app.dashboard": "Dashboard", "app.lite": "Shop-floor Lite", "app.inspections": "Inspections", "app.ncr": "NCR & CAPA",
  "app.complaints": "Customer Quality", "app.traceability": "Traceability", "app.suppliers": "Suppliers", "app.documents": "Documents",
  "app.calibration": "Calibration", "app.audits": "Audits", "app.training": "Training", "app.reports": "Reports", "app.billing": "Plan & billing", "app.my-plans": "My Plans", "app.settings": "Settings",
  "menu.dashboard": "Open dashboard", "menu.prefs": "My preferences", "menu.team": "Team & roles", "menu.guide": "Getting started guide", "menu.signout": "Sign out",
  "menu.workspace": "Workspace", "menu.role": "Role", "menu.signedin": "Signed in",
  "lp.title": "Quality Launchpad", "lp.sub": "Go live in about 15 minutes.", "lp.done": "All done — you're live!", "lp.left": "{done}/{total} done · about {min} minutes left.",
  "lp.s1": "Add your plant and lines", "lp.s1b": "So dashboards can filter by plant, line and shift.", "lp.s1c": "Add plant",
  "lp.s2": "Install an industry template pack", "lp.s2b": "One click adds ready-made checklists for your industry. Edit them later.",
  "lp.s3": "Run your first digital inspection", "lp.s3b": "Use your phone: measurements, photos, barcode and e-signature — works offline.", "lp.s3c": "Start inspection",
  "lp.s4": "Report a problem from the shop floor", "lp.s4b": "Try Shop-floor Lite: a marked-up photo and a voice note become an NCR.", "lp.s4c": "Open Lite mode",
  "lp.s5": "Invite your team", "lp.s5b": "Assign roles: Plant Manager, Supervisor, Quality, Operator…", "lp.s5c": "Invite people",
  "lp.s6": "Turn on push alerts on your phone", "lp.s6b": "Free instant alerts for NCRs, failed inspections, complaints and escalations — even when QCIN is closed.", "lp.s6c": "Turn on push",
  "lp.s7": "Connect Telegram, Google Sheets or Zapier", "lp.s7b": "Team alerts in a Telegram group, live data in a Google Sheet, or automations via Zapier.", "lp.s7c": "Connect",
  "lp.ask": "Ask your Founder / admin to do this.", "lp.tip": "Tip: open QCIN on your phone and use “Add to Home screen” to install it like an app.", "lp.min": "min",
  "lite.title": "Shop-floor Lite", "lite.start": "Start inspection", "lite.scan": "Scan / find a lot", "lite.mine": "My inspections", "lite.report": "Report a problem",
  "qr.placeholder": "What is wrong? e.g. Burr on bore, batch 42", "qr.minor": "Minor", "qr.major": "Major", "qr.critical": "Critical", "qr.photo": "Photo", "qr.voice": "Voice",
  "qr.send": "Send report", "qr.empty": "Say what is wrong — type a few words or record a voice note.", "qr.offline": "Saved on this device — it will be sent automatically when you are back online.",
  "qr.note": "Creates an NCR in your name; the quality team is alerted instantly.",
  "lang.label": "Language",
} as const;
export type Key = keyof typeof en;

const hi: Partial<Record<Key, string>> = {
  "nav.solutions": "समाधान", "nav.industries": "उद्योग", "nav.pricing": "मूल्य", "nav.resources": "संसाधन", "nav.contact": "संपर्क",
  "nav.signin": "साइन इन", "nav.guide": "दिशानिर्देश", "nav.learn": "लर्निंग सेंटर", "nav.demo": "लाइव डेमो",
  "app.launchpad": "लॉन्चपैड", "app.dashboard": "डैशबोर्ड", "app.lite": "शॉप-फ़्लोर लाइट", "app.inspections": "निरीक्षण", "app.ncr": "NCR और CAPA",
  "app.complaints": "ग्राहक गुणवत्ता", "app.traceability": "ट्रेसेबिलिटी", "app.suppliers": "आपूर्तिकर्ता", "app.documents": "दस्तावेज़",
  "app.calibration": "कैलिब्रेशन", "app.audits": "ऑडिट", "app.training": "प्रशिक्षण", "app.reports": "रिपोर्ट", "app.billing": "प्लान और बिलिंग", "app.my-plans": "मेरे प्लान", "app.settings": "सेटिंग्स",
  "menu.dashboard": "डैशबोर्ड खोलें", "menu.prefs": "मेरी प्राथमिकताएँ", "menu.team": "टीम और भूमिकाएँ", "menu.guide": "शुरुआती गाइड", "menu.signout": "साइन आउट",
  "menu.workspace": "वर्कस्पेस", "menu.role": "भूमिका", "menu.signedin": "साइन इन",
  "lp.title": "क्वालिटी लॉन्चपैड", "lp.sub": "लगभग 15 मिनट में शुरू करें।", "lp.done": "सब पूरा — आप लाइव हैं!", "lp.left": "{done}/{total} पूरे · लगभग {min} मिनट बाकी।",
  "lp.s1": "अपना प्लांट और लाइनें जोड़ें", "lp.s1b": "ताकि डैशबोर्ड प्लांट, लाइन और शिफ्ट के अनुसार फ़िल्टर हो सके।", "lp.s1c": "प्लांट जोड़ें",
  "lp.s2": "उद्योग टेम्पलेट पैक इंस्टॉल करें", "lp.s2b": "एक क्लिक में आपके उद्योग की तैयार चेकलिस्ट जुड़ जाती हैं। बाद में बदल सकते हैं।",
  "lp.s3": "पहला डिजिटल निरीक्षण करें", "lp.s3b": "फ़ोन से माप, फ़ोटो, बारकोड और ई-हस्ताक्षर — ऑफ़लाइन भी चलता है।", "lp.s3c": "निरीक्षण शुरू करें",
  "lp.s4": "शॉप फ़्लोर से समस्या रिपोर्ट करें", "lp.s4b": "शॉप-फ़्लोर लाइट आज़माएँ: चिह्नित फ़ोटो और वॉइस नोट से NCR बनता है।", "lp.s4c": "लाइट मोड खोलें",
  "lp.s5": "अपनी टीम को आमंत्रित करें", "lp.s5b": "भूमिकाएँ दें: प्लांट मैनेजर, सुपरवाइज़र, क्वालिटी, ऑपरेटर…", "lp.s5c": "लोगों को आमंत्रित करें",
  "lp.s6": "फ़ोन पर पुश अलर्ट चालू करें", "lp.s6b": "NCR, असफल निरीक्षण, शिकायत और एस्केलेशन के मुफ़्त तुरंत अलर्ट — QCIN बंद होने पर भी।", "lp.s6c": "पुश चालू करें",
  "lp.s7": "Telegram, Google Sheets या Zapier जोड़ें", "lp.s7b": "Telegram ग्रुप में अलर्ट, Google Sheet में लाइव डेटा या Zapier से ऑटोमेशन।", "lp.s7c": "जोड़ें",
  "lp.ask": "यह काम अपने फ़ाउंडर / एडमिन से करवाएँ।", "lp.tip": "सुझाव: फ़ोन पर QCIN खोलें और “होम स्क्रीन में जोड़ें” से इसे ऐप की तरह इंस्टॉल करें।", "lp.min": "मिनट",
  "lite.title": "शॉप-फ़्लोर लाइट", "lite.start": "निरीक्षण शुरू करें", "lite.scan": "लॉट स्कैन / खोजें", "lite.mine": "मेरे निरीक्षण", "lite.report": "समस्या रिपोर्ट करें",
  "qr.placeholder": "क्या गलत है? जैसे: बोर पर बर, बैच 42", "qr.minor": "मामूली", "qr.major": "बड़ी", "qr.critical": "गंभीर", "qr.photo": "फ़ोटो", "qr.voice": "आवाज़",
  "qr.send": "रिपोर्ट भेजें", "qr.empty": "बताएँ क्या गलत है — कुछ शब्द लिखें या वॉइस नोट रिकॉर्ड करें।", "qr.offline": "इस डिवाइस पर सेव हो गया — इंटरनेट आने पर अपने-आप भेज दिया जाएगा।",
  "qr.note": "आपके नाम से NCR बनेगा; क्वालिटी टीम को तुरंत सूचना मिलेगी।",
  "lang.label": "भाषा",
};

const gu: Partial<Record<Key, string>> = {
  "nav.solutions": "સોલ્યુશન્સ", "nav.industries": "ઉદ્યોગો", "nav.pricing": "કિંમત", "nav.resources": "સંસાધનો", "nav.contact": "સંપર્ક",
  "nav.signin": "સાઇન ઇન", "nav.guide": "માર્ગદર્શિકા", "nav.learn": "લર્નિંગ સેન્ટર", "nav.demo": "લાઇવ ડેમો",
  "app.launchpad": "લૉન્ચપેડ", "app.dashboard": "ડેશબોર્ડ", "app.lite": "શોપ-ફ્લોર લાઇટ", "app.inspections": "નિરીક્ષણ", "app.ncr": "NCR અને CAPA",
  "app.complaints": "ગ્રાહક ગુણવત્તા", "app.traceability": "ટ્રેસેબિલિટી", "app.suppliers": "સપ્લાયર્સ", "app.documents": "દસ્તાવેજો",
  "app.calibration": "કેલિબ્રેશન", "app.audits": "ઓડિટ", "app.training": "તાલીમ", "app.reports": "રિપોર્ટ્સ", "app.billing": "પ્લાન અને બિલિંગ", "app.my-plans": "મારા પ્લાન", "app.settings": "સેટિંગ્સ",
  "menu.dashboard": "ડેશબોર્ડ ખોલો", "menu.prefs": "મારી પસંદગીઓ", "menu.team": "ટીમ અને ભૂમિકાઓ", "menu.guide": "શરૂઆતની માર્ગદર્શિકા", "menu.signout": "સાઇન આઉટ",
  "menu.workspace": "વર્કસ્પેસ", "menu.role": "ભૂમિકા", "menu.signedin": "સાઇન ઇન",
  "lp.title": "ક્વોલિટી લૉન્ચપેડ", "lp.sub": "આશરે 15 મિનિટમાં શરૂ કરો.", "lp.done": "બધું પૂર્ણ — તમે લાઇવ છો!", "lp.left": "{done}/{total} પૂર્ણ · આશરે {min} મિનિટ બાકી.",
  "lp.s1": "તમારો પ્લાન્ટ અને લાઇન ઉમેરો", "lp.s1b": "જેથી ડેશબોર્ડ પ્લાન્ટ, લાઇન અને શિફ્ટ મુજબ ફિલ્ટર કરી શકે.", "lp.s1c": "પ્લાન્ટ ઉમેરો",
  "lp.s2": "ઉદ્યોગ ટેમ્પ્લેટ પેક ઇન્સ્ટોલ કરો", "lp.s2b": "એક ક્લિકમાં તમારા ઉદ્યોગની તૈયાર ચેકલિસ્ટ ઉમેરાય છે. પછી ફેરફાર કરી શકો.",
  "lp.s3": "પ્રથમ ડિજિટલ નિરીક્ષણ કરો", "lp.s3b": "ફોનથી માપ, ફોટો, બારકોડ અને ઇ-સહી — ઑફલાઇન પણ ચાલે છે.", "lp.s3c": "નિરીક્ષણ શરૂ કરો",
  "lp.s4": "શોપ ફ્લોર પરથી સમસ્યા રિપોર્ટ કરો", "lp.s4b": "શોપ-ફ્લોર લાઇટ અજમાવો: માર્ક કરેલો ફોટો અને વૉઇસ નોટ NCR બને છે.", "lp.s4c": "લાઇટ મોડ ખોલો",
  "lp.s5": "તમારી ટીમને આમંત્રિત કરો", "lp.s5b": "ભૂમિકાઓ આપો: પ્લાન્ટ મેનેજર, સુપરવાઇઝર, ક્વોલિટી, ઓપરેટર…", "lp.s5c": "લોકોને આમંત્રિત કરો",
  "lp.s6": "ફોન પર પુશ એલર્ટ ચાલુ કરો", "lp.s6b": "NCR, નિષ્ફળ નિરીક્ષણ, ફરિયાદ અને એસ્કેલેશન માટે મફત તાત્કાલિક એલર્ટ — QCIN બંધ હોય ત્યારે પણ.", "lp.s6c": "પુશ ચાલુ કરો",
  "lp.s7": "Telegram, Google Sheets અથવા Zapier જોડો", "lp.s7b": "Telegram ગ્રુપમાં એલર્ટ, Google Sheetમાં લાઇવ ડેટા અથવા Zapier દ્વારા ઓટોમેશન.", "lp.s7c": "જોડો",
  "lp.ask": "આ કામ તમારા ફાઉન્ડર / એડમિનને કરવા કહો.", "lp.tip": "ટીપ: ફોન પર QCIN ખોલો અને “હોમ સ્ક્રીન પર ઉમેરો” વડે તેને એપની જેમ ઇન્સ્ટોલ કરો.", "lp.min": "મિનિટ",
  "lite.title": "શોપ-ફ્લોર લાઇટ", "lite.start": "નિરીક્ષણ શરૂ કરો", "lite.scan": "લોટ સ્કેન / શોધો", "lite.mine": "મારા નિરીક્ષણ", "lite.report": "સમસ્યા રિપોર્ટ કરો",
  "qr.placeholder": "શું ખોટું છે? દા.ત. બોર પર બર, બેચ 42", "qr.minor": "નાની", "qr.major": "મોટી", "qr.critical": "ગંભીર", "qr.photo": "ફોટો", "qr.voice": "અવાજ",
  "qr.send": "રિપોર્ટ મોકલો", "qr.empty": "શું ખોટું છે તે કહો — થોડા શબ્દો લખો અથવા વૉઇસ નોટ રેકોર્ડ કરો.", "qr.offline": "આ ડિવાઇસ પર સેવ થયું — ઇન્ટરનેટ આવતાં આપમેળે મોકલાશે.",
  "qr.note": "તમારા નામે NCR બનશે; ક્વોલિટી ટીમને તરત જાણ થશે.",
  "lang.label": "ભાષા",
};

const DICTS: Record<Locale, Partial<Record<Key, string>>> = { en, hi, gu };

/** Translate with English fallback and {var} interpolation */
export function t(locale: Locale | undefined, key: Key, vars?: Record<string, string | number>) {
  let s: string = DICTS[locale ?? "en"]?.[key] ?? en[key];
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v));
  return s;
}

/** Client: read the saved language from the cookie */
export const readLangCookie = (): Locale => {
  if (typeof document === "undefined") return "en";
  const v = document.cookie.match(/(?:^|; )qcin_lang=(\w+)/)?.[1];
  return isLocale(v) ? v : "en";
};
