import type { Locale } from "@/lib/i18n";

// Guidelines page content (timeline + checklist) in English, Hindi and Gujarati.
// Links point to real QCIN pages; technical terms stay in English.
export type Milestone = { title: string; summary: string; steps: string[]; links: [string, string][] };
export type Guide = {
  meta: { title: string; description: string };
  h1: string; intro: string; progress: string; more: string; checklistTitle: string; checklistHint: string; checklist: string[];
  milestones: Milestone[]; help: string; cta: [string, string][];
};

const en: Guide = {
  meta: { title: "QCIN Guidelines – Getting Started with Manufacturing Quality Software", description: "Seven practical steps to go live with QCIN: workspace and plant setup, inspection checklists, defects, CAPA and 8D, KPIs, traceability and audit readiness." },
  h1: "Your path to better quality with QCIN",
  intro: "Seven milestones take your plant from first login to audit-ready quality. Open any step for detailed instructions.",
  progress: "Your progress through the guide", more: "Show instructions",
  checklistTitle: "Getting-started checklist", checklistHint: "Tick items as you finish them — saved on this device.",
  checklist: ["Create my account and company workspace", "Add my plant, lines and shifts", "Install an industry template pack or build a checklist", "Run my first inspection on a phone", "Raise an NCR for a defect and assign containment", "Invite my team with the right roles", "Turn on push or Telegram alerts", "Review FPY, PPM and the Pareto chart on the dashboard"],
  milestones: [
    { title: "Discover QCIN", summary: "See how inspections, NCR/CAPA, SPC and traceability connect in one platform.",
      steps: ["Try the interactive demo with sample data — no sign-up needed.", "Estimate your cost of poor quality with the calculator.", "Compare plans; the Free / Solo plan costs nothing."],
      links: [["Interactive demo", "/demo"], ["Quality cost calculator", "/roi-calculator"], ["Pricing", "/pricing"]] },
    { title: "Set up a workspace and plant", summary: "Create your company workspace, add plants and lines, and invite your team.",
      steps: ["Sign up with email or Google; the person who creates the workspace becomes its owner (Founder).", "In Settings → Plants & lines, add each plant and production line.", "In Settings → Users & roles, invite people as Plant Manager, Supervisor, Quality Manager, Inspector or Operator.", "Follow the Launchpad inside the app — it ticks steps off automatically."],
      links: [["Create account", "/signup"], ["Launchpad", "/launchpad"]] },
    { title: "Create inspection checklists", summary: "Turn paper check sheets into guided digital checklists.",
      steps: ["Install a one-click industry pack, or start from the public template library.", "Add steps: Pass/Fail, measurements with LSL/USL, photo evidence, notes or barcode scans.", "Publish the checklist; edits create a new version so history stays intact."],
      links: [["Template library", "/templates"], ["Checklist builder", "/inspections/templates"]] },
    { title: "Record inspections and identify defects", summary: "Inspect on the shop floor — even offline — and catch defects immediately.",
      steps: ["Open Inspections → New on a phone or tablet and pick plant, line, shift and lot.", "Out-of-spec measurements are flagged as you type; add photos, voice notes and the inspector's e-signature.", "No signal? The inspection is saved on the device and syncs automatically.", "Operators can use Shop-floor Lite to report a problem with a marked-up photo."],
      links: [["Start an inspection", "/inspections/new"], ["Shop-floor Lite", "/lite"]] },
    { title: "Manage CAPA and 8D corrective actions", summary: "Contain the problem, find the root cause and prove the fix works.",
      steps: ["Raise an NCR from a failed inspection, complaint or audit finding.", "Record containment, then analyse with 5 Whys and the fishbone diagram.", "Assign corrective and preventive actions with owners and due dates; overdue items escalate.", "Verify effectiveness, close the NCR and download the 8D report as PDF."],
      links: [["NCR & CAPA", "/ncr"], ["8D guide", "/resources"]] },
    { title: "Track KPIs and traceability", summary: "Watch FPY, PPM, scrap, Cpk/Ppk and COPQ, and trace any lot forwards or backwards.",
      steps: ["Use the dashboard filters for plant, shift and date range.", "Read X-bar/R charts and the defect Pareto to focus improvement.", "Link lots to their inputs and shipments to see recall impact in seconds.", "Export any report to Excel, CSV or PDF."],
      links: [["Dashboard", "/dashboard"], ["Traceability", "/traceability"], ["Reports", "/reports"]] },
    { title: "Improve quality and prepare for audits", summary: "Keep documents, calibration, training and internal audits ready for ISO 9001.",
      steps: ["Control documents with revisions, approvals and read-and-understood records.", "Keep gauges in calibration; QCIN warns before they fall due.", "Maintain the training and competency matrix.", "Plan internal audits, record findings and turn them into CAPA."],
      links: [["Documents", "/documents"], ["Calibration", "/calibration"], ["Audits", "/audits"], ["Learning Centre", "/learn"]] },
  ],
  help: "Need help? Email qcintechnology@gmail.com or SMS 9016670755 (SMS only).",
  cta: [["Start free", "/signup"], ["Try the demo", "/demo"]],
};

