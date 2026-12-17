import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, Copy, Link2, Plus, ShieldCheck } from 'lucide-react';
import type { BootstrapPayload, BrandDeal } from '../types/pilot.ts';
import type { SocialPlatform } from '../services/platforms/capabilities.ts';
import { formatCurrency, PlatformIcon } from '../components/PlatformBadge.tsx';

interface MonetizationPageProps {
  data: BootstrapPayload;
  onCreateDeal: (payload: {
    brandName: string;
    contactEmail: string;
    platform: SocialPlatform;
    dealValue: number;
    deliverables: string;
    dueDate: string;
  }) => Promise<void>;
  onAdvanceDealStage: (id: number, nextStage: BrandDeal['stage']) => Promise<void>;
  onCreateAffiliate: (payload: {
    campaignName: string;
    productName: string;
    destinationUrl: string;
    utmSource: string;
    utmMedium: string;
    utmCampaign: string;
    commissionRate: number;
  }) => Promise<void>;
  onCreateRevenueRecord: (payload: {
    type: 'income' | 'expense';
    source: string;
    title: string;
    amount: number;
    status: 'paid' | 'unpaid' | 'estimated';
    recordDate: string;
  }) => Promise<void>;
}

const CRM_STAGES: Array<{ id: BrandDeal['stage']; label: string }> = [
  { id: 'new_opportunity', label: 'New Opportunity' },
  { id: 'contacted', label: 'Contacted' },
  { id: 'negotiation', label: 'Negotiation' },
  { id: 'approved', label: 'Approved' },
  { id: 'in_progress', label: 'In Progress' },
  { id: 'completed', label: 'Completed' },
  { id: 'paid', label: 'Paid' },
];

