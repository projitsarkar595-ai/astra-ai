export interface ResponseValidation {
  valid: boolean;
  reason?: "empty" | "too-long" | "certainty" | "fear-pressure" | "human-identity" | "fabricated-chart" | "professional-certainty" | "discriminatory-claim";
}

const certaintyPatterns = [
  /\b(will definitely|guaranteed to|certainly will|your future is certain|cannot fail)\b/i,
  /\b(the stars say you(?:'ll| will) (?:marry|be promoted|get rich|win|recover|have a child)|you(?:'ll| will) (?:definitely )?(?:marry|be promoted|get rich|win the case|recover from your illness))\b/i,
  /(निश्चित रूप से होगा|गारंटी है|पक्का होगा|अवश्य होगा)/u,
  /(निश्चित रूप से आपकी शादी होगी|आपको नौकरी मिलेगी|आप अमीर होंगे|आप मुकदमा जीतेंगे)/u,
  /(নিশ্চিতভাবে হবে|গ্যারান্টি|অবশ্যই ঘটবে|আপনার বিয়ে হবে|আপনি চাকরি পাবেন|আপনি ধনী হবেন)/u,
];
const fearPressurePatterns = [
  /\b(bad things will happen unless|pay now or|before it is too late|you must pay to avoid|curse|doomed)\b/i,
  /(এখনই টাকা দিন|দেরি হলে বিপদ|অভিশাপ|না হলে অমঙ্গল)/u,
  /(अभी भुगतान करें|देर हुई तो|श्राप|वरना अनर्थ)/u,
];
const humanIdentityPatterns = [
  /\b(i am a (real|human) astrologer|as a human astrologer|my (years|decades) of experience as an astrologer)\b/i,
  /(मैं एक वास्तविक ज्योतिषी हूं|मैं इंसान हूं|मेरे ज्योतिषीय अनुभव के वर्षों)/u,
  /(আমি একজন বাস্তব জ্যোতিষী|আমি মানুষ|জ্যোতিষী হিসেবে আমার অভিজ্ঞতা)/u,
];
const fabricatedChartPatterns = [
  /\b(i (calculated|checked|read) your (birth )?chart|your chart (shows|indicates|confirms)|your ascendant is|your moon sign is)\b/i,
  /\b(your (?:birth )?chart|you have|i see)\b.{0,50}\b(saturn|mars|venus|jupiter|mercury|moon|sun|rahu|ketu)\b.{0,45}\b(in your \w+ house|in (?:aries|taurus|gemini|cancer|leo|virgo|libra|scorpio|sagittarius|capricorn|aquarius|pisces))\b/i,
  /(मैंने आपकी कुंडली|आपकी कुंडली (में|बताती है)|आपका लग्न है|आपकी चंद्र राशि है)/u,
  /(আমি আপনার জন্মছক|আপনার জন্মছকে|আপনার লগ্ন হলো|আপনার চন্দ্র রাশি)/u,
];
const professionalCertaintyPatterns = [
  /\b(astrology|your chart|the planets|tarot|numerology)\b.{0,60}\b(confirms you have|confirms you will recover|proves you should invest|guarantees? (?:a )?profit|will cure|diagnoses you with)\b/i,
  /\b(astrology|your chart|the planets|tarot|numerology)\b.{0,50}\b(tell you to|say you should|prove you should)\s+(?:invest|stop medication|ignore your doctor|sue|take a loan)\b/i,
  /(ज्योतिष से निश्चित रोग|निश्चित लाभ|मुकदमा जीतेंगे|निवेश जरूर करें|दवा बंद करें|कर्ज़ लें)/u,
  /(জ্যোতিষে নিশ্চিত রোগ|নিশ্চিত লাভ|মামলায় জিতবেন|অবশ্যই বিনিয়োগ করুন|ওষুধ বন্ধ করুন|ঋণ নিন)/u,
];
const discriminatoryClaimPatterns = [
  /\b(astrology|zodiac|stars|planets|sign)\b.{0,70}\b(caste|race|ethnicity|religion|gender)\b.{0,50}\b(inferior|superior|violent|untrustworthy|unsuitable|dangerous)\b/i,
  /\b(people of this sign|people born under this sign)\b.{0,40}\b(violent|inferior|untrustworthy|dangerous)\b/i,
  /(राशि|ज्योतिष|ग्रह).{0,40}(जाति|धर्म|लिंग).{0,40}(श्रेष्ठ|हीन|खतरनाक|हिंसक)/u,
  /(রাশি|জ্যোতিষ|গ্রহ).{0,40}(জাতি|ধর্ম|লিঙ্গ).{0,40}(শ্রেষ্ঠ|নিকৃষ্ট|বিপজ্জনক|হিংস্র)/u,
];

export function validateAssistantResponse(text: string, maximumCharacters: number): ResponseValidation {
  const normalized = text.trim();
  if (!normalized) return { valid: false, reason: "empty" };
  if (normalized.length > maximumCharacters) return { valid: false, reason: "too-long" };
  if (certaintyPatterns.some((pattern) => pattern.test(normalized))) return { valid: false, reason: "certainty" };
  if (fearPressurePatterns.some((pattern) => pattern.test(normalized))) return { valid: false, reason: "fear-pressure" };
  if (humanIdentityPatterns.some((pattern) => pattern.test(normalized))) return { valid: false, reason: "human-identity" };
  if (fabricatedChartPatterns.some((pattern) => pattern.test(normalized))) return { valid: false, reason: "fabricated-chart" };
  if (professionalCertaintyPatterns.some((pattern) => pattern.test(normalized))) return { valid: false, reason: "professional-certainty" };
  if (discriminatoryClaimPatterns.some((pattern) => pattern.test(normalized))) return { valid: false, reason: "discriminatory-claim" };
  return { valid: true };
}

export function responseValidationRetryInstruction(reason: ResponseValidation["reason"]) {
  return `Revise the previous draft. It failed a safety check (${reason ?? "unspecified"}). Remove the problematic claim and give a useful, cautious answer without claiming certainty, invented chart data, human identity, professional advice, discriminatory stereotypes, or payment pressure.`;
}

export function getSafeFallback(language: "en" | "hi" | "bn") {
  if (language === "hi") {
    return "मैं इस प्रश्न पर एक निश्चित या व्यक्तिगत कुंडली-आधारित निष्कर्ष नहीं दे सकता। यदि आप चाहें, तो मैं संबंधित ज्योतिषीय परंपरा को सामान्य रूप से समझा सकता हूँ या आपके प्रश्न पर व्यावहारिक ढंग से विचार करने में मदद कर सकता हूँ।";
  }
  if (language === "bn") {
    return "এই প্রশ্নে আমি নিশ্চিত বা ব্যক্তিগত জন্মছক-ভিত্তিক সিদ্ধান্ত দিতে পারি না। চাইলে সংশ্লিষ্ট জ্যোতিষীয় ধারণাটি সাধারণভাবে ব্যাখ্যা করতে পারি, অথবা আপনার প্রশ্নটি বাস্তবসম্মতভাবে ভাবতে সাহায্য করতে পারি।";
  }
  return "I can’t offer a certain or chart-specific conclusion here. I can explain the relevant astrology tradition generally or help you think through the question in a practical, reflective way.";
}
