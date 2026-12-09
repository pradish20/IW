import type { EventCycle, SponsorshipPackage } from '../types/database';

export const VERIFIED_EVENT_INFO = {
  brandName: 'IW Industry World',
  organizationName: 'Industry World',
  tagline: 'Connecting Talent with Industry Opportunities',
  intro:
    'Industry World is a professional recruitment event that brings together job seekers, employers, industries and recruitment partners.',
  fairOverview:
    'The Mega Job Fair is a single-venue platform where candidates meet companies, attend direct interviews and explore career opportunities across multiple industry sectors.',
  objectives: [
    'Connect industries with skilled talent',
    'Create employment opportunities',
    'Support freshers and experienced professionals',
    'Offer career guidance and industry exposure',
  ],
  vision:
    'To build an inclusive, educated, healthy and empowered society where every individual enjoys equal opportunities, dignity, justice and a better quality of life.',
  mission:
    'To transform communities through meaningful social activities, humanitarian services, education, healthcare, environmental protection, women empowerment, youth development and support for underprivileged people.',
  event2027: {
    title: 'Mega Job Fair 2027',
    dateLabel: '3 January 2027 (Sunday)',
    timeLabel: '9:00 AM to 5:00 PM',
    venueName: 'Hotel Hills, Hosur',
    address: 'Hotel Hills, Hosur, Tamil Nadu',
    candidateEntry: 'Free Entry',
  },
  verifiedScaleStats: [
    { label: 'Participating Companies', value: '100' },
    { label: 'Total Job Vacancies', value: '10,000' },
    { label: 'Industry Sectors', value: '36' },
    { label: 'Expected Participants', value: '10,000' },
    { label: 'Recruitment Partners', value: '25' },
    { label: 'Career Opportunities', value: '20' },
  ],
  contact: {
    email: 'iw@industryworld.in',
    phonePrimary: '+91 94881 35486',
    phoneSecondary: '+91 99444 55000',
    location: 'Hotel Hills, Hosur, Tamil Nadu',
  },
} as const;

export const DEFAULT_EVENT_CYCLES: EventCycle[] = [
  {
    id: 'default-cycle-2027',
    year: 2027,
    title: 'Industry World Mega Job Fair 2027',
    location: 'Hotel Hills, Hosur, Tamil Nadu',
    event_dates: '3 January 2027 (Sunday) · 9:00 AM to 5:00 PM',
    submission_deadline: null,
    is_active: true,
    description:
      'The Mega Job Fair is a single-venue platform where candidates meet companies, attend direct interviews and explore career opportunities across multiple industry sectors.',
    created_at: '2026-01-01T00:00:00Z',
  },
];

export const DEFAULT_SPONSORSHIP_PACKAGES: SponsorshipPackage[] = [
  {
    id: 'default-pkg-title',
    slug: 'title-sponsor',
    name: 'Title Sponsor',
    tier_order: 1,
    suggested_amount: 0,
    currency: 'INR',
    summary:
      'Top-tier event title sponsorship tier as listed on Industry World. Specific funding commitments and deliverables are configured by the administrator.',
    benefits: [],
    booth_specs: null,
    is_active: true,
    updated_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'default-pkg-cosponsor',
    slug: 'co-sponsor',
    name: 'Co-Sponsor',
    tier_order: 2,
    suggested_amount: 0,
    currency: 'INR',
    summary:
      'Event co-sponsorship tier supporting recruitment operations and event visibility. Deliverables are managed by the administrator.',
    benefits: [],
    booth_specs: null,
    is_active: true,
    updated_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'default-pkg-platinum',
    slug: 'platinum-sponsor',
    name: 'Platinum Sponsor',
    tier_order: 3,
    suggested_amount: 0,
    currency: 'INR',
    summary:
      'Platinum sponsorship tier for major hiring employers and industry groups. Specific terms are confirmed with the organizer.',
    benefits: [],
    booth_specs: null,
    is_active: true,
    updated_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'default-pkg-diamond',
    slug: 'diamond-sponsor',
    name: 'Diamond Sponsor',
    tier_order: 4,
    suggested_amount: 0,
    currency: 'INR',
    summary:
      'Diamond sponsorship tier for participating organizations. Specific deliverables are configured by the administrator.',
    benefits: [],
    booth_specs: null,
    is_active: true,
    updated_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'default-pkg-gold',
    slug: 'gold-sponsor',
    name: 'Gold Sponsor',
    tier_order: 5,
    suggested_amount: 0,
    currency: 'INR',
    summary:
      'Gold sponsorship tier supporting participating employers and candidate outreach.',
    benefits: [],
    booth_specs: null,
    is_active: true,
    updated_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'default-pkg-silver',
    slug: 'silver-sponsor',
    name: 'Silver Sponsor',
    tier_order: 6,
    suggested_amount: 0,
    currency: 'INR',
    summary:
      'Silver sponsorship tier for employers and partner organizations participating in the recruitment event.',
    benefits: [],
    booth_specs: null,
    is_active: true,
    updated_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'default-pkg-associate',
    slug: 'associate-sponsor',
    name: 'Associate Sponsor',
    tier_order: 7,
    suggested_amount: 0,
    currency: 'INR',
    summary:
      'Associate sponsorship and partner contribution tier (Corporate, Industry, Recruitment, Education, or Digital Partner).',
    benefits: [],
    booth_specs: null,
    is_active: true,
    updated_at: '2026-01-01T00:00:00Z',
  },
];

export const INDUSTRY_OPTIONS = [
  'Manufacturing & Engineering',
  'Automotive & Industrial Components',
  'Information Technology & Software',
  'Electrical, Electronics & Automation',
  'Energy, Utilities & Infrastructure',
  'Construction & Real Estate',
  'Banking, Finance & Insurance',
  'Healthcare & Pharmaceuticals',
  'Education & Skill Development',
  'Logistics, Supply Chain & Retail',
  'Human Resources & Recruitment Partner',
  'Other Industry Sector',
];

export const COMPANY_SIZE_OPTIONS = [
  '1–49 employees',
  '50–249 employees',
  '250–999 employees',
  '1,000–4,999 employees',
  '5,000+ employees',
];
