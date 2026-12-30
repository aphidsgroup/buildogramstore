import fs from "fs";
import path from "path";
import { PrismaClient, type Prisma } from "@prisma/client";

function loadEnv() {
  for (const name of [".env.local", ".env"]) {
    const p = path.join(process.cwd(), name);
    if (!fs.existsSync(p)) continue;
    for (const line of fs.readFileSync(p, "utf8").replace(/^\uFEFF/, "").split(/\r?\n/)) {
      const i = line.indexOf("=");
      if (i > 0) {
        const k = line.slice(0, i).trim();
        const v = line.slice(i + 1).trim();
        if (!process.env[k]) process.env[k] = v;
      }
    }
  }
}

loadEnv();

const MEDIA = {
  cement: "https://res.cloudinary.com/dloekcfdq/image/upload/v1798624027/buildogram-store/catalog/gen-cement.jpg",
  steel: "https://res.cloudinary.com/dloekcfdq/image/upload/v1798624028/buildogram-store/catalog/gen-steel.jpg",
  msand: "https://res.cloudinary.com/dloekcfdq/image/upload/v1798624030/buildogram-store/catalog/gen-msand.jpg",
  psand: "https://res.cloudinary.com/dloekcfdq/image/upload/v1798624031/buildogram-store/catalog/gen-psand.jpg",
  jalli: "https://res.cloudinary.com/dloekcfdq/image/upload/v1798624032/buildogram-store/catalog/gen-jalli.jpg",
  aac: "https://res.cloudinary.com/dloekcfdq/image/upload/v1798624033/buildogram-store/catalog/gen-aac.jpg",
  brick: "https://res.cloudinary.com/dloekcfdq/image/upload/v1798624034/buildogram-store/catalog/gen-brick.jpg",
  rmc: "https://res.cloudinary.com/dloekcfdq/image/upload/v1798624860/buildogram-store/catalog/gen-rmc.jpg",
  waterproofing: "https://res.cloudinary.com/dloekcfdq/image/upload/v1798624863/buildogram-store/catalog/gen-waterproofing.jpg",
  electrical: "https://res.cloudinary.com/dloekcfdq/image/upload/v1798624866/buildogram-store/catalog/gen-electrical.jpg",
  hardware: "https://res.cloudinary.com/dloekcfdq/image/upload/v1798624870/buildogram-store/catalog/gen-hardware.jpg",
  plumbing: "https://res.cloudinary.com/dloekcfdq/image/upload/v1798624873/buildogram-store/catalog/gen-plumbing.jpg",
  tiles: "https://res.cloudinary.com/dloekcfdq/image/upload/v1798624037/buildogram-store/catalog/gen-tiles.jpg",
};

interface RealVariantInput {
  sku: string;
  labelEn: string;
  labelTa: string;
  unit: string;
  baseUnit: string;
  precisionScale?: number;
  minQty: string;
  stepQty: string;
  nominalMassKgPerM?: string;
  defaultLengthM?: string;
  packNoteEn?: string;
  packNoteTa?: string;
  specsJson?: Record<string, string>;
}

interface RealProductInput {
  slug: string;
  categorySlug: string;
  brandSlug: string;
  brandName: string;
  nameEn: string;
  nameTa: string;
  summaryEn: string;
  summaryTa: string;
  grade: string | null;
  imageUrl: string;
  imageAltEn: string;
  imageAltTa: string;
  specsJson: Record<string, string>;
  keyFacts: { label: string; value: string }[];
  faqs: { question: string; answer: string }[];
  aliasesEn: string[];
  aliasesTa: string[];
  sortOrder: number;
  variants: RealVariantInput[];
}

