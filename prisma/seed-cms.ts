import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

for (const raw of (existsSync(path.resolve(process.cwd(), ".env.local")) ? readFileSync(path.resolve(process.cwd(), ".env.local"), "utf8") : "").split(/\r?\n/)) {
  const i = raw.indexOf("=");
  if (i > 0 && !process.env[raw.slice(0, i).trim()]) process.env[raw.slice(0, i).trim()] = raw.slice(i + 1).trim();
}

const prisma = new PrismaClient();

async function main() {
  await prisma.siteConfig.upsert({
    where: { id: "default" },
    update: {},
    create: { id: "default" },
  });

  const pages = [
    {
      slug: "home",
      titleEn: "Homepage",
      titleTa: "முகப்புப் பக்கம்",
      summaryEn: "Chennai-first construction materials storefront with exact units, IS-standard specs and transparent per-site landed cost.",
      summaryTa: "சென்னை கட்டுமானப் பொருட்கள் ஆன்லைன் ஸ்டோர் — சரியான அலகுகள் மற்றும் தள விலை.",
      metaTitleEn: "Buildogram.store — Construction Materials • Chennai",
      metaDescriptionEn: "Order IS-grade cement, TMT Fe500D/Fe550D steel, M-Sand, P-Sand, jalli, AAC blocks, RMC & finishing items in Chennai with transparent per-site pricing.",
      llmsSummaryEn: "Primary Chennai storefront serving direct orders for stocked items and structured RFQ quotes for bulk structural loads.",
      faqJson: [
        {
          question: "Which areas in Chennai does Buildogram.store deliver to?",
          answer: "Coverage is checked per 6-digit PIN code across configured Chennai West, South and Central zones including Porur, Poonamallee, Velachery, OMR, Tambaram, Anna Nagar and Guindy.",
        },
        {
          question: "Why do TMT steel, M-Sand and aggregates show Quote Required?",
          answer: "Heavy bulk materials have variable quarry/mill rates, weighbridge measurements and zone-based freight. We never display ₹0 or guess transport costs — submit an RFQ to get one landed quotation.",
        },
        {
          question: "Are TMT steel calculator weights used for billing?",
          answer: "No. The built-in TMT Steel Weight Estimator calculates theoretical IS 1786 nominal mass (d²/162 kg/m) for planning only. Billing is always based on confirmed/measured weight.",
        },
      ],
      keyFactsJson: [
        { label: "Primary Market", value: "Chennai & nearby Tamil Nadu" },
        { label: "Currency & Format", value: "INR (exact integer paise calculations)" },
        { label: "Languages", value: "English & Tamil (தமிழ்)" },
        { label: "Standards Referenced", value: "IS 1489, IS 269, IS 1786, IS 456, IS 12894" },
      ],
      published: true,
    },
    {
      slug: "about",
      titleEn: "About Buildogram.store",
      titleTa: "Buildogram.store பற்றி",
      summaryEn: "Engineer-led construction materials procurement for Chennai homes and projects.",
      summaryTa: "சென்னை வீடுகள் மற்றும் திட்டங்களுக்கான பொறியாளர் தலைமையிலான பொருட்கள் கொள்முதல்.",
      bodyEn: "Buildogram.store helps homeowners, site engineers, contractors and purchase teams answer three questions before committing: Is this the exact IS-grade material needed? What will the specified quantity cost landed at the site? When can it arrive?",
      bodyTa: "உங்கள் தளத்திற்கு தேவையான சரியான IS தரப் பொருள், துல்லியமான விலை மற்றும் டெலிவரி விவரங்களை முன்கூட்டியே தெரிந்து கொண்டு ஆர்டர் செய்ய உதவுகிறோம்.",
      metaTitleEn: "About Buildogram.store — Chennai Construction Materials",
      metaDescriptionEn: "Engineer-led material procurement serving Chennai builders, engineers and homeowners with transparent landed costs and exact unit specs.",
      faqJson: [],
      keyFactsJson: [{ label: "Headquarters", value: "Porur, Chennai 600089, Tamil Nadu" }],
      published: true,
    },
    {
      slug: "delivery-coverage",
      titleEn: "Chennai Delivery Coverage & Freight",
      titleTa: "சென்னை டெலிவரி பகுதிகள் & போக்குவரத்து",
      summaryEn: "How zone-based delivery slots, unloading and site access planning work across Chennai.",
      summaryTa: "சென்னை மண்டல அடிப்படையிலான டெலிவரி மற்றும் போக்குவரத்து விவரங்கள்.",
      bodyEn: "Every offer is validated against the buyer's 6-digit PIN code. Uncovered PIN codes are clearly marked outside coverage and eligible for custom feasibility enquiries only.",
      bodyTa: "ஒவ்வொரு சலுகையும் வாங்குபவரின் 6-இலக்க PIN குறியீட்டுடன் சரிபார்க்கப்படும்.",
      published: true,
    },
    {
      slug: "returns-policy",
      titleEn: "Returns, Cancellations & Discrepancies",
      titleTa: "திருப்பியளிப்பு, ரத்து & குறைபாடு கொள்கை",
      summaryEn: "How order cancellations, shortages, damaged bags and quality variances are handled.",
      summaryTa: "ஆர்டர் ரத்து மற்றும் குறைபாடு அறிக்கை செயல்முறை.",
      bodyEn: "Draft final statutory policy text in /ops/cms before going live publicly. Un-dispatched orders can be cancelled with reserved stock released once.",
      bodyTa: "நேரடி வெளியீட்டிற்கு முன் /ops/cms-இல் இறுதி கொள்கை உரையைப் புதுப்பிக்கவும்.",
      published: true,
    },
    {
      slug: "privacy",
      titleEn: "Privacy Policy",
      titleTa: "தனியுரிமைக் கொள்கை",
      summaryEn: "How Buildogram.store protects customer accounts, sites, quotations and documents.",
      summaryTa: "வாடிக்கையாளர் தரவு பாதுகாப்பு விவரங்கள்.",
      bodyEn: "Draft notice — confirm legal entity, retention periods, and grievance officer contact before public launch.",
      bodyTa: "வரைவு அறிவிப்பு — வெளியீட்டிற்கு முன் சட்டப்பூர்வ விவரங்களை உறுதிப்படுத்தவும்.",
      published: true,
    },
  ];

  for (const p of pages) {
    await prisma.cmsPage.upsert({
      where: { slug: p.slug },
      update: {},
      create: p,
    });
  }

  console.log(`CMS seeded: SiteConfig default + ${pages.length} pages.`);
}

main()
  .catch((e) => {
    console.error("CMS seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
