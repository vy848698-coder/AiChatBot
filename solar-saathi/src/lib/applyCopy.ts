// "Apply now": the customer's consent, connection details and documents,
// after the plan (or after booking). Customer-facing copy in English, Hindi
// and Odia. The consent and declaration are legal text: change them only
// with the client, and bump CONSENT_VERSION when they change (the exact
// text the customer agreed to is stored with their application).
// Hindi and Odia need a native-speaker / legal review before launch.

import type { Lang } from "./i18n";

export const CONSENT_VERSION = "2026-11-v3";
export const COMPANY = "Clans Machina Energy Pvt. Ltd.";

export const DOC_IDS = ["bill", "aadhaar", "pan", "bank", "ror", "roof"] as const;
export type DocId = (typeof DOC_IDS)[number];
// [minimum, maximum] files per document. PAN and ROR are optional (Nov 2026).
export const DOC_COUNT: Record<DocId, [number, number]> = { bill: [1, 1], aadhaar: [1, 1], pan: [0, 1], bank: [1, 1], ror: [0, 1], roof: [2, 4] };
export const REQUIRED_DOCS = DOC_IDS.filter((id) => DOC_COUNT[id][0] > 0);
export const DOC_MAX_MB = 5;
// Uploads through the chatbot's own server (the fallback) stay under Vercel's 4.5 MB.
export const VIA_SERVER_MAX_MB = 4;

// Odisha's four electricity companies (PM Surya Ghar asks for the DISCOM).
export const ODISHA_DISCOMS = ["TPCODL", "TPSODL", "TPWODL", "TPNODL"] as const;

type Copy = {
  section: string;
  cta: string;
  ctaSub: string;
  bookedCta: string;
  bookedSub: string;
  bookedSay: string; // spoken after booking, pointing to the button below
  consent: {
    say: string;
    title: string;
    points: [string, string][]; // the notice: what, why, who, how long, rights, safety
    declarationTitle: string;
    declaration: string[];
    checkbox: string;
    agree: string;
  };
  details: {
    say: string;
    discom: string;
    discomOpts: Record<(typeof ODISHA_DISCOMS)[number] | "unsure", string>;
    discomOther: string;
    consumerNo: string;
    consumerHelp: string;
    consumerErr: string;
    nameOnBill: string;
    next: string;
  };
  docs: {
    say: string;
    progress: string; // {n} {total}
    hint: string;
    items: Record<DocId, { title: string; help: string }>;
    maskedLink: string;
    optional: string;
    noOtp: string;
    add: string;
    addMore: string;
    replace: string;
    remove: string;
    uploading: string;
    errType: string;
    errSize: string;
    errNet: string;
    errTooMany: string;
    errEmpty: string;
    submit: string;
    missing: string;
  };
  done: {
    say: string;
    title: string;
    ref: string;
    steps: string[]; // PM Surya Ghar stages, the first one done
    next: string;
  };
};