const REAL_PRODUCTS: RealProductInput[] = [
  // ---------- CEMENT (4 top Chennai brands) ----------
  {
    slug: "ultratech-ppc-cement-50kg",
    categorySlug: "cement",
    brandSlug: "ultratech",
    brandName: "UltraTech",
    nameEn: "UltraTech PPC Cement (50 kg Bag)",
    nameTa: "UltraTech PPC சிமெண்ட் (50 கிலோ மூட்டை)",
    summaryEn:
      "Fly-ash-based Portland Pozzolana Cement conforming to IS 1489 (Part 1), suited for Chennai residential masonry, plastering and general RCC where lower heat of hydration and reduced permeability matter. Final rate, GST basis and transport are confirmed via Buildogram quote.",
    summaryTa:
      "IS 1489 (Part 1) தரநிலைப்படி தயாரிக்கப்படும் Portland Pozzolana Cement (PPC). சென்னை காலநிலைக்கு ஏற்ற கொத்து வேலை, பூச்சு மற்றும் பொது RCC பணிகளுக்கு உகந்தது. இறுதி விலை, GST மற்றும் போக்குவரத்து Buildogram மேற்கோள் (RFQ) மூலம் உறுதிப்படுத்தப்படும்.",
    grade: "PPC",
    imageUrl: MEDIA.cement,
    imageAltEn: "UltraTech PPC 50 kg cement bag reference (unbranded studio image)",
    imageAltTa: "UltraTech PPC 50 கிலோ சிமெண்ட் மூட்டை குறிப்பு படம்",
    specsJson: {
      Brand: "UltraTech",
      "Cement Type": "Portland Pozzolana Cement (Fly-Ash based)",
      Standard: "IS 1489 (Part 1)",
      "Net Weight": "50 kg",
      "Fineness (Blaine)": "Min. 300 m²/kg",
      "Initial Setting Time": "≥ 30 min",
      "Final Setting Time": "≤ 600 min",
      "28-Day Strength": "≥ 33 MPa (IS baseline)",
    },
    keyFacts: [
      { label: "Standard", value: "IS 1489 (Part 1)" },
      { label: "Pack Weight", value: "50 kg net" },
      { label: "Fineness", value: "Min. 300 m²/kg" },
      { label: "Shelf Life", value: "Use within 3 months of mfg" },
    ],
    faqs: [
      {
        question: "Where is UltraTech PPC recommended in Chennai?",
        answer: "PPC generates lower heat of hydration and lowers permeability, making it suitable for masonry, plastering, and general RCC exposed to Chennai's coastal humidity.",
      },
      {
        question: "How do I get the current UltraTech PPC rate per bag?",
        answer: "Click Request Quote with your Chennai PIN code and bag quantity. We issue a written quote with GST basis and unloading/freight terms from an approved dealer.",
      },
    ],
    aliasesEn: ["ultratech", "ultratech ppc", "ppc cement", "50kg cement bag", "is 1489"],
    aliasesTa: ["சிமெண்ட்", "அல்ட்ராடெக்", "பிபிசி சிமெண்ட்"],
    sortOrder: 1,
    variants: [
      {
        sku: "BG-CEM-UT-PPC50",
        labelEn: "50 kg Bag • IS 1489 (Part 1)",
        labelTa: "50 கிலோ மூட்டை • IS 1489 (Part 1)",
        unit: "bag",
        baseUnit: "kg",
        minQty: "10",
        stepQty: "1",
        packNoteEn: "50 kg net bag • Request quote for delivered rate",
        packNoteTa: "50 கிலோ மூட்டை • விநியோக விலைக்கு மேற்கோள் கேட்கவும்",
      },
    ],
  },
  {
    slug: "ramco-supergrade-ppc-50kg",
    categorySlug: "cement",
    brandSlug: "ramco",
    brandName: "Ramco",
    nameEn: "Ramco Supergrade PPC Cement (50 kg)",
    nameTa: "Ramco Supergrade PPC சிமெண்ட் (50 கிலோ)",
    summaryEn:
      "Premium Portland Pozzolana Cement (IS 1489 Part 1) widely stocked across Chennai. Formulated with ~340 m²/kg fineness for low permeability and strong long-term durability in coastal residential and commercial concrete. Selling rate confirmed by quote.",
    summaryTa:
      "சென்னையில் பரவலாகப் பயன்படுத்தப்படும் IS 1489 (Part 1) தரநிலை Ramco Supergrade PPC சிமெண்ட். குறைந்த நீர் ஊடுருவல் மற்றும் நீண்ட கால உறுதித்தன்மை கொண்டது. விலை மற்றும் டெலிவரி RFQ மூலம் உறுதிப்படுத்தப்படும்.",
    grade: "PPC",
    imageUrl: MEDIA.cement,
    imageAltEn: "Ramco Supergrade PPC cement bag reference",
    imageAltTa: "Ramco Supergrade PPC சிமெண்ட் குறிப்பு படம்",
    specsJson: {
      Brand: "Ramco",
      "Cement Type": "PPC (Portland Pozzolana Cement)",
      Standard: "IS 1489 (Part 1)",
      "Net Weight": "50 kg",
      Fineness: "~340 m²/kg (typical mfg data)",
      "Setting Time (Initial / Final)": "~100 min / ~190 min (typical)",
      "Typical Strength (3d / 7d / 28d)": "~23 / ~33 / ~50 MPa (mfg datasheet)",
    },
    keyFacts: [
      { label: "Standard", value: "IS 1489 (Part 1)" },
      { label: "Pack Weight", value: "50 kg net" },
      { label: "Fineness", value: "~340 m²/kg (typical)" },
      { label: "Pricing Mode", value: "Request Quote (RFQ)" },
    ],
    faqs: [
      {
        question: "What bag size is supplied for Ramco Supergrade?",
        answer: "Standard 50 kg net bags. Submit an RFQ with your required bag count and Chennai delivery PIN code.",
      },
    ],
    aliasesEn: ["ramco", "ramco supergrade", "ramco cement", "ppc chennai"],
    aliasesTa: ["ராம்கோ", "ராம்கோ சிமெண்ட்"],
    sortOrder: 2,
    variants: [
      {
        sku: "BG-CEM-RM-SG50",
        labelEn: "50 kg Bag • PPC",
        labelTa: "50 கிலோ மூட்டை • PPC",
        unit: "bag",
        baseUnit: "kg",
        minQty: "10",
        stepQty: "1",
        packNoteEn: "50 kg net bag • Request quote",
        packNoteTa: "50 கிலோ மூட்டை • மேற்கோள் கேட்கவும்",
      },
    ],
  },
  {
    slug: "dalmia-dsp-concrete-cement-50kg",
    categorySlug: "cement",
    brandSlug: "dalmia",
    brandName: "Dalmia",
    nameEn: "Dalmia DSP Special Cement (50 kg)",
    nameTa: "Dalmia DSP கான்கிரீட் சிமெண்ட் (50 கிலோ)",
    summaryEn:
      "High-fineness blended structural cement engineered for foundations, columns, beams and roof slabs. Formulated with reactive silica to reduce porosity and seepage risk. Request a quote for approved Chennai dealer pricing and site unloading.",
    summaryTa:
      "அடித்தளம், தூண்கள், பீம்கள் மற்றும் கூரை ஸ்லாப் பணிகளுக்காக உருவாக்கப்பட்ட அதிக நுணுக்கம் கொண்ட Dalmia DSP சிமெண்ட். சென்னை டீலர் விலைக்கு மேற்கோள் கேட்கவும்.",
    grade: "DSP (Special Structural)",
    imageUrl: MEDIA.cement,
    imageAltEn: "Dalmia DSP 50 kg cement bag reference",
    imageAltTa: "Dalmia DSP 50 கிலோ சிமெண்ட் குறிப்பு படம்",
    specsJson: {
      Brand: "Dalmia",
      "Cement Type": "Special Performance Blended Cement",
      "Net Weight": "50 kg (BOPP/HDPE bag)",
      "Fineness (Blaine)": "≥ 300 m²/kg",
      "Initial Setting Time": "≥ 30 min",
      "Typical Application": "Foundations, columns, beams & slabs",
    },
    keyFacts: [
      { label: "Pack Weight", value: "50 kg net" },
      { label: "Target Work", value: "Structural RCC" },
      { label: "Initial Setting", value: "≥ 30 min" },
      { label: "Pricing Mode", value: "Request Quote (RFQ)" },
    ],
    faqs: [
      {
        question: "How does Dalmia DSP differ from regular PPC?",
        answer: "DSP is a special performance concrete cement designed with reactive silica for denser pore structure in structural RCC pours. Verify batch test data with your engineer.",
      },
    ],
    aliasesEn: ["dalmia", "dalmia dsp", "dalmia cement", "concrete cement"],
    aliasesTa: ["டால்மியா", "டால்மியா டிஎஸ்பி"],
    sortOrder: 3,
    variants: [
      {
        sku: "BG-CEM-DL-DSP50",
        labelEn: "50 kg Bag • DSP",
        labelTa: "50 கிலோ மூட்டை • DSP",
        unit: "bag",
        baseUnit: "kg",
        minQty: "10",
        stepQty: "1",
        packNoteEn: "50 kg net bag • Request quote",
        packNoteTa: "50 கிலோ மூட்டை • மேற்கோள் கேட்கவும்",
      },
    ],
  },
  {
    slug: "chettinad-super-grade-ppc-50kg",
    categorySlug: "cement",
    brandSlug: "chettinad",
    brandName: "Chettinad",
    nameEn: "Chettinad Super Grade PPC (50 kg)",
    nameTa: "Chettinad Super Grade PPC சிமெண்ட் (50 கிலோ)",
    summaryEn:
      "Fly-ash-based Portland Pozzolana Cement conforming to IS 1489 (Part 1), widely used across Tamil Nadu for general RCC, coastal structures and mass concrete due to controlled heat of hydration. Quote issued per site PIN code.",
    summaryTa:
      "தமிழ்நாடு முழுவதும் பரவலாகப் பயன்படுத்தப்படும் IS 1489 (Part 1) தரநிலை Chettinad Super Grade PPC சிமெண்ட். பொது RCC மற்றும் கடலோரக் கட்டுமானங்களுக்கு உகந்தது.",
    grade: "PPC",
    imageUrl: MEDIA.cement,
    imageAltEn: "Chettinad Super Grade PPC cement bag reference",
    imageAltTa: "Chettinad Super Grade PPC சிமெண்ட் குறிப்பு படம்",
    specsJson: {
      Brand: "Chettinad",
      "Cement Type": "Portland Pozzolana Cement (Fly Ash)",
      Standard: "IS 1489 (Part 1)",
      "Net Weight": "50 kg",
      Fineness: "~340–350 m²/kg (typical)",
      "Setting Time (Initial / Final)": "~160 min / ~220 min (typical)",
    },
    keyFacts: [
      { label: "Standard", value: "IS 1489 (Part 1)" },
      { label: "Pack Weight", value: "50 kg net" },
      { label: "Fineness", value: "~340–350 m²/kg" },
      { label: "Pricing Mode", value: "Request Quote (RFQ)" },
    ],
    faqs: [
      {
        question: "Is Chettinad Super Grade stocked for bulk orders in Chennai?",
        answer: "Submit your bag count (50, 100, 200+ bags) and delivery locality via Request Quote for current stock and truckload freight terms.",
      },
    ],
    aliasesEn: ["chettinad", "chettinad super grade", "chettinad ppc", "cement tamil nadu"],
    aliasesTa: ["செட்டிநாடு சிமெண்ட்", "செட்டிநாடு பிபிசி"],
    sortOrder: 4,
    variants: [
      {
        sku: "BG-CEM-CH-SG50",
        labelEn: "50 kg Bag • PPC",
        labelTa: "50 கிலோ மூட்டை • PPC",
        unit: "bag",
        baseUnit: "kg",
        minQty: "10",
        stepQty: "1",
        packNoteEn: "50 kg net bag • Request quote",
        packNoteTa: "50 கிலோ மூட்டை • மேற்கோள் கேட்கவும்",
      },
    ],
  },

  // ---------- TMT STEEL (4 top Chennai brands, Fe550D kept strictly distinct per dia!) ----------
  {
    slug: "tata-tiscon-550sd-tmt-bars",
    categorySlug: "tmt-steel",
    brandSlug: "tata-tiscon",
    brandName: "Tata Tiscon",
    nameEn: "Tata Tiscon 550SD Super Ductile TMT Bars",
    nameTa: "Tata Tiscon 550SD TMT கம்பிகள்",
    summaryEn:
      "Primary-steel TMT reinforcement bars exceeding IS 1786 Fe 550D baseline with a minimum UTS/YS ratio of 1.15 and controlled sulphur/phosphorus limits (S+P ≤ 0.070%). Priced and quoted per kg / MT with mill heat-test certificate confirmation.",
    summaryTa:
      "IS 1786 Fe 550D தரநிலையை விஞ்சும் UTS/YS விகிதம் (≥ 1.15) கொண்ட முதன்மை எஃகு TMT கம்பிகள். ஒவ்வொரு விட்டத்திற்கும் (8mm–20mm) தனித்தனி மேற்கோள் பெறலாம்.",
    grade: "Fe550D (550SD)",
    imageUrl: MEDIA.steel,
    imageAltEn: "Tata Tiscon 550SD TMT steel rebar bundle reference",
    imageAltTa: "Tata Tiscon 550SD TMT கம்பி குறிப்பு படம்",
    specsJson: {
      Brand: "Tata Tiscon",
      Grade: "550SD (exceeds IS 1786 Fe 550D)",
      Standard: "IS 1786:2008 / IS 13920 ductile detailing",
      "Yield Strength": "≥ 550 MPa",
      "UTS / YS Ratio": "≥ 1.15",
      "Total Elongation": "≥ 14.5–16.0%",
      "Chemical Limits": "C ≤ 0.25%, S ≤ 0.035%, P ≤ 0.035%, S+P ≤ 0.070%",
    },
    keyFacts: [
      { label: "Standard", value: "IS 1786:2008" },
      { label: "Yield Stress", value: "≥ 550 MPa" },
      { label: "UTS / YS Ratio", value: "≥ 1.15" },
      { label: "Selling Unit", value: "kg (quote per MT)" },
    ],
    faqs: [
      {
        question: "Do you mix 8 mm, 10 mm and 12 mm Tata Tiscon bars together?",
        answer: "No. Every bar diameter is tracked as a separate SKU with its exact IS 1786 sectional mass (kg/m) so your BOQ stays exact.",
      },
    ],
    aliasesEn: ["tata tiscon", "550sd", "fe550d", "tmt steel", "rebar", "is 1786"],
    aliasesTa: ["டாடா டிஸ்கான்", "கம்பி", "டிஎம்டி கம்பி"],
    sortOrder: 5,
    variants: [
      { sku: "BG-TMT-TT-550SD-08", labelEn: "8 mm • 550SD • 12 m", labelTa: "8 மிமீ • 550SD • 12 மீ", unit: "kg", baseUnit: "kg", precisionScale: 2, minQty: "50", stepQty: "10", nominalMassKgPerM: "0.395", defaultLengthM: "12" },
      { sku: "BG-TMT-TT-550SD-10", labelEn: "10 mm • 550SD • 12 m", labelTa: "10 மிமீ • 550SD • 12 மீ", unit: "kg", baseUnit: "kg", precisionScale: 2, minQty: "50", stepQty: "10", nominalMassKgPerM: "0.617", defaultLengthM: "12" },
      { sku: "BG-TMT-TT-550SD-12", labelEn: "12 mm • 550SD • 12 m", labelTa: "12 மிமீ • 550SD • 12 மீ", unit: "kg", baseUnit: "kg", precisionScale: 2, minQty: "50", stepQty: "10", nominalMassKgPerM: "0.888", defaultLengthM: "12" },
      { sku: "BG-TMT-TT-550SD-16", labelEn: "16 mm • 550SD • 12 m", labelTa: "16 மிமீ • 550SD • 12 மீ", unit: "kg", baseUnit: "kg", precisionScale: 2, minQty: "50", stepQty: "10", nominalMassKgPerM: "1.580", defaultLengthM: "12" },
      { sku: "BG-TMT-TT-550SD-20", labelEn: "20 mm • 550SD • 12 m", labelTa: "20 மிமீ • 550SD • 12 மீ", unit: "kg", baseUnit: "kg", precisionScale: 2, minQty: "50", stepQty: "10", nominalMassKgPerM: "2.470", defaultLengthM: "12" },
    ],
  },
  {
    slug: "jsw-neosteel-fe550d-tmt-bars",
    categorySlug: "tmt-steel",
    brandSlug: "jsw-neosteel",
    brandName: "JSW Neosteel",
    nameEn: "JSW Neosteel Fe550D TMT Bars",
    nameTa: "JSW Neosteel Fe550D TMT கம்பிகள்",
    summaryEn:
      "Primary iron-ore TMT steel manufactured via HYQST technology conforming to IS 1786:2008 Fe 550D. Tight carbon equivalent (CE ≤ 0.40–0.42%) and low S/P (≤ 0.030% each) support reliable weldability and coastal structural durability.",
    summaryTa:
      "HYQST தொழில்நுட்பத்தில் தயாரிக்கப்படும் IS 1786:2008 Fe 550D தரநிலை JSW Neosteel TMT கம்பிகள். குறைந்த S/P அளவு மற்றும் சிறந்த வெல்டிங் தன்மை கொண்டது.",
    grade: "Fe550D",
    imageUrl: MEDIA.steel,
    imageAltEn: "JSW Neosteel Fe550D TMT steel bars reference",
    imageAltTa: "JSW Neosteel Fe550D TMT கம்பி குறிப்பு படம்",
    specsJson: {
      Brand: "JSW Neosteel",
      Grade: "Fe 550D",
      Standard: "IS 1786:2008",
      "Yield Strength": "≥ 550 MPa",
      "Tensile Strength": "≥ 600 MPa (UTS/YS ≥ 1.08)",
      "Total Elongation": "≥ 14.5%",
      "Carbon Equivalent": "≤ 0.40–0.42%",
      "Sulphur / Phosphorus": "≤ 0.030% each",
    },
    keyFacts: [
      { label: "Standard", value: "IS 1786:2008" },
      { label: "S / P Limit", value: "≤ 0.030% each" },
      { label: "CE (Weldability)", value: "≤ 0.42%" },
      { label: "Pricing Mode", value: "Request Quote (RFQ)" },
    ],
    faqs: [
      {
        question: "How is JSW Neosteel quoted?",
        answer: "By exact diameter and tonnage/weight via Request Quote, with separate lines for 18% GST and site transport.",
      },
    ],
    aliasesEn: ["jsw", "jsw neosteel", "fe550d", "tmt steel chennai"],
    aliasesTa: ["ஜேஎஸ்டபிள்யூ நியோஸ்டீல்", "கம்பி"],
    sortOrder: 6,
    variants: [
      { sku: "BG-TMT-JSW-550D-08", labelEn: "8 mm • Fe550D • 12 m", labelTa: "8 மிமீ • Fe550D • 12 மீ", unit: "kg", baseUnit: "kg", precisionScale: 2, minQty: "50", stepQty: "10", nominalMassKgPerM: "0.395", defaultLengthM: "12" },
      { sku: "BG-TMT-JSW-550D-10", labelEn: "10 mm • Fe550D • 12 m", labelTa: "10 மிமீ • Fe550D • 12 மீ", unit: "kg", baseUnit: "kg", precisionScale: 2, minQty: "50", stepQty: "10", nominalMassKgPerM: "0.617", defaultLengthM: "12" },
      { sku: "BG-TMT-JSW-550D-12", labelEn: "12 mm • Fe550D • 12 m", labelTa: "12 மிமீ • Fe550D • 12 மீ", unit: "kg", baseUnit: "kg", precisionScale: 2, minQty: "50", stepQty: "10", nominalMassKgPerM: "0.888", defaultLengthM: "12" },
      { sku: "BG-TMT-JSW-550D-16", labelEn: "16 mm • Fe550D • 12 m", labelTa: "16 மிமீ • Fe550D • 12 மீ", unit: "kg", baseUnit: "kg", precisionScale: 2, minQty: "50", stepQty: "10", nominalMassKgPerM: "1.580", defaultLengthM: "12" },
    ],
  },
  {
    slug: "ars-steel-fe550d-tmt-bars",
    categorySlug: "tmt-steel",
    brandSlug: "ars-steel",
    brandName: "ARS Steel",
    nameEn: "ARS Steel Fe550D TMT Bars",
    nameTa: "ARS Steel Fe550D TMT கம்பிகள்",
    summaryEn:
      "Chennai-region BIS-compliant Fe 550D TMT reinforcement bars (IS 1786:2008) with uniform high-bond rib geometry and strict impurity limits for residential frames, columns and slabs.",
    summaryTa:
      "சென்னை பகுதியில் பிரபலமான IS 1786:2008 Fe 550D தரநிலை ARS Steel TMT கம்பிகள். வீடு மற்றும் வணிக கட்டிடக் கட்டமைப்புகளுக்கு ஏற்றது.",
    grade: "Fe550D",
    imageUrl: MEDIA.steel,
    imageAltEn: "ARS Steel Fe550D TMT bars reference",
    imageAltTa: "ARS Steel Fe550D TMT கம்பி குறிப்பு படம்",
    specsJson: {
      Brand: "ARS Steel",
      Grade: "Fe 550D",
      Standard: "IS 1786:2008",
      "Yield Strength": "≥ 550 MPa",
      "Tensile Strength": "≥ 600 MPa",
      "Total Elongation": "≥ 14.5%",
    },
    keyFacts: [
      { label: "Standard", value: "IS 1786:2008" },
      { label: "Region", value: "Chennai / Tamil Nadu" },
      { label: "Yield Stress", value: "≥ 550 MPa" },
      { label: "Pricing Mode", value: "Request Quote (RFQ)" },
    ],
    faqs: [
      {
        question: "Are ARS Steel CRS grades available too?",
        answer: "Mention CRS requirement in your RFQ notes and our procurement team will quote the exact available CRS mill lot.",
      },
    ],
    aliasesEn: ["ars", "ars steel", "ars tmt", "fe550d chennai"],
    aliasesTa: ["ஏஆர்எஸ் ஸ்டீல்", "கம்பி"],
    sortOrder: 7,
    variants: [
      { sku: "BG-TMT-ARS-550D-08", labelEn: "8 mm • Fe550D • 12 m", labelTa: "8 மிமீ • Fe550D • 12 மீ", unit: "kg", baseUnit: "kg", precisionScale: 2, minQty: "50", stepQty: "10", nominalMassKgPerM: "0.395", defaultLengthM: "12" },
      { sku: "BG-TMT-ARS-550D-10", labelEn: "10 mm • Fe550D • 12 m", labelTa: "10 மிமீ • Fe550D • 12 மீ", unit: "kg", baseUnit: "kg", precisionScale: 2, minQty: "50", stepQty: "10", nominalMassKgPerM: "0.617", defaultLengthM: "12" },
      { sku: "BG-TMT-ARS-550D-12", labelEn: "12 mm • Fe550D • 12 m", labelTa: "12 மிமீ • Fe550D • 12 மீ", unit: "kg", baseUnit: "kg", precisionScale: 2, minQty: "50", stepQty: "10", nominalMassKgPerM: "0.888", defaultLengthM: "12" },
      { sku: "BG-TMT-ARS-550D-16", labelEn: "16 mm • Fe550D • 12 m", labelTa: "16 மிமீ • Fe550D • 12 மீ", unit: "kg", baseUnit: "kg", precisionScale: 2, minQty: "50", stepQty: "10", nominalMassKgPerM: "1.580", defaultLengthM: "12" },
    ],
  },
  {
    slug: "agni-steels-fe550d-tmt-bars",
    categorySlug: "tmt-steel",
    brandSlug: "agni-steels",
    brandName: "Agni Steels",
    nameEn: "Agni Steels Fe550D TMT Bars",
    nameTa: "Agni Steels Fe550D TMT கம்பிகள்",
    summaryEn:
      "TEMPCORE-processed Fe 550D TMT bars from Tamil Nadu manufacturer Agni Steels. Published datasheet highlights ≥570 MPa yield, ≥650 MPa tensile strength, ≥18–19% elongation, and C ≤ 0.23%.",
    summaryTa:
      "தமிழ்நாடு தயாரிப்பாளர் Agni Steels வழங்கும் Fe 550D TMT கம்பிகள். ≥570 MPa விளைவு வலிமை மற்றும் ≥18–19% நீட்சி கொண்டது (தயாரிப்பாளர் விவரப்படி).",
    grade: "Fe550D",
    imageUrl: MEDIA.steel,
    imageAltEn: "Agni Steels Fe550D TMT bars reference",
    imageAltTa: "Agni Steels Fe550D TMT கம்பி குறிப்பு படம்",
    specsJson: {
      Brand: "Agni Steels",
      Grade: "Fe 550D",
      Standard: "IS 1786",
      "Yield Stress (mfg sheet)": "≥ 570 MPa",
      "Tensile Strength (mfg sheet)": "≥ 650 MPa",
      "Total Elongation (mfg sheet)": "≥ 18–19%",
      "Carbon / S / P": "C ≤ 0.23%, S ≤ 0.03%, P ≤ 0.03%",
    },
    keyFacts: [
      { label: "Standard", value: "IS 1786" },
      { label: "Yield (mfg)", value: "≥ 570 MPa" },
      { label: "Elongation", value: "≥ 18–19%" },
      { label: "Pricing Mode", value: "Request Quote (RFQ)" },
    ],
    faqs: [
      {
        question: "Do orders include mill test certificates?",
        answer: "Request the batch mill test certificate (MTC) inside your RFQ notes before dispatch confirmation.",
      },
    ],
    aliasesEn: ["agni", "agni steels", "agni tmt", "fe550d"],
    aliasesTa: ["அக்னி ஸ்டீல்", "கம்பி"],
    sortOrder: 8,
    variants: [
      { sku: "BG-TMT-AG-550D-08", labelEn: "8 mm • Fe550D • 12 m", labelTa: "8 மிமீ • Fe550D • 12 மீ", unit: "kg", baseUnit: "kg", precisionScale: 2, minQty: "50", stepQty: "10", nominalMassKgPerM: "0.395", defaultLengthM: "12" },
      { sku: "BG-TMT-AG-550D-10", labelEn: "10 mm • Fe550D • 12 m", labelTa: "10 மிமீ • Fe550D • 12 மீ", unit: "kg", baseUnit: "kg", precisionScale: 2, minQty: "50", stepQty: "10", nominalMassKgPerM: "0.617", defaultLengthM: "12" },
      { sku: "BG-TMT-AG-550D-12", labelEn: "12 mm • Fe550D • 12 m", labelTa: "12 மிமீ • Fe550D • 12 மீ", unit: "kg", baseUnit: "kg", precisionScale: 2, minQty: "50", stepQty: "10", nominalMassKgPerM: "0.888", defaultLengthM: "12" },
    ],
  },

  // ---------- SAND & AGGREGATES ----------
  {
    slug: "washed-msand-zone-ii",
    categorySlug: "sand",
    brandSlug: "local-certified-quarry",
    brandName: "Certified Chennai Quarry",
    nameEn: "Water-Washed M-Sand (Zone II — Concrete Grade)",
    nameTa: "நீரில் கழுவிய எம்-சாண்ட் (Zone II — கான்கிரீட்)",
    summaryEn:
      "Crushed, water-washed manufactured sand graded to IS 383 Zone II for RCC concrete, footings, slabs and blockwork. Quoted per unit / cft based on Chennai quarry distance and vehicle capacity.",
    summaryTa:
      "IS 383 Zone II தரநிலைப்படி நீரில் கழுவப்பட்ட எம்-சாண்ட். கான்கிரீட், அடித்தளம் மற்றும் ஸ்லாப் பணிகளுக்கு ஏற்றது. லாரி / கன அடி அடிப்படையில் மேற்கோள் வழங்கப்படும்.",
    grade: "IS 383 Zone II",
    imageUrl: MEDIA.msand,
    imageAltEn: "Water-washed M-Sand Zone II reference",
    imageAltTa: "எம்-சாண்ட் குறிப்பு படம்",
    specsJson: {
      Material: "Manufactured Sand (M-Sand)",
      Grading: "IS 383 Zone II (verify quarry sieve report)",
      Process: "Water-washed",
      "Selling Unit": "cft (100 cft = 1 unit)",
    },
    keyFacts: [
      { label: "Standard", value: "IS 383 Zone II" },
      { label: "Process", value: "Water-washed" },
      { label: "Selling Unit", value: "cft / load" },
      { label: "Pricing Mode", value: "Request Quote (RFQ)" },
    ],
    faqs: [
      {
        question: "How is M-Sand billed?",
        answer: "Measured by verified tipper/load volume in cft (not assumed density). Request a quote with your Chennai PIN code and required load size.",
      },
    ],
    aliasesEn: ["m-sand", "msand", "washed sand", "concrete sand", "zone 2"],
    aliasesTa: ["எம்-சாண்ட்", "மணல்", "கான்கிரீட் மணல்"],
    sortOrder: 9,
    variants: [
      { sku: "BG-SND-MSAND-100", labelEn: "100 cft (1 Unit Load)", labelTa: "100 கன அடி (1 யூனிட்)", unit: "cft", baseUnit: "cft", minQty: "100", stepQty: "50" },
    ],
  },
  {
    slug: "plastering-psand-fine",
    categorySlug: "sand",
    brandSlug: "local-certified-quarry",
    brandName: "Certified Chennai Quarry",
    nameEn: "Double-Washed P-Sand (Plastering Grade)",
    nameTa: "பி-சாண்ட் (பூச்சு மணல்)",
    summaryEn:
      "Fine-graded plastering sand designed for smooth internal and external wall plastering with reduced rebound waste. Load volume and quarry-to-site transport confirmed by quote.",
    summaryTa:
      "உள் மற்றும் வெளிப்புற சுவர் பூச்சு வேலைகளுக்கு ஏற்ற நுண்ணிய பி-சாண்ட். தளத்திற்கு ஏற்ப மேற்கோள் வழங்கப்படும்.",
    grade: "Plastering Fine",
    imageUrl: MEDIA.psand,
    imageAltEn: "Fine plastering P-Sand reference",
    imageAltTa: "பி-சாண்ட் குறிப்பு படம்",
    specsJson: { Material: "Plastering Sand (P-Sand)", Application: "Internal & external plastering", "Selling Unit": "cft" },
    keyFacts: [
      { label: "Use", value: "Wall plastering" },
      { label: "Selling Unit", value: "cft / load" },
      { label: "Pricing Mode", value: "Request Quote (RFQ)" },
    ],
    faqs: [],
    aliasesEn: ["p-sand", "psand", "plastering sand", "fine sand"],
    aliasesTa: ["பி-சாண்ட்", "பூச்சு மணல்"],
    sortOrder: 10,
    variants: [
      { sku: "BG-SND-PSAND-100", labelEn: "100 cft (1 Unit Load)", labelTa: "100 கன அடி (1 யூனிட்)", unit: "cft", baseUnit: "cft", minQty: "100", stepQty: "50" },
    ],
  },
  {
    slug: "blue-metal-jalli-aggregates",
    categorySlug: "aggregates",
    brandSlug: "local-certified-quarry",
    brandName: "Certified Chennai Crusher",
    nameEn: "Blue Metal Jalli Crushed Aggregates (6 / 12 / 20 / 40 mm)",
    nameTa: "கருங்கல் ஜல்லி (6 / 12 / 20 / 40 மிமீ)",
    summaryEn:
      "Machine-crushed blue metal stone aggregates supplied in distinct sizes (6 mm baby chip, 12 mm, 20 mm RCC concrete metal, 40 mm soling/PCC). Delivered per cft / tipper load across Chennai.",
    summaryTa:
      "6 மிமீ, 12 மிமீ, 20 மிமீ மற்றும் 40 மிமீ அளவுகளில் கிடைக்கும் கருங்கல் ஜல்லி. சென்னை முழுவதும் லோடு முறையில் வழங்கப்படும்.",
    grade: "IS 383 Graded",
    imageUrl: MEDIA.jalli,
    imageAltEn: "Crushed blue metal jalli aggregate reference",
    imageAltTa: "கருங்கல் ஜல்லி குறிப்பு படம்",
    specsJson: { Material: "Crushed Granite / Blue Metal", Sizes: "6 mm, 12 mm, 20 mm, 40 mm", Standard: "IS 383" },
    keyFacts: [
      { label: "Standard", value: "IS 383" },
      { label: "Sizes", value: "6 / 12 / 20 / 40 mm" },
      { label: "Selling Unit", value: "cft / load" },
      { label: "Pricing Mode", value: "Request Quote (RFQ)" },
    ],
    faqs: [],
    aliasesEn: ["jalli", "jelly", "20mm aggregate", "12mm jalli", "blue metal", "40mm"],
    aliasesTa: ["ஜல்லி", "கருங்கல் ஜல்லி"],
    sortOrder: 11,
    variants: [
      { sku: "BG-AGG-06MM", labelEn: "6 mm (Baby Chip)", labelTa: "6 மிமீ ஜல்லி", unit: "cft", baseUnit: "cft", minQty: "100", stepQty: "50" },
      { sku: "BG-AGG-12MM", labelEn: "12 mm Aggregate", labelTa: "12 மிமீ ஜல்லி", unit: "cft", baseUnit: "cft", minQty: "100", stepQty: "50" },
      { sku: "BG-AGG-20MM", labelEn: "20 mm RCC Concrete", labelTa: "20 மிமீ ஜல்லி (RCC)", unit: "cft", baseUnit: "cft", minQty: "100", stepQty: "50" },
      { sku: "BG-AGG-40MM", labelEn: "40 mm PCC / Soling", labelTa: "40 மிமீ ஜல்லி (PCC)", unit: "cft", baseUnit: "cft", minQty: "100", stepQty: "50" },
    ],
  },

  // ---------- AAC BLOCKS (3 top Chennai brands!) ----------
  {
    slug: "renacon-aac-blocks",
    categorySlug: "blocks",
    brandSlug: "renacon",
    brandName: "Renacon",
    nameEn: "Renacon AAC Lightweight Blocks (IS 2185 Part 3)",
    nameTa: "Renacon AAC எடை குறைந்த கற்கள்",
    summaryEn:
      "Autoclaved Aerated Concrete blocks widely manufactured and stocked across Tamil Nadu. Conforms to IS 2185 (Part 3) with oven-dry density 550–650 kg/m³ and compressive strength ≥ 3.5–4.2 MPa. Separate SKUs per thickness.",
    summaryTa:
      "தமிழ்நாட்டில் பிரபலமான IS 2185 (Part 3) தரநிலை Renacon AAC கற்கள். 4\", 6\", 8\" மற்றும் 9\" தடிமன் அளவுகளில் தனித்தனி SKU-களாகக் கிடைக்கின்றன.",
    grade: "IS 2185 (Part 3)",
    imageUrl: MEDIA.aac,
    imageAltEn: "Renacon AAC lightweight concrete blocks reference",
    imageAltTa: "Renacon AAC கற்கள் குறிப்பு படம்",
    specsJson: {
      Brand: "Renacon",
      Standard: "IS 2185 (Part 3)",
      "Face Size (L×H)": "600 × 200 mm",
      "Dry Density": "550–650 kg/m³",
      "Compressive Strength": "≥ 3.5–4.2 MPa",
      "Thermal Conductivity": "~0.21 W/m·K",
    },
    keyFacts: [
      { label: "Standard", value: "IS 2185 (Part 3)" },
      { label: "Face Size", value: "600 × 200 mm" },
      { label: "Dry Density", value: "550–650 kg/m³" },
      { label: "Pricing Mode", value: "Request Quote (RFQ)" },
    ],
    faqs: [],
    aliasesEn: ["renacon", "aac block", "lightweight block", "600x200x150", "600x200x200", "4 inch", "6 inch", "9 inch"],
    aliasesTa: ["ஏஏசி கல்", "ரெனாகான்", "பிளாக்"],
    sortOrder: 12,
    variants: [
      { sku: "BG-AAC-REN-100", labelEn: "600×200×100 mm (4\")", labelTa: "600×200×100 மிமீ (4\")", unit: "nos", baseUnit: "nos", minQty: "50", stepQty: "10" },
      { sku: "BG-AAC-REN-150", labelEn: "600×200×150 mm (6\")", labelTa: "600×200×150 மிமீ (6\")", unit: "nos", baseUnit: "nos", minQty: "50", stepQty: "10" },
      { sku: "BG-AAC-REN-200", labelEn: "600×200×200 mm (8\")", labelTa: "600×200×200 மிமீ (8\")", unit: "nos", baseUnit: "nos", minQty: "50", stepQty: "10" },
      { sku: "BG-AAC-REN-225", labelEn: "600×200×225 mm (9\")", labelTa: "600×200×225 மிமீ (9\")", unit: "nos", baseUnit: "nos", minQty: "50", stepQty: "10" },
    ],
  },
  {
    slug: "birlanu-aerocon-aac-blocks",
    categorySlug: "blocks",
    brandSlug: "birlanu-aerocon",
    brandName: "BirlaNu Aerocon (HIL)",
    nameEn: "BirlaNu Aerocon AAC Blocks (HIL)",
    nameTa: "BirlaNu Aerocon (HIL) AAC கற்கள்",
    summaryEn:
      "Autoclaved Aerated Concrete masonry units conforming to IS 2185 (Part 3) with dry density 551–650 kg/m³ and compressive strength ≥ 3.0–4.0 MPa (standard grade). Fire resistance up to 4 hours depending on thickness.",
    summaryTa:
      "IS 2185 (Part 3) தரநிலைப்படி தயாரிக்கப்படும் BirlaNu Aerocon (HIL) AAC கற்கள். 551–650 kg/m³ அடர்த்தி கொண்டவை.",
    grade: "IS 2185 (Part 3)",
    imageUrl: MEDIA.aac,
    imageAltEn: "BirlaNu Aerocon AAC blocks reference",
    imageAltTa: "BirlaNu Aerocon AAC கற்கள் குறிப்பு படம்",
    specsJson: {
      Brand: "BirlaNu Aerocon (HIL)",
      Standard: "IS 2185 (Part 3)",
      "Face Size (L×H)": "600 × 200 mm",
      "Dry Density": "551–650 kg/m³",
      "Compressive Strength": "≥ 3.0–4.0 MPa (standard)",
      "Thermal Conductivity": "0.13–0.24 W/m·K",
    },
    keyFacts: [
      { label: "Standard", value: "IS 2185 (Part 3)" },
      { label: "Face Size", value: "600 × 200 mm" },
      { label: "Dry Density", value: "551–650 kg/m³" },
      { label: "Pricing Mode", value: "Request Quote (RFQ)" },
    ],
    faqs: [],
    aliasesEn: ["birla aerocon", "hil aerocon", "birlanu", "aac blocks"],
    aliasesTa: ["ஏரோகான்", "ஏஏசி கல்"],
    sortOrder: 13,
    variants: [
      { sku: "BG-AAC-AER-100", labelEn: "600×200×100 mm (4\")", labelTa: "600×200×100 மிமீ (4\")", unit: "nos", baseUnit: "nos", minQty: "50", stepQty: "10" },
      { sku: "BG-AAC-AER-150", labelEn: "600×200×150 mm (6\")", labelTa: "600×200×150 மிமீ (6\")", unit: "nos", baseUnit: "nos", minQty: "50", stepQty: "10" },
      { sku: "BG-AAC-AER-200", labelEn: "600×200×200 mm (8\")", labelTa: "600×200×200 மிமீ (8\")", unit: "nos", baseUnit: "nos", minQty: "50", stepQty: "10" },
    ],
  },
  {
    slug: "ultratech-xtralite-aac-blocks",
    categorySlug: "blocks",
    brandSlug: "ultratech",
    brandName: "UltraTech",
    nameEn: "UltraTech Xtralite AAC Blocks",
    nameTa: "UltraTech Xtralite AAC கற்கள்",
    summaryEn:
      "ISI-certified AAC masonry blocks conforming to IS 2185 (Part 3). Manufacturer data specifies 500–600 kg/m³ dry density, ≥ 4.0–4.5 MPa compressive strength and ~0.122 W/m·K thermal conductivity.",
    summaryTa:
      "IS 2185 (Part 3) தரநிலை UltraTech Xtralite AAC கற்கள். 500–600 kg/m³ எடை குறைந்த அடர்த்தி மற்றும் அதிக வெப்பத் தடுப்பு கொண்டது.",
    grade: "IS 2185 (Part 3)",
    imageUrl: MEDIA.aac,
    imageAltEn: "UltraTech Xtralite AAC blocks reference",
    imageAltTa: "UltraTech Xtralite AAC கற்கள் குறிப்பு படம்",
    specsJson: {
      Brand: "UltraTech Xtralite",
      Standard: "IS 2185 (Part 3)",
      "Face Size (L×H)": "600 × 200 mm",
      "Dry Density": "500–600 kg/m³",
      "Compressive Strength": "≥ 4.0–4.5 MPa",
      "Thermal Conductivity": "~0.122 W/m·K",
    },
    keyFacts: [
      { label: "Standard", value: "IS 2185 (Part 3)" },
      { label: "Dry Density", value: "500–600 kg/m³" },
      { label: "Strength", value: "≥ 4.0–4.5 MPa" },
      { label: "Pricing Mode", value: "Request Quote (RFQ)" },
    ],
    faqs: [],
    aliasesEn: ["ultratech xtralite", "xtralite", "aac block"],
    aliasesTa: ["அல்ட்ராடெக் எக்ஸ்ட்ராலைட்", "ஏஏசி கல்"],
    sortOrder: 14,
    variants: [
      { sku: "BG-AAC-UTX-100", labelEn: "600×200×100 mm (4\")", labelTa: "600×200×100 மிமீ (4\")", unit: "nos", baseUnit: "nos", minQty: "50", stepQty: "10" },
      { sku: "BG-AAC-UTX-150", labelEn: "600×200×150 mm (6\")", labelTa: "600×200×150 மிமீ (6\")", unit: "nos", baseUnit: "nos", minQty: "50", stepQty: "10" },
      { sku: "BG-AAC-UTX-200", labelEn: "600×200×200 mm (8\")", labelTa: "600×200×200 மிமீ (8\")", unit: "nos", baseUnit: "nos", minQty: "50", stepQty: "10" },
    ],
  },

  // ---------- BRICKS ----------
  {
    slug: "wire-cut-red-clay-bricks",
    categorySlug: "bricks",
    brandSlug: "local-certified-kiln",
    brandName: "Chennai Region Kiln",
    nameEn: "Wire-Cut & Chamber Red Clay Bricks",
    nameTa: "வயர்-கட் மற்றும் சேம்பர் செங்கல்",
    summaryEn:
      "Traditional fired red clay bricks supplied by truckload across Chennai. Specify wire-cut or chamber brick preference and exact count in your quote request.",
    summaryTa:
      "சென்னை முழுவதும் லோடு முறையில் வழங்கப்படும் வயர்-கட் மற்றும் சேம்பர் செங்கற்கள்.",
    grade: "Kiln Fired Clay",
    imageUrl: MEDIA.brick,
    imageAltEn: "Red clay bricks stack reference",
    imageAltTa: "செங்கல் குறிப்பு படம்",
    specsJson: { Material: "Fired Red Clay", Variants: "Wire-Cut / Chamber", "Selling Unit": "nos (full/half load)" },
    keyFacts: [
      { label: "Variants", value: "Wire-Cut / Chamber" },
      { label: "Selling Unit", value: "nos / load" },
      { label: "Pricing Mode", value: "Request Quote (RFQ)" },
    ],
    faqs: [],
    aliasesEn: ["red brick", "wire cut brick", "chamber brick", "clay brick"],
    aliasesTa: ["செங்கல்", "சேம்பர் செங்கல்", "வயர் கட் செங்கல்"],
    sortOrder: 15,
    variants: [
      { sku: "BG-BRK-WIRECUT", labelEn: "Wire-Cut Red Brick", labelTa: "வயர்-கட் செங்கல்", unit: "nos", baseUnit: "nos", minQty: "500", stepQty: "100" },
      { sku: "BG-BRK-CHAMBER", labelEn: "Chamber Red Brick", labelTa: "சேம்பர் செங்கல்", unit: "nos", baseUnit: "nos", minQty: "500", stepQty: "100" },
    ],
  },

  // ---------- RMC ----------
  {
    slug: "ready-mix-concrete-m20-m25-m30",
    categorySlug: "rmc",
    brandSlug: "local-certified-rmc",
    brandName: "Certified Chennai RMC Batching Plant",
    nameEn: "Ready Mix Concrete (M20 / M25 / M30 / M35)",
    nameTa: "ரெடி மிக்ஸ் கான்கிரீட் (M20 / M25 / M30 / M35)",
    summaryEn:
      "Transit-mixer ready-mix concrete batched to IS 456 / IS 4926 design mix grades. Boom pump or line pump charges are quoted separately based on floor height and Chennai site access.",
    summaryTa:
      "IS 456 / IS 4926 தரநிலைப்படி தயாரிக்கப்படும் ரெடி மிக்ஸ் கான்கிரீட். பம்பிங் கட்டணம் தள உயரத்திற்கு ஏற்ப தனியாகக் கணக்கிடப்படும்.",
    grade: "M20 / M25 / M30 / M35",
    imageUrl: MEDIA.rmc,
    imageAltEn: "Ready-mix concrete transit mixer reference",
    imageAltTa: "ரெடி மிக்ஸ் கான்கிரீட் குறிப்பு படம்",
    specsJson: { Standard: "IS 456 / IS 4926", Grades: "M20, M25, M30, M35", "Selling Unit": "cum (m³)" },
    keyFacts: [
      { label: "Standard", value: "IS 456 / IS 4926" },
      { label: "Selling Unit", value: "cum (m³)" },
      { label: "Pump Charges", value: "Quoted separately" },
      { label: "Pricing Mode", value: "Request Quote (RFQ)" },
    ],
    faqs: [],
    aliasesEn: ["rmc", "ready mix concrete", "m20", "m25", "m30", "m35"],
    aliasesTa: ["ரெடி மிக்ஸ் கான்கிரீட்", "ஆர்எம்சி"],
    sortOrder: 16,
    variants: [
      { sku: "BG-RMC-M20", labelEn: "M20 Grade • Per m³", labelTa: "M20 தரம் • கன மீட்டர்", unit: "cum", baseUnit: "cum", precisionScale: 1, minQty: "3", stepQty: "0.5" },
      { sku: "BG-RMC-M25", labelEn: "M25 Grade • Per m³", labelTa: "M25 தரம் • கன மீட்டர்", unit: "cum", baseUnit: "cum", precisionScale: 1, minQty: "3", stepQty: "0.5" },
      { sku: "BG-RMC-M30", labelEn: "M30 Grade • Per m³", labelTa: "M30 தரம் • கன மீட்டர்", unit: "cum", baseUnit: "cum", precisionScale: 1, minQty: "3", stepQty: "0.5" },
      { sku: "BG-RMC-M35", labelEn: "M35 Grade • Per m³", labelTa: "M35 தரம் • கன மீட்டர்", unit: "cum", baseUnit: "cum", precisionScale: 1, minQty: "3", stepQty: "0.5" },
    ],
  },

  // ---------- WATERPROOFING ----------
  {
    slug: "dr-fixit-pidiproof-lw-plus-101",
    categorySlug: "waterproofing",
    brandSlug: "pidilite-dr-fixit",
    brandName: "Dr. Fixit (Pidilite)",
    nameEn: "Dr. Fixit Pidiproof LW+ (101) Waterproofing Compound",
    nameTa: "Dr. Fixit Pidiproof LW+ (101) நீர்க்காப்பு திரவம்",
    summaryEn:
      "Integral liquid waterproofing compound for cement concrete, mortar and plaster conforming to IS 2645 and IS 9103. Standard manufacturer dosage: 200 ml per 50 kg bag of cement.",
    summaryTa:
      "IS 2645 மற்றும் IS 9103 தரநிலை நீர்க்காப்பு திரவம். அளவு: 50 கிலோ சிமெண்ட் மூட்டைக்கு 200 மி.லி.",
    grade: "IS 2645 / IS 9103",
    imageUrl: MEDIA.waterproofing,
    imageAltEn: "Waterproofing compound pail reference",
    imageAltTa: "நீர்க்காப்பு திரவம் குறிப்பு படம்",
    specsJson: {
      Brand: "Dr. Fixit (Pidilite)",
      Standard: "IS 2645 / IS 9103",
      Dosage: "200 ml per 50 kg cement bag",
      "Specific Gravity": "1.04–1.09",
      "Chloride Content": "≤ 0.03%",
      pH: "11.0–14.0",
    },
    keyFacts: [
      { label: "Standard", value: "IS 2645 / IS 9103" },
      { label: "Dosage", value: "200 ml / 50 kg bag" },
      { label: "Chloride", value: "≤ 0.03%" },
      { label: "Pricing Mode", value: "Request Quote (RFQ)" },
    ],
    faqs: [],
    aliasesEn: ["dr fixit", "pidiproof", "lw+", "101", "waterproofing"],
    aliasesTa: ["டாக்டர் பிக்ஸிட்", "நீர்க்காப்பு"],
    sortOrder: 17,
    variants: [
      { sku: "BG-WP-DRF101-1L", labelEn: "1 Litre Pack", labelTa: "1 லிட்டர்", unit: "litre", baseUnit: "litre", minQty: "1", stepQty: "1" },
      { sku: "BG-WP-DRF101-5L", labelEn: "5 Litre Can", labelTa: "5 லிட்டர்", unit: "litre", baseUnit: "litre", minQty: "5", stepQty: "5" },
      { sku: "BG-WP-DRF101-20L", labelEn: "20 Litre Pail", labelTa: "20 லிட்டர்", unit: "litre", baseUnit: "litre", minQty: "20", stepQty: "20" },
    ],
  },

  // ---------- PLUMBING ----------
  {
    slug: "astral-cpvc-pro-pipes",
    categorySlug: "plumbing",
    brandSlug: "astral",
    brandName: "Astral",
    nameEn: "Astral CPVC Pro Pipes (Hot & Cold Water)",
    nameTa: "Astral CPVC Pro குழாய்கள்",
    summaryEn:
      "NSF-approved potable water CPVC piping system engineered to IS 15778 (CTS sizes) and ASTM D2846 / cell class 23447, rated for continuous service up to 93°C.",
    summaryTa:
      "IS 15778 மற்றும் ASTM D2846 தரநிலை குடிநீர் மற்றும் வெந்நீர் குழாய் அமைப்பு (93°C வரை தாங்கும்).",
    grade: "IS 15778 / ASTM D2846",
    imageUrl: MEDIA.plumbing,
    imageAltEn: "CPVC plumbing fittings reference",
    imageAltTa: "CPVC பிளம்பிங் குறிப்பு படம்",
    specsJson: {
      Brand: "Astral Pipes",
      Standard: "IS 15778 / ASTM D2846 / NSF International",
      "Max Service Temp": "Up to 93°C",
      "Compound Class": "CPVC 23447 (ASTM D1784)",
    },
    keyFacts: [
      { label: "Standard", value: "IS 15778 / ASTM D2846" },
      { label: "Max Temp", value: "93°C continuous" },
      { label: "Certification", value: "NSF potable water" },
      { label: "Pricing Mode", value: "Request Quote (RFQ)" },
    ],
    faqs: [],
    aliasesEn: ["astral", "cpvc", "cpvc pro", "plumbing pipe"],
    aliasesTa: ["ஆஸ்ட்ரல்", "பிளம்பிங் குழாய்"],
    sortOrder: 18,
    variants: [
      { sku: "BG-PLB-AST-CPVC-15", labelEn: "½\" (15 mm) • SDR 11 • 3 m", labelTa: "½\" (15 மிமீ) • SDR 11 • 3 மீ", unit: "nos", baseUnit: "nos", minQty: "5", stepQty: "1" },
      { sku: "BG-PLB-AST-CPVC-20", labelEn: "¾\" (20 mm) • SDR 11 • 3 m", labelTa: "¾\" (20 மிமீ) • SDR 11 • 3 மீ", unit: "nos", baseUnit: "nos", minQty: "5", stepQty: "1" },
      { sku: "BG-PLB-AST-CPVC-25", labelEn: "1\" (25 mm) • SDR 11 • 3 m", labelTa: "1\" (25 மிமீ) • SDR 11 • 3 மீ", unit: "nos", baseUnit: "nos", minQty: "5", stepQty: "1" },
    ],
  },

  // ---------- ELECTRICAL ----------
  {
    slug: "finolex-fr-pvc-copper-wires",
    categorySlug: "electrical",
    brandSlug: "finolex",
    brandName: "Finolex",
    nameEn: "Finolex FR PVC Insulated Copper Wire (1100V)",
    nameTa: "Finolex FR PVC காப்பர் வயர் (1100V)",
    summaryEn:
      "Flame-retardant (FR) PVC insulated bright-annealed copper building wire (99.96–99.97% pure) conforming to IS 694:2010 with RoHS/REACH compliance and 29% minimum oxygen index.",
    summaryTa:
      "IS 694:2010 தரநிலை தீ-எதிர்ப்பு (FR) PVC காப்பர் வயர். 1100V வரை பாதுகாப்பான மின்சார இணைப்புக்கு ஏற்றது.",
    grade: "IS 694:2010 (FR)",
    imageUrl: MEDIA.electrical,
    imageAltEn: "Electrical conduit and wire reference",
    imageAltTa: "மின்சார வயர் குறிப்பு படம்",
    specsJson: {
      Brand: "Finolex",
      Standard: "IS 694:2010 / RoHS / REACH",
      "Voltage Grade": "Up to 1100 V",
      Conductor: "99.96–99.97% pure annealed bare copper",
      "Oxygen Index": "Min. 29%",
    },
    keyFacts: [
      { label: "Standard", value: "IS 694:2010" },
      { label: "Voltage", value: "Up to 1100 V" },
      { label: "Oxygen Index", value: "Min. 29%" },
      { label: "Pricing Mode", value: "Request Quote (RFQ)" },
    ],
    faqs: [],
    aliasesEn: ["finolex", "fr wire", "copper wire", "1.5 sqmm", "2.5 sqmm", "is 694"],
    aliasesTa: ["பினோலெக்ஸ்", "மின்சார வயர்"],
    sortOrder: 19,
    variants: [
      { sku: "BG-ELC-FIN-FR-1.5", labelEn: "1.5 sq.mm • 90 m Coil", labelTa: "1.5 ச.மிமீ • 90 மீ சுருள்", unit: "coil", baseUnit: "m", minQty: "1", stepQty: "1" },
      { sku: "BG-ELC-FIN-FR-2.5", labelEn: "2.5 sq.mm • 90 m Coil", labelTa: "2.5 ச.மிமீ • 90 மீ சுருள்", unit: "coil", baseUnit: "m", minQty: "1", stepQty: "1" },
      { sku: "BG-ELC-FIN-FR-4.0", labelEn: "4.0 sq.mm • 90 m Coil", labelTa: "4.0 ச.மிமீ • 90 மீ சுருள்", unit: "coil", baseUnit: "m", minQty: "1", stepQty: "1" },
    ],
  },

  // ---------- HARDWARE ----------
  {
    slug: "gi-binding-wire-fasteners",
    categorySlug: "hardware",
    brandSlug: "local-certified-hardware",
    brandName: "IS-Graded Hardware",
    nameEn: "GI Binding Wire & Structural Fasteners",
    nameTa: "GI பைண்டிங் வயர் & கட்டுமான ஃபாஸ்டெனர்",
    summaryEn:
      "Annealed tying wire (18/20 gauge) and galvanised structural fasteners/anchor bolts for rebar tying and MEP mounting. Quoted per kg or box.",
    summaryTa:
      "கம்பி கட்டுவதற்கு ஏற்ற 18/20 காஜ் பைண்டிங் வயர் மற்றும் ஆங்கர் போல்ட்கள்.",
    grade: "18 / 20 Gauge",
    imageUrl: MEDIA.hardware,
    imageAltEn: "Structural fasteners and bolts reference",
    imageAltTa: "ஃபாஸ்டெனர் குறிப்பு படம்",
    specsJson: { Category: "Hardware & Fasteners", Gauge: "18G / 20G", "Selling Unit": "kg" },
    keyFacts: [
      { label: "Sizes", value: "18G / 20G" },
      { label: "Selling Unit", value: "kg" },
      { label: "Pricing Mode", value: "Request Quote (RFQ)" },
    ],
    faqs: [],
    aliasesEn: ["binding wire", "fasteners", "anchor bolts", "hardware"],
    aliasesTa: ["பைண்டிங் வயர்", "ஹார்டுவேர்"],
    sortOrder: 20,
    variants: [
      { sku: "BG-HRD-BW-18G", labelEn: "18 Gauge Binding Wire • kg", labelTa: "18G பைண்டிங் வயர் • கிலோ", unit: "kg", baseUnit: "kg", minQty: "10", stepQty: "5" },
      { sku: "BG-HRD-BW-20G", labelEn: "20 Gauge Binding Wire • kg", labelTa: "20G பைண்டிங் வயர் • கிலோ", unit: "kg", baseUnit: "kg", minQty: "10", stepQty: "5" },
    ],
  },

  // ---------- FINISHES & TILES ----------
  {
    slug: "kajaria-vitrified-floor-tiles-600x600",
    categorySlug: "finishes",
    brandSlug: "kajaria",
    brandName: "Kajaria",
    nameEn: "Kajaria Vitrified Floor Tiles (Group B1a)",
    nameTa: "Kajaria விட்ரிஃபைடு தரை டைல்ஸ்",
    summaryEn:
      "Low-porosity Group B1a vitrified tiles conforming to ISO 13006 / IS 15622 with water absorption < 0.5%, Mohs hardness 5–6, and breaking strength ≥ 1300 N. Confirm box coverage per design before ordering.",
    summaryTa:
      "IS 15622 / ISO 13006 தரநிலை (<0.5% நீர் உறிஞ்சும் தன்மை) Kajaria விட்ரிஃபைடு டைல்ஸ்.",
    grade: "Group B1a (IS 15622)",
    imageUrl: MEDIA.tiles,
    imageAltEn: "Vitrified ceramic floor tiles reference",
    imageAltTa: "விட்ரிஃபைடு தரை டைல்ஸ் குறிப்பு படம்",
    specsJson: {
      Brand: "Kajaria",
      Standard: "IS 15622 / ISO 13006 Group B1a",
      "Water Absorption": "< 0.5% (typical ≤ 0.1%)",
      "Mohs Hardness": "Min. Class 5–6",
      "Breaking Strength": "≥ 1300 N",
    },
    keyFacts: [
      { label: "Standard", value: "IS 15622 (B1a)" },
      { label: "Water Absorption", value: "< 0.5%" },
      { label: "Hardness", value: "Mohs 5–6" },
      { label: "Pricing Mode", value: "Request Quote (RFQ)" },
    ],
    faqs: [],
    aliasesEn: ["kajaria", "vitrified tiles", "floor tiles", "600x600", "is 15622"],
    aliasesTa: ["கஜாரியா டைல்ஸ்", "தரை டைல்ஸ்"],
    sortOrder: 21,
    variants: [
      { sku: "BG-TIL-KAJ-600", labelEn: "600×600 mm • Per sq.ft", labelTa: "600×600 மிமீ • ச.அடி", unit: "sqft", baseUnit: "sqft", minQty: "50", stepQty: "10" },
      { sku: "BG-TIL-KAJ-6012", labelEn: "600×1200 mm • Per sq.ft", labelTa: "600×1200 மிமீ • ச.அடி", unit: "sqft", baseUnit: "sqft", minQty: "50", stepQty: "10" },
    ],
  },
  {
    slug: "asian-paints-apex-exterior-emulsion",
    categorySlug: "finishes",
    brandSlug: "asian-paints",
    brandName: "Asian Paints",
    nameEn: "Asian Paints Apex Weatherproof Exterior Emulsion",
    nameTa: "Asian Paints Apex வெளிப்புற வண்ணப்பூச்சு",
    summaryEn:
      "Water-based modified acrylic exterior emulsion with silicon additives, UV resistance and anti-algal properties for coastal humidity. Theoretical coverage: ~55–60 sq.ft/L for 2 coats (brush).",
    summaryTa:
      "சென்னை கடலோர ஈரப்பதம் மற்றும் வெயிலுக்கு ஏற்ற Asian Paints Apex வெளிப்புற பெயிண்ட். 2 பூச்சுக்கு சுமார் 55–60 ச.அடி/லிட்டர்.",
    grade: "Weatherproof Exterior",
    imageUrl: MEDIA.waterproofing,
    imageAltEn: "Exterior emulsion paint pail reference",
    imageAltTa: "வெளிப்புற பெயிண்ட் குறிப்பு படம்",
    specsJson: {
      Brand: "Asian Paints",
      Finish: "Smooth matt / soft sheen",
      "Theoretical Coverage (2 Coats)": "~55–60 sq.ft/L (brush)",
      "Surface Dry": "~30 minutes",
      "Recoat Interval": "Min. 4 hours",
    },
    keyFacts: [
      { label: "Coverage (2 coats)", value: "~55–60 sq.ft/L" },
      { label: "Surface Dry", value: "~30 min" },
      { label: "Recoat Time", value: "Min. 4 hours" },
      { label: "Pricing Mode", value: "Request Quote (RFQ)" },
    ],
    faqs: [],
    aliasesEn: ["asian paints", "apex", "exterior paint", "weatherproof emulsion"],
    aliasesTa: ["ஏசியன் பெயிண்ட்ஸ்", "பெயிண்ட்"],
    sortOrder: 22,
    variants: [
      { sku: "BG-PNT-AP-APEX-4L", labelEn: "4 Litre Pack", labelTa: "4 லிட்டர்", unit: "litre", baseUnit: "litre", minQty: "4", stepQty: "4" },
      { sku: "BG-PNT-AP-APEX-10L", labelEn: "10 Litre Pack", labelTa: "10 லிட்டர்", unit: "litre", baseUnit: "litre", minQty: "10", stepQty: "10" },
      { sku: "BG-PNT-AP-APEX-20L", labelEn: "20 Litre Bucket", labelTa: "20 லிட்டர்", unit: "litre", baseUnit: "litre", minQty: "20", stepQty: "20" },
    ],
  },
];

