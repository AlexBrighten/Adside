import React from 'react';
import { ALEX_CALL_MAILTO } from '@/lib/contact';
import { PitchModalTrigger } from './PitchModalTrigger';

const ADSIDE_FLAG_PATH =
  'M58.9099 4.83354C64.5947 4.83358 69.2033 9.16166 69.2033 14.5006V21.5834L106.634 31.2001C112.118 32.609 115.346 37.9258 113.847 43.0755L93.9943 111.226C92.4941 116.376 86.8327 119.409 81.3496 118.001L34.4563 105.952C29.2377 104.611 26.0608 99.7305 27.0596 94.8229H58.9099C64.5947 94.8229 69.2032 90.4944 69.2033 85.1558V21.5857L59.7308 19.1524C54.2474 17.7436 48.5861 20.7763 47.086 25.926L27.2338 94.0769C27.1615 94.3258 27.101 94.574 27.0504 94.8229H10.2934C4.60852 94.8229 0 90.4944 0 85.1558V14.5006C3.8437e-06 9.16166 4.60853 4.83354 10.2934 4.83354H58.9099Z';

interface AdsideFlagMarkProps {
  size?: number;
  className?: string;
}

/** Authentic overlapping-card Adside Flag Mark from adside.ai. */
export function AdsideFlagMark({ size = 20, className }: AdsideFlagMarkProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 4.833 115.346 114.576"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path fill="currentColor" d={ADSIDE_FLAG_PATH} />
    </svg>
  );
}

interface AdsideSquircleProps {
  size?: number;
  className?: string;
}

/** Electric Blue (#0144F5) squircle app icon matching adside.ai. */
export function AdsideSquircle({ size = 38, className }: AdsideSquircleProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect width="100" height="100" rx="22" fill="#0144F5" />
      <g transform="translate(20.6 18.3) scale(0.51)">
        <path fill="#FFFFFF" d={ADSIDE_FLAG_PATH} />
      </g>
    </svg>
  );
}

/** Subtle organic contour lines echoing adside.ai section textures. */
export function AdsideContourOverlay({ opacity = 0.09 }: { opacity?: number }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 640 320"
      preserveAspectRatio="none"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        opacity,
      }}
    >
      <path
        d="M-40 240 C 110 140, 210 310, 360 190 C 480 95, 560 185, 680 90"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M-30 285 C 140 190, 240 340, 410 215 C 520 135, 595 210, 690 135"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <path
        d="M20 45 C 175 110, 285 -15, 430 75 C 535 140, 600 40, 680 25"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.1"
      />
    </svg>
  );
}

/** Minimal footer linking to adside.ai and Alex's portfolio. */
export function AdsideBrandFooter() {
  return (
    <footer className="adside-footer no-print">
      <div className="adside-footer-row">
        <div className="adside-footer-left">
          <span style={{ color: 'var(--blue-1)', display: 'inline-flex', alignItems: 'center' }}>
            <AdsideFlagMark size={15} />
          </span>
          <span style={{ fontWeight: 600, color: 'var(--text)' }}>Adside</span>
          <span style={{ color: 'var(--border)' }}>·</span>
          <span className="muted">Self-driving paid acquisition workspace</span>
        </div>
        <div className="adside-footer-links">
          <a href="https://www.adside.ai/" target="_blank" rel="noopener noreferrer">
            adside.ai ↗
          </a>
          <a href="https://www.adside.ai/features" target="_blank" rel="noopener noreferrer">
            Features ↗
          </a>
          <a href="https://www.adside.ai/agents" target="_blank" rel="noopener noreferrer">
            Agents ↗
          </a>
          <a href="https://www.adside.ai/pricing" target="_blank" rel="noopener noreferrer">
            Pricing ↗
          </a>
        </div>
      </div>

      <div className="adside-footer-about">
        <div className="adside-footer-about-copy">
          <span className="scope-badge">About me</span>
          <span>
            <strong>Alex Job Brighten</strong> — CS &rsquo;26 student open for GTM Engineering, Growth &amp; Founder&rsquo;s Office GTM intern roles.
          </span>
        </div>
        <div className="adside-footer-links">
          <a href={ALEX_CALL_MAILTO} className="pill-btn pill-btn-sm pill-btn-ink">
            Mail me (15m call) ↗
          </a>
          <PitchModalTrigger variant="footer" />
          <a href="https://alexjobbrighten.vercel.app/" target="_blank" rel="noopener noreferrer">
            alexjobbrighten.vercel.app ↗
          </a>
          <a href="https://x.com/alex_brighten" target="_blank" rel="noopener noreferrer">
            X ↗
          </a>
          <a href="https://github.com/AlexBrighten" target="_blank" rel="noopener noreferrer">
            GitHub ↗
          </a>
          <a href="https://linkedin.com/in/alexjob3606" target="_blank" rel="noopener noreferrer">
            LinkedIn ↗
          </a>
        </div>
      </div>
    </footer>
  );
}
