import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { VERIFIED_EVENT_INFO } from '../data/defaultCatalog';

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, signOut } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handlePrimaryAction = async () => {
    if (user) {
      await signOut();
      navigate('/');
      setMobileMenuOpen(false);
    } else {
      navigate('/auth');
      setMobileMenuOpen(false);
    }
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
      isActive
        ? 'text-[#12255f] border-[#e8242a]'
        : 'text-[#5b6b82] border-transparent hover:text-[#12255f] hover:border-slate-300'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f7fb] text-[#1b2a41]">
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Official Brand Logo */}
          <Link
            to="/"
            aria-label="IW Industry World Home"
            className="flex items-center shrink-0 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1565d8]"
          >
            <img
              src="/src/assets/images/iw_logo.webp"
              alt="IW Industry World"
              referrerPolicy="no-referrer"
              className="h-9 w-auto object-contain"
            />
          </Link>

          {/* Zone 2: 5 concise single-line navigation links */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/about" className={navLinkClass}>
              About
            </NavLink>
            <NavLink to="/sponsorships" className={navLinkClass}>
              Sponsorships
            </NavLink>
            <NavLink to="/dashboard" className={navLinkClass}>
              Company Portal
            </NavLink>
            <NavLink to="/contact" className={navLinkClass}>
              Contact
            </NavLink>
          </nav>

          {/* Zone 3: Single primary action + mobile menu toggle */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handlePrimaryAction}
              className="hidden md:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-[#12255f] hover:bg-[#e8242a] rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1565d8] cursor-pointer"
            >
              {user ? 'Sign Out' : 'Partner Sign In'}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle navigation menu"
              className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-md text-[#12255f] hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-[#1565d8]"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2"
          >
            {[
              { to: '/', label: 'Home' },
              { to: '/about', label: 'About' },
              { to: '/sponsorships', label: 'Sponsorships' },
              { to: '/dashboard', label: 'Company Portal' },
              { to: '/submit-sponsorship', label: 'Submit Funding' },
              { to: '/contact', label: 'Contact' },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2.5 text-sm font-medium text-[#1b2a41] hover:bg-slate-100 rounded-md"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={handlePrimaryAction}
                className="w-full px-4 py-2.5 text-sm font-semibold text-white bg-[#12255f] hover:bg-[#e8242a] rounded-md"
              >
                {user ? 'Sign Out' : 'Partner Sign In'}
              </button>
            </div>
          </nav>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-[#12255f] text-slate-200 border-t border-[#1565d8]/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-white/15">
            <div className="md:col-span-2 space-y-3">
              <div className="inline-block bg-white px-3 py-1.5 rounded">
                <img
                  src="/src/assets/images/iw_logo.webp"
                  alt="IW Industry World"
                  referrerPolicy="no-referrer"
                  className="h-7 w-auto object-contain"
                />
              </div>
              <p className="text-sm text-slate-300 max-w-md leading-relaxed">
                {VERIFIED_EVENT_INFO.intro}
              </p>
              <p className="text-xs text-slate-300">
                {VERIFIED_EVENT_INFO.event2027.title} · {VERIFIED_EVENT_INFO.event2027.dateLabel} ·{' '}
                {VERIFIED_EVENT_INFO.event2027.venueName}
              </p>
            </div>

            <div className="space-y-2.5 text-sm">
              <p className="font-semibold text-white">Event &amp; Portals</p>
              <ul className="space-y-2 text-slate-300">
                <li>
                  <Link to="/about" className="hover:text-white transition-colors">
                    About Industry World
                  </Link>
                </li>
                <li>
                  <Link to="/sponsorships" className="hover:text-white transition-colors">
                    Sponsorship Tiers
                  </Link>
                </li>
                <li>
                  <Link to="/dashboard" className="hover:text-white transition-colors">
                    Company Verification Portal
                  </Link>
                </li>
                <li>
                  <Link to="/submit-sponsorship" className="hover:text-white transition-colors">
                    Submit Cycle Funding
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5 text-sm">
              <p className="font-semibold text-white">Verified Contact</p>
              <ul className="space-y-2 text-slate-300">
                <li>
                  <Link to="/contact" className="hover:text-white transition-colors">
                    Contact Partnerships Desk
                  </Link>
                </li>
                <li>
                  <Link to="/setup-guide" className="hover:text-white transition-colors">
                    Supabase &amp; Migration Guide
                  </Link>
                </li>
                <li>{VERIFIED_EVENT_INFO.contact.email}</li>
                <li className="font-mono text-xs tabular-nums">
                  {VERIFIED_EVENT_INFO.contact.phonePrimary}
                </li>
                <li className="font-mono text-xs tabular-nums">
                  {VERIFIED_EVENT_INFO.contact.phoneSecondary}
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-300">
            <p>© {new Date().getFullYear()} Industry World. All rights reserved.</p>
            <p>{VERIFIED_EVENT_INFO.tagline}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
