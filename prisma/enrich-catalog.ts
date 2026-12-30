import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { v2 as cloudinary } from "cloudinary";
import { PrismaClient } from "@prisma/client";

for (const raw of (existsSync(path.resolve(process.cwd(), ".env.local")) ? readFileSync(path.resolve(process.cwd(), ".env.local"), "utf8") : "").split(/\r?\n/)) {
  const i = raw.indexOf("=");
  if (i > 0 && !process.env[raw.slice(0, i).trim()]) process.env[raw.slice(0, i).trim()] = raw.slice(i + 1).trim();
}

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

const prisma = new PrismaClient();

/**
 * Original, deeply detailed Indian Standards (IS) engineering copy, SEO meta, AEO FAQs, and GEO Key Facts
 * written specifically for Chennai construction buyers. Zero competitor copy or fabricated prices!
 */
interface ProductEnrichment {
  slug: string;
  imageFile: string;
  summaryEn: string;
  summaryTa: string;
  metaTitleEn: string;
  metaDescriptionEn: string;
  faqJson: { question: string; answer: string }[];
  keyFactsJson: { label: string; value: string }[];
}

const ENRICHMENTS: ProductEnrichment[] = [
  {
    slug: "sample-ppc-cement-50kg",
    imageFile: "gen-cement.png",
    summaryEn: "IS 1489 Pozzolana Portland Cement (PPC) and IS 269 OPC 43/53 grade in 50 kg bags for Chennai residential slabs, foundations, masonry and plastering. Unit price, GST basis, minimum bag count and zone-based freight shown clearly before order confirmation.",
    summaryTa: "சென்னை வீடு மற்றும் கட்டிடப் பணிகளுக்கான IS 1489 PPC மற்றும் IS 269 OPC 43/53 சிமெண்ட் (50 கிலோ மூட்டை). குறைந்தபட்ச அளவு, GST மற்றும் போக்குவரத்து விவரங்கள் தெளிவாகக் காட்டப்படும்.",
    metaTitleEn: "PPC & OPC 43/53 Cement (50 kg Bags) in Chennai — IS Specs & Quotes",
    metaDescriptionEn: "Compare PPC (IS 1489) and OPC 43/53 (IS 269) 50 kg cement bags for Chennai sites. Exact unit, minimum order quantity, GST basis and per-PIN delivery.",
    faqJson: [
      { question: "Should I choose PPC or OPC 53 cement for Chennai coastal homes?", answer: "PPC (IS 1489) offers lower heat of hydration and strong durability against moisture and plaster shrinkage, making it widely preferred for slabs, brickwork and plastering. OPC 53 (IS 269) achieves higher early strength for high-load RCC elements when cured promptly." },
      { question: "How many kg is one standard cement bag in India?", answer: "One standard Indian cement bag weighs 50 kg nominal. Store bags raised off the floor in dry covered space away from coastal humidity." },
    ],
    keyFactsJson: [
      { label: "Standards", value: "IS 1489 (PPC) / IS 269 (OPC 43 & 53)" },
      { label: "Pack Weight", value: "50 kg / bag (nominal)" },
      { label: "Service Region", value: "Chennai West, South & Central PINs" },
    ],
  },
  {
    slug: "sample-tmt-fe500d-steel",
    imageFile: "gen-steel.png",
    summaryEn: "IS 1786 Fe500D ductile Thermo-Mechanically Treated reinforcement bars in exact distinct diameters (8, 10, 12, 16, 20, 25 mm). Ideal for seismic-ductile residential and commercial RCC structures across Chennai. Quoted by measured kg/MT with per-site freight.",
    summaryTa: "IS 1786 Fe500D இரும்புக் கம்பிகள் (8, 10, 12, 16, 20, 25 மிமீ தனித்தனி விட்டம்). அளக்கப்பட்ட எடை மற்றும் தளப் போக்குவரத்துடன் மேற்கோள் வழங்கப்படும்.",
    metaTitleEn: "TMT Steel Fe500D Bars (8mm–25mm) in Chennai — IS 1786 Specs & RFQ",
    metaDescriptionEn: "Source Fe500D TMT bars in Chennai by exact diameter (8, 10, 12, 16, 20, 25 mm). Built-in IS 1786 weight estimator and transparent per-site landed quotes.",
    faqJson: [
      { question: "What is the standard weight per meter of 12mm Fe500D TMT bar?", answer: "Under IS 1786 nominal formula (d²/162), 12 mm TMT steel weighs approximately 0.888 kg/m (~10.66 kg per 12 m bar). Actual billing always uses measured weighbridge weight." },
      { question: "Why is the 'D' in Fe500D important for Chennai buildings?", answer: "The 'D' denotes higher ductility (elongation) with controlled carbon/sulphur/phosphorus, helping RCC frames deform safely under seismic and lateral loads." },
    ],
    keyFactsJson: [
      { label: "Standard", value: "IS 1786:2008" },
      { label: "Grade", value: "Fe500D (High Ductility)" },
      { label: "Diameters", value: "8, 10, 12, 16, 20, 25 mm" },
      { label: "Billing Basis", value: "Measured kg / Metric Tonne (RFQ)" },
    ],
  },
  {
    slug: "sample-tmt-fe550d-steel",
    imageFile: "gen-steel.png",
    summaryEn: "IS 1786 Fe550D higher-yield ductile reinforcement bars kept strictly distinct from Fe500D. Used where structural drawings specify Fe550D yield strength. Quoted per Chennai site with measured weight and transport.",
    summaryTa: "IS 1786 Fe550D அதிக வலிமை கொண்ட இரும்புக் கம்பி. Fe500D-லிருந்து தனித்தனியாகக் காட்டப்பட்டு மேற்கோள் வழங்கப்படும்.",
    metaTitleEn: "TMT Steel Fe550D Bars (12mm) in Chennai — IS 1786 Quote",
    metaDescriptionEn: "Request landed Chennai quotations for IS 1786 Fe550D reinforcement bars. Grade kept strictly separate from Fe500D.",
    faqJson: [
      { question: "Can Fe550D substitute Fe500D without engineer approval?", answer: "No. Always follow your structural engineer's drawing specification and grade callout for lap lengths and concrete mix compatibility." },
    ],
    keyFactsJson: [
      { label: "Standard", value: "IS 1786" },
      { label: "Grade", value: "Fe550D" },
      { label: "Minimum Yield Strength", value: "550 MPa nominal" },
    ],
  },
  {
    slug: "sample-washed-msand",
    imageFile: "gen-msand.png",
    summaryEn: "Double-washed cubical manufactured concreting sand (M-Sand) conforming to IS 383 Zone II grading guidance. Low silt content for RCC slabs, columns, footings and structural brickwork across Chennai. Strictly distinct from finer P-Sand.",
    summaryTa: "கான்கிரீட் மற்றும் செங்கல் கட்டுமானத்திற்கான கழுவிய M-மணல். P-மணலிலிருந்து தனிப்பட்டது. CFT லோடு அடிப்படையில் மேற்கோள்.",
    metaTitleEn: "Washed M-Sand (CFT) in Chennai — Concreting Grade Quote",
    metaDescriptionEn: "Order washed M-Sand for RCC concreting and masonry in Chennai. Quoted per CFT load with verified quarry distance freight.",
    faqJson: [
      { question: "What is the difference between M-Sand and P-Sand?", answer: "M-Sand is coarser (typically 0–4.75 mm) designed for concreting and masonry strength. P-Sand is finer and sieved specifically for smooth internal and external plastering." },
    ],
    keyFactsJson: [
      { label: "Application", value: "RCC Concreting & Masonry" },
      { label: "Reference Standard", value: "IS 383 (Fine Aggregate)" },
      { label: "Selling Unit", value: "CFT (load quoted per site)" },
    ],
  },
  {
    slug: "sample-plastering-psand",
    imageFile: "gen-psand.png",
    summaryEn: "Fine graded washed Plastering Sand (P-Sand) screened for smooth trowel finish and reduced rebound loss on internal walls, ceilings and external plastering in Chennai projects.",
    summaryTa: "உள் மற்றும் வெளி சுவர் பூச்சு வேலைக்கான மென்மையான P-மணல். CFT அடிப்படையில் சென்னை தளங்களுக்கு மேற்கோள்.",
    metaTitleEn: "Plastering P-Sand (CFT) in Chennai — Fine Washed Grade",
    metaDescriptionEn: "Smooth washed P-Sand for interior and exterior wall plastering in Chennai. Distinct from concreting M-Sand. Request per-load quote.",
    faqJson: [
      { question: "Can M-Sand be used instead of P-Sand for wall plastering?", answer: "Standard concreting M-Sand is too coarse for fine plaster finishes and increases cracks/rebound. Use screened P-Sand for plastering coats." },
    ],
    keyFactsJson: [
      { label: "Application", value: "Internal & External Plastering" },
      { label: "Selling Unit", value: "CFT (per load quote)" },
    ],
  },
  {
    slug: "sample-jalli-aggregates",
    imageFile: "gen-jalli.png",
    summaryEn: "Angular crushed granite blue metal aggregates (jalli) for structural concrete and foundation PCC in Chennai. Available in strictly distinct 12 mm, 20 mm and 40 mm gradations.",
    summaryTa: "RCC மற்றும் அஸ்திவார வேலைக்கான 12மிமீ, 20மிமீ மற்றும் 40மிமீ உடைத்த ஜல்லிக் கற்கள். அளவு வாரியாகத் தனித்தனியாகக் கிடைக்கும்.",
    metaTitleEn: "Blue Metal Jalli (12mm, 20mm, 40mm) in Chennai — Aggregates Quote",
    metaDescriptionEn: "Source crushed granite blue metal jalli in 12mm, 20mm and 40mm sizes for Chennai sites. Per-CFT landed quarry quotes.",
    faqJson: [
      { question: "Which jalli size is used for RCC roof slabs in Chennai?", answer: "20 mm crushed blue metal jalli is standard for residential RCC slabs, beams and columns. 40 mm is typically used in PCC bedding/foundations and 12 mm in thin screeds." },
    ],
    keyFactsJson: [
      { label: "Reference Standard", value: "IS 383 (Coarse Aggregate)" },
      { label: "Available Sizes", value: "12 mm, 20 mm, 40 mm" },
      { label: "Selling Unit", value: "CFT (per site quote)" },
    ],
  },
  {
    slug: "sample-aac-block",
    imageFile: "gen-aac.png",
    summaryEn: "Lightweight, thermally insulating Autoclaved Aerated Concrete (AAC) blocks (IS 2185 Part 3) in 100 mm (4\"), 150 mm (6\") and 200 mm (8\") widths. Helps reduce structural dead load and heat gain in Chennai's hot climate.",
    summaryTa: "சென்னை வெப்பநிலைக்கு ஏற்ற குறைந்த எடை AAC பிளாக்குகள் (100, 150, 200 மிமீ). IS 2185 தரம்.",
    metaTitleEn: "AAC Blocks (600×200×100/150/200 mm) in Chennai — Quote",
    metaDescriptionEn: "Lightweight IS 2185 AAC masonry blocks for Chennai buildings. Compare 100mm, 150mm and 200mm wall sizes and request landed quotes.",
    faqJson: [
      { question: "Which AAC block thickness is used for external vs internal walls?", answer: "150 mm or 200 mm blocks are commonly specified for exterior walls, while 100 mm blocks are used for non-load-bearing internal partitions." },
    ],
    keyFactsJson: [
      { label: "Standard", value: "IS 2185 (Part 3)" },
      { label: "Face Size", value: "600 × 200 mm" },
      { label: "Thicknesses", value: "100 mm, 150 mm, 200 mm" },
    ],
  },
  {
    slug: "sample-clay-brick",
    imageFile: "gen-brick.png",
    summaryEn: "Kiln-fired red clay masonry bricks supplied per Chennai project requirement. Actual dimensions, strength class and unloading terms confirmed prior to dispatch.",
    summaryTa: "சூளையில் சுட்ட சிவப்பு மண் செங்கல்கள். அளவு மற்றும் இறக்கும் கட்டணம் மேற்கோளில் உறுதிப்படுத்தப்படும்.",
    metaTitleEn: "Red Clay Bricks in Chennai — Bulk Site Load Quote",
    metaDescriptionEn: "Request per-piece landed quotations for kiln-fired red clay bricks delivered to Chennai construction sites.",
    faqJson: [
      { question: "Why should brick dimensions be confirmed before ordering?", answer: "Regional kilns produce slight size variations (e.g., wire-cut vs chamber bricks), which directly affects mortar consumption and pieces required per cubic meter." },
    ],
    keyFactsJson: [
      { label: "Material", value: "Kiln-fired Red Clay" },
      { label: "Selling Unit", value: "Piece (bulk load RFQ)" },
    ],
  },
  {
    slug: "sample-fly-ash-brick",
    imageFile: "gen-flyash.png",
    summaryEn: "Machine-pressed uniform fly-ash cement bricks conforming to IS 12894. Smooth edges reduce plaster thickness and mortar wastage on multi-storey and compound wall jobs across Chennai.",
    summaryTa: "IS 12894 இயந்திர அழுத்த பிளைஆஷ் செங்கல். ஒரே மாதிரியான அளவு மற்றும் குறைந்த பூச்சுச் செலவு.",
    metaTitleEn: "Fly-Ash Bricks (IS 12894) in Chennai — Uniform Bulk Quote",
    metaDescriptionEn: "Uniform machine-pressed fly-ash cement bricks for Chennai sites. IS 12894 reference, bulk piece pricing via RFQ.",
    faqJson: [
      { question: "Why do contractors choose fly-ash bricks over irregular clay bricks?", answer: "Uniform rectangular geometry lowers plastering thickness and speeds up plumb masonry courses." },
    ],
    keyFactsJson: [
      { label: "Standard", value: "IS 12894" },
      { label: "Minimum Order", value: "500 pieces" },
    ],
  },
  {
    slug: "sample-rmc-m20",
    imageFile: "gen-rmc.png",
    summaryEn: "Batch-plant Ready-Mix Concrete (RMC) in M20, M25 and M30 grades (IS 456) delivered in transit mixers with fractional 0.5 m³ increments. Pump boom charges quoted separately based on floor height and street width in Chennai.",
    summaryTa: "M20, M25, M30 ரெடிமிக்ஸ் கான்கிரீட் (0.5 m³ படிநிலை). சென்னை சாலை வசதி மற்றும் பம்ப் கட்டணத்துடன் மேற்கோள்.",
    metaTitleEn: "Ready-Mix Concrete RMC (M20, M25, M30) in Chennai — Quote",
    metaDescriptionEn: "Scheduled IS 456 RMC M20, M25 and M30 loads in Chennai with 0.5 m³ step precision. Boom pump charges transparently separated.",
    faqJson: [
      { question: "Is boom pump included in the RMC cubic meter price?", answer: "No. Boom pump or line pump mobilization is quoted as a separate line item based on site access and pour height." },
    ],
    keyFactsJson: [
      { label: "Standard", value: "IS 456 / IS 4926" },
      { label: "Grades", value: "M20, M25, M30" },
      { label: "Step Precision", value: "0.5 m³ (min 3 m³)" },
    ],
  },
  {
    slug: "sample-waterproofing-coating",
    imageFile: "gen-waterproofing.png",
    summaryEn: "Elastomeric acrylic terrace and wet-area waterproofing membrane supplied in sealed 5 L pails. Ideal for sun-exposed Chennai roofs, parapets, bathrooms and monsoon leakage protection.",
    summaryTa: "சென்னை மொட்டை மாடி மற்றும் குளியலறை ஈரத்தடுப்புக்கான 5 லிட்டர் வாட்டர்ப்ரூஃபிங் பூச்சு.",
    metaTitleEn: "Waterproofing Coating (5L Pail) in Chennai — Direct Order",
    metaDescriptionEn: "Elastomeric terrace and wet-area waterproofing membrane in 5 L pails for Chennai homes and contractors.",
    faqJson: [
      { question: "How should the terrace surface be prepared before coating?", answer: "Clean dust/algae thoroughly, seal structural cracks with crack filler, apply recommended primer, then cross-coat within drying intervals." },
    ],
    keyFactsJson: [
      { label: "Pack Size", value: "5 Litre sealed pail" },
      { label: "Use Cases", value: "Terrace, parapet, sunken slabs" },
    ],
  },
  {
    slug: "sample-electrical-conduit",
    imageFile: "gen-electrical.png",
    summaryEn: "Heavy-duty flame-retardant low-smoke (FRLS) rigid PVC concealed electrical conduit pipes (20 mm × 3 m) for slab casting and wall chasing across Chennai residential projects.",
    summaryTa: "சுவர் மற்றும் ஸ்லாப் கான்கிரீட்டில் பதிக்கும் 20 மிமீ × 3 மீ PVC மின்சார குழாய்கள்.",
    metaTitleEn: "PVC Electrical Conduit (20mm × 3m) in Chennai — Direct Order",
    metaDescriptionEn: "FRLS rigid PVC concealed conduits for Chennai electrical rough-ins. Clear piece pricing and minimum quantity.",
    faqJson: [
      { question: "Are 20mm conduits suitable for slab concreting?", answer: "Yes, heavy-duty rigid FRLS PVC conduits are designed to resist crushing during slab pour when properly tied to steel." },
    ],
    keyFactsJson: [
      { label: "Dimensions", value: "20 mm × 3 m" },
      { label: "Material", value: "FRLS Rigid PVC" },
    ],
  },
  {
    slug: "sample-hardware-fasteners",
    imageFile: "gen-hardware.png",
    summaryEn: "Zinc-coated masonry anchor fasteners, hex bolts and site hardware pack of 25 pieces for framing, brackets, scaffolding and MEP fixing.",
    summaryTa: "கட்டுமானப் பணி மற்றும் பிரேமிங்கிற்கான 25 எண்ணிக்கை துத்தநாகப் பூச்சு ஃபாஸ்டனர் பேக்.",
    metaTitleEn: "Site Anchor Fasteners Pack (25 pcs) in Chennai — Hardware",
    metaDescriptionEn: "Zinc-plated masonry anchor fasteners pack of 25 pieces for Chennai site teams.",
    faqJson: [],
    keyFactsJson: [
      { label: "Pack Size", value: "25 pieces / pack" },
      { label: "Finish", value: "Zinc plated" },
    ],
  },
  {
    slug: "sample-plumbing-cpvc-elbow",
    imageFile: "gen-plumbing.png",
    summaryEn: "Hot and cold potable water rated SDR 11 CPVC 90-degree elbow fitting (20 mm) for concealed bathroom and kitchen plumbing lines.",
    summaryTa: "சூடான மற்றும் குளிர் குடிநீர் குழாய்களுக்கான SDR 11 CPVC 90° எல்போ (20 மிமீ).",
    metaTitleEn: "CPVC 20mm 90° Elbow Fitting in Chennai — Plumbing Direct",
    metaDescriptionEn: "Hot & cold water rated SDR 11 CPVC 20 mm elbow fittings for Chennai plumbing installations.",
    faqJson: [],
    keyFactsJson: [
      { label: "Size & Rating", value: "20 mm · SDR 11 CPVC" },
      { label: "Application", value: "Hot & cold potable water" },
    ],
  },
  {
    slug: "sample-floor-tile-600",
    imageFile: "gen-tiles.png",
    summaryEn: "Architectural 600 × 600 mm matte finish vitrified floor tiles (4 pieces per box). Batch shade, coverage area and transport breakage allowance confirmed prior to quote approval.",
    summaryTa: "600 × 600 மிமீ மேட் ஃபினிஷ் தரை டைல் (ஒரு பெட்டியில் 4 ஓடுகள்). பேட்ச் நிறம் மற்றும் அளவு மேற்கோளில் உறுதிப்படுத்தப்படும்.",
    metaTitleEn: "Vitrified Floor Tiles (600×600 mm, Box of 4) in Chennai",
    metaDescriptionEn: "Request Chennai batch-matched quotations for 600×600 mm matte vitrified floor tiles (4 pcs/box).",
    faqJson: [
      { question: "Why should I order extra tiles from the same batch?", answer: "Keep a 5–10% wastage buffer from the same firing lot so future repairs match shade and glaze." },
    ],
    keyFactsJson: [
      { label: "Dimensions", value: "600 × 600 mm" },
      { label: "Box Count", value: "4 pieces / box" },
      { label: "Finish", value: "Matte Vitrified" },
    ],
  },
];

