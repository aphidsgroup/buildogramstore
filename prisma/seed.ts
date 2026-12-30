import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { PrismaClient, PurchaseMode, TaxBasis, StockStatus, GlobalRole, OrgType, MembershipRole } from "@prisma/client";
import { normaliseSearchTerm } from "../src/modules/catalog/domain/search";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!existsSync(envPath)) return;
  const content = readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    const val = line.slice(eq + 1).trim();
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvLocal();

// Hard isolation guard: refuse to seed production or unexpected DB!
if (process.env.APP_ENV === "production") {
  console.error("REFUSED: Cannot seed when APP_ENV=production.");
  process.exit(1);
}
if (process.env.ENABLE_DEMO_DATA !== "true") {
  console.error("REFUSED: Set ENABLE_DEMO_DATA=true to run fictional demo seed.");
  process.exit(1);
}

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Buildogram.store Chennai DEMO fixtures…");

  // 1. Verify pg_trgm (best-effort)
  try {
    await prisma.$executeRawUnsafe(`CREATE EXTENSION IF NOT EXISTS pg_trgm;`);
    console.log("pg_trgm extension ready.");
  } catch {
    console.log("pg_trgm unavailable — indexed prefix search fallback active.");
  }

  // 2. Demo Seller & Suppliers (clearly tagged DEMO)
  const seller = await prisma.seller.upsert({
    where: { code: "DEMO-SELLER-CHN" },
    update: {},
    create: {
      code: "DEMO-SELLER-CHN",
      legalName: "Buildogram Store Demo Entity (Sample Only)",
      gstin: null,
      address: "Porur, Chennai 600089, Tamil Nadu (Sample)",
      isDemo: true,
    },
  });

  const supA = await prisma.supplier.upsert({
    where: { code: "DEMO-SUP-WEST" },
    update: {},
    create: {
      code: "DEMO-SUP-WEST",
      name: "Sample West Yard Distributor",
      locality: "Poonamallee",
      isDemo: true,
    },
  });

  const supB = await prisma.supplier.upsert({
    where: { code: "DEMO-SUP-SOUTH" },
    update: {},
    create: {
      code: "DEMO-SUP-SOUTH",
      name: "Sample OMR Stockist",
      locality: "Sholinganallur",
      isDemo: true,
    },
  });

  // 3. Chennai Service Zones & PIN codes
  const zoneWest = await prisma.zone.upsert({
    where: { code: "CHN-WEST" },
    update: {},
    create: {
      code: "CHN-WEST",
      nameEn: "Chennai West (Porur / Poonamallee)",
      nameTa: "மேற்கு சென்னை (போரூர் / பூந்தமல்லி)",
      sortOrder: 1,
    },
  });

  const zoneSouth = await prisma.zone.upsert({
    where: { code: "CHN-SOUTH" },
    update: {},
    create: {
      code: "CHN-SOUTH",
      nameEn: "Chennai South (OMR / Velachery / Tambaram)",
      nameTa: "தெற்கு சென்னை (OMR / வேளச்சேரி / தாம்பரம்)",
      sortOrder: 2,
    },
  });

  const zoneCentral = await prisma.zone.upsert({
    where: { code: "CHN-CENTRAL" },
    update: {},
    create: {
      code: "CHN-CENTRAL",
      nameEn: "Chennai Central (Anna Nagar / Guindy)",
      nameTa: "மத்திய சென்னை (அண்ணா நகர் / கிண்டி)",
      sortOrder: 3,
    },
  });

  const pins = [
    { pinCode: "600089", zoneId: zoneWest.id, localityEn: "Porur / Manapakkam", localityTa: "போரூர் / மணப்பாக்கம்", expressEligible: true, codMaxPaise: 5000000 },
    { pinCode: "600056", zoneId: zoneWest.id, localityEn: "Poonamallee", localityTa: "பூந்தமல்லி", expressEligible: false, codMaxPaise: 5000000 },
    { pinCode: "600077", zoneId: zoneWest.id, localityEn: "Thiruverkadu", localityTa: "திருவேற்காடு", expressEligible: false, codMaxPaise: 4000000 },
    { pinCode: "600116", zoneId: zoneWest.id, localityEn: "Porur Gardens", localityTa: "போரூர் கார்டன்ஸ்", expressEligible: true, codMaxPaise: 5000000 },
    { pinCode: "600042", zoneId: zoneSouth.id, localityEn: "Velachery", localityTa: "வேளச்சேரி", expressEligible: true, codMaxPaise: 5000000 },
    { pinCode: "600097", zoneId: zoneSouth.id, localityEn: "Thoraipakkam (OMR)", localityTa: "துரைப்பாக்கம் (OMR)", expressEligible: true, codMaxPaise: 5000000 },
    { pinCode: "600119", zoneId: zoneSouth.id, localityEn: "Sholinganallur (OMR)", localityTa: "சோழிங்கநல்லூர் (OMR)", expressEligible: true, codMaxPaise: 5000000 },
    { pinCode: "600045", zoneId: zoneSouth.id, localityEn: "Tambaram West", localityTa: "மேற்கு தாம்பரம்", expressEligible: false, codMaxPaise: 3000000 },
    { pinCode: "600040", zoneId: zoneCentral.id, localityEn: "Anna Nagar", localityTa: "அண்ணா நகர்", expressEligible: true, codMaxPaise: 5000000 },
    { pinCode: "600032", zoneId: zoneCentral.id, localityEn: "Guindy", localityTa: "கிண்டி", expressEligible: true, codMaxPaise: 5000000 },
    { pinCode: "600041", zoneId: zoneSouth.id, localityEn: "Thiruvanmiyur", localityTa: "திருவான்மியூர்", expressEligible: true, codMaxPaise: 5000000 },
  ];
  for (const p of pins) {
    await prisma.zonePin.upsert({
      where: { pinCode: p.pinCode },
      update: { ...p, active: true },
      create: { ...p, active: true },
    });
  }

  // Delivery slots per zone
  const allZones = [zoneWest, zoneSouth, zoneCentral];
  for (const z of allZones) {
    await prisma.deliverySlot.upsert({
      where: { code: `${z.code}-STD-NEXT` },
      update: {},
      create: {
        zoneId: z.id,
        code: `${z.code}-STD-NEXT`,
        labelEn: "Next-day standard (8 AM – 5 PM)",
        labelTa: "மறுநாள் சாதாரண டெலிவரி (8 AM – 5 PM)",
        cutoffNoteEn: "Sample schedule • Confirm dispatch with operations",
        cutoffNoteTa: "மாதிரி அட்டவணை • செயல்பாட்டுக் குழு உறுதிப்படுத்தும்",
        isExpress: false,
        sortOrder: 1,
      },
    });
    await prisma.deliverySlot.upsert({
      where: { code: `${z.code}-EXP-SAME` },
      update: {},
      create: {
        zoneId: z.id,
        code: `${z.code}-EXP-SAME`,
        labelEn: "Scheduled half-day slot (eligible stock)",
        labelTa: "குறிப்பிட்ட அரை நாள் நேரம் (தகுதியுள்ள இருப்பு)",
        cutoffNoteEn: "Sample schedule • Eligibility checked per item & PIN",
        cutoffNoteTa: "மாதிரி அட்டவணை • பொருள் & PIN அடிப்படையில் சரிபார்க்கப்படும்",
        isExpress: true,
        sortOrder: 2,
      },
    });
  }

  // 4. Categories (11 core construction categories)
  const categoryDefs = [
    { slug: "cement", nameEn: "Cement", nameTa: "சிமெண்ட்", descriptionEn: "PPC, OPC 43 & 53 grade bags for structural and plastering work.", descriptionTa: "கட்டுமான மற்றும் பூச்சு வேலைக்கான PPC, OPC சிமெண்ட் மூட்டைகள்.", iconKey: "cement", sortOrder: 1 },
    { slug: "tmt-steel", nameEn: "TMT Steel", nameTa: "TMT கம்பி", descriptionEn: "Fe500D & Fe550D reinforcement bars in exact diameters.", descriptionTa: "Fe500D & Fe550D இரும்புக் கம்பிகள் (துல்லியமான விட்டம்).", iconKey: "steel", sortOrder: 2 },
    { slug: "sand", nameEn: "M-Sand & P-Sand", nameTa: "M-மணல் & P-மணல்", descriptionEn: "Washed concreting M-Sand and plastering P-Sand.", descriptionTa: "கான்கிரீட் M-மணல் மற்றும் பூச்சு P-மணல்.", iconKey: "sand", sortOrder: 3 },
    { slug: "aggregates", nameEn: "Aggregates (Jalli)", nameTa: "ஜல்லி (கல்)", descriptionEn: "12 mm, 20 mm & 40 mm crushed blue metal aggregates.", descriptionTa: "12மிமீ, 20மிமீ மற்றும் 40மிமீ உடைத்த ஜல்லிக் கற்கள்.", iconKey: "aggregates", sortOrder: 4 },
    { slug: "blocks", nameEn: "AAC Blocks", nameTa: "AAC பிளாக்", descriptionEn: "Lightweight autoclaved aerated concrete masonry blocks.", descriptionTa: "குறைந்த எடை AAC கட்டிடக் கற்கள்.", iconKey: "blocks", sortOrder: 5 },
    { slug: "bricks", nameEn: "Bricks", nameTa: "செங்கல்", descriptionEn: "Clay and fly-ash bricks supplied per site requirement.", descriptionTa: "மண் மற்றும் பிளைஆஷ் செங்கல்கள்.", iconKey: "bricks", sortOrder: 6 },
    { slug: "rmc", nameEn: "Ready-Mix (RMC)", nameTa: "ஆர்.எம்.சி கான்கிரீட்", descriptionEn: "Scheduled M20 & M25 concrete loads with optional pumping.", descriptionTa: "M20 & M25 ரெடிமிக்ஸ் கான்கிரீட் லோடுகள்.", iconKey: "rmc", sortOrder: 7 },
    { slug: "waterproofing", nameEn: "Waterproofing", nameTa: "வாட்டர்ப்ரூஃபிங்", descriptionEn: "Terrace, damp-proof and bathroom coatings.", descriptionTa: "மொட்டை மாடி மற்றும் ஈரத்தடுப்பு பூச்சுகள்.", iconKey: "waterproofing", sortOrder: 8 },
    { slug: "plumbing", nameEn: "Plumbing", nameTa: "பிளம்பிங்", descriptionEn: "CPVC, UPVC pipes, elbows and fittings.", descriptionTa: "CPVC, UPVC குழாய்கள் மற்றும் இணைப்புகள்.", iconKey: "plumbing", sortOrder: 9 },
    { slug: "electrical", nameEn: "Electrical", nameTa: "எலக்ட்ரிக்கல்", descriptionEn: "PVC conduits, junction boxes and site accessories.", descriptionTa: "PVC குழாய்கள் மற்றும் மின்சார துணைப் பொருட்கள்.", iconKey: "electrical", sortOrder: 10 },
    { slug: "hardware", nameEn: "Hardware", nameTa: "ஹார்டுவேர்", descriptionEn: "Fasteners, binding accessories and site consumables.", descriptionTa: "நட்டுகள், ஸ்க்ரூக்கள் மற்றும் தளப் பொருட்கள்.", iconKey: "hardware", sortOrder: 11 },
    { slug: "finishes", nameEn: "Finishes & Tiles", nameTa: "டைல்ஸ் & ஃபினிஷிங்", descriptionEn: "Floor tiles, adhesives and finishing packs.", descriptionTa: "தரை ஓடுகள், பசை மற்றும் ஃபினிஷிங் பொருட்கள்.", iconKey: "finishes", sortOrder: 12 },
  ];

  const catMap = new Map<string, string>();
  for (const c of categoryDefs) {
    const rec = await prisma.category.upsert({
      where: { slug: c.slug },
      update: { ...c, active: true },
      create: { ...c, active: true },
    });
    catMap.set(c.slug, rec.id);
  }

  // Demo brand (strictly synthetic — never fabricate real third-party brand pricing)
  const demoBrand = await prisma.brand.upsert({
    where: { slug: "sample-build-brand" },
    update: {},
    create: {
      slug: "sample-build-brand",
      name: "Sample Spec (Demo)",
      isDemo: true,
    },
  });

  // 5. Products & Variants mapped from examples/catalogue-demo.csv + realistic specs
  const validUntil = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

  interface SeedProduct {
    slug: string;
    categorySlug: string;
    nameEn: string;
    nameTa: string;
    summaryEn: string;
    summaryTa: string;
    grade?: string;
    imageUrl: string;
    aliases: { term: string; locale: string }[];
    variants: {
      sku: string;
      labelEn: string;
      labelTa: string;
      unit: string;
      baseUnit: string;
      precisionScale: number;
      minQty: string;
      stepQty: string;
      nominalMassKgPerM?: string;
      defaultLengthM?: string;
      packNoteEn?: string;
      packNoteTa?: string;
      mode: PurchaseMode;
      pricePaise: string | null;
      costPaise: string | null;
      taxBasis: TaxBasis;
      taxPercent: string | null;
      freightPaise: number | null;
      loadingPaise?: number;
      unloadingPaise?: number;
      stockQty: string;
      stockStatus: StockStatus;
      expressEligible: boolean;
      specsJson: Record<string, string>;
    }[];
  }

  const productDefs: SeedProduct[] = [
    {
      slug: "sample-ppc-cement-50kg",
      categorySlug: "cement",
      nameEn: "Sample PPC Cement",
      nameTa: "மாதிரி PPC சிமெண்ட்",
      summaryEn: "IS 1489 Pozzolana Portland Cement in 50 kg moisture-resistant bags. Sample listing for development testing.",
      summaryTa: "IS 1489 PPC சிமெண்ட் 50 கிலோ மூட்டை. மேம்பாட்டு சோதனைக்கான மாதிரிப் பட்டியல்.",
      grade: "PPC",
      imageUrl: "/catalog/cement.svg",
      aliases: [
        { term: "cement", locale: "en" },
        { term: "ppc", locale: "en" },
        { term: "50kg cement", locale: "en" },
        { term: "simment", locale: "tl" },
        { term: "சிமெண்ட்", locale: "ta" },
      ],
      variants: [
        {
          sku: "DEMO-C01",
          labelEn: "PPC • 50 kg Bag",
          labelTa: "PPC • 50 கிலோ மூட்டை",
          unit: "bag",
          baseUnit: "bag",
          precisionScale: 0,
          minQty: "10",
          stepQty: "1",
          packNoteEn: "50 kg nominal bag weight",
          packNoteTa: "50 கிலோ மூட்டை",
          mode: "DIRECT",
          pricePaise: "36000", // ₹360.00 sample (excl. tax)
          costPaise: "32500", // CONFIDENTIAL staff-only
          taxBasis: "EXCLUSIVE",
          taxPercent: "18", // synthetic test rate — confirm statutory GST before live sales
          freightPaise: 50000, // ₹500 flat sample zone freight
          loadingPaise: 0,
          unloadingPaise: 0,
          stockQty: "150",
          stockStatus: "IN_STOCK",
          expressEligible: true,
          specsJson: { Standard: "IS 1489 (Part 1)", Grade: "PPC", Weight: "50 kg / bag" },
        },
        {
          sku: "DEMO-C02",
          labelEn: "OPC 53 • 50 kg Bag",
          labelTa: "OPC 53 • 50 கிலோ மூட்டை",
          unit: "bag",
          baseUnit: "bag",
          precisionScale: 0,
          minQty: "20",
          stepQty: "5",
          packNoteEn: "50 kg structural concrete grade bag",
          packNoteTa: "50 கிலோ கான்கிரீட் தர மூட்டை",
          mode: "DIRECT",
          pricePaise: "39000",
          costPaise: "35200",
          taxBasis: "EXCLUSIVE",
          taxPercent: "18",
          freightPaise: 50000,
          stockQty: "12",
          stockStatus: "LOW_STOCK",
          expressEligible: false,
          specsJson: { Standard: "IS 269", Grade: "OPC 53", Weight: "50 kg / bag" },
        },
      ],
    },
    {
      slug: "sample-tmt-fe500d-steel",
      categorySlug: "tmt-steel",
      nameEn: "Sample TMT Steel Bar Fe500D",
      nameTa: "மாதிரி TMT இரும்புக் கம்பி Fe500D",
      summaryEn: "Ductile Fe500D reinforcement bars quoted by measured kg or metric tonne. Exact diameter kept distinct.",
      summaryTa: "Fe500D இரும்புக் கம்பி (எடை அடிப்படையில் மேற்கோள்). விட்டம் தனித்தனியாகக் காட்டப்படும்.",
      grade: "Fe500D",
      imageUrl: "/catalog/steel.svg",
      aliases: [
        { term: "tmt", locale: "en" },
        { term: "fe500d", locale: "en" },
        { term: "12mm Fe500D", locale: "en" },
        { term: "12 mm rod", locale: "en" },
        { term: "16mm Fe500D", locale: "en" },
        { term: "12மிமீ கம்பி", locale: "ta" },
        { term: "கம்பி", locale: "ta" },
        { term: "kambi", locale: "tl" },
        { term: "sariya", locale: "tl" },
      ],
      variants: [
        {
          sku: "DEMO-S12",
          labelEn: "Fe500D • 12 mm",
          labelTa: "Fe500D • 12 மிமீ",
          unit: "kg",
          baseUnit: "kg",
          precisionScale: 0,
          minQty: "500",
          stepQty: "1",
          nominalMassKgPerM: "0.888",
          defaultLengthM: "12",
          packNoteEn: "IS 1786 nominal mass 0.888 kg/m (estimate only)",
          packNoteTa: "IS 1786 மதிப்பீடு 0.888 கிகி/மீ",
          mode: "RFQ",
          pricePaise: null, // Forces RFQ — freight & mill weight verified per order
          costPaise: null,
          taxBasis: "UNKNOWN",
          taxPercent: null,
          freightPaise: null,
          stockQty: "0",
          stockStatus: "ON_REQUEST",
          expressEligible: false,
          specsJson: { Standard: "IS 1786", Grade: "Fe500D", Diameter: "12 mm", "Nominal kg/m": "0.888" },
        },
        {
          sku: "DEMO-S16",
          labelEn: "Fe500D • 16 mm",
          labelTa: "Fe500D • 16 மிமீ",
          unit: "kg",
          baseUnit: "kg",
          precisionScale: 0,
          minQty: "500",
          stepQty: "1",
          nominalMassKgPerM: "1.580",
          defaultLengthM: "12",
          packNoteEn: "IS 1786 nominal mass 1.580 kg/m (estimate only)",
          packNoteTa: "IS 1786 மதிப்பீடு 1.580 கிகி/மீ",
          mode: "RFQ",
          pricePaise: null,
          costPaise: null,
          taxBasis: "UNKNOWN",
          taxPercent: null,
          freightPaise: null,
          stockQty: "0",
          stockStatus: "ON_REQUEST",
          expressEligible: false,
          specsJson: { Standard: "IS 1786", Grade: "Fe500D", Diameter: "16 mm", "Nominal kg/m": "1.580" },
        },
        {
          sku: "DEMO-S08",
          labelEn: "Fe500D • 8 mm",
          labelTa: "Fe500D • 8 மிமீ",
          unit: "kg",
          baseUnit: "kg",
          precisionScale: 0,
          minQty: "250",
          stepQty: "1",
          nominalMassKgPerM: "0.395",
          defaultLengthM: "12",
          mode: "RFQ",
          pricePaise: null,
          costPaise: null,
          taxBasis: "UNKNOWN",
          taxPercent: null,
          freightPaise: null,
          stockQty: "0",
          stockStatus: "ON_REQUEST",
          expressEligible: false,
          specsJson: { Standard: "IS 1786", Grade: "Fe500D", Diameter: "8 mm", "Nominal kg/m": "0.395" },
        },
      ],
    },
    {
      slug: "sample-washed-msand",
      categorySlug: "sand",
      nameEn: "Sample Washed M-Sand",
      nameTa: "மாதிரி கழுவிய M-மணல்",
      summaryEn: "Concreting grade washed manufactured sand. Distinct from P-Sand. Sold by CFT per quoted vehicle load.",
      summaryTa: "கான்கிரீட் தர கழுவிய M-மணல். P-மணலிலிருந்து தனிப்பட்டது.",
      grade: "Concreting",
      imageUrl: "/catalog/sand.svg",
      aliases: [
        { term: "msand", locale: "en" },
        { term: "m sand", locale: "en" },
        { term: "M-Sand", locale: "en" },
        { term: "manal", locale: "tl" },
        { term: "மணல்", locale: "ta" },
      ],
      variants: [
        {
          sku: "DEMO-M01",
          labelEn: "Washed M-Sand (CFT)",
          labelTa: "கழுவிய M-மணல் (CFT)",
          unit: "CFT",
          baseUnit: "CFT",
          precisionScale: 0,
          minQty: "100",
          stepQty: "50",
          packNoteEn: "Load capacity & quarry freight verified per quote",
          packNoteTa: "லோடு அளவு மற்றும் போக்குவரத்து மேற்கோளில் உறுதிப்படுத்தப்படும்",
          mode: "RFQ",
          pricePaise: null,
          costPaise: null,
          taxBasis: "UNKNOWN",
          taxPercent: null,
          freightPaise: null,
          stockQty: "0",
          stockStatus: "ON_REQUEST",
          expressEligible: false,
          specsJson: { Usage: "Concrete / Masonry", Type: "Washed M-Sand", Unit: "CFT" },
        },
      ],
    },
    {
      slug: "sample-plastering-psand",
      categorySlug: "sand",
      nameEn: "Sample Plastering P-Sand",
      nameTa: "மாதிரி பூச்சு P-மணல்",
      summaryEn: "Fine graded manufactured sand for smooth internal and external plastering.",
      summaryTa: "உள் மற்றும் வெளி பூச்சு வேலைக்கான மென்மையான P-மணல்.",
      grade: "Plastering",
      imageUrl: "/catalog/sand.svg",
      aliases: [
        { term: "psand", locale: "en" },
        { term: "p sand", locale: "en" },
        { term: "P-Sand", locale: "en" },
        { term: "plastering sand", locale: "en" },
        { term: "பூச்சு மணல்", locale: "ta" },
      ],
      variants: [
        {
          sku: "DEMO-P01",
          labelEn: "Plastering P-Sand (CFT)",
          labelTa: "பூச்சு P-மணல் (CFT)",
          unit: "CFT",
          baseUnit: "CFT",
          precisionScale: 0,
          minQty: "100",
          stepQty: "50",
          mode: "RFQ",
          pricePaise: null,
          costPaise: null,
          taxBasis: "UNKNOWN",
          taxPercent: null,
          freightPaise: null,
          stockQty: "0",
          stockStatus: "ON_REQUEST",
          expressEligible: false,
          specsJson: { Usage: "Plastering", Type: "P-Sand", Unit: "CFT" },
        },
      ],
    },
    {
      slug: "sample-jalli-aggregates",
      categorySlug: "aggregates",
      nameEn: "Sample Crushed Blue Metal Jalli",
      nameTa: "மாதிரி ஜல்லி கற்கள்",
      summaryEn: "Angular crushed granite aggregates for RCC and PCC. 20 mm and 40 mm kept distinct.",
      summaryTa: "RCC மற்றும் PCC வேலைக்கான உடைத்த ஜல்லி கற்கள். 20மிமீ மற்றும் 40மிமீ தனித்தனியாக.",
      grade: "20 mm / 40 mm",
      imageUrl: "/catalog/aggregates.svg",
      aliases: [
        { term: "jalli", locale: "en" },
        { term: "jelly", locale: "en" },
        { term: "20mm aggregate", locale: "en" },
        { term: "40mm aggregate", locale: "en" },
        { term: "ஜல்லி", locale: "ta" },
      ],
      variants: [
        {
          sku: "DEMO-A20",
          labelEn: "20 mm Jalli (CFT)",
          labelTa: "20 மிமீ ஜல்லி (CFT)",
          unit: "CFT",
          baseUnit: "CFT",
          precisionScale: 0,
          minQty: "100",
          stepQty: "50",
          mode: "RFQ",
          pricePaise: null,
          costPaise: null,
          taxBasis: "UNKNOWN",
          taxPercent: null,
          freightPaise: null,
          stockQty: "0",
          stockStatus: "ON_REQUEST",
          expressEligible: false,
          specsJson: { Size: "20 mm", Usage: "RCC slabs, beams, columns" },
        },
        {
          sku: "DEMO-A40",
          labelEn: "40 mm Jalli (CFT)",
          labelTa: "40 மிமீ ஜல்லி (CFT)",
          unit: "CFT",
          baseUnit: "CFT",
          precisionScale: 0,
          minQty: "100",
          stepQty: "50",
          mode: "RFQ",
          pricePaise: null,
          costPaise: null,
          taxBasis: "UNKNOWN",
          taxPercent: null,
          freightPaise: null,
          stockQty: "0",
          stockStatus: "ON_REQUEST",
          expressEligible: false,
          specsJson: { Size: "40 mm", Usage: "Foundation PCC / Sub-base" },
        },
      ],
    },
    {
      slug: "sample-aac-block",
      categorySlug: "blocks",
      nameEn: "Sample AAC Block",
      nameTa: "மாதிரி AAC பிளாக்",
      summaryEn: "Lightweight thermal-insulating AAC masonry blocks in 100 mm & 200 mm wall thicknesses.",
      summaryTa: "குறைந்த எடை கொண்ட AAC கட்டிடப் பிளாக்குகள்.",
      grade: "600 mm",
      imageUrl: "/catalog/blocks.svg",
      aliases: [
        { term: "aac block", locale: "en" },
        { term: "aerated block", locale: "en" },
        { term: "பிளாக்", locale: "ta" },
      ],
      variants: [
        {
          sku: "DEMO-B01",
          labelEn: "600 × 200 × 100 mm",
          labelTa: "600 × 200 × 100 மிமீ",
          unit: "piece",
          baseUnit: "piece",
          precisionScale: 0,
          minQty: "50",
          stepQty: "10",
          mode: "RFQ",
          pricePaise: null,
          costPaise: null,
          taxBasis: "UNKNOWN",
          taxPercent: null,
          freightPaise: null,
          stockQty: "0",
          stockStatus: "ON_REQUEST",
          expressEligible: false,
          specsJson: { Dimensions: "600 × 200 × 100 mm", Wall: "4 inch partition" },
        },
      ],
    },
    {
      slug: "sample-clay-brick",
      categorySlug: "bricks",
      nameEn: "Sample Clay Brick",
      nameTa: "மாதிரி செங்கல்",
      summaryEn: "Kiln-fired red clay bricks — stock size confirmed per quotation.",
      summaryTa: "சூளையில் சுட்ட செங்கல் — அளவு மேற்கோளில் உறுதிப்படுத்தப்படும்.",
      imageUrl: "/catalog/bricks.svg",
      aliases: [
        { term: "brick", locale: "en" },
        { term: "clay brick", locale: "en" },
        { term: "sengal", locale: "tl" },
        { term: "செங்கல்", locale: "ta" },
      ],
      variants: [
        {
          sku: "DEMO-B02",
          labelEn: "Stock Size (per piece)",
          labelTa: "நிலையான அளவு (ஒரு கல்)",
          unit: "piece",
          baseUnit: "piece",
          precisionScale: 0,
          minQty: "100",
          stepQty: "50",
          mode: "RFQ",
          pricePaise: null,
          costPaise: null,
          taxBasis: "UNKNOWN",
          taxPercent: null,
          freightPaise: null,
          stockQty: "0",
          stockStatus: "ON_REQUEST",
          expressEligible: false,
          specsJson: { Type: "Red Clay", Minimum: "100 pieces" },
        },
      ],
    },
    {
      slug: "sample-rmc-m20",
      categorySlug: "rmc",
      nameEn: "Sample Ready-Mix Concrete (RMC)",
      nameTa: "மாதிரி ரெடிமிக்ஸ் கான்கிரீட் (RMC)",
      summaryEn: "Batch-plant M20 & M25 concrete delivered in transit mixers. Fractional 0.5 m³ increments supported.",
      summaryTa: "M20 & M25 ரெடிமிக்ஸ் கான்கிரீட். 0.5 m³ அளவில் ஆர்டர் செய்யலாம்.",
      grade: "M20",
      imageUrl: "/catalog/rmc.svg",
      aliases: [
        { term: "rmc", locale: "en" },
        { term: "ready mix", locale: "en" },
        { term: "m20", locale: "en" },
        { term: "கான்கிரீட்", locale: "ta" },
      ],
      variants: [
        {
          sku: "DEMO-R20",
          labelEn: "M20 Grade (m³)",
          labelTa: "M20 தரம் (m³)",
          unit: "m3",
          baseUnit: "m3",
          precisionScale: 1,
          minQty: "3",
          stepQty: "0.5",
          packNoteEn: "Pump charges quoted separately if required",
          packNoteTa: "பம்ப் கட்டணம் தேவைப்பட்டால் தனியாக மேற்கோளிடப்படும்",
          mode: "RFQ",
          pricePaise: null,
          costPaise: null,
          taxBasis: "UNKNOWN",
          taxPercent: null,
          freightPaise: null,
          stockQty: "0",
          stockStatus: "ON_REQUEST",
          expressEligible: false,
          specsJson: { Grade: "M20", Step: "0.5 m³", Minimum: "3 m³" },
        },
      ],
    },
    {
      slug: "sample-waterproofing-coating",
      categorySlug: "waterproofing",
      nameEn: "Sample Waterproofing Coating",
      nameTa: "மாதிரி வாட்டர்ப்ரூஃபிங் பூச்சு",
      summaryEn: "Elastomeric terrace & wet-area waterproof membrane in sealed 5 L pails.",
      summaryTa: "மொட்டை மாடி மற்றும் குளியலறை ஈரத்தடுப்பு பூச்சு (5 லிட்டர்).",
      imageUrl: "/catalog/waterproofing.svg",
      aliases: [
        { term: "waterproofing", locale: "en" },
        { term: "damp proof", locale: "en" },
        { term: "coating", locale: "en" },
        { term: "ஈரத்தடுப்பு", locale: "ta" },
      ],
      variants: [
        {
          sku: "DEMO-W01",
          labelEn: "5 Litre Pail",
          labelTa: "5 லிட்டர் வாளி",
          unit: "pail",
          baseUnit: "L",
          precisionScale: 0,
          minQty: "1",
          stepQty: "1",
          mode: "DIRECT",
          pricePaise: "145000", // ₹1,450 inclusive sample
          costPaise: "118000",
          taxBasis: "INCLUSIVE",
          taxPercent: "18",
          freightPaise: 15000, // ₹150 sample delivery
          stockQty: "40",
          stockStatus: "IN_STOCK",
          expressEligible: true,
          specsJson: { Volume: "5 L", Application: "Terrace / Wet Area" },
        },
      ],
    },
    {
      slug: "sample-electrical-conduit",
      categorySlug: "electrical",
      nameEn: "Sample PVC Electrical Conduit",
      nameTa: "மாதிரி PVC மின் குழாய்",
      summaryEn: "Heavy-duty flame-retardant concealed conduit pipe (20 mm × 3 m).",
      summaryTa: "சுவருக்குள் பதிக்கும் 20 மிமீ × 3 மீ மின்சார PVC குழாய்.",
      imageUrl: "/catalog/electrical.svg",
      aliases: [
        { term: "conduit", locale: "en" },
        { term: "electrical pipe", locale: "en" },
        { term: "20mm conduit", locale: "en" },
        { term: "குழாய்", locale: "ta" },
      ],
      variants: [
        {
          sku: "DEMO-E01",
          labelEn: "20 mm × 3 m Piece",
          labelTa: "20 மிமீ × 3 மீ துண்டு",
          unit: "piece",
          baseUnit: "piece",
          precisionScale: 0,
          minQty: "1",
          stepQty: "1",
          mode: "DIRECT",
          pricePaise: "8500", // ₹85 inclusive sample
          costPaise: "6200",
          taxBasis: "INCLUSIVE",
          taxPercent: "18",
          freightPaise: 10000,
          stockQty: "300",
          stockStatus: "IN_STOCK",
          expressEligible: true,
          specsJson: { Diameter: "20 mm", Length: "3 m", Material: "FRLS PVC" },
        },
      ],
    },
    {
      slug: "sample-hardware-fasteners",
      categorySlug: "hardware",
      nameEn: "Sample Site Fasteners Pack",
      nameTa: "மாதிரி ஹார்டுவேர் ஃபாஸ்டனர்கள்",
      summaryEn: "Zinc-coated anchor fasteners pack of 25 pieces for masonry and framing.",
      summaryTa: "கட்டுமானப் பணிக்கான 25 எண்ணிக்கை கொண்ட ஆங்கர் ஃபாஸ்டனர் பேக்.",
      imageUrl: "/catalog/hardware.svg",
      aliases: [
        { term: "fasteners", locale: "en" },
        { term: "hardware", locale: "en" },
        { term: "bolts", locale: "en" },
        { term: "screw", locale: "en" },
      ],
      variants: [
        {
          sku: "DEMO-H01",
          labelEn: "Pack of 25",
          labelTa: "25 எண்ணிக்கை பேக்",
          unit: "pack",
          baseUnit: "pack",
          precisionScale: 0,
          minQty: "1",
          stepQty: "1",
          mode: "DIRECT",
          pricePaise: "24000", // ₹240 inclusive sample
          costPaise: "17500",
          taxBasis: "INCLUSIVE",
          taxPercent: "18",
          freightPaise: 8000,
          stockQty: "120",
          stockStatus: "IN_STOCK",
          expressEligible: true,
          specsJson: { Quantity: "25 pcs / pack", Coating: "Zinc plated" },
        },
      ],
    },
    {
      slug: "sample-plumbing-cpvc-elbow",
      categorySlug: "plumbing",
      nameEn: "Sample CPVC Elbow 20 mm",
      nameTa: "மாதிரி CPVC எல்போ 20 மிமீ",
      summaryEn: "Hot & cold water rated CPVC 90° elbow fitting.",
      summaryTa: "சூடான & குளிர் நீருக்கான CPVC 90° எல்போ.",
      imageUrl: "/catalog/plumbing.svg",
      aliases: [
        { term: "cpvc", locale: "en" },
        { term: "elbow", locale: "en" },
        { term: "plumbing", locale: "en" },
        { term: "20mm elbow", locale: "en" },
      ],
      variants: [
        {
          sku: "DEMO-PL1",
          labelEn: "CPVC 20 mm Piece",
          labelTa: "CPVC 20 மிமீ துண்டு",
          unit: "piece",
          baseUnit: "piece",
          precisionScale: 0,
          minQty: "1",
          stepQty: "1",
          mode: "DIRECT",
          pricePaise: "4200", // ₹42 inclusive sample
          costPaise: "2900",
          taxBasis: "INCLUSIVE",
          taxPercent: "18",
          freightPaise: 8000,
          stockQty: "500",
          stockStatus: "IN_STOCK",
          expressEligible: true,
          specsJson: { Size: "20 mm", Rating: "SDR 11 CPVC" },
        },
      ],
    },
    {
      slug: "sample-floor-tile-600",
      categorySlug: "finishes",
      nameEn: "Sample Vitrified Floor Tile",
      nameTa: "மாதிரி தரை ஓடு (டைல்)",
      summaryEn: "600 × 600 mm matte finish tile (4 pieces per box). Confirm batch shade & coverage via quote.",
      summaryTa: "600 × 600 மிமீ மேட் ஃபினிஷ் தரை டைல் (ஒரு பெட்டியில் 4 ஓடுகள்).",
      imageUrl: "/catalog/finishes.svg",
      aliases: [
        { term: "tile", locale: "en" },
        { term: "floor tile", locale: "en" },
        { term: "600x600", locale: "en" },
        { term: "டைல்ஸ்", locale: "ta" },
      ],
      variants: [
        {
          sku: "DEMO-F01",
          labelEn: "600 × 600 mm • Box (4 pcs)",
          labelTa: "600 × 600 மிமீ • பெட்டி (4 ஓடுகள்)",
          unit: "box",
          baseUnit: "box",
          precisionScale: 0,
          minQty: "1",
          stepQty: "1",
          mode: "RFQ",
          pricePaise: null,
          costPaise: null,
          taxBasis: "UNKNOWN",
          taxPercent: null,
          freightPaise: null,
          stockQty: "0",
          stockStatus: "ON_REQUEST",
          expressEligible: false,
          specsJson: { Size: "600 × 600 mm", Pack: "4 pieces / box", Finish: "Matte" },
        },
      ],
    },
  ];

  let idx = 0;
  for (const p of productDefs) {
    idx++;
    const categoryId = catMap.get(p.categorySlug);
    if (!categoryId) continue;

    const prod = await prisma.product.upsert({
      where: { slug: p.slug },
      update: {
        nameEn: p.nameEn,
        nameTa: p.nameTa,
        summaryEn: p.summaryEn,
        summaryTa: p.summaryTa,
        grade: p.grade ?? null,
        categoryId,
        brandId: demoBrand.id,
        sortOrder: idx,
        isDemo: true,
        active: true,
      },
      create: {
        slug: p.slug,
        nameEn: p.nameEn,
        nameTa: p.nameTa,
        summaryEn: p.summaryEn,
        summaryTa: p.summaryTa,
        grade: p.grade ?? null,
        categoryId,
        brandId: demoBrand.id,
        sortOrder: idx,
        isDemo: true,
        active: true,
      },
    });

    // Primary local SVG image asset
    await prisma.mediaAsset.upsert({
      where: { publicId: `demo-img-${p.slug}` },
      update: { url: p.imageUrl, isPrimary: true },
      create: {
        productId: prod.id,
        publicId: `demo-img-${p.slug}`,
        url: p.imageUrl,
        altEn: `${p.nameEn} (illustrative demo icon)`,
        altTa: `${p.nameTa} (மாதிரி படம்)`,
        width: 480,
        height: 480,
        isPrimary: true,
        isDemo: true,
      },
    });

    // Replace aliases cleanly
    await prisma.productAlias.deleteMany({ where: { productId: prod.id } });
    await prisma.productAlias.createMany({
      data: p.aliases.map((a) => ({
        productId: prod.id,
        term: a.term,
        normalisedTerm: normaliseSearchTerm(a.term),
        locale: a.locale,
      })),
    });

    for (let vi = 0; vi < p.variants.length; vi++) {
      const v = p.variants[vi]!;
      const variant = await prisma.variant.upsert({
        where: { sku: v.sku },
        update: {
          productId: prod.id,
          labelEn: v.labelEn,
          labelTa: v.labelTa,
          unit: v.unit,
          baseUnit: v.baseUnit,
          precisionScale: v.precisionScale,
          minQty: v.minQty,
          stepQty: v.stepQty,
          nominalMassKgPerM: v.nominalMassKgPerM ?? null,
          defaultLengthM: v.defaultLengthM ?? null,
          packNoteEn: v.packNoteEn ?? null,
          packNoteTa: v.packNoteTa ?? null,
          defaultMode: v.mode,
          specsJson: v.specsJson,
          sortOrder: vi + 1,
          isDemo: true,
          active: true,
        },
        create: {
          sku: v.sku,
          productId: prod.id,
          labelEn: v.labelEn,
          labelTa: v.labelTa,
          unit: v.unit,
          baseUnit: v.baseUnit,
          precisionScale: v.precisionScale,
          minQty: v.minQty,
          stepQty: v.stepQty,
          nominalMassKgPerM: v.nominalMassKgPerM ?? null,
          defaultLengthM: v.defaultLengthM ?? null,
          packNoteEn: v.packNoteEn ?? null,
          packNoteTa: v.packNoteTa ?? null,
          defaultMode: v.mode,
          specsJson: v.specsJson,
          sortOrder: vi + 1,
          isDemo: true,
          active: true,
        },
      });

      // Seed OfferRevision & StockItem per Chennai Zone
      for (const z of allZones) {
        const supplierId = z.id === zoneSouth.id ? supB.id : supA.id;
        await prisma.offerRevision.upsert({
          where: { variantId_zoneId_version: { variantId: variant.id, zoneId: z.id, version: 1 } },
          update: {
            validUntil,
            active: true,
          },
          create: {
            variantId: variant.id,
            zoneId: z.id,
            sellerId: seller.id,
            supplierId,
            version: 1,
            mode: v.mode,
            unitPricePaise: v.pricePaise,
            costPaise: v.costPaise,
            taxBasis: v.taxBasis,
            taxPercent: v.taxPercent,
            freightPaise: v.freightPaise,
            loadingPaise: v.loadingPaise ?? 0,
            unloadingPaise: v.unloadingPaise ?? 0,
            minQty: v.minQty,
            stepQty: v.stepQty,
            expressEligible: v.expressEligible,
            codAllowed: true,
            leadTimeNoteEn: v.mode === "DIRECT" ? "Sample next-day slot" : "Quote issued by ops",
            leadTimeNoteTa: v.mode === "DIRECT" ? "மாதிரி மறுநாள் நேரம்" : "மேற்கோள் வழங்கப்படும்",
            validUntil,
            active: true,
            isDemo: true,
          },
        });

        await prisma.stockItem.upsert({
          where: { variantId_zoneId: { variantId: variant.id, zoneId: z.id } },
          update: {},
          create: {
            variantId: variant.id,
            zoneId: z.id,
            availableQty: v.stockQty,
            reservedQty: "0",
            status: v.stockStatus,
          },
        });
      }
    }
  }

  console.log(`Seed complete: ${categoryDefs.length} categories, ${productDefs.length} demo products, ${pins.length} Chennai PINs.`);
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
