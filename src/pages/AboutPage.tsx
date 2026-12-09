import { ArrowRight, Briefcase, Compass, Eye, GraduationCap, Layers, Target } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ResilientImage } from '../components/ResilientImage';
import { VERIFIED_EVENT_INFO } from '../data/defaultCatalog';

const OBJECTIVE_ICONS = [Layers, Briefcase, GraduationCap, Compass];

export function AboutPage() {
  return (
    <div className="bg-[#f4f7fb]">
      {/* Page Banner matching Industry World navy-to-blue gradient */}
      <section className="bg-gradient-to-br from-[#07123a] via-[#12255f] to-[#1565d8] text-white py-14 lg:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <p className="text-xs font-semibold tracking-wider uppercase text-blue-200">
            About Us
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-balance">
            About Industry World
          </h1>
          <p className="text-base sm:text-lg text-slate-200 max-w-3xl leading-relaxed">
            {VERIFIED_EVENT_INFO.intro}
          </p>
        </div>
      </section>

      {/* About the Job Fair & Event Objectives */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4">
              <h2 className="text-xl font-bold text-[#12255f]">About the Job Fair</h2>
              <p className="text-sm sm:text-base text-[#5b6b82] leading-relaxed">
                {VERIFIED_EVENT_INFO.fairOverview}
              </p>
            </div>

            <div className="space-y-4">
              <h2 className="text-xl font-bold text-[#12255f]">Event Objectives</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {VERIFIED_EVENT_INFO.objectives.map((objective, idx) => {
                  const Icon = OBJECTIVE_ICONS[idx % OBJECTIVE_ICONS.length];
                  return (
                    <div
                      key={objective}
                      className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3.5"
                    >
                      <span className="w-10 h-10 rounded-lg bg-[#eaf1ff] text-[#1565d8] flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </span>
                      <p className="text-sm font-semibold text-[#12255f] leading-snug">
                        {objective}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-4">
            <div className="rounded-xl overflow-hidden border border-slate-200 bg-white">
              <ResilientImage
                src="/src/assets/images/sector_talent_forum_1796828735706.jpg"
                alt="Employers and job seekers connecting during the Industry World recruitment event"
                fallbackTitle="Industry World Mega Job Fair"
                className="w-full h-80 object-cover"
              />
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#e8242a]">
                  Verified Upcoming Event
                </p>
                <p className="text-lg font-bold text-[#12255f] mt-0.5">
                  {VERIFIED_EVENT_INFO.event2027.title}
                </p>
                <p className="text-sm text-[#5b6b82] mt-1">
                  {VERIFIED_EVENT_INFO.event2027.dateLabel} · {VERIFIED_EVENT_INFO.event2027.timeLabel}
                </p>
                <p className="text-sm text-[#5b6b82]">
                  {VERIFIED_EVENT_INFO.event2027.address} · {VERIFIED_EVENT_INFO.event2027.candidateEntry}
                </p>
              </div>
              <Link
                to="/sponsorships"
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#e8242a] hover:bg-[#c41a20] rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <span>Sponsorship Tiers</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>

        {/* Verified Scale Strip */}
        <div className="mt-12 rounded-xl bg-gradient-to-r from-[#0b1a4a] via-[#12255f] to-[#1565d8] text-white grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-white/15">
          {VERIFIED_EVENT_INFO.verifiedScaleStats.map((stat) => (
            <div key={stat.label} className="p-6 text-center space-y-1">
              <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-white">
                {stat.value}
              </p>
              <p className="text-xs text-blue-100">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Vision & Mission */}
        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 border-t-4 border-t-[#1565d8] rounded-xl p-7 space-y-3">
            <span className="w-11 h-11 rounded-xl bg-[#eaf1ff] text-[#1565d8] inline-flex items-center justify-center">
              <Eye className="w-5 h-5" aria-hidden="true" />
            </span>
            <h2 className="text-xl font-bold text-[#12255f]">Vision</h2>
            <p className="text-sm sm:text-base text-[#5b6b82] leading-relaxed">
              {VERIFIED_EVENT_INFO.vision}
            </p>
          </div>

          <div className="bg-white border border-slate-200 border-t-4 border-t-[#e8242a] rounded-xl p-7 space-y-3">
            <span className="w-11 h-11 rounded-xl bg-[#ffecec] text-[#e8242a] inline-flex items-center justify-center">
              <Target className="w-5 h-5" aria-hidden="true" />
            </span>
            <h2 className="text-xl font-bold text-[#12255f]">Mission</h2>
            <p className="text-sm sm:text-base text-[#5b6b82] leading-relaxed">
              {VERIFIED_EVENT_INFO.mission}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
