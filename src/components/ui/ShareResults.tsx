/**
 * ShareResults Component
 *
 * Allows users to share their calculator results on social media.
 * Supports Twitter/X, Facebook, WhatsApp, LinkedIn, and copy to clipboard.
 */

import { useState, useEffect, useRef } from 'preact/hooks';

// Browsers block the Clipboard API inside another site's iframe; execCommand still works there
async function copyText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
  } catch (err) {
    const box = document.createElement('textarea');
    box.value = text;
    box.style.position = 'fixed';
    document.body.appendChild(box);
    box.select();
    const done = document.execCommand('copy');
    box.remove();
    if (!done) throw err;
  }
}

interface ShareResultsProps {
  result: string;
  calculatorName: string;
  className?: string;
  /** Optional inputs to encode in the shareable URL */
  inputs?: Record<string, string | number | boolean>;
}

export default function ShareResults({
  result,
  calculatorName,
  className = '',
  inputs,
}: ShareResultsProps) {
  const [copied, setCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Handle Escape key and click outside to close
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Build URL with input parameters for sharing
  const buildShareUrl = () => {
    if (typeof window === 'undefined') return '';
    // An embed page has no site around it, so share the full calculator page
    const url = new URL(window.location.href.split('?')[0].replace('/embed/', '/calculators/'));
    if (inputs) {
      Object.entries(inputs).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          url.searchParams.set(key, String(value));
        }
      });
    }
    return url.toString();
  };

  const shareUrl = buildShareUrl();
  const shareText = `${result} - Calculated with ${calculatorName} on Boring Math`;

  const shareLinks = {
    twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}&quote=${encodeURIComponent(shareText)}`,
    whatsapp: `https://wa.me/?text=${encodeURIComponent(shareText + ' ' + shareUrl)}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`,
  };

  const copyLinkToClipboard = async () => {
    try {
      await copyText(shareUrl);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy link:', err);
    }
  };

  const copyToClipboard = async () => {
    try {
      await copyText(`${shareText}\n${shareUrl}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const openShareWindow = (url: string) => {
    window.open(url, '_blank', 'width=600,height=400,scrollbars=yes');
  };

  return (
    <div className={`relative ${className}`}>
      <button
        ref={triggerRef}
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[var(--color-subtle)] hover:text-[var(--color-cream)] transition-all text-sm"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"
          />
        </svg>
        <span>Share Result</span>
      </button>

      {isOpen && (
        <div
          ref={menuRef}
          role="menu"
          aria-label="Share options"
          className="absolute bottom-full mb-2 left-0 bg-[var(--color-charcoal)] border border-white/10 rounded-xl p-3 shadow-xl z-50 min-w-[200px]"
        >
          <div className="text-xs text-[var(--color-muted)] mb-2 px-1">Share on:</div>
          <div className="flex flex-col gap-1">
            {/* Twitter/X */}
            <button
              role="menuitem"
              onClick={() => openShareWindow(shareLinks.twitter)}
              className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/5 text-[var(--color-subtle)] hover:text-[var(--color-cream)] transition-colors text-sm w-full text-left"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
              <span>Twitter / X</span>
            </button>

            {/* Facebook */}
            <button
              role="menuitem"
              onClick={() => openShareWindow(shareLinks.facebook)}
              className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/5 text-[var(--color-subtle)] hover:text-[var(--color-cream)] transition-colors text-sm w-full text-left"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
              </svg>
              <span>Facebook</span>
            </button>

            {/* WhatsApp */}
            <button
              role="menuitem"
              onClick={() => openShareWindow(shareLinks.whatsapp)}
              className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/5 text-[var(--color-subtle)] hover:text-[var(--color-cream)] transition-colors text-sm w-full text-left"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
              </svg>
              <span>WhatsApp</span>
            </button>

            {/* LinkedIn */}
            <button
              role="menuitem"
              onClick={() => openShareWindow(shareLinks.linkedin)}
              className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/5 text-[var(--color-subtle)] hover:text-[var(--color-cream)] transition-colors text-sm w-full text-left"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
              </svg>
              <span>LinkedIn</span>
            </button>

            <div className="border-t border-white/10 my-1"></div>

            {/* Copy Link with inputs */}
            <button
              role="menuitem"
              onClick={copyLinkToClipboard}
              className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/5 text-[var(--color-subtle)] hover:text-[var(--color-cream)] transition-colors text-sm w-full text-left"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                {linkCopied ? (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                ) : (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
                  />
                )}
              </svg>
              <span>{linkCopied ? 'Link Copied!' : 'Copy Link'}</span>
            </button>

            {/* Copy Result text */}
            <button
              role="menuitem"
              onClick={copyToClipboard}
              className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/5 text-[var(--color-subtle)] hover:text-[var(--color-cream)] transition-colors text-sm w-full text-left"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                {copied ? (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                ) : (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3"
                  />
                )}
              </svg>
              <span>{copied ? 'Copied!' : 'Copy Result'}</span>
            </button>
          </div>

          {/* Close button */}
          <button
            onClick={() => setIsOpen(false)}
            aria-label="Close share menu"
            className="absolute -top-2 -right-2 w-6 h-6 bg-[var(--color-charcoal)] border border-white/10 rounded-full flex items-center justify-center text-[var(--color-muted)] hover:text-[var(--color-cream)] transition-colors"
          >
            <svg
              className="w-3 h-3"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}
