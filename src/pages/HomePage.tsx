import { ArrowRight, Building2, Calendar, Check, FileCheck, MapPin, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ResilientImage } from '../components/ResilientImage';
import { useAuth } from '../context/AuthContext';
import { VERIFIED_EVENT_INFO } from '../data/defaultCatalog';

export function HomePage() {
  const { user } = useAuth();

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <p className="text-xs font-semibold text-[#1565d8] tracking-wide">
                {VERIFIED_EVENT_INFO.event2027.title} · {VERIFIED_EVENT_INFO.event2027.dateLabel} ·{' '}
                {VERIFIED_EVENT_INFO.event2027.venueName}
              </p>

              <h1
                className="font-bold tracking-tight text-[#12255f] text-balance leading-[1.12]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.35rem)' }}
              >
                {VERIFIED_EVENT_INFO.tagline}
              </h1>

              <p className="text-base sm:text-lg text-[#5b6b82] leading-relaxed max-w-xl">
                {VERIFIED_EVENT_INFO.intro} Register and verify your company profile once, then
                submit sponsorship commitments across future event cycles without re-entering
                corporate details.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  to={user ? '/dashboard' : '/signup'}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#e8242a] hover:bg-[#c41a20] rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <span>
                    {user ? 'Go to Company Portal' : 'Register Your Company'}
                  </span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>

                <Link
                  to="/sponsorships"
                  className="inline-flex items-center justify-center px-5 py-3 text-sm font-semibold text-[#12255f] border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  Sponsorship Tiers
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-72 sm:h-96 lg:h-full min-h-[360px] rounded-xl overflow-hidden border border-slate-200 bg-[#12255f]">
                <ResilientImage
                  src="/src/assets/images/hero_industry_expo_1796828734924.jpg"
                  alt="Employers and job seekers meeting at IW Industry World recruitment summit"
                  fallbackTitle="IW Industry World Mega Job Fair 2027"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Verified Event Scale Strip (Directly from industryworld.in) */}
          <div className="mt-12 pt-10 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
            {VERIFIED_EVENT_INFO.verifiedScaleStats.map((stat) => (
              <div key={stat.label}>
                <p className="text-2xl sm:text-3xl font-bold text-[#12255f] font-mono tabular-nums">
                  {stat.value}
                </p>
                <p className="text-xs sm:text-sm text-[#5b6b82] mt-1">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Dual Value Section: Employers & Job Seekers */}
      <section className="py-16 lg:py-20 bg-[#f4f7fb] border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div className="max-w-2xl">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#12255f] text-balance">
                A single-venue recruitment platform for industry and talent
              </h2>
              <p className="text-[#5b6b82] mt-3 leading-relaxed">
                {VERIFIED_EVENT_INFO.fairOverview}
              </p>
            </div>
            <Link
              to="/about"
              className="text-sm font-semibold text-[#1565d8] hover:text-[#12255f] whitespace-nowrap inline-flex items-center gap-1.5"
            >
              <span>Read About Industry World</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
              <div className="h-64 overflow-hidden bg-[#12255f]">
                <ResilientImage
                  src="/src/assets/images/sector_advanced_manufacturing_1796828734703.jpg"
                  alt="Employers and hiring specialists connecting with skilled candidates"
                  fallbackTitle="For Employers & Industry Sponsors"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-8 flex-1 flex flex-col justify-between space-y-6">
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#1565d8]">
                    <Building2 className="w-4 h-4" aria-hidden="true" />
                    <span>For Employers &amp; Industry Sponsors</span>
                  </div>
                  <h3 className="text-xl font-bold text-[#12255f]">
                    Connect directly with job seekers across 36 industry sectors
                  </h3>
                  <p className="text-sm text-[#5b6b82] leading-relaxed">
                    Participating organizations meet freshers, ITI, diploma, engineering graduates,
                    and experienced professionals in person while managing event sponsorship
                    commitments through one verified corporate profile.
                  </p>
                </div>

                <ul className="space-y-2.5 text-sm text-[#1b2a41] pt-2 border-t border-slate-100">
                  <li className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#1565d8] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>Register and verify your company profile once</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#1565d8] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>Reuse saved legal and contact details for future event cycles</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#1565d8] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>Track sponsorship approvals and historical commitments in one dashboard</span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
              <div className="h-64 overflow-hidden bg-[#12255f]">
                <ResilientImage
                  src="/src/assets/images/sector_talent_forum_1796828735706.jpg"
                  alt="Candidates attending career guidance and industry interviews"
                  fallbackTitle="For Job Seekers & Recruitment Partners"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-8 flex-1 flex flex-col justify-between space-y-6">
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#e8242a]">
                    <Users className="w-4 h-4" aria-hidden="true" />
                    <span>For Job Seekers &amp; Recruitment Partners</span>
                  </div>
                  <h3 className="text-xl font-bold text-[#12255f]">
                    Free walk-in interviews and direct employer access
                  </h3>
                  <p className="text-sm text-[#5b6b82] leading-relaxed">
                    Freshers, ITI, diploma, engineering graduates, and experienced candidates meet
                    verified employers face-to-face with {VERIFIED_EVENT_INFO.event2027.candidateEntry}.
                  </p>
                </div>

                <ul className="space-y-2.5 text-sm text-[#1b2a41] pt-2 border-t border-slate-100">
                  {VERIFIED_EVENT_INFO.objectives.map((objective) => (
                    <li key={objective} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[#e8242a] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{objective}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How One-Time Verification Works */}
      <section className="py-16 lg:py-20 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#12255f] text-balance">
                Verify your company once, sponsor across future cycles
              </h2>
              <p className="text-[#5b6b82] mt-3 leading-relaxed">
                Separating corporate verification from cycle-specific funding records keeps repeat
                sponsorship submissions fast and consistent.
              </p>
            </div>
            <Link
              to="/sponsorships"
              className="text-sm font-semibold text-[#1565d8] hover:text-[#12255f] whitespace-nowrap inline-flex items-center gap-1.5"
            >
              <span>View sponsorship tiers</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="border border-slate-200 rounded-xl p-7 bg-[#f4f7fb]/60 space-y-3">
              <p className="text-xs font-mono font-semibold text-[#1565d8]">
                01. Register &amp; Verify Email
              </p>
              <h3 className="text-lg font-bold text-[#12255f]">Submit company profile once</h3>
              <p className="text-sm text-[#5b6b82] leading-relaxed">
                Create one account per company, verify your email address, and submit legal name,
                contact details, industry, and applicable registration files for admin review.
              </p>
            </div>

            <div className="border border-slate-200 rounded-xl p-7 bg-[#f4f7fb]/60 space-y-3">
              <p className="text-xs font-mono font-semibold text-[#1565d8]">
                02. Administrator Approval
              </p>
              <h3 className="text-lg font-bold text-[#12255f]">Saved profile ready for reuse</h3>
              <p className="text-sm text-[#5b6b82] leading-relaxed">
                Once approved by an Industry World administrator, your saved corporate details are
                automatically reused for every subsequent sponsorship submission.
              </p>
            </div>

            <div className="border border-slate-200 rounded-xl p-7 bg-[#f4f7fb]/60 space-y-3">
              <p className="text-xs font-mono font-semibold text-[#1565d8]">
                03. Cycle Funding Records
              </p>
              <h3 className="text-lg font-bold text-[#12255f]">Submit new cycle commitments</h3>
              <p className="text-sm text-[#5b6b82] leading-relaxed">
                For each event cycle, enter only the event year, tier, funding amount, cash or
                in-kind type, and supporting notes. Request profile updates anytime while keeping
                submission history intact.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Verified Event Banner CTA */}
      <section className="py-16 bg-[#12255f] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-blue-200">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4" aria-hidden="true" />
                {VERIFIED_EVENT_INFO.event2027.dateLabel} · {VERIFIED_EVENT_INFO.event2027.timeLabel}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4" aria-hidden="true" />
                {VERIFIED_EVENT_INFO.event2027.address}
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-balance">
              Partner with {VERIFIED_EVENT_INFO.event2027.title}
            </h2>
            <p className="text-sm sm:text-base text-slate-200">
              Complete company verification to submit a sponsorship commitment or reach our
              secretariat for organizer guidance.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <Link
              to={user ? '/submit-sponsorship' : '/signup'}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold bg-[#e8242a] hover:bg-[#c41a20] text-white rounded-md transition-colors whitespace-nowrap"
            >
              <FileCheck className="w-4 h-4" aria-hidden="true" />
              <span>{user ? 'Submit Sponsorship Funding' : 'Create Company Account'}</span>
            </Link>
            <Link
              to="/contact"
              className="px-5 py-3 text-sm font-medium text-white border border-white/30 hover:border-white rounded-md transition-colors whitespace-nowrap"
            >
              Contact Organizer
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