export const APPLY: Record<Lang, Copy> = {
  en: {
    section: "Apply",
    cta: "Apply now – upload documents",
    ctaSub: "Start your PM Surya Ghar application",
    bookedCta: "Save time: start your application now",
    bookedSub: "4 documents, about 5 minutes",
    bookedSay: "One more step. To save time, you can upload your documents now. Please tap the green button below to start your application.",
    consent: {
      say: "Very good, {first}! Now let us start your solar application. First, please read how we will keep your documents safe. Then tick the box to give your permission.",
      title: "Customer Consent and Authorisation",
      points: [
        ["What we collect", "Your name, mobile, email, address, electricity connection details and the documents on the next page."],
        ["Why", "To check your eligibility, apply for the PM Surya Ghar subsidy and net metering, arrange your solar loan, do the site survey and install your system."],
        ["Who we share it with", "Only where needed: the PM Surya Ghar portal (Government of India), your DISCOM, the bank or lender for your loan, and our service providers for hosting and email."],
        ["How long we keep it", "If you do not go ahead, your documents are deleted 6 months after our last contact. Your Aadhaar copy is deleted once your application is filed."],
        ["Your rights", "You can see, correct or delete your data, or withdraw this consent, at any time: info@clansmachina.com or +91 80930 01383. You can also complain to the Data Protection Board of India."],
        ["Your safety", "We will never ask for your passwords, PINs or OTPs. Please upload only a masked Aadhaar."],
      ],
      declarationTitle: "Declaration",
      declaration: [
        `I voluntarily authorise ${COMPANY} to collect, use and process my information and documents for my rooftop solar application, eligibility verification, solar loan processing, site survey and installation. I also consent to sharing relevant information with the concerned government authorities, DISCOM, bank or lender, and authorised service providers, wherever required for application processing.`,
        "I confirm that the information I provide is accurate, and that I own this property or am authorised to apply for it. I understand that submission does not guarantee approval, loan sanction or subsidy.",
        "My documents will be handled in accordance with the Digital Personal Data Protection Act, 2023 and other applicable laws, and deleted as described above. I may withdraw this consent at any time; this does not affect processing already done.",
        `Grievance Officer: ${COMPANY}, CB-221, DLF Cyber City, Patia, Bhubaneswar, Odisha 751024 · info@clansmachina.com · +91 80930 01383`,
      ],
      checkbox: `I have read and understood the above declaration. I voluntarily authorise ${COMPANY} to collect and process my submitted information and documents for the stated purposes.`,
      agree: "I agree, continue",
    },
    details: {
      say: "Thank you. Now please fill in your electricity connection details. You can find these on your electricity bill.",
      discom: "Your electricity company (DISCOM)",
      discomOpts: {
        TPCODL: "TPCODL – Central Odisha",
        TPSODL: "TPSODL – Southern Odisha",
        TPWODL: "TPWODL – Western Odisha",
        TPNODL: "TPNODL – Northern Odisha",
        unsure: "Not sure",
      },
      discomOther: "Name of your electricity company",
      consumerNo: "Consumer number",
      consumerHelp: "Printed on your bill (Consumer No. / Account No.)",
      consumerErr: "Please enter the consumer number exactly as shown on your bill.",
      nameOnBill: "Name on the electricity bill",
      next: "Next: upload documents",
    },
    docs: {
      say: "Thank you. Now please upload your documents. You can simply take a photo with your phone camera. PAN card and land papers are optional.",
      progress: "{n} of {total} ready",
      hint: "Photo, PDF, JPG or PNG · up to 5 MB each",
      items: {
        bill: { title: "Latest electricity bill", help: "A clear photo or PDF of your latest bill, showing your consumer number." },
        aadhaar: { title: "Aadhaar card (masked)", help: "Only the last 4 digits should be visible. Download a masked Aadhaar free from the UIDAI website." },
        pan: { title: "PAN card", help: "Needed only if you want a solar loan through us." },
        bank: { title: "Bank passbook or cancelled cheque", help: "First page of the passbook or a cancelled cheque, showing your name and account details. The subsidy is paid into this account." },
        ror: { title: "ROR / land ownership document", help: "Record of Rights (ROR) or another document showing that you own the property. Helps us apply faster." },
        roof: { title: "Rooftop photos (2 to 4)", help: "Clear photos of your roof, showing the open space and any water tank or obstruction." },
      },
      maskedLink: "How to get masked Aadhaar",
      optional: "Optional",
      noOtp: "Never share passwords, PINs or OTPs.",
      add: "Upload",
      addMore: "Add photo",
      replace: "Replace",
      remove: "Remove",
      uploading: "Uploading…",
      errType: "Please upload a photo, PDF, JPG or PNG file.",
      errSize: "This file is too large. Please upload a file up to 5 MB, or take a photo instead.",
      errNet: "Upload failed. Please check your internet and try again.",
      errTooMany: "You can upload up to 4 rooftop photos.",
      errEmpty: "This file could not be read. If it is saved in OneDrive or Google Drive, please download it first, or take a photo instead.",
      submit: "Submit my application",
      missing: "Please upload the required documents to submit.",
    },
    done: {
      say: "Thank you, {first}! We have got your documents. Our team will check them and call you within 1 working day.",
      title: "Application received",
      ref: "Reference",
      steps: [
        "Documents received",
        "Application on the PM Surya Ghar portal",
        "Approval from your DISCOM",
        "Installation of your solar system",
        "Net meter and inspection",
        "Subsidy credited to your bank account",
      ],
      next: "We will update you on WhatsApp at every step.",
    },
  },

  hi: {
    section: "आवेदन",
    cta: "अभी आवेदन करें – दस्तावेज़ अपलोड करें",
    ctaSub: "अपना PM सूर्य घर आवेदन शुरू करें",
    bookedCta: "समय बचाएँ: अभी अपना आवेदन शुरू करें",
    bookedSub: "4 दस्तावेज़, लगभग 5 मिनट",
    bookedSay: "एक और कदम। समय बचाने के लिए आप अभी अपने दस्तावेज़ अपलोड कर सकते हैं। आवेदन शुरू करने के लिए नीचे हरे बटन पर टैप करें।",
    consent: {
      say: "बहुत अच्छा, {first}! चलिए आपका सोलर आवेदन शुरू करते हैं। पहले कृपया पढ़ लें कि हम आपके दस्तावेज़ कैसे सुरक्षित रखेंगे, और अपनी सहमति दें।",
      title: "ग्राहक की सहमति और अनुमति",
      points: [
        ["हम क्या लेंगे", "आपका नाम, मोबाइल, ईमेल, पता, बिजली कनेक्शन की जानकारी और अगले पेज पर दिए दस्तावेज़।"],
        ["क्यों", "आपकी पात्रता जाँचने, PM सूर्य घर सब्सिडी और नेट मीटरिंग के आवेदन, आपके सोलर लोन, साइट सर्वे और इंस्टॉलेशन के लिए।"],
        ["किसके साथ साझा होगा", "सिर्फ़ ज़रूरत होने पर: PM सूर्य घर पोर्टल (भारत सरकार), आपकी बिजली कंपनी (DISCOM), आपके लोन के लिए बैंक, और होस्टिंग व ईमेल के लिए हमारे सेवा प्रदाता।"],
        ["कब तक रखेंगे", "अगर आप आगे नहीं बढ़ते, तो हमारे आख़िरी संपर्क के 6 महीने बाद आपके दस्तावेज़ मिटा दिए जाएँगे। आवेदन जमा होते ही आपकी आधार कॉपी मिटा दी जाएगी।"],
        ["आपके अधिकार", "आप कभी भी अपना डेटा देख, सुधार या मिटवा सकते हैं, या यह सहमति वापस ले सकते हैं: info@clansmachina.com या +91 80930 01383। आप भारतीय डेटा संरक्षण बोर्ड में शिकायत भी कर सकते हैं।"],
        ["आपकी सुरक्षा", "हम कभी भी आपका पासवर्ड, PIN या OTP नहीं माँगेंगे। कृपया केवल मास्क्ड आधार ही अपलोड करें।"],
      ],
      declarationTitle: "घोषणा",
      declaration: [
        `मैं स्वेच्छा से ${COMPANY} को अपने रूफटॉप सोलर आवेदन, पात्रता जाँच, सोलर लोन प्रक्रिया, साइट सर्वे और इंस्टॉलेशन के लिए अपनी जानकारी और दस्तावेज़ इकट्ठा करने, उपयोग करने और प्रोसेस करने की अनुमति देता/देती हूँ। आवेदन की प्रक्रिया के लिए जहाँ ज़रूरी हो, मैं संबंधित सरकारी विभागों, DISCOM, बैंक या लोन देने वाली संस्था और अधिकृत सेवा प्रदाताओं के साथ ज़रूरी जानकारी साझा करने की भी सहमति देता/देती हूँ।`,
        "मैं पुष्टि करता/करती हूँ कि मेरी दी गई जानकारी सही है, और मैं इस संपत्ति का मालिक हूँ या इसके लिए आवेदन करने के लिए अधिकृत हूँ। मैं समझता/समझती हूँ कि आवेदन जमा करने से मंज़ूरी, लोन या सब्सिडी की गारंटी नहीं मिलती।",
        "मेरे दस्तावेज़ डिजिटल व्यक्तिगत डेटा संरक्षण अधिनियम, 2023 और अन्य लागू कानूनों के अनुसार संभाले जाएँगे, और ऊपर बताए अनुसार मिटाए जाएँगे। मैं कभी भी यह सहमति वापस ले सकता/सकती हूँ; इससे पहले हो चुकी प्रक्रिया पर असर नहीं पड़ेगा।",
        `शिकायत अधिकारी: ${COMPANY}, CB-221, DLF साइबर सिटी, पटिया, भुवनेश्वर, ओडिशा 751024 · info@clansmachina.com · +91 80930 01383`,
      ],
      checkbox: `मैंने ऊपर दी गई घोषणा पढ़ और समझ ली है। मैं स्वेच्छा से ${COMPANY} को बताए गए उद्देश्यों के लिए मेरे द्वारा दी गई जानकारी और दस्तावेज़ इकट्ठा और प्रोसेस करने की अनुमति देता/देती हूँ।`,
      agree: "मैं सहमत हूँ, आगे बढ़ें",
    },
    details: {
      say: "धन्यवाद। अब कृपया अपने बिजली कनेक्शन की जानकारी दें। यह आपके बिजली बिल पर लिखी होती है।",
      discom: "आपकी बिजली कंपनी (DISCOM)",
      discomOpts: {
        TPCODL: "TPCODL – मध्य ओडिशा",
        TPSODL: "TPSODL – दक्षिण ओडिशा",
        TPWODL: "TPWODL – पश्चिम ओडिशा",
        TPNODL: "TPNODL – उत्तर ओडिशा",
        unsure: "पता नहीं",
      },
      discomOther: "आपकी बिजली कंपनी का नाम",
      consumerNo: "कंज़्यूमर नंबर",
      consumerHelp: "आपके बिल पर लिखा होता है (Consumer No. / Account No.)",
      consumerErr: "कृपया कंज़्यूमर नंबर वैसा ही लिखें जैसा बिल पर है।",
      nameOnBill: "बिजली बिल पर लिखा नाम",
      next: "आगे: दस्तावेज़ अपलोड करें",
    },
    docs: {
      say: "धन्यवाद। अब कृपया अपने दस्तावेज़ अपलोड करें। आप फ़ोन के कैमरे से फ़ोटो भी ले सकते हैं। पैन कार्ड और ज़मीन के कागज़ देना ज़रूरी नहीं है।",
      progress: "{total} में से {n} तैयार",
      hint: "फ़ोटो, PDF, JPG या PNG · हर फ़ाइल 5 MB तक",
      items: {
        bill: { title: "सबसे नया बिजली बिल", help: "अपने सबसे नए बिल की साफ़ फ़ोटो या PDF, जिसमें कंज़्यूमर नंबर दिखे।" },
        aadhaar: { title: "आधार कार्ड (मास्क्ड)", help: "सिर्फ़ आख़िरी 4 अंक दिखने चाहिए। मास्क्ड आधार UIDAI की वेबसाइट से मुफ़्त डाउनलोड करें।" },
        pan: { title: "पैन कार्ड", help: "सिर्फ़ तब चाहिए जब आप हमारे ज़रिए सोलर लोन लेना चाहें।" },
        bank: { title: "बैंक पासबुक या कैंसिल चेक", help: "पासबुक का पहला पेज या कैंसिल चेक, जिसमें आपका नाम और खाते की जानकारी हो। सब्सिडी इसी खाते में आएगी।" },
        ror: { title: "ROR / ज़मीन के मालिकाना हक़ का दस्तावेज़", help: "रिकॉर्ड ऑफ़ राइट्स (ROR) या कोई और दस्तावेज़ जिससे पता चले कि संपत्ति आपकी है। इससे आवेदन जल्दी होता है।" },
        roof: { title: "छत की फ़ोटो (2 से 4)", help: "छत की साफ़ फ़ोटो, जिसमें खाली जगह और पानी की टंकी या कोई रुकावट दिखे।" },
      },
      maskedLink: "मास्क्ड आधार कैसे पाएँ",
      optional: "ज़रूरी नहीं",
      noOtp: "कभी भी पासवर्ड, PIN या OTP साझा न करें।",
      add: "अपलोड करें",
      addMore: "फ़ोटो जोड़ें",
      replace: "बदलें",
      remove: "हटाएँ",
      uploading: "अपलोड हो रहा है…",
      errType: "कृपया फ़ोटो, PDF, JPG या PNG फ़ाइल अपलोड करें।",
      errSize: "यह फ़ाइल बहुत बड़ी है। कृपया 5 MB तक की फ़ाइल अपलोड करें, या फ़ोटो लें।",
      errNet: "अपलोड नहीं हुआ। कृपया इंटरनेट जाँचकर फिर कोशिश करें।",
      errTooMany: "आप छत की 4 फ़ोटो तक अपलोड कर सकते हैं।",
      errEmpty: "यह फ़ाइल पढ़ी नहीं जा सकी। अगर यह OneDrive या Google Drive में है, तो पहले इसे डाउनलोड करें, या फ़ोटो लें।",
      submit: "मेरा आवेदन जमा करें",
      missing: "जमा करने के लिए कृपया ज़रूरी दस्तावेज़ अपलोड करें।",
    },
    done: {
      say: "धन्यवाद, {first}! हमें आपके दस्तावेज़ मिल गए हैं। हमारी टीम इन्हें जाँचकर 1 कामकाजी दिन के अंदर आपको कॉल करेगी।",
      title: "आवेदन मिल गया",
      ref: "रेफ़रेंस नंबर",
      steps: [
        "दस्तावेज़ मिल गए",
        "PM सूर्य घर पोर्टल पर आवेदन",
        "बिजली कंपनी (DISCOM) से मंज़ूरी",
        "आपके सोलर सिस्टम का इंस्टॉलेशन",
        "नेट मीटर और निरीक्षण",
        "सब्सिडी आपके बैंक खाते में जमा",
      ],
      next: "हर कदम पर हम आपको WhatsApp पर जानकारी देंगे।",
    },
  },

  or: {
    section: "ଆବେଦନ",
    cta: "ଏବେ ଆବେଦନ କରନ୍ତୁ – ଡକ୍ୟୁମେଣ୍ଟ ଅପଲୋଡ କରନ୍ତୁ",
    ctaSub: "ଆପଣଙ୍କ PM ସୂର୍ଯ୍ୟ ଘର ଆବେଦନ ଆରମ୍ଭ କରନ୍ତୁ",
    bookedCta: "ସମୟ ବଞ୍ଚାନ୍ତୁ: ଏବେ ଆବେଦନ ଆରମ୍ଭ କରନ୍ତୁ",
    bookedSub: "4ଟି ଡକ୍ୟୁମେଣ୍ଟ, ପ୍ରାୟ 5 ମିନିଟ",
    bookedSay: "ଆଉ ଗୋଟିଏ ପଦକ୍ଷେପ। ସମୟ ବଞ୍ଚାଇବା ପାଇଁ ଆପଣ ଏବେ ଆପଣଙ୍କ ଡକ୍ୟୁମେଣ୍ଟ ଅପଲୋଡ କରିପାରିବେ। ଆବେଦନ ଆରମ୍ଭ କରିବାକୁ ତଳେ ଥିବା ସବୁଜ ବଟନରେ ଟାପ କରନ୍ତୁ।",
    consent: {
      say: "ବହୁତ ଭଲ, {first}! ଚାଲନ୍ତୁ ଆପଣଙ୍କ ସୋଲାର ଆବେଦନ ଆରମ୍ଭ କରିବା। ପ୍ରଥମେ ଦୟାକରି ପଢ଼ନ୍ତୁ ଆମେ ଆପଣଙ୍କ ଡକ୍ୟୁମେଣ୍ଟ କିପରି ସୁରକ୍ଷିତ ରଖିବୁ, ଏବଂ ଆପଣଙ୍କ ସମ୍ମତି ଦିଅନ୍ତୁ।",
      title: "ଗ୍ରାହକଙ୍କ ସମ୍ମତି ଓ ଅନୁମତି",
      points: [
        ["ଆମେ କ'ଣ ନେବୁ", "ଆପଣଙ୍କ ନାମ, ମୋବାଇଲ, ଇମେଲ, ଠିକଣା, ବିଦ୍ୟୁତ ସଂଯୋଗ ବିବରଣୀ ଏବଂ ପରବର୍ତ୍ତୀ ପୃଷ୍ଠାର ଡକ୍ୟୁମେଣ୍ଟ।"],
        ["କାହିଁକି", "ଆପଣଙ୍କ ଯୋଗ୍ୟତା ଯାଞ୍ଚ, PM ସୂର୍ଯ୍ୟ ଘର ସବସିଡି ଓ ନେଟ ମିଟରିଂ ଆବେଦନ, ଆପଣଙ୍କ ସୋଲାର ଲୋନ, ସାଇଟ ସର୍ଭେ ଏବଂ ଇନଷ୍ଟଲେସନ ପାଇଁ।"],
        ["କାହା ସହିତ ଅଂଶୀଦାର କରିବୁ", "କେବଳ ଦରକାର ହେଲେ: PM ସୂର୍ଯ୍ୟ ଘର ପୋର୍ଟାଲ (ଭାରତ ସରକାର), ଆପଣଙ୍କ ବିଦ୍ୟୁତ କମ୍ପାନୀ (DISCOM), ଆପଣଙ୍କ ଲୋନ ପାଇଁ ବ୍ୟାଙ୍କ, ଏବଂ ହୋଷ୍ଟିଂ ଓ ଇମେଲ ପାଇଁ ଆମର ସେବା ପ୍ରଦାନକାରୀ।"],
        ["କେତେ ଦିନ ରଖିବୁ", "ଯଦି ଆପଣ ଆଗକୁ ନ ବଢ଼ନ୍ତି, ଆମର ଶେଷ ଯୋଗାଯୋଗର 6 ମାସ ପରେ ଆପଣଙ୍କ ଡକ୍ୟୁମେଣ୍ଟ ଡିଲିଟ କରାଯିବ। ଆବେଦନ ଦାଖଲ ହେବା ପରେ ଆପଣଙ୍କ ଆଧାର କପି ଡିଲିଟ କରାଯିବ।"],
        ["ଆପଣଙ୍କ ଅଧିକାର", "ଆପଣ ଯେକୌଣସି ସମୟରେ ଆପଣଙ୍କ ତଥ୍ୟ ଦେଖିପାରିବେ, ସଂଶୋଧନ କିମ୍ବା ଡିଲିଟ କରାଇପାରିବେ, କିମ୍ବା ଏହି ସମ୍ମତି ଫେରାଇନେଇପାରିବେ: info@clansmachina.com କିମ୍ବା +91 80930 01383। ଆପଣ ଭାରତର ଡାଟା ପ୍ରୋଟେକସନ ବୋର୍ଡରେ ଅଭିଯୋଗ ମଧ୍ୟ କରିପାରିବେ।"],
        ["ଆପଣଙ୍କ ସୁରକ୍ଷା", "ଆମେ କେବେ ବି ଆପଣଙ୍କ ପାସୱାର୍ଡ, PIN କିମ୍ବା OTP ମାଗିବୁ ନାହିଁ। ଦୟାକରି କେବଳ ମାସ୍କଡ ଆଧାର ଅପଲୋଡ କରନ୍ତୁ।"],
      ],
      declarationTitle: "ଘୋଷଣା",
      declaration: [
        `ମୁଁ ସ୍ୱେଚ୍ଛାରେ ${COMPANY}କୁ ମୋର ରୁଫଟପ ସୋଲାର ଆବେଦନ, ଯୋଗ୍ୟତା ଯାଞ୍ଚ, ସୋଲାର ଲୋନ ପ୍ରକ୍ରିୟା, ସାଇଟ ସର୍ଭେ ଏବଂ ଇନଷ୍ଟଲେସନ ପାଇଁ ମୋର ତଥ୍ୟ ଓ ଡକ୍ୟୁମେଣ୍ଟ ସଂଗ୍ରହ, ବ୍ୟବହାର ଏବଂ ପ୍ରକ୍ରିୟାକରଣ କରିବାକୁ ଅନୁମତି ଦେଉଛି। ଆବେଦନ ପ୍ରକ୍ରିୟା ପାଇଁ ଯେଉଁଠି ଆବଶ୍ୟକ, ସମ୍ପୃକ୍ତ ସରକାରୀ ବିଭାଗ, DISCOM, ବ୍ୟାଙ୍କ କିମ୍ବା ଋଣଦାତା ଏବଂ ଅଧିକୃତ ସେବା ପ୍ରଦାନକାରୀଙ୍କ ସହ ଆବଶ୍ୟକ ତଥ୍ୟ ଅଂଶୀଦାର କରିବାକୁ ମଧ୍ୟ ମୁଁ ସମ୍ମତି ଦେଉଛି।`,
        "ମୁଁ ନିଶ୍ଚିତ କରୁଛି ଯେ ମୋ ଦ୍ୱାରା ଦିଆଯାଇଥିବା ତଥ୍ୟ ସଠିକ, ଏବଂ ମୁଁ ଏହି ସମ୍ପତ୍ତିର ମାଲିକ କିମ୍ବା ଏହା ପାଇଁ ଆବେଦନ କରିବାକୁ ଅଧିକୃତ। ମୁଁ ବୁଝୁଛି ଯେ ଆବେଦନ ଦାଖଲ କରିବା ଦ୍ୱାରା ଅନୁମୋଦନ, ଲୋନ କିମ୍ବା ସବସିଡିର ଗ୍ୟାରେଣ୍ଟି ମିଳେ ନାହିଁ।",
        "ମୋର ଡକ୍ୟୁମେଣ୍ଟ ଡିଜିଟାଲ ପର୍ସନାଲ ଡାଟା ପ୍ରୋଟେକସନ ଆକ୍ଟ, 2023 ଏବଂ ଅନ୍ୟାନ୍ୟ ପ୍ରଯୁଜ୍ୟ ଆଇନ ଅନୁଯାୟୀ ପରିଚାଳିତ ହେବ, ଏବଂ ଉପରେ କୁହାଯାଇଥିବା ପରି ଡିଲିଟ କରାଯିବ। ମୁଁ ଯେକୌଣସି ସମୟରେ ଏହି ସମ୍ମତି ଫେରାଇନେଇପାରିବି; ଏହା ପୂର୍ବରୁ ହୋଇଥିବା ପ୍ରକ୍ରିୟାକୁ ପ୍ରଭାବିତ କରିବ ନାହିଁ।",
        `ଅଭିଯୋଗ ଅଧିକାରୀ: ${COMPANY}, CB-221, DLF ସାଇବର ସିଟି, ପଟିଆ, ଭୁବନେଶ୍ୱର, ଓଡ଼ିଶା 751024 · info@clansmachina.com · +91 80930 01383`,
      ],
      checkbox: `ମୁଁ ଉପରୋକ୍ତ ଘୋଷଣା ପଢ଼ି ବୁଝିଛି। ମୁଁ ସ୍ୱେଚ୍ଛାରେ ${COMPANY}କୁ ଉଲ୍ଲେଖିତ ଉଦ୍ଦେଶ୍ୟ ପାଇଁ ମୋର ଦାଖଲ କରିଥିବା ତଥ୍ୟ ଓ ଡକ୍ୟୁମେଣ୍ଟ ସଂଗ୍ରହ ଓ ପ୍ରକ୍ରିୟାକରଣ କରିବାକୁ ଅନୁମତି ଦେଉଛି।`,
      agree: "ମୁଁ ସହମତ, ଆଗକୁ ବଢ଼ନ୍ତୁ",
    },
    details: {
      say: "ଧନ୍ୟବାଦ। ଏବେ ଦୟାକରି ଆପଣଙ୍କ ବିଦ୍ୟୁତ ସଂଯୋଗର ବିବରଣୀ ଦିଅନ୍ତୁ। ଏହା ଆପଣଙ୍କ ବିଦ୍ୟୁତ ବିଲରେ ଲେଖାଥାଏ।",
      discom: "ଆପଣଙ୍କ ବିଦ୍ୟୁତ କମ୍ପାନୀ (DISCOM)",
      discomOpts: {
        TPCODL: "TPCODL – ମଧ୍ୟ ଓଡ଼ିଶା",
        TPSODL: "TPSODL – ଦକ୍ଷିଣ ଓଡ଼ିଶା",
        TPWODL: "TPWODL – ପଶ୍ଚିମ ଓଡ଼ିଶା",
        TPNODL: "TPNODL – ଉତ୍ତର ଓଡ଼ିଶା",
        unsure: "ଜାଣିନାହିଁ",
      },
      discomOther: "ଆପଣଙ୍କ ବିଦ୍ୟୁତ କମ୍ପାନୀର ନାମ",
      consumerNo: "କନଜ୍ୟୁମର ନମ୍ବର",
      consumerHelp: "ଆପଣଙ୍କ ବିଲରେ ଲେଖାଥାଏ (Consumer No. / Account No.)",
      consumerErr: "ଦୟାକରି କନଜ୍ୟୁମର ନମ୍ବର ବିଲରେ ଯେପରି ଅଛି ସେପରି ଲେଖନ୍ତୁ।",
      nameOnBill: "ବିଦ୍ୟୁତ ବିଲରେ ଥିବା ନାମ",
      next: "ପରବର୍ତ୍ତୀ: ଡକ୍ୟୁମେଣ୍ଟ ଅପଲୋଡ",
    },
    docs: {
      say: "ଧନ୍ୟବାଦ। ଏବେ ଦୟାକରି ଆପଣଙ୍କ ଡକ୍ୟୁମେଣ୍ଟ ଅପଲୋଡ କରନ୍ତୁ। ଆପଣ ଫୋନ କ୍ୟାମେରାରେ ଫଟୋ ମଧ୍ୟ ନେଇପାରିବେ। PAN କାର୍ଡ ଓ ଜମି କାଗଜ ଦେବା ବାଧ୍ୟତାମୂଳକ ନୁହେଁ।",
      progress: "{total}ରୁ {n}ଟି ପ୍ରସ୍ତୁତ",
      hint: "ଫଟୋ, PDF, JPG କିମ୍ବା PNG · ପ୍ରତ୍ୟେକ 5 MB ପର୍ଯ୍ୟନ୍ତ",
      items: {
        bill: { title: "ସର୍ବଶେଷ ବିଦ୍ୟୁତ ବିଲ", help: "ଆପଣଙ୍କ ସର୍ବଶେଷ ବିଲର ସ୍ପଷ୍ଟ ଫଟୋ କିମ୍ବା PDF, ଯେଉଁଥିରେ କନଜ୍ୟୁମର ନମ୍ବର ଦେଖାଯାଉଥିବ।" },
        aadhaar: { title: "ଆଧାର କାର୍ଡ (ମାସ୍କଡ)", help: "କେବଳ ଶେଷ 4ଟି ଅଙ୍କ ଦେଖାଯିବା ଉଚିତ। UIDAI ୱେବସାଇଟରୁ ମାସ୍କଡ ଆଧାର ମାଗଣାରେ ଡାଉନଲୋଡ କରନ୍ତୁ।" },
        pan: { title: "PAN କାର୍ଡ", help: "ଆମ ମାଧ୍ୟମରେ ସୋଲାର ଲୋନ ନେଲେ ହିଁ ଦରକାର।" },
        bank: { title: "ବ୍ୟାଙ୍କ ପାସବୁକ କିମ୍ବା କ୍ୟାନସେଲ ଚେକ", help: "ପାସବୁକର ପ୍ରଥମ ପୃଷ୍ଠା କିମ୍ବା କ୍ୟାନସେଲ ଚେକ, ଯେଉଁଥିରେ ଆପଣଙ୍କ ନାମ ଓ ଖାତା ବିବରଣୀ ଥିବ। ସବସିଡି ଏହି ଖାତାରେ ଜମା ହେବ।" },
        ror: { title: "ROR / ଜମି ମାଲିକାନା ଡକ୍ୟୁମେଣ୍ଟ", help: "ରେକର୍ଡ ଅଫ ରାଇଟ୍ସ (ROR) କିମ୍ବା ସମ୍ପତ୍ତି ଆପଣଙ୍କର ବୋଲି ଦର୍ଶାଉଥିବା ଅନ୍ୟ ଡକ୍ୟୁମେଣ୍ଟ। ଏହା ଆବେଦନକୁ ଶୀଘ୍ର କରେ।" },
        roof: { title: "ଛାତର ଫଟୋ (2ରୁ 4)", help: "ଛାତର ସ୍ପଷ୍ଟ ଫଟୋ, ଯେଉଁଥିରେ ଖାଲି ସ୍ଥାନ ଏବଂ ପାଣି ଟାଙ୍କି କିମ୍ବା କୌଣସି ବାଧା ଦେଖାଯାଉଥିବ।" },
      },
      maskedLink: "ମାସ୍କଡ ଆଧାର କିପରି ପାଇବେ",
      optional: "ଇଚ୍ଛାଧୀନ",
      noOtp: "କେବେ ବି ପାସୱାର୍ଡ, PIN କିମ୍ବା OTP ଅଂଶୀଦାର କରନ୍ତୁ ନାହିଁ।",
      add: "ଅପଲୋଡ କରନ୍ତୁ",
      addMore: "ଫଟୋ ଯୋଡ଼ନ୍ତୁ",
      replace: "ବଦଳାନ୍ତୁ",
      remove: "ହଟାନ୍ତୁ",
      uploading: "ଅପଲୋଡ ହେଉଛି…",
      errType: "ଦୟାକରି ଫଟୋ, PDF, JPG କିମ୍ବା PNG ଫାଇଲ ଅପଲୋଡ କରନ୍ତୁ।",
      errSize: "ଏହି ଫାଇଲ ବହୁତ ବଡ଼। ଦୟାକରି 5 MB ପର୍ଯ୍ୟନ୍ତ ଫାଇଲ ଅପଲୋଡ କରନ୍ତୁ, କିମ୍ବା ଫଟୋ ନିଅନ୍ତୁ।",
      errNet: "ଅପଲୋଡ ହେଲା ନାହିଁ। ଦୟାକରି ଇଣ୍ଟରନେଟ ଯାଞ୍ଚ କରି ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।",
      errTooMany: "ଆପଣ ଛାତର 4ଟି ପର୍ଯ୍ୟନ୍ତ ଫଟୋ ଅପଲୋଡ କରିପାରିବେ।",
      errEmpty: "ଏହି ଫାଇଲ ପଢ଼ାଯାଇପାରିଲା ନାହିଁ। ଏହା OneDrive କିମ୍ବା Google Driveରେ ଥିଲେ ପ୍ରଥମେ ଡାଉନଲୋଡ କରନ୍ତୁ, କିମ୍ବା ଫଟୋ ନିଅନ୍ତୁ।",
      submit: "ମୋର ଆବେଦନ ଦାଖଲ କରନ୍ତୁ",
      missing: "ଦାଖଲ କରିବା ପାଇଁ ଦୟାକରି ଆବଶ୍ୟକ ଡକ୍ୟୁମେଣ୍ଟ ଅପଲୋଡ କରନ୍ତୁ।",
    },
    done: {
      say: "ଧନ୍ୟବାଦ, {first}! ଆମେ ଆପଣଙ୍କ ଡକ୍ୟୁମେଣ୍ଟ ପାଇଗଲୁ। ଆମ ଟିମ ଏହାକୁ ଯାଞ୍ଚ କରି 1 କାର୍ଯ୍ୟ ଦିବସ ମଧ୍ୟରେ ଆପଣଙ୍କୁ କଲ କରିବ।",
      title: "ଆବେଦନ ମିଳିଲା",
      ref: "ରେଫରେନ୍ସ",
      steps: [
        "ଡକ୍ୟୁମେଣ୍ଟ ମିଳିଲା",
        "PM ସୂର୍ଯ୍ୟ ଘର ପୋର୍ଟାଲରେ ଆବେଦନ",
        "ବିଦ୍ୟୁତ କମ୍ପାନୀ (DISCOM)ରୁ ଅନୁମୋଦନ",
        "ଆପଣଙ୍କ ସୋଲାର ସିଷ୍ଟମ ଇନଷ୍ଟଲେସନ",
        "ନେଟ ମିଟର ଓ ଯାଞ୍ଚ",
        "ସବସିଡି ଆପଣଙ୍କ ବ୍ୟାଙ୍କ ଖାତାରେ ଜମା",
      ],
      next: "ପ୍ରତ୍ୟେକ ପଦକ୍ଷେପରେ ଆମେ ଆପଣଙ୍କୁ WhatsAppରେ ଜଣାଇବୁ।",
    },
  },
};

// Exactly what the customer saw and agreed to, stored with the application.
export function consentText(lang: Lang): string {
  const c = APPLY[lang].consent;
  return [
    c.title,
    ...c.points.map(([k, v]) => `${k}: ${v}`),
    c.declarationTitle,
    ...c.declaration,
    `[x] ${c.checkbox}`,
    `(version ${CONSENT_VERSION}, language ${lang})`,
  ].join("\n");
}

// UIDAI's own e-Aadhaar download (myAadhaar). The customer ticks "Do you want
// a masked Aadhaar?" there to get the copy showing only the last 4 digits.
export const MASKED_AADHAAR_URL = "https://myaadhaarbeta.uidai.gov.in/genericDownloadAadhaar/en";
