/**
 * All public-website copy and sample data in one place.
 * PREVIEW ONLY: properties, testimonial and contact details are placeholders.
 * From Milestone 3 the property list comes from the database instead.
 */

export const site = {
  name: "PlaceKeeper",
  tagline: "Holiday-home management across Aotearoa",
  description:
    "PlaceKeeper manages holiday homes in Taupō and Auckland, including Waiheke Island. Local care, clear monthly statements and more nights booked.",
  // PLACEHOLDER contact details until the domain and phone number are set up.
  contact: {
    email: "hello@placekeeper.co.nz",
    phone: "021 000 0000",
    phoneHref: "tel:+64210000000",
    hours: "Monday to Friday, 8.30am – 5.30pm. Urgent guest issues answered 7 days.",
  },
} as const;

export const nav = [
  { href: "/services", label: "Services" },
  { href: "/properties", label: "Our properties" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
] as const;

export type Tone = "lake" | "sand" | "vine" | "surf" | "alpine";

export const regions = [
  {
    name: "Taupō",
    blurb: "Lakefront homes and family baches from Acacia Bay to Kinloch.",
    tone: "lake",
  },
  {
    name: "Auckland",
    blurb: "City apartments, beach houses and Waiheke Island cottages a ferry ride from the CBD.",
    tone: "vine",
  },
] as const satisfies readonly { name: string; blurb: string; tone: Tone }[];

export type RegionName = (typeof regions)[number]["name"];

export type SampleProperty = {
  slug: string;
  name: string;
  location: string;
  region: RegionName;
  summary: string;
  sleeps: number;
  bedrooms: number;
  bathrooms: number;
  highlights: string[];
  photoCaption: string;
  tone: Tone;
  // Text links only. Real listing URLs are added per property in Milestone 3.
  airbnbUrl: string;
  bookabachUrl: string;
  featured: boolean;
};

export const properties: SampleProperty[] = [
  {
    slug: "acacia-bay-lakefront",
    name: "Acacia Bay Lakefront",
    location: "Acacia Bay, Taupō",
    region: "Taupō",
    summary:
      "A sunny four-bedroom home with its own path to the lake, a big deck and views across to the mountains.",
    sleeps: 8,
    bedrooms: 4,
    bathrooms: 2,
    highlights: ["Lake access", "Spa pool", "Boat parking"],
    photoCaption: "Photo: lakefront deck, Taupō",
    tone: "lake",
    airbnbUrl: "https://www.airbnb.co.nz",
    bookabachUrl: "https://www.bookabach.co.nz",
    featured: true,
  },
  {
    slug: "onetangi-vineyard-cottage",
    name: "Onetangi Vineyard Cottage",
    location: "Onetangi, Waiheke Island",
    region: "Auckland",
    summary:
      "A restored two-bedroom cottage among the vines, a ten-minute walk to Onetangi Beach and two wineries.",
    sleeps: 4,
    bedrooms: 2,
    bathrooms: 1,
    highlights: ["Walk to the beach", "Outdoor bath", "Fast wifi"],
    photoCaption: "Photo: cottage among the vines, Waiheke",
    tone: "vine",
    airbnbUrl: "https://www.airbnb.co.nz",
    bookabachUrl: "https://www.bookabach.co.nz",
    featured: true,
  },
  {
    slug: "kinloch-family-bach",
    name: "Kinloch Family Bach",
    location: "Kinloch, Taupō",
    region: "Taupō",
    summary:
      "A classic three-bedroom bach a short stroll from the Kinloch marina and beach, with a big lawn for the kids.",
    sleeps: 6,
    bedrooms: 3,
    bathrooms: 1,
    highlights: ["Walk to the lake", "Outdoor shower", "Pet friendly"],
    photoCaption: "Photo: bach and lawn, Kinloch",
    tone: "sand",
    airbnbUrl: "https://www.airbnb.co.nz",
    bookabachUrl: "https://www.bookabach.co.nz",
    featured: true,
  },
  {
    slug: "takapuna-beach-apartment",
    name: "Takapuna Beach Apartment",
    location: "Takapuna, Auckland",
    region: "Auckland",
    summary:
      "A modern two-bedroom apartment across the road from Takapuna Beach, with a sunny balcony and secure parking.",
    sleeps: 4,
    bedrooms: 2,
    bathrooms: 2,
    highlights: ["Ocean views", "Lift access", "Secure parking"],
    photoCaption: "Photo: balcony view of Takapuna Beach and Rangitoto",
    tone: "surf",
    airbnbUrl: "https://www.airbnb.co.nz",
    bookabachUrl: "https://www.bookabach.co.nz",
    featured: false,
  },
];

export const howItWorks = [
  {
    title: "Free rental appraisal",
    body: "Tell us about your place. We'll visit, look at comparable listings and give you a realistic estimate of nights and income.",
  },
  {
    title: "We get it guest-ready",
    body: "Professional photos, listings on Airbnb and Bookabach, smart pricing, cleaning and linen, all set up for you.",
  },
  {
    title: "You get clear statements",
    body: "Log in any time to see bookings. Each month you get a plain-English statement showing every dollar and GST amount.",
  },
] as const;

export const shortTermServices = [
  {
    title: "Listings and pricing",
    body: "We write and photograph your listing, publish it on Airbnb and Bookabach, and adjust prices for school holidays, events and the seasons.",
  },
  {
    title: "Guest communication",
    body: "We answer enquiries, send check-in details and look after guests during their stay, seven days a week.",
  },
  {
    title: "Cleaning and linen",
    body: "Hotel-standard cleans between every stay, fresh linen and towels, and restocked basics, all checked against a photo checklist.",
  },
  {
    title: "Maintenance",
    body: "Local tradespeople for the small jobs, and your approval before anything over an agreed amount.",
  },
  {
    title: "Owner portal and statements",
    body: "See your calendar and earnings online. Each month you get a PDF statement covering bookings, fees, cleaning and your payout.",
  },
  {
    title: "GST handled properly",
    body: "Since April 2024 short-stay accommodation has its own GST rules. We act as your listing intermediary and show GST and any flat-rate credit clearly on every statement.",
  },
] as const;

export const values = [
  {
    title: "Local",
    body: "We live in the regions we manage. When something needs a look, someone nearby can get there.",
  },
  {
    title: "Transparent",
    body: "No hidden charges. Every booking, fee and GST amount is on your statement, and you can check it online.",
  },
  {
    title: "Owner-first",
    body: "It's your home. You choose when you use it, and we look after it as if it were our own.",
  },
] as const;

// SAMPLE testimonial for the preview. Replace with a real one (with permission) before launch.
export const testimonial = {
  quote:
    "We used to juggle cleaners and guest messages ourselves. Now the bach pays its own way and we still get our summer week.",
  name: "Sample quote",
  detail: "Taupō bach owner",
};

export const appraisalUses = [
  { value: "family-holiday-home", label: "Family holiday home, not yet rented" },
  { value: "already-listed", label: "Already listed on Airbnb or Bookabach" },
  { value: "long-term-rental", label: "Currently a long-term rental" },
  { value: "new-purchase", label: "New purchase or about to buy" },
] as const;

// PLACEHOLDER promises shown under the home hero. Confirm each one before launch.
export const promises = [
  "Live in 7 days",
  "Statements by the 5th",
  "No lock-in contract",
  "GST done properly",
] as const;

// Service levels on the home page. PLACEHOLDER fees until pricing is decided.
export const serviceTiers = [
  {
    name: "Full care",
    summary: "We run everything. You enjoy the place and the income.",
    fee: "[YOUR FEE]%",
    featured: true,
    includes: [
      "Listings, pricing and guest messages, 7 days",
      "Cleans, linen and restocks between every stay",
      "Maintenance, with your OK over an agreed amount",
      "Owner portal and monthly PDF statements",
    ],
  },
  {
    name: "Listing & pricing",
    summary: "For hands-on owners who keep their own cleaner.",
    fee: "[YOUR FEE]%",
    featured: false,
    includes: [
      "Listings on Airbnb and Bookabach",
      "Pricing for school holidays, events and seasons",
      "Owner portal and monthly statements",
    ],
  },
] as const;

// "Why us" comparison table on the home page.
export const comparison = {
  columns: ["PlaceKeeper", "Big agency", "Do it yourself"],
  rows: [
    { label: "A local who answers the phone", values: ["Yes", "Sometimes", "That's you"] },
    { label: "Plain-English monthly statement", values: ["Yes", "Varies", "Spreadsheets"] },
    { label: "GST handled as listing intermediary", values: ["Yes", "Usually", "Your job"] },
    { label: "Your own weeks, booked any time", values: ["Yes", "Limits apply", "Yes"] },
    { label: "No lock-in contract", values: ["Yes", "Often 12 months", "Yes"] },
  ],
} as const;