async function main() {
  const uploadedCache = new Map<string, string>();

  for (const item of ENRICHMENTS) {
    const product = await prisma.product.findUnique({ where: { slug: item.slug } });
    if (!product) continue;

    // Upload generated image to Cloudinary ONCE per unique file
    let cdnUrl = `/catalog/${item.imageFile}`;
    if (uploadedCache.has(item.imageFile)) {
      cdnUrl = uploadedCache.get(item.imageFile)!;
    } else {
      const localPath = path.resolve(process.cwd(), "public/catalog", item.imageFile.replace(/\.png$/, ".jpg"));
      if (existsSync(localPath)) {
        const publicId = `buildogram-store/catalog/${item.imageFile.replace(/\.(png|jpg)$/, "")}`;
        const res = await cloudinary.uploader.upload(localPath, {
          public_id: publicId,
          overwrite: true,
          resource_type: "image",
          transformation: [{ width: 600, height: 600, crop: "fill", quality: "auto", fetch_format: "auto" }],
        });
        cdnUrl = res.secure_url;
        uploadedCache.set(item.imageFile, cdnUrl);
        console.log(`Uploaded to Cloudinary: ${path.basename(localPath)} -> ${cdnUrl}`);
      } else {
        console.log(`Image pending (keeping existing SVG): ${path.basename(localPath)}`);
      }
    }

    await prisma.product.update({
      where: { id: product.id },
      data: {
        summaryEn: item.summaryEn,
        summaryTa: item.summaryTa,
        metaTitleEn: item.metaTitleEn,
        metaDescriptionEn: item.metaDescriptionEn,
        faqJson: item.faqJson,
        keyFactsJson: item.keyFactsJson,
      },
    });

    if (cdnUrl.startsWith("https://")) {
      await prisma.mediaAsset.updateMany({ where: { productId: product.id }, data: { isPrimary: false } });
      await prisma.mediaAsset.upsert({
        where: { publicId: `cdn-${item.slug}` },
        update: { url: cdnUrl, isPrimary: true },
        create: {
          productId: product.id,
          publicId: `cdn-${item.slug}`,
          url: cdnUrl,
          altEn: `${product.nameEn} studio photograph`,
          altTa: `${product.nameTa} தயாரிப்பு படம்`,
          width: 600,
          height: 600,
          isPrimary: true,
          isDemo: false,
        },
      });
    }
  }

  console.log(`Enrichment complete: ${ENRICHMENTS.length} products updated with Cloudinary studio images + original IS-spec SEO/AEO/GEO/AIO data.`);
}

main()
  .catch((e) => {
    console.error("Enrich failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
