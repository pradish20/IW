import { useEffect, useState } from 'react';
import { ArrowRight, Calendar, Check, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ResilientImage } from '../components/ResilientImage';
import { formatCurrency, formatDate } from '../components/StatusLabels';
import { useAuth } from '../context/AuthContext';
import { DEFAULT_EVENT_CYCLES, DEFAULT_SPONSORSHIP_PACKAGES } from '../data/defaultCatalog';
import { fetchEventCycles, fetchPublicPackages } from '../services/iwService';
import type { EventCycle, SponsorshipPackage } from '../types/database';

export function SponsorshipsPage() {
  const { user, company } = useAuth();
  const [packages, setPackages] = useState<SponsorshipPackage[]>(DEFAULT_SPONSORSHIP_PACKAGES);
  const [cycles, setCycles] = useState<EventCycle[]>(DEFAULT_EVENT_CYCLES);
  const [loading, setLoading] = useState(true);
  const [fromDb, setFromDb] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([fetchPublicPackages(), fetchEventCycles(true)])
      .then(([pkgRes, cycleRes]) => {
        if (!active) return;
        setPackages(pkgRes.packages);
        setCycles(cycleRes.cycles);
        setFromDb(pkgRes.fromDatabase);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const getCtaPath = (pkgSlug: string) => {
    if (!user) return `/signup?next=/submit-sponsorship&package=${encodeURIComponent(pkgSlug)}`;
    if (company?.verification_status === 'verified') {
      return `/submit-sponsorship?package=${encodeURIComponent(pkgSlug)}`;
    }
    return '/dashboard';
  };

  return (
    <div className="bg-[#f4f7fb] min-h-screen">
      {/* Header Banner */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
              <p className="text-xs font-semibold text-[#1565d8]">
                Sponsorship Tiers &amp; Event Cycles · {fromDb ? 'Live Administrator Catalog' : 'Standard Tiers'}
              </p>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#12255f] text-balance">
                Sponsorship tiers for Industry World partner organizations
              </h1>
              <p className="text-base text-[#5b6b82] leading-relaxed">
                Select a sponsorship tier below once your company profile is verified. Package
                amounts, booth details, and deliverables are configured by Industry World
                administrators. No online card payment is processed on this site.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to={user ? '/submit-sponsorship' : '/signup'}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#e8242a] hover:bg-[#c41a20] rounded-md transition-colors whitespace-nowrap"
                >
                  <span>{user ? 'Submit Funding Commitment' : 'Register Company First'}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-64 sm:h-80 lg:h-full rounded-xl overflow-hidden border border-slate-200 bg-[#12255f]">
                <ResilientImage
                  src="/src/assets/images/sponsorship_pavilion_1796828736064.jpg"
                  alt="Industry World partner exhibition and recruitment pavilion"
                  fallbackTitle="IW Industry World Sponsorship Pavilion"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Active Event Cycles */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-[#12255f]">Open Event Cycles</h2>
          <p className="text-sm text-[#5b6b82] mt-1">
            Verified companies can submit sponsorship commitments for any active event cycle.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {cycles.map((cycle) => (
            <div
              key={cycle.id}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-3"
            >
              <div className="flex items-center justify-between gap-4">
                <span className="font-mono text-sm font-semibold text-[#1565d8] tabular-nums">
                  {cycle.year} Event Cycle
                </span>
                {cycle.submission_deadline && (
                  <span className="text-xs text-[#5b6b82] tabular-nums">
                    Submission deadline: {formatDate(cycle.submission_deadline)}
                  </span>
                )}
              </div>
              <h3 className="text-lg font-bold text-[#12255f]">{cycle.title}</h3>
              <div className="flex flex-wrap items-center gap-4 text-xs text-[#5b6b82]">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#1565d8]" aria-hidden="true" />
                  {cycle.event_dates}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#e8242a]" aria-hidden="true" />
                  {cycle.location}
                </span>
              </div>
              {cycle.description && (
                <p className="text-sm text-[#5b6b82] leading-relaxed">{cycle.description}</p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Sponsorship Package Tiers */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-[#12255f]">Sponsorship Tiers</h2>
          <p className="text-sm text-[#5b6b82] mt-1">
            Tiers align with Industry World sponsor categories and can be customized by
            administrators. Where an amount is not preset, companies specify their proposed funding
            commitment directly on the submission form.
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="bg-white border border-slate-200 rounded-xl p-8 space-y-4 animate-pulse"
              >
                <div className="h-5 bg-slate-200 rounded w-1/2" />
                <div className="h-6 bg-slate-100 rounded w-1/3" />
                <div className="h-14 bg-slate-100 rounded w-full" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {packages.map((pkg) => (
              <div
                key={pkg.id}
                className="bg-white border border-slate-200 rounded-xl p-7 flex flex-col justify-between space-y-6"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-mono text-[#5b6b82] tabular-nums">
                        Tier 0{pkg.tier_order}
                      </p>
                      <h3 className="text-xl font-bold text-[#12255f] mt-1">{pkg.name}</h3>
                    </div>
                    <div className="text-right shrink-0">
                      {pkg.suggested_amount > 0 ? (
                        <>
                          <p className="text-xl font-bold text-[#12255f] font-mono tabular-nums">
                            {formatCurrency(pkg.suggested_amount, pkg.currency)}
                          </p>
                          <p className="text-xs text-[#5b6b82]">Configured commitment</p>
                        </>
                      ) : (
                        <p className="text-xs font-medium text-[#1565d8]">
                          Custom commitment / Admin-configured
                        </p>
                      )}
                    </div>
                  </div>

                  <p className="text-sm text-[#5b6b82] leading-relaxed">{pkg.summary}</p>

                  {pkg.booth_specs && (
                    <p className="text-xs font-medium text-[#1b2a41] py-2 border-y border-slate-100">
                      {pkg.booth_specs}
                    </p>
                  )}

                  {pkg.benefits.length > 0 && (
                    <ul className="space-y-2 text-sm text-[#1b2a41]">
                      {pkg.benefits.map((benefit, index) => (
                        <li key={index} className="flex items-start gap-2.5">
                          <Check
                            className="w-4 h-4 text-[#1565d8] shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>{benefit}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                  <span className="text-xs text-[#5b6b82]">
                    Requires verified company profile
                  </span>
                  <Link
                    to={getCtaPath(pkg.slug)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#12255f] hover:bg-[#e8242a] rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Select Tier</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
