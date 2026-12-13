import { Check, CheckCircle2, Copy, ExternalLink, Sparkles, Users } from 'lucide-react';
import { useState } from 'react';
import { useSettings, useWhatsapp } from '@/src/hooks/useSettings';
import { useToast } from '@/src/hooks/useToast';
import {
  SERVICES_ET,
  WHATSAPP_GROUP_BADGE,
  WHATSAPP_GROUP_LINK,
  WHATSAPP_GROUP_SUBTITLE,
  WHATSAPP_GROUP_TITLE,
} from '@/src/config/site';

interface WhatsAppCommunityCardProps {
  compact?: boolean;
  className?: string;
}

export function WhatsAppCommunityCard({ compact = false, className = '' }: WhatsAppCommunityCardProps) {
  const { settings } = useSettings();
  const whatsapp = useWhatsapp();
  const { notify } = useToast();
  const [copied, setCopied] = useState(false);

  if (settings?.whatsappGroupActive === false) {
    return null;
  }

  const groupLink = settings?.whatsappGroupLink?.trim() || WHATSAPP_GROUP_LINK;
  const targetUrl =
    groupLink ||
    whatsapp.url('Bonjour Espace AFAURA ✨ Je souhaite rejoindre le Groupe VIP WhatsApp !');

  if (!targetUrl) {
    return null;
  }

  const title = settings?.whatsappGroupTitle?.trim() || WHATSAPP_GROUP_TITLE;
  const subtitle = settings?.whatsappGroupSubtitle?.trim() || WHATSAPP_GROUP_SUBTITLE;
  const badge = settings?.whatsappGroupBadge?.trim() || WHATSAPP_GROUP_BADGE;

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    const textToCopy = groupLink || targetUrl;
    navigator.clipboard
      ?.writeText(textToCopy)
      .then(() => {
        setCopied(true);
        notify('Lien du Groupe VIP copié !');
        setTimeout(() => setCopied(false), 2500);
      })
      .catch(() => {
        notify('Impossible de copier automatiquement', 'error');
      });
  };

  if (compact) {
    return (
      <div
        className={`group relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#075E54] via-[#128C7E] to-[#1FA855] p-4 text-white shadow-md ${className}`}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/20 text-white">
              <Users className="size-5" />
            </div>
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-100">
                {badge}
              </p>
              <h4 className="text-[14px] font-semibold leading-tight text-white">{title}</h4>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {groupLink && (
              <button
                type="button"
                onClick={handleCopy}
                className="press inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1.5 text-[12px] text-white hover:bg-white/25"
                title="Copier le lien d'invitation"
              >
                {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                <span>{copied ? 'Copié' : 'Copier'}</span>
              </button>
            )}
            <a
              href={targetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="press inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-[12.5px] font-bold text-[#075E54] shadow-xs hover:bg-emerald-50"
            >
              <span>Rejoindre le groupe</span>
              <ExternalLink className="size-3.5" />
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden rounded-3xl border-2 border-emerald-400/30 bg-gradient-to-br from-[#064e46] via-[#0b6b60] to-[#128C7E] p-5 text-white shadow-[0_18px_45px_-12px_rgba(18,140,126,0.35)] sm:p-7 ${className}`}
    >
      <div
        className="pointer-events-none absolute -right-20 -top-20 size-72 rounded-full bg-emerald-300/15 blur-3xl"
        aria-hidden
      />

      <div className="relative z-10 flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div className="max-w-2xl space-y-2.5">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-emerald-200">
            <span className="inline-flex items-center gap-1.5 text-white">
              <Sparkles className="size-3.5 text-emerald-300" />
              {badge}
            </span>
            <span aria-hidden className="text-emerald-300/60">·</span>
            <span>Membres VIP &amp; Grossistes</span>
          </div>

          <h3 className="font-serif text-[21px] font-bold leading-tight tracking-tight text-white sm:text-[26px]">
            {title}
          </h3>

          <p className="text-[13px] leading-relaxed text-emerald-50/95 sm:text-[14px]">
            {subtitle}
          </p>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-[11.5px] text-emerald-100">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="size-3.5 text-emerald-300" />
              Arrivages en avant-première
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="size-3.5 text-emerald-300" />
              Tarifs revendeurs &amp; grossistes
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="size-3.5 text-emerald-300" />
              Commandes groupées {SERVICES_ET}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row md:flex-col lg:flex-row">
          <a
            href={targetUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="press inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-[13px] font-extrabold uppercase tracking-wider text-[#075E54] shadow-lg transition-colors hover:bg-emerald-50"
          >
            <Users className="size-4" />
            <span>Rejoindre le Groupe VIP</span>
            <ExternalLink className="size-3.5" />
          </a>

          {groupLink && (
            <button
              type="button"
              onClick={handleCopy}
              className="press inline-flex items-center justify-center gap-2 rounded-full border border-white/25 bg-white/15 px-4 py-3 text-[13px] font-medium text-white hover:bg-white/25"
            >
              {copied ? (
                <>
                  <Check className="size-4 text-emerald-200" />
                  <span>Lien copié !</span>
                </>
              ) : (
                <>
                  <Copy className="size-4" />
                  <span>Copier le lien</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
