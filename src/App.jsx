import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  LayoutDashboard,
  Plus,
  Building2,
  MapPin,
  DollarSign,
  TrendingUp,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Mic,
  MicOff,
  FileText,
  Download,
  Trash2,
  Cloud,
  CloudOff,
  RefreshCw,
  Users,
  Wrench,
  Package,
  ClipboardCheck,
  Receipt,
  PieChart,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  ArrowLeft,
  Sparkles,
  Phone,
  User,
  Layers,
  Filter,
  Search,
  Check,
  X,
  Eye,
  Paperclip,
  Upload,
  Square,
  FileAudio,
  Lock,
  LogOut,
  ShieldCheck,
  Navigation,
  History,
  KeyRound,
  Wallet,
  Calendar,
  ExternalLink,
  Copy,
  ArrowUpDown,
  ArrowUp,
  ArrowDown
} from 'lucide-react';

// ============================================================================
// CONFIGURAÇÕES INICIAIS & CONSTANTES LAZERTEC PISCINAS (v2.19)
// ============================================================================
const readEnvVar = (key) => {
  try {
    if (typeof process !== 'undefined' && process.env && process.env[key]) {
      return process.env[key];
    }
  } catch {}
  try {
    if (typeof window !== 'undefined' && window.__ENV__ && window.__ENV__[key]) {
      return window.__ENV__[key];
    }
  } catch {}
  try {
    const metaEnv = new Function('return (typeof import.meta !== "undefined" && import.meta.env) || {}')();
    if (metaEnv && metaEnv[key]) return metaEnv[key];
  } catch {}
  return '';
};

const ENV_SUPABASE_URL = readEnvVar('VITE_SUPABASE_URL');
const ENV_SUPABASE_KEY = readEnvVar('VITE_SUPABASE_ANON_KEY');
const ENV_GEMINI_KEY = readEnvVar('VITE_GEMINI_API_KEY');

const DEFAULT_SUPABASE_URL = ENV_SUPABASE_URL || 'https://nojtlsfhpuesvhhfsbhy.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY =
  ENV_SUPABASE_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5vanRsc2ZocHVlc3ZoaGZzYmh5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY4Njc0MjMsImV4cCI6MjExMjQ0MzQyM30.E7aTiOmFuNJV6qV1_oJZmLOnbQjYBSYFHl26LGEXJGw';
const DEFAULT_GEMINI_API_KEY = ENV_GEMINI_KEY;
const APP_VERSION = 'v2.19';

// Estilo global forçando fonte Aptos em todo o app e tema claro nos campos de preenchimento
const GLOBAL_APP_STYLES = `
  :root {
    color-scheme: light;
  }
  html, body, #root, * {
    font-family: 'Aptos', 'Aptos Display', 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif !important;
  }
  input:not([type="checkbox"]):not([type="radio"]):not([type="file"]),
  select,
  textarea {
    color-scheme: light !important;
    background-color: #ffffff !important;
    color: #0f172a !important;
  }
  input::placeholder,
  textarea::placeholder {
    color: #94a3b8 !important;
  }
  select option {
    background-color: #ffffff !important;
    color: #0f172a !important;
  }
  select.dark-field {
    color-scheme: dark !important;
    background-color: #0d1f44 !important;
    color: #ffffff !important;
  }
  select.dark-field option {
    background-color: #041028 !important;
    color: #ffffff !important;
  }
`;

const STORAGE_KEYS = {
  PROJECTS: 'lazertec_erp_projects_v2',
  CONTRACTOR_PAYMENTS: 'lazertec_erp_contractor_payments_v1',
  AUTH_SESSION: 'lazertec_erp_auth_session_v1',
  ACCESS_LOGS: 'lazertec_erp_access_logs_v1',
  SUPABASE_URL: 'lazertec_supabase_url',
  SUPABASE_KEY: 'lazertec_supabase_key',
  GEMINI_KEY: 'lazertec_gemini_key'
};

const STAGES = [
  'Não Iniciado',
  'Locação e Escavação',
  'Armação / Ferragem',
  'Hidráulica Base',
  'Concretagem Estrutural',
  'Impermeabilização',
  'Revestimento e Acabamento',
  'Casa de Máquinas / Equipamentos',
  'Enchimento e Tratamento',
  'Concluída'
];

const ITEM_STATUSES = ['A Comprar', 'Comprado Não Entregue', 'Entregue'];

// ============================================================================
// FUNÇÕES UTILITÁRIAS & MOTOR DE CÁLCULO FINANCEIRO E PRAZOS
// ============================================================================
const formatBRL = (val) => {
  const num = Number(val) || 0;
  return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
};

const formatDateBR = (iso) => {
  if (!iso || typeof iso !== 'string') return '—';
  const clean = iso.slice(0, 10);
  const parts = clean.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
};

const todayISO = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const parseISODateLocal = (iso) => {
  if (!iso) return null;
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
};

const toISODateLocal = (dateObj) => {
  if (!dateObj || Number.isNaN(dateObj.getTime())) return '';
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const addDeadlineDays = (startIso, days, type = 'uteis') => {
  const start = parseISODateLocal(startIso);
  const count = Math.max(0, Number(days) || 0);
  if (!start) return '';
  if (count === 0) return startIso;
  const cursor = new Date(start.getTime());
  if (type === 'corridos') {
    cursor.setDate(cursor.getDate() + count);
    return toISODateLocal(cursor);
  }
  let added = 0;
  while (added < count) {
    cursor.setDate(cursor.getDate() + 1);
    const dayOfWeek = cursor.getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      added += 1;
    }
  }
  return toISODateLocal(cursor);
};

const diffDaysBetween = (startIso, endIso) => {
  const a = parseISODateLocal(startIso);
  const b = parseISODateLocal(endIso);
  if (!a || !b) return 0;
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((b.getTime() - a.getTime()) / msPerDay);
};

const normalizeText = (str) =>
  String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

const getSupplyRowTotal = (item) => {
  if (!item) return 0;
  const hasQty = item.quantity !== undefined && item.quantity !== null && item.quantity !== '';
  const hasUnit = item.unitPrice !== undefined && item.unitPrice !== null && item.unitPrice !== '';
  if (hasQty && hasUnit) {
    return (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0);
  }
  if (item.total !== undefined && item.total !== null && item.total !== '') {
    return Number(item.total) || 0;
  }
  return (Number(item.quantity) || 1) * (Number(item.unitPrice) || 0);
};

const calcProjectMetrics = (p) => {
  const baseSale = Number(p.baseSaleValue) || 0;
  const additions = (p.salesAdditions || []).reduce((s, a) => s + (Number(a.value) || 0), 0);
  const grossSale = baseSale + additions;

  const received = (p.receipts || []).reduce((s, r) => s + (Number(r.value) || 0), 0);
  const toReceive = Math.max(0, grossSale - received);

  const laborContracted = (p.laborGroups || []).reduce((s, g) => {
    const gAdd = (g.additions || []).reduce((sa, a) => sa + (Number(a.value) || 0), 0);
    return s + (Number(g.budget) || 0) + gAdd;
  }, 0);
  const laborPaid = (p.laborGroups || []).reduce(
    (s, g) => s + (g.payments || []).reduce((sp, pay) => sp + (Number(pay.value) || 0), 0),
    0
  );
  const laborRemaining = Math.max(0, laborContracted - laborPaid);

  const materials = p.materials || [];
  const matRealized = materials
    .filter((m) => m.status !== 'A Comprar')
    .reduce((s, m) => s + getSupplyRowTotal(m), 0);
  const matForecast = materials
    .filter((m) => m.status === 'A Comprar')
    .reduce((s, m) => s + getSupplyRowTotal(m), 0);
  const matTotal = matRealized + matForecast;

  const equipment = p.equipment || [];
  const eqRealized = equipment
    .filter((e) => e.status !== 'A Comprar')
    .reduce((s, e) => s + getSupplyRowTotal(e), 0);
  const eqForecast = equipment
    .filter((e) => e.status === 'A Comprar')
    .reduce((s, e) => s + getSupplyRowTotal(e), 0);
  const eqTotal = eqRealized + eqForecast;

  const invoices = p.invoices || [];
  const invoicedTotal = invoices.reduce((s, nf) => s + (Number(nf.value) || 0), 0);
  const toInvoice = Math.max(0, grossSale - invoicedTotal);
  const taxesInvoiced = invoices.reduce((s, nf) => s + (Number(nf.taxAmount) || 0), 0);
  const taxRate = Number(p.estimatedTaxRate) || 0;
  const taxesForecast = toInvoice * (taxRate / 100);
  const taxesTotal = taxesInvoiced + taxesForecast;

  const realizedCosts = laborPaid + matRealized + eqRealized + taxesInvoiced;
  const forecastCosts = laborRemaining + matForecast + eqForecast + taxesForecast;
  const totalProjectedCosts = realizedCosts + forecastCosts;

  const realBalance = received - realizedCosts;
  const projectedProfit = grossSale - totalProjectedCosts;
  const projectedMargin = grossSale > 0 ? (projectedProfit / grossSale) * 100 : 0;

  const stageIdx = Math.max(0, STAGES.indexOf(p.stage));
  const pctStage = Math.round((stageIdx / Math.max(1, STAGES.length - 1)) * 100);

  const checks = p.checklists || [];
  const doneChecks = checks.filter((c) => c.checked).length;
  const pctChecklist = checks.length > 0 ? Math.round((doneChecks / checks.length) * 100) : 0;

  const estimatedEndDate = addDeadlineDays(
    p.startDate,
    p.deadlineDays || 0,
    p.deadlineType || 'uteis'
  );
  const today = todayISO();
  let isOverdue = false;
  let daysOverdue = 0;
  let daysRemaining = 0;
  let pctSchedule = 0;

  if (p.startDate && estimatedEndDate) {
    const totalDays = Math.max(1, diffDaysBetween(p.startDate, estimatedEndDate));
    const elapsed = Math.max(0, diffDaysBetween(p.startDate, today));
    pctSchedule = Math.min(100, Math.round((elapsed / totalDays) * 100));
    if (p.stage !== 'Concluída' && today > estimatedEndDate) {
      isOverdue = true;
      daysOverdue = diffDaysBetween(estimatedEndDate, today);
    } else {
      daysRemaining = Math.max(0, diffDaysBetween(today, estimatedEndDate));
    }
  }

  return {
    grossSale,
    received,
    toReceive,
    laborContracted,
    laborPaid,
    laborRemaining,
    matRealized,
    matForecast,
    matTotal,
    eqRealized,
    eqForecast,
    eqTotal,
    invoicedTotal,
    toInvoice,
    taxesInvoiced,
    taxesForecast,
    taxesTotal,
    realizedCosts,
    forecastCosts,
    totalProjectedCosts,
    realBalance,
    projectedProfit,
    projectedMargin,
    pctStage,
    pctChecklist,
    estimatedEndDate,
    isOverdue,
    daysOverdue,
    daysRemaining,
    pctSchedule
  };
};

const parseMaterialsLocally = (text) => {
  if (!text || !text.trim()) return [];
  const rawParts = text
    .split(/[\n,;]+|\s+e\s+/i)
    .map((s) => s.trim())
    .filter(Boolean);

  return rawParts.map((part, idx) => {
    const match = part.match(
      /^(\d+(?:[.,]\d+)?)\s*(sacos?|saco|m3|m³|m2|m²|metros?|m|barras?|un|unid(?:ades?)?|latas?|baldes?|kg|quilos?|caixas?|cx|rolos?|pecas?|peças?|litros?|l)?\s*(?:de\s+)?(.+)$/i
    );
    if (match) {
      return {
        id: `loc-${Date.now()}-${idx}`,
        quantity: match[1],
        unit: match[2] || 'un',
        description: match[3].trim(),
        observation: ''
      };
    }
    return {
      id: `loc-${Date.now()}-${idx}`,
      quantity: '1',
      unit: 'un',
      description: part,
      observation: ''
    };
  });
};

// ============================================================================
// COMPONENTES COMPARTILHADOS DE UI (BLOCOS RETRÁTEIS, KPIs, ANÉIS E MODAIS)
// ============================================================================
function CollapsibleBlock({
  title,
  icon: IconComp,
  children,
  darkHeader = false,
  defaultOpen = true,
  bodyClassName = 'p-2.5',
  rightContent = null
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="bg-white border border-slate-300 rounded-lg overflow-hidden shadow-2xs">
      <div
        className={`px-3 py-1.5 flex items-center justify-between gap-2 select-none ${
          darkHeader
            ? 'bg-[#041028] text-white border-b border-slate-800'
            : 'bg-slate-100 text-slate-900 border-b border-slate-300'
        }`}
      >
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex items-center gap-1.5 text-left min-w-0 flex-1"
        >
          <span
            className={`w-4 h-4 rounded flex items-center justify-center text-[11px] font-black shrink-0 ${
              darkHeader
                ? 'bg-white/15 text-cyan-300'
                : 'bg-white border border-slate-300 text-[#0050A5]'
            }`}
          >
            {open ? '−' : '+'}
          </span>
          {IconComp && typeof IconComp === 'function' && (
            <IconComp
              className={`w-3.5 h-3.5 shrink-0 ${
                darkHeader ? 'text-[#00A2C9]' : 'text-[#0050A5]'
              }`}
            />
          )}
          <span className="text-[11px] sm:text-xs font-black tracking-tight truncate">
            {title}
          </span>
        </button>
        {rightContent && <div className="shrink-0">{rightContent}</div>}
      </div>
      {open && <div className={bodyClassName}>{children}</div>}
    </div>
  );
}

function MiniRing({ pct = 0, size = 30, stroke = 3, color = '#0050A5' }) {
  const safePct = Math.max(0, Math.min(100, Number(pct) || 0));
  const r = (size - stroke * 2) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (safePct / 100) * circ;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute text-[8px] font-black text-slate-800">{safePct}%</span>
    </div>
  );
}

function KpiStrip({ metrics, onSelectKpi }) {
  const cards = [
    { key: 'grossSale', label: 'Venda Bruta', val: formatBRL(metrics.grossSale), tone: 'bg-blue-50/80 border-blue-300 text-[#041028]' },
    { key: 'received', label: 'Recebido', val: formatBRL(metrics.received), tone: 'bg-emerald-50/80 border-emerald-300 text-emerald-950' },
    { key: 'toReceive', label: 'A Receber', val: formatBRL(metrics.toReceive), tone: 'bg-amber-50/80 border-amber-300 text-amber-950' },
    { key: 'realizedCosts', label: 'Custos Realizados', val: formatBRL(metrics.realizedCosts), tone: 'bg-rose-50/80 border-rose-300 text-rose-950' },
    { key: 'forecastCosts', label: 'Custos Previstos', val: formatBRL(metrics.forecastCosts), tone: 'bg-orange-50/80 border-orange-300 text-orange-950' },
    { key: 'realBalance', label: 'Saldo Caixa Obra', val: formatBRL(metrics.realBalance), tone: 'bg-cyan-50/80 border-cyan-300 text-cyan-950' },
    { key: 'projectedProfit', label: 'Lucro Projetado', val: formatBRL(metrics.projectedProfit), tone: 'bg-indigo-50/80 border-indigo-300 text-indigo-950' },
    { key: 'projectedMargin', label: 'Margem Proj.', val: `${metrics.projectedMargin.toFixed(1)}%`, tone: 'bg-white border-slate-300 text-slate-900' },
    { key: 'invoicedTotal', label: 'Faturado (NFs)', val: formatBRL(metrics.invoicedTotal), tone: 'bg-slate-50 border-slate-300 text-slate-900' }
  ];

  return (
    <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-1.5">
      {cards.map((c) => (
        <button
          key={c.key}
          type="button"
          onClick={() => onSelectKpi && onSelectKpi(c.key)}
          className={`text-left border rounded-lg p-1.5 transition hover:shadow-xs hover:border-[#0050A5] ${c.tone}`}
        >
          <div className="text-[9px] font-bold uppercase opacity-75 truncate">{c.label}</div>
          <div className="text-[11px] sm:text-xs font-black truncate mt-0.5">{c.val}</div>
        </button>
      ))}
    </div>
  );
}