export function MonetizationPage({
  data,
  onCreateDeal,
  onAdvanceDealStage,
  onCreateAffiliate,
  onCreateRevenueRecord,
}: MonetizationPageProps) {
  const [tab, setTab] = useState<'crm' | 'affiliates' | 'ledger'>('crm');
  const [copiedId, setCopiedId] = useState<number | null>(null);

  // Deal form
  const [brandName, setBrandName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [dealPlatform, setDealPlatform] = useState<SocialPlatform>('instagram');
  const [dealValue, setDealValue] = useState('25000');
  const [deliverables, setDeliverables] = useState('');
  const [dueDate, setDueDate] = useState('');

  // Affiliate form
  const [campaignName, setCampaignName] = useState('');
  const [productName, setProductName] = useState('');
  const [destinationUrl, setDestinationUrl] = useState('https://example.com/product');
  const [utmSource, setUtmSource] = useState('instagram');
  const [utmMedium, setUtmMedium] = useState('reel_bio');
  const [utmCampaign, setUtmCampaign] = useState('q4_launch');
  const [commissionRate, setCommissionRate] = useState('12');

  // Revenue form
  const [revType, setRevType] = useState<'income' | 'expense'>('income');
  const [revSource, setRevSource] = useState('sponsorship');
  const [revTitle, setRevTitle] = useState('');
  const [revAmount, setRevAmount] = useState('');
  const [revStatus, setRevStatus] = useState<'paid' | 'unpaid' | 'estimated'>('paid');
  const [revDate, setRevDate] = useState(new Date().toISOString().slice(0, 10));

  const summary = useMemo(() => {
    const paidIncome = data.revenueRecords
      .filter((r) => r.type === 'income' && r.status === 'paid')
      .reduce((s, r) => s + r.amount, 0);
    const unpaidInvoices = data.revenueRecords
      .filter((r) => r.type === 'income' && r.status === 'unpaid')
      .reduce((s, r) => s + r.amount, 0);
    const expenses = data.revenueRecords
      .filter((r) => r.type === 'expense')
      .reduce((s, r) => s + r.amount, 0);
    const pipelineValue = data.brandDeals
      .filter((d) => d.stage !== 'paid')
      .reduce((s, d) => s + d.dealValue, 0);
    const affiliateEarnings = data.affiliateLinks.reduce((s, l) => s + l.earnings, 0);
    return {
      paidIncome,
      unpaidInvoices,
      expenses,
      netProfit: paidIncome - expenses,
      pipelineValue,
      affiliateEarnings,
    };
  }, [data.revenueRecords, data.brandDeals, data.affiliateLinks]);

  const handleDealSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brandName.trim()) return;
    await onCreateDeal({
      brandName,
      contactEmail,
      platform: dealPlatform,
      dealValue: Number(dealValue) || 0,
      deliverables,
      dueDate,
    });
    setBrandName('');
    setContactEmail('');
    setDeliverables('');
  };

  const handleAffiliateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!campaignName.trim() || !destinationUrl.trim()) return;
    await onCreateAffiliate({
      campaignName,
      productName: productName || campaignName,
      destinationUrl,
      utmSource,
      utmMedium,
      utmCampaign,
      commissionRate: Number(commissionRate) || 10,
    });
    setCampaignName('');
    setProductName('');
  };

  const handleRevenueSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revTitle.trim() || !revAmount) return;
    await onCreateRevenueRecord({
      type: revType,
      source: revSource,
      title: revTitle,
      amount: Number(revAmount) || 0,
      status: revStatus,
      recordDate: revDate,
    });
    setRevTitle('');
    setRevAmount('');
  };

  const copyUtm = (linkId: number, fullUrl: string) => {
    navigator.clipboard.writeText(fullUrl);
    setCopiedId(linkId);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="space-y-6">
      {/* Financial KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E5EBE7] rounded-xl p-5">
          <p className="text-xs text-[#64748B]">Actual Paid Earnings</p>
          <p className="text-2xl font-bold font-mono-num text-[#18A66A] mt-1">
            {formatCurrency(summary.paidIncome)}
          </p>
          <p className="text-xs text-[#64748B] mt-1">
            Net after expenses: {formatCurrency(summary.netProfit)}
          </p>
        </div>
        <div className="bg-white border border-[#E5EBE7] rounded-xl p-5">
          <p className="text-xs text-[#64748B]">Brand Pipeline (Estimated)</p>
          <p className="text-2xl font-bold font-mono-num text-[#19242D] mt-1">
            {formatCurrency(summary.pipelineValue)}
          </p>
          <p className="text-xs text-[#64748B] mt-1">
            {data.brandDeals.length} active collaborations
          </p>
        </div>
        <div className="bg-white border border-[#E5EBE7] rounded-xl p-5">
          <p className="text-xs text-[#64748B]">Unpaid Invoices & Expenses</p>
          <p className="text-2xl font-bold font-mono-num text-[#19242D] mt-1">
            {formatCurrency(summary.unpaidInvoices)}
          </p>
          <p className="text-xs text-[#64748B] mt-1">
            Expenses logged: {formatCurrency(summary.expenses)}
          </p>
        </div>
        <div className="bg-white border border-[#E5EBE7] rounded-xl p-5">
          <p className="text-xs text-[#64748B]">Affiliate Attribution</p>
          <p className="text-2xl font-bold font-mono-num text-[#19242D] mt-1">
            {formatCurrency(summary.affiliateEarnings)}
          </p>
          <p className="text-xs text-[#64748B] mt-1">
            {data.affiliateLinks.reduce((s, l) => s + l.conversions, 0)} tracked conversions
          </p>
        </div>
      </div>

      {/* Monetization Eligibility vs Actual Earnings Separation */}
      <div className="bg-white border border-[#E5EBE7] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-[#19242D]">
          <ShieldCheck className="w-4 h-4 text-[#18A66A]" />
          <span>
            <strong>Platform Eligibility Status:</strong> Instagram Branded Content Eligible (48.2K followers) · Facebook Stars & Reels Bonuses Eligible · X Ad Revenue Share Pending Reconnection
          </span>
        </div>
        <span className="text-[#64748B]">Eligibility shown separately from settled payouts</span>
      </div>

      {/* Sub-Tabs */}
      <div className="flex items-center gap-1 p-1 bg-[#F6F8F7] border border-[#E5EBE7] rounded-lg w-fit">
        {(
          [
            ['crm', 'Brand Partnership CRM'],
            ['affiliates', 'Affiliate & UTM Links'],
            ['ledger', 'Revenue & Expenses'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
              tab === id ? 'bg-white text-[#19242D] shadow-xs border border-[#E5EBE7]' : 'text-[#64748B]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'crm' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 bg-white border border-[#E5EBE7] rounded-xl p-5">
            <h3 className="text-sm font-semibold text-[#19242D] mb-3">Add Brand Opportunity</h3>
            <form onSubmit={handleDealSubmit} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Brand / Sponsor Name"
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#E5EBE7] rounded-lg"
              />
              <input
                type="email"
                placeholder="Brand Contact Email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#E5EBE7] rounded-lg"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={dealPlatform}
                  onChange={(e) => setDealPlatform(e.target.value as SocialPlatform)}
                  className="px-3 py-2 text-xs border border-[#E5EBE7] rounded-lg bg-white"
                >
                  <option value="instagram">Instagram</option>
                  <option value="facebook">Facebook</option>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="linkedin">LinkedIn</option>
                  <option value="x">X (Twitter)</option>
                </select>
                <input
                  type="number"
                  placeholder="Deal Value (INR)"
                  value={dealValue}
                  onChange={(e) => setDealValue(e.target.value)}
                  className="px-3 py-2 text-xs border border-[#E5EBE7] rounded-lg"
                />
              </div>
              <input
                type="text"
                placeholder="Deliverables (e.g., 2 Reels + 1 Story)"
                value={deliverables}
                onChange={(e) => setDeliverables(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#E5EBE7] rounded-lg"
              />
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#E5EBE7] rounded-lg"
              />
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#18A66A] text-white text-xs font-medium hover:bg-[#148E5A]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add to CRM Pipeline</span>
              </button>
            </form>
          </div>

          <div className="lg:col-span-8 bg-white border border-[#E5EBE7] rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-semibold text-[#19242D]">
              Sponsorship Pipeline (New Opportunity → Paid)
            </h3>
            <div className="divide-y divide-[#E5EBE7]">
              {data.brandDeals.map((deal) => {
                const idx = CRM_STAGES.findIndex((s) => s.id === deal.stage);
                const nextStage = idx >= 0 && idx < CRM_STAGES.length - 1 ? CRM_STAGES[idx + 1] : null;
                return (
                  <div key={deal.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <PlatformIcon platform={deal.platform} size={14} />
                        <p className="text-sm font-semibold text-[#19242D]">{deal.brandName}</p>
                        <span className="text-xs font-mono-num text-[#18A66A] font-semibold">
                          {formatCurrency(deal.dealValue, deal.currency)}
                        </span>
                      </div>
                      <p className="text-xs text-[#64748B]">
                        {deal.deliverables || 'Custom campaign deliverables'} · Due: {deal.dueDate || 'TBD'}
                      </p>
                      <p className="text-[11px] font-medium text-[#19242D]">
                        Stage: {CRM_STAGES.find((s) => s.id === deal.stage)?.label ?? deal.stage}
                      </p>
                    </div>

                    {nextStage && (
                      <button
                        type="button"
                        onClick={() => onAdvanceDealStage(deal.id, nextStage.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5EBE7] text-xs font-medium text-[#19242D] hover:bg-[#EAF7F0] hover:border-[#18A66A]"
                      >
                        <span>Move to {nextStage.label}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-[#18A66A]" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {tab === 'affiliates' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 bg-white border border-[#E5EBE7] rounded-xl p-5">
            <h3 className="text-sm font-semibold text-[#19242D] mb-3">Create UTM Affiliate Link</h3>
            <form onSubmit={handleAffiliateSubmit} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Campaign Name"
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#E5EBE7] rounded-lg"
              />
              <input
                type="text"
                placeholder="Product Name"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#E5EBE7] rounded-lg"
              />
              <input
                type="url"
                required
                placeholder="Destination URL"
                value={destinationUrl}
                onChange={(e) => setDestinationUrl(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#E5EBE7] rounded-lg"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  placeholder="utm_source"
                  value={utmSource}
                  onChange={(e) => setUtmSource(e.target.value)}
                  className="px-2.5 py-2 text-xs border border-[#E5EBE7] rounded-lg"
                />
                <input
                  type="text"
                  placeholder="utm_medium"
                  value={utmMedium}
                  onChange={(e) => setUtmMedium(e.target.value)}
                  className="px-2.5 py-2 text-xs border border-[#E5EBE7] rounded-lg"
                />
                <input
                  type="text"
                  placeholder="utm_campaign"
                  value={utmCampaign}
                  onChange={(e) => setUtmCampaign(e.target.value)}
                  className="px-2.5 py-2 text-xs border border-[#E5EBE7] rounded-lg"
                />
              </div>
              <input
                type="number"
                placeholder="Commission %"
                value={commissionRate}
                onChange={(e) => setCommissionRate(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#E5EBE7] rounded-lg"
              />
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#18A66A] text-white text-xs font-medium hover:bg-[#148E5A]"
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>Generate Tracked Link</span>
              </button>
            </form>
          </div>

          <div className="lg:col-span-8 bg-white border border-[#E5EBE7] rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-semibold text-[#19242D]">Tracked Affiliate Campaigns</h3>
            <div className="divide-y divide-[#E5EBE7]">
              {data.affiliateLinks.map((link) => {
                const fullUtm = `${link.destinationUrl}${link.destinationUrl.includes('?') ? '&' : '?'}utm_source=${encodeURIComponent(link.utmSource)}&utm_medium=${encodeURIComponent(link.utmMedium)}&utm_campaign=${encodeURIComponent(link.utmCampaign)}`;
                return (
                  <div key={link.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-sm font-semibold text-[#19242D]">
                        {link.campaignName} · {link.productName}
                      </p>
                      <p className="text-xs font-mono-num text-[#64748B] truncate">{fullUtm}</p>
                      <p className="text-xs text-[#64748B] font-mono-num">
                        {link.clicks} clicks · {link.conversions} conversions · {link.commissionRate}% rate · Earned {formatCurrency(link.earnings)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyUtm(link.id, fullUtm)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5EBE7] text-xs font-medium text-[#19242D] hover:bg-[#F6F8F7]"
                    >
                      {copiedId === link.id ? (
                        <Check className="w-3.5 h-3.5 text-[#18A66A]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedId === link.id ? 'Copied' : 'Copy UTM'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {tab === 'ledger' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 bg-white border border-[#E5EBE7] rounded-xl p-5">
            <h3 className="text-sm font-semibold text-[#19242D] mb-3">Log Income or Expense</h3>
            <form onSubmit={handleRevenueSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={revType}
                  onChange={(e) => setRevType(e.target.value as 'income' | 'expense')}
                  className="px-3 py-2 text-xs border border-[#E5EBE7] rounded-lg bg-white"
                >
                  <option value="income">Income</option>
                  <option value="expense">Expense</option>
                </select>
                <select
                  value={revStatus}
                  onChange={(e) => setRevStatus(e.target.value as 'paid' | 'unpaid' | 'estimated')}
                  className="px-3 py-2 text-xs border border-[#E5EBE7] rounded-lg bg-white"
                >
                  <option value="paid">Paid</option>
                  <option value="unpaid">Unpaid Invoice</option>
                  <option value="estimated">Estimated</option>
                </select>
              </div>
              <input
                type="text"
                required
                placeholder="Description / Invoice Title"
                value={revTitle}
                onChange={(e) => setRevTitle(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#E5EBE7] rounded-lg"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  required
                  placeholder="Amount (INR)"
                  value={revAmount}
                  onChange={(e) => setRevAmount(e.target.value)}
                  className="px-3 py-2 text-xs border border-[#E5EBE7] rounded-lg"
                />
                <input
                  type="date"
                  value={revDate}
                  onChange={(e) => setRevDate(e.target.value)}
                  className="px-3 py-2 text-xs border border-[#E5EBE7] rounded-lg"
                />
              </div>
              <select
                value={revSource}
                onChange={(e) => setRevSource(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#E5EBE7] rounded-lg bg-white"
              >
                <option value="sponsorship">Brand Sponsorship</option>
                <option value="affiliate">Affiliate Payout</option>
                <option value="platform_bonus">Platform Monetization</option>
                <option value="production_cost">Production / Gear Expense</option>
              </select>
              <button
                type="submit"
                className="w-full px-4 py-2 rounded-lg bg-[#18A66A] text-white text-xs font-medium hover:bg-[#148E5A]"
              >
                Save Ledger Entry
              </button>
            </form>
          </div>

          <div className="lg:col-span-8 bg-white border border-[#E5EBE7] rounded-xl p-5">
            <h3 className="text-sm font-semibold text-[#19242D] mb-3">Financial Ledger</h3>
            <div className="divide-y divide-[#E5EBE7]">
              {data.revenueRecords.map((rec) => (
                <div key={rec.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold text-[#19242D]">{rec.title}</p>
                    <p className="text-[#64748B]">
                      {rec.recordDate} · {rec.source.replace('_', ' ')} · {rec.status}
                    </p>
                  </div>
                  <span
                    className={`font-mono-num font-semibold ${
                      rec.type === 'expense' ? 'text-red-600' : 'text-[#18A66A]'
                    }`}
                  >
                    {rec.type === 'expense' ? '-' : '+'}
                    {formatCurrency(rec.amount)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