const hi: Guide = {
  meta: { title: "QCIN दिशानिर्देश – मैन्युफैक्चरिंग क्वालिटी सॉफ़्टवेयर से शुरुआत", description: "QCIN के साथ लाइव होने के सात व्यावहारिक कदम: वर्कस्पेस और प्लांट सेटअप, निरीक्षण चेकलिस्ट, दोष, CAPA और 8D, KPI, ट्रेसेबिलिटी और ऑडिट की तैयारी।" },
  h1: "QCIN के साथ बेहतर गुणवत्ता की राह",
  intro: "सात पड़ाव आपके प्लांट को पहले लॉगिन से ऑडिट के लिए तैयार गुणवत्ता तक ले जाते हैं। विस्तृत निर्देशों के लिए कोई भी चरण खोलें।",
  progress: "गाइड में आपकी प्रगति", more: "निर्देश देखें",
  checklistTitle: "शुरुआती चेकलिस्ट", checklistHint: "काम पूरा होने पर टिक करें — इसी डिवाइस पर सेव रहता है।",
  checklist: ["अपना खाता और कंपनी वर्कस्पेस बनाएँ", "प्लांट, लाइन और शिफ्ट जोड़ें", "उद्योग टेम्पलेट पैक इंस्टॉल करें या चेकलिस्ट बनाएँ", "फ़ोन पर पहला निरीक्षण करें", "दोष के लिए NCR बनाएँ और कंटेनमेंट सौंपें", "सही भूमिकाओं के साथ टीम को आमंत्रित करें", "पुश या Telegram अलर्ट चालू करें", "डैशबोर्ड पर FPY, PPM और Pareto चार्ट देखें"],
  milestones: [
    { title: "QCIN को जानें", summary: "देखें कि निरीक्षण, NCR/CAPA, SPC और ट्रेसेबिलिटी एक ही प्लेटफ़ॉर्म में कैसे जुड़ते हैं।",
      steps: ["सैंपल डेटा के साथ इंटरैक्टिव डेमो आज़माएँ — साइन-अप की ज़रूरत नहीं।", "कैलकुलेटर से खराब गुणवत्ता की लागत का अनुमान लगाएँ।", "प्लान की तुलना करें; Free / Solo प्लान मुफ़्त है।"],
      links: [["इंटरैक्टिव डेमो", "/demo"], ["क्वालिटी लागत कैलकुलेटर", "/roi-calculator"], ["मूल्य", "/pricing"]] },
    { title: "वर्कस्पेस और प्लांट सेट करें", summary: "कंपनी वर्कस्पेस बनाएँ, प्लांट और लाइनें जोड़ें और टीम को आमंत्रित करें।",
      steps: ["ईमेल या Google से साइन अप करें; वर्कस्पेस बनाने वाला उसका मालिक (फ़ाउंडर) होता है।", "Settings → Plants & lines में हर प्लांट और प्रोडक्शन लाइन जोड़ें।", "Settings → Users & roles में लोगों को प्लांट मैनेजर, सुपरवाइज़र, क्वालिटी मैनेजर, इंस्पेक्टर या ऑपरेटर के रूप में आमंत्रित करें।", "ऐप के अंदर लॉन्चपैड का पालन करें — यह चरण अपने-आप पूरे दिखाता है।"],
      links: [["खाता बनाएँ", "/signup"], ["लॉन्चपैड", "/launchpad"]] },
    { title: "निरीक्षण चेकलिस्ट बनाएँ", summary: "कागज़ी चेक शीट को गाइडेड डिजिटल चेकलिस्ट में बदलें।",
      steps: ["एक क्लिक में उद्योग पैक इंस्टॉल करें, या सार्वजनिक टेम्पलेट लाइब्रेरी से शुरू करें।", "चरण जोड़ें: पास/फ़ेल, LSL/USL के साथ माप, फ़ोटो, नोट या बारकोड स्कैन।", "चेकलिस्ट प्रकाशित करें; बदलाव नया वर्ज़न बनाते हैं ताकि इतिहास सुरक्षित रहे।"],
      links: [["टेम्पलेट लाइब्रेरी", "/templates"], ["चेकलिस्ट बिल्डर", "/inspections/templates"]] },
    { title: "निरीक्षण दर्ज करें और दोष पहचानें", summary: "शॉप फ़्लोर पर निरीक्षण करें — ऑफ़लाइन भी — और दोष तुरंत पकड़ें।",
      steps: ["फ़ोन या टैबलेट पर Inspections → New खोलें और प्लांट, लाइन, शिफ्ट और लॉट चुनें।", "स्पेक से बाहर माप टाइप करते ही दिखते हैं; फ़ोटो, वॉइस नोट और इंस्पेक्टर का ई-हस्ताक्षर जोड़ें।", "नेटवर्क नहीं? निरीक्षण डिवाइस पर सेव होकर अपने-आप सिंक हो जाता है।", "ऑपरेटर शॉप-फ़्लोर लाइट से चिह्नित फ़ोटो के साथ समस्या रिपोर्ट कर सकते हैं।"],
      links: [["निरीक्षण शुरू करें", "/inspections/new"], ["शॉप-फ़्लोर लाइट", "/lite"]] },
    { title: "CAPA और 8D सुधारात्मक कार्रवाई", summary: "समस्या रोकें, मूल कारण खोजें और साबित करें कि समाधान काम करता है।",
      steps: ["असफल निरीक्षण, शिकायत या ऑडिट निष्कर्ष से NCR बनाएँ।", "कंटेनमेंट दर्ज करें, फिर 5 Whys और फ़िशबोन से विश्लेषण करें।", "मालिक और तारीख के साथ सुधारात्मक व निवारक कार्रवाई सौंपें; देरी होने पर एस्केलेशन होता है।", "प्रभावशीलता जाँचें, NCR बंद करें और 8D रिपोर्ट PDF डाउनलोड करें।"],
      links: [["NCR और CAPA", "/ncr"], ["8D गाइड", "/resources"]] },
    { title: "KPI और ट्रेसेबिलिटी ट्रैक करें", summary: "FPY, PPM, स्क्रैप, Cpk/Ppk और COPQ देखें, और किसी भी लॉट को आगे-पीछे ट्रेस करें।",
      steps: ["प्लांट, शिफ्ट और तारीख के फ़िल्टर इस्तेमाल करें।", "X-bar/R चार्ट और दोष Pareto से सुधार पर ध्यान दें।", "लॉट को इनपुट और शिपमेंट से जोड़ें ताकि रिकॉल प्रभाव तुरंत दिखे।", "कोई भी रिपोर्ट Excel, CSV या PDF में निर्यात करें।"],
      links: [["डैशबोर्ड", "/dashboard"], ["ट्रेसेबिलिटी", "/traceability"], ["रिपोर्ट", "/reports"]] },
    { title: "गुणवत्ता सुधारें और ऑडिट की तैयारी करें", summary: "ISO 9001 के लिए दस्तावेज़, कैलिब्रेशन, प्रशिक्षण और आंतरिक ऑडिट तैयार रखें।",
      steps: ["रिवीज़न, अनुमोदन और पढ़ने की पुष्टि के साथ दस्तावेज़ नियंत्रित करें।", "गेज कैलिब्रेशन में रखें; QCIN देय तिथि से पहले चेतावनी देता है।", "प्रशिक्षण और योग्यता मैट्रिक्स बनाए रखें।", "आंतरिक ऑडिट की योजना बनाएँ, निष्कर्ष दर्ज करें और उन्हें CAPA में बदलें।"],
      links: [["दस्तावेज़", "/documents"], ["कैलिब्रेशन", "/calibration"], ["ऑडिट", "/audits"], ["लर्निंग सेंटर", "/learn"]] },
  ],
  help: "मदद चाहिए? qcintechnology@gmail.com पर ईमेल करें या 9016670755 पर SMS करें (केवल SMS)।",
  cta: [["मुफ़्त शुरू करें", "/signup"], ["डेमो आज़माएँ", "/demo"]],
};