async function main() {
  const prisma = new PrismaClient();
  try {
    const cats = await prisma.category.findMany();
    const catMap = new Map(cats.map((c) => [c.slug, c.id]));

    // 1) Upsert all 22 real Chennai market products (isDemo: false, active: true, RFQ mode)
    let productCount = 0;
    let variantCount = 0;

    for (const p of REAL_PRODUCTS) {
      const categoryId = catMap.get(p.categorySlug);
      if (!categoryId) {
        console.warn(`SKIP missing category: ${p.categorySlug}`);
        continue;
      }

      const brand = await prisma.brand.upsert({
        where: { slug: p.brandSlug },
        update: { name: p.brandName, isDemo: false, active: true },
        create: { slug: p.brandSlug, name: p.brandName, isDemo: false, active: true },
      });

      const prod = await prisma.product.upsert({
        where: { slug: p.slug },
        update: {
          categoryId,
          brandId: brand.id,
          nameEn: p.nameEn,
          nameTa: p.nameTa,
          summaryEn: p.summaryEn,
          summaryTa: p.summaryTa,
          grade: p.grade,
          specsJson: p.specsJson as Prisma.InputJsonValue,
          keyFactsJson: p.keyFacts as Prisma.InputJsonValue,
          faqJson: p.faqs as Prisma.InputJsonValue,
          metaTitleEn: `${p.nameEn} | Buildogram.store Chennai`.slice(0, 68),
          metaDescriptionEn: p.summaryEn.slice(0, 158),
          sortOrder: p.sortOrder,
          isDemo: false,
          active: true,
        },
        create: {
          slug: p.slug,
          categoryId,
          brandId: brand.id,
          nameEn: p.nameEn,
          nameTa: p.nameTa,
          summaryEn: p.summaryEn,
          summaryTa: p.summaryTa,
          grade: p.grade,
          specsJson: p.specsJson as Prisma.InputJsonValue,
          keyFactsJson: p.keyFacts as Prisma.InputJsonValue,
          faqJson: p.faqs as Prisma.InputJsonValue,
          metaTitleEn: `${p.nameEn} | Buildogram.store Chennai`.slice(0, 68),
          metaDescriptionEn: p.summaryEn.slice(0, 158),
          sortOrder: p.sortOrder,
          isDemo: false,
          active: true,
        },
      });
      productCount++;

      // Primary unbranded Buildogram Cloudinary studio reference image
      await prisma.mediaAsset.upsert({
        where: { publicId: `buildogram-store/real-ref/${p.slug}` },
        update: { url: p.imageUrl, altEn: p.imageAltEn, altTa: p.imageAltTa, isPrimary: true, isDemo: false },
        create: {
          productId: prod.id,
          publicId: `buildogram-store/real-ref/${p.slug}`,
          url: p.imageUrl,
          altEn: p.imageAltEn,
          altTa: p.imageAltTa,
          width: 800,
          height: 800,
          isPrimary: true,
          isDemo: false,
        },
      });

      // Reset & seed search aliases cleanly
      await prisma.productAlias.deleteMany({ where: { productId: prod.id } });
      await prisma.productAlias.createMany({
        data: [
          ...p.aliasesEn.map((term) => ({
            productId: prod.id,
            term,
            normalisedTerm: term.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(),
            locale: "en",
          })),
          ...p.aliasesTa.map((term) => ({
            productId: prod.id,
            term,
            normalisedTerm: term.toLowerCase().trim(),
            locale: "ta",
          })),
        ],
      });

      // Upsert exact variants — strictly RFQ mode (NO invented prices, NO ₹0!)
      for (let i = 0; i < p.variants.length; i++) {
        const v = p.variants[i]!;
        await prisma.variant.upsert({
          where: { sku: v.sku },
          update: {
            productId: prod.id,
            labelEn: v.labelEn,
            labelTa: v.labelTa,
            unit: v.unit,
            baseUnit: v.baseUnit,
            precisionScale: v.precisionScale ?? 0,
            minQty: v.minQty,
            stepQty: v.stepQty,
            nominalMassKgPerM: v.nominalMassKgPerM ?? null,
            defaultLengthM: v.defaultLengthM ?? null,
            packNoteEn: v.packNoteEn ?? "Request quote for Chennai delivered rate",
            packNoteTa: v.packNoteTa ?? "சென்னை விநியோக விலைக்கு மேற்கோள் கேட்கவும்",
            specsJson: (v.specsJson ?? {}) as Prisma.InputJsonValue,
            defaultMode: "RFQ",
            sortOrder: i,
            isDemo: false,
            active: true,
          },
          create: {
            sku: v.sku,
            productId: prod.id,
            labelEn: v.labelEn,
            labelTa: v.labelTa,
            unit: v.unit,
            baseUnit: v.baseUnit,
            precisionScale: v.precisionScale ?? 0,
            minQty: v.minQty,
            stepQty: v.stepQty,
            nominalMassKgPerM: v.nominalMassKgPerM ?? null,
            defaultLengthM: v.defaultLengthM ?? null,
            packNoteEn: v.packNoteEn ?? "Request quote for Chennai delivered rate",
            packNoteTa: v.packNoteTa ?? "சென்னை விநியோக விலைக்கு மேற்கோள் கேட்கவும்",
            specsJson: (v.specsJson ?? {}) as Prisma.InputJsonValue,
            defaultMode: "RFQ",
            sortOrder: i,
            isDemo: false,
            active: true,
          },
        });
        variantCount++;
      }
    }

    // 2) Soft-deactivate the old fake "sample-*" / isDemo products so storefront shows ONLY real Chennai products
    const deactivated = await prisma.product.updateMany({
      where: { isDemo: true, active: true },
      data: { active: false },
    });
    await prisma.variant.updateMany({
      where: { isDemo: true, active: true },
      data: { active: false },
    });

    console.log(JSON.stringify({
      ok: true,
      realProductsSeeded: productCount,
      realVariantsSeeded: variantCount,
      oldDemoProductsDeactivated: deactivated.count,
    }, null, 2));
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