function DrillDownModal({ drillState, projects, onClose, onNavigateToTab }) {
  if (!drillState) return null;
  const targetProjects = drillState.projectId
    ? projects.filter((p) => p.id === drillState.projectId)
    : projects;

  const titles = {
    grossSale: 'Detalhamento: Venda Bruta Total',
    received: 'Detalhamento: Recebimentos do Cliente',
    toReceive: 'Detalhamento: Saldo a Receber',
    realizedCosts: 'Detalhamento: Custos Realizados',
    forecastCosts: 'Detalhamento: Custos Previstos (A Pagar / A Comprar)',
    realBalance: 'Detalhamento: Saldo Caixa Real',
    projectedProfit: 'Detalhamento: Lucro Projetado',
    projectedMargin: 'Detalhamento: Margem Projetada',
    invoicedTotal: 'Detalhamento: Notas Fiscais Emitidas'
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl border border-slate-300 shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
        <div className="bg-[#041028] text-white px-4 py-2.5 flex items-center justify-between">
          <span className="text-xs font-black uppercase">{titles[drillState.kpiKey] || 'Detalhamento'}</span>
          <button type="button" onClick={onClose}>
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-3 overflow-y-auto divide-y divide-slate-200 text-xs">
          {targetProjects.map((p) => {
            const m = calcProjectMetrics(p);
            const valMap = {
              grossSale: formatBRL(m.grossSale),
              received: formatBRL(m.received),
              toReceive: formatBRL(m.toReceive),
              realizedCosts: formatBRL(m.realizedCosts),
              forecastCosts: formatBRL(m.forecastCosts),
              realBalance: formatBRL(m.realBalance),
              projectedProfit: formatBRL(m.projectedProfit),
              projectedMargin: `${m.projectedMargin.toFixed(1)}%`,
              invoicedTotal: formatBRL(m.invoicedTotal)
            };
            const targetTab =
              drillState.kpiKey === 'invoicedTotal'
                ? 'contabilidade'
                : ['grossSale', 'received', 'toReceive'].includes(drillState.kpiKey)
                ? 'vendas'
                : 'dre';

            return (
              <div key={p.id} className="py-2 flex items-center justify-between gap-2">
                <div>
                  <div className="font-black text-[#0050A5]">{p.nickname}</div>
                  <div className="text-[10.5px] text-slate-600">
                    {p.client} • Etapa: {p.stage}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-black text-slate-900">{valMap[drillState.kpiKey]}</span>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigateToTab(p.id, targetTab);
                    }}
                    className="text-[10px] font-bold bg-[#0050A5] text-white px-2 py-1 rounded"
                  >
                    Abrir
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function AttachmentPreviewModal({ attachment, onClose }) {
  if (!attachment) return null;
  const isImage = (attachment.type || '').startsWith('image/');

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl border border-slate-300 shadow-2xl w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="bg-[#041028] text-white px-4 py-2.5 flex items-center justify-between">
          <span className="text-xs font-black truncate">{attachment.name || 'Visualizador de Anexo'}</span>
          <button type="button" onClick={onClose}>
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 flex-1 overflow-auto flex items-center justify-center bg-slate-100 min-h-[260px]">
          {!attachment.dataUrl ? (
            <div className="text-center text-xs text-slate-600 space-y-1">
              <FileText className="w-8 h-8 mx-auto text-[#0050A5]" />
              <div className="font-bold">{attachment.name}</div>
              <div>Arquivo demonstrativo sem conteúdo binário carregado.</div>
            </div>
          ) : isImage ? (
            <img src={attachment.dataUrl} alt={attachment.name} className="max-h-[70vh] w-auto rounded shadow" />
          ) : (
            <iframe src={attachment.dataUrl} title={attachment.name} className="w-full h-[68vh] border-0 rounded" />
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// VISÃO CONSOLIDADA: PAINEL GERAL (KPIs + COMPOSIÇÃO FINANCEIRA + CARTEIRA)
// ============================================================================
function OverviewPanel({
  projects,
  onSelectProject,
  onOpenNewProject,
  onOpenDrillDown,
  onRequestDeleteProject
}) {
  const totals = useMemo(() => {
    const acc = {
      grossSale: 0,
      received: 0,
      toReceive: 0,
      laborContracted: 0,
      matTotal: 0,
      eqTotal: 0,
      taxesTotal: 0,
      realizedCosts: 0,
      forecastCosts: 0,
      realBalance: 0,
      projectedProfit: 0,
      invoicedTotal: 0
    };
    projects.forEach((p) => {
      const m = calcProjectMetrics(p);
      acc.grossSale += m.grossSale;
      acc.received += m.received;
      acc.toReceive += m.toReceive;
      acc.laborContracted += m.laborContracted;
      acc.matTotal += m.matTotal;
      acc.eqTotal += m.eqTotal;
      acc.taxesTotal += m.taxesTotal;
      acc.realizedCosts += m.realizedCosts;
      acc.forecastCosts += m.forecastCosts;
      acc.realBalance += m.realBalance;
      acc.projectedProfit += m.projectedProfit;
      acc.invoicedTotal += m.invoicedTotal;
    });
    acc.projectedMargin = acc.grossSale > 0 ? (acc.projectedProfit / acc.grossSale) * 100 : 0;
    return acc;
  }, [projects]);

  const base = Math.max(1, totals.grossSale);
  const pctRec = Math.min(100, (totals.received / base) * 100);
  const pctMdo = (totals.laborContracted / base) * 100;
  const pctMat = (totals.matTotal / base) * 100;
  const pctEq = (totals.eqTotal / base) * 100;
  const pctTax = (totals.taxesTotal / base) * 100;
  const totalExpenses = totals.laborContracted + totals.matTotal + totals.eqTotal + totals.taxesTotal;
  const pctExpenses = (totalExpenses / base) * 100;
  const pctProfit = Math.max(0, (totals.projectedProfit / base) * 100);

  return (
    <div className="space-y-2.5">
      <KpiStrip metrics={totals} onSelectKpi={(kpiKey) => onOpenDrillDown({ kpiKey, projectId: null })} />

      {/* Composição Financeira (% sobre Venda Bruta) */}
      <CollapsibleBlock title="Composição Financeira (% sobre Venda Bruta)" icon={PieChart}>
        <div className="space-y-2 text-[11px]">
          <div>
            <div className="flex justify-between font-bold text-slate-800 mb-0.5">
              <span>Venda Bruta</span>
              <span>{formatBRL(totals.grossSale)} (100,0%)</span>
            </div>
            <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
              <div className="h-full bg-[#0050A5]" style={{ width: '100%' }} />
            </div>
          </div>

          <div>
            <div className="flex justify-between font-bold text-emerald-900 mb-0.5">
              <span>Recebido</span>
              <span>{formatBRL(totals.received)} ({pctRec.toFixed(1)}%)</span>
            </div>
            <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
              <div className="h-full bg-emerald-600" style={{ width: `${pctRec}%` }} />
            </div>
          </div>

          <div>
            <div className="flex justify-between font-bold text-slate-800 mb-0.5">
              <span>Despesas (MDO + Materiais + Equipamentos + Impostos)</span>
              <span>{formatBRL(totalExpenses)} ({pctExpenses.toFixed(1)}%)</span>
            </div>
            <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden flex">
              <div className="h-full bg-rose-600" style={{ width: `${Math.min(100, pctMdo)}%` }} title="Mão de Obra" />
              <div className="h-full bg-amber-500" style={{ width: `${Math.min(100, pctMat)}%` }} title="Materiais" />
              <div className="h-full bg-cyan-600" style={{ width: `${Math.min(100, pctEq)}%` }} title="Equipamentos" />
              <div className="h-full bg-purple-600" style={{ width: `${Math.min(100, pctTax)}%` }} title="Impostos" />
            </div>
            <div className="flex flex-wrap gap-3 text-[10px] text-slate-600 mt-1">
              <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-full bg-rose-600 inline-block" /> MDO: {formatBRL(totals.laborContracted)} ({pctMdo.toFixed(1)}%)</span>
              <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-full bg-amber-500 inline-block" /> Mat.: {formatBRL(totals.matTotal)} ({pctMat.toFixed(1)}%)</span>
              <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-full bg-cyan-600 inline-block" /> Equip.: {formatBRL(totals.eqTotal)} ({pctEq.toFixed(1)}%)</span>
              <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-full bg-purple-600 inline-block" /> Imp.: {formatBRL(totals.taxesTotal)} ({pctTax.toFixed(1)}%)</span>
            </div>
          </div>

          <div>
            <div className="flex justify-between font-bold text-indigo-950 mb-0.5">
              <span>Lucro Projetado</span>
              <span>{formatBRL(totals.projectedProfit)} ({totals.projectedMargin.toFixed(1)}%)</span>
            </div>
            <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
              <div className="h-full bg-indigo-600" style={{ width: `${Math.min(100, pctProfit)}%` }} />
            </div>
          </div>
        </div>
      </CollapsibleBlock>

      {/* Carteira de Obras */}
      <CollapsibleBlock
        title={`Carteira de Obras (${projects.length})`}
        icon={Building2}
        darkHeader
        bodyClassName="p-0"
        rightContent={
          <button
            type="button"
            onClick={onOpenNewProject}
            className="text-[10.5px] font-black bg-[#00A2C9] hover:bg-cyan-400 text-[#041028] px-2.5 py-0.5 rounded flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Nova Obra
          </button>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-[11px] border-collapse">
            <thead className="bg-slate-100 text-[10px] uppercase text-slate-700 border-b border-slate-300">
              <tr>
                <th className="py-1.5 px-2.5 text-left w-[38%] min-w-[230px]">Obra / Cliente</th>
                <th className="py-1.5 px-2 text-left">Etapa</th>
                <th className="py-1.5 px-2 text-right">Venda Bruta</th>
                <th className="py-1.5 px-2 text-right">Recebido</th>
                <th className="py-1.5 px-2 text-right">Lucro Proj.</th>
                <th className="py-1.5 px-2 text-center">Avanço</th>
                <th className="py-1.5 px-2 text-center">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {projects.map((p) => {
                const m = calcProjectMetrics(p);
                return (
                  <tr key={p.id} className="hover:bg-blue-50/40">
                    <td className="py-1.5 px-2.5 text-[10px]">
                      <button
                        type="button"
                        onClick={() => onSelectProject(p.id)}
                        className="font-bold text-[#0050A5] hover:underline text-left block"
                      >
                        {p.nickname}
                      </button>
                      <span className="text-slate-600">{p.client} • {p.neighborhood || p.address}</span>
                    </td>
                    <td className="py-1.5 px-2 text-[10px] font-semibold text-slate-800">{p.stage}</td>
                    <td className="py-1.5 px-2 text-right font-bold">{formatBRL(m.grossSale)}</td>
                    <td className="py-1.5 px-2 text-right text-emerald-800 font-bold">{formatBRL(m.received)}</td>
                    <td className="py-1.5 px-2 text-right text-[#0050A5] font-black">{formatBRL(m.projectedProfit)}</td>
                    <td className="py-1.5 px-2 text-center">
                      <MiniRing pct={m.pctStage} size={26} stroke={3} color="#0050A5" />
                    </td>
                    <td className="py-1.5 px-2 text-center whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onSelectProject(p.id)}
                        className="text-[10px] font-bold bg-[#0050A5] text-white px-2 py-0.5 rounded mr-1"
                      >
                        Abrir
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestDeleteProject(p)}
                        className="text-slate-400 hover:text-rose-700 p-0.5 align-middle"
                        title="Excluir obra"
                      >
                        <Trash2 className="w-3.5 h-3.5 inline" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </CollapsibleBlock>
    </div>
  );
}

// ============================================================================
// VISÃO CONSOLIDADA: GESTÃO FINANCEIRA (DRE CONSOLIDADO DA CARTEIRA)
// ============================================================================
function GestaoFinanceiraView({ projects, onOpenProjectTab }) {
  const rows = projects.map((p) => ({ project: p, metrics: calcProjectMetrics(p) }));
  const tot = rows.reduce(
    (acc, r) => ({
      grossSale: acc.grossSale + r.metrics.grossSale,
      received: acc.received + r.metrics.received,
      realizedCosts: acc.realizedCosts + r.metrics.realizedCosts,
      forecastCosts: acc.forecastCosts + r.metrics.forecastCosts,
      projectedProfit: acc.projectedProfit + r.metrics.projectedProfit
    }),
    { grossSale: 0, received: 0, realizedCosts: 0, forecastCosts: 0, projectedProfit: 0 }
  );

  return (
    <CollapsibleBlock title="Gestão Financeira & DRE Consolidado por Obra" icon={PieChart} darkHeader bodyClassName="p-0">
      <div className="overflow-x-auto">
        <table className="w-full text-[11px] border-collapse">
          <thead className="bg-slate-100 text-[10px] uppercase text-slate-700 border-b border-slate-300">
            <tr>
              <th className="py-2 px-2.5 text-left">Obra</th>
              <th className="py-2 px-2 text-right">Venda Bruta</th>
              <th className="py-2 px-2 text-right">Recebido</th>
              <th className="py-2 px-2 text-right">Custo Realizado</th>
              <th className="py-2 px-2 text-right">Custo Previsto</th>
              <th className="py-2 px-2 text-right">Lucro Projetado</th>
              <th className="py-2 px-2 text-right">Margem</th>
              <th className="py-2 px-2 text-center">DRE</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {rows.map(({ project: p, metrics: m }) => (
              <tr key={p.id} className="hover:bg-blue-50/40">
                <td className="py-1.5 px-2.5 font-bold text-[#0050A5]">{p.nickname}</td>
                <td className="py-1.5 px-2 text-right font-semibold">{formatBRL(m.grossSale)}</td>
                <td className="py-1.5 px-2 text-right text-emerald-800 font-semibold">{formatBRL(m.received)}</td>
                <td className="py-1.5 px-2 text-right text-rose-700">{formatBRL(m.realizedCosts)}</td>
                <td className="py-1.5 px-2 text-right text-amber-800">{formatBRL(m.forecastCosts)}</td>
                <td className="py-1.5 px-2 text-right font-black text-[#041028]">{formatBRL(m.projectedProfit)}</td>
                <td className="py-1.5 px-2 text-right font-bold">{m.projectedMargin.toFixed(1)}%</td>
                <td className="py-1.5 px-2 text-center">
                  <button
                    type="button"
                    onClick={() => onOpenProjectTab(p.id, 'dre')}
                    className="text-[10px] font-bold bg-[#0050A5] text-white px-2 py-0.5 rounded"
                  >
                    Ver DRE
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="bg-blue-50 font-black text-[#041028] border-t-2 border-slate-300">
            <tr>
              <td className="py-2 px-2.5">TOTAL CARTEIRA</td>
              <td className="py-2 px-2 text-right">{formatBRL(tot.grossSale)}</td>
              <td className="py-2 px-2 text-right text-emerald-800">{formatBRL(tot.received)}</td>
              <td className="py-2 px-2 text-right text-rose-700">{formatBRL(tot.realizedCosts)}</td>
              <td className="py-2 px-2 text-right text-amber-800">{formatBRL(tot.forecastCosts)}</td>
              <td className="py-2 px-2 text-right">{formatBRL(tot.projectedProfit)}</td>
              <td className="py-2 px-2 text-right">
                {tot.grossSale > 0 ? ((tot.projectedProfit / tot.grossSale) * 100).toFixed(1) : '0.0'}%
              </td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>
    </CollapsibleBlock>
  );
}

// ============================================================================
// VISÃO CONSOLIDADA: GESTÃO DE PRAZOS (COM DRILL-DOWN DA OBRA POR ETAPA)
// ============================================================================
function GestaoPrazosView({ projects, onOpenProjectTab }) {
  const [expandedProjectIds, setExpandedProjectIds] = useState({});
  const today = todayISO();

  const toggleProjectDrill = (projId) => {
    setExpandedProjectIds((prev) => ({ ...prev, [projId]: !prev[projId] }));
  };

  const getProjectStages = (p) => {
    if (Array.isArray(p.stageSchedule) && p.stageSchedule.length > 0) {
      return p.stageSchedule;
    }
    if (Array.isArray(p.stageHistory) && p.stageHistory.length > 0) {
      return [...p.stageHistory].reverse().map((h, idx, arr) => ({
        id: h.id || `ss-mig-${idx}`,
        stage: h.stage,
        startDate: h.date || '',
        forecastDays: '',
        forecastEndDate: '',
        endDate:
          idx < arr.length - 1
            ? arr[idx + 1].date || ''
            : p.stage === 'Concluída'
            ? h.date || ''
            : '',
        status:
          idx < arr.length - 1 || p.stage === 'Concluída' ? 'Concluída' : 'Em Andamento',
        notes: h.notes || ''
      }));
    }
    return [];
  };

  return (
    <CollapsibleBlock title="Gestão Consolidada de Prazos & Etapas (Clique na Obra para Drill-Down)" icon={Clock} darkHeader bodyClassName="p-0">
      <div className="overflow-x-auto">
        <table className="w-full text-[11px] border-collapse">
          <thead className="bg-slate-100 text-[10px] uppercase text-slate-700 border-b border-slate-300">
            <tr>
              <th className="py-2 px-2.5 text-left">Obra (Drill-Down Etapas)</th>
              <th className="py-2 px-2 text-left">Etapa Atual</th>
              <th className="py-2 px-2 text-center">Início</th>
              <th className="py-2 px-2 text-center">Prazo</th>
              <th className="py-2 px-2 text-center">Previsão Término</th>
              <th className="py-2 px-2 text-center">Avanço Etapa</th>
              <th className="py-2 px-2 text-center">Checklist</th>
              <th className="py-2 px-2 text-center">Status Prazo</th>
              <th className="py-2 px-2 text-center">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {projects.map((p) => {
              const m = calcProjectMetrics(p);
              const isExpanded = !!expandedProjectIds[p.id];
              const stages = getProjectStages(p);

              return (
                <React.Fragment key={p.id}>
                  <tr
                    onClick={() => toggleProjectDrill(p.id)}
                    className={`cursor-pointer transition ${
                      isExpanded ? 'bg-blue-50/80' : 'hover:bg-blue-50/40'
                    }`}
                  >
                    <td className="py-1.5 px-2.5">
                      <div className="flex items-center gap-1.5">
                        <span className="w-4 h-4 rounded bg-white border border-slate-300 flex items-center justify-center text-[11px] font-black text-[#0050A5] shrink-0">
                          {isExpanded ? '−' : '+'}
                        </span>
                        <div>
                          <div className="font-black text-[#0050A5]">{p.nickname}</div>
                          <div className="text-[9.5px] text-slate-500">
                            {stages.length} {stages.length === 1 ? 'etapa registrada' : 'etapas registradas'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-1.5 px-2 font-semibold">{p.stage}</td>
                    <td className="py-1.5 px-2 text-center">{formatDateBR(p.startDate)}</td>
                    <td className="py-1.5 px-2 text-center">{p.deadlineDays}d {p.deadlineType}</td>
                    <td className="py-1.5 px-2 text-center font-bold">{formatDateBR(m.estimatedEndDate)}</td>
                    <td className="py-1.5 px-2 text-center font-bold">{m.pctStage}%</td>
                    <td className="py-1.5 px-2 text-center">{m.pctChecklist}%</td>
                    <td className="py-1.5 px-2 text-center">
                      {p.stage === 'Concluída' ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">Concluída</span>
                      ) : m.isOverdue ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-100 text-rose-800">
                          Atrasada (+{m.daysOverdue}d)
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-100 text-cyan-900">
                          {m.daysRemaining}d restantes
                        </span>
                      )}
                    </td>
                    <td
                      className="py-1.5 px-2 text-center whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => toggleProjectDrill(p.id)}
                        className="text-[10px] font-bold bg-white border border-slate-300 hover:border-[#0050A5] text-[#0050A5] px-2 py-0.5 rounded mr-1"
                      >
                        {isExpanded ? 'Ocultar' : 'Etapas'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenProjectTab(p.id, 'onepage')}
                        className="text-[10px] font-bold bg-[#0050A5] text-white px-2 py-0.5 rounded"
                      >
                        Abrir Obra
                      </button>
                    </td>
                  </tr>

                  {isExpanded && (
                    <tr className="bg-slate-50/90">
                      <td colSpan={9} className="p-2.5 pl-6 border-t border-blue-200">
                        <div className="bg-white border border-blue-200 rounded-lg overflow-hidden shadow-2xs">
                          <div className="bg-blue-50/90 px-3 py-1.5 border-b border-blue-200 flex items-center justify-between">
                            <span className="text-[10.5px] font-black text-[#041028] uppercase">
                              Cronograma Detalhado por Etapa — {p.nickname}
                            </span>
                            <button
                              type="button"
                              onClick={() => onOpenProjectTab(p.id, 'onepage')}
                              className="text-[10px] font-bold text-[#0050A5] hover:underline"
                            >
                              Editar datas na aba 1 Página →
                            </button>
                          </div>

                          {stages.length === 0 ? (
                            <div className="p-3 text-center text-[11px] text-slate-500">
                              Nenhuma etapa registrada no cronograma desta obra ainda.
                            </div>
                          ) : (
                            <div className="overflow-x-auto">
                              <table className="w-full text-[10.5px] border-collapse">
                                <thead className="bg-slate-100 text-[9.5px] uppercase text-slate-600 border-b border-slate-200">
                                  <tr>
                                    <th className="py-1 px-2.5 text-left">Etapa</th>
                                    <th className="py-1 px-2 text-center">Data Início</th>
                                    <th className="py-1 px-2 text-right">Prev. (Dias)</th>
                                    <th className="py-1 px-2 text-center">Previsão Prazo</th>
                                    <th className="py-1 px-2 text-center">Data Término</th>
                                    <th className="py-1 px-2 text-center">Dias Etapa</th>
                                    <th className="py-1 px-2 text-center">Situação / Desvio</th>
                                    <th className="py-1 px-2.5 text-left">Observação</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200">
                                  {stages.map((st) => {
                                    const refEnd = st.endDate || (st.startDate ? today : '');
                                    const elapsedDays =
                                      st.startDate && refEnd
                                        ? Math.max(1, diffDaysBetween(st.startDate, refEnd) + 1)
                                        : null;
                                    const forecastDaysNum =
                                      st.forecastDays !== '' &&
                                      st.forecastDays !== null &&
                                      !Number.isNaN(Number(st.forecastDays))
                                        ? Number(st.forecastDays)
                                        : st.startDate && st.forecastEndDate
                                        ? Math.max(1, diffDaysBetween(st.startDate, st.forecastEndDate) + 1)
                                        : null;

                                    let delayDays = 0;
                                    if (st.forecastEndDate) {
                                      const compareDate = st.endDate || today;
                                      delayDays = diffDaysBetween(st.forecastEndDate, compareDate);
                                    } else if (elapsedDays !== null && forecastDaysNum !== null) {
                                      delayDays = elapsedDays - forecastDaysNum;
                                    }

                                    const isDone = Boolean(st.endDate);
                                    const isStarted = Boolean(st.startDate);

                                    return (
                                      <tr key={st.id} className="hover:bg-blue-50/30">
                                        <td className="py-1 px-2.5 font-bold text-slate-900">{st.stage}</td>
                                        <td className="py-1 px-2 text-center">{formatDateBR(st.startDate)}</td>
                                        <td className="py-1 px-2 text-right font-semibold">
                                          {forecastDaysNum !== null ? `${forecastDaysNum}d` : '—'}
                                        </td>
                                        <td className="py-1 px-2 text-center">{formatDateBR(st.forecastEndDate)}</td>
                                        <td className="py-1 px-2 text-center font-semibold">{formatDateBR(st.endDate)}</td>
                                        <td className="py-1 px-2 text-center font-black text-[#0050A5]">
                                          {elapsedDays !== null
                                            ? `${elapsedDays} ${elapsedDays === 1 ? 'dia' : 'dias'}${!isDone ? ' (em curso)' : ''}`
                                            : '—'}
                                        </td>
                                        <td className="py-1 px-2 text-center">
                                          {isDone ? (
                                            delayDays > 0 ? (
                                              <span className="text-[9.5px] font-black px-1.5 py-0.5 rounded bg-amber-100 text-amber-900">
                                                Concluída (+{delayDays}d)
                                              </span>
                                            ) : (
                                              <span className="text-[9.5px] font-black px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                                                Concluída no Prazo
                                              </span>
                                            )
                                          ) : isStarted ? (
                                            delayDays > 0 ? (
                                              <span className="text-[9.5px] font-black px-1.5 py-0.5 rounded bg-rose-100 text-rose-800">
                                                Atrasada (+{delayDays}d)
                                              </span>
                                            ) : (
                                              <span className="text-[9.5px] font-black px-1.5 py-0.5 rounded bg-cyan-100 text-cyan-900">
                                                Em Andamento
                                              </span>
                                            )
                                          ) : (
                                            <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                                              Aguardando
                                            </span>
                                          )}
                                        </td>
                                        <td className="py-1 px-2.5 text-slate-600">{st.notes || '—'}</td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </CollapsibleBlock>
  );
}

// ============================================================================
// VISÃO CONSOLIDADA: GESTÃO DE MATERIAIS & EQUIPAMENTOS
// ============================================================================
function GestaoMateriaisView({ projects, onOpenProjectTab }) {
  const [catFilter, setCatFilter] = useState('todos'); // 'todos' | 'Materiais' | 'Equipamentos'
  const [statusFilter, setStatusFilter] = useState('todos');
  const [projectFilter, setProjectFilter] = useState('__todos__');
  const [supplierFilter, setSupplierFilter] = useState('__todos__');
  const [dateField, setDateField] = useState('date'); // 'date' | 'deliveryDate'
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [copiedWpp, setCopiedWpp] = useState(false);

  const allItems = useMemo(() => {
    const list = [];
    projects.forEach((p) => {
      (p.materials || []).forEach((it) => {
        list.push({
          ...it,
          category: 'Materiais',
          tabKey: 'materiais',
          projectId: p.id,
          projectName: p.nickname,
          computedTotal: getSupplyRowTotal(it)
        });
      });
      (p.equipment || []).forEach((it) => {
        list.push({
          ...it,
          category: 'Equipamentos',
          tabKey: 'equipamentos',
          projectId: p.id,
          projectName: p.nickname,
          computedTotal: getSupplyRowTotal(it)
        });
      });
    });
    return list;
  }, [projects]);

  const suppliers = useMemo(() => {
    const s = new Set();
    allItems.forEach((i) => {
      if ((i.supplier || '').trim()) s.add(i.supplier.trim());
    });
    return Array.from(s).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [allItems]);

  const filtered = useMemo(() => {
    return allItems.filter((it) => {
      if (catFilter !== 'todos' && it.category !== catFilter) return false;
      if (statusFilter !== 'todos' && it.status !== statusFilter) return false;
      if (projectFilter !== '__todos__' && it.projectId !== projectFilter) return false;
      if (supplierFilter !== '__todos__' && (it.supplier || '').trim() !== supplierFilter) return false;
      const refDate = it[dateField] || '';
      if (dateFrom && (!refDate || refDate < dateFrom)) return false;
      if (dateTo && (!refDate || refDate > dateTo)) return false;
      return true;
    });
  }, [allItems, catFilter, statusFilter, projectFilter, supplierFilter, dateField, dateFrom, dateTo]);

  const summary = useMemo(() => {
    let gastos = 0;
    let entregue = 0;
    let compradoAEntregar = 0;
    let aGastar = 0;
    let totalMat = 0;
    let totalEq = 0;

    filtered.forEach((it) => {
      const v = it.computedTotal;
      if (it.status === 'Entregue') {
        gastos += v;
        entregue += v;
      } else if (it.status === 'Comprado Não Entregue') {
        gastos += v;
        compradoAEntregar += v;
      } else {
        aGastar += v;
      }
      if (it.category === 'Materiais') totalMat += v;
      else totalEq += v;
    });
    return { gastos, entregue, compradoAEntregar, aGastar, totalMat, totalEq, total: gastos + aGastar };
  }, [filtered]);

  const handleCopyWpp = async () => {
    if (filtered.length === 0) return;
    const lines = [
      '*LAZERTEC PISCINAS — GESTÃO DE MATERIAIS & EQUIPAMENTOS*',
      ...filtered.map(
        (it, i) =>
          `${i + 1}. [${it.projectName}] ${it.quantity || 1}x ${it.item}${it.supplier ? ` (${it.supplier})` : ''} — ${it.status} — *${formatBRL(it.computedTotal)}*`
      ),
      '',
      `*Total Filtrado: ${formatBRL(summary.total)}*`
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
    } catch {
      const ta = document.createElement('textarea');
      ta.value = lines.join('\n');
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedWpp(true);
    setTimeout(() => setCopiedWpp(false), 2000);
  };

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
        <div className="bg-emerald-50 border border-emerald-300 rounded-lg p-2">
          <div className="text-[9.5px] font-bold uppercase text-emerald-800">Valores Gastos</div>
          <div className="text-xs sm:text-sm font-black text-emerald-950">{formatBRL(summary.gastos)}</div>
        </div>
        <div className="bg-white border border-slate-300 rounded-lg p-2">
          <div className="text-[9.5px] font-bold uppercase text-slate-600">Entregue na Obra</div>
          <div className="text-xs sm:text-sm font-black text-slate-900">{formatBRL(summary.entregue)}</div>
        </div>
        <div className="bg-cyan-50 border border-cyan-300 rounded-lg p-2">
          <div className="text-[9.5px] font-bold uppercase text-cyan-900">Comprado (A Entregar)</div>
          <div className="text-xs sm:text-sm font-black text-cyan-950">{formatBRL(summary.compradoAEntregar)}</div>
        </div>
        <div className="bg-amber-50 border border-amber-300 rounded-lg p-2">
          <div className="text-[9.5px] font-bold uppercase text-amber-800">A Gastar (Previsão)</div>
          <div className="text-xs sm:text-sm font-black text-amber-950">{formatBRL(summary.aGastar)}</div>
        </div>
        <div className="bg-white border border-slate-300 rounded-lg p-2">
          <div className="text-[9.5px] font-bold uppercase text-slate-600">Mat. / Equip.</div>
          <div className="text-[11px] font-black text-slate-900">
            {formatBRL(summary.totalMat)} / {formatBRL(summary.totalEq)}
          </div>
        </div>
        <div className="bg-blue-50 border border-blue-300 rounded-lg p-2">
          <div className="text-[9.5px] font-bold uppercase text-[#0050A5]">Total Geral</div>
          <div className="text-xs sm:text-sm font-black text-[#041028]">{formatBRL(summary.total)}</div>
        </div>
      </div>

      <CollapsibleBlock title="Filtros por Categoria, Status, Obra, Fornecedor e Período" icon={Filter}>
        <div className="grid grid-cols-2 sm:grid-cols-7 gap-1.5 text-xs">
          <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="border border-slate-300 rounded px-2 py-1 font-bold">
            <option value="todos">Mat. + Equip.</option>
            <option value="Materiais">Só Materiais</option>
            <option value="Equipamentos">Só Equipamentos</option>
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="border border-slate-300 rounded px-2 py-1 font-bold">
            <option value="todos">Todos Status</option>
            {ITEM_STATUSES.map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
          <select value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)} className="border border-slate-300 rounded px-2 py-1">
            <option value="__todos__">Todas as Obras</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.nickname}</option>
            ))}
          </select>
          <select value={supplierFilter} onChange={(e) => setSupplierFilter(e.target.value)} className="border border-slate-300 rounded px-2 py-1">
            <option value="__todos__">Todos Fornecedores</option>
            {suppliers.map((sup) => (
              <option key={sup} value={sup}>{sup}</option>
            ))}
          </select>
          <select value={dateField} onChange={(e) => setDateField(e.target.value)} className="border border-slate-300 rounded px-2 py-1">
            <option value="date">Data Compra</option>
            <option value="deliveryDate">Data Entrega</option>
          </select>
          <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="border border-slate-300 rounded px-1.5 py-1 text-[11px]" />
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="border border-slate-300 rounded px-1.5 py-1 text-[11px]" />
        </div>
      </CollapsibleBlock>

      <CollapsibleBlock
        title={`Itens Consolidados (${filtered.length})`}
        icon={Package}
        darkHeader
        bodyClassName="p-0"
        rightContent={
          <button
            type="button"
            onClick={handleCopyWpp}
            className="text-[10.5px] font-black bg-emerald-600 hover:bg-emerald-700 text-white px-2 py-0.5 rounded flex items-center gap-1"
          >
            <Copy className="w-3 h-3" /> {copiedWpp ? 'Copiado!' : 'WhatsApp'}
          </button>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-[11px] border-collapse">
            <thead className="bg-slate-100 text-[10px] uppercase text-slate-700 border-b border-slate-300">
              <tr>
                <th className="py-1.5 px-2 text-left">Obra</th>
                <th className="py-1.5 px-2 text-left">Tipo</th>
                <th className="py-1.5 px-2 text-left">Item</th>
                <th className="py-1.5 px-2 text-left">Fornecedor</th>
                <th className="py-1.5 px-2 text-left">Status</th>
                <th className="py-1.5 px-2 text-right">Valor Total</th>
                <th className="py-1.5 px-2 text-center">Compra</th>
                <th className="py-1.5 px-2 text-center">Entrega</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filtered.map((it) => (
                <tr key={`${it.projectId}-${it.id}`} className="hover:bg-blue-50/40">
                  <td className="py-1 px-2">
                    <button
                      type="button"
                      onClick={() => onOpenProjectTab(it.projectId, it.tabKey)}
                      className="font-bold text-[#0050A5] hover:underline text-left"
                    >
                      {it.projectName}
                    </button>
                  </td>
                  <td className="py-1 px-2 text-[10px] font-bold">{it.category}</td>
                  <td className="py-1 px-2">{it.item}</td>
                  <td className="py-1 px-2 text-slate-700">{it.supplier || '—'}</td>
                  <td className="py-1 px-2">{it.status}</td>
                  <td className="py-1 px-2 text-right font-black text-[#0050A5]">{formatBRL(it.computedTotal)}</td>
                  <td className="py-1 px-2 text-center">{formatDateBR(it.date)}</td>
                  <td className="py-1 px-2 text-center">{formatDateBR(it.deliveryDate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CollapsibleBlock>
    </div>
  );
}

// ============================================================================
// VISÃO CONSOLIDADA: GESTÃO DE MÃO DE OBRA (CONTA-CORRENTE EMPREITEIROS)
// ============================================================================
function GestaoMaoDeObraView({
  projects,
  contractorPayments,
  onAddStandaloneEntry,
  onDeleteStandaloneEntry,
  currentUser,
  onOpenProjectTab
}) {
  const [selectedContractor, setSelectedContractor] = useState(
    currentUser?.isMaster ? '__todos__' : currentUser?.matchName || '__todos__'
  );
  const [entryContractor, setEntryContractor] = useState(currentUser?.matchName || '');
  const [entryType, setEntryType] = useState('debito');
  const [entryDate, setEntryDate] = useState(todayISO());
  const [entryDesc, setEntryDesc] = useState('');
  const [entryVal, setEntryVal] = useState('');

  const ledger = useMemo(() => {
    const entries = [];
    projects.forEach((p) => {
      (p.laborGroups || []).forEach((g) => {
        const contractor = (g.contractor || 'Sem Empreiteiro').trim();
        const agreed =
          (Number(g.budget) || 0) +
          (g.additions || []).reduce((s, a) => s + (Number(a.value) || 0), 0);
        if (agreed > 0) {
          entries.push({
            id: `cred-${p.id}-${g.id}`,
            contractor,
            date: g.startDate || p.startDate || '',
            type: 'credito',
            projectId: p.id,
            projectName: p.nickname,
            description: `Contrato: ${g.name}`,
            value: agreed
          });
        }
        (g.payments || []).forEach((pay) => {
          entries.push({
            id: `deb-${p.id}-${pay.id}`,
            contractor,
            date: pay.date || '',
            type: 'debito',
            projectId: p.id,
            projectName: p.nickname,
            description: `${g.name} — ${pay.description}`,
            value: Number(pay.value) || 0
          });
        });
      });
    });

    (contractorPayments || []).forEach((cp) => {
      entries.push({
        id: cp.id,
        contractor: (cp.contractor || 'Sem Empreiteiro').trim(),
        date: cp.date || '',
        type: cp.type || 'debito',
        projectId: null,
        projectName: 'Lançamento Geral',
        description: cp.description,
        value: Number(cp.value) || 0,
        standalone: true
      });
    });

    return entries;
  }, [projects, contractorPayments]);

  const contractorsList = useMemo(() => {
    const s = new Set();
    ledger.forEach((e) => {
      if (e.contractor) s.add(e.contractor);
    });
    return Array.from(s).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [ledger]);

  const filteredEntries = useMemo(() => {
    return ledger.filter((e) => {
      if (!currentUser?.isMaster && currentUser?.matchName) {
        return normalizeText(e.contractor).includes(normalizeText(currentUser.matchName));
      }
      if (selectedContractor !== '__todos__') {
        return e.contractor === selectedContractor;
      }
      return true;
    });
  }, [ledger, selectedContractor, currentUser]);

  const totals = useMemo(() => {
    const creditos = filteredEntries
      .filter((e) => e.type === 'credito')
      .reduce((s, e) => s + e.value, 0);
    const debitos = filteredEntries
      .filter((e) => e.type === 'debito')
      .reduce((s, e) => s + e.value, 0);
    return { creditos, debitos, saldo: creditos - debitos };
  }, [filteredEntries]);

  const handleAddStandalone = (e) => {
    e.preventDefault();
    const val = Number(entryVal);
    if (!entryContractor.trim() || !entryDesc.trim() || val <= 0) return;
    onAddStandaloneEntry({
      id: `cp-${Date.now()}`,
      contractor: entryContractor.trim(),
      type: entryType,
      date: entryDate,
      description: entryDesc.trim(),
      value: val
    });
    setEntryDesc('');
    setEntryVal('');
  };

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-3 gap-2">
        <div className="bg-blue-50 border border-blue-300 rounded-lg p-2">
          <div className="text-[9.5px] font-bold uppercase text-[#0050A5]">Total Acordado (Créditos)</div>
          <div className="text-xs sm:text-sm font-black text-[#041028]">{formatBRL(totals.creditos)}</div>
        </div>
        <div className="bg-emerald-50 border border-emerald-300 rounded-lg p-2">
          <div className="text-[9.5px] font-bold uppercase text-emerald-800">Total Pago (Débitos)</div>
          <div className="text-xs sm:text-sm font-black text-emerald-950">{formatBRL(totals.debitos)}</div>
        </div>
        <div className="bg-amber-50 border border-amber-300 rounded-lg p-2">
          <div className="text-[9.5px] font-bold uppercase text-amber-800">Saldo a Pagar</div>
          <div className="text-xs sm:text-sm font-black text-amber-950">{formatBRL(totals.saldo)}</div>
        </div>
      </div>

      {currentUser?.isMaster && (
        <CollapsibleBlock title="Lançar Pagamento ou Crédito Avulso (Sem Obra Específica)" icon={Plus}>
          <form onSubmit={handleAddStandalone} className="grid grid-cols-2 sm:grid-cols-12 gap-1.5 text-xs">
            <input
              type="text"
              placeholder="Empreiteiro..."
              value={entryContractor}
              onChange={(e) => setEntryContractor(e.target.value)}
              className="sm:col-span-3 border border-slate-300 rounded px-2 py-1"
            />
            <select
              value={entryType}
              onChange={(e) => setEntryType(e.target.value)}
              className="sm:col-span-2 border border-slate-300 rounded px-2 py-1 font-bold"
            >
              <option value="debito">Pagamento (Débito)</option>
              <option value="credito">Crédito / Bônus</option>
            </select>
            <input
              type="date"
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
              className="sm:col-span-2 border border-slate-300 rounded px-2 py-1"
            />
            <input
              type="text"
              placeholder="Descrição..."
              value={entryDesc}
              onChange={(e) => setEntryDesc(e.target.value)}
              className="sm:col-span-3 border border-slate-300 rounded px-2 py-1"
            />
            <input
              type="number"
              step="0.01"
              placeholder="Valor R$"
              value={entryVal}
              onChange={(e) => setEntryVal(e.target.value)}
              className="sm:col-span-1 border border-slate-300 rounded px-1.5 py-1 font-bold"
            />
            <button type="submit" className="sm:col-span-1 bg-[#0050A5] text-white font-bold rounded py-1">
              Lançar
            </button>
          </form>
        </CollapsibleBlock>
      )}

      <CollapsibleBlock
        title={`Extrato Conta-Corrente Mão de Obra (${filteredEntries.length})`}
        icon={Wallet}
        darkHeader
        bodyClassName="p-0"
        rightContent={
          currentUser?.isMaster && (
            <select
              value={selectedContractor}
              onChange={(e) => setSelectedContractor(e.target.value)}
              className="dark-field text-[10.5px] font-bold bg-[#0d1f44] text-white border border-cyan-400/50 rounded px-2 py-0.5"
            >
              <option value="__todos__">Todos Empreiteiros</option>
              {contractorsList.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          )
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-[11px] border-collapse">
            <thead className="bg-slate-100 text-[10px] uppercase text-slate-700 border-b border-slate-300">
              <tr>
                <th className="py-1.5 px-2 text-left">Data</th>
                <th className="py-1.5 px-2 text-left">Empreiteiro</th>
                <th className="py-1.5 px-2 text-left">Obra</th>
                <th className="py-1.5 px-2 text-left">Descrição</th>
                <th className="py-1.5 px-2 text-right">Crédito</th>
                <th className="py-1.5 px-2 text-right">Débito (Pago)</th>
                <th className="py-1.5 px-1 text-center"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredEntries.map((e) => (
                <tr key={e.id} className="hover:bg-blue-50/40">
                  <td className="py-1 px-2 whitespace-nowrap">{formatDateBR(e.date)}</td>
                  <td className="py-1 px-2 font-bold">{e.contractor}</td>
                  <td className="py-1 px-2">
                    {e.projectId ? (
                      <button
                        type="button"
                        onClick={() => onOpenProjectTab(e.projectId, 'mao_de_obra')}
                        className="text-[#0050A5] font-bold hover:underline text-left"
                      >
                        {e.projectName}
                      </button>
                    ) : (
                      <span className="text-slate-500">{e.projectName}</span>
                    )}
                  </td>
                  <td className="py-1 px-2">{e.description}</td>
                  <td className="py-1 px-2 text-right font-bold text-[#0050A5]">
                    {e.type === 'credito' ? formatBRL(e.value) : '—'}
                  </td>
                  <td className="py-1 px-2 text-right font-bold text-emerald-800">
                    {e.type === 'debito' ? formatBRL(e.value) : '—'}
                  </td>
                  <td className="py-1 px-1 text-center">
                    {e.standalone && currentUser?.isMaster && (
                      <button
                        type="button"
                        onClick={() => onDeleteStandaloneEntry(e.id)}
                        className="text-slate-400 hover:text-rose-700"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CollapsibleBlock>
    </div>
  );
}

// ============================================================================
// USUÁRIOS & PERFIS DE ACESSO (PERMISSÕES GRANULARES)
// ============================================================================
const SYSTEM_USERS = [
  {
    id: 'diretoria-guilherme',
    login: 'Diretoria: Guilherme',
    password: '123mudar',
    isMaster: true,
    allProjects: true,
    canViewGestaoMdo: true,
    canViewGestaoMateriais: true,
    matchName: '',
    checklistFilter: null,
    allowedTabs: [
      'onepage',
      'cadastro',
      'vendas',
      'mao_de_obra',
      'materiais',
      'solicitacao',
      'checklists',
      'equipamentos',
      'contabilidade',
      'dre'
    ]
  },
  {
    id: 'compras-edelson',
    login: 'Compras: Edelson',
    password: '123mudar',
    isMaster: false,
    allProjects: true,
    canViewGestaoMdo: false,
    canViewGestaoMateriais: true,
    matchName: '',
    checklistFilter: null,
    allowedTabs: ['cadastro', 'materiais', 'solicitacao', 'checklists', 'equipamentos']
  },
  {
    id: 'empreiteiro-ismael',
    login: 'Empreiteiro: Ismael',
    password: '123mudar',
    isMaster: false,
    allProjects: false,
    canViewGestaoMdo: true,
    canViewGestaoMateriais: false,
    matchName: 'Ismael',
    checklistFilter: null,
    allowedTabs: ['cadastro', 'solicitacao', 'checklists']
  },
  {
    id: 'empreiteiro-nino',
    login: 'Empreiteiro: Nino',
    password: '123mudar',
    isMaster: false,
    allProjects: false,
    canViewGestaoMdo: true,
    canViewGestaoMateriais: false,
    matchName: 'Nino',
    checklistFilter: null,
    allowedTabs: ['cadastro', 'solicitacao', 'checklists']
  },
  {
    id: 'montagem-aristeu',
    login: 'Montagem: Aristeu',
    password: '123mudar',
    isMaster: false,
    allProjects: false,
    canViewGestaoMdo: true,
    canViewGestaoMateriais: false,
    matchName: 'Aristeu',
    checklistFilter: 'Revestimento',
    allowedTabs: ['cadastro', 'solicitacao', 'equipamentos', 'checklists']
  },
  {
    id: 'revestimento-lucicleuson',
    login: 'Revestimento: Lucicleuson',
    password: '123mudar',
    isMaster: false,
    allProjects: false,
    canViewGestaoMdo: true,
    canViewGestaoMateriais: false,
    matchName: 'Lucicleuson',
    checklistFilter: 'Revestimento',
    allowedTabs: ['cadastro', 'solicitacao', 'checklists']
  }
];

const DEFAULT_CHECKLIST_TEMPLATE = [
  { id: 'c1', stage: 'Locação e Escavação', item: 'Marcação de gabarito, níveis e esquadro conferidos', checked: false, checkedBy: '', checkedAt: '', subitems: [] },
  { id: 'c2', stage: 'Locação e Escavação', item: 'Escavação atingiu cota de projeto com talude seguro', checked: false, checkedBy: '', checkedAt: '', subitems: [] },
  { id: 'c3', stage: 'Armação / Ferragem', item: 'Lastro de brita e concreto magro executados', checked: false, checkedBy: '', checkedAt: '', subitems: [] },
  { id: 'c4', stage: 'Armação / Ferragem', item: 'Malha dupla de aço CA-50 amarrada com espaçadores', checked: false, checkedBy: '', checkedAt: '', subitems: [] },
  { id: 'c5', stage: 'Hidráulica Base', item: 'Ralos de fundo anti-aprisionamento instalados e testados', checked: false, checkedBy: '', checkedAt: '', subitems: [] },
  { id: 'c6', stage: 'Hidráulica Base', item: 'Dispositivos de retorno, aspiração e hidromassagem posicionados', checked: false, checkedBy: '', checkedAt: '', subitems: [] },
  { id: 'c7', stage: 'Concretagem Estrutural', item: 'Concreto usinado FCK >= 30 MPa com aditivo impermeabilizante', checked: false, checkedBy: '', checkedAt: '', subitems: [] },
  { id: 'c8', stage: 'Concretagem Estrutural', item: 'Vibração mecânica executada sem falhas (bicheiras)', checked: false, checkedBy: '', checkedAt: '', subitems: [] },
  { id: 'c9', stage: 'Impermeabilização', item: 'Regularização de reboco e argamassa polimérica (4 demãos cruzadas)', checked: false, checkedBy: '', checkedAt: '', subitems: [] },
  { id: 'c10', stage: 'Impermeabilização', item: 'Teste de estanqueidade (72h cheia) aprovado sem perda de nível', checked: false, checkedBy: '', checkedAt: '', subitems: [] },
  { id: 'c11', stage: 'Revestimento', item: 'Assentamento de pastilhas/porcelanato com argamassa AC-III piscina', checked: false, checkedBy: '', checkedAt: '', subitems: [] },
  { id: 'c12', stage: 'Revestimento', item: 'Rejuntamento epóxi/flexível e instalação de borda atérmica', checked: false, checkedBy: '', checkedAt: '', subitems: [] },
  { id: 'c13', stage: 'Equipamentos', item: 'Filtro, motobomba, trocador de calor e quadro elétrico testados', checked: false, checkedBy: '', checkedAt: '', subitems: [] },
  { id: 'c14', stage: 'Equipamentos', item: 'Iluminação subaquática LED RGB e automação entregues ao cliente', checked: false, checkedBy: '', checkedAt: '', subitems: [] }
];

const INITIAL_PROJECTS = [
  {
    id: 'obra-alphaville-01',
    nickname: 'Residência Alphaville - Tamboré 2',
    client: 'Dr. Ricardo Mendes',
    phone: '(11) 98765-4321',
    address: 'Alameda das Acácias, 412',
    neighborhood: 'Alphaville - Barueri/SP',
    dimensions: '10,0m x 4,5m x 1,40m (Prainha 2,5m x 4,5m)',
    poolType: 'Concreto Armado com Borda Infinita e Aquecimento',
    scopeSummary: 'Escavação, estrutura em concreto armado FCK 30, impermeabilização, revestimento Hijau, borda infinita com calha, casa de máquinas completa e aquecimento trocador de calor.',
    stage: 'Concretagem Estrutural',
    contractDate: '2026-09-15',
    startDate: '2026-10-01',
    deadlineDays: 60,
    deadlineType: 'uteis',
    stageSchedule: [
      { id: 'ss1', stage: 'Locação e Escavação', startDate: '2026-10-01', forecastDays: 7, forecastEndDate: '2026-10-08', endDate: '2026-10-08', status: 'Concluída', notes: 'Escavação concluída dentro do prazo' },
      { id: 'ss2', stage: 'Armação / Ferragem', startDate: '2026-10-09', forecastDays: 10, forecastEndDate: '2026-10-19', endDate: '2026-10-20', status: 'Concluída', notes: 'Malha dupla conferida' },
      { id: 'ss3', stage: 'Hidráulica Base', startDate: '2026-10-21', forecastDays: 6, forecastEndDate: '2026-10-27', endDate: '2026-10-26', status: 'Concluída', notes: 'Tubulação base testada' },
      { id: 'ss4', stage: 'Concretagem Estrutural', startDate: '2026-10-28', forecastDays: 12, forecastEndDate: '2026-11-12', endDate: '', status: 'Em Andamento', notes: 'Cura do concreto em andamento' },
      { id: 'ss5', stage: 'Impermeabilização', startDate: '', forecastDays: 10, forecastEndDate: '2026-11-24', endDate: '', status: 'Pendente', notes: '' },
      { id: 'ss6', stage: 'Revestimento e Acabamento', startDate: '', forecastDays: 15, forecastEndDate: '2026-12-10', endDate: '', status: 'Pendente', notes: '' }
    ],
    baseSaleValue: 185000,
    estimatedTaxRate: 8.5,
    salesAdditions: [
      { id: 'sa1', date: '2026-10-20', description: 'Aditivo - Cascata em Aço Inox 80cm', value: 6500 }
    ],
    receipts: [
      { id: 'r1', date: '2026-09-18', description: 'Entrada Contrato (40%)', value: 74000, attachment: '' },
      { id: 'r2', date: '2026-10-25', description: 'Medição 01 - Conclusão Escavação e Ferragem', value: 55500, attachment: '' }
    ],
    laborGroups: [
      {
        id: 'lg1',
        name: 'Escavação & Terraplanagem',
        contractor: 'Terraplanagem Silva',
        budget: 14000,
        startDate: '2026-10-01',
        endDate: '2026-10-08',
        additions: [],
        payments: [{ id: 'lp1', date: '2026-10-09', description: 'Pagamento conclusão escavação + bota-fora', value: 14000, attachment: '' }]
      },
      {
        id: 'lg2',
        name: 'Estrutura (Armação + Forma + Concretagem)',
        contractor: 'Ismael',
        budget: 28000,
        startDate: '2026-10-10',
        endDate: '2026-11-05',
        additions: [{ id: 'la1', date: '2026-10-22', description: 'Reforço estrutural parede borda infinita', value: 2500 }],
        payments: [
          { id: 'lp2', date: '2026-10-20', description: 'Medição 1 - Armação concluída', value: 12000, attachment: '' },
          { id: 'lp3', date: '2026-11-02', description: 'Medição 2 - Concretagem radiers e paredes', value: 10000, attachment: '' }
        ]
      },
      {
        id: 'lg3',
        name: 'Impermeabilização & Revestimento',
        contractor: 'Lucicleuson',
        budget: 16500,
        startDate: '2026-11-10',
        endDate: '2026-12-05',
        additions: [],
        payments: []
      },
      {
        id: 'lg4',
        name: 'Hidráulica & Casa de Máquinas',
        contractor: 'Aristeu',
        budget: 8500,
        startDate: '2026-10-15',
        endDate: '2026-12-12',
        additions: [],
        payments: [{ id: 'lp4', date: '2026-10-28', description: 'Adiantamento tubulação base', value: 3500, attachment: '' }]
      }
    ],
    materials: [
      { id: 'm1', item: 'Aço CA-50 10mm e 8mm (1.450 kg)', supplier: 'Gerdau Comercial', quantity: 1, unitPrice: 11800, total: 11800, status: 'Entregue', date: '2026-10-08', deliveryDate: '2026-10-10' },
      { id: 'm2', item: 'Concreto Usinado FCK 30 Impermeável (26 m³)', supplier: 'Polimix Concreto', quantity: 1, unitPrice: 15600, total: 15600, status: 'Entregue', date: '2026-10-30', deliveryDate: '2026-11-02' },
      { id: 'm3', item: 'Tubos e Conexões PVC Marrom Soldável 50mm/60mm', supplier: 'Tigre / Hidráulica Central', quantity: 1, unitPrice: 4200, total: 4200, status: 'Entregue', date: '2026-10-12', deliveryDate: '2026-10-14' },
      { id: 'm4', item: 'Impermeabilizante Viaplus 7000 + Tela Poliéster', supplier: 'Viapol Distribuidora', quantity: 1, unitPrice: 5400, total: 5400, status: 'Comprado Não Entregue', date: '2026-11-06', deliveryDate: '2026-11-12' },
      { id: 'm5', item: 'Revestimento Pedra Hijau Lisa 10x10 (68 m²)', supplier: 'Palimanan Revestimentos', quantity: 1, unitPrice: 14900, total: 14900, status: 'A Comprar', date: '', deliveryDate: '' }
    ],
    equipment: [
      { id: 'e1', item: 'Filtro Sodramar FM-60 + Motobomba 1 CV', supplier: 'Sodramar', quantity: 1, unitPrice: 4850, total: 4850, status: 'Comprado Não Entregue', date: '2026-11-04', deliveryDate: '2026-11-15' },
      { id: 'e2', item: 'Trocador de Calor Inverter 65.000 BTU/h', supplier: 'Fromtherm', quantity: 1, unitPrice: 11200, total: 11200, status: 'A Comprar', date: '', deliveryDate: '' },
      { id: 'e3', item: 'Kit 4 Refletores LED RGB Inox + Central Wi-Fi', supplier: 'Tholz Automação', quantity: 1, unitPrice: 2950, total: 2950, status: 'A Comprar', date: '', deliveryDate: '' }
    ],
    materialRequests: [
      {
        id: 'req-init-1',
        createdAt: '2026-11-04 14:20',
        requester: 'Mestre João',
        transcript: 'Preciso de 20 sacos de cimento CP2, 3 metros de areia média lavada e 2 latas de vedacit para regularização.',
        items: [
          { id: 'ri1', quantity: '20', unit: 'sacos', description: 'Cimento CP-II 50kg', observation: 'Regularização reboco' },
          { id: 'ri2', quantity: '3', unit: 'm³', description: 'Areia Média Lavada', observation: '' },
          { id: 'ri3', quantity: '2', unit: 'latas 18L', description: 'Aditivo Impermeabilizante Vedacit', observation: '' }
        ]
      }
    ],
    checklists: JSON.parse(JSON.stringify(DEFAULT_CHECKLIST_TEMPLATE)).map((c, idx) =>
      idx < 8 ? { ...c, checked: true, checkedBy: 'Eng. Guilherme', checkedAt: '2026-11-03' } : c
    ),
    invoices: [
      { id: 'nf1', type: 'NFS-e (Serviço)', number: '2026/0142', date: '2026-09-20', value: 74000, taxAmount: 4440, status: 'Emitida' },
      { id: 'nf2', type: 'NFS-e (Serviço)', number: '2026/0168', date: '2026-10-28', value: 55500, taxAmount: 3330, status: 'Emitida' }
    ],
    projectFile: { name: 'Projeto_Executivo_Alphaville_Rev02.pdf', type: 'application/pdf', size: '1.2 MB', dataUrl: '' },
    stageHistory: [
      { id: 'sh1', date: '2026-10-01', stage: 'Locação e Escavação', notes: 'Início oficial da obra' },
      { id: 'sh2', date: '2026-10-11', stage: 'Armação / Ferragem', notes: 'Escavação concluída dentro do prazo' },
      { id: 'sh3', date: '2026-11-02', stage: 'Concretagem Estrutural', notes: 'Concretagem executada sem intercorrências' }
    ]
  },
  {
    id: 'obra-jardins-02',
    nickname: 'Casa Jardins - Rua Estados Unidos',
    client: 'Família Albuquerque',
    phone: '(11) 99123-9988',
    address: 'Rua Estados Unidos, 1180',
    neighborhood: 'Jardim América - São Paulo/SP',
    dimensions: '8,0m x 3,5m x 1,35m + Spa Integrado',
    poolType: 'Concreto Armado + Spa 6 Jatos',
    scopeSummary: 'Construção de piscina residencial com spa integrado, revestimento em porcelanato Portobello, aquecimento solar + apoio elétrico e automação.',
    stage: 'Revestimento e Acabamento',
    contractDate: '2026-08-05',
    startDate: '2026-08-18',
    deadlineDays: 55,
    deadlineType: 'uteis',
    stageSchedule: [
      { id: 'ss21', stage: 'Locação e Escavação', startDate: '2026-08-18', forecastDays: 6, forecastEndDate: '2026-08-24', endDate: '2026-08-24', status: 'Concluída', notes: '' },
      { id: 'ss22', stage: 'Concretagem Estrutural', startDate: '2026-08-25', forecastDays: 25, forecastEndDate: '2026-09-20', endDate: '2026-09-22', status: 'Concluída', notes: '' },
      { id: 'ss23', stage: 'Impermeabilização', startDate: '2026-09-23', forecastDays: 12, forecastEndDate: '2026-10-06', endDate: '2026-10-05', status: 'Concluída', notes: 'Estanqueidade aprovada' },
      { id: 'ss24', stage: 'Revestimento e Acabamento', startDate: '2026-10-07', forecastDays: 20, forecastEndDate: '2026-11-18', endDate: '', status: 'Em Andamento', notes: 'Assentamento porcelanato' }
    ],
    baseSaleValue: 142000,
    estimatedTaxRate: 8.5,
    salesAdditions: [],
    receipts: [
      { id: 'r21', date: '2026-08-07', description: 'Sinal Contrato (50%)', value: 71000, attachment: '' },
      { id: 'r22', date: '2026-10-05', description: 'Medição Impermeabilização (35%)', value: 49700, attachment: '' }
    ],
    laborGroups: [
      {
        id: 'lg21',
        name: 'Estrutura Completa + Escavação',
        contractor: 'Nino',
        budget: 34000,
        startDate: '2026-08-18',
        endDate: '2026-09-25',
        additions: [],
        payments: [{ id: 'lp21', date: '2026-09-26', description: 'Quitação estrutura', value: 34000, attachment: '' }]
      },
      {
        id: 'lg22',
        name: 'Impermeabilização e Revestimento',
        contractor: 'Lucicleuson',
        budget: 14500,
        startDate: '2026-10-01',
        endDate: '2026-11-18',
        additions: [],
        payments: [{ id: 'lp22', date: '2026-10-28', description: 'Medição impermeabilização + início pastilha', value: 9000, attachment: '' }]
      },
      {
        id: 'lg23',
        name: 'Montagem Hidráulica & Casa de Máquinas',
        contractor: 'Aristeu',
        budget: 7800,
        startDate: '2026-09-10',
        endDate: '2026-11-22',
        additions: [],
        payments: [{ id: 'lp23', date: '2026-10-15', description: 'Instalação tubulação spa e piscina', value: 4500, attachment: '' }]
      }
    ],
    materials: [
      { id: 'm21', item: 'Aço, Concreto Usinado e Formas', supplier: 'Diversos Estrutural', quantity: 1, unitPrice: 22400, total: 22400, status: 'Entregue', date: '2026-09-12', deliveryDate: '2026-09-14' },
      { id: 'm22', item: 'Porcelanato Barlavento Caribe 20x20 + Argamassa AC-III', supplier: 'Portobello Shop', quantity: 1, unitPrice: 13200, total: 13200, status: 'Entregue', date: '2026-10-18', deliveryDate: '2026-10-21' },
      { id: 'm23', item: 'Rejunte Epóxi Azul Celeste (12 kg)', supplier: 'Quartzolit', quantity: 1, unitPrice: 1450, total: 1450, status: 'Comprado Não Entregue', date: '2026-11-12', deliveryDate: '2026-11-16' }
    ],
    equipment: [
      { id: 'e21', item: 'Conjunto Filtrante Jacuzzi + Blower Spa', supplier: 'Jacuzzi Brasil', quantity: 1, unitPrice: 7400, total: 7400, status: 'Entregue', date: '2026-10-20', deliveryDate: '2026-10-24' },
      { id: 'e22', item: 'Aquecedor Elétrico Apoio + Controlador Digital', supplier: 'Brustec', quantity: 1, unitPrice: 3600, total: 3600, status: 'A Comprar', date: '', deliveryDate: '' }
    ],
    materialRequests: [],
    checklists: JSON.parse(JSON.stringify(DEFAULT_CHECKLIST_TEMPLATE)).map((c, idx) =>
      idx < 11 ? { ...c, checked: true, checkedBy: 'Sup. Carlos', checkedAt: '2026-11-10' } : c
    ),
    invoices: [
      { id: 'nf21', type: 'NFS-e (Serviço)', number: '2026/0129', date: '2026-08-10', value: 71000, taxAmount: 4260, status: 'Emitida' },
      { id: 'nf22', type: 'NFS-e (Serviço)', number: '2026/0155', date: '2026-10-08', value: 49700, taxAmount: 2982, status: 'Emitida' }
    ],
    projectFile: { name: '', type: '', size: '', dataUrl: '' },
    stageHistory: [
      { id: 'sh21', date: '2026-08-18', stage: 'Locação e Escavação', notes: 'Início das atividades' },
      { id: 'sh22', date: '2026-10-02', stage: 'Impermeabilização', notes: 'Teste de estanqueidade aprovado' },
      { id: 'sh23', date: '2026-10-25', stage: 'Revestimento e Acabamento', notes: 'Assentamento do porcelanato em andamento' }
    ]
  }
];

// ============================================================================
// ABA 1: 1 PÁGINA DA OBRA (9 KPIs + TABELA ANDAMENTO DA OBRA + RESUMOS)
// ============================================================================
function TabOnePage({ project, updateProject, onNavigateTab, onOpenDrillDown, onPreviewAttachment }) {
  const m = calcProjectMetrics(project);
  const [newStageName, setNewStageName] = useState('Locação e Escavação');
  const [customStageName, setCustomStageName] = useState('');
  const [newStartDate, setNewStartDate] = useState('');
  const [newForecastDays, setNewForecastDays] = useState('');
  const [newForecastEndDate, setNewForecastEndDate] = useState('');
  const [newEndDate, setNewEndDate] = useState('');
  const [newNotes, setNewNotes] = useState('');

  // Garante compatibilidade com obras antigas que só tinham stageHistory
  const scheduleRows = useMemo(() => {
    if (Array.isArray(project.stageSchedule) && project.stageSchedule.length > 0) {
      return project.stageSchedule;
    }
    if (Array.isArray(project.stageHistory) && project.stageHistory.length > 0) {
      return [...project.stageHistory]
        .reverse()
        .map((h, idx, arr) => ({
          id: h.id || `ss-mig-${idx}`,
          stage: h.stage,
          startDate: h.date || '',
          forecastDays: '',
          forecastEndDate: '',
          endDate: idx < arr.length - 1 ? arr[idx + 1].date || '' : project.stage === 'Concluída' ? h.date || '' : '',
          status: idx < arr.length - 1 || project.stage === 'Concluída' ? 'Concluída' : 'Em Andamento',
          notes: h.notes || ''
        }));
    }
    return [];
  }, [project.stageSchedule, project.stageHistory, project.stage]);

  const syncStageState = (nextRows, overrideCurrentStage = null) => {
    const inProgress = [...nextRows].reverse().find((r) => r.status === 'Em Andamento' || (r.startDate && !r.endDate));
    const lastCompleted = [...nextRows].reverse().find((r) => r.endDate || r.status === 'Concluída');
    const derivedStage =
      overrideCurrentStage ||
      (inProgress ? inProgress.stage : lastCompleted ? lastCompleted.stage : project.stage);

    const nextHistory = [...nextRows]
      .filter((r) => r.startDate || r.endDate)
      .reverse()
      .map((r) => ({
        id: r.id,
        date: r.endDate || r.startDate,
        stage: r.stage,
        notes: r.notes || (r.endDate ? 'Etapa concluída' : 'Etapa iniciada')
      }));

    updateProject({
      stage: derivedStage,
      stageSchedule: nextRows,
      stageHistory: nextHistory.length > 0 ? nextHistory : project.stageHistory || []
    });
  };

  const handleForecastDaysChangeForm = (daysVal) => {
    setNewForecastDays(daysVal);
    const num = Number(daysVal);
    if (newStartDate && num > 0) {
      const calcEnd = addDeadlineDays(newStartDate, num, project.deadlineType || 'corridos');
      if (calcEnd) setNewForecastEndDate(calcEnd);
    }
  };

  const handleStartDateChangeForm = (dateVal) => {
    setNewStartDate(dateVal);
    const num = Number(newForecastDays);
    if (dateVal && num > 0) {
      const calcEnd = addDeadlineDays(dateVal, num, project.deadlineType || 'corridos');
      if (calcEnd) setNewForecastEndDate(calcEnd);
    }
  };

  const handleAddStageRow = (e) => {
    e.preventDefault();
    const chosenStage = (customStageName.trim() || newStageName).trim();
    if (!chosenStage) return;
    const status = newEndDate ? 'Concluída' : newStartDate ? 'Em Andamento' : 'Pendente';
    const row = {
      id: `ss-${Date.now()}`,
      stage: chosenStage,
      startDate: newStartDate,
      forecastDays: newForecastDays !== '' ? Number(newForecastDays) || 0 : '',
      forecastEndDate: newForecastEndDate,
      endDate: newEndDate,
      status,
      notes: newNotes.trim()
    };
    const nextRows = [...scheduleRows, row];
    syncStageState(nextRows, status !== 'Pendente' ? chosenStage : null);
    setCustomStageName('');
    setNewStartDate('');
    setNewForecastDays('');
    setNewForecastEndDate('');
    setNewEndDate('');
    setNewNotes('');
  };

  const updateScheduleRow = (id, patch) => {
    const nextRows = scheduleRows.map((r) => {
      if (r.id !== id) return r;
      const merged = { ...r, ...patch };
      if ((patch.startDate !== undefined || patch.forecastDays !== undefined) && merged.startDate && Number(merged.forecastDays) > 0 && patch.forecastEndDate === undefined) {
        const autoEnd = addDeadlineDays(merged.startDate, Number(merged.forecastDays), project.deadlineType || 'corridos');
        if (autoEnd) merged.forecastEndDate = autoEnd;
      }
      if (patch.endDate !== undefined) {
        merged.status = patch.endDate ? 'Concluída' : merged.startDate ? 'Em Andamento' : 'Pendente';
      } else if (patch.startDate !== undefined && !merged.endDate) {
        merged.status = patch.startDate ? 'Em Andamento' : 'Pendente';
      }
      return merged;
    });
    syncStageState(nextRows);
  };

  const deleteScheduleRow = (id) => {
    const nextRows = scheduleRows.filter((r) => r.id !== id);
    syncStageState(nextRows);
  };

  const today = todayISO();

  return (
    <div className="space-y-2.5">
      <KpiStrip
        metrics={m}
        onSelectKpi={(kpiKey) => onOpenDrillDown({ kpiKey, projectId: project.id })}
      />

      {/* Tabela de Andamento da Obra & Controle de Etapas */}
      <CollapsibleBlock
        title={`Andamento da Obra — Cronograma de Etapas (${scheduleRows.length})`}
        icon={Layers}
        darkHeader
        bodyClassName="p-2.5 space-y-2"
        rightContent={
          <div className="flex items-center gap-2">
            <select
              value={project.stage}
              onChange={(e) => updateProject({ stage: e.target.value })}
              title="Etapa geral atual da obra"
              className="dark-field text-[10.5px] font-black bg-[#0d1f44] text-cyan-300 border border-cyan-400/50 rounded px-2 py-0.5"
            >
              {STAGES.map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
            {project.projectFile?.name && (
              <button
                type="button"
                onClick={() => onPreviewAttachment(project.projectFile)}
                className="text-[10.5px] font-bold bg-white/15 hover:bg-white/25 text-white px-2 py-0.5 rounded flex items-center gap-1 transition"
              >
                <Eye className="w-3 h-3" /> Projeto
              </button>
            )}
          </div>
        }
      >
        {/* Barra Resumo de Indicadores do Cronograma */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-700">
            <span>Início Obra: <b className="text-slate-950">{formatDateBR(project.startDate)}</b></span>
            <span>• Prazo Contrato: <b className="text-slate-950">{project.deadlineDays}d {project.deadlineType}</b></span>
            <span>• Previsão Final: <b className="text-[#0050A5]">{formatDateBR(m.estimatedEndDate)}</b></span>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <MiniRing pct={m.pctStage} size={28} stroke={3} color="#0050A5" />
              <span className="text-[10px] font-bold text-slate-700">Etapa</span>
            </div>
            <div className="flex items-center gap-1.5">
              <MiniRing pct={m.pctChecklist} size={28} stroke={3} color="#00A2C9" />
              <span className="text-[10px] font-bold text-slate-700">Checklist</span>
            </div>
            <div className="flex items-center gap-1.5">
              <MiniRing pct={m.pctSchedule} size={28} stroke={3} color={m.isOverdue ? '#be123c' : '#059669'} />
              <span className="text-[10px] font-bold text-slate-700">
                Prazo ({m.isOverdue ? `+${m.daysOverdue}d` : `${m.daysRemaining ?? 0}d`})
              </span>
            </div>
          </div>
        </div>

        {/* Formulário para Incluir Etapa na Tabela */}
        <form onSubmit={handleAddStageRow} className="grid grid-cols-2 sm:grid-cols-12 gap-1.5 items-end bg-slate-50/70 p-2 rounded-lg border border-slate-200">
          <div className="col-span-2 sm:col-span-3">
            <label className="block text-[9.5px] font-bold text-slate-600 mb-0.5">Etapa da Obra</label>
            <select
              value={newStageName}
              onChange={(e) => setNewStageName(e.target.value)}
              className="w-full text-xs font-bold border border-slate-300 rounded px-2 py-1"
            >
              {STAGES.filter((s) => s !== 'Não Iniciado').map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
              <option value="__custom__">+ Outra etapa personalizada...</option>
            </select>
            {newStageName === '__custom__' && (
              <input
                type="text"
                placeholder="Nome da etapa..."
                value={customStageName}
                onChange={(e) => setCustomStageName(e.target.value)}
                className="w-full text-xs border border-slate-300 rounded px-2 py-1 mt-1"
              />
            )}
          </div>

          <div className="col-span-1 sm:col-span-2">
            <label className="block text-[9.5px] font-bold text-slate-600 mb-0.5">Data Início</label>
            <input
              type="date"
              value={newStartDate}
              onChange={(e) => handleStartDateChangeForm(e.target.value)}
              className="w-full text-[11px] border border-slate-300 rounded px-1.5 py-1"
            />
          </div>

          <div className="col-span-1 sm:col-span-1">
            <label className="block text-[9.5px] font-bold text-slate-600 mb-0.5">Prev. Dias</label>
            <input
              type="number"
              min="0"
              placeholder="Dias"
              value={newForecastDays}
              onChange={(e) => handleForecastDaysChangeForm(e.target.value)}
              className="w-full text-xs font-bold border border-slate-300 rounded px-1.5 py-1 text-right"
            />
          </div>

          <div className="col-span-1 sm:col-span-2">
            <label className="block text-[9.5px] font-bold text-slate-600 mb-0.5">Previsão Término</label>
            <input
              type="date"
              value={newForecastEndDate}
              onChange={(e) => setNewForecastEndDate(e.target.value)}
              className="w-full text-[11px] border border-slate-300 rounded px-1.5 py-1"
            />
          </div>

          <div className="col-span-1 sm:col-span-2">
            <label className="block text-[9.5px] font-bold text-slate-600 mb-0.5">Data Término Real</label>
            <input
              type="date"
              value={newEndDate}
              onChange={(e) => setNewEndDate(e.target.value)}
              className="w-full text-[11px] border border-slate-300 rounded px-1.5 py-1"
            />
          </div>

          <div className="col-span-2 sm:col-span-2 flex gap-1">
            <input
              type="text"
              placeholder="Obs..."
              value={newNotes}
              onChange={(e) => setNewNotes(e.target.value)}
              className="w-full text-xs border border-slate-300 rounded px-2 py-1"
            />
            <button
              type="submit"
              className="bg-[#0050A5] hover:bg-[#041028] text-white text-xs font-bold px-2.5 py-1 rounded shrink-0"
            >
              Incluir
            </button>
          </div>
        </form>

        {/* Tabela de Etapas com Cálculo Automático de Dias e Previsão de Prazo */}
        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-[11px] leading-tight border-collapse">
            <thead className="bg-slate-100 text-[10px] uppercase text-slate-700 border-b border-slate-300">
              <tr>
                <th className="py-1.5 px-2 text-left">Etapa</th>
                <th className="py-1.5 px-1.5 text-left whitespace-nowrap">Data Início</th>
                <th className="py-1.5 px-1.5 text-right whitespace-nowrap">Prev. (Dias)</th>
                <th className="py-1.5 px-1.5 text-left whitespace-nowrap">Previsão Prazo</th>
                <th className="py-1.5 px-1.5 text-left whitespace-nowrap">Data Término</th>
                <th className="py-1.5 px-2 text-center whitespace-nowrap">Dias Etapa</th>
                <th className="py-1.5 px-2 text-center whitespace-nowrap">Situação / Desvio</th>
                <th className="py-1.5 px-2 text-left">Observação</th>
                <th className="py-1.5 px-1 text-center"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {scheduleRows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-4 text-slate-500">
                    Nenhuma etapa lançada no cronograma. Utilize o formulário acima para registrar as etapas e prazos.
                  </td>
                </tr>
              ) : (
                scheduleRows.map((row) => {
                  const refEnd = row.endDate || (row.startDate ? today : '');
                  const elapsedDays =
                    row.startDate && refEnd ? Math.max(1, diffDaysBetween(row.startDate, refEnd) + 1) : null;
                  const forecastDaysNum =
                    row.forecastDays !== '' && row.forecastDays !== null && !Number.isNaN(Number(row.forecastDays))
                      ? Number(row.forecastDays)
                      : row.startDate && row.forecastEndDate
                      ? Math.max(1, diffDaysBetween(row.startDate, row.forecastEndDate) + 1)
                      : null;

                  let delayDays = 0;
                  if (row.forecastEndDate) {
                    const compareDate = row.endDate || today;
                    delayDays = diffDaysBetween(row.forecastEndDate, compareDate);
                  } else if (elapsedDays !== null && forecastDaysNum !== null) {
                    delayDays = elapsedDays - forecastDaysNum;
                  }

                  const isDone = Boolean(row.endDate);
                  const isStarted = Boolean(row.startDate);

                  return (
                    <tr key={row.id} className="hover:bg-blue-50/40">
                      <td className="py-1 px-2">
                        <input
                          type="text"
                          value={row.stage || ''}
                          onChange={(e) => updateScheduleRow(row.id, { stage: e.target.value })}
                          className="w-full min-w-[150px] text-[11px] font-bold text-slate-900 bg-transparent border border-transparent hover:border-slate-300 focus:border-[#0050A5] rounded px-1 py-0.5"
                        />
                      </td>
                      <td className="py-1 px-1.5 whitespace-nowrap">
                        <input
                          type="date"
                          value={row.startDate || ''}
                          onChange={(e) => updateScheduleRow(row.id, { startDate: e.target.value })}
                          className="text-[10.5px] border border-slate-200 rounded px-1 py-0.5"
                        />
                      </td>
                      <td className="py-1 px-1.5 text-right whitespace-nowrap">
                        <input
                          type="number"
                          min="0"
                          placeholder="—"
                          value={row.forecastDays ?? ''}
                          onChange={(e) =>
                            updateScheduleRow(row.id, {
                              forecastDays: e.target.value === '' ? '' : Number(e.target.value) || 0
                            })
                          }
                          className="w-14 text-[11px] font-bold text-right border border-slate-200 rounded px-1 py-0.5"
                        />
                      </td>
                      <td className="py-1 px-1.5 whitespace-nowrap">
                        <input
                          type="date"
                          value={row.forecastEndDate || ''}
                          onChange={(e) => updateScheduleRow(row.id, { forecastEndDate: e.target.value })}
                          className="text-[10.5px] border border-slate-200 rounded px-1 py-0.5"
                        />
                      </td>
                      <td className="py-1 px-1.5 whitespace-nowrap">
                        <input
                          type="date"
                          value={row.endDate || ''}
                          onChange={(e) => updateScheduleRow(row.id, { endDate: e.target.value })}
                          className="text-[10.5px] border border-slate-200 rounded px-1 py-0.5"
                        />
                      </td>
                      <td className="py-1 px-2 text-center font-black text-[#0050A5] whitespace-nowrap">
                        {elapsedDays !== null ? (
                          <span>
                            {elapsedDays} {elapsedDays === 1 ? 'dia' : 'dias'}
                            {!isDone && <span className="text-[9px] font-normal text-slate-500 block">em curso</span>}
                          </span>
                        ) : (
                          <span className="text-slate-400 font-normal">—</span>
                        )}
                      </td>
                      <td className="py-1 px-2 text-center whitespace-nowrap">
                        {isDone ? (
                          delayDays > 0 ? (
                            <span className="text-[9.5px] font-black px-1.5 py-0.5 rounded bg-amber-100 text-amber-900">
                              Concluída (+{delayDays}d)
                            </span>
                          ) : (
                            <span className="text-[9.5px] font-black px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                              Concluída no Prazo
                            </span>
                          )
                        ) : isStarted ? (
                          delayDays > 0 ? (
                            <span className="text-[9.5px] font-black px-1.5 py-0.5 rounded bg-rose-100 text-rose-800">
                              Atrasada (+{delayDays}d)
                            </span>
                          ) : (
                            <span className="text-[9.5px] font-black px-1.5 py-0.5 rounded bg-cyan-100 text-cyan-900">
                              Em Andamento
                            </span>
                          )
                        ) : (
                          <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                            Aguardando
                          </span>
                        )}
                      </td>
                      <td className="py-1 px-2">
                        <input
                          type="text"
                          value={row.notes || ''}
                          placeholder="—"
                          onChange={(e) => updateScheduleRow(row.id, { notes: e.target.value })}
                          className="w-full min-w-[110px] text-[10.5px] text-slate-700 bg-transparent border border-transparent hover:border-slate-300 focus:border-[#0050A5] rounded px-1 py-0.5"
                        />
                      </td>
                      <td className="py-1 px-1 text-center">
                        <button
                          type="button"
                          onClick={() => deleteScheduleRow(row.id)}
                          className="text-slate-400 hover:text-rose-700 p-0.5"
                          title="Remover etapa"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </CollapsibleBlock>

      {/* Resumos Rápidos por Módulo */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
        <CollapsibleBlock
          title="Mão de Obra por Equipe"
          icon={Users}
          rightContent={
            <button type="button" onClick={() => onNavigateTab('mao_de_obra')} className="text-[10px] font-bold text-[#0050A5] hover:underline">
              Abrir
            </button>
          }
        >
          <div className="space-y-1 text-[11px]">
            {(project.laborGroups || []).map((g) => {
              const gTot = (Number(g.budget) || 0) + (g.additions || []).reduce((s, a) => s + (Number(a.value) || 0), 0);
              const gPaid = (g.payments || []).reduce((s, p) => s + (Number(p.value) || 0), 0);
              return (
                <div key={g.id} className="flex justify-between py-0.5 border-b border-slate-100 last:border-0">
                  <span className="truncate font-semibold text-slate-800">{g.contractor || g.name}</span>
                  <span className="font-bold text-slate-900 whitespace-nowrap">{formatBRL(gPaid)} / {formatBRL(gTot)}</span>
                </div>
              );
            })}
          </div>
        </CollapsibleBlock>

        <CollapsibleBlock
          title="Materiais & Equipamentos"
          icon={Package}
          rightContent={
            <button type="button" onClick={() => onNavigateTab('materiais')} className="text-[10px] font-bold text-[#0050A5] hover:underline">
              Abrir
            </button>
          }
        >
          <div className="space-y-1 text-[11px]">
            <div className="flex justify-between">
              <span className="text-slate-600">Materiais Comprados/Entregues:</span>
              <span className="font-bold text-slate-900">{formatBRL(m.matRealized)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Materiais Previsão (A Comprar):</span>
              <span className="font-bold text-amber-800">{formatBRL(m.matForecast)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Equipamentos Realizado:</span>
              <span className="font-bold text-slate-900">{formatBRL(m.eqRealized)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Equipamentos Previsão:</span>
              <span className="font-bold text-amber-800">{formatBRL(m.eqForecast)}</span>
            </div>
          </div>
        </CollapsibleBlock>

        <CollapsibleBlock
          title="Histórico Recente"
          icon={History}
          rightContent={
            <button type="button" onClick={() => onNavigateTab('checklists')} className="text-[10px] font-bold text-[#0050A5] hover:underline">
              Checklists
            </button>
          }
        >
          <div className="space-y-1 text-[11px] max-h-24 overflow-y-auto">
            {(project.stageHistory || []).slice(0, 4).map((h) => (
              <div key={h.id} className="border-b border-slate-100 pb-0.5 last:border-0">
                <div className="flex justify-between font-bold text-slate-800">
                  <span>{h.stage}</span>
                  <span className="text-[9.5px] text-slate-500">{formatDateBR(h.date)}</span>
                </div>
                <div className="text-[10px] text-slate-600 truncate">{h.notes}</div>
              </div>
            ))}
          </div>
        </CollapsibleBlock>
      </div>
    </div>
  );
}

// ============================================================================
// ABA 2: DADOS CADASTRAIS & ESCOPO TÉCNICO + UPLOAD DE PROJETO
// ============================================================================
function TabCadastro({ project, updateProject, onPreviewAttachment, readOnly = false }) {
  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      updateProject({
        projectFile: {
          name: file.name,
          type: file.type,
          size: `${(file.size / 1024).toFixed(0)} KB`,
          dataUrl: reader.result
        }
      });
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-2.5">
      <CollapsibleBlock title="Identificação do Cliente e Local da Obra" icon={Building2}>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          <div>
            <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Apelido da Obra</label>
            <input
              type="text"
              disabled={readOnly}
              value={project.nickname || ''}
              onChange={(e) => updateProject({ nickname: e.target.value })}
              className="w-full text-xs font-bold border border-slate-300 rounded px-2 py-1"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Cliente</label>
            <input
              type="text"
              disabled={readOnly}
              value={project.client || ''}
              onChange={(e) => updateProject({ client: e.target.value })}
              className="w-full text-xs border border-slate-300 rounded px-2 py-1"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Telefone / WhatsApp</label>
            <input
              type="text"
              disabled={readOnly}
              value={project.phone || ''}
              onChange={(e) => updateProject({ phone: e.target.value })}
              className="w-full text-xs border border-slate-300 rounded px-2 py-1"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Bairro / Cidade</label>
            <input
              type="text"
              disabled={readOnly}
              value={project.neighborhood || ''}
              onChange={(e) => updateProject({ neighborhood: e.target.value })}
              className="w-full text-xs border border-slate-300 rounded px-2 py-1"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Endereço Completo</label>
            <input
              type="text"
              disabled={readOnly}
              value={project.address || ''}
              onChange={(e) => updateProject({ address: e.target.value })}
              className="w-full text-xs border border-slate-300 rounded px-2 py-1"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Dimensões da Piscina</label>
            <input
              type="text"
              disabled={readOnly}
              value={project.dimensions || ''}
              onChange={(e) => updateProject({ dimensions: e.target.value })}
              className="w-full text-xs border border-slate-300 rounded px-2 py-1"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Sistema / Tipo</label>
            <input
              type="text"
              disabled={readOnly}
              value={project.poolType || ''}
              onChange={(e) => updateProject({ poolType: e.target.value })}
              className="w-full text-xs border border-slate-300 rounded px-2 py-1"
            />
          </div>
        </div>
      </CollapsibleBlock>

      <CollapsibleBlock title="Prazos Contratuais & Memorial Descritivo" icon={Clock}>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-2">
          <div>
            <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Data do Contrato</label>
            <input
              type="date"
              disabled={readOnly}
              value={project.contractDate || ''}
              onChange={(e) => updateProject({ contractDate: e.target.value })}
              className="w-full text-xs border border-slate-300 rounded px-2 py-1"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Início da Obra</label>
            <input
              type="date"
              disabled={readOnly}
              value={project.startDate || ''}
              onChange={(e) => updateProject({ startDate: e.target.value })}
              className="w-full text-xs border border-slate-300 rounded px-2 py-1"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Prazo (Dias)</label>
            <input
              type="number"
              disabled={readOnly}
              value={project.deadlineDays || 0}
              onChange={(e) => updateProject({ deadlineDays: Number(e.target.value) || 0 })}
              className="w-full text-xs font-bold border border-slate-300 rounded px-2 py-1"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Contagem</label>
            <select
              disabled={readOnly}
              value={project.deadlineType || 'uteis'}
              onChange={(e) => updateProject({ deadlineType: e.target.value })}
              className="w-full text-xs border border-slate-300 rounded px-2 py-1"
            >
              <option value="uteis">Dias Úteis</option>
              <option value="corridos">Dias Corridos</option>
            </select>
          </div>
        </div>
        <div>
          <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Escopo Resumido da Engenharia</label>
          <textarea
            rows={3}
            disabled={readOnly}
            value={project.scopeSummary || ''}
            onChange={(e) => updateProject({ scopeSummary: e.target.value })}
            className="w-full text-xs border border-slate-300 rounded p-2"
          />
        </div>
      </CollapsibleBlock>

      <CollapsibleBlock title="Projeto Executivo / Planta Anexo" icon={Paperclip}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs text-slate-700">
            {project.projectFile?.name ? (
              <span>
                Arquivo atual: <b className="text-[#0050A5]">{project.projectFile.name}</b> ({project.projectFile.size || 'Anexo'})
              </span>
            ) : (
              <span className="text-slate-500">Nenhum projeto anexado.</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {project.projectFile?.name && (
              <button
                type="button"
                onClick={() => onPreviewAttachment(project.projectFile)}
                className="text-xs font-bold bg-[#0050A5] text-white px-2.5 py-1 rounded flex items-center gap-1"
              >
                <Eye className="w-3.5 h-3.5" /> Visualizar
              </button>
            )}
            {!readOnly && (
              <label className="text-xs font-bold bg-slate-100 hover:bg-slate-200 border border-slate-300 px-2.5 py-1 rounded cursor-pointer flex items-center gap-1">
                <Upload className="w-3.5 h-3.5" /> Anexar PDF / Imagem
                <input type="file" accept=".pdf,image/*" onChange={handleFileUpload} className="hidden" />
              </label>
            )}
          </div>
        </div>
      </CollapsibleBlock>
    </div>
  );
}

// ============================================================================
// ABA 3: VENDAS, ADITIVOS E RECEBIMENTOS DO CLIENTE
// ============================================================================
function TabVendas({ project, updateProject }) {
  const m = calcProjectMetrics(project);
  const [addDesc, setAddDesc] = useState('');
  const [addVal, setAddVal] = useState('');
  const [addDate, setAddDate] = useState(todayISO());

  const [recDesc, setRecDesc] = useState('');
  const [recVal, setRecVal] = useState('');
  const [recDate, setRecDate] = useState(todayISO());

  const handleAddAddition = (e) => {
    e.preventDefault();
    const v = Number(addVal);
    if (!addDesc.trim() || !v) return;
    updateProject({
      salesAdditions: [...(project.salesAdditions || []), { id: `sa-${Date.now()}`, date: addDate, description: addDesc.trim(), value: v }]
    });
    setAddDesc('');
    setAddVal('');
  };

  const handleAddReceipt = (e) => {
    e.preventDefault();
    const v = Number(recVal);
    if (!recDesc.trim() || v <= 0) return;
    updateProject({
      receipts: [...(project.receipts || []), { id: `r-${Date.now()}`, date: recDate, description: recDesc.trim(), value: v, attachment: '' }]
    });
    setRecDesc('');
    setRecVal('');
  };

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div className="bg-white border border-slate-300 rounded-lg p-2">
          <div className="text-[9.5px] font-bold uppercase text-slate-500">Valor Base Contrato</div>
          <input
            type="number"
            step="0.01"
            value={project.baseSaleValue || 0}
            onChange={(e) => updateProject({ baseSaleValue: Number(e.target.value) || 0 })}
            className="w-full text-xs font-black text-slate-900 border border-slate-300 rounded px-2 py-1 mt-0.5"
          />
        </div>
        <div className="bg-blue-50 border border-blue-300 rounded-lg p-2">
          <div className="text-[9.5px] font-bold uppercase text-[#0050A5]">Venda Bruta Total</div>
          <div className="text-sm font-black text-[#041028] mt-1">{formatBRL(m.grossSale)}</div>
        </div>
        <div className="bg-emerald-50 border border-emerald-300 rounded-lg p-2">
          <div className="text-[9.5px] font-bold uppercase text-emerald-800">Total Recebido</div>
          <div className="text-sm font-black text-emerald-950 mt-1">{formatBRL(m.received)}</div>
        </div>
        <div className="bg-amber-50 border border-amber-300 rounded-lg p-2">
          <div className="text-[9.5px] font-bold uppercase text-amber-800">Saldo a Receber</div>
          <div className="text-sm font-black text-amber-950 mt-1">{formatBRL(m.toReceive)}</div>
        </div>
      </div>

      <CollapsibleBlock title="Aditivos / Deduções de Contrato" icon={Plus}>
        <form onSubmit={handleAddAddition} className="grid grid-cols-1 sm:grid-cols-12 gap-1.5 mb-2">
          <input type="date" value={addDate} onChange={(e) => setAddDate(e.target.value)} className="sm:col-span-2 text-xs border border-slate-300 rounded px-2 py-1" />
          <input type="text" placeholder="Descrição do aditivo ou desconto..." value={addDesc} onChange={(e) => setAddDesc(e.target.value)} className="sm:col-span-6 text-xs border border-slate-300 rounded px-2 py-1" />
          <input type="number" step="0.01" placeholder="Valor (+ ou -)" value={addVal} onChange={(e) => setAddVal(e.target.value)} className="sm:col-span-2 text-xs font-bold border border-slate-300 rounded px-2 py-1" />
          <button type="submit" className="sm:col-span-2 bg-[#0050A5] text-white text-xs font-bold rounded py-1">Adicionar</button>
        </form>
        <div className="divide-y divide-slate-200 text-xs">
          {(project.salesAdditions || []).map((a) => (
            <div key={a.id} className="flex items-center justify-between py-1">
              <span><b className="text-slate-600 mr-2">{formatDateBR(a.date)}</b>{a.description}</span>
              <div className="flex items-center gap-2">
                <span className="font-bold text-[#0050A5]">{formatBRL(a.value)}</span>
                <button
                  type="button"
                  onClick={() => updateProject({ salesAdditions: project.salesAdditions.filter((x) => x.id !== a.id) })}
                  className="text-slate-400 hover:text-rose-700"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </CollapsibleBlock>

      <CollapsibleBlock title="Recebimentos do Cliente" icon={DollarSign} darkHeader>
        <form onSubmit={handleAddReceipt} className="grid grid-cols-1 sm:grid-cols-12 gap-1.5 mb-2">
          <input type="date" value={recDate} onChange={(e) => setRecDate(e.target.value)} className="sm:col-span-2 text-xs border border-slate-300 rounded px-2 py-1" />
          <input type="text" placeholder="Parcela / Medição recebida..." value={recDesc} onChange={(e) => setRecDesc(e.target.value)} className="sm:col-span-6 text-xs border border-slate-300 rounded px-2 py-1" />
          <input type="number" step="0.01" placeholder="Valor R$" value={recVal} onChange={(e) => setRecVal(e.target.value)} className="sm:col-span-2 text-xs font-bold border border-slate-300 rounded px-2 py-1" />
          <button type="submit" className="sm:col-span-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded py-1">Lançar</button>
        </form>
        <div className="divide-y divide-slate-200 text-xs">
          {(project.receipts || []).map((r) => (
            <div key={r.id} className="flex items-center justify-between py-1">
              <span><b className="text-slate-600 mr-2">{formatDateBR(r.date)}</b>{r.description}</span>
              <div className="flex items-center gap-2">
                <span className="font-black text-emerald-800">{formatBRL(r.value)}</span>
                <button
                  type="button"
                  onClick={() => updateProject({ receipts: project.receipts.filter((x) => x.id !== r.id) })}
                  className="text-slate-400 hover:text-rose-700"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </CollapsibleBlock>
    </div>
  );
}

// ============================================================================
// ABA 4: MÃO DE OBRA DA OBRA (GRUPOS, EMPREITEIROS, ADITIVOS E PAGAMENTOS)
// ============================================================================
function TabMaoDeObra({ project, updateProject }) {
  const [newGroupName, setNewGroupName] = useState('');
  const [newContractor, setNewContractor] = useState('');
  const [newBudget, setNewBudget] = useState('');
  const [payDrafts, setPayDrafts] = useState({});

  const handleAddGroup = (e) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;
    const g = {
      id: `lg-${Date.now()}`,
      name: newGroupName.trim(),
      contractor: newContractor.trim(),
      budget: Number(newBudget) || 0,
      startDate: todayISO(),
      endDate: '',
      additions: [],
      payments: []
    };
    updateProject({ laborGroups: [...(project.laborGroups || []), g] });
    setNewGroupName('');
    setNewContractor('');
    setNewBudget('');
  };

  const updateGroup = (gid, patch) => {
    updateProject({
      laborGroups: (project.laborGroups || []).map((g) => (g.id === gid ? { ...g, ...patch } : g))
    });
  };

  const handleAddPayment = (gid) => {
    const d = payDrafts[gid] || {};
    const val = Number(d.value);
    if (!d.description?.trim() || val <= 0) return;
    const target = (project.laborGroups || []).find((g) => g.id === gid);
    if (!target) return;
    updateGroup(gid, {
      payments: [
        ...(target.payments || []),
        { id: `lp-${Date.now()}`, date: d.date || todayISO(), description: d.description.trim(), value: val, attachment: '' }
      ]
    });
    setPayDrafts((prev) => ({ ...prev, [gid]: { date: todayISO(), description: '', value: '' } }));
  };

  return (
    <div className="space-y-2.5">
      <CollapsibleBlock title="Adicionar Nova Etapa / Empreiteiro na Obra" icon={Plus}>
        <form onSubmit={handleAddGroup} className="grid grid-cols-1 sm:grid-cols-12 gap-1.5">
          <input type="text" placeholder="Etapa (Ex: Estrutura, Revestimento...)" value={newGroupName} onChange={(e) => setNewGroupName(e.target.value)} className="sm:col-span-5 text-xs border border-slate-300 rounded px-2 py-1" />
          <input type="text" placeholder="Empreiteiro (Ex: Ismael, Nino...)" value={newContractor} onChange={(e) => setNewContractor(e.target.value)} className="sm:col-span-3 text-xs border border-slate-300 rounded px-2 py-1" />
          <input type="number" step="0.01" placeholder="Valor Acordado R$" value={newBudget} onChange={(e) => setNewBudget(e.target.value)} className="sm:col-span-2 text-xs font-bold border border-slate-300 rounded px-2 py-1" />
          <button type="submit" className="sm:col-span-2 bg-[#0050A5] text-white text-xs font-bold rounded py-1">Criar Grupo</button>
        </form>
      </CollapsibleBlock>

      {(project.laborGroups || []).map((g) => {
        const gAdd = (g.additions || []).reduce((s, a) => s + (Number(a.value) || 0), 0);
        const gTotal = (Number(g.budget) || 0) + gAdd;
        const gPaid = (g.payments || []).reduce((s, p) => s + (Number(p.value) || 0), 0);
        const gSaldo = gTotal - gPaid;
        const draft = payDrafts[g.id] || { date: todayISO(), description: '', value: '' };

        return (
          <CollapsibleBlock
            key={g.id}
            title={`${g.name} — ${g.contractor || 'Sem empreiteiro'}`}
            icon={Users}
            rightContent={
              <div className="flex items-center gap-2 text-[10.5px]">
                <span>Pago: <b className="text-emerald-800">{formatBRL(gPaid)}</b></span>
                <span>Saldo: <b className="text-rose-800">{formatBRL(gSaldo)}</b></span>
                <button
                  type="button"
                  onClick={() => updateProject({ laborGroups: project.laborGroups.filter((x) => x.id !== g.id) })}
                  className="text-slate-400 hover:text-rose-700"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            }
          >
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 mb-2 text-xs">
              <div>
                <label className="block text-[9.5px] font-bold text-slate-500">Empreiteiro</label>
                <input
                  type="text"
                  value={g.contractor || ''}
                  onChange={(e) => updateGroup(g.id, { contractor: e.target.value })}
                  className="w-full text-xs font-bold border border-slate-300 rounded px-2 py-0.5"
                />
              </div>
              <div>
                <label className="block text-[9.5px] font-bold text-slate-500">Orçamento Acordado</label>
                <input
                  type="number"
                  step="0.01"
                  value={g.budget || 0}
                  onChange={(e) => updateGroup(g.id, { budget: Number(e.target.value) || 0 })}
                  className="w-full text-xs font-bold border border-slate-300 rounded px-2 py-0.5"
                />
              </div>
              <div>
                <label className="block text-[9.5px] font-bold text-slate-500">Início</label>
                <input
                  type="date"
                  value={g.startDate || ''}
                  onChange={(e) => updateGroup(g.id, { startDate: e.target.value })}
                  className="w-full text-xs border border-slate-300 rounded px-2 py-0.5"
                />
              </div>
              <div>
                <label className="block text-[9.5px] font-bold text-slate-500">Previsão Fim</label>
                <input
                  type="date"
                  value={g.endDate || ''}
                  onChange={(e) => updateGroup(g.id, { endDate: e.target.value })}
                  className="w-full text-xs border border-slate-300 rounded px-2 py-0.5"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-1.5 mb-2">
              <input
                type="date"
                value={draft.date}
                onChange={(e) => setPayDrafts((prev) => ({ ...prev, [g.id]: { ...draft, date: e.target.value } }))}
                className="sm:col-span-2 text-xs border border-slate-300 rounded px-2 py-1"
              />
              <input
                type="text"
                placeholder="Descrição da medição / pagamento..."
                value={draft.description}
                onChange={(e) => setPayDrafts((prev) => ({ ...prev, [g.id]: { ...draft, description: e.target.value } }))}
                className="sm:col-span-6 text-xs border border-slate-300 rounded px-2 py-1"
              />
              <input
                type="number"
                step="0.01"
                placeholder="Valor R$"
                value={draft.value}
                onChange={(e) => setPayDrafts((prev) => ({ ...prev, [g.id]: { ...draft, value: e.target.value } }))}
                className="sm:col-span-2 text-xs font-bold border border-slate-300 rounded px-2 py-1"
              />
              <button
                type="button"
                onClick={() => handleAddPayment(g.id)}
                className="sm:col-span-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded py-1"
              >
                Pagar
              </button>
            </div>

            <div className="divide-y divide-slate-200 text-xs">
              {(g.payments || []).map((p) => (
                <div key={p.id} className="flex items-center justify-between py-1">
                  <span><b className="text-slate-600 mr-2">{formatDateBR(p.date)}</b>{p.description}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-rose-800">{formatBRL(p.value)}</span>
                    <button
                      type="button"
                      onClick={() => updateGroup(g.id, { payments: g.payments.filter((x) => x.id !== p.id) })}
                      className="text-slate-400 hover:text-rose-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </CollapsibleBlock>
        );
      })}
    </div>
  );
}

// ============================================================================
// ABA 5 & 8: MATERIAIS E EQUIPAMENTOS (COM QTD, VALOR TOTAL, ORDENAÇÃO E WHATSAPP)
// ============================================================================
function TabSupplyItems({ project, updateProject, fieldKey, titleLabel, icon }) {
  const items = project[fieldKey] || [];
  const [itemDesc, setItemDesc] = useState('');
  const [supplier, setSupplier] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [unitPrice, setUnitPrice] = useState('');
  const [status, setStatus] = useState('A Comprar');
  const [buyDate, setBuyDate] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('');

  const [statusFilter, setStatusFilter] = useState('todos'); // 'todos' | 'comprados' | 'a_comprar'
  const [supplierFilter, setSupplierFilter] = useState('__todos__');
  const [sortConfig, setSortConfig] = useState({ key: null, dir: 'asc' });
  const [copiedWpp, setCopiedWpp] = useState(false);

  const formQty = Math.max(0, Number(quantity) || 0);
  const formUnit = Math.max(0, Number(unitPrice) || 0);
  const formTotalCalc = formQty * formUnit;

  const handleAdd = (e) => {
    e.preventDefault();
    if (!itemDesc.trim()) return;
    const q = Number(quantity) > 0 ? Number(quantity) : 1;
    const u = Number(unitPrice) || 0;
    const newEntry = {
      id: `${fieldKey}-${Date.now()}`,
      item: itemDesc.trim(),
      supplier: supplier.trim(),
      quantity: q,
      unitPrice: u,
      total: q * u,
      status,
      date: buyDate,
      deliveryDate
    };
    updateProject({ [fieldKey]: [...items, newEntry] });
    setItemDesc('');
    setSupplier('');
    setQuantity('1');
    setUnitPrice('');
    setBuyDate('');
    setDeliveryDate('');
  };

  const updateItemRow = (id, patch) => {
    const updated = items.map((it) => {
      if (it.id !== id) return it;
      const merged = { ...it, ...patch };
      const q = Number(merged.quantity) > 0 ? Number(merged.quantity) : 1;
      const u =
        merged.unitPrice !== undefined && merged.unitPrice !== null && merged.unitPrice !== ''
          ? Number(merged.unitPrice) || 0
          : getSupplyRowTotal(it) / q;
      return { ...merged, quantity: q, unitPrice: u, total: q * u };
    });
    updateProject({ [fieldKey]: updated });
  };

  const toggleSort = (key) => {
    setSortConfig((prev) => {
      if (prev.key !== key) return { key, dir: 'asc' };
      if (prev.dir === 'asc') return { key, dir: 'desc' };
      return { key: null, dir: 'asc' };
    });
  };

  const renderSortIcon = (key) => {
    if (sortConfig.key !== key) return <ArrowUpDown className="w-3 h-3 inline ml-0.5 text-slate-400" />;
    return sortConfig.dir === 'asc' ? (
      <ArrowUp className="w-3 h-3 inline ml-0.5 text-[#0050A5]" />
    ) : (
      <ArrowDown className="w-3 h-3 inline ml-0.5 text-[#0050A5]" />
    );
  };

  const supplierList = useMemo(() => {
    const s = new Set();
    items.forEach((it) => {
      if ((it.supplier || '').trim()) s.add(it.supplier.trim());
    });
    return Array.from(s).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [items]);

  const totals = useMemo(() => {
    const comprados = items
      .filter((i) => i.status !== 'A Comprar')
      .reduce((s, i) => s + getSupplyRowTotal(i), 0);
    const aComprar = items
      .filter((i) => i.status === 'A Comprar')
      .reduce((s, i) => s + getSupplyRowTotal(i), 0);
    return { comprados, aComprar, total: comprados + aComprar };
  }, [items]);

  const displayedItems = useMemo(() => {
    let list = items.filter((it) => {
      if (statusFilter === 'comprados' && it.status === 'A Comprar') return false;
      if (statusFilter === 'a_comprar' && it.status !== 'A Comprar') return false;
      if (supplierFilter !== '__todos__' && (it.supplier || '').trim() !== supplierFilter) return false;
      return true;
    });

    if (sortConfig.key) {
      const dirMult = sortConfig.dir === 'asc' ? 1 : -1;
      list = [...list].sort((a, b) => {
        if (sortConfig.key === 'supplier') {
          return (a.supplier || '').localeCompare(b.supplier || '', 'pt-BR') * dirMult;
        }
        if (sortConfig.key === 'status') {
          return (a.status || '').localeCompare(b.status || '', 'pt-BR') * dirMult;
        }
        if (sortConfig.key === 'total') {
          return (getSupplyRowTotal(a) - getSupplyRowTotal(b)) * dirMult;
        }
        return 0;
      });
    }
    return list;
  }, [items, statusFilter, supplierFilter, sortConfig]);

  const handleCopyWhatsApp = async () => {
    if (displayedItems.length === 0) return;
    const totalFiltered = displayedItems.reduce((s, it) => s + getSupplyRowTotal(it), 0);
    const lines = [
      `*LAZERTEC PISCINAS — ${titleLabel.toUpperCase()}*`,
      `Obra: *${project.nickname}*`,
      project.address ? `Endereço: ${project.address} - ${project.neighborhood || ''}` : '',
      supplierFilter !== '__todos__' ? `Fornecedor: *${supplierFilter}*` : '',
      '',
      ...displayedItems.map((it, idx) => {
        const q = Number(it.quantity) > 0 ? Number(it.quantity) : 1;
        const tot = getSupplyRowTotal(it);
        const datas = [
          it.date ? `Compra: ${formatDateBR(it.date)}` : '',
          it.deliveryDate ? `Entrega: ${formatDateBR(it.deliveryDate)}` : ''
        ]
          .filter(Boolean)
          .join(' | ');
        return `${idx + 1}. ${q}x ${it.item}${it.supplier ? ` (${it.supplier})` : ''} — ${it.status} — *${formatBRL(tot)}*${datas ? ` [${datas}]` : ''}`;
      }),
      '',
      `*Total da Lista: ${formatBRL(totalFiltered)}*`
    ].filter(Boolean);

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
    } catch {
      const ta = document.createElement('textarea');
      ta.value = lines.join('\n');
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedWpp(true);
    setTimeout(() => setCopiedWpp(false), 2200);
  };

  return (
    <div className="space-y-2.5">
      {/* Blocos Clicáveis como Filtro da Tabela */}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => setStatusFilter((prev) => (prev === 'comprados' ? 'todos' : 'comprados'))}
          className={`text-left border rounded-lg p-2 transition cursor-pointer ${
            statusFilter === 'comprados'
              ? 'bg-emerald-100 border-emerald-600 ring-2 ring-emerald-500/30'
              : 'bg-emerald-50/70 border-emerald-300 hover:border-emerald-500'
          }`}
        >
          <div className="text-[9.5px] font-bold uppercase text-emerald-800">Comprado / Entregue</div>
          <div className="text-xs sm:text-sm font-black text-emerald-950">{formatBRL(totals.comprados)}</div>
          <div className="text-[9px] text-emerald-700">Clique p/ filtrar</div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter((prev) => (prev === 'a_comprar' ? 'todos' : 'a_comprar'))}
          className={`text-left border rounded-lg p-2 transition cursor-pointer ${
            statusFilter === 'a_comprar'
              ? 'bg-amber-100 border-amber-600 ring-2 ring-amber-500/30'
              : 'bg-amber-50/70 border-amber-300 hover:border-amber-500'
          }`}
        >
          <div className="text-[9.5px] font-bold uppercase text-amber-800">Previsão (A Comprar)</div>
          <div className="text-xs sm:text-sm font-black text-amber-950">{formatBRL(totals.aComprar)}</div>
          <div className="text-[9px] text-amber-700">Clique p/ filtrar</div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('todos')}
          className={`text-left border rounded-lg p-2 transition cursor-pointer ${
            statusFilter === 'todos'
              ? 'bg-blue-50 border-[#0050A5] ring-2 ring-[#0050A5]/20'
              : 'bg-white border-slate-300 hover:border-[#0050A5]'
          }`}
        >
          <div className="text-[9.5px] font-bold uppercase text-[#0050A5]">Total {titleLabel}</div>
          <div className="text-xs sm:text-sm font-black text-slate-950">{formatBRL(totals.total)}</div>
          <div className="text-[9px] text-slate-500">Mostrar todos ({items.length})</div>
        </button>
      </div>

      {/* Formulário Novo Item */}
      <CollapsibleBlock title={`Cadastrar Novo Item em ${titleLabel}`} icon={Plus}>
        <form onSubmit={handleAdd} className="grid grid-cols-2 sm:grid-cols-12 gap-1.5 items-end">
          <div className="col-span-2 sm:col-span-3">
            <label className="block text-[9.5px] font-bold text-slate-600 mb-0.5">Item / Descrição</label>
            <input
              type="text"
              placeholder="Descrição do item..."
              value={itemDesc}
              onChange={(e) => setItemDesc(e.target.value)}
              className="w-full text-xs border border-slate-300 rounded px-2 py-1"
            />
          </div>
          <div className="col-span-1 sm:col-span-2">
            <label className="block text-[9.5px] font-bold text-slate-600 mb-0.5">Fornecedor</label>
            <input
              type="text"
              placeholder="Fornecedor"
              value={supplier}
              onChange={(e) => setSupplier(e.target.value)}
              className="w-full text-xs border border-slate-300 rounded px-2 py-1"
            />
          </div>
          <div className="col-span-1 sm:col-span-1">
            <label className="block text-[9.5px] font-bold text-slate-600 mb-0.5">Qtd</label>
            <input
              type="number"
              min="0.01"
              step="any"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full text-xs font-bold border border-slate-300 rounded px-1.5 py-1 text-right"
            />
          </div>
          <div className="col-span-1 sm:col-span-1">
            <label className="block text-[9.5px] font-bold text-slate-600 mb-0.5">Valor Unit.</label>
            <input
              type="number"
              step="0.01"
              placeholder="0,00"
              value={unitPrice}
              onChange={(e) => setUnitPrice(e.target.value)}
              className="w-full text-xs font-bold border border-slate-300 rounded px-1.5 py-1 text-right"
            />
          </div>
          <div className="col-span-1 sm:col-span-1">
            <label className="block text-[9.5px] font-bold text-slate-600 mb-0.5">Valor Total</label>
            <div className="w-full text-[11px] font-black text-[#0050A5] bg-slate-100 border border-slate-300 rounded px-1.5 py-1 text-right truncate">
              {formatBRL(formTotalCalc)}
            </div>
          </div>
          <div className="col-span-1 sm:col-span-1">
            <label className="block text-[9.5px] font-bold text-slate-600 mb-0.5">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full text-[11px] font-bold border border-slate-300 rounded px-1 py-1"
            >
              {ITEM_STATUSES.map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
          </div>
          <div className="col-span-1 sm:col-span-1">
            <label className="block text-[9.5px] font-bold text-slate-600 mb-0.5">Data Compra</label>
            <input
              type="date"
              value={buyDate}
              onChange={(e) => setBuyDate(e.target.value)}
              className="w-full text-[10.5px] border border-slate-300 rounded px-1 py-1"
            />
          </div>
          <div className="col-span-1 sm:col-span-1">
            <label className="block text-[9.5px] font-bold text-slate-600 mb-0.5">Data Entrega</label>
            <input
              type="date"
              value={deliveryDate}
              onChange={(e) => setDeliveryDate(e.target.value)}
              className="w-full text-[10.5px] border border-slate-300 rounded px-1 py-1"
            />
          </div>
          <div className="col-span-2 sm:col-span-1">
            <button type="submit" className="w-full bg-[#0050A5] hover:bg-[#041028] text-white text-xs font-bold rounded py-1">
              Incluir
            </button>
          </div>
        </form>
      </CollapsibleBlock>

      {/* Tabela Compacta com Filtro por Fornecedor, Ordenação e Copiar WhatsApp */}
      <CollapsibleBlock
        title={`${titleLabel} (${displayedItems.length})`}
        icon={icon}
        darkHeader
        bodyClassName="p-0"
        rightContent={
          <div className="flex items-center gap-1.5">
            <select
              value={supplierFilter}
              onChange={(e) => setSupplierFilter(e.target.value)}
              className="dark-field text-[10.5px] font-bold bg-[#0d1f44] text-white border border-cyan-400/50 rounded px-2 py-0.5 max-w-[140px]"
            >
              <option value="__todos__">Todos Fornecedores</option>
              {supplierList.map((sup) => (
                <option key={sup} value={sup}>{sup}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleCopyWhatsApp}
              disabled={displayedItems.length === 0}
              className="text-[10.5px] font-black bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white px-2 py-0.5 rounded flex items-center gap-1"
            >
              {copiedWpp ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              {copiedWpp ? 'Copiado!' : 'WhatsApp'}
            </button>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-[11px] leading-tight border-collapse">
            <thead className="bg-slate-100 text-[10px] uppercase text-slate-700 border-b border-slate-300">
              <tr>
                <th className="py-1 px-2 text-left">Item</th>
                <th
                  onClick={() => toggleSort('supplier')}
                  className="py-1 px-2 text-left cursor-pointer hover:bg-slate-200 select-none whitespace-nowrap"
                >
                  Fornecedor {renderSortIcon('supplier')}
                </th>
                <th
                  onClick={() => toggleSort('status')}
                  className="py-1 px-2 text-left cursor-pointer hover:bg-slate-200 select-none whitespace-nowrap"
                >
                  Status {renderSortIcon('status')}
                </th>
                <th className="py-1 px-1.5 text-right whitespace-nowrap">Qtd</th>
                <th className="py-1 px-1.5 text-right whitespace-nowrap">Valor Unit.</th>
                <th
                  onClick={() => toggleSort('total')}
                  className="py-1 px-2 text-right cursor-pointer hover:bg-slate-200 select-none whitespace-nowrap"
                >
                  Valor Total {renderSortIcon('total')}
                </th>
                <th className="py-1 px-1.5 text-left whitespace-nowrap">Data Compra</th>
                <th className="py-1 px-1.5 text-left whitespace-nowrap">Data Entrega</th>
                <th className="py-1 px-1 text-center"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {displayedItems.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-4 text-slate-500">
                    Nenhum item encontrado neste filtro.
                  </td>
                </tr>
              ) : (
                displayedItems.map((it) => {
                  const qtyVal = Number(it.quantity) > 0 ? Number(it.quantity) : 1;
                  const unitVal =
                    it.unitPrice !== undefined && it.unitPrice !== null && it.unitPrice !== ''
                      ? Number(it.unitPrice) || 0
                      : getSupplyRowTotal(it) / qtyVal;
                  const rowTotal = qtyVal * unitVal;

                  return (
                    <tr key={it.id} className="hover:bg-blue-50/40">
                      <td className="py-0.5 px-2 text-[11px] font-normal text-slate-900">
                        <input
                          type="text"
                          value={it.item || ''}
                          onChange={(e) => updateItemRow(it.id, { item: e.target.value })}
                          className="w-full min-w-[160px] text-[11px] font-normal bg-transparent border border-transparent hover:border-slate-300 focus:border-[#0050A5] focus:bg-white rounded px-1 py-0.5"
                        />
                      </td>
                      <td className="py-0.5 px-2 text-[11px] font-normal text-slate-700">
                        <input
                          type="text"
                          value={it.supplier || ''}
                          placeholder="—"
                          onChange={(e) => updateItemRow(it.id, { supplier: e.target.value })}
                          className="w-full min-w-[110px] text-[11px] font-normal bg-transparent border border-transparent hover:border-slate-300 focus:border-[#0050A5] focus:bg-white rounded px-1 py-0.5"
                        />
                      </td>
                      <td className="py-0.5 px-1.5 whitespace-nowrap">
                        <select
                          value={it.status}
                          onChange={(e) => updateItemRow(it.id, { status: e.target.value })}
                          className={`text-[10px] font-bold rounded px-1.5 py-0.5 border ${
                            it.status === 'Entregue'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                              : it.status === 'Comprado Não Entregue'
                              ? 'bg-cyan-50 text-cyan-900 border-cyan-300'
                              : 'bg-amber-50 text-amber-900 border-amber-300'
                          }`}
                        >
                          {ITEM_STATUSES.map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      </td>
                      <td className="py-0.5 px-1.5 text-right whitespace-nowrap">
                        <input
                          type="number"
                          min="0.01"
                          step="any"
                          value={qtyVal}
                          onChange={(e) => updateItemRow(it.id, { quantity: Number(e.target.value) || 0 })}
                          className="w-12 text-[11px] font-bold text-right border border-slate-200 hover:border-slate-300 focus:border-[#0050A5] rounded px-1 py-0.5"
                        />
                      </td>
                      <td className="py-0.5 px-1.5 text-right whitespace-nowrap">
                        <input
                          type="number"
                          step="0.01"
                          value={unitVal}
                          onChange={(e) => updateItemRow(it.id, { unitPrice: Number(e.target.value) || 0 })}
                          className="w-20 text-[11px] font-semibold text-right border border-slate-200 hover:border-slate-300 focus:border-[#0050A5] rounded px-1 py-0.5"
                        />
                      </td>
                      <td className="py-0.5 px-2 text-right font-black text-[#0050A5] whitespace-nowrap">
                        {formatBRL(rowTotal)}
                      </td>
                      <td className="py-0.5 px-1.5 whitespace-nowrap">
                        <input
                          type="date"
                          value={it.date || ''}
                          onChange={(e) => updateItemRow(it.id, { date: e.target.value })}
                          className="text-[10px] border border-slate-200 rounded px-1 py-0.5"
                        />
                      </td>
                      <td className="py-0.5 px-1.5 whitespace-nowrap">
                        <input
                          type="date"
                          value={it.deliveryDate || ''}
                          onChange={(e) => updateItemRow(it.id, { deliveryDate: e.target.value })}
                          className="text-[10px] border border-slate-200 rounded px-1 py-0.5"
                        />
                      </td>
                      <td className="py-0.5 px-1 text-center">
                        <button
                          type="button"
                          onClick={() => updateProject({ [fieldKey]: items.filter((x) => x.id !== it.id) })}
                          className="text-slate-400 hover:text-rose-700 p-0.5"
                          title="Remover item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </CollapsibleBlock>
    </div>
  );
}

// ============================================================================
// ABA 6: SOLICITAÇÃO DE MATERIAL EM CAMPO (VOZ AO VIVO / ÁUDIO IA -> PDF / WPP)
// ============================================================================
function TabSolicitacaoMaterial({ project, updateProject, geminiKey, currentUser }) {
  const [requester, setRequester] = useState(currentUser?.login || '');
  const [transcript, setTranscript] = useState('');
  const [draftItems, setDraftItems] = useState([]);
  const [isListening, setIsListening] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessingAi, setIsProcessingAi] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [copiedWpp, setCopiedWpp] = useState(false);

  const recognitionRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);

  const toggleLiveSpeech = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setStatusMsg('Seu navegador não suporta ditado ao vivo. Use Chrome/Safari ou grave/envie um áudio.');
      return;
    }
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }
    const rec = new SpeechRecognition();
    rec.lang = 'pt-BR';
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (ev) => {
      let full = '';
      for (let i = 0; i < ev.results.length; i++) {
        full += ev.results[i][0].transcript + ' ';
      }
      setTranscript(full.trim());
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);
    recognitionRef.current = rec;
    rec.start();
    setIsListening(true);
    setStatusMsg('Ouvindo microfone... fale os materiais e quantidades.');
  };

  const processAudioBlobWithGemini = async (blob, mimeType) => {
    const apiKey = (geminiKey || DEFAULT_GEMINI_API_KEY || '').trim();
    if (!apiKey) {
      setStatusMsg('Para transcrever arquivo de áudio/WhatsApp, configure sua Chave Gemini no topo ou use o ditado por voz gratuito.');
      return;
    }
    setIsProcessingAi(true);
    setStatusMsg('Processando áudio com IA Gemini...');
    try {
      const base64Data = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result.split(',')[1]);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });

      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: 'Transcreva o áudio de pedido de materiais de construção de piscina e extraia cada item estruturado.'
                  },
                  { inlineData: { mimeType: mimeType || 'audio/webm', data: base64Data } }
                ]
              }
            ],
            generationConfig: {
              responseMimeType: 'application/json',
              responseSchema: {
                type: 'OBJECT',
                properties: {
                  transcript: { type: 'STRING' },
                  items: {
                    type: 'ARRAY',
                    items: {
                      type: 'OBJECT',
                      properties: {
                        quantity: { type: 'STRING' },
                        unit: { type: 'STRING' },
                        description: { type: 'STRING' },
                        observation: { type: 'STRING' }
                      }
                    }
                  }
                }
              }
            }
          })
        }
      );

      const data = await resp.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
      const parsed = JSON.parse(rawText);
      if (parsed.transcript) setTranscript(parsed.transcript);
      if (Array.isArray(parsed.items)) {
        setDraftItems(
          parsed.items.map((it, idx) => ({
            id: `ai-${Date.now()}-${idx}`,
            quantity: it.quantity || '1',
            unit: it.unit || 'un',
            description: it.description || '',
            observation: it.observation || ''
          }))
        );
      }
      setStatusMsg('Áudio transcrito com sucesso!');
    } catch (err) {
      setStatusMsg(`Erro ao processar áudio com IA: ${err.message}`);
    } finally {
      setIsProcessingAi(false);
    }
  };

  const toggleRecordAudio = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || 'audio/webm' });
        processAudioBlobWithGemini(blob, mr.mimeType || 'audio/webm');
      };
      mediaRecorderRef.current = mr;
      mr.start();
      setIsRecording(true);
      setStatusMsg('Gravando áudio... toque novamente para finalizar.');
    } catch {
      setStatusMsg('Não foi possível acessar o microfone.');
    }
  };

  const handleUploadAudio = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processAudioBlobWithGemini(file, file.type || 'audio/ogg');
  };

  const handleExtractItems = () => {
    const extracted = parseMaterialsLocally(transcript);
    if (extracted.length === 0) {
      setStatusMsg('Digite ou dite os materiais antes de gerar a lista.');
      return;
    }
    setDraftItems(extracted);
    setStatusMsg(`${extracted.length} item(ns) extraído(s) para revisão.`);
  };

  const handleAddEmptyRow = () => {
    setDraftItems((prev) => [
      ...prev,
      { id: `row-${Date.now()}`, quantity: '1', unit: 'un', description: '', observation: '' }
    ]);
  };

  const handleSaveRequest = () => {
    const valid = draftItems.filter((i) => i.description.trim());
    if (valid.length === 0) return;
    const reqObj = {
      id: `req-${Date.now()}`,
      createdAt: `${formatDateBR(todayISO())} ${new Date().toTimeString().slice(0, 5)}`,
      requester: requester || 'Equipe Obra',
      transcript,
      items: valid
    };
    updateProject({ materialRequests: [reqObj, ...(project.materialRequests || [])] });
    setStatusMsg('Solicitação salva no histórico da obra!');
  };

  const handleSendToMaterials = () => {
    const valid = draftItems.filter((i) => i.description.trim());
    if (valid.length === 0) return;
    const newMats = valid.map((it, idx) => ({
      id: `mat-req-${Date.now()}-${idx}`,
      item: `${it.description} (${it.unit})${it.observation ? ` - ${it.observation}` : ''}`,
      supplier: '',
      quantity: Number(it.quantity) > 0 ? Number(it.quantity) : 1,
      unitPrice: 0,
      total: 0,
      status: 'A Comprar',
      date: '',
      deliveryDate: ''
    }));
    updateProject({ materials: [...(project.materials || []), ...newMats] });
    setStatusMsg(`${newMats.length} item(ns) enviado(s) para a aba Materiais (A Comprar)!`);
  };

  const handleCopyWpp = async () => {
    const valid = draftItems.filter((i) => i.description.trim());
    if (valid.length === 0) return;
    const lines = [
      '*LAZERTEC PISCINAS — SOLICITAÇÃO DE MATERIAL*',
      `Obra: *${project.nickname}*`,
      `Solicitante: ${requester || 'Obra'}`,
      '',
      ...valid.map((it, idx) => `${idx + 1}. ${it.quantity} ${it.unit} — ${it.description}${it.observation ? ` (${it.observation})` : ''}`)
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
    } catch {
      const ta = document.createElement('textarea');
      ta.value = lines.join('\n');
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedWpp(true);
    setTimeout(() => setCopiedWpp(false), 2200);
  };

  const handlePrintPdf = () => {
    const valid = draftItems.filter((i) => i.description.trim());
    if (valid.length === 0) return;
    const win = window.open('', '_blank');
    if (!win) {
      setStatusMsg('Permita pop-ups no navegador para gerar o PDF.');
      return;
    }
    win.document.write(`
      <html><head><title>Solicitação de Material - ${project.nickname}</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 28px; color: #041028; }
        h1 { color: #0050A5; margin: 0 0 4px 0; font-size: 20px; }
        .sub { color: #475569; font-size: 12px; margin-bottom: 18px; }
        table { width: 100%; border-collapse: collapse; margin-top: 12px; }
        th { background: #041028; color: #fff; text-align: left; padding: 8px; font-size: 12px; }
        td { border: 1px solid #cbd5e1; padding: 8px; font-size: 12px; }
      </style></head><body>
      <h1>LAZERTEC PISCINAS — SOLICITAÇÃO DE MATERIAIS</h1>
      <div class="sub"><strong>Obra:</strong> ${project.nickname} | <strong>Endereço:</strong> ${project.address || ''} | <strong>Solicitante:</strong> ${requester} | <strong>Data:</strong> ${formatDateBR(todayISO())}</div>
      <table>
        <thead><tr><th>#</th><th>Qtd</th><th>Unid.</th><th>Descrição do Material</th><th>Observação</th></tr></thead>
        <tbody>
          ${valid.map((it, i) => `<tr><td>${i + 1}</td><td>${it.quantity}</td><td>${it.unit}</td><td>${it.description}</td><td>${it.observation || ''}</td></tr>`).join('')}
        </tbody>
      </table>
      <script>window.onload = function(){ window.print(); }</script>
      </body></html>
    `);
    win.document.close();
  };

  return (
    <div className="space-y-2.5">
      <CollapsibleBlock title="Novo Pedido de Material (Voz ao Vivo, Áudio WhatsApp ou Texto)" icon={Mic} darkHeader>
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              placeholder="Solicitante (Ex: Mestre João)"
              value={requester}
              onChange={(e) => setRequester(e.target.value)}
              className="text-xs border border-slate-300 rounded px-2 py-1 w-48"
            />
            <button
              type="button"
              onClick={toggleLiveSpeech}
              className={`text-xs font-bold px-3 py-1 rounded flex items-center gap-1 ${
                isListening ? 'bg-rose-600 text-white animate-pulse' : 'bg-[#0050A5] text-white'
              }`}
            >
              {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              {isListening ? 'Parar Ditado' : 'Ditar por Voz (Grátis)'}
            </button>
            <button
              type="button"
              onClick={toggleRecordAudio}
              className={`text-xs font-bold px-3 py-1 rounded flex items-center gap-1 ${
                isRecording ? 'bg-rose-600 text-white animate-pulse' : 'bg-[#007B9E] text-white'
              }`}
            >
              {isRecording ? <Square className="w-3.5 h-3.5" /> : <FileAudio className="w-3.5 h-3.5" />}
              {isRecording ? 'Parar Gravação' : 'Gravar Áudio (IA)'}
            </button>
            <label className="text-xs font-bold bg-slate-100 hover:bg-slate-200 border border-slate-300 px-2.5 py-1 rounded cursor-pointer flex items-center gap-1">
              <Upload className="w-3.5 h-3.5" /> Áudio WhatsApp
              <input type="file" accept="audio/*" onChange={handleUploadAudio} className="hidden" />
            </label>
          </div>

          <textarea
            rows={2}
            placeholder="Dite ou digite aqui: Ex: 20 sacos de cimento CP2, 3 m3 de areia média, 10 barras de ferro 3/8..."
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            className="w-full text-xs border border-slate-300 rounded p-2"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExtractItems}
                disabled={isProcessingAi}
                className="bg-[#041028] text-white text-xs font-bold px-3 py-1 rounded flex items-center gap-1"
              >
                <Sparkles className="w-3.5 h-3.5 text-cyan-300" /> Montar Tabela Editável
              </button>
              <button
                type="button"
                onClick={handleAddEmptyRow}
                className="text-xs font-bold border border-slate-300 px-2.5 py-1 rounded hover:bg-slate-100"
              >
                + Linha Manual
              </button>
            </div>
            {statusMsg && <span className="text-[11px] font-bold text-[#0050A5]">{statusMsg}</span>}
          </div>

          {draftItems.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-slate-200">
              <div className="overflow-x-auto border border-slate-200 rounded">
                <table className="w-full text-xs">
                  <thead className="bg-slate-100 text-[10px] uppercase text-slate-700">
                    <tr>
                      <th className="py-1 px-2 text-left w-16">Qtd</th>
                      <th className="py-1 px-2 text-left w-20">Unid.</th>
                      <th className="py-1 px-2 text-left">Material</th>
                      <th className="py-1 px-2 text-left">Observação</th>
                      <th className="py-1 px-1 text-center w-8"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {draftItems.map((it, idx) => (
                      <tr key={it.id}>
                        <td className="p-1">
                          <input
                            type="text"
                            value={it.quantity}
                            onChange={(e) => {
                              const copy = [...draftItems];
                              copy[idx].quantity = e.target.value;
                              setDraftItems(copy);
                            }}
                            className="w-full text-xs font-bold border border-slate-300 rounded px-1.5 py-0.5"
                          />
                        </td>
                        <td className="p-1">
                          <input
                            type="text"
                            value={it.unit}
                            onChange={(e) => {
                              const copy = [...draftItems];
                              copy[idx].unit = e.target.value;
                              setDraftItems(copy);
                            }}
                            className="w-full text-xs border border-slate-300 rounded px-1.5 py-0.5"
                          />
                        </td>
                        <td className="p-1">
                          <input
                            type="text"
                            value={it.description}
                            onChange={(e) => {
                              const copy = [...draftItems];
                              copy[idx].description = e.target.value;
                              setDraftItems(copy);
                            }}
                            className="w-full text-xs border border-slate-300 rounded px-1.5 py-0.5"
                          />
                        </td>
                        <td className="p-1">
                          <input
                            type="text"
                            value={it.observation}
                            onChange={(e) => {
                              const copy = [...draftItems];
                              copy[idx].observation = e.target.value;
                              setDraftItems(copy);
                            }}
                            className="w-full text-xs border border-slate-300 rounded px-1.5 py-0.5"
                          />
                        </td>
                        <td className="p-1 text-center">
                          <button
                            type="button"
                            onClick={() => setDraftItems(draftItems.filter((_, i) => i !== idx))}
                            className="text-slate-400 hover:text-rose-700"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button type="button" onClick={handleSaveRequest} className="bg-[#0050A5] text-white text-xs font-bold px-3 py-1 rounded">
                  Salvar Histórico
                </button>
                <button type="button" onClick={handlePrintPdf} className="bg-[#041028] text-white text-xs font-bold px-3 py-1 rounded flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5" /> Gerar PDF Cotação
                </button>
                <button type="button" onClick={handleCopyWpp} className="bg-emerald-600 text-white text-xs font-bold px-3 py-1 rounded flex items-center gap-1">
                  <Copy className="w-3.5 h-3.5" /> {copiedWpp ? 'Copiado!' : 'Copiar WhatsApp'}
                </button>
                <button type="button" onClick={handleSendToMaterials} className="bg-amber-600 text-white text-xs font-bold px-3 py-1 rounded">
                  Lançar em Materiais (A Comprar)
                </button>
              </div>
            </div>
          )}
        </div>
      </CollapsibleBlock>

      <CollapsibleBlock title={`Solicitações Anteriores (${(project.materialRequests || []).length})`} icon={History}>
        <div className="space-y-2 text-xs">
          {(project.materialRequests || []).length === 0 ? (
            <p className="text-slate-500">Nenhuma solicitação registrada.</p>
          ) : (
            (project.materialRequests || []).map((req) => (
              <div key={req.id} className="border border-slate-200 rounded p-2 bg-slate-50">
                <div className="flex justify-between font-bold text-slate-800 mb-1">
                  <span>{req.requester}</span>
                  <span className="text-[10px] text-slate-500">{req.createdAt}</span>
                </div>
                <ul className="list-disc pl-4 text-[11px] text-slate-700">
                  {(req.items || []).map((it) => (
                    <li key={it.id}>{it.quantity} {it.unit} — {it.description}</li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </div>
      </CollapsibleBlock>
    </div>
  );
}

// ============================================================================
// ABA 7: CHECKLISTS TÉCNICOS (COM SUBITENS E OPÇÃO DE AGRUPAR POR ETAPA)
// ============================================================================
function TabChecklists({ project, updateProject, currentUser }) {
  const [groupByStage, setGroupByStage] = useState(true);
  const [collapsedStages, setCollapsedStages] = useState({});
  const [newStage, setNewStage] = useState('Locação e Escavação');
  const [newItemText, setNewItemText] = useState('');
  const [subDrafts, setSubDrafts] = useState({});
  const [openSubInput, setOpenSubInput] = useState({});

  const rawChecklists = project.checklists || [];
  const visibleChecklists = useMemo(() => {
    if (!currentUser?.checklistFilter) return rawChecklists;
    return rawChecklists.filter((c) =>
      normalizeText(c.stage).includes(normalizeText(currentUser.checklistFilter))
    );
  }, [rawChecklists, currentUser]);

  const toggleMainCheck = (id) => {
    const updated = rawChecklists.map((c) => {
      if (c.id !== id) return c;
      const next = !c.checked;
      return {
        ...c,
        checked: next,
        checkedBy: next ? currentUser?.login || 'Equipe' : '',
        checkedAt: next ? todayISO() : ''
      };
    });
    updateProject({ checklists: updated });
  };

  const handleAddChecklistItem = (e) => {
    e.preventDefault();
    if (!newItemText.trim()) return;
    const targetStage = currentUser?.checklistFilter || newStage;
    const item = {
      id: `chk-${Date.now()}`,
      stage: targetStage,
      item: newItemText.trim(),
      checked: false,
      checkedBy: '',
      checkedAt: '',
      subitems: []
    };
    updateProject({ checklists: [...rawChecklists, item] });
    setNewItemText('');
  };

  const handleAddSubitem = (checkId) => {
    const text = (subDrafts[checkId] || '').trim();
    if (!text) return;
    const updated = rawChecklists.map((c) => {
      if (c.id !== checkId) return c;
      const subs = c.subitems || [];
      return {
        ...c,
        subitems: [...subs, { id: `sub-${Date.now()}`, text, checked: false }]
      };
    });
    updateProject({ checklists: updated });
    setSubDrafts((prev) => ({ ...prev, [checkId]: '' }));
  };

  const toggleSubitem = (checkId, subId) => {
    const updated = rawChecklists.map((c) => {
      if (c.id !== checkId) return c;
      return {
        ...c,
        subitems: (c.subitems || []).map((s) => (s.id === subId ? { ...s, checked: !s.checked } : s))
      };
    });
    updateProject({ checklists: updated });
  };

  const deleteSubitem = (checkId, subId) => {
    const updated = rawChecklists.map((c) => {
      if (c.id !== checkId) return c;
      return {
        ...c,
        subitems: (c.subitems || []).filter((s) => s.id !== subId)
      };
    });
    updateProject({ checklists: updated });
  };

  const groupedStages = useMemo(() => {
    const map = {};
    visibleChecklists.forEach((c) => {
      const st = c.stage || 'Geral';
      if (!map[st]) map[st] = [];
      map[st].push(c);
    });
    return Object.entries(map);
  }, [visibleChecklists]);

  const expandAll = () => setCollapsedStages({});
  const collapseAll = () => {
    const all = {};
    groupedStages.forEach(([st]) => {
      all[st] = true;
    });
    setCollapsedStages(all);
  };

  const renderChecklistRow = (c) => {
    const subs = c.subitems || [];
    const subDone = subs.filter((s) => s.checked).length;
    const isSubOpen = !!openSubInput[c.id];

    return (
      <div key={c.id} className="py-1.5 px-2.5 border-b border-slate-200 last:border-0 hover:bg-slate-50/70">
        <div className="flex items-start justify-between gap-2">
          <label className="flex items-start gap-2 cursor-pointer flex-1 min-w-0">
            <input
              type="checkbox"
              checked={!!c.checked}
              onChange={() => toggleMainCheck(c.id)}
              className="mt-0.5 rounded border-slate-400 text-[#0050A5]"
            />
            <div className="min-w-0 flex-1">
              <div className={`text-xs ${c.checked ? 'line-through text-slate-400' : 'font-semibold text-slate-900'}`}>
                {!groupByStage && (
                  <span className="text-[9.5px] font-bold bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded mr-1.5">
                    {c.stage}
                  </span>
                )}
                {c.item}
                {subs.length > 0 && (
                  <span className="ml-1.5 text-[10px] font-bold text-[#007B9E]">
                    ({subDone}/{subs.length} subitens)
                  </span>
                )}
              </div>
              {c.checked && c.checkedBy && (
                <div className="text-[9.5px] text-emerald-700">
                  Conferido por {c.checkedBy} em {formatDateBR(c.checkedAt)}
                </div>
              )}
            </div>
          </label>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setOpenSubInput((prev) => ({ ...prev, [c.id]: !prev[c.id] }))}
              title="Adicionar subitem"
              className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-50 text-[#0050A5] hover:bg-[#0050A5] hover:text-white transition"
            >
              + Subitem
            </button>
            <button
              type="button"
              onClick={() => updateProject({ checklists: rawChecklists.filter((x) => x.id !== c.id) })}
              className="text-slate-400 hover:text-rose-700 p-0.5"
              title="Excluir atividade"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {(subs.length > 0 || isSubOpen) && (
          <div className="ml-6 mt-1.5 pl-2.5 border-l-2 border-cyan-300 space-y-1">
            {subs.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-2 text-[11px]">
                <label className="flex items-center gap-1.5 cursor-pointer flex-1">
                  <input
                    type="checkbox"
                    checked={!!s.checked}
                    onChange={() => toggleSubitem(c.id, s.id)}
                    className="rounded border-slate-400"
                  />
                  <span className={s.checked ? 'line-through text-slate-400' : 'text-slate-800'}>{s.text}</span>
                </label>
                <button
                  type="button"
                  onClick={() => deleteSubitem(c.id, s.id)}
                  className="text-slate-400 hover:text-rose-700"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}

            {isSubOpen && (
              <div className="flex items-center gap-1 pt-0.5">
                <input
                  type="text"
                  placeholder="Novo subitem de conferência..."
                  value={subDrafts[c.id] || ''}
                  onChange={(e) => setSubDrafts((prev) => ({ ...prev, [c.id]: e.target.value }))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddSubitem(c.id);
                    }
                  }}
                  className="flex-1 text-[11px] border border-slate-300 rounded px-2 py-0.5"
                />
                <button
                  type="button"
                  onClick={() => handleAddSubitem(c.id)}
                  className="text-[10.5px] font-bold bg-[#007B9E] text-white px-2 py-0.5 rounded"
                >
                  Salvar
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-2.5">
      <CollapsibleBlock
        title="Checklists Técnicos de Qualidade & Execução"
        icon={ClipboardCheck}
        rightContent={
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setGroupByStage((g) => !g)}
              className={`text-[10.5px] font-bold px-2 py-0.5 rounded border transition ${
                groupByStage
                  ? 'bg-[#0050A5] text-white border-[#0050A5]'
                  : 'bg-white text-slate-700 border-slate-300'
              }`}
            >
              {groupByStage ? 'Agrupado por Etapa' : 'Agrupar por Etapa'}
            </button>
            {groupByStage && (
              <>
                <button type="button" onClick={expandAll} className="text-[10px] font-bold text-[#0050A5] hover:underline">
                  Expandir
                </button>
                <button type="button" onClick={collapseAll} className="text-[10px] font-bold text-slate-600 hover:underline">
                  Recolher
                </button>
              </>
            )}
          </div>
        }
      >
        <form onSubmit={handleAddChecklistItem} className="grid grid-cols-1 sm:grid-cols-12 gap-1.5">
          {!currentUser?.checklistFilter && (
            <select
              value={newStage}
              onChange={(e) => setNewStage(e.target.value)}
              className="sm:col-span-4 text-xs font-bold border border-slate-300 rounded px-2 py-1"
            >
              {[...new Set([...STAGES.filter((s) => s !== 'Não Iniciado' && s !== 'Concluída'), 'Revestimento', 'Equipamentos'])].map(
                (st) => (
                  <option key={st} value={st}>{st}</option>
                )
              )}
            </select>
          )}
          <input
            type="text"
            placeholder="Nova atividade de verificação técnica..."
            value={newItemText}
            onChange={(e) => setNewItemText(e.target.value)}
            className={`${currentUser?.checklistFilter ? 'sm:col-span-10' : 'sm:col-span-6'} text-xs border border-slate-300 rounded px-2 py-1`}
          />
          <button type="submit" className="sm:col-span-2 bg-[#0050A5] text-white text-xs font-bold rounded py-1">
            + Atividade
          </button>
        </form>
      </CollapsibleBlock>

      {groupByStage ? (
        <div className="space-y-2">
          {groupedStages.map(([stageName, stageItems]) => {
            const done = stageItems.filter((i) => i.checked).length;
            const pct = stageItems.length > 0 ? Math.round((done / stageItems.length) * 100) : 0;
            const isCollapsed = !!collapsedStages[stageName];

            return (
              <div key={stageName} className="bg-white border border-slate-300 rounded-lg overflow-hidden shadow-2xs">
                <button
                  type="button"
                  onClick={() =>
                    setCollapsedStages((prev) => ({ ...prev, [stageName]: !prev[stageName] }))
                  }
                  className="w-full flex items-center justify-between px-3 py-1.5 bg-slate-100 hover:bg-slate-200/70 border-b border-slate-300 text-left"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-4 h-4 rounded bg-white border border-slate-300 flex items-center justify-center text-[11px] font-black text-[#0050A5]">
                      {isCollapsed ? '+' : '−'}
                    </span>
                    <span className="text-xs font-black text-slate-900">{stageName}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-20 h-1.5 bg-slate-300 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-600" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-[10.5px] font-bold text-slate-700">
                      {done}/{stageItems.length} ({pct}%)
                    </span>
                  </div>
                </button>
                {!isCollapsed && <div>{stageItems.map(renderChecklistRow)}</div>}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white border border-slate-300 rounded-lg overflow-hidden">
          {visibleChecklists.map(renderChecklistRow)}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// ABA 9: CONTABILIDADE & NOTAS FISCAIS (NFS-e / NF-e)
// ============================================================================
function TabContabilidade({ project, updateProject }) {
  const m = calcProjectMetrics(project);
  const [nfType, setNfType] = useState('NFS-e (Serviço)');
  const [nfNumber, setNfNumber] = useState('');
  const [nfDate, setNfDate] = useState(todayISO());
  const [nfValue, setNfValue] = useState('');
  const [nfTax, setNfTax] = useState('');

  const handleAddNf = (e) => {
    e.preventDefault();
    const v = Number(nfValue);
    if (!nfNumber.trim() || v <= 0) return;
    const taxVal = nfTax !== '' ? Number(nfTax) || 0 : v * ((Number(project.estimatedTaxRate) || 0) / 100);
    updateProject({
      invoices: [
        ...(project.invoices || []),
        { id: `nf-${Date.now()}`, type: nfType, number: nfNumber.trim(), date: nfDate, value: v, taxAmount: taxVal, status: 'Emitida' }
      ]
    });
    setNfNumber('');
    setNfValue('');
    setNfTax('');
  };

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div className="bg-white border border-slate-300 rounded-lg p-2">
          <div className="text-[9.5px] font-bold uppercase text-slate-500">Alíquota Imposto (%)</div>
          <input
            type="number"
            step="0.1"
            value={project.estimatedTaxRate ?? 8.5}
            onChange={(e) => updateProject({ estimatedTaxRate: Number(e.target.value) || 0 })}
            className="w-full text-xs font-black border border-slate-300 rounded px-2 py-1 mt-0.5"
          />
        </div>
        <div className="bg-blue-50 border border-blue-300 rounded-lg p-2">
          <div className="text-[9.5px] font-bold uppercase text-[#0050A5]">Total Faturado (NFs)</div>
          <div className="text-sm font-black text-[#041028] mt-1">{formatBRL(m.invoicedTotal)}</div>
        </div>
        <div className="bg-amber-50 border border-amber-300 rounded-lg p-2">
          <div className="text-[9.5px] font-bold uppercase text-amber-800">Saldo a Faturar</div>
          <div className="text-sm font-black text-amber-950 mt-1">{formatBRL(m.toInvoice)}</div>
        </div>
        <div className="bg-rose-50 border border-rose-300 rounded-lg p-2">
          <div className="text-[9.5px] font-bold uppercase text-rose-800">Impostos Apurados + Prev.</div>
          <div className="text-sm font-black text-rose-950 mt-1">{formatBRL(m.taxesTotal)}</div>
        </div>
      </div>

      <CollapsibleBlock title="Emitir / Registrar Nota Fiscal" icon={Receipt} darkHeader>
        <form onSubmit={handleAddNf} className="grid grid-cols-2 sm:grid-cols-12 gap-1.5 mb-2">
          <select value={nfType} onChange={(e) => setNfType(e.target.value)} className="sm:col-span-3 text-xs font-bold border border-slate-300 rounded px-2 py-1">
            <option value="NFS-e (Serviço)">NFS-e (Serviço)</option>
            <option value="NF-e (Produto)">NF-e (Produto)</option>
          </select>
          <input type="text" placeholder="Número NF" value={nfNumber} onChange={(e) => setNfNumber(e.target.value)} className="sm:col-span-2 text-xs border border-slate-300 rounded px-2 py-1" />
          <input type="date" value={nfDate} onChange={(e) => setNfDate(e.target.value)} className="sm:col-span-2 text-xs border border-slate-300 rounded px-2 py-1" />
          <input type="number" step="0.01" placeholder="Valor NF R$" value={nfValue} onChange={(e) => setNfValue(e.target.value)} className="sm:col-span-2 text-xs font-bold border border-slate-300 rounded px-2 py-1" />
          <input type="number" step="0.01" placeholder="Imposto R$ (Auto)" value={nfTax} onChange={(e) => setNfTax(e.target.value)} className="sm:col-span-1 text-xs border border-slate-300 rounded px-1.5 py-1" />
          <button type="submit" className="sm:col-span-2 bg-[#0050A5] text-white text-xs font-bold rounded py-1">Lançar NF</button>
        </form>

        <div className="divide-y divide-slate-200 text-xs">
          {(project.invoices || []).map((nf) => (
            <div key={nf.id} className="flex items-center justify-between py-1">
              <span>
                <b className="text-[#0050A5] mr-2">{nf.type} #{nf.number}</b>
                <span className="text-slate-500 mr-2">{formatDateBR(nf.date)}</span>
              </span>
              <div className="flex items-center gap-3">
                <span>NF: <b>{formatBRL(nf.value)}</b></span>
                <span className="text-rose-700">Imp: <b>{formatBRL(nf.taxAmount)}</b></span>
                <button
                  type="button"
                  onClick={() => updateProject({ invoices: project.invoices.filter((x) => x.id !== nf.id) })}
                  className="text-slate-400 hover:text-rose-700"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </CollapsibleBlock>
    </div>
  );
}

// ============================================================================
// ABA 10: DRE INDIVIDUAL DA OBRA
// ============================================================================
function TabDreObra({ project }) {
  const m = calcProjectMetrics(project);
  const base = Math.max(1, m.grossSale);
  const lines = [
    { label: '(+) Venda Bruta Total (Contrato + Aditivos)', real: m.received, proj: m.grossSale },
    { label: '(−) Mão de Obra Empreiteiros', real: -m.laborPaid, proj: -m.laborContracted },
    { label: '(−) Materiais de Construção', real: -m.matRealized, proj: -m.matTotal },
    { label: '(−) Equipamentos & Automação', real: -m.eqRealized, proj: -m.eqTotal },
    { label: '(−) Impostos / Tributação', real: -m.taxesInvoiced, proj: -m.taxesTotal },
    { label: '(=) Resultado / Lucro da Obra', real: m.realBalance, proj: m.projectedProfit, bold: true }
  ];

  return (
    <CollapsibleBlock title={`Demonstrativo de Resultado (DRE) — ${project.nickname}`} icon={PieChart} darkHeader bodyClassName="p-0">
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-slate-100 text-[10px] uppercase text-slate-700 border-b border-slate-300">
            <tr>
              <th className="py-2 px-3 text-left">Rubrica</th>
              <th className="py-2 px-2.5 text-right">Realizado (Caixa)</th>
              <th className="py-2 px-2.5 text-right">Projetado (Final)</th>
              <th className="py-2 px-2.5 text-right">% Venda</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {lines.map((l) => (
              <tr key={l.label} className={l.bold ? 'bg-blue-50 font-black text-[#041028]' : ''}>
                <td className="py-2 px-3">{l.label}</td>
                <td className={`py-2 px-2.5 text-right ${l.real < 0 ? 'text-rose-700' : 'text-emerald-800'}`}>{formatBRL(l.real)}</td>
                <td className={`py-2 px-2.5 text-right ${l.proj < 0 ? 'text-rose-800' : 'text-[#0050A5]'}`}>{formatBRL(l.proj)}</td>
                <td className="py-2 px-2.5 text-right text-slate-600">{((Math.abs(l.proj) / base) * 100).toFixed(1)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </CollapsibleBlock>
  );
}

// ============================================================================
// TELA DE LOGIN + CAPTURA DE GPS / AUDITORIA
// ============================================================================
function LoginScreen({ onLoginSuccess, accessLogs }) {
  const [selectedUserId, setSelectedUserId] = useState(SYSTEM_USERS[0].id);
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const user = SYSTEM_USERS.find((u) => u.id === selectedUserId);
    if (!user || password !== user.password) {
      setErrorMsg('Senha incorreta. Tente novamente.');
      return;
    }
    onLoginSuccess(user);
  };

  return (
    <div className="min-h-screen bg-[#041028] flex items-center justify-center p-4">
      <style>{GLOBAL_APP_STYLES}</style>
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden">
        <div className="bg-gradient-to-r from-[#041028] to-[#0050A5] p-6 text-white text-center">
          <div className="w-12 h-12 rounded-xl bg-[#00A2C9] text-[#041028] font-black text-xl flex items-center justify-center mx-auto mb-2 shadow">
            LT
          </div>
          <h1 className="text-lg font-black tracking-tight">Lazertec ERP <span className="text-cyan-300 text-xs">{APP_VERSION}</span></h1>
          <p className="text-xs text-slate-300 mt-0.5">Gestão de Obras de Piscinas em Concreto Armado</p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Perfil de Acesso</label>
            <select
              value={selectedUserId}
              onChange={(e) => {
                setSelectedUserId(e.target.value);
                setErrorMsg('');
              }}
              className="w-full text-sm font-bold border border-slate-300 rounded-lg px-3 py-2 bg-white text-slate-900"
            >
              {SYSTEM_USERS.map((u) => (
                <option key={u.id} value={u.id}>{u.login}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Senha</label>
            <input
              type="password"
              placeholder="Digite sua senha..."
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setErrorMsg('');
              }}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2"
            />
          </div>

          {errorMsg && (
            <div className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            className="w-full bg-[#0050A5] hover:bg-[#041028] text-white font-black text-sm py-2.5 rounded-lg transition shadow"
          >
            Entrar no Sistema
          </button>

          {accessLogs.length > 0 && (
            <div className="text-[10px] text-slate-400 text-center pt-1">
              Último acesso: {accessLogs[0].userLogin} ({accessLogs[0].timestamp})
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// COMPONENTE PRINCIPAL: APP LAZERTEC ERP (v2.19)
// ============================================================================
export default function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const savedId = localStorage.getItem(STORAGE_KEYS.AUTH_SESSION);
      return SYSTEM_USERS.find((u) => u.id === savedId) || null;
    } catch {
      return null;
    }
  });

  const [projects, setProjects] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.PROJECTS);
      return raw ? JSON.parse(raw) : INITIAL_PROJECTS;
    } catch {
      return INITIAL_PROJECTS;
    }
  });

  const [contractorPayments, setContractorPayments] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.CONTRACTOR_PAYMENTS);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [accessLogs, setAccessLogs] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.ACCESS_LOGS);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [supabaseUrl, setSupabaseUrl] = useState(
    () => (localStorage.getItem(STORAGE_KEYS.SUPABASE_URL) || DEFAULT_SUPABASE_URL || '').trim().replace(/\/+$/, '')
  );
  const [supabaseKey, setSupabaseKey] = useState(
    () => (localStorage.getItem(STORAGE_KEYS.SUPABASE_KEY) || DEFAULT_SUPABASE_ANON_KEY || '').trim()
  );
  const [geminiKey, setGeminiKey] = useState(
    () => (localStorage.getItem(STORAGE_KEYS.GEMINI_KEY) || DEFAULT_GEMINI_API_KEY || '').trim()
  );

  const [syncStatus, setSyncStatus] = useState('local'); // 'local' | 'syncing' | 'online' | 'error'
  const [syncMessage, setSyncMessage] = useState('');
  const [showCloudModal, setShowCloudModal] = useState(false);
  const [showNewProjectModal, setShowNewProjectModal] = useState(false);
  const [newProjName, setNewProjName] = useState('');
  const [newProjClient, setNewProjClient] = useState('');
  const [newProjNeighborhood, setNewProjNeighborhood] = useState('');
  const [newProjValue, setNewProjValue] = useState('');

  const [deleteConfirmProj, setDeleteConfirmProj] = useState(null);
  const [drillState, setDrillState] = useState(null);
  const [previewAttachment, setPreviewAttachment] = useState(null);

  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [overviewTab, setOverviewTab] = useState('painel');
  const [projectTab, setProjectTab] = useState('onepage');
  const [searchQuery, setSearchQuery] = useState('');

  // Persistência local automática
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(projects));
    } catch {}
  }, [projects]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CONTRACTOR_PAYMENTS, JSON.stringify(contractorPayments));
    } catch {}
  }, [contractorPayments]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ACCESS_LOGS, JSON.stringify(accessLogs.slice(0, 60)));
    } catch {}
  }, [accessLogs]);

  // Sincronização inicial com Supabase se configurado
  const pullFromCloud = async (customUrl = supabaseUrl, customKey = supabaseKey) => {
    const cleanUrl = (customUrl || '').trim().replace(/\/+$/, '');
    const cleanKey = (customKey || '').trim();
    if (!cleanUrl || !cleanKey) {
      setSyncStatus('local');
      setSyncMessage('Informe a Supabase URL e a Anon Key para conectar.');
      return false;
    }
    setSyncStatus('syncing');
    setSyncMessage('Conectando ao Supabase...');
    try {
      const res = await fetch(`${cleanUrl}/rest/v1/lazertec_obras?select=*`, {
        headers: {
          apikey: cleanKey,
          Authorization: `Bearer ${cleanKey}`
        }
      });
      if (!res.ok) {
        const errText = await res.text();
        let detail = `Erro HTTP ${res.status}`;
        if (res.status === 404 || errText.includes('lazertec_obras')) {
          detail = 'Tabela "lazertec_obras" não encontrada. Rode o script SQL no Supabase.';
        } else if (res.status === 401 || res.status === 403) {
          detail = 'Chave Anon Key inválida ou bloqueada por permissão RLS.';
        }
        throw new Error(detail);
      }
      const rows = await res.json();
      if (Array.isArray(rows) && rows.length > 0) {
        const cloudProjects = rows.map((r) => r.dados).filter(Boolean);
        if (cloudProjects.length > 0) setProjects(cloudProjects);
        setSyncStatus('online');
        setSyncMessage(`Conectado! ${cloudProjects.length} obra(s) sincronizada(s) da nuvem.`);
      } else {
        setSyncStatus('online');
        setSyncMessage('Conectado! Nenhuma obra na nuvem ainda — clique em "Enviar Obras Locais para Nuvem".');
      }
      return true;
    } catch (err) {
      setSyncStatus('error');
      setSyncMessage(err?.message || 'Falha de rede ao conectar no Supabase. Verifique a URL.');
      return false;
    }
  };

  useEffect(() => {
    if (!supabaseUrl || !supabaseKey) return;
    pullFromCloud(supabaseUrl, supabaseKey);
  }, [supabaseUrl, supabaseKey]);

  const upsertProjectToCloud = async (proj) => {
    const cleanUrl = (supabaseUrl || '').trim().replace(/\/+$/, '');
    const cleanKey = (supabaseKey || '').trim();
    if (!cleanUrl || !cleanKey) return false;
    setSyncStatus('syncing');
    try {
      const m = calcProjectMetrics(proj);
      const res = await fetch(`${cleanUrl}/rest/v1/lazertec_obras`, {
        method: 'POST',
        headers: {
          apikey: cleanKey,
          Authorization: `Bearer ${cleanKey}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates'
        },
        body: JSON.stringify({
          id: proj.id,
          apelido: proj.nickname,
          cliente: proj.client,
          endereco: proj.address,
          bairro: proj.neighborhood,
          status_atual: proj.stage,
          valor_venda_bruto: m.grossSale,
          dados: proj,
          updated_at: new Date().toISOString(),
          updated_by: currentUser?.login || 'Sistema'
        })
      });
      if (!res.ok) {
        const errBody = await res.text();
        setSyncStatus('error');
        setSyncMessage(`Erro ao salvar obra (${res.status}): ${errBody.slice(0, 100)}`);
        return false;
      }
      setSyncStatus('online');
      setSyncMessage('Dados sincronizados com sucesso!');
      return true;
    } catch (err) {
      setSyncStatus('error');
      setSyncMessage(err?.message || 'Erro de conexão ao enviar dados.');
      return false;
    }
  };

  const pushAllProjectsToCloud = async () => {
    if (!supabaseUrl || !supabaseKey) {
      setSyncMessage('Preencha a Supabase URL e a Anon Key primeiro.');
      return;
    }
    let okCount = 0;
    for (const p of projects) {
      const ok = await upsertProjectToCloud(p);
      if (ok) okCount++;
    }
    if (okCount === projects.length) {
      setSyncMessage(`${okCount} obra(s) enviada(s) para o Supabase com sucesso!`);
    }
  };

  const handleLoginSuccess = (user) => {
    setCurrentUser(user);
    localStorage.setItem(STORAGE_KEYS.AUTH_SESSION, user.id);
    const logEntry = {
      id: `log-${Date.now()}`,
      userLogin: user.login,
      timestamp: `${formatDateBR(todayISO())} ${new Date().toTimeString().slice(0, 5)}`,
      gps: 'Capturando...'
    };
    setAccessLogs((prev) => [logEntry, ...prev]);

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = `${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`;
          setAccessLogs((prev) =>
            prev.map((l) => (l.id === logEntry.id ? { ...l, gps: coords } : l))
          );
        },
        () => {
          setAccessLogs((prev) =>
            prev.map((l) => (l.id === logEntry.id ? { ...l, gps: 'Não autorizado' } : l))
          );
        },
        { timeout: 6000 }
      );
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setSelectedProjectId(null);
    localStorage.removeItem(STORAGE_KEYS.AUTH_SESSION);
  };

  if (!currentUser) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} accessLogs={accessLogs} />;
  }

  const isMaster = currentUser.isMaster;
  const defaultProjectTab = currentUser.allowedTabs?.[0] || 'onepage';

  // Filtra obras acessíveis ao perfil
  const accessibleProjects = projects.filter((p) => {
    if (currentUser.allProjects) return true;
    const target = normalizeText(currentUser.matchName);
    if (!target) return false;
    return (p.laborGroups || []).some((g) => normalizeText(g.contractor).includes(target));
  });

  const filteredProjects = accessibleProjects.filter((p) => {
    if (!searchQuery.trim()) return true;
    const q = normalizeText(searchQuery);
    return normalizeText(`${p.nickname} ${p.client} ${p.neighborhood} ${p.stage}`).includes(q);
  });

  const activeProject = selectedProjectId
    ? accessibleProjects.find((p) => p.id === selectedProjectId) || null
    : null;

  const updateActiveProject = (patch) => {
    if (!activeProject) return;
    const updated = { ...activeProject, ...patch };
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    upsertProjectToCloud(updated);
  };

  const handleCreateProject = (e) => {
    e.preventDefault();
    if (!newProjName.trim()) return;
    const created = {
      id: `obra-${Date.now()}`,
      nickname: newProjName.trim(),
      client: newProjClient.trim(),
      phone: '',
      address: '',
      neighborhood: newProjNeighborhood.trim(),
      dimensions: '',
      poolType: 'Concreto Armado',
      scopeSummary: '',
      stage: 'Não Iniciado',
      contractDate: todayISO(),
      startDate: todayISO(),
      deadlineDays: 60,
      deadlineType: 'uteis',
      baseSaleValue: Number(newProjValue) || 0,
      estimatedTaxRate: 8.5,
      salesAdditions: [],
      receipts: [],
      laborGroups: [],
      materials: [],
      equipment: [],
      materialRequests: [],
      checklists: JSON.parse(JSON.stringify(DEFAULT_CHECKLIST_TEMPLATE)),
      invoices: [],
      projectFile: { name: '', type: '', size: '', dataUrl: '' },
      stageSchedule: [
        { id: `ss-${Date.now()}`, stage: 'Locação e Escavação', startDate: todayISO(), forecastDays: 7, forecastEndDate: addDeadlineDays(todayISO(), 7, 'corridos') || '', endDate: '', status: 'Pendente', notes: 'Etapa inicial programada' }
      ],
      stageHistory: [{ id: `sh-${Date.now()}`, date: todayISO(), stage: 'Não Iniciado', notes: 'Obra cadastrada' }]
    };
    setProjects((prev) => [created, ...prev]);
    upsertProjectToCloud(created);
    setNewProjName('');
    setNewProjClient('');
    setNewProjNeighborhood('');
    setNewProjValue('');
    setShowNewProjectModal(false);
    setSelectedProjectId(created.id);
    setProjectTab('cadastro');
  };

  const handleConfirmDeleteProject = async () => {
    if (!deleteConfirmProj) return;
    const delId = deleteConfirmProj.id;
    setProjects((prev) => prev.filter((p) => p.id !== delId));
    if (selectedProjectId === delId) setSelectedProjectId(null);
    setDeleteConfirmProj(null);
    if (supabaseUrl && supabaseKey) {
      try {
        await fetch(`${supabaseUrl}/rest/v1/lazertec_obras?id=eq.${encodeURIComponent(delId)}`, {
          method: 'DELETE',
          headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` }
        });
      } catch {}
    }
  };

  const PROJECT_TABS = [
    { id: 'onepage', label: '1 Página', icon: LayoutDashboard },
    { id: 'cadastro', label: 'Dados Cadastrais', icon: Building2 },
    { id: 'vendas', label: 'Vendas', icon: DollarSign },
    { id: 'mao_de_obra', label: 'Mão de Obra', icon: Users },
    { id: 'materiais', label: 'Materiais', icon: Package },
    { id: 'solicitacao', label: 'Solicitação Material', icon: Mic },
    { id: 'checklists', label: 'Checklists', icon: ClipboardCheck },
    { id: 'equipamentos', label: 'Equipamentos', icon: Wrench },
    { id: 'contabilidade', label: 'Contabilidade', icon: Receipt },
    { id: 'dre', label: 'DRE', icon: PieChart }
  ].filter((t) => currentUser.allowedTabs.includes(t.id));

  const effectiveProjectTab = PROJECT_TABS.some((t) => t.id === projectTab)
    ? projectTab
    : defaultProjectTab;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col md:flex-row">
      <style>{GLOBAL_APP_STYLES}</style>
      {/* BARRA LATERAL DESKTOP */}
      <aside className="hidden md:flex md:w-60 bg-[#041028] text-white flex-col shrink-0 border-r border-slate-800">
        <div className="p-3.5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#00A2C9] text-[#041028] font-black text-sm flex items-center justify-center">
              LT
            </div>
            <div>
              <div className="text-xs font-black tracking-tight">Lazertec ERP</div>
              <div className="text-[10px] text-cyan-300 font-bold">{APP_VERSION} • Piscinas</div>
            </div>
          </div>
        </div>

        {/* Navegação Visão Geral */}
        <div className="p-2 space-y-1 border-b border-slate-800">
          <button
            type="button"
            onClick={() => {
              setSelectedProjectId(null);
              setOverviewTab('painel');
            }}
            className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-bold transition ${
              !selectedProjectId && overviewTab === 'painel'
                ? 'bg-[#0050A5] text-white'
                : 'text-slate-300 hover:bg-white/10'
            }`}
          >
            <LayoutDashboard className="w-3.5 h-3.5" /> {isMaster ? 'Visão Geral' : 'Minhas Obras'}
          </button>

          {isMaster && (
            <>
              <button
                type="button"
                onClick={() => {
                  setSelectedProjectId(null);
                  setOverviewTab('gestao_financeira');
                }}
                className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-bold transition ${
                  !selectedProjectId && overviewTab === 'gestao_financeira'
                    ? 'bg-[#007B9E] text-white'
                    : 'text-slate-300 hover:bg-white/10'
                }`}
              >
                <PieChart className="w-3.5 h-3.5" /> Gestão Financeira
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedProjectId(null);
                  setOverviewTab('gestao_prazos');
                }}
                className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-bold transition ${
                  !selectedProjectId && overviewTab === 'gestao_prazos'
                    ? 'bg-[#007B9E] text-white'
                    : 'text-slate-300 hover:bg-white/10'
                }`}
              >
                <Clock className="w-3.5 h-3.5" /> Gestão de Prazos
              </button>
            </>
          )}

          {(isMaster || currentUser.canViewGestaoMateriais) && (
            <button
              type="button"
              onClick={() => {
                setSelectedProjectId(null);
                setOverviewTab('gestao_materiais');
              }}
              className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-bold transition ${
                !selectedProjectId && overviewTab === 'gestao_materiais'
                  ? 'bg-[#007B9E] text-white'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              <Package className="w-3.5 h-3.5" /> Gestão de Materiais
            </button>
          )}

          {currentUser.canViewGestaoMdo && (
            <button
              type="button"
              onClick={() => {
                setSelectedProjectId(null);
                setOverviewTab('gestao_mdo');
              }}
              className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-bold transition ${
                !selectedProjectId && overviewTab === 'gestao_mdo'
                  ? 'bg-[#007B9E] text-white'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              <Wallet className="w-3.5 h-3.5" /> Gestão de Mão de Obra
            </button>
          )}
        </div>

        {/* Lista de Obras na Barra Lateral */}
        <div className="p-2 flex-1 overflow-y-auto space-y-1">
          <div className="px-2 py-1 flex items-center justify-between text-[10px] font-bold uppercase text-slate-400">
            <span>Obras ({accessibleProjects.length})</span>
            {isMaster && (
              <button
                type="button"
                onClick={() => setShowNewProjectModal(true)}
                className="text-cyan-300 hover:text-white"
                title="Nova Obra"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          {accessibleProjects.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setSelectedProjectId(p.id);
                setProjectTab(defaultProjectTab);
              }}
              className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition ${
                selectedProjectId === p.id
                  ? 'bg-[#0050A5] text-white font-bold'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              <div className="truncate">{p.nickname}</div>
              <div className="text-[9.5px] text-cyan-300/80 truncate">{p.stage}</div>
            </button>
          ))}
        </div>

        {/* Rodapé Usuário & Sair */}
        <div className="p-2.5 border-t border-slate-800 space-y-1.5">
          <div className="text-[10.5px] text-slate-300 truncate flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#00A2C9] shrink-0" />
            <span className="truncate font-bold">{currentUser.login}</span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-1.5 text-[11px] font-bold bg-white/10 hover:bg-rose-600 text-white py-1 rounded transition"
          >
            <LogOut className="w-3.5 h-3.5" /> Sair
          </button>
        </div>
      </aside>

      {/* ÁREA PRINCIPAL */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* CABEÇALHO SUPERIOR */}
        <header className="bg-[#041028] md:bg-white text-white md:text-slate-900 border-b border-slate-300 px-3 py-2 flex items-center justify-between gap-2 sticky top-0 z-30">
          <div className="flex items-center gap-2 min-w-0">
            {/* Seletor Mobile */}
            <div className="flex md:hidden items-center gap-1.5">
              <div className="w-7 h-7 rounded bg-[#00A2C9] text-[#041028] font-black text-xs flex items-center justify-center shrink-0">
                LT
              </div>
              <select
                value={
                  selectedProjectId ||
                  (overviewTab === 'gestao_financeira'
                    ? '__gestao_financeira__'
                    : overviewTab === 'gestao_prazos'
                    ? '__gestao_prazos__'
                    : overviewTab === 'gestao_materiais'
                    ? '__gestao_materiais__'
                    : overviewTab === 'gestao_mdo'
                    ? '__gestao_mdo__'
                    : '__overview__')
                }
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '__overview__') {
                    setSelectedProjectId(null);
                    setOverviewTab('painel');
                  } else if (val === '__gestao_financeira__') {
                    setSelectedProjectId(null);
                    setOverviewTab('gestao_financeira');
                  } else if (val === '__gestao_prazos__') {
                    setSelectedProjectId(null);
                    setOverviewTab('gestao_prazos');
                  } else if (val === '__gestao_materiais__') {
                    setSelectedProjectId(null);
                    setOverviewTab('gestao_materiais');
                  } else if (val === '__gestao_mdo__') {
                    setSelectedProjectId(null);
                    setOverviewTab('gestao_mdo');
                  } else {
                    setSelectedProjectId(val);
                    setProjectTab(defaultProjectTab);
                  }
                }}
                className="dark-field text-xs font-black border border-cyan-400/50 rounded px-2 py-1 bg-[#0d1f44] text-white max-w-[185px]"
              >
                <option value="__overview__">{isMaster ? '📊 Visão Geral' : '📋 Minhas Obras'}</option>
                {isMaster && <option value="__gestao_financeira__">📈 Gestão Financeira</option>}
                {isMaster && <option value="__gestao_prazos__">⏱️ Gestão de Prazos</option>}
                {(isMaster || currentUser.canViewGestaoMateriais) && (
                  <option value="__gestao_materiais__">📦 Gestão de Materiais</option>
                )}
                {currentUser.canViewGestaoMdo && <option value="__gestao_mdo__">💼 Gestão Mão de Obra</option>}
                {accessibleProjects.map((p) => (
                  <option key={p.id} value={p.id}>🏊 {p.nickname}</option>
                ))}
              </select>
            </div>

            {/* Título Desktop */}
            <div className="hidden md:flex items-center gap-2 min-w-0">
              {activeProject ? (
                <>
                  <button
                    type="button"
                    onClick={() => setSelectedProjectId(null)}
                    className="p-1 rounded hover:bg-slate-100 text-slate-600"
                    title="Voltar"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div className="min-w-0">
                    <h1 className="text-sm font-black text-[#041028] truncate">{activeProject.nickname}</h1>
                    <div className="text-[10px] text-slate-600 truncate flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-[#007B9E]" />
                      {activeProject.client || 'Sem cliente'} • {activeProject.neighborhood || activeProject.address || 'São Paulo'}
                    </div>
                  </div>
                </>
              ) : (
                <div>
                  <h1 className="text-sm font-black text-[#041028]">
                    {overviewTab === 'gestao_financeira' && isMaster
                      ? 'Gestão Financeira (DRE Consolidado)'
                      : overviewTab === 'gestao_prazos' && isMaster
                      ? 'Gestão de Prazos (Consolidado por Obra)'
                      : overviewTab === 'gestao_materiais' && (isMaster || currentUser.canViewGestaoMateriais)
                      ? 'Gestão de Materiais & Equipamentos (Análise Consolidada)'
                      : overviewTab === 'gestao_mdo' && currentUser.canViewGestaoMdo
                      ? isMaster
                        ? 'Gestão de Mão de Obra (Conta-Corrente)'
                        : `Extrato de Mão de Obra — ${currentUser.matchName}`
                      : isMaster
                      ? 'Visão Geral da Carteira'
                      : `Minhas Obras — ${currentUser.login}`}
                  </h1>
                  <div className="text-[10px] text-slate-600">Lazertec Piscinas • Concreto Armado & Engenharia</div>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {!activeProject && overviewTab === 'painel' && (
              <input
                type="text"
                placeholder="Buscar obra..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="hidden sm:block text-xs border border-slate-300 rounded px-2 py-1 w-40"
              />
            )}

            <button
              type="button"
              onClick={() => setShowCloudModal(true)}
              className={`text-[10.5px] font-bold px-2 py-1 rounded border flex items-center gap-1 transition ${
                syncStatus === 'online'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                  : syncStatus === 'error'
                  ? 'bg-rose-50 text-rose-800 border-rose-300'
                  : syncStatus === 'syncing'
                  ? 'bg-amber-50 text-amber-800 border-amber-300'
                  : 'bg-slate-100 text-slate-700 border-slate-300'
              }`}
              title="Configurações de Nuvem Supabase, IA e Logs"
            >
              {syncStatus === 'online' ? <Cloud className="w-3.5 h-3.5" /> : <CloudOff className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">
                {syncStatus === 'online'
                  ? 'Supabase Online'
                  : syncStatus === 'error'
                  ? 'Erro Supabase'
                  : syncStatus === 'syncing'
                  ? 'Sincronizando...'
                  : 'Modo Local'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="md:hidden p-1.5 rounded bg-white/10 text-white"
              title="Sair"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        {/* MENU HORIZONTAL DE ABAS (LARGO PARA TOQUE E LEITURA) */}
        <nav className="bg-white border-b border-slate-300 px-2 overflow-x-auto">
          {!activeProject ? (
            <div className="flex items-center gap-1 min-w-max">
              <button
                type="button"
                onClick={() => setOverviewTab('painel')}
                className={`py-2.5 px-4 text-xs sm:text-[13px] font-black border-b-[3px] transition flex items-center gap-1.5 whitespace-nowrap ${
                  overviewTab === 'painel'
                    ? 'border-[#0050A5] text-[#0050A5] bg-blue-50/70'
                    : 'border-transparent text-slate-600 hover:text-slate-950 hover:bg-slate-50'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" /> {isMaster ? 'Painel Geral' : 'Minhas Obras'}
              </button>
              {isMaster && (
                <>
                  <button
                    type="button"
                    onClick={() => setOverviewTab('gestao_financeira')}
                    className={`py-2.5 px-4 text-xs sm:text-[13px] font-black border-b-[3px] transition flex items-center gap-1.5 whitespace-nowrap ${
                      overviewTab === 'gestao_financeira'
                        ? 'border-[#0050A5] text-[#0050A5] bg-blue-50/70'
                        : 'border-transparent text-slate-600 hover:text-slate-950 hover:bg-slate-50'
                    }`}
                  >
                    <PieChart className="w-4 h-4" /> Gestão Financeira
                  </button>
                  <button
                    type="button"
                    onClick={() => setOverviewTab('gestao_prazos')}
                    className={`py-2.5 px-4 text-xs sm:text-[13px] font-black border-b-[3px] transition flex items-center gap-1.5 whitespace-nowrap ${
                      overviewTab === 'gestao_prazos'
                        ? 'border-[#0050A5] text-[#0050A5] bg-blue-50/70'
                        : 'border-transparent text-slate-600 hover:text-slate-950 hover:bg-slate-50'
                    }`}
                  >
                    <Clock className="w-4 h-4" /> Gestão de Prazos
                  </button>
                </>
              )}
              {(isMaster || currentUser.canViewGestaoMateriais) && (
                <button
                  type="button"
                  onClick={() => setOverviewTab('gestao_materiais')}
                  className={`py-2.5 px-4 text-xs sm:text-[13px] font-black border-b-[3px] transition flex items-center gap-1.5 whitespace-nowrap ${
                    overviewTab === 'gestao_materiais'
                      ? 'border-[#0050A5] text-[#0050A5] bg-blue-50/70'
                      : 'border-transparent text-slate-600 hover:text-slate-950 hover:bg-slate-50'
                  }`}
                >
                  <Package className="w-4 h-4" /> Gestão de Materiais
                </button>
              )}
              {currentUser.canViewGestaoMdo && (
                <button
                  type="button"
                  onClick={() => setOverviewTab('gestao_mdo')}
                  className={`py-2.5 px-4 text-xs sm:text-[13px] font-black border-b-[3px] transition flex items-center gap-1.5 whitespace-nowrap ${
                    overviewTab === 'gestao_mdo'
                      ? 'border-[#0050A5] text-[#0050A5] bg-blue-50/70'
                      : 'border-transparent text-slate-600 hover:text-slate-950 hover:bg-slate-50'
                  }`}
                >
                  <Wallet className="w-4 h-4" /> Gestão de Mão de Obra
                </button>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-1 min-w-max">
              {PROJECT_TABS.map((t) => {
                const Icon = t.icon;
                const active = effectiveProjectTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setProjectTab(t.id)}
                    className={`py-2.5 px-4 text-xs sm:text-[13px] font-black border-b-[3px] transition flex items-center gap-1.5 whitespace-nowrap ${
                      active
                        ? 'border-[#0050A5] text-[#0050A5] bg-blue-50/70'
                        : 'border-transparent text-slate-600 hover:text-slate-950 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-4 h-4" /> {t.label}
                  </button>
                );
              })}
            </div>
          )}
        </nav>

        {/* CONTEÚDO PRINCIPAL */}
        <main className="p-2.5 sm:p-3.5 max-w-7xl w-full mx-auto flex-1">
          {!activeProject ? (
            overviewTab === 'gestao_financeira' && isMaster ? (
              <GestaoFinanceiraView
                projects={filteredProjects}
                onOpenProjectTab={(id, tab) => {
                  setSelectedProjectId(id);
                  setProjectTab(tab);
                }}
              />
            ) : overviewTab === 'gestao_prazos' && isMaster ? (
              <GestaoPrazosView
                projects={filteredProjects}
                onOpenProjectTab={(id, tab) => {
                  setSelectedProjectId(id);
                  setProjectTab(tab);
                }}
              />
            ) : overviewTab === 'gestao_materiais' && (isMaster || currentUser.canViewGestaoMateriais) ? (
              <GestaoMateriaisView
                projects={filteredProjects}
                onOpenProjectTab={(id, tab) => {
                  setSelectedProjectId(id);
                  setProjectTab(tab);
                }}
              />
            ) : overviewTab === 'gestao_mdo' && currentUser.canViewGestaoMdo ? (
              <GestaoMaoDeObraView
                projects={accessibleProjects}
                contractorPayments={contractorPayments}
                onAddStandaloneEntry={(entry) => setContractorPayments((prev) => [entry, ...prev])}
                onDeleteStandaloneEntry={(id) =>
                  setContractorPayments((prev) => prev.filter((x) => x.id !== id))
                }
                currentUser={currentUser}
                onOpenProjectTab={(id, tab) => {
                  setSelectedProjectId(id);
                  setProjectTab(tab);
                }}
              />
            ) : isMaster ? (
              <OverviewPanel
                projects={filteredProjects}
                onSelectProject={(id) => {
                  setSelectedProjectId(id);
                  setProjectTab(defaultProjectTab);
                }}
                onOpenNewProject={() => setShowNewProjectModal(true)}
                onOpenDrillDown={setDrillState}
                onRequestDeleteProject={setDeleteConfirmProj}
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {filteredProjects.length === 0 ? (
                  <div className="col-span-full bg-white border border-slate-300 rounded-xl p-6 text-center text-xs text-slate-600">
                    Nenhuma obra vinculada ao seu perfil no momento.
                  </div>
                ) : (
                  filteredProjects.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setSelectedProjectId(p.id);
                        setProjectTab(defaultProjectTab);
                      }}
                      className="text-left bg-white border border-slate-300 hover:border-[#0050A5] rounded-xl p-3.5 shadow-xs transition"
                    >
                      <div className="text-sm font-black text-[#0050A5]">{p.nickname}</div>
                      <div className="text-xs text-slate-600 mt-0.5">{p.address || p.neighborhood || 'Obra Lazertec'}</div>
                      <div className="mt-2 inline-block text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-[#0050A5]">
                        Etapa: {p.stage}
                      </div>
                    </button>
                  ))
                )}
              </div>
            )
          ) : (
            <>
              {effectiveProjectTab === 'onepage' && (
                <TabOnePage
                  project={activeProject}
                  updateProject={updateActiveProject}
                  onNavigateTab={setProjectTab}
                  onOpenDrillDown={setDrillState}
                  onPreviewAttachment={setPreviewAttachment}
                />
              )}
              {effectiveProjectTab === 'cadastro' && (
                <TabCadastro
                  project={activeProject}
                  updateProject={updateActiveProject}
                  onPreviewAttachment={setPreviewAttachment}
                  readOnly={!isMaster}
                />
              )}
              {effectiveProjectTab === 'vendas' && (
                <TabVendas project={activeProject} updateProject={updateActiveProject} />
              )}
              {effectiveProjectTab === 'mao_de_obra' && (
                <TabMaoDeObra project={activeProject} updateProject={updateActiveProject} />
              )}
              {effectiveProjectTab === 'materiais' && (
                <TabSupplyItems
                  project={activeProject}
                  updateProject={updateActiveProject}
                  fieldKey="materials"
                  titleLabel="Materiais"
                  icon={Package}
                />
              )}
              {effectiveProjectTab === 'solicitacao' && (
                <TabSolicitacaoMaterial
                  project={activeProject}
                  updateProject={updateActiveProject}
                  geminiKey={geminiKey}
                  currentUser={currentUser}
                />
              )}
              {effectiveProjectTab === 'checklists' && (
                <TabChecklists
                  project={activeProject}
                  updateProject={updateActiveProject}
                  currentUser={currentUser}
                />
              )}
              {effectiveProjectTab === 'equipamentos' && (
                <TabSupplyItems
                  project={activeProject}
                  updateProject={updateActiveProject}
                  fieldKey="equipment"
                  titleLabel="Equipamentos"
                  icon={Wrench}
                />
              )}
              {effectiveProjectTab === 'contabilidade' && (
                <TabContabilidade project={activeProject} updateProject={updateActiveProject} />
              )}
              {effectiveProjectTab === 'dre' && <TabDreObra project={activeProject} />}
            </>
          )}
        </main>
      </div>

      {/* MODAL NOVA OBRA */}
      {showNewProjectModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-300 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="bg-[#041028] text-white px-4 py-2.5 flex items-center justify-between">
              <span className="text-xs font-black uppercase">Cadastrar Nova Obra</span>
              <button type="button" onClick={() => setShowNewProjectModal(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateProject} className="p-4 space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Apelido / Nome da Obra *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Residência Morumbi - Família Costa"
                  value={newProjName}
                  onChange={(e) => setNewProjName(e.target.value)}
                  className="w-full border border-slate-300 rounded px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Cliente</label>
                <input
                  type="text"
                  placeholder="Nome do cliente"
                  value={newProjClient}
                  onChange={(e) => setNewProjClient(e.target.value)}
                  className="w-full border border-slate-300 rounded px-2.5 py-1.5"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Bairro / Cidade</label>
                  <input
                    type="text"
                    placeholder="Ex: Mooca - SP"
                    value={newProjNeighborhood}
                    onChange={(e) => setNewProjNeighborhood(e.target.value)}
                    className="w-full border border-slate-300 rounded px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Valor Contrato (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="0,00"
                    value={newProjValue}
                    onChange={(e) => setNewProjValue(e.target.value)}
                    className="w-full font-bold border border-slate-300 rounded px-2.5 py-1.5"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewProjectModal(false)}
                  className="px-3 py-1.5 rounded border border-slate-300 font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded bg-[#0050A5] text-white font-bold"
                >
                  Criar Obra
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL CONFIRMAÇÃO DE EXCLUSÃO */}
      {deleteConfirmProj && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-300 shadow-2xl w-full max-w-sm p-4 space-y-3">
            <div className="flex items-center gap-2 text-rose-700 font-black text-sm">
              <AlertTriangle className="w-5 h-5" /> Excluir Obra?
            </div>
            <p className="text-xs text-slate-700">
              Tem certeza que deseja excluir <b>{deleteConfirmProj.nickname}</b>? Esta ação removerá os dados da obra.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmProj(null)}
                className="px-3 py-1 text-xs font-bold border border-slate-300 rounded"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteProject}
                className="px-3 py-1 text-xs font-bold bg-rose-600 text-white rounded"
              >
                Confirmar Exclusão
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL NUVEM SUPABASE, IA GEMINI & HISTÓRICO DE ACESSOS */}
      {showCloudModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-300 shadow-2xl w-full max-w-lg max-h-[88vh] flex flex-col overflow-hidden">
            <div className="bg-[#041028] text-white px-4 py-2.5 flex items-center justify-between">
              <span className="text-xs font-black uppercase">Nuvem Supabase, IA Gemini & Auditoria</span>
              <button type="button" onClick={() => setShowCloudModal(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-3 text-xs">
              {isMaster && (
                <>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Supabase URL</label>
                    <input
                      type="text"
                      placeholder="https://xxxx.supabase.co"
                      value={supabaseUrl}
                      onChange={(e) => {
                        const val = e.target.value.trim();
                        setSupabaseUrl(val);
                        localStorage.setItem(STORAGE_KEYS.SUPABASE_URL, val);
                      }}
                      className="w-full border border-slate-300 rounded px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Supabase Anon Key (public)</label>
                    <input
                      type="password"
                      placeholder="eyJhbGci..."
                      value={supabaseKey}
                      onChange={(e) => {
                        const val = e.target.value.trim();
                        setSupabaseKey(val);
                        localStorage.setItem(STORAGE_KEYS.SUPABASE_KEY, val);
                      }}
                      className="w-full border border-slate-300 rounded px-2.5 py-1.5"
                    />
                  </div>
                  {syncMessage && (
                    <div
                      className={`p-2 rounded border text-[11px] font-bold ${
                        syncStatus === 'online'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                          : syncStatus === 'error'
                          ? 'bg-rose-50 text-rose-800 border-rose-300'
                          : 'bg-blue-50 text-[#0050A5] border-blue-200'
                      }`}
                    >
                      {syncMessage}
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => pullFromCloud(supabaseUrl, supabaseKey)}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-1.5 rounded flex items-center justify-center gap-1.5"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Testar / Baixar da Nuvem
                    </button>
                    <button
                      type="button"
                      onClick={pushAllProjectsToCloud}
                      className="bg-[#0050A5] hover:bg-[#041028] text-white font-bold py-1.5 rounded flex items-center justify-center gap-1.5"
                    >
                      <Cloud className="w-3.5 h-3.5" /> Enviar Obras Locais
                    </button>
                  </div>
                </>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">Chave API Google Gemini (Áudio WhatsApp)</label>
                <input
                  type="password"
                  placeholder="AIzaSy..."
                  value={geminiKey}
                  onChange={(e) => {
                    setGeminiKey(e.target.value);
                    localStorage.setItem(STORAGE_KEYS.GEMINI_KEY, e.target.value);
                  }}
                  className="w-full border border-slate-300 rounded px-2.5 py-1.5"
                />
              </div>

              {isMaster && (
                <div className="pt-2 border-t border-slate-200">
                  <div className="font-bold text-slate-800 mb-1">Histórico de Acessos & GPS ({accessLogs.length})</div>
                  <div className="max-h-40 overflow-y-auto border border-slate-200 rounded divide-y divide-slate-100">
                    {accessLogs.map((l) => (
                      <div key={l.id} className="px-2 py-1 flex justify-between text-[10.5px]">
                        <span className="font-bold">{l.userLogin}</span>
                        <span className="text-slate-600">{l.timestamp} • GPS: {l.gps}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAIS DE DRILL-DOWN E ANEXO */}
      <DrillDownModal
        drillState={drillState}
        projects={accessibleProjects}
        onClose={() => setDrillState(null)}
        onNavigateToTab={(projId, tab) => {
          setSelectedProjectId(projId);
          setProjectTab(tab);
        }}
      />

      <AttachmentPreviewModal
        attachment={previewAttachment}
        onClose={() => setPreviewAttachment(null)}
      />
    </div>
  );
}