const gu: Guide = {
  meta: { title: "QCIN માર્ગદર્શિકા – મેન્યુફેક્ચરિંગ ક્વોલિટી સોફ્ટવેરની શરૂઆત", description: "QCIN સાથે લાઇવ થવાના સાત વ્યવહારુ પગલાં: વર્કસ્પેસ અને પ્લાન્ટ સેટઅપ, નિરીક્ષણ ચેકલિસ્ટ, ખામીઓ, CAPA અને 8D, KPI, ટ્રેસેબિલિટી અને ઓડિટની તૈયારી." },
  h1: "QCIN સાથે વધુ સારી ગુણવત્તાનો માર્ગ",
  intro: "સાત પડાવ તમારા પ્લાન્ટને પ્રથમ લૉગિનથી ઓડિટ માટે તૈયાર ગુણવત્તા સુધી લઈ જાય છે. વિગતવાર સૂચનાઓ માટે કોઈપણ પગલું ખોલો.",
  progress: "માર્ગદર્શિકામાં તમારી પ્રગતિ", more: "સૂચનાઓ જુઓ",
  checklistTitle: "શરૂઆતની ચેકલિસ્ટ", checklistHint: "કામ પૂરું થાય ત્યારે ટિક કરો — આ ડિવાઇસ પર સેવ રહે છે.",
  checklist: ["મારું એકાઉન્ટ અને કંપની વર્કસ્પેસ બનાવો", "પ્લાન્ટ, લાઇન અને શિફ્ટ ઉમેરો", "ઉદ્યોગ ટેમ્પ્લેટ પેક ઇન્સ્ટોલ કરો અથવા ચેકલિસ્ટ બનાવો", "ફોન પર પ્રથમ નિરીક્ષણ કરો", "ખામી માટે NCR બનાવો અને કન્ટેનમેન્ટ સોંપો", "યોગ્ય ભૂમિકાઓ સાથે ટીમને આમંત્રિત કરો", "પુશ અથવા Telegram એલર્ટ ચાલુ કરો", "ડેશબોર્ડ પર FPY, PPM અને Pareto ચાર્ટ જુઓ"],
  milestones: [
    { title: "QCIN ને જાણો", summary: "નિરીક્ષણ, NCR/CAPA, SPC અને ટ્રેસેબિલિટી એક જ પ્લેટફોર્મમાં કેવી રીતે જોડાય છે તે જુઓ.",
      steps: ["સેમ્પલ ડેટા સાથે ઇન્ટરેક્ટિવ ડેમો અજમાવો — સાઇન-અપની જરૂર નથી.", "કેલ્ક્યુલેટરથી ખરાબ ગુણવત્તાના ખર્ચનો અંદાજ કાઢો.", "પ્લાનની તુલના કરો; Free / Solo પ્લાન મફત છે."],
      links: [["ઇન્ટરેક્ટિવ ડેમો", "/demo"], ["ક્વોલિટી ખર્ચ કેલ્ક્યુલેટર", "/roi-calculator"], ["કિંમત", "/pricing"]] },
    { title: "વર્કસ્પેસ અને પ્લાન્ટ સેટ કરો", summary: "કંપની વર્કસ્પેસ બનાવો, પ્લાન્ટ અને લાઇન ઉમેરો અને ટીમને આમંત્રિત કરો.",
      steps: ["ઇમેઇલ અથવા Google થી સાઇન અપ કરો; વર્કસ્પેસ બનાવનાર તેનો માલિક (ફાઉન્ડર) બને છે.", "Settings → Plants & lines માં દરેક પ્લાન્ટ અને પ્રોડક્શન લાઇન ઉમેરો.", "Settings → Users & roles માં લોકોને પ્લાન્ટ મેનેજર, સુપરવાઇઝર, ક્વોલિટી મેનેજર, ઇન્સ્પેક્ટર અથવા ઓપરેટર તરીકે આમંત્રિત કરો.", "એપની અંદર લૉન્ચપેડ અનુસરો — તે પગલાં આપમેળે પૂર્ણ બતાવે છે."],
      links: [["એકાઉન્ટ બનાવો", "/signup"], ["લૉન્ચપેડ", "/launchpad"]] },
    { title: "નિરીક્ષણ ચેકલિસ્ટ બનાવો", summary: "કાગળની ચેક શીટને માર્ગદર્શિત ડિજિટલ ચેકલિસ્ટમાં ફેરવો.",
      steps: ["એક ક્લિકમાં ઉદ્યોગ પેક ઇન્સ્ટોલ કરો, અથવા જાહેર ટેમ્પ્લેટ લાઇબ્રેરીથી શરૂ કરો.", "પગલાં ઉમેરો: પાસ/ફેલ, LSL/USL સાથે માપ, ફોટો, નોંધ અથવા બારકોડ સ્કેન.", "ચેકલિસ્ટ પ્રકાશિત કરો; ફેરફારથી નવું વર્ઝન બને છે જેથી ઇતિહાસ સુરક્ષિત રહે."],
      links: [["ટેમ્પ્લેટ લાઇબ્રેરી", "/templates"], ["ચેકલિસ્ટ બિલ્ડર", "/inspections/templates"]] },
    { title: "નિરીક્ષણ નોંધો અને ખામીઓ ઓળખો", summary: "શોપ ફ્લોર પર નિરીક્ષણ કરો — ઑફલાઇન પણ — અને ખામીઓ તરત પકડો.",
      steps: ["ફોન અથવા ટેબ્લેટ પર Inspections → New ખોલો અને પ્લાન્ટ, લાઇન, શિફ્ટ અને લોટ પસંદ કરો.", "સ્પેક બહારના માપ ટાઇપ કરતાં જ દેખાય છે; ફોટો, વૉઇસ નોટ અને ઇન્સ્પેક્ટરની ઇ-સહી ઉમેરો.", "નેટવર્ક નથી? નિરીક્ષણ ડિવાઇસ પર સેવ થઈ આપમેળે સિંક થાય છે.", "ઓપરેટર શોપ-ફ્લોર લાઇટથી માર્ક કરેલા ફોટો સાથે સમસ્યા રિપોર્ટ કરી શકે છે."],
      links: [["નિરીક્ષણ શરૂ કરો", "/inspections/new"], ["શોપ-ફ્લોર લાઇટ", "/lite"]] },
    { title: "CAPA અને 8D સુધારાત્મક પગલાં", summary: "સમસ્યા અટકાવો, મૂળ કારણ શોધો અને સાબિત કરો કે ઉકેલ કામ કરે છે.",
      steps: ["નિષ્ફળ નિરીક્ષણ, ફરિયાદ અથવા ઓડિટ તારણથી NCR બનાવો.", "કન્ટેનમેન્ટ નોંધો, પછી 5 Whys અને ફિશબોનથી વિશ્લેષણ કરો.", "માલિક અને તારીખ સાથે સુધારાત્મક અને નિવારક પગલાં સોંપો; મોડું થાય તો એસ્કેલેશન થાય છે.", "અસરકારકતા ચકાસો, NCR બંધ કરો અને 8D રિપોર્ટ PDF ડાઉનલોડ કરો."],
      links: [["NCR અને CAPA", "/ncr"], ["8D માર્ગદર્શિકા", "/resources"]] },
    { title: "KPI અને ટ્રેસેબિલિટી ટ્રેક કરો", summary: "FPY, PPM, સ્ક્રેપ, Cpk/Ppk અને COPQ જુઓ, અને કોઈપણ લોટને આગળ-પાછળ ટ્રેસ કરો.",
      steps: ["પ્લાન્ટ, શિફ્ટ અને તારીખના ફિલ્ટર વાપરો.", "X-bar/R ચાર્ટ અને ખામી Pareto થી સુધારા પર ધ્યાન આપો.", "લોટને ઇનપુટ અને શિપમેન્ટ સાથે જોડો જેથી રિકૉલ અસર તરત દેખાય.", "કોઈપણ રિપોર્ટ Excel, CSV અથવા PDF માં નિકાસ કરો."],
      links: [["ડેશબોર્ડ", "/dashboard"], ["ટ્રેસેબિલિટી", "/traceability"], ["રિપોર્ટ્સ", "/reports"]] },
    { title: "ગુણવત્તા સુધારો અને ઓડિટની તૈયારી કરો", summary: "ISO 9001 માટે દસ્તાવેજો, કેલિબ્રેશન, તાલીમ અને આંતરિક ઓડિટ તૈયાર રાખો.",
      steps: ["રિવિઝન, મંજૂરી અને વાંચ્યાની પુષ્ટિ સાથે દસ્તાવેજો નિયંત્રિત કરો.", "ગેજ કેલિબ્રેશનમાં રાખો; QCIN નિયત તારીખ પહેલાં ચેતવણી આપે છે.", "તાલીમ અને યોગ્યતા મેટ્રિક્સ જાળવો.", "આંતરિક ઓડિટનું આયોજન કરો, તારણો નોંધો અને તેને CAPA માં ફેરવો."],
      links: [["દસ્તાવેજો", "/documents"], ["કેલિબ્રેશન", "/calibration"], ["ઓડિટ", "/audits"], ["લર્નિંગ સેન્ટર", "/learn"]] },
  ],
  help: "મદદ જોઈએ? qcintechnology@gmail.com પર ઇમેઇલ કરો અથવા 9016670755 પર SMS કરો (ફક્ત SMS).",
  cta: [["મફત શરૂ કરો", "/signup"], ["ડેમો અજમાવો", "/demo"]],
};

export const GUIDES: Record<Locale, Guide> = { en, hi, gu };
