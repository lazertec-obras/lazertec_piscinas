import React, { useState, useEffect, useMemo } from 'react';
import {
  Plus,
  Minus,
  Trash2,
  Cloud,
  CloudOff,
  Clock,
  AlertTriangle,
  ChevronRight,
  ChevronDown,
  ArrowLeft,
  FileText,
  DollarSign,
  Wrench,
  Package,
  ClipboardCheck,
  Calculator,
  TrendingUp,
  Calendar,
  User,
  Paperclip,
  X,
  Search,
  RefreshCw,
  Database,
  Layers,
  Wallet,
  BarChart3,
  Droplets,
  MapPin,
  Check,
  ExternalLink,
  Pencil,
  Eye,
  Download,
  Mic,
  Square,
  Upload,
  Sparkles,
  Printer,
  Copy,
  Send
} from 'lucide-react';

// ============================================================================
// CONFIGURAÇÕES SUPABASE (COLE SUAS CHAVES ABAIXO AO PUBLICAR NO STACKBLITZ)
// ============================================================================
const DEFAULT_SUPABASE_URL = 'https://nojtlsfhpuesvhhfsbhy.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5vanRsc2ZocHVlc3ZoaGZzYmh5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY4Njc0MjMsImV4cCI6MjExMjQ0MzQyM30.E7aTiOmFuNJV6qV1_oJZmLOnbQjYBSYFHl26LGEXJGw';
const DEFAULT_GEMINI_API_KEY = '';

const STORAGE_KEYS = {
  PROJECTS: 'lazertec_erp_projects_v2',
  CONTRACTOR_PAYMENTS: 'lazertec_erp_contractor_payments_v1',
  SUPABASE_CFG: 'lazertec_erp_supabase_cfg_v2',
  ACTIVE_USER: 'lazertec_erp_active_user_v1',
  GEMINI_KEY: 'lazertec_erp_gemini_key_v1'
};

const STAGES = [
  'Pré-Obra / Projetos',
  'Escavação / Fundação',
  'Alvenaria / Armação',
  'Concretagem',
  'Hidráulica / Elétrica',
  'Impermeabilização',
  'Revestimento / Acabamento',
  'Casa de Máquinas / Equipamentos',
  'Entrega / Pós-Obra'
];

const ITEM_STATUSES = ['A Comprar', 'Comprado Não Entregue', 'Entregue'];

const DEFAULT_LABOR_GROUPS = [
  'Civil / Estrutura',
  'Hidráulica / Elétrica',
  'Impermeabilização',
  'Revestimento'
];

// ============================================================================
// FUNÇÕES AUXILIARES DE FORMATAÇÃO, DATAS E CÁLCULOS
// ============================================================================
function formatBRL(value) {
  const num = Number(value) || 0;
  return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatCompactBRL(value) {
  const num = Number(value) || 0;
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';
  if (abs >= 1000000) return `${sign}R$ ${(abs / 1000000).toFixed(2).replace('.', ',')}M`;
  if (abs >= 1000) return `${sign}R$ ${(abs / 1000).toFixed(1).replace('.', ',')}k`;
  return formatBRL(num);
}

function formatDateBR(iso) {
  if (!iso) return '—';
  const parts = String(iso).slice(0, 10).split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function cleanSupabaseUrl(url) {
  return String(url || '').trim().replace(/\/+$/, '');
}

function parseISODate(iso) {
  if (!iso) return null;
  const dt = new Date(`${String(iso).slice(0, 10)}T00:00:00`);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

function toISODate(dt) {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const day = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addCalendarDays(startIso, days) {
  const dt = parseISODate(startIso);
  if (!dt) return '';
  const next = new Date(dt);
  next.setDate(next.getDate() + (parseInt(days, 10) || 0));
  return toISODate(next);
}

function addBusinessDays(startIso, days) {
  const dt = parseISODate(startIso);
  if (!dt) return '';
  const next = new Date(dt);
  let remaining = parseInt(days, 10) || 0;
  while (remaining > 0) {
    next.setDate(next.getDate() + 1);
    const day = next.getDay();
    if (day !== 0 && day !== 6) remaining -= 1;
  }
  return toISODate(next);
}

function countCalendarDaysBetween(startIso, endIso) {
  const s = parseISODate(startIso);
  const e = parseISODate(endIso);
  if (!s || !e) return 0;
  return Math.max(0, Math.round((e - s) / 86400000));
}

function countBusinessDaysBetween(startIso, endIso) {
  const s = parseISODate(startIso);
  const e = parseISODate(endIso);
  if (!s || !e || e <= s) return 0;
  const cur = new Date(s);
  let count = 0;
  while (cur < e) {
    cur.setDate(cur.getDate() + 1);
    const day = cur.getDay();
    if (day !== 0 && day !== 6) count += 1;
  }
  return count;
}

function getProjectLaborGroups(project) {
  if (Array.isArray(project?.laborGroups) && project.laborGroups.length > 0) {
    return project.laborGroups;
  }
  const fromBudgets = Object.keys(project?.laborBudgets || {});
  return fromBudgets.length > 0 ? fromBudgets : [...DEFAULT_LABOR_GROUPS];
}

function calcContractorBudget(project, group) {
  const baseBudget = Number(project?.laborBudgets?.[group]) || 0;
  const additives = (project?.laborAdditives || [])
    .filter((a) => a.group === group)
    .reduce((sum, a) => sum + (a.type === 'deducao' ? -(Number(a.amount) || 0) : Number(a.amount) || 0), 0);
  const totalBudget = Math.max(0, baseBudget + additives);
  const paid = (project?.laborPayments || [])
    .filter((lp) => lp.group === group)
    .reduce((sum, lp) => sum + (Number(lp.amount) || 0), 0);
  const balance = Math.max(0, totalBudget - paid);
  const pct = totalBudget > 0 ? Math.min(100, (paid / totalBudget) * 100) : 0;
  return { baseBudget, additives, totalBudget, paid, balance, pct };
}

function calcProjectMetrics(project) {
  const baseSale = Number(project?.baseSale) || 0;
  const saleAdditives = (project?.saleAdditives || []).reduce(
    (sum, a) => sum + (a.type === 'deducao' ? -(Number(a.amount) || 0) : Number(a.amount) || 0),
    0
  );
  const grossSale = Math.max(0, baseSale + saleAdditives);
  const taxRate = Number(project?.taxRate) || 0;
  const estimatedTax = grossSale * (taxRate / 100);
  const netSale = grossSale - estimatedTax;

  const received = (project?.receipts || []).reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
  const balanceToReceive = Math.max(0, grossSale - received);
  const pctReceived = grossSale > 0 ? Math.min(100, (received / grossSale) * 100) : 0;

  const materials = project?.materials || [];
  const equipment = project?.equipment || [];
  const matActual = materials
    .filter((i) => i.status !== 'A Comprar')
    .reduce((s, i) => s + (Number(i.total) || 0), 0);
  const matForecast = materials
    .filter((i) => i.status === 'A Comprar')
    .reduce((s, i) => s + (Number(i.total) || 0), 0);
  const eqActual = equipment
    .filter((i) => i.status !== 'A Comprar')
    .reduce((s, i) => s + (Number(i.total) || 0), 0);
  const eqForecast = equipment
    .filter((i) => i.status === 'A Comprar')
    .reduce((s, i) => s + (Number(i.total) || 0), 0);

  const groups = getProjectLaborGroups(project);
  let laborPaid = 0;
  let laborForecast = 0;
  let civilLaborPaid = 0;

  groups.forEach((g) => {
    const b = calcContractorBudget(project, g);
    laborPaid += b.paid;
    laborForecast += b.balance;
    if (g.toLowerCase().includes('civil')) {
      civilLaborPaid += b.paid;
    }
  });

  // Pagamentos vinculados a grupos removidos ainda entram no custo pago real
  const groupSet = new Set(groups);
  (project?.laborPayments || []).forEach((lp) => {
    if (!groupSet.has(lp.group)) {
      laborPaid += Number(lp.amount) || 0;
      if (String(lp.group || '').toLowerCase().includes('civil')) {
        civilLaborPaid += Number(lp.amount) || 0;
      }
    }
  });

  const actualCosts = matActual + eqActual + laborPaid;
  const materialEquipForecast = matForecast + eqForecast;
  const forecastCosts = materialEquipForecast + laborForecast;
  const totalCosts = actualCosts + forecastCosts;

  const pctActualCosts = grossSale > 0 ? (actualCosts / grossSale) * 100 : 0;
  const pctTotalCosts = grossSale > 0 ? (totalCosts / grossSale) * 100 : 0;
  const pctCivilMdo = grossSale > 0 ? (civilLaborPaid / grossSale) * 100 : 0;

  // Cronograma / Prazo
  const startDt = parseISODate(project?.startDate);
  const dueDt = parseISODate(project?.dueDate);
  const todayDt = parseISODate(todayISO());

  let daysTotal = 0;
  let daysElapsed = 0;
  let daysOverdue = 0;
  let isOverdue = false;
  let pctSchedule = 0;

  if (startDt && dueDt && dueDt > startDt) {
    daysTotal = Math.round((dueDt - startDt) / 86400000);
    daysElapsed = Math.max(0, Math.round((todayDt - startDt) / 86400000));
    pctSchedule = Math.min(100, Math.round((daysElapsed / daysTotal) * 100));
    if (todayDt > dueDt && project?.stage !== 'Entrega / Pós-Obra') {
      isOverdue = true;
      daysOverdue = Math.round((todayDt - dueDt) / 86400000);
    }
  }

  // Checklists
  const checklist = project?.checklist || [];
  const checklistTotal = checklist.length;
  const checklistDone = checklist.filter((c) => c.done).length;
  const pctChecklist = checklistTotal > 0 ? Math.round((checklistDone / checklistTotal) * 100) : 0;

  // Notas Fiscais (Contabilidade)
  const invoices = project?.invoices || [];
  const totalServiceNF = invoices
    .filter((i) => i.type === 'servico')
    .reduce((s, i) => s + (Number(i.amount) || 0), 0);
  const totalProductNF = invoices
    .filter((i) => i.type === 'produto')
    .reduce((s, i) => s + (Number(i.amount) || 0), 0);
  const totalInvoiced = totalServiceNF + totalProductNF;
  const totalInvoiceTax = invoices.reduce((s, i) => s + (Number(i.taxAmount) || 0), 0);

  return {
    baseSale,
    saleAdditives,
    grossSale,
    estimatedTax,
    netSale,
    received,
    balanceToReceive,
    pctReceived,
    matActual,
    matForecast,
    eqActual,
    eqForecast,
    materialEquipForecast,
    laborPaid,
    laborForecast,
    civilLaborPaid,
    actualCosts,
    forecastCosts,
    totalCosts,
    pctActualCosts,
    pctTotalCosts,
    pctCivilMdo,
    daysTotal,
    daysElapsed,
    daysOverdue,
    isOverdue,
    pctSchedule,
    checklistTotal,
    checklistDone,
    pctChecklist,
    totalServiceNF,
    totalProductNF,
    totalInvoiced,
    totalInvoiceTax
  };
}

function createEmptyProject(nickname) {
  const start = todayISO();
  const due = addCalendarDays(start, 60);
  return {
    id: `obra-${Date.now()}`,
    nickname: nickname || 'Nova Obra Lazertec',
    client: '',
    address: '',
    neighborhood: '',
    poolType: 'Concreto Armado',
    dimensions: '',
    channel: 'Indicação',
    manager: 'Eng. Roberto',
    notes: '',
    stage: STAGES[0],
    startDate: start,
    dueDate: due,
    deadlineDays: 60,
    deadlineType: 'corridos',
    baseSale: 0,
    taxRate: 8,
    saleAdditives: [],
    receipts: [],
    attachments: { contract: '', budget: '', projects: '' },
    attachmentFiles: {},
    laborGroups: [...DEFAULT_LABOR_GROUPS],
    laborBudgets: {
      'Civil / Estrutura': 0,
      'Hidráulica / Elétrica': 0,
      'Impermeabilização': 0,
      'Revestimento': 0
    },
    laborContractors: {},
    laborDates: {},
    laborAdditives: [],
    laborPayments: [],
    materials: [],
    equipment: [],
    checklist: [
      { id: `ck-${Date.now()}-1`, stage: 'Pré-Obra', text: 'Conferência de gabarito e projeto estrutural', done: false, checker: '', date: '' },
      { id: `ck-${Date.now()}-2`, stage: 'Estrutura', text: 'Vistoria de armação e cobrimento', done: false, checker: '', date: '' },
      { id: `ck-${Date.now()}-3`, stage: 'Instalações', text: 'Teste de estanqueidade das tubulações', done: false, checker: '', date: '' },
      { id: `ck-${Date.now()}-4`, stage: 'Acabamento', text: 'Teste de impermeabilização 72h', done: false, checker: '', date: '' }
    ],
    invoices: [],
    materialRequests: [],
    andamentoHistorico: [
      { id: `and-${Date.now()}`, date: start, stage: STAGES[0], description: 'Obra cadastrada no sistema.' }
    ]
  };
}

// ============================================================================
// DADOS INICIAIS DE EXEMPLO (UTILIZADOS APENAS NO 1º ACESSO SEM DADOS SALVOS)
// ============================================================================
const INITIAL_PROJECTS = [
  {
    id: 'obra-mooca-01',
    nickname: 'Residência Mooca Premium',
    client: 'Carlos Henrique Silva',
    address: 'Rua Guaçuí, 120',
    neighborhood: 'Mooca - SP',
    poolType: 'Concreto Armado c/ Prainha e Spa',
    dimensions: '8,0m x 4,0m x 1,40m',
    channel: 'Instagram',
    manager: 'Eng. Roberto',
    notes: 'Revestimento Hijau 10x10 e aquecimento trocador de calor.',
    stage: 'Hidráulica / Elétrica',
    startDate: '2026-10-15',
    dueDate: '2027-01-10',
    deadlineDays: 87,
    deadlineType: 'corridos',
    baseSale: 145000,
    taxRate: 8,
    saleAdditives: [
      { id: 'sa-1', date: '2026-11-10', type: 'aditivo', amount: 12500, reference: 'Inclusão de iluminação LED RGB + cascata embutida' }
    ],
    receipts: [
      { id: 'rec-1', date: '2026-10-16', description: 'Entrada Contrato (30%)', amount: 43500 },
      { id: 'rec-2', date: '2026-11-18', description: 'Medição Concretagem', amount: 35000 }
    ],
    attachments: {
      contract: 'Contrato_Mooca_Assinado.pdf',
      budget: 'Orcamento_Aprovado_v3.pdf',
      projects: 'Projeto_Estrutural_Hidraulico_Mooca.pdf'
    },
    attachmentFiles: {},
    laborGroups: ['Civil / Estrutura', 'Hidráulica / Elétrica', 'Impermeabilização', 'Revestimento'],
    laborBudgets: {
      'Civil / Estrutura': 28000,
      'Hidráulica / Elétrica': 8500,
      'Impermeabilização': 5200,
      'Revestimento': 9800
    },
    laborContractors: {
      'Civil / Estrutura': 'Mestre João Obras',
      'Hidráulica / Elétrica': 'Equipe TechPool',
      'Impermeabilização': 'ImperMax',
      'Revestimento': 'Mestre João Obras'
    },
    laborDates: {
      'Civil / Estrutura': { start: '2026-10-20', end: '2026-11-25' },
      'Hidráulica / Elétrica': { start: '2026-11-26', end: '2026-12-18' }
    },
    laborAdditives: [
      { id: 'la-1', date: '2026-11-12', group: 'Civil / Estrutura', type: 'aditivo', amount: 2500, reference: 'Escavação extra de solo argiloso' }
    ],
    laborPayments: [
      { id: 'lp-1', date: '2026-11-05', group: 'Civil / Estrutura', description: 'Medição 1 - Fundação e Armação', amount: 14000 },
      { id: 'lp-2', date: '2026-11-28', group: 'Civil / Estrutura', description: 'Medição 2 - Concretagem', amount: 10000 },
      { id: 'lp-3', date: '2026-12-05', group: 'Hidráulica / Elétrica', description: 'Adiantamento tubulação', amount: 4000 }
    ],
    materials: [
      { id: 'mat-1', date: '2026-10-22', item: 'Aço CA-50 10mm e 8mm (1.2t)', supplier: 'Gerdau', status: 'Entregue', total: 9600 },
      { id: 'mat-2', date: '2026-11-15', item: 'Concreto Usinado FCK 30 (18m³)', supplier: 'Polimix', status: 'Entregue', total: 11400 },
      { id: 'mat-3', date: '2026-12-10', item: 'Revestimento Pedra Hijau 55m²', supplier: 'Palimanan', status: 'A Comprar', total: 13200 }
    ],
    equipment: [
      { id: 'eq-1', date: '2026-11-25', item: 'Filtro + Motobomba 1CV + Quadro', supplier: 'Sodramar', status: 'Comprado Não Entregue', total: 6800 },
      { id: 'eq-2', date: '2026-12-10', item: 'Trocador de Calor Inverter 60k BTU', supplier: 'Nautilus', status: 'A Comprar', total: 12900 }
    ],
    checklist: [
      { id: 'ck-1', stage: 'Pré-Obra', text: 'Gabarito conferido com projeto arquitetônico', done: true, checker: 'Eng. Roberto', date: '2026-10-18' },
      { id: 'ck-2', stage: 'Estrutura', text: 'Armação dupla e espaçadores aprovados', done: true, checker: 'Eng. Roberto', date: '2026-11-12' },
      { id: 'ck-3', stage: 'Instalações', text: 'Teste de pressão na rede hidráulica', done: false, checker: '', date: '' }
    ],
    invoices: [
      { id: 'nf-1', date: '2026-10-20', type: 'servico', number: 'NFS-1042', description: 'Parcela 1 - Execução Estrutural', amount: 43500, taxAmount: 3480, attachment: 'NFS_1042.pdf' }
    ],
    andamentoHistorico: [
      { id: 'and-1', date: '2026-12-08', stage: 'Hidráulica / Elétrica', description: 'Passagem das tubulações de retorno, ralo de fundo e pontos de LED.' },
      { id: 'and-2', date: '2026-11-16', stage: 'Concretagem', description: 'Concretagem monolítica concluída com bomba lança.' }
    ]
  },
  {
    id: 'obra-alphaville-02',
    nickname: 'Casa Alphaville Res. 10',
    client: 'Fernanda & Marcelo Costa',
    address: 'Al. das Acácias, 412',
    neighborhood: 'Alphaville - Barueri',
    poolType: 'Borda Infinita em Concreto Armado',
    dimensions: '10,0m x 4,5m x 1,45m',
    channel: 'Arquiteto Parceiro',
    manager: 'Eng. Roberto',
    notes: 'Borda infinita com reservatório de compensação de 2.500L.',
    stage: 'Impermeabilização',
    startDate: '2026-09-01',
    dueDate: '2026-12-01',
    deadlineDays: 91,
    deadlineType: 'corridos',
    baseSale: 210000,
    taxRate: 8,
    saleAdditives: [],
    receipts: [
      { id: 'rec-a1', date: '2026-09-05', description: 'Entrada (35%)', amount: 73500 },
      { id: 'rec-a2', date: '2026-10-25', description: 'Medição Estrutura', amount: 63000 }
    ],
    attachments: {
      contract: 'Contrato_Alphaville10.pdf',
      budget: 'Orcamento_Alphaville10.pdf',
      projects: 'Projeto_BordaInfinita_R02.pdf'
    },
    attachmentFiles: {},
    laborGroups: ['Civil / Estrutura', 'Hidráulica / Elétrica', 'Impermeabilização', 'Revestimento'],
    laborBudgets: {
      'Civil / Estrutura': 42000,
      'Hidráulica / Elétrica': 12000,
      'Impermeabilização': 8500,
      'Revestimento': 14500
    },
    laborContractors: {
      'Civil / Estrutura': 'Mestre João Obras',
      'Hidráulica / Elétrica': 'Equipe TechPool',
      'Impermeabilização': 'ImperMax',
      'Revestimento': 'Acabamentos SP'
    },
    laborDates: {
      'Civil / Estrutura': { start: '2026-09-05', end: '2026-10-20' },
      'Impermeabilização': { start: '2026-11-20', end: '2026-12-15' }
    },
    laborAdditives: [],
    laborPayments: [
      { id: 'lp-a1', date: '2026-10-18', group: 'Civil / Estrutura', description: 'Conclusão estrutura e borda', amount: 38000 },
      { id: 'lp-a2', date: '2026-11-15', group: 'Hidráulica / Elétrica', description: 'Tubulação casa de máquinas', amount: 9000 }
    ],
    materials: [
      { id: 'mat-a1', date: '2026-09-12', item: 'Aço e Concreto Estrutural', supplier: 'Votorantim', status: 'Entregue', total: 29500 },
      { id: 'mat-a2', date: '2026-11-22', item: 'Argamassa Polimérica + Tela', supplier: 'Viapol', status: 'Entregue', total: 7400 },
      { id: 'mat-a3', date: '2026-12-09', item: 'Pastilha Porcelana Azul 75m²', supplier: 'Atlas', status: 'A Comprar', total: 14800 }
    ],
    equipment: [
      { id: 'eq-a1', date: '2026-11-10', item: 'Conjunto Filtração + Automação Wi-Fi', supplier: 'Sodramar', status: 'Entregue', total: 13500 }
    ],
    checklist: [
      { id: 'ck-a1', stage: 'Estrutura', text: 'Nivelamento a laser da borda infinita', done: true, checker: 'Eng. Roberto', date: '2026-10-20' },
      { id: 'ck-a2', stage: 'Acabamento', text: 'Teste de estanqueidade 72h após impermeabilização', done: false, checker: '', date: '' }
    ],
    invoices: [
      { id: 'nf-a1', date: '2026-09-10', type: 'servico', number: 'NFS-1028', description: 'Parcela 1 Obra', amount: 73500, taxAmount: 5880, attachment: '' }
    ],
    andamentoHistorico: [
      { id: 'and-a1', date: '2026-12-09', stage: 'Impermeabilização', description: 'Aplicação da 3ª demão cruzada com tela de poliéster.' }
    ]
  }
];

const INITIAL_CONTRACTOR_LEDGER_PAYMENTS = [
  { id: 'cp-1', date: '2026-11-05', contractorName: 'Mestre João Obras', description: 'Transferência Pix - Medição quinzenal', amount: 14000 },
  { id: 'cp-2', date: '2026-11-28', contractorName: 'Mestre João Obras', description: 'Pix - Concretagem Mooca', amount: 10000 }
];

// ============================================================================
// COMPONENTE GRÁFICO CIRCULAR MINI (SVG PURO)
// ============================================================================
function MiniRing({ pct = 0, color = '#0050A5', label, sublabel }) {
  const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
  const r = 18;
  const c = 2 * Math.PI * r;
  const offset = c - (clamped / 100) * c;

  return (
    <div className="flex flex-col items-center justify-center leading-tight">
      <div className="relative w-11 h-11 flex items-center justify-center">
        <svg className="w-11 h-11 -rotate-90" viewBox="0 0 44 44">
          <circle cx="22" cy="22" r={r} fill="none" stroke="#e2e8f0" strokeWidth="4.5" />
          <circle
            cx="22"
            cy="22"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={offset}
          />
        </svg>
        <span className="absolute text-[10px] font-black text-slate-900">{Math.round(clamped)}%</span>
      </div>
      <div className="text-[9px] font-black text-slate-700 mt-0.5 truncate max-w-full">{label}</div>
      {sublabel && <div className="text-[8.5px] font-bold text-slate-500 truncate max-w-full">{sublabel}</div>}
    </div>
  );
}

// ============================================================================
// COMPONENTE BLOCO COMPACTÁVEL (+ / −) PARA TODOS OS BLOCOS DE INFORMAÇÕES
// ============================================================================
function CollapsibleBlock({
  title,
  icon: Icon,
  iconClassName = 'text-[#007B9E]',
  rightContent = null,
  defaultOpen = true,
  headerClassName = '',
  bodyClassName = 'p-2.5',
  className = '',
  darkHeader = false,
  children
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className={`bg-white border border-slate-300 rounded-lg shadow-xs overflow-hidden ${className}`}>
      <div
        className={`px-2.5 py-1.5 flex items-center justify-between gap-2 ${
          darkHeader
            ? 'bg-[#041028] text-white'
            : isOpen
            ? 'bg-white border-b border-slate-200 text-slate-950'
            : 'bg-white text-slate-950'
        } ${headerClassName}`}
      >
        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer group"
          title={isOpen ? 'Compactar bloco' : 'Expandir bloco'}
        >
          <span
            className={`w-5 h-5 rounded flex items-center justify-center shrink-0 border transition ${
              darkHeader
                ? 'bg-white/10 border-white/25 text-cyan-300 group-hover:bg-white/20'
                : 'bg-slate-100 border-slate-300 text-[#0050A5] group-hover:bg-blue-50 group-hover:border-[#0050A5]'
            }`}
          >
            {isOpen ? <Minus className="w-3 h-3 stroke-[3]" /> : <Plus className="w-3 h-3 stroke-[3]" />}
          </span>
          {Icon && <Icon className={`w-3.5 h-3.5 shrink-0 ${iconClassName}`} />}
          <span className={`text-xs font-black truncate ${darkHeader ? 'text-white' : 'text-slate-950'}`}>
            {title}
          </span>
        </button>
        {rightContent && <div className="flex items-center gap-1.5 shrink-0">{rightContent}</div>}
      </div>
      {isOpen && <div className={bodyClassName}>{children}</div>}
    </div>
  );
}

// ============================================================================
// MODAL DE VISUALIZAÇÃO DE ANEXOS (PROJETO, CONTRATO E ORÇAMENTO)
// ============================================================================
function AttachmentPreviewModal({ docInfo, onClose, onAttachFile }) {
  if (!docInfo) return null;
  const { label, field, name, fileData } = docInfo;
  const url = fileData?.dataUrl || fileData?.blobUrl || '';
  const mime = fileData?.type || '';
  const isImage = mime.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(name || '');
  const isPdf = mime === 'application/pdf' || /\.pdf$/i.test(name || '');

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white rounded-xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden border border-slate-300">
        <div className="px-3 py-2 bg-[#041028] text-white flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">{label}</div>
            <h3 className="text-xs sm:text-sm font-black truncate">{name || 'Arquivo anexado'}</h3>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {url && (
              <a
                href={url}
                download={name || 'anexo'}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] font-black bg-[#007B9E] hover:bg-[#006482] text-white px-2.5 py-1 rounded flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" /> Baixar / Abrir
              </a>
            )}
            <button type="button" onClick={onClose} className="text-slate-300 hover:text-white p-1">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-2.5 bg-slate-100 flex-1 overflow-auto flex flex-col items-center justify-center min-h-[260px]">
          {url ? (
            isImage ? (
              <img
                src={url}
                alt={name}
                className="max-w-full max-h-[72vh] object-contain rounded border border-slate-300 bg-white shadow-sm"
              />
            ) : isPdf ? (
              <div className="w-full space-y-2">
                <iframe
                  src={url}
                  title={name}
                  className="w-full h-[65vh] rounded border border-slate-300 bg-white"
                />
                <div className="text-center text-[11px] text-slate-600">
                  No celular, se o PDF não abrir embutido, toque em <strong>Baixar / Abrir</strong> no topo.
                </div>
              </div>
            ) : (
              <div className="bg-white border border-slate-300 rounded-lg p-5 text-center space-y-2 max-w-sm">
                <FileText className="w-8 h-8 text-[#0050A5] mx-auto" />
                <div className="text-xs font-black text-slate-900">{name}</div>
                <p className="text-[11px] text-slate-600">
                  Este formato não possui pré-visualização direta no navegador. Use o botão abaixo para abrir ou baixar.
                </p>
                <a
                  href={url}
                  download={name || 'anexo'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-black bg-[#0050A5] text-white px-3 py-1.5 rounded-lg"
                >
                  <Download className="w-3.5 h-3.5" /> Baixar Arquivo
                </a>
              </div>
            )
          ) : (
            <div className="bg-white border border-slate-300 rounded-lg p-5 text-center space-y-2.5 max-w-md">
              <FileText className="w-8 h-8 text-amber-600 mx-auto" />
              <div className="text-xs font-black text-slate-900">{name}</div>
              <p className="text-[11px] text-slate-600 leading-snug">
                Apenas o nome deste arquivo foi registrado anteriormente (sem o conteúdo salvo). Selecione o arquivo novamente para visualizar aqui no aplicativo.
              </p>
              {onAttachFile && (
                <label className="inline-flex items-center gap-1.5 text-xs font-black bg-[#0050A5] hover:bg-[#003f82] text-white px-3 py-1.5 rounded-lg cursor-pointer">
                  <Paperclip className="w-3.5 h-3.5" /> Carregar arquivo para visualizar
                  <input
                    type="file"
                    accept="image/*,.pdf,.dwg,.dxf,.doc,.docx,.xls,.xlsx"
                    className="hidden"
                    onChange={(e) => {
                      onAttachFile(field, e);
                      onClose();
                    }}
                  />
                </label>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MODAL DE DRILL-DOWN DOS 9 INDICADORES (OBRA -> CATEGORIA -> REGISTRO FINAL)
// ============================================================================
function DrillDownModal({ metricKey, projects, singleProject, onClose, onJumpToProjectTab }) {
  const [selectedProjId, setSelectedProjId] = useState(singleProject ? singleProject.id : null);
  const [selectedCategory, setSelectedCategory] = useState(null);

  const scopeProjects = singleProject ? [singleProject] : projects;
  const currentProject = scopeProjects.find((p) => p.id === selectedProjId) || null;

  const titles = {
    venda_bruta: 'Composição: Venda Bruta',
    recebido: 'Composição: Recebido',
    saldo_receber: 'Composição: Saldo a Receber',
    custos_atuais: 'Composição: Custos Atuais (Realizados)',
    custos_previstos: 'Composição: Custos Previstos (Restantes)',
    total_custos: 'Composição: Total de Custos (Atual + Previsto)',
    saldo_obras_real: 'Composição: Saldo Obras Real (A Receber − Previstos)',
    margem_pct: 'Composição: % Margem (Faturado / Total de Custos)',
    prazo: 'Composição: % Prazo e Andamento'
  };

  const getProjectMetricValue = (p) => {
    const m = calcProjectMetrics(p);
    switch (metricKey) {
      case 'venda_bruta': return formatBRL(m.grossSale);
      case 'recebido': return `${formatBRL(m.received)} (${m.pctReceived.toFixed(0)}%)`;
      case 'saldo_receber': return formatBRL(m.balanceToReceive);
      case 'custos_atuais': return formatBRL(m.actualCosts);
      case 'custos_previstos': return formatBRL(m.forecastCosts);
      case 'total_custos': return formatBRL(m.totalCosts);
      case 'saldo_obras_real': return formatBRL(m.balanceToReceive - m.forecastCosts);
      case 'margem_pct': return `${(m.totalCosts > 0 ? (m.received / m.totalCosts) * 100 : 0).toFixed(1).replace('.', ',')}%`;
      case 'prazo': return `${m.pctSchedule}% ${m.isOverdue ? `(Atraso ${m.daysOverdue}d)` : ''}`;
      default: return '—';
    }
  };

  const getCategoriesForProject = (p) => {
    const m = calcProjectMetrics(p);
    if (metricKey === 'venda_bruta') {
      return [
        { id: 'base', label: 'Contrato Base', val: m.baseSale, tab: 'venda', items: [{ id: 'base-1', date: p.startDate, desc: 'Valor Base de Contrato', sub: p.client, amount: m.baseSale }] },
        {
          id: 'aditivos',
          label: 'Aditivos / Deduções da Venda',
          val: m.saleAdditives,
          tab: 'venda',
          items: (p.saleAdditives || []).map((a) => ({
            id: a.id,
            date: a.date,
            desc: a.reference,
            sub: a.type === 'deducao' ? 'Dedução' : 'Aditivo',
            amount: a.type === 'deducao' ? -(Number(a.amount) || 0) : Number(a.amount) || 0
          }))
        }
      ];
    }
    if (metricKey === 'recebido' || metricKey === 'saldo_receber') {
      return [
        {
          id: 'receipts',
          label: 'Parcelas Recebidas do Cliente',
          val: m.received,
          tab: 'venda',
          items: (p.receipts || []).map((r) => ({ id: r.id, date: r.date, desc: r.description, sub: 'Recebimento', amount: Number(r.amount) || 0 }))
        },
        {
          id: 'saldo',
          label: 'Saldo Restante a Receber',
          val: m.balanceToReceive,
          tab: 'venda',
          items: [{ id: 'bal', date: p.dueDate, desc: `Venda Bruta (${formatBRL(m.grossSale)}) − Recebido (${formatBRL(m.received)})`, sub: 'Saldo', amount: m.balanceToReceive }]
        }
      ];
    }
    if (metricKey === 'custos_atuais') {
      return [
        {
          id: 'mat',
          label: 'Materiais (Comprados / Entregues)',
          val: m.matActual,
          tab: 'materiais',
          items: (p.materials || []).filter((i) => i.status !== 'A Comprar').map((i) => ({ id: i.id, date: i.date, desc: i.item, sub: `${i.supplier || 'Sem forn.'} • ${i.status}`, amount: Number(i.total) || 0 }))
        },
        {
          id: 'eq',
          label: 'Equipamentos (Comprados / Entregues)',
          val: m.eqActual,
          tab: 'equipamentos',
          items: (p.equipment || []).filter((i) => i.status !== 'A Comprar').map((i) => ({ id: i.id, date: i.date, desc: i.item, sub: `${i.supplier || 'Sem forn.'} • ${i.status}`, amount: Number(i.total) || 0 }))
        },
        {
          id: 'mdo',
          label: 'Mão de Obra (Pagamentos Realizados)',
          val: m.laborPaid,
          tab: 'mdo',
          items: (p.laborPayments || []).map((lp) => ({ id: lp.id, date: lp.date, desc: lp.description || lp.group, sub: lp.group, amount: Number(lp.amount) || 0 }))
        }
      ];
    }
    if (metricKey === 'custos_previstos') {
      const groups = getProjectLaborGroups(p);
      return [
        {
          id: 'mat_prev',
          label: 'Materiais A Comprar',
          val: m.matForecast,
          tab: 'materiais',
          items: (p.materials || []).filter((i) => i.status === 'A Comprar').map((i) => ({ id: i.id, date: i.date, desc: i.item, sub: i.supplier || 'A Comprar', amount: Number(i.total) || 0 }))
        },
        {
          id: 'eq_prev',
          label: 'Equipamentos A Comprar',
          val: m.eqForecast,
          tab: 'equipamentos',
          items: (p.equipment || []).filter((i) => i.status === 'A Comprar').map((i) => ({ id: i.id, date: i.date, desc: i.item, sub: i.supplier || 'A Comprar', amount: Number(i.total) || 0 }))
        },
        {
          id: 'mdo_prev',
          label: 'Saldo a Pagar de Mão de Obra',
          val: m.laborForecast,
          tab: 'mdo',
          items: groups.map((g) => {
            const b = calcContractorBudget(p, g);
            return {
              id: `g-${g}`,
              date: p.laborDates?.[g]?.end || p.dueDate,
              desc: `${g}${p.laborContractors?.[g] ? ` (${p.laborContractors[g]})` : ''}`,
              sub: `Orç. ${formatCompactBRL(b.totalBudget)} − Pago ${formatCompactBRL(b.paid)}`,
              amount: b.balance
            };
          }).filter((x) => x.amount > 0)
        }
      ];
    }
    if (metricKey === 'total_custos') {
      return [
        { id: 'c_at', label: 'Custos Atuais (Realizados)', val: m.actualCosts, tab: 'dre', items: [{ id: 'a1', date: '', desc: 'Materiais Realizados', sub: 'Materiais', amount: m.matActual }, { id: 'a2', date: '', desc: 'Equipamentos Realizados', sub: 'Equipamentos', amount: m.eqActual }, { id: 'a3', date: '', desc: 'Mão de Obra Paga', sub: 'MDO', amount: m.laborPaid }] },
        { id: 'c_pr', label: 'Custos Previstos (Restantes)', val: m.forecastCosts, tab: 'dre', items: [{ id: 'p1', date: '', desc: 'Materiais + Equipamentos A Comprar', sub: 'Suprimentos', amount: m.materialEquipForecast }, { id: 'p2', date: '', desc: 'Saldo Mão de Obra', sub: 'MDO', amount: m.laborForecast }] }
      ];
    }
    if (metricKey === 'saldo_obras_real') {
      return [
        { id: 'sr', label: '(+) Saldo a Receber', val: m.balanceToReceive, tab: 'venda', items: [{ id: 'sr1', date: p.dueDate, desc: 'Saldo a Receber do Cliente', sub: p.client, amount: m.balanceToReceive }] },
        { id: 'cp', label: '(-) Custos Previstos', val: -m.forecastCosts, tab: 'dre', items: [{ id: 'cp1', date: '', desc: 'Prev. Materiais + Equipamentos', sub: 'A Comprar', amount: -m.materialEquipForecast }, { id: 'cp2', date: '', desc: 'Prev. Saldo MDO', sub: 'Empreiteiros', amount: -m.laborForecast }] }
      ];
    }
    if (metricKey === 'margem_pct') {
      return [
        { id: 'fat', label: 'Total Faturado / Recebido', val: m.received, tab: 'venda', items: (p.receipts || []).map((r) => ({ id: r.id, date: r.date, desc: r.description, sub: 'Recebimento', amount: Number(r.amount) || 0 })) },
        { id: 'tc', label: 'Total de Custos (Atual + Previsto)', val: m.totalCosts, tab: 'dre', items: [{ id: 'tc1', date: '', desc: 'Custos Atuais', sub: 'Realizado', amount: m.actualCosts }, { id: 'tc2', date: '', desc: 'Custos Previstos', sub: 'Restante', amount: m.forecastCosts }] }
      ];
    }
    // prazo
    return [
      {
        id: 'crono',
        label: `Cronograma (${m.daysElapsed}d de ${m.daysTotal}d)`,
        val: null,
        customRight: `${m.pctSchedule}%`,
        tab: 'venda',
        items: [
          { id: 'cr1', date: p.startDate, desc: 'Início da Obra', sub: 'Prazo Acordado', customRight: formatDateBR(p.startDate) },
          { id: 'cr2', date: p.dueDate, desc: 'Previsão de Término', sub: m.isOverdue ? `Atraso de ${m.daysOverdue} dias` : 'Dentro do prazo', customRight: formatDateBR(p.dueDate) }
        ]
      },
      {
        id: 'check',
        label: `Checklists (${m.checklistDone}/${m.checklistTotal})`,
        val: null,
        customRight: `${m.pctChecklist}%`,
        tab: 'checklist',
        items: (p.checklist || []).map((c) => ({
          id: c.id,
          date: c.date,
          desc: c.text,
          sub: `${c.stage}${c.checker ? ` • ${c.checker}` : ''}`,
          customRight: c.done ? 'Concluído' : 'Pendente'
        }))
      }
    ];
  };

  const categories = currentProject ? getCategoriesForProject(currentProject) : [];
  const activeCat = categories.find((c) => c.id === selectedCategory) || null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white rounded-xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden border border-slate-300">
        <div className="px-3 py-2 bg-[#041028] text-white flex items-center justify-between gap-2">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">Drill-Down Analítico</div>
            <h3 className="text-xs sm:text-sm font-black">{titles[metricKey] || 'Detalhamento'}</h3>
          </div>
          <button type="button" onClick={onClose} className="text-slate-300 hover:text-white p-1">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Breadcrumb */}
        <div className="px-3 py-1.5 bg-slate-100 border-b border-slate-200 flex flex-wrap items-center gap-1 text-[11px] font-bold text-slate-600">
          {!singleProject && (
            <button
              type="button"
              onClick={() => { setSelectedProjId(null); setSelectedCategory(null); }}
              className={!currentProject ? 'text-[#0050A5] font-black' : 'hover:underline'}
            >
              Todas as Obras
            </button>
          )}
          {currentProject && (
            <>
              {!singleProject && <ChevronRight className="w-3 h-3 text-slate-400" />}
              <button
                type="button"
                onClick={() => setSelectedCategory(null)}
                className={!activeCat ? 'text-[#0050A5] font-black' : 'hover:underline'}
              >
                {currentProject.nickname}
              </button>
            </>
          )}
          {activeCat && (
            <>
              <ChevronRight className="w-3 h-3 text-slate-400" />
              <span className="text-[#0050A5] font-black">{activeCat.label}</span>
            </>
          )}
        </div>

        {/* Conteúdo dos Níveis */}
        <div className="p-2.5 overflow-y-auto flex-1 space-y-1.5">
          {!currentProject ? (
            scopeProjects.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedProjId(p.id)}
                className="w-full text-left px-3 py-2 rounded-lg border border-slate-200 hover:border-[#0050A5] hover:bg-blue-50/40 flex items-center justify-between gap-2 transition"
              >
                <div className="min-w-0">
                  <div className="text-xs font-black text-slate-900 truncate">{p.nickname}</div>
                  <div className="text-[10px] text-slate-500 truncate">{p.client || 'Sem cliente'} • {p.stage}</div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-xs font-black text-[#0050A5]">{getProjectMetricValue(p)}</span>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </div>
              </button>
            ))
          ) : !activeCat ? (
            categories.map((cat) => (
              <div
                key={cat.id}
                className="px-3 py-2 rounded-lg border border-slate-200 hover:border-[#0050A5] hover:bg-blue-50/40 flex items-center justify-between gap-2 transition"
              >
                <button
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className="flex-1 text-left flex items-center justify-between gap-2 min-w-0"
                >
                  <span className="text-xs font-bold text-slate-900 truncate">{cat.label}</span>
                  <span className="text-xs font-black text-[#0050A5] shrink-0">
                    {cat.customRight || formatBRL(cat.val)}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onJumpToProjectTab(currentProject.id, cat.tab);
                    onClose();
                  }}
                  className="text-[10px] font-black px-2 py-1 rounded bg-slate-100 hover:bg-[#0050A5] hover:text-white text-slate-700 shrink-0"
                >
                  Editar
                </button>
              </div>
            ))
          ) : (
            <div className="space-y-1.5">
              <div className="flex justify-between items-center pb-1">
                <span className="text-[11px] font-bold text-slate-500">Registros finais ({activeCat.items.length})</span>
                <button
                  type="button"
                  onClick={() => {
                    onJumpToProjectTab(currentProject.id, activeCat.tab);
                    onClose();
                  }}
                  className="text-[11px] font-black px-2.5 py-1 rounded bg-[#0050A5] text-white flex items-center gap-1"
                >
                  Abrir na Aba <ExternalLink className="w-3 h-3" />
                </button>
              </div>
              {activeCat.items.length === 0 ? (
                <div className="text-center py-5 text-xs text-slate-500">Nenhum registro nesta categoria.</div>
              ) : (
                activeCat.items.map((it) => (
                  <div key={it.id} className="px-2.5 py-1.5 rounded border border-slate-200 bg-slate-50 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 truncate">{it.desc}</div>
                      <div className="text-[10px] text-slate-500 truncate">
                        {it.date ? `${formatDateBR(it.date)} • ` : ''}{it.sub}
                      </div>
                    </div>
                    <div className="font-black text-slate-950 shrink-0">
                      {it.customRight || formatBRL(it.amount)}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// FAIXA DOS 9 INDICADORES CLICÁVEIS (PADRONIZADA: VISÃO GERAL E 1 PÁGINA DA OBRA)
// ============================================================================
function KpiStrip({ metrics, onOpenDrillDown, isOverview = false }) {
  const saldoObrasReal = (metrics.balanceToReceive || 0) - (metrics.forecastCosts || 0);
  const margemPct = metrics.totalCosts > 0 ? ((metrics.received || 0) / metrics.totalCosts) * 100 : 0;

  const cards = [
    {
      key: 'venda_bruta',
      label: 'Venda Bruta',
      value: formatBRL(metrics.grossSale),
      sub: `Líq. ${formatCompactBRL(metrics.netSale)}`,
      accent: 'border-l-[#0050A5] hover:bg-blue-50/70',
      valColor: 'text-[#041028]'
    },
    {
      key: 'recebido',
      label: 'Recebido',
      value: formatBRL(metrics.received),
      sub: `${metrics.pctReceived.toFixed(1)}% da venda`,
      accent: 'border-l-emerald-600 hover:bg-emerald-50/60',
      valColor: 'text-emerald-800'
    },
    {
      key: 'saldo_receber',
      label: 'Saldo a Receber',
      value: formatBRL(metrics.balanceToReceive),
      sub: `${(100 - metrics.pctReceived).toFixed(1)}% restante`,
      accent: 'border-l-amber-600 hover:bg-amber-50/60',
      valColor: 'text-amber-800'
    },
    {
      key: 'custos_atuais',
      label: 'Custos Atuais',
      value: formatBRL(metrics.actualCosts),
      sub: `${metrics.pctActualCosts.toFixed(1)}% • Civil ${metrics.pctCivilMdo.toFixed(1)}%`,
      accent: 'border-l-rose-600 hover:bg-rose-50/60',
      valColor: 'text-rose-800'
    },
    {
      key: 'custos_previstos',
      label: 'Custos Previstos',
      value: formatBRL(metrics.forecastCosts),
      sub: `Mat ${formatCompactBRL(metrics.materialEquipForecast)} • MDO ${formatCompactBRL(metrics.laborForecast)}`,
      accent: 'border-l-orange-600 hover:bg-orange-50/60',
      valColor: 'text-orange-800'
    },
    {
      key: 'total_custos',
      label: 'Total de Custos',
      value: formatBRL(metrics.totalCosts),
      sub: `${metrics.pctTotalCosts.toFixed(1)}% venda`,
      accent: 'border-l-slate-800 hover:bg-slate-100',
      valColor: 'text-slate-950'
    },
    {
      key: 'saldo_obras_real',
      label: 'Saldo Obras Real',
      value: formatBRL(saldoObrasReal),
      sub: 'A Receber − Prev.',
      accent:
        saldoObrasReal >= 0
          ? 'border-l-emerald-700 hover:bg-emerald-50/60'
          : 'border-l-rose-700 bg-rose-50/60 hover:bg-rose-100/60',
      valColor: saldoObrasReal >= 0 ? 'text-emerald-800' : 'text-rose-800'
    },
    {
      key: 'margem_pct',
      label: '% Margem',
      value: `${margemPct.toFixed(1).replace('.', ',')}%`,
      sub: 'Faturado / Custos',
      accent: 'border-l-indigo-700 hover:bg-indigo-50/60',
      valColor: margemPct >= 100 ? 'text-emerald-800' : 'text-indigo-800'
    },
    {
      key: 'prazo',
      label: '% Prazo',
      value: `${Math.round(metrics.pctSchedule)}%`,
      sub: metrics.overdueCount > 0
        ? `${metrics.overdueCount} em atraso`
        : metrics.isOverdue
        ? `Atraso ${metrics.daysOverdue}d`
        : isOverview
        ? 'Média carteira'
        : `${metrics.daysElapsed}/${metrics.daysTotal || 0}d`,
      accent: (metrics.overdueCount > 0 || metrics.isOverdue)
        ? 'border-l-rose-700 bg-rose-50/60 hover:bg-rose-100/60'
        : 'border-l-[#007B9E] hover:bg-cyan-50/60',
      valColor: (metrics.overdueCount > 0 || metrics.isOverdue) ? 'text-rose-800' : 'text-[#0050A5]'
    }
  ];

  return (
    <CollapsibleBlock
      title={isOverview ? 'Indicadores Gerais da Carteira' : 'Indicadores da Obra'}
      icon={BarChart3}
      bodyClassName="p-1.5 bg-slate-100/70"
      rightContent={
        <span className="text-[10px] font-black text-[#0050A5] bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded">
          Venda: {formatCompactBRL(metrics.grossSale)}
        </span>
      }
    >
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9 gap-1.5">
        {cards.map((c) => (
          <button
            key={c.key}
            type="button"
            onClick={() => onOpenDrillDown(c.key)}
            className={`text-left bg-white border border-slate-300 border-l-4 ${c.accent} rounded-lg px-2 py-1.5 shadow-xs transition group cursor-pointer`}
            title={`Clique para abrir composição (drill-down) de ${c.label}`}
          >
            <div className="flex items-center justify-between gap-1 leading-none">
              <span className="text-[10px] font-extrabold uppercase tracking-tight text-slate-600 truncate">{c.label}</span>
              <ChevronRight className="w-3 h-3 text-slate-400 group-hover:text-[#0050A5] shrink-0 transition" />
            </div>
            <div className={`text-[13px] sm:text-sm font-black leading-tight mt-0.5 truncate ${c.valColor}`}>{c.value}</div>
            <div className="text-[9.5px] font-semibold text-slate-600 leading-tight truncate">{c.sub}</div>
          </button>
        ))}
      </div>
    </CollapsibleBlock>
  );
}

// ============================================================================
// VISÃO GERAL: GESTÃO FINANCEIRA (DRE CONSOLIDADO COM DRILL-DOWN POR OBRA)
// ============================================================================
function GestaoFinanceiraView({ projects, onOpenProjectTab }) {
  const [expandedProjectId, setExpandedProjectId] = useState(null);
  const [expandedDreRow, setExpandedDreRow] = useState(null);

  const summary = useMemo(() => {
    const perProject = projects.map((p) => {
      const m = calcProjectMetrics(p);
      const profitActual = m.netSale - m.actualCosts;
      const profitProjected = m.netSale - m.totalCosts;
      const marginProjected = m.grossSale > 0 ? (profitProjected / m.grossSale) * 100 : 0;
      return { project: p, m, profitActual, profitProjected, marginProjected };
    });

    const totals = perProject.reduce(
      (acc, item) => {
        acc.baseSale += item.m.baseSale;
        acc.saleAdditives += item.m.saleAdditives;
        acc.grossSale += item.m.grossSale;
        acc.estimatedTax += item.m.estimatedTax;
        acc.netSale += item.m.netSale;
        acc.matActual += item.m.matActual;
        acc.eqActual += item.m.eqActual;
        acc.laborPaid += item.m.laborPaid;
        acc.actualCosts += item.m.actualCosts;
        acc.materialEquipForecast += item.m.materialEquipForecast;
        acc.laborForecast += item.m.laborForecast;
        acc.forecastCosts += item.m.forecastCosts;
        acc.totalCosts += item.m.totalCosts;
        acc.profitActual += item.profitActual;
        acc.profitProjected += item.profitProjected;
        return acc;
      },
      {
        baseSale: 0,
        saleAdditives: 0,
        grossSale: 0,
        estimatedTax: 0,
        netSale: 0,
        matActual: 0,
        eqActual: 0,
        laborPaid: 0,
        actualCosts: 0,
        materialEquipForecast: 0,
        laborForecast: 0,
        forecastCosts: 0,
        totalCosts: 0,
        profitActual: 0,
        profitProjected: 0
      }
    );

    const marginProjected = totals.grossSale > 0 ? (totals.profitProjected / totals.grossSale) * 100 : 0;
    return { perProject, totals, marginProjected };
  }, [projects]);

  const dreRows = [
    { key: 'grossSale', label: '(+) Receita Bruta + Aditivos', val: summary.totals.grossSale, bold: true, highlight: 'bg-blue-50 text-[#0050A5]', getProjVal: (x) => x.m.grossSale },
    { key: 'estimatedTax', label: '(-) Deduções / Impostos Estimados', val: -summary.totals.estimatedTax, color: 'text-rose-700', getProjVal: (x) => -x.m.estimatedTax },
    { key: 'netSale', label: '(=) Receita Líquida Consolidada', val: summary.totals.netSale, bold: true, highlight: 'bg-slate-50', getProjVal: (x) => x.m.netSale },
    { key: 'matActual', label: '(-) Custos de Materiais (Realizados)', val: -summary.totals.matActual, getProjVal: (x) => -x.m.matActual },
    { key: 'eqActual', label: '(-) Custos de Equipamentos (Realizados)', val: -summary.totals.eqActual, getProjVal: (x) => -x.m.eqActual },
    { key: 'laborPaid', label: '(-) Custos de Mão de Obra (Pagos)', val: -summary.totals.laborPaid, getProjVal: (x) => -x.m.laborPaid },
    { key: 'actualCosts', label: '(=) Total de Custos Realizados', val: -summary.totals.actualCosts, bold: true, color: 'text-rose-700', getProjVal: (x) => -x.m.actualCosts },
    { key: 'profitActual', label: '(=) Resultado Atual (Receita Líquida − Realizados)', val: summary.totals.profitActual, bold: true, highlight: 'bg-slate-50', getProjVal: (x) => x.profitActual },
    { key: 'forecastCosts', label: '(-) Custos Previstos (A Comprar + Saldo MDO)', val: -summary.totals.forecastCosts, color: 'text-amber-800', getProjVal: (x) => -x.m.forecastCosts },
    {
      key: 'profitProjected',
      label: `(=) Resultado Projetado (Margem ${summary.marginProjected.toFixed(1).replace('.', ',')}%)`,
      val: summary.totals.profitProjected,
      bold: true,
      highlight: summary.totals.profitProjected >= 0 ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800',
      getProjVal: (x) => x.profitProjected
    }
  ];

  return (
    <div className="space-y-2.5">
      {/* DRE Consolidado Clicável */}
      <CollapsibleBlock
        title="DRE Consolidado da Carteira (Clique na linha para abrir por Obra)"
        icon={TrendingUp}
        iconClassName="text-[#00A2C9]"
        darkHeader
        bodyClassName="p-0"
      >
        <div className="divide-y divide-slate-200">
          {dreRows.map((row) => {
            const isOpen = expandedDreRow === row.key;
            return (
              <div key={row.key}>
                <button
                  type="button"
                  onClick={() => setExpandedDreRow(isOpen ? null : row.key)}
                  className={`w-full px-3 py-1.5 flex items-center justify-between text-xs text-left hover:bg-blue-50/40 transition ${row.highlight || ''}`}
                >
                  <span className="flex items-center gap-1.5">
                    {isOpen ? <ChevronDown className="w-3.5 h-3.5 text-[#0050A5]" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-400" />}
                    <span className={row.bold ? 'font-black' : 'font-semibold text-slate-800'}>{row.label}</span>
                  </span>
                  <span className={`${row.bold ? 'font-black' : 'font-bold'} ${row.color || ''}`}>{formatBRL(row.val)}</span>
                </button>
                {isOpen && (
                  <div className="bg-slate-50 px-6 py-1.5 border-t border-slate-200 space-y-1">
                    {summary.perProject.map((item) => (
                      <div key={item.project.id} className="flex items-center justify-between text-[11px]">
                        <button
                          type="button"
                          onClick={() => onOpenProjectTab(item.project.id, 'dre')}
                          className="font-bold text-[#0050A5] hover:underline truncate"
                        >
                          {item.project.nickname}
                        </button>
                        <span className="font-black text-slate-800">{formatBRL(row.getProjVal(item))}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </CollapsibleBlock>

      {/* Demonstrativo por Obra com Drill-Down */}
      <CollapsibleBlock
        title="Demonstrativo por Obra (Clique na obra para Drill-Down)"
        headerClassName="bg-slate-100"
        bodyClassName="p-0"
      >
        <div className="divide-y divide-slate-200">
          {summary.perProject.map(({ project, m, profitActual, profitProjected, marginProjected }) => {
            const isOpen = expandedProjectId === project.id;
            return (
              <div key={project.id}>
                <button
                  type="button"
                  onClick={() => setExpandedProjectId(isOpen ? null : project.id)}
                  className="w-full px-3 py-2 hover:bg-blue-50/40 text-left flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-1.5 min-w-[180px] flex-1">
                    {isOpen ? <ChevronDown className="w-4 h-4 text-[#0050A5]" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
                    <div className="min-w-0">
                      <div className="text-xs font-black text-slate-950 truncate">{project.nickname}</div>
                      <div className="text-[10px] text-slate-600 truncate">{project.client || 'Sem cliente'}</div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-[11px]">
                    <div className="text-right">
                      <div className="text-[9px] font-bold text-slate-500">Venda Bruta</div>
                      <div className="font-black text-slate-900">{formatCompactBRL(m.grossSale)}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-[9px] font-bold text-slate-500">Custos Totais</div>
                      <div className="font-black text-rose-700">{formatCompactBRL(m.totalCosts)}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-[9px] font-bold text-slate-500">Lucro Proj.</div>
                      <div className={`font-black ${profitProjected >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                        {formatCompactBRL(profitProjected)} ({marginProjected.toFixed(0)}%)
                      </div>
                    </div>
                  </div>
                </button>
                {isOpen && (
                  <div className="bg-slate-50 px-3 py-2 border-t border-slate-200 space-y-1.5 text-[11px]">
                    <div className="flex justify-between items-center">
                      <span className="font-black text-slate-800">DRE Detalhado — {project.nickname}</span>
                      <button
                        type="button"
                        onClick={() => onOpenProjectTab(project.id, 'dre')}
                        className="text-[10.5px] font-black bg-[#0050A5] text-white px-2.5 py-1 rounded flex items-center gap-1"
                      >
                        Abrir DRE da Obra <ExternalLink className="w-3 h-3" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      <div className="bg-white border border-slate-200 rounded p-1.5">
                        <div className="text-[9px] font-bold text-slate-500">Receita Líquida</div>
                        <div className="font-black text-[#0050A5]">{formatBRL(m.netSale)}</div>
                      </div>
                      <div className="bg-white border border-slate-200 rounded p-1.5">
                        <div className="text-[9px] font-bold text-slate-500">Custos Realizados</div>
                        <div className="font-black text-rose-700">{formatBRL(m.actualCosts)}</div>
                      </div>
                      <div className="bg-white border border-slate-200 rounded p-1.5">
                        <div className="text-[9px] font-bold text-slate-500">Custos Previstos</div>
                        <div className="font-black text-amber-800">{formatBRL(m.forecastCosts)}</div>
                      </div>
                      <div className="bg-white border border-slate-200 rounded p-1.5">
                        <div className="text-[9px] font-bold text-slate-500">Resultado Atual</div>
                        <div className={`font-black ${profitActual >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>{formatBRL(profitActual)}</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </CollapsibleBlock>
    </div>
  );
}

// ============================================================================
// VISÃO GERAL: GESTÃO DE PRAZOS (CONSOLIDADO POR OBRA + DRILL-DOWN POR ETAPA)
// ============================================================================
function GestaoPrazosView({ projects, onOpenProjectTab }) {
  const [expandedProjectId, setExpandedProjectId] = useState(null);

  const stats = useMemo(() => {
    let onTime = 0;
    let overdue = 0;
    let pctSum = 0;
    const list = projects.map((p) => {
      const m = calcProjectMetrics(p);
      if (m.isOverdue) overdue += 1;
      else onTime += 1;
      pctSum += m.pctSchedule;
      const daysRemaining = Math.max(0, m.daysTotal - m.daysElapsed);
      return { project: p, m, daysRemaining };
    });
    return {
      total: projects.length,
      onTime,
      overdue,
      avgPct: projects.length > 0 ? Math.round(pctSum / projects.length) : 0,
      list
    };
  }, [projects]);

  return (
    <div className="space-y-2.5">
      {/* Resumo Consolidado de Prazos */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        <div className="bg-white border border-slate-300 rounded-lg p-2">
          <div className="text-[10px] font-bold uppercase text-slate-600">Total de Obras</div>
          <div className="text-base font-black text-[#041028]">{stats.total}</div>
        </div>
        <div className="bg-emerald-50 border border-emerald-300 rounded-lg p-2">
          <div className="text-[10px] font-bold uppercase text-emerald-800">Obras no Prazo</div>
          <div className="text-base font-black text-emerald-900">{stats.onTime}</div>
        </div>
        <div className={`border rounded-lg p-2 ${stats.overdue > 0 ? 'bg-rose-50 border-rose-300' : 'bg-white border-slate-300'}`}>
          <div className={`text-[10px] font-bold uppercase ${stats.overdue > 0 ? 'text-rose-800' : 'text-slate-600'}`}>Obras em Atraso</div>
          <div className={`text-base font-black ${stats.overdue > 0 ? 'text-rose-800' : 'text-slate-900'}`}>{stats.overdue}</div>
        </div>
        <div className="bg-white border border-slate-300 rounded-lg p-2">
          <div className="text-[10px] font-bold uppercase text-slate-600">Média % Prazo</div>
          <div className="text-base font-black text-[#0050A5]">{stats.avgPct}%</div>
        </div>
      </div>

      {/* Lista Consolidada por Obra com Drill-Down por Etapa */}
      <CollapsibleBlock
        title="Gestão de Prazos por Obra (Clique para Drill-Down por Etapa)"
        icon={Clock}
        iconClassName="text-[#00A2C9]"
        darkHeader
        bodyClassName="p-0"
      >
        <div className="divide-y divide-slate-200">
          {stats.list.map(({ project, m, daysRemaining }) => {
            const isOpen = expandedProjectId === project.id;
            const groups = getProjectLaborGroups(project);
            const checklistByStage = (project.checklist || []).reduce((acc, item) => {
              const st = item.stage || 'Geral';
              if (!acc[st]) acc[st] = [];
              acc[st].push(item);
              return acc;
            }, {});
            const history = [...(project.andamentoHistorico || [])].sort((a, b) =>
              String(b.date || '').localeCompare(String(a.date || ''))
            );

            return (
              <div key={project.id}>
                <button
                  type="button"
                  onClick={() => setExpandedProjectId(isOpen ? null : project.id)}
                  className="w-full px-3 py-2 hover:bg-blue-50/40 transition text-left flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-1.5 min-w-[200px] flex-1">
                    {isOpen ? (
                      <ChevronDown className="w-4 h-4 text-[#0050A5] shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-black text-slate-950 truncate">{project.nickname}</span>
                        {m.isOverdue && (
                          <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 shrink-0">
                            Atraso {m.daysOverdue}d
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-600 truncate">
                        {project.client || 'Sem cliente'} • Etapa: <strong className="text-[#0050A5]">{project.stage}</strong>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-[11px]">
                    <div className="text-right">
                      <div className="text-[9px] font-bold text-slate-500">Início → Fim</div>
                      <div className="font-bold text-slate-800">{formatDateBR(project.startDate)} → {formatDateBR(project.dueDate)}</div>
                    </div>
                    <div className="text-right min-w-[75px]">
                      <div className="text-[9px] font-bold text-slate-500">Decorr. / Rest.</div>
                      <div className={`font-black ${m.isOverdue ? 'text-rose-800' : 'text-slate-900'}`}>
                        {m.isOverdue ? `+${m.daysOverdue}d atraso` : `${m.daysElapsed}d / ${daysRemaining}d`}
                      </div>
                    </div>
                    <div className="w-24">
                      <div className="flex justify-between text-[9px] font-bold mb-0.5">
                        <span className="text-slate-600">Prazo</span>
                        <span className={m.isOverdue ? 'text-rose-800' : 'text-[#0050A5]'}>{m.pctSchedule}%</span>
                      </div>
                      <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                        <div className={`h-full ${m.isOverdue ? 'bg-rose-600' : 'bg-[#007B9E]'}`} style={{ width: `${m.pctSchedule}%` }} />
                      </div>
                    </div>
                    <div className="text-right min-w-[55px]">
                      <div className="text-[9px] font-bold text-slate-500">Checklist</div>
                      <div className="font-black text-emerald-800">{m.checklistDone}/{m.checklistTotal}</div>
                    </div>
                  </div>
                </button>

                {isOpen && (
                  <div className="bg-slate-50 px-3 pb-2.5 pt-2 border-t border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black text-slate-800">
                        Detalhamento por Etapa — {project.nickname}
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenProjectTab(project.id, 'onepage')}
                        className="text-[10.5px] font-black px-2.5 py-1 rounded bg-[#0050A5] hover:bg-[#003f82] text-white flex items-center gap-1"
                      >
                        Abrir Obra <ExternalLink className="w-3 h-3" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-2">
                      <div className="bg-white border border-slate-200 rounded-lg p-2 space-y-1">
                        <div className="text-[10px] font-black uppercase text-slate-600 border-b border-slate-100 pb-1">
                          Etapas / Grupos de Mão de Obra ({groups.length})
                        </div>
                        <div className="space-y-1 max-h-44 overflow-y-auto pr-1">
                          {groups.map((g) => {
                            const b = calcContractorBudget(project, g);
                            const st = project.laborDates?.[g]?.start || '';
                            const en = project.laborDates?.[g]?.end || '';
                            const dur = st && en ? countCalendarDaysBetween(st, en) : null;
                            return (
                              <div key={g} className="text-[10.5px] border-b border-slate-100 pb-1 last:border-0">
                                <div className="flex justify-between font-bold text-slate-900">
                                  <span className="truncate">{g}</span>
                                  <span className="text-emerald-700 shrink-0">{Math.round(b.pct)}%</span>
                                </div>
                                <div className="text-[9.5px] text-slate-600 flex justify-between">
                                  <span className="truncate">{project.laborContractors?.[g] || 'Sem empreiteiro'}</span>
                                  <span className="shrink-0">
                                    {st || en ? `${formatDateBR(st)} → ${formatDateBR(en)}` : 'Sem datas'}
                                    {dur !== null ? ` (${dur}d)` : ''}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="bg-white border border-slate-200 rounded-lg p-2 space-y-1">
                        <div className="text-[10px] font-black uppercase text-slate-600 border-b border-slate-100 pb-1">
                          Etapas de Checklist ({m.pctChecklist}% concluído)
                        </div>
                        <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                          {Object.entries(checklistByStage).map(([stageName, items]) => {
                            const doneCount = items.filter((i) => i.done).length;
                            const pctStage = Math.round((doneCount / items.length) * 100);
                            return (
                              <div key={stageName} className="space-y-0.5">
                                <div className="flex justify-between text-[10.5px] font-black text-slate-900">
                                  <span>{stageName}</span>
                                  <span className="text-[#0050A5]">{doneCount}/{items.length} ({pctStage}%)</span>
                                </div>
                                {items.map((it) => (
                                  <div key={it.id} className="text-[10px] text-slate-600 flex justify-between gap-1 pl-2">
                                    <span className={it.done ? 'line-through text-slate-400 truncate' : 'truncate'}>
                                      {it.done ? '✓ ' : '○ '}{it.text}
                                    </span>
                                    <span className="text-slate-500 shrink-0">
                                      {it.checker ? `${it.checker} ` : ''}{it.date ? formatDateBR(it.date) : ''}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="bg-white border border-slate-200 rounded-lg p-2 space-y-1">
                        <div className="text-[10px] font-black uppercase text-slate-600 border-b border-slate-100 pb-1">
                          Histórico de Andamento por Data ({history.length})
                        </div>
                        <div className="space-y-1 max-h-44 overflow-y-auto pr-1">
                          {history.length === 0 ? (
                            <div className="text-[10.5px] text-slate-500 py-3 text-center">
                              Nenhum registro lançado na aba 1 Página.
                            </div>
                          ) : (
                            history.map((h) => (
                              <div key={h.id} className="text-[10.5px] border-b border-slate-100 pb-1 last:border-0">
                                <div className="flex justify-between items-center">
                                  <span className="font-black text-[#0050A5]">{h.stage}</span>
                                  <span className="text-[9.5px] font-bold text-slate-600">{formatDateBR(h.date)}</span>
                                </div>
                                {h.description && <div className="text-[10px] text-slate-700">{h.description}</div>}
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </CollapsibleBlock>
    </div>
  );
}

// ============================================================================
// VISÃO GERAL: GESTÃO DE MÃO DE OBRA (CONTA-CORRENTE POR EMPREITEIRO)
// ============================================================================
function GestaoMaoDeObraView({
  projects,
  updateProjectById,
  contractorPayments,
  addContractorPayment,
  deleteContractorPayment,
  allContractorNames
}) {
  // Form 1: Lançar Pagamento / Medição (Débito) — somente Data, Nome, Descrição e Valor
  const [payDate, setPayDate] = useState(todayISO());
  const [payContractor, setPayContractor] = useState(allContractorNames[0] || '');
  const [payDesc, setPayDesc] = useState('');
  const [payAmount, setPayAmount] = useState('');

  // Form 2: Lançar Valor de Obra / Aditivo (Crédito)
  const [credProjectId, setCredProjectId] = useState(projects[0]?.id || '');
  const [credGroup, setCredGroup] = useState('');
  const [credDate, setCredDate] = useState(todayISO());
  const [credRef, setCredRef] = useState('');
  const [credAmount, setCredAmount] = useState('');

  // Drill-down por empreiteiro no extrato
  const [expandedContractor, setExpandedContractor] = useState(null);

  const selectedCredProject = projects.find((p) => p.id === credProjectId) || projects[0] || null;
  const credProjectGroups = selectedCredProject ? getProjectLaborGroups(selectedCredProject) : [];

  useEffect(() => {
    if (credProjectGroups.length > 0 && !credProjectGroups.includes(credGroup)) {
      setCredGroup(credProjectGroups[0]);
    }
  }, [credProjectId, projects]);

  const handleAddDebit = (e) => {
    e.preventDefault();
    const val = parseFloat(payAmount);
    if (!payContractor.trim() || !val || val <= 0) return;
    addContractorPayment({
      id: `cp-${Date.now()}`,
      date: payDate || todayISO(),
      contractorName: payContractor.trim(),
      description: payDesc.trim() || 'Pagamento / Medição',
      amount: val
    });
    setPayDesc('');
    setPayAmount('');
  };

  const handleAddCredit = (e) => {
    e.preventDefault();
    const val = parseFloat(credAmount);
    if (!selectedCredProject || !credGroup || !val || val <= 0) return;
    const item = {
      id: `la-${Date.now()}`,
      date: credDate || todayISO(),
      group: credGroup,
      type: 'aditivo',
      amount: val,
      reference: credRef.trim() || 'Valor de Obra / Aditivo'
    };
    updateProjectById(selectedCredProject.id, {
      laborAdditives: [...(selectedCredProject.laborAdditives || []), item]
    });
    setCredRef('');
    setCredAmount('');
  };

  // Consolidação da Conta-Corrente por Empreiteiro (ordenado pelo maior valor de obra)
  const contractorAccounts = useMemo(() => {
    const map = {};
    const ensure = (name) => {
      const key = (name || 'Sem Empreiteiro').trim() || 'Sem Empreiteiro';
      if (!map[key]) {
        map[key] = { name: key, totalCredits: 0, totalDebits: 0, entries: [] };
      }
      return map[key];
    };

    projects.forEach((p) => {
      const groups = getProjectLaborGroups(p);
      groups.forEach((g) => {
        const cname = p.laborContractors?.[g] || `${g} (${p.nickname})`;
        const base = Number(p.laborBudgets?.[g]) || 0;
        if (base > 0) {
          const acc = ensure(cname);
          acc.totalCredits += base;
          acc.entries.push({
            id: `base-${p.id}-${g}`,
            date: p.laborDates?.[g]?.start || p.startDate || '',
            type: 'credito',
            label: `${p.nickname} • ${g} (Orçamento Base)`,
            amount: base,
            deletable: false
          });
        }
        (p.laborAdditives || [])
          .filter((a) => a.group === g)
          .forEach((a) => {
            const val = a.type === 'deducao' ? -(Number(a.amount) || 0) : Number(a.amount) || 0;
            const acc = ensure(cname);
            acc.totalCredits += val;
            acc.entries.push({
              id: a.id,
              date: a.date || '',
              type: val >= 0 ? 'credito' : 'debito',
              label: `${p.nickname} • ${g} — ${a.reference || 'Aditivo'}`,
              amount: Math.abs(val),
              deletable: false
            });
          });
        (p.laborPayments || [])
          .filter((lp) => lp.group === g)
          .forEach((lp) => {
            const val = Number(lp.amount) || 0;
            const acc = ensure(cname);
            acc.totalDebits += val;
            acc.entries.push({
              id: lp.id,
              date: lp.date || '',
              type: 'debito',
              label: `${p.nickname} • ${g} — ${lp.description || 'Pagamento'}`,
              amount: val,
              deletable: false
            });
          });
      });
    });

    (contractorPayments || []).forEach((cp) => {
      const acc = ensure(cp.contractorName);
      const val = Number(cp.amount) || 0;
      acc.totalDebits += val;
      acc.entries.push({
        id: cp.id,
        date: cp.date || '',
        type: 'debito',
        label: cp.description || 'Pagamento / Medição',
        amount: val,
        deletable: true
      });
    });

    return Object.values(map)
      .map((acc) => {
        const entries = [...acc.entries].sort((a, b) =>
          String(b.date || '').localeCompare(String(a.date || ''))
        );
        return {
          ...acc,
          balance: acc.totalCredits - acc.totalDebits,
          entries
        };
      })
      .sort((a, b) => b.totalCredits - a.totalCredits);
  }, [projects, contractorPayments]);

  return (
    <div className="space-y-2.5">
      {/* Formulários lado a lado: Débito (Simplificado) e Crédito */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 items-start">
        {/* Form 1: Lançar Pagamento / Medição (Débito) */}
        <CollapsibleBlock title="Lançar Pagamento / Medição (Débito)" bodyClassName="p-2.5">
          <form onSubmit={handleAddDebit} className="space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              <input
                type="date"
                value={payDate}
                onChange={(e) => setPayDate(e.target.value)}
                className="text-xs border border-slate-300 rounded px-2 py-1"
                required
              />
              <input
                type="text"
                list="lazertec-empreiteiros-list"
                placeholder="Nome do Empreiteiro"
                value={payContractor}
                onChange={(e) => setPayContractor(e.target.value)}
                className="text-xs font-bold border border-slate-300 rounded px-2 py-1"
                required
              />
              <input
                type="text"
                placeholder="Descrição do pagamento"
                value={payDesc}
                onChange={(e) => setPayDesc(e.target.value)}
                className="text-xs border border-slate-300 rounded px-2 py-1"
              />
              <input
                type="number"
                step="0.01"
                placeholder="Valor R$"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className="text-xs font-black border border-slate-300 rounded px-2 py-1"
                required
              />
            </div>
            <button
              type="submit"
              className="w-full bg-rose-700 hover:bg-rose-800 text-white text-xs font-black py-1.5 rounded"
            >
              + Registrar Pagamento (Débito)
            </button>
          </form>
        </CollapsibleBlock>

        {/* Form 2: Lançar Valor de Obra / Aditivo (Crédito) */}
        <CollapsibleBlock title="Lançar Valor de Obra / Aditivo (Crédito)" bodyClassName="p-2.5">
          <form onSubmit={handleAddCredit} className="space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              <select
                value={credProjectId}
                onChange={(e) => setCredProjectId(e.target.value)}
                className="text-xs font-bold border border-slate-300 rounded px-2 py-1 bg-white"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.nickname}</option>
                ))}
              </select>
              <select
                value={credGroup}
                onChange={(e) => setCredGroup(e.target.value)}
                className="text-xs font-bold border border-slate-300 rounded px-2 py-1 bg-white"
              >
                {credProjectGroups.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
              <input
                type="date"
                value={credDate}
                onChange={(e) => setCredDate(e.target.value)}
                className="text-xs border border-slate-300 rounded px-2 py-1"
              />
              <input
                type="number"
                step="0.01"
                placeholder="Valor R$"
                value={credAmount}
                onChange={(e) => setCredAmount(e.target.value)}
                className="text-xs font-black border border-slate-300 rounded px-2 py-1"
                required
              />
              <input
                type="text"
                placeholder="Referência / Descrição do aditivo"
                value={credRef}
                onChange={(e) => setCredRef(e.target.value)}
                className="sm:col-span-2 text-xs border border-slate-300 rounded px-2 py-1"
              />
            </div>
            <button
              type="submit"
              className="w-full bg-[#0050A5] hover:bg-[#003f82] text-white text-xs font-black py-1.5 rounded"
            >
              + Lançar Crédito / Aditivo
            </button>
          </form>
        </CollapsibleBlock>
      </div>

      {/* Extrato Conta-Corrente Organizado por Empreiteiro (Maior Valor de Obra + Drill-Down por Data) */}
      <CollapsibleBlock
        title="Extrato Conta-Corrente por Empreiteiro (Ordenado por Maior Valor de Obra)"
        icon={Wallet}
        iconClassName="text-[#00A2C9]"
        darkHeader
        bodyClassName="p-0"
      >
        <div className="divide-y divide-slate-200">
          {contractorAccounts.length === 0 ? (
            <div className="text-center py-6 text-xs text-slate-500">Nenhum lançamento de mão de obra encontrado.</div>
          ) : (
            contractorAccounts.map((acc) => {
              const isOpen = expandedContractor === acc.name;
              return (
                <div key={acc.name}>
                  <button
                    type="button"
                    onClick={() => setExpandedContractor(isOpen ? null : acc.name)}
                    className="w-full px-3 py-2 hover:bg-blue-50/40 text-left flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-1.5 min-w-[160px]">
                      {isOpen ? <ChevronDown className="w-4 h-4 text-[#0050A5]" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
                      <div>
                        <div className="text-xs font-black text-slate-950">{acc.name}</div>
                        <div className="text-[10px] text-slate-600">{acc.entries.length} lançamento(s)</div>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-[11px]">
                      <div className="text-right">
                        <div className="text-[9px] font-bold text-slate-500">Valor de Obra</div>
                        <div className="font-black text-[#0050A5]">{formatBRL(acc.totalCredits)}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-[9px] font-bold text-slate-500">Pago (Débitos)</div>
                        <div className="font-black text-rose-700">{formatBRL(acc.totalDebits)}</div>
                      </div>
                      <div className="text-right min-w-[90px]">
                        <div className="text-[9px] font-bold text-slate-500">Saldo Atual</div>
                        <div className={`font-black ${acc.balance >= 0 ? 'text-emerald-800' : 'text-rose-800'}`}>
                          {formatBRL(acc.balance)}
                        </div>
                      </div>
                    </div>
                  </button>

                  {isOpen && (
                    <div className="bg-slate-50 border-t border-slate-200 px-3 py-2 space-y-1">
                      <div className="text-[10px] font-bold text-slate-500 uppercase">
                        Lançamentos (Data mais recente → mais antiga)
                      </div>
                      {acc.entries.map((entry) => (
                        <div
                          key={entry.id}
                          className="bg-white border border-slate-200 rounded px-2.5 py-1 flex items-center justify-between gap-2 text-[11px]"
                        >
                          <div className="min-w-0 flex items-center gap-2">
                            <span className="font-bold text-slate-500 shrink-0">{formatDateBR(entry.date)}</span>
                            <span className="text-slate-900 truncate">{entry.label}</span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className={`font-black ${entry.type === 'credito' ? 'text-[#0050A5]' : 'text-rose-700'}`}>
                              {entry.type === 'credito' ? '+' : '-'} {formatBRL(entry.amount)}
                            </span>
                            {entry.deletable && (
                              <button
                                type="button"
                                onClick={() => deleteContractorPayment(entry.id)}
                                className="text-slate-400 hover:text-rose-700"
                                title="Excluir pagamento"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </CollapsibleBlock>

      <datalist id="lazertec-empreiteiros-list">
        {allContractorNames.map((n) => <option key={n} value={n} />)}
      </datalist>
    </div>
  );
}

// ============================================================================
// VISÃO GERAL: PAINEL GERAL (9 KPIs, 2 GRÁFICOS E CARDS DE OBRA)
// ============================================================================
function OverviewPanel({ projects, onSelectProject, onRequestDeleteProject, onOpenDrillDown }) {
  const portfolio = useMemo(() => {
    let grossSale = 0, netSale = 0, received = 0, balanceToReceive = 0;
    let actualCosts = 0, forecastCosts = 0, totalCosts = 0;
    let materialEquipForecast = 0, laborForecast = 0, civilLaborPaid = 0;
    let scheduleSum = 0, overdueCount = 0;

    projects.forEach((p) => {
      const m = calcProjectMetrics(p);
      grossSale += m.grossSale;
      netSale += m.netSale;
      received += m.received;
      balanceToReceive += m.balanceToReceive;
      actualCosts += m.actualCosts;
      forecastCosts += m.forecastCosts;
      totalCosts += m.totalCosts;
      materialEquipForecast += m.materialEquipForecast;
      laborForecast += m.laborForecast;
      civilLaborPaid += m.civilLaborPaid;
      scheduleSum += m.pctSchedule;
      if (m.isOverdue) overdueCount += 1;
    });

    return {
      grossSale,
      netSale,
      received,
      balanceToReceive,
      pctReceived: grossSale > 0 ? (received / grossSale) * 100 : 0,
      actualCosts,
      forecastCosts,
      totalCosts,
      materialEquipForecast,
      laborForecast,
      pctActualCosts: grossSale > 0 ? (actualCosts / grossSale) * 100 : 0,
      pctTotalCosts: grossSale > 0 ? (totalCosts / grossSale) * 100 : 0,
      pctCivilMdo: grossSale > 0 ? (civilLaborPaid / grossSale) * 100 : 0,
      pctSchedule: projects.length > 0 ? scheduleSum / projects.length : 0,
      overdueCount
    };
  }, [projects]);

  // Gráfico Mensal (Faturamento x Despesas) — Escala fixa de 12 meses móveis
  const monthlyData = useMemo(() => {
    const now = new Date();
    const months = [];
    const map = {};

    for (let i = 11; i >= 0; i--) {
      const dt = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const ym = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const entry = { ym, revenue: 0, expense: 0 };
      months.push(entry);
      map[ym] = entry;
    }

    const addMonth = (iso, field, amount) => {
      if (!iso || !amount) return;
      const ym = String(iso).slice(0, 7);
      if (map[ym]) map[ym][field] += Number(amount) || 0;
    };

    projects.forEach((p) => {
      (p.receipts || []).forEach((r) => addMonth(r.date, 'revenue', r.amount));
      (p.materials || []).filter((m) => m.status !== 'A Comprar').forEach((m) => addMonth(m.date, 'expense', m.total));
      (p.equipment || []).filter((e) => e.status !== 'A Comprar').forEach((e) => addMonth(e.date, 'expense', e.total));
      (p.laborPayments || []).forEach((lp) => addMonth(lp.date, 'expense', lp.amount));
    });

    const maxVal = Math.max(1, ...months.flatMap((d) => [d.revenue, d.expense]));
    return { list: months, maxVal };
  }, [projects]);

  // Escala % dinâmica para Comparativo Financeiro por Obra
  const maxCompPct = useMemo(() => {
    let maxP = 100;
    projects.forEach((p) => {
      const m = calcProjectMetrics(p);
      if (m.grossSale > 0) {
        const recP = (m.received / m.grossSale) * 100;
        const costP = (m.actualCosts / m.grossSale) * 100;
        if (recP > maxP) maxP = recP;
        if (costP > maxP) maxP = costP;
      }
    });
    return Math.ceil(maxP / 10) * 10;
  }, [projects]);

  return (
    <div className="space-y-2">
      <KpiStrip metrics={portfolio} onOpenDrillDown={onOpenDrillDown} isOverview />

      {/* Faixa de Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 items-start">
        {/* Gráfico 1: Barras Mensal — 12 Meses Móveis */}
        <CollapsibleBlock
          title="Mensal: Faturamento × Despesas"
          icon={BarChart3}
          rightContent={
            <span className="text-[10px] font-bold text-slate-700 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded">
              12 meses móveis
            </span>
          }
        >
          <div className="h-32 flex items-end justify-between gap-1 pt-2 px-0.5 overflow-x-auto">
            {monthlyData.list.map((d) => {
              const revH = d.revenue > 0 ? Math.max(4, (d.revenue / monthlyData.maxVal) * 100) : 0;
              const expH = d.expense > 0 ? Math.max(4, (d.expense / monthlyData.maxVal) * 100) : 0;
              const [y, m] = d.ym.split('-');
              return (
                <div key={d.ym} className="flex-1 min-w-[26px] flex flex-col items-center h-full justify-end">
                  <div className="w-full flex items-end justify-center gap-0.5 h-22">
                    <div
                      className="w-2.5 sm:w-3 bg-[#007B9E] rounded-t transition-all"
                      style={{ height: `${revH}%` }}
                      title={`${m}/${y} • Faturamento: ${formatBRL(d.revenue)}`}
                    />
                    <div
                      className="w-2.5 sm:w-3 bg-rose-600 rounded-t transition-all"
                      style={{ height: `${expH}%` }}
                      title={`${m}/${y} • Despesas: ${formatBRL(d.expense)}`}
                    />
                  </div>
                  <div className="text-[9px] font-bold text-slate-700 mt-0.5 whitespace-nowrap">{`${m}/${y.slice(2)}`}</div>
                </div>
              );
            })}
          </div>
          <div className="flex items-center justify-center gap-4 mt-1.5 pt-1 border-t border-slate-200 text-[10px] font-bold text-slate-700">
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs bg-[#007B9E]" /> Faturamento (Recebimentos)</span>
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs bg-rose-600" /> Despesas Realizadas</span>
          </div>
        </CollapsibleBlock>

        {/* Gráfico 2: Comparativo Financeiro por Obra (%) */}
        <CollapsibleBlock
          title="Comparativo Financeiro por Obra (%)"
          icon={TrendingUp}
          iconClassName="text-[#0050A5]"
          rightContent={
            <div className="flex items-center gap-2 text-[9px] font-bold text-slate-600">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-xs bg-[#0050A5]" /> Venda</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-xs bg-emerald-600" /> Rec %</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-xs bg-rose-600" /> Cust %</span>
            </div>
          }
        >
          <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
            {projects.map((p) => {
              const m = calcProjectMetrics(p);
              const salePct = m.grossSale > 0 ? 100 : 0;
              const recPct = m.grossSale > 0 ? (m.received / m.grossSale) * 100 : 0;
              const costPct = m.grossSale > 0 ? (m.actualCosts / m.grossSale) * 100 : 0;
              return (
                <div key={p.id} className="space-y-0.5">
                  <div className="flex justify-between text-[10px] font-bold text-slate-800 gap-2 leading-tight">
                    <span className="truncate">{p.nickname}</span>
                    <span className="text-slate-600 shrink-0">
                      Rec <strong className="text-emerald-800">{recPct.toFixed(0)}%</strong> • Cust <strong className="text-rose-800">{costPct.toFixed(0)}%</strong>
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden" title={`Venda Bruta: ${formatBRL(m.grossSale)} (100%)`}>
                      <div className="h-full bg-[#0050A5]" style={{ width: `${(salePct / maxCompPct) * 100}%` }} />
                    </div>
                    <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden" title={`Recebido: ${formatBRL(m.received)} (${recPct.toFixed(1)}%)`}>
                      <div className="h-full bg-emerald-600" style={{ width: `${(recPct / maxCompPct) * 100}%` }} />
                    </div>
                    <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden" title={`Custos Atuais: ${formatBRL(m.actualCosts)} (${costPct.toFixed(1)}%)`}>
                      <div className="h-full bg-rose-600" style={{ width: `${(costPct / maxCompPct) * 100}%` }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex justify-between text-[9px] font-bold text-slate-500 mt-1.5 pt-1 border-t border-slate-200">
            <span>0%</span>
            <span>{Math.round(maxCompPct / 2)}%</span>
            <span>{maxCompPct}%</span>
          </div>
        </CollapsibleBlock>
      </div>

      {/* Cards de Resumo das Obras */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2">
        {projects.map((p) => {
          const m = calcProjectMetrics(p);
          return (
            <div
              key={p.id}
              className="bg-white border border-slate-300 hover:border-[#0050A5] rounded-xl p-2.5 shadow-xs transition flex flex-col justify-between gap-2"
            >
              <div className="flex items-start justify-between gap-2 leading-tight">
                <button type="button" onClick={() => onSelectProject(p.id)} className="text-left min-w-0 flex-1 group">
                  <div className="flex items-center gap-1.5">
                    <h4 className="text-[13px] font-black text-[#041028] group-hover:text-[#0050A5] truncate">
                      {p.nickname}
                    </h4>
                    {m.isOverdue && (
                      <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 border border-rose-200 shrink-0">
                        Atraso {m.daysOverdue}d
                      </span>
                    )}
                  </div>
                  <div className="text-[10.5px] text-slate-600 truncate">
                    {p.client || 'Cliente não informado'} • {p.neighborhood || p.address || 'Sem local'}
                  </div>
                  <span className="inline-block mt-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-50 text-[#0050A5] border border-blue-200">
                    {p.stage}
                  </span>
                </button>
                <div className="text-right shrink-0">
                  <div className="text-[9px] font-bold uppercase text-slate-500">Venda Bruta</div>
                  <div className="text-xs font-black text-[#041028]">{formatBRL(m.grossSale)}</div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1 bg-slate-100/90 rounded-lg py-1.5 px-1 border border-slate-200">
                <MiniRing pct={m.pctReceived} color="#059669" label="Recebido" sublabel={formatCompactBRL(m.received)} />
                <MiniRing pct={m.pctActualCosts} color="#e11d48" label="Custos Atuais" sublabel={formatCompactBRL(m.actualCosts)} />
                <MiniRing pct={m.pctSchedule} color={m.isOverdue ? '#be123c' : '#007B9E'} label="Prazo" sublabel={formatDateBR(p.dueDate)} />
              </div>

              <div className="bg-amber-50 border border-amber-300 rounded-lg p-1.5 space-y-1">
                <div className="text-[9px] font-black uppercase tracking-wider text-amber-900 leading-none">
                  Previsão de Gastos Restantes
                </div>
                <div className="grid grid-cols-3 gap-1 text-center leading-tight">
                  <div className="bg-white rounded px-1 py-0.5 border border-amber-200">
                    <div className="text-[8.5px] font-bold text-slate-600">Material/Equip</div>
                    <div className="text-[11px] font-black text-amber-900">{formatCompactBRL(m.materialEquipForecast)}</div>
                  </div>
                  <div className="bg-white rounded px-1 py-0.5 border border-amber-200">
                    <div className="text-[8.5px] font-bold text-slate-600">Saldo MDO</div>
                    <div className="text-[11px] font-black text-amber-900">{formatCompactBRL(m.laborForecast)}</div>
                  </div>
                  <div className="bg-amber-100 rounded px-1 py-0.5 border border-amber-400">
                    <div className="text-[8.5px] font-black text-amber-950">Total Previsto</div>
                    <div className="text-[11px] font-black text-amber-950">{formatCompactBRL(m.forecastCosts)}</div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => onRequestDeleteProject(p)}
                  className="text-[11px] font-bold text-rose-700 hover:text-rose-900 hover:bg-rose-50 px-1.5 py-0.5 rounded flex items-center gap-1 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Excluir
                </button>
                <button
                  type="button"
                  onClick={() => onSelectProject(p.id)}
                  className="text-[11px] font-black text-white bg-[#0050A5] hover:bg-[#003f82] px-2.5 py-1 rounded-lg flex items-center gap-1 transition"
                >
                  Abrir Obra <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// ABA 1: 1 PÁGINA (RESUMO ONE-PAGE DA OBRA)
// ============================================================================
function TabOnePage({ project, updateProject, onNavigateTab, onOpenDrillDown, onPreviewAttachment }) {
  const m = calcProjectMetrics(project);
  const groups = getProjectLaborGroups(project);
  const [showAddLog, setShowAddLog] = useState(false);
  const [editingLogId, setEditingLogId] = useState(null);
  const [newLogDate, setNewLogDate] = useState(todayISO());
  const [newLogStage, setNewLogStage] = useState(project.stage || STAGES[0]);
  const [newLogDesc, setNewLogDesc] = useState('');

  const history = useMemo(
    () =>
      [...(project.andamentoHistorico || [])].sort((a, b) =>
        String(b.date || '').localeCompare(String(a.date || ''))
      ),
    [project.andamentoHistorico]
  );

  const syncHistoryAndStage = (nextList) => {
    const sorted = [...nextList].sort((a, b) =>
      String(b.date || '').localeCompare(String(a.date || ''))
    );
    const patch = { andamentoHistorico: sorted };
    if (sorted.length > 0 && sorted[0].stage) {
      patch.stage = sorted[0].stage;
    }
    updateProject(patch);
  };

  const handleAddLog = (e) => {
    e.preventDefault();
    const entry = {
      id: `and-${Date.now()}`,
      date: newLogDate || todayISO(),
      stage: newLogStage || project.stage || STAGES[0],
      description: newLogDesc.trim()
    };
    syncHistoryAndStage([entry, ...(project.andamentoHistorico || [])]);
    setNewLogDesc('');
    setShowAddLog(false);
  };

  const handleUpdateLog = (id, field, value) => {
    const next = (project.andamentoHistorico || []).map((item) =>
      item.id === id ? { ...item, [field]: value } : item
    );
    syncHistoryAndStage(next);
  };

  const handleDeleteLog = (id) => {
    const next = (project.andamentoHistorico || []).filter((item) => item.id !== id);
    if (editingLogId === id) setEditingLogId(null);
    syncHistoryAndStage(next);
  };

  return (
    <div className="space-y-2">
      <KpiStrip metrics={m} onOpenDrillDown={onOpenDrillDown} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-2 items-start">
        {/* Coluna 1: Andamento da Obra (Ultra-Compacto) e Checklists */}
        <CollapsibleBlock
          title="Andamento da Obra"
          bodyClassName="p-2 space-y-1.5"
          rightContent={
            <>
              {project.attachments?.projects && (
                <button
                  type="button"
                  onClick={() =>
                    onPreviewAttachment({
                      label: 'Projetos (Estrutural / Hidráulico)',
                      field: 'projects',
                      name: project.attachments.projects,
                      fileData: project.attachmentFiles?.projects || null
                    })
                  }
                  className="text-[10px] font-black px-1.5 py-0.5 rounded bg-cyan-50 border border-[#007B9E] text-[#0050A5] hover:bg-cyan-100 flex items-center gap-0.5"
                  title="Visualizar projeto anexado"
                >
                  <Eye className="w-3 h-3" /> Projeto
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setNewLogStage(project.stage || STAGES[0]);
                  setShowAddLog((v) => !v);
                }}
                className="text-[10px] font-black px-2 py-0.5 rounded bg-[#0050A5] hover:bg-[#003f82] text-white flex items-center gap-0.5"
              >
                {showAddLog ? <X className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                {showAddLog ? 'Fechar' : 'Atualizar'}
              </button>
            </>
          }
        >
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-bold text-slate-600 shrink-0">Etapa:</span>
            <select
              value={project.stage}
              onChange={(e) => updateProject({ stage: e.target.value })}
              className="flex-1 min-w-0 text-[11px] font-bold border border-slate-300 rounded px-1.5 py-0.5 bg-blue-50/70 text-[#0050A5]"
            >
              {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          {showAddLog && (
            <form onSubmit={handleAddLog} className="bg-blue-50/60 border border-blue-200 rounded p-1.5 space-y-1">
              <div className="grid grid-cols-2 gap-1">
                <input
                  type="date"
                  value={newLogDate}
                  onChange={(e) => setNewLogDate(e.target.value)}
                  className="text-[10px] border border-slate-300 rounded px-1.5 py-0.5 bg-white"
                  required
                />
                <select
                  value={newLogStage}
                  onChange={(e) => setNewLogStage(e.target.value)}
                  className="text-[10px] font-bold border border-slate-300 rounded px-1 py-0.5 bg-white"
                >
                  {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="flex gap-1">
                <input
                  type="text"
                  placeholder="Observação da atualização..."
                  value={newLogDesc}
                  onChange={(e) => setNewLogDesc(e.target.value)}
                  className="flex-1 text-[10px] border border-slate-300 rounded px-1.5 py-0.5 bg-white"
                  autoFocus
                />
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black px-2 py-0.5 rounded shrink-0"
                >
                  Salvar
                </button>
              </div>
            </form>
          )}

          <div className="divide-y divide-slate-200 border border-slate-200 rounded max-h-36 overflow-y-auto">
            {history.length === 0 ? (
              <div className="text-[10px] text-slate-500 text-center py-1.5">
                Nenhum registro lançado. Clique em <strong>+ Atualizar</strong>.
              </div>
            ) : (
              history.map((item) => {
                const isEditing = editingLogId === item.id;
                if (isEditing) {
                  return (
                    <div key={item.id} className="p-1.5 bg-blue-50/50 space-y-1">
                      <div className="flex items-center gap-1">
                        <input
                          type="date"
                          value={item.date || ''}
                          onChange={(e) => handleUpdateLog(item.id, 'date', e.target.value)}
                          className="text-[10px] font-bold border border-slate-300 rounded px-1 py-0.5 bg-white"
                        />
                        <select
                          value={item.stage || STAGES[0]}
                          onChange={(e) => handleUpdateLog(item.id, 'stage', e.target.value)}
                          className="flex-1 min-w-0 text-[10px] font-bold text-[#0050A5] border border-slate-300 rounded px-1 py-0.5 bg-white"
                        >
                          {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                        <button
                          type="button"
                          onClick={() => setEditingLogId(null)}
                          className="text-emerald-700 hover:bg-emerald-50 p-0.5 rounded shrink-0"
                          title="Concluir edição"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <input
                        type="text"
                        placeholder="Observação..."
                        value={item.description || ''}
                        onChange={(e) => handleUpdateLog(item.id, 'description', e.target.value)}
                        className="w-full text-[10px] text-slate-800 border border-slate-300 rounded px-1.5 py-0.5 bg-white"
                      />
                    </div>
                  );
                }
                return (
                  <div
                    key={item.id}
                    className="px-1.5 py-0.5 hover:bg-slate-50 flex items-center justify-between gap-1.5 text-[10px] leading-tight group"
                  >
                    <button
                      type="button"
                      onClick={() => setEditingLogId(item.id)}
                      className="flex-1 min-w-0 text-left flex items-center gap-1.5 truncate"
                      title="Clique para editar"
                    >
                      <span className="font-bold text-slate-500 shrink-0">{formatDateBR(item.date).slice(0, 5)}</span>
                      <span className="font-black text-[#0050A5] shrink-0 max-w-[115px] truncate">{item.stage}</span>
                      {item.description && (
                        <span className="text-slate-700 truncate">— {item.description}</span>
                      )}
                    </button>
                    <div className="flex items-center gap-0.5 shrink-0 opacity-70 group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => setEditingLogId(item.id)}
                        className="text-slate-400 hover:text-[#0050A5] p-0.5"
                        title="Editar"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteLog(item.id)}
                        className="text-slate-400 hover:text-rose-600 p-0.5"
                        title="Excluir"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="bg-slate-50 rounded p-1.5 border border-slate-200 space-y-1">
            <div className="flex justify-between text-[10px] font-bold">
              <span className="text-slate-700">Checklists ({m.checklistDone}/{m.checklistTotal})</span>
              <button type="button" onClick={() => onNavigateTab('checklist')} className="text-[#0050A5] hover:underline">
                {m.pctChecklist}% →
              </button>
            </div>
            <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
              <div className="h-full bg-[#007B9E]" style={{ width: `${m.pctChecklist}%` }} />
            </div>
          </div>
        </CollapsibleBlock>

        {/* Coluna 2: Mão de Obra por Grupo */}
        <CollapsibleBlock
          title={`Mão de Obra (${groups.length} grupos)`}
          bodyClassName="p-2"
          rightContent={
            <button type="button" onClick={() => onNavigateTab('mdo')} className="text-[10px] font-bold text-[#0050A5] hover:underline">
              Gerenciar →
            </button>
          }
        >
          <div className="space-y-1 max-h-44 overflow-y-auto pr-1">
            {groups.map((g) => {
              const b = calcContractorBudget(project, g);
              const cname = project.laborContractors?.[g];
              return (
                <div key={g} className="text-[10.5px] leading-tight space-y-0.5">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-900 truncate">
                      {g}{cname ? ` • ${cname}` : ''}
                    </span>
                    <span className="text-[10px] font-bold text-slate-600 shrink-0">
                      {formatCompactBRL(b.paid)} / {formatCompactBRL(b.totalBudget)}
                    </span>
                  </div>
                  <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-600" style={{ width: `${b.pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </CollapsibleBlock>

        {/* Coluna 3: Previsões, Materiais e Suprimentos */}
        <CollapsibleBlock
          title="Previsão & Suprimentos"
          bodyClassName="p-2 space-y-1.5"
          rightContent={
            <button type="button" onClick={() => onNavigateTab('materiais')} className="text-[10px] font-bold text-[#0050A5] hover:underline">
              Materiais →
            </button>
          }
        >
          <div className="grid grid-cols-3 gap-1 text-center bg-amber-50 border border-amber-300 rounded-lg p-1.5 leading-tight">
            <div>
              <div className="text-[9px] font-bold text-slate-600">Prev. Material</div>
              <div className="text-xs font-black text-amber-900">{formatCompactBRL(m.materialEquipForecast)}</div>
            </div>
            <div>
              <div className="text-[9px] font-bold text-slate-600">Prev. MDO</div>
              <div className="text-xs font-black text-amber-900">{formatCompactBRL(m.laborForecast)}</div>
            </div>
            <div>
              <div className="text-[9px] font-black text-amber-950">Prev. Total</div>
              <div className="text-xs font-black text-amber-950">{formatCompactBRL(m.forecastCosts)}</div>
            </div>
          </div>
          <div className="space-y-0.5 text-[10.5px] leading-tight">
            <div className="font-bold text-slate-600 text-[9.5px] uppercase">Itens A Comprar</div>
            {[...(project.materials || []), ...(project.equipment || [])]
              .filter((i) => i.status === 'A Comprar')
              .slice(0, 4)
              .map((i) => (
                <div key={i.id} className="flex justify-between items-center py-0.5 border-b border-slate-100">
                  <span className="truncate text-slate-800 pr-2">{i.item}</span>
                  <span className="font-black text-amber-800 shrink-0">{formatCompactBRL(i.total)}</span>
                </div>
              ))}
          </div>
        </CollapsibleBlock>
      </div>
    </div>
  );
}

// ============================================================================
// COMPONENTE REUTILIZÁVEL: PRAZO ACORDADO (DIAS ÚTEIS / CORRIDOS + DIAS ATÉ HOJE)
// ============================================================================
function PrazoAcordadoCard({ project, updateProject, compact = false }) {
  const m = calcProjectMetrics(project);
  const deadlineType = project.deadlineType === 'uteis' ? 'uteis' : 'corridos';
  const deadlineDays = project.deadlineDays ?? '';

  const today = todayISO();
  const elapsedCalendar = countCalendarDaysBetween(project.startDate, today);
  const elapsedBusiness = countBusinessDaysBetween(project.startDate, today);
  const totalBusiness = countBusinessDaysBetween(project.startDate, project.dueDate);

  const recalcDueDate = (startIso, daysVal, typeVal) => {
    const num = parseInt(daysVal, 10);
    if (!startIso || !num || num <= 0) return null;
    return typeVal === 'uteis' ? addBusinessDays(startIso, num) : addCalendarDays(startIso, num);
  };

  const handleStartChange = (val) => {
    const patch = { startDate: val };
    const computed = recalcDueDate(val, deadlineDays, deadlineType);
    if (computed) patch.dueDate = computed;
    updateProject(patch);
  };

  const handleDaysChange = (val) => {
    const patch = { deadlineDays: val === '' ? '' : Math.max(0, parseInt(val, 10) || 0) };
    const computed = recalcDueDate(project.startDate, val, deadlineType);
    if (computed) patch.dueDate = computed;
    updateProject(patch);
  };

  const handleTypeChange = (typeVal) => {
    const patch = { deadlineType: typeVal };
    const computed = recalcDueDate(project.startDate, deadlineDays, typeVal);
    if (computed) patch.dueDate = computed;
    updateProject(patch);
  };

  return (
    <CollapsibleBlock
      title="Prazo Acordado"
      icon={Clock}
      bodyClassName="p-2.5 space-y-2"
      rightContent={
        <div className="inline-flex rounded-lg border border-slate-300 overflow-hidden bg-slate-100 text-[10px] font-black">
          <button
            type="button"
            onClick={() => handleTypeChange('corridos')}
            className={`px-2 py-0.5 transition ${
              deadlineType === 'corridos' ? 'bg-[#0050A5] text-white' : 'text-slate-700 hover:bg-slate-200'
            }`}
          >
            Dias Corridos
          </button>
          <button
            type="button"
            onClick={() => handleTypeChange('uteis')}
            className={`px-2 py-0.5 transition ${
              deadlineType === 'uteis' ? 'bg-[#0050A5] text-white' : 'text-slate-700 hover:bg-slate-200'
            }`}
          >
            Dias Úteis
          </button>
        </div>
      }
    >
      <div className={`grid gap-1.5 ${compact ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-4'}`}>
        <div>
          <label className="text-[10px] font-bold text-slate-600">Data de Início</label>
          <input
            type="date"
            value={project.startDate || ''}
            onChange={(e) => handleStartChange(e.target.value)}
            className="w-full text-xs border border-slate-300 rounded px-2 py-1"
          />
        </div>
        <div>
          <label className="text-[10px] font-bold text-slate-600">
            Prazo ({deadlineType === 'uteis' ? 'Dias Úteis' : 'Dias Corridos'})
          </label>
          <input
            type="number"
            min="0"
            placeholder="Ex: 60"
            value={deadlineDays}
            onChange={(e) => handleDaysChange(e.target.value)}
            className="w-full text-xs font-black border border-slate-300 rounded px-2 py-1"
          />
        </div>
        <div>
          <label className="text-[10px] font-bold text-slate-600">Data Prevista de Término</label>
          <input
            type="date"
            value={project.dueDate || ''}
            onChange={(e) => updateProject({ dueDate: e.target.value })}
            className="w-full text-xs font-bold text-[#0050A5] border border-slate-300 rounded px-2 py-1 bg-blue-50/50"
          />
        </div>
        <div className="bg-blue-50/80 border border-blue-200 rounded-lg px-2 py-1 flex flex-col justify-center leading-tight">
          <div className="text-[9px] font-bold uppercase text-slate-600">Dias até a data atual</div>
          <div className="text-xs font-black text-[#0050A5]">
            {deadlineType === 'uteis' ? `${elapsedBusiness} dias úteis` : `${elapsedCalendar} dias corridos`}
          </div>
          <div className="text-[9px] font-semibold text-slate-600">
            {deadlineType === 'uteis' ? `${elapsedCalendar} corridos` : `${elapsedBusiness} úteis`} até hoje ({formatDateBR(today)})
          </div>
        </div>
      </div>

      <div className="bg-slate-50 border border-slate-200 rounded-lg p-1.5 space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-bold">
          <span className="text-slate-700">
            Prazo Total: <strong className="text-slate-950">{m.daysTotal} corridos</strong> ({totalBusiness} úteis)
          </span>
          <span className="text-[#0050A5]">Progresso: {m.pctSchedule}%</span>
        </div>
        <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
          <div
            className={`h-full ${m.isOverdue ? 'bg-rose-600' : 'bg-[#007B9E]'}`}
            style={{ width: `${m.pctSchedule}%` }}
          />
        </div>
        {m.isOverdue && (
          <div className="text-[10.5px] font-black text-rose-800 flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5" /> Obra com {m.daysOverdue} dias de atraso!
          </div>
        )}
      </div>
    </CollapsibleBlock>
  );
}

// ============================================================================
// ABA 2: DADOS CADASTRAIS (DADOS ACORDADOS NA VENDA + PRAZO ACORDADO)
// ============================================================================
function TabDadosCadastrais({ project, updateProject }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-2 items-start">
      <CollapsibleBlock title="Dados Acordados na Venda" icon={FileText} className="lg:col-span-2" bodyClassName="p-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          <div>
            <label className="text-[10px] font-bold text-slate-600">Apelido da Obra</label>
            <input
              type="text"
              value={project.nickname || ''}
              onChange={(e) => updateProject({ nickname: e.target.value })}
              className="w-full text-xs border border-slate-300 rounded px-2 py-1 font-bold"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-600">Nome do Cliente</label>
            <input
              type="text"
              value={project.client || ''}
              onChange={(e) => updateProject({ client: e.target.value })}
              className="w-full text-xs border border-slate-300 rounded px-2 py-1"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-600">Endereço</label>
            <input
              type="text"
              value={project.address || ''}
              onChange={(e) => updateProject({ address: e.target.value })}
              className="w-full text-xs border border-slate-300 rounded px-2 py-1"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-600">Bairro / Condomínio</label>
            <input
              type="text"
              value={project.neighborhood || ''}
              onChange={(e) => updateProject({ neighborhood: e.target.value })}
              className="w-full text-xs border border-slate-300 rounded px-2 py-1"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-600">Tipo de Piscina / Estrutura</label>
            <input
              type="text"
              value={project.poolType || ''}
              onChange={(e) => updateProject({ poolType: e.target.value })}
              className="w-full text-xs border border-slate-300 rounded px-2 py-1"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-600">Dimensões / Especificação</label>
            <input
              type="text"
              value={project.dimensions || ''}
              onChange={(e) => updateProject({ dimensions: e.target.value })}
              className="w-full text-xs border border-slate-300 rounded px-2 py-1"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-600">Canal Comercial</label>
            <input
              type="text"
              value={project.channel || ''}
              onChange={(e) => updateProject({ channel: e.target.value })}
              className="w-full text-xs border border-slate-300 rounded px-2 py-1"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-600">Engenheiro / Responsável</label>
            <input
              type="text"
              value={project.manager || ''}
              onChange={(e) => updateProject({ manager: e.target.value })}
              className="w-full text-xs border border-slate-300 rounded px-2 py-1"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-[10px] font-bold text-slate-600">Observações Gerais Acordadas</label>
            <textarea
              rows={2}
              value={project.notes || ''}
              onChange={(e) => updateProject({ notes: e.target.value })}
              className="w-full text-xs border border-slate-300 rounded px-2 py-1"
            />
          </div>
        </div>
      </CollapsibleBlock>

      <PrazoAcordadoCard project={project} updateProject={updateProject} compact />
    </div>
  );
}

// ============================================================================
// ABA 3: VENDAS (VALORES, PRAZO ACORDADO, ADITIVOS, RECEBIMENTOS E ANEXOS)
// ============================================================================
function TabVenda({ project, updateProject, onAttachFile, onPreviewAttachment }) {
  const m = calcProjectMetrics(project);

  const [addDate, setAddDate] = useState(todayISO());
  const [addType, setAddType] = useState('aditivo');
  const [addAmount, setAddAmount] = useState('');
  const [addRef, setAddRef] = useState('');

  const [recDate, setRecDate] = useState(todayISO());
  const [recDesc, setRecDesc] = useState('');
  const [recAmount, setRecAmount] = useState('');

  const handleAddSaleAdditive = (e) => {
    e.preventDefault();
    const val = parseFloat(addAmount);
    if (!val || val <= 0) return;
    const item = {
      id: `sa-${Date.now()}`,
      date: addDate || todayISO(),
      type: addType,
      amount: val,
      reference: addRef.trim() || (addType === 'aditivo' ? 'Aditivo de Venda' : 'Dedução de Venda')
    };
    updateProject({ saleAdditives: [...(project.saleAdditives || []), item] });
    setAddAmount('');
    setAddRef('');
  };

  const handleAddReceipt = (e) => {
    e.preventDefault();
    const val = parseFloat(recAmount);
    if (!val || val <= 0) return;
    const item = {
      id: `rec-${Date.now()}`,
      date: recDate || todayISO(),
      description: recDesc.trim() || 'Recebimento Cliente',
      amount: val
    };
    updateProject({ receipts: [...(project.receipts || []), item] });
    setRecDesc('');
    setRecAmount('');
  };

  return (
    <div className="space-y-2">
      {/* Bloco 1: Valores da Venda & Impostos */}
      <CollapsibleBlock title="Valores da Venda & Impostos" icon={DollarSign} bodyClassName="p-2.5">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          <div>
            <label className="text-[10px] font-bold text-slate-600">Valor Base Contrato (R$)</label>
            <input
              type="number"
              step="0.01"
              value={project.baseSale || 0}
              onChange={(e) => updateProject({ baseSale: parseFloat(e.target.value) || 0 })}
              className="w-full text-xs font-black border border-slate-300 rounded px-2 py-1"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-600">Imposto Estimado (%)</label>
            <input
              type="number"
              step="0.1"
              value={project.taxRate || 0}
              onChange={(e) => updateProject({ taxRate: parseFloat(e.target.value) || 0 })}
              className="w-full text-xs font-bold border border-slate-300 rounded px-2 py-1"
            />
          </div>
          <div className="bg-blue-50 border border-blue-200 rounded px-2 py-1">
            <div className="text-[9.5px] font-bold text-slate-600">Venda Bruta Total</div>
            <div className="text-xs font-black text-[#0050A5]">{formatBRL(m.grossSale)}</div>
          </div>
          <div className="bg-emerald-50 border border-emerald-200 rounded px-2 py-1">
            <div className="text-[9.5px] font-bold text-emerald-800">Recebido ({m.pctReceived.toFixed(0)}%)</div>
            <div className="text-xs font-black text-emerald-900">{formatBRL(m.received)}</div>
          </div>
          <div className="bg-amber-50 border border-amber-300 rounded px-2 py-1">
            <div className="text-[9.5px] font-bold text-amber-900">Saldo a Receber</div>
            <div className="text-xs font-black text-amber-950">{formatBRL(m.balanceToReceive)}</div>
          </div>
        </div>
      </CollapsibleBlock>

      {/* Bloco 2: Prazo Acordado */}
      <PrazoAcordadoCard project={project} updateProject={updateProject} />

      {/* Bloco 3: Aditivos/Deduções e Recebimentos lado a lado */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 items-start">
        {/* Aditivos & Deduções da Venda */}
        <CollapsibleBlock title={`Aditivos & Deduções da Venda (${formatBRL(m.saleAdditives)})`} bodyClassName="p-2.5 space-y-2">
          <form onSubmit={handleAddSaleAdditive} className="grid grid-cols-1 sm:grid-cols-12 gap-1">
            <input type="date" value={addDate} onChange={(e) => setAddDate(e.target.value)} className="sm:col-span-3 text-xs border border-slate-300 rounded px-1.5 py-1" />
            <select value={addType} onChange={(e) => setAddType(e.target.value)} className="sm:col-span-2 text-xs font-bold border border-slate-300 rounded px-1 py-1 bg-white">
              <option value="aditivo">+ Adit.</option>
              <option value="deducao">- Ded.</option>
            </select>
            <input type="number" step="0.01" placeholder="Valor R$" value={addAmount} onChange={(e) => setAddAmount(e.target.value)} className="sm:col-span-3 text-xs font-bold border border-slate-300 rounded px-1.5 py-1" required />
            <input type="text" placeholder="Referência" value={addRef} onChange={(e) => setAddRef(e.target.value)} className="sm:col-span-3 text-xs border border-slate-300 rounded px-1.5 py-1" />
            <button type="submit" className="sm:col-span-1 bg-[#0050A5] hover:bg-[#003f82] text-white text-xs font-black rounded py-1">+</button>
          </form>
          <div className="divide-y divide-slate-200 max-h-40 overflow-y-auto">
            {(project.saleAdditives || []).length === 0 ? (
              <div className="text-[11px] text-slate-500 text-center py-2">Nenhum aditivo ou dedução lançado.</div>
            ) : (
              (project.saleAdditives || []).map((a) => (
                <div key={a.id} className="py-1 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold text-slate-500 mr-1.5">{formatDateBR(a.date)}</span>
                    <span className="font-semibold text-slate-900">{a.reference}</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className={`font-black ${a.type === 'deducao' ? 'text-rose-700' : 'text-emerald-700'}`}>
                      {a.type === 'deducao' ? '-' : '+'} {formatBRL(a.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateProject({ saleAdditives: (project.saleAdditives || []).filter((x) => x.id !== a.id) })}
                      className="text-slate-400 hover:text-rose-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </CollapsibleBlock>

        {/* Recebimentos do Cliente */}
        <CollapsibleBlock title={`Recebimentos do Cliente (${formatBRL(m.received)})`} bodyClassName="p-2.5 space-y-2">
          <form onSubmit={handleAddReceipt} className="grid grid-cols-1 sm:grid-cols-12 gap-1">
            <input type="date" value={recDate} onChange={(e) => setRecDate(e.target.value)} className="sm:col-span-3 text-xs border border-slate-300 rounded px-1.5 py-1" />
            <input type="text" placeholder="Descrição / Parcela" value={recDesc} onChange={(e) => setRecDesc(e.target.value)} className="sm:col-span-5 text-xs border border-slate-300 rounded px-1.5 py-1" />
            <input type="number" step="0.01" placeholder="Valor R$" value={recAmount} onChange={(e) => setRecAmount(e.target.value)} className="sm:col-span-3 text-xs font-bold border border-slate-300 rounded px-1.5 py-1" required />
            <button type="submit" className="sm:col-span-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black rounded py-1">+</button>
          </form>
          <div className="divide-y divide-slate-200 max-h-40 overflow-y-auto">
            {(project.receipts || []).length === 0 ? (
              <div className="text-[11px] text-slate-500 text-center py-2">Nenhum recebimento lançado.</div>
            ) : (
              (project.receipts || []).map((r) => (
                <div key={r.id} className="py-1 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold text-slate-500 mr-1.5">{formatDateBR(r.date)}</span>
                    <span className="font-semibold text-slate-900">{r.description}</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-black text-emerald-800">{formatBRL(r.amount)}</span>
                    <button
                      type="button"
                      onClick={() => updateProject({ receipts: (project.receipts || []).filter((x) => x.id !== r.id) })}
                      className="text-slate-400 hover:text-rose-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </CollapsibleBlock>
      </div>

      {/* Bloco Final: Anexos Acordados (Contrato, Orçamento e Projetos) */}
      <CollapsibleBlock
        title="Anexos Acordados (Contrato, Orçamento e Projetos)"
        icon={Paperclip}
        bodyClassName="p-2.5"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          {[
            { key: 'contract', label: 'Contrato Assinado' },
            { key: 'budget', label: 'Orçamento Aprovado' },
            { key: 'projects', label: 'Projetos (Estrutural / Hidráulico)' }
          ].map((doc) => {
            const fileName = project.attachments?.[doc.key] || '';
            const fileData = project.attachmentFiles?.[doc.key] || null;
            return (
              <div key={doc.key} className="border border-slate-300 rounded-lg p-2 bg-slate-50 space-y-1.5">
                <div className="text-[10.5px] font-black text-slate-800 leading-tight">{doc.label}</div>
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-bold text-[#0050A5] truncate">
                    {fileName || 'Nenhum arquivo anexado'}
                  </span>
                  {fileName && (
                    <button
                      type="button"
                      onClick={() => {
                        const nextFiles = { ...(project.attachmentFiles || {}) };
                        delete nextFiles[doc.key];
                        updateProject({
                          attachments: { ...(project.attachments || {}), [doc.key]: '' },
                          attachmentFiles: nextFiles
                        });
                      }}
                      className="text-slate-500 hover:text-rose-700 shrink-0"
                      title="Remover anexo"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {fileName && (
                    <button
                      type="button"
                      onClick={() =>
                        onPreviewAttachment({
                          label: doc.label,
                          field: doc.key,
                          name: fileName,
                          fileData
                        })
                      }
                      className="inline-flex items-center gap-1 text-[10.5px] font-black text-white bg-[#0050A5] hover:bg-[#003f82] rounded px-2 py-1"
                    >
                      <Eye className="w-3 h-3" /> Visualizar
                    </button>
                  )}
                  <label className="inline-flex items-center gap-1 text-[10.5px] font-bold text-slate-700 bg-white border border-slate-300 rounded px-2 py-1 cursor-pointer hover:border-[#0050A5]">
                    <Paperclip className="w-3 h-3" /> {fileName ? 'Trocar' : 'Anexar'}
                    <input
                      type="file"
                      accept="image/*,.pdf,.dwg,.dxf,.doc,.docx,.xls,.xlsx"
                      className="hidden"
                      onChange={(e) => onAttachFile(doc.key, e)}
                    />
                  </label>
                </div>
              </div>
            );
          })}
        </div>
      </CollapsibleBlock>
    </div>
  );
}

// ============================================================================
// ABA 4: MÃO DE OBRA (GRUPOS CONFIGURÁVEIS, EMPREITEIRO, DATAS E ADITIVOS)
// ============================================================================
function TabMaoDeObra({ project, updateProject, allContractorNames, onOpenGestaoMdo }) {
  const groups = getProjectLaborGroups(project);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupContractor, setNewGroupContractor] = useState('');
  const [newGroupStart, setNewGroupStart] = useState('');
  const [newGroupEnd, setNewGroupEnd] = useState('');
  const [confirmDeleteGroup, setConfirmDeleteGroup] = useState(null);

  const handleAddGroup = (e) => {
    e.preventDefault();
    const clean = newGroupName.trim();
    if (!clean || groups.includes(clean)) return;
    updateProject({
      laborGroups: [...groups, clean],
      laborBudgets: { ...(project.laborBudgets || {}), [clean]: 0 },
      laborContractors: {
        ...(project.laborContractors || {}),
        ...(newGroupContractor.trim() ? { [clean]: newGroupContractor.trim() } : {})
      },
      laborDates: {
        ...(project.laborDates || {}),
        ...(newGroupStart || newGroupEnd ? { [clean]: { start: newGroupStart, end: newGroupEnd } } : {})
      }
    });
    setNewGroupName('');
    setNewGroupContractor('');
    setNewGroupStart('');
    setNewGroupEnd('');
  };

  const handleDeleteGroup = (group) => {
    const nextGroups = groups.filter((g) => g !== group);
    const nextBudgets = { ...(project.laborBudgets || {}) };
    delete nextBudgets[group];
    updateProject({
      laborGroups: nextGroups,
      laborBudgets: nextBudgets
    });
    setConfirmDeleteGroup(null);
  };

  const updateGroupDate = (group, field, val) => {
    updateProject({
      laborDates: {
        ...(project.laborDates || {}),
        [group]: {
          ...(project.laborDates?.[group] || {}),
          [field]: val
        }
      }
    });
  };

  return (
    <div className="space-y-2.5">
      {/* Cabeçalho e Atalho para Gestão de Mão de Obra */}
      <CollapsibleBlock
        title={`Grupos de Mão de Obra (${groups.length}) — Novo Grupo`}
        icon={Wrench}
        bodyClassName="p-2.5 space-y-2"
        rightContent={
          <button
            type="button"
            onClick={onOpenGestaoMdo}
            className="text-[10.5px] font-black bg-[#0050A5] hover:bg-[#003f82] text-white px-2.5 py-1 rounded-lg flex items-center gap-1"
          >
            <Wallet className="w-3 h-3" /> Conta-Corrente
          </button>
        }
      >
        <div className="text-[10.5px] text-slate-600">
          Configure os grupos, empreiteiros, datas de início/fim e orçamentos desta obra.
        </div>
        <form onSubmit={handleAddGroup} className="grid grid-cols-1 sm:grid-cols-12 gap-1.5">
          <input
            type="text"
            placeholder="Novo grupo (ex: Escavação, Automação)"
            value={newGroupName}
            onChange={(e) => setNewGroupName(e.target.value)}
            className="sm:col-span-3 text-xs border border-slate-300 rounded px-2 py-1 font-bold"
            required
          />
          <input
            type="text"
            list="lazertec-empreiteiros-list"
            placeholder="Nome do empreiteiro"
            value={newGroupContractor}
            onChange={(e) => setNewGroupContractor(e.target.value)}
            className="sm:col-span-3 text-xs border border-slate-300 rounded px-2 py-1"
          />
          <input
            type="date"
            title="Data Início"
            value={newGroupStart}
            onChange={(e) => setNewGroupStart(e.target.value)}
            className="sm:col-span-2 text-xs border border-slate-300 rounded px-1.5 py-1"
          />
          <input
            type="date"
            title="Data Fim"
            value={newGroupEnd}
            onChange={(e) => setNewGroupEnd(e.target.value)}
            className="sm:col-span-2 text-xs border border-slate-300 rounded px-1.5 py-1"
          />
          <button type="submit" className="sm:col-span-2 bg-[#007B9E] hover:bg-[#006482] text-white text-xs font-black rounded py-1">
            + Novo Grupo
          </button>
        </form>
      </CollapsibleBlock>

      {/* Cards dos Grupos */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 items-start">
        {groups.map((group) => {
          const b = calcContractorBudget(project, group);
          const contractorName = project.laborContractors?.[group] || '';
          const groupStart = project.laborDates?.[group]?.start || '';
          const groupEnd = project.laborDates?.[group]?.end || '';
          const durationDays = groupStart && groupEnd ? countCalendarDaysBetween(groupStart, groupEnd) : null;
          const isConfirming = confirmDeleteGroup === group;
          const groupPayments = (project.laborPayments || []).filter((lp) => lp.group === group);

          return (
            <CollapsibleBlock
              key={group}
              title={`${group}${contractorName ? ` • ${contractorName}` : ''}`}
              bodyClassName="p-2.5 space-y-2"
              rightContent={
                <span className="text-[10px] font-black text-emerald-800 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                  Saldo {formatCompactBRL(b.balance)}
                </span>
              }
            >
              <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-1.5">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-1">
                    <User className="w-3 h-3 text-[#007B9E] shrink-0" />
                    <input
                      type="text"
                      list="lazertec-empreiteiros-list"
                      placeholder="Cadastrar nome do empreiteiro..."
                      value={contractorName}
                      onChange={(e) =>
                        updateProject({
                          laborContractors: {
                            ...(project.laborContractors || {}),
                            [group]: e.target.value
                          }
                        })
                      }
                      className="w-full max-w-[220px] text-[11px] font-bold text-[#0050A5] bg-blue-50/70 border border-blue-200 rounded px-1.5 py-0.5"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-1 pt-0.5">
                    <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded px-1.5 py-0.5">
                      <Calendar className="w-3 h-3 text-slate-500 shrink-0" />
                      <span className="text-[9px] font-bold text-slate-600">Início:</span>
                      <input
                        type="date"
                        value={groupStart}
                        onChange={(e) => updateGroupDate(group, 'start', e.target.value)}
                        className="text-[10px] font-semibold text-slate-800 bg-transparent focus:outline-none"
                      />
                    </div>
                    <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded px-1.5 py-0.5">
                      <span className="text-[9px] font-bold text-slate-600">Fim:</span>
                      <input
                        type="date"
                        value={groupEnd}
                        onChange={(e) => updateGroupDate(group, 'end', e.target.value)}
                        className="text-[10px] font-semibold text-slate-800 bg-transparent focus:outline-none"
                      />
                    </div>
                    {durationDays !== null && (
                      <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-blue-50 text-[#0050A5] border border-blue-200">
                        {durationDays}d
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-right shrink-0 space-y-1">
                  <div className="flex items-center justify-end gap-1">
                    <span className="text-[9px] font-bold text-slate-500">Orç. R$</span>
                    <input
                      type="number"
                      step="0.01"
                      value={project.laborBudgets?.[group] || 0}
                      onChange={(e) =>
                        updateProject({
                          laborBudgets: {
                            ...(project.laborBudgets || {}),
                            [group]: parseFloat(e.target.value) || 0
                          }
                        })
                      }
                      className="w-24 text-right text-xs font-black border border-slate-300 rounded px-1.5 py-0.5"
                    />
                  </div>
                  {!isConfirming ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteGroup(group)}
                      className="text-[10px] font-bold text-rose-700 hover:underline inline-flex items-center gap-0.5"
                    >
                      <Trash2 className="w-3 h-3" /> Excluir grupo
                    </button>
                  ) : (
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => handleDeleteGroup(group)}
                        className="text-[10px] font-black bg-rose-600 text-white px-1.5 py-0.5 rounded"
                      >
                        Confirmar
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteGroup(null)}
                        className="text-[10px] font-bold bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded"
                      >
                        Não
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-4 gap-1 text-center text-[10px] bg-slate-50 border border-slate-200 rounded p-1.5 leading-tight">
                <div>
                  <div className="text-slate-500 font-bold">Aditivos</div>
                  <div className="font-black text-[#0050A5]">{formatCompactBRL(b.additives)}</div>
                </div>
                <div>
                  <div className="text-slate-500 font-bold">Total Orç.</div>
                  <div className="font-black text-slate-900">{formatCompactBRL(b.totalBudget)}</div>
                </div>
                <div>
                  <div className="text-slate-500 font-bold">Pago</div>
                  <div className="font-black text-emerald-800">{formatCompactBRL(b.paid)}</div>
                </div>
                <div>
                  <div className="text-slate-500 font-bold">Saldo</div>
                  <div className="font-black text-amber-800">{formatCompactBRL(b.balance)}</div>
                </div>
              </div>

              <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-600" style={{ width: `${b.pct}%` }} />
              </div>

              {groupPayments.length > 0 && (
                <div className="space-y-0.5 pt-1 border-t border-slate-100">
                  <div className="text-[9.5px] font-bold text-slate-500 uppercase">Pagamentos registrados</div>
                  {groupPayments.map((lp) => (
                    <div key={lp.id} className="flex justify-between text-[10.5px]">
                      <span className="text-slate-700 truncate">
                        {formatDateBR(lp.date)} • {lp.description}
                      </span>
                      <span className="font-black text-slate-900 shrink-0">{formatBRL(lp.amount)}</span>
                    </div>
                  ))}
                </div>
              )}
            </CollapsibleBlock>
          );
        })}
      </div>

      <datalist id="lazertec-empreiteiros-list">
        {allContractorNames.map((n) => <option key={n} value={n} />)}
      </datalist>
    </div>
  );
}

// ============================================================================
// ABA 5 E 6: MATERIAIS & EQUIPAMENTOS (STATUS PADRONIZADOS)
// ============================================================================
function TabSupplyItems({ project, updateProject, field, title }) {
  const items = project[field] || [];
  const [date, setDate] = useState(todayISO());
  const [itemName, setItemName] = useState('');
  const [supplier, setSupplier] = useState('');
  const [status, setStatus] = useState(ITEM_STATUSES[0]);
  const [total, setTotal] = useState('');

  const handleAdd = (e) => {
    e.preventDefault();
    if (!itemName.trim()) return;
    const newItem = {
      id: `${field}-${Date.now()}`,
      date: date || todayISO(),
      item: itemName.trim(),
      supplier: supplier.trim(),
      status,
      total: parseFloat(total) || 0
    };
    updateProject({ [field]: [newItem, ...items] });
    setItemName('');
    setSupplier('');
    setTotal('');
  };

  const updateItemStatus = (id, nextStatus) => {
    updateProject({
      [field]: items.map((i) => (i.id === id ? { ...i, status: nextStatus } : i))
    });
  };

  const totalActual = items.filter((i) => i.status !== 'A Comprar').reduce((s, i) => s + (Number(i.total) || 0), 0);
  const totalForecast = items.filter((i) => i.status === 'A Comprar').reduce((s, i) => s + (Number(i.total) || 0), 0);

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-3 gap-1.5">
        <div className="bg-white border border-slate-300 rounded-lg p-2">
          <div className="text-[10px] font-bold text-slate-600">Comprado / Entregue</div>
          <div className="text-sm font-black text-[#0050A5]">{formatBRL(totalActual)}</div>
        </div>
        <div className="bg-amber-50 border border-amber-300 rounded-lg p-2">
          <div className="text-[10px] font-bold text-amber-900">Previsão (A Comprar)</div>
          <div className="text-sm font-black text-amber-950">{formatBRL(totalForecast)}</div>
        </div>
        <div className="bg-white border border-slate-300 rounded-lg p-2">
          <div className="text-[10px] font-bold text-slate-600">Total {title}</div>
          <div className="text-sm font-black text-slate-950">{formatBRL(totalActual + totalForecast)}</div>
        </div>
      </div>

      <form onSubmit={handleAdd} className="bg-white border border-slate-300 rounded-lg p-2 grid grid-cols-1 sm:grid-cols-12 gap-1.5 shadow-xs">
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="sm:col-span-2 text-xs border border-slate-300 rounded px-2 py-1" />
        <input type="text" placeholder={`Descrição do ${title.toLowerCase()}...`} value={itemName} onChange={(e) => setItemName(e.target.value)} className="sm:col-span-3 text-xs border border-slate-300 rounded px-2 py-1" required />
        <input type="text" placeholder="Fornecedor" value={supplier} onChange={(e) => setSupplier(e.target.value)} className="sm:col-span-2 text-xs border border-slate-300 rounded px-2 py-1" />
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="sm:col-span-2 text-xs border border-slate-300 rounded px-2 py-1 bg-white font-bold">
          {ITEM_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <input type="number" step="0.01" placeholder="Total R$" value={total} onChange={(e) => setTotal(e.target.value)} className="sm:col-span-2 text-xs border border-slate-300 rounded px-2 py-1 font-bold" />
        <button type="submit" className="sm:col-span-1 bg-[#0050A5] hover:bg-[#003f82] text-white rounded text-xs font-black py-1">
          + Add
        </button>
      </form>

      <div className="bg-white border border-slate-300 rounded-lg overflow-x-auto shadow-xs">
        <table className="w-full text-xs leading-tight">
          <thead className="bg-slate-100 text-[10px] uppercase text-slate-700 border-b border-slate-300">
            <tr>
              <th className="text-left px-2 py-1.5">Data</th>
              <th className="text-left px-2 py-1.5">Item</th>
              <th className="text-left px-2 py-1.5">Fornecedor</th>
              <th className="text-left px-2 py-1.5">Status</th>
              <th className="text-right px-2 py-1.5">Valor</th>
              <th className="w-7"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {items.length === 0 ? (
              <tr><td colSpan={6} className="text-center py-4 text-slate-500">Nenhum registro lançado.</td></tr>
            ) : (
              items.map((item) => (
                <tr key={item.id} className="hover:bg-blue-50/40">
                  <td className="px-2 py-1 whitespace-nowrap text-slate-600">{formatDateBR(item.date)}</td>
                  <td className="px-2 py-1 font-bold text-slate-900">{item.item}</td>
                  <td className="px-2 py-1 text-slate-700">{item.supplier || '—'}</td>
                  <td className="px-2 py-1">
                    <select
                      value={item.status}
                      onChange={(e) => updateItemStatus(item.id, e.target.value)}
                      className="text-[11px] font-bold border border-slate-300 rounded px-1.5 py-0.5 bg-white text-slate-900"
                    >
                      {ITEM_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  <td className="px-2 py-1 text-right font-black text-slate-950 whitespace-nowrap">{formatBRL(item.total)}</td>
                  <td className="px-1.5 py-1 text-center">
                    <button
                      type="button"
                      onClick={() => updateProject({ [field]: items.filter((x) => x.id !== item.id) })}
                      className="text-slate-500 hover:text-rose-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ============================================================================
// AUXILIARES DE IA (TRANSCRIÇÃO DE ÁUDIO) E GERAÇÃO DE PDF PARA COTAÇÃO
// ============================================================================
function parseMaterialsLocally(rawText) {
  if (!rawText || !rawText.trim()) return [];

  const numberWords = {
    um: '1', uma: '1', dois: '2', duas: '2', tres: '3', três: '3',
    quatro: '4', cinco: '5', seis: '6', sete: '7', oito: '8', nove: '9',
    dez: '10', onze: '11', doze: '12', treze: '13', quatorze: '14',
    quinze: '15', vinte: '20', trinta: '30', quarenta: '40', cinquenta: '50',
    sessenta: '60', setenta: '70', oitenta: '80', noventa: '90', cem: '100',
    meio: '0,5', meia: '0,5'
  };

  let normalized = rawText
    .replace(/\r?\n/g, ', ')
    .replace(/[;•]/g, ', ')
    .replace(/\b(preciso de|manda|mandar|pedir|solicito|favor enviar|enviar|quero|trazer|coloca|mais)\b/gi, ', ');

  Object.entries(numberWords).forEach(([word, digit]) => {
    const rx = new RegExp(`\\b${word}\\b(?=\\s+(?:sacos?|metros?|m3|m2|m³|m²|barras?|caixas?|latas?|gal[aã]o|gal[oõ]es|baldes?|rolos?|tubos?|varas?|quilos?|kg|toneladas?|milheiros?|unidades?|un|pacotes?|pe[çc]as?|litros?|chapas?|folhas?|caminh[oõ]es|ca[çc]ambas?|de\\s))`, 'gi');
    normalized = normalized.replace(rx, digit);
  });

  // Quebra " e 15 barras" ou " e 2 caixas" em novos itens
  normalized = normalized.replace(/\s+e\s+(?=\d)/gi, ', ');

  const chunks = normalized
    .split(/,|\.+(?=\s|$)/)
    .map((c) => c.trim())
    .filter((c) => c.length > 1);

  const unitMap = {
    saco: 'sacos', sacos: 'sacos',
    metro: 'm', metros: 'm', m: 'm',
    m2: 'm²', 'm²': 'm²', 'metro quadrado': 'm²', 'metros quadrados': 'm²',
    m3: 'm³', 'm³': 'm³', 'metro cúbico': 'm³', 'metros cúbicos': 'm³', 'metro cubico': 'm³', 'metros cubicos': 'm³',
    barra: 'barras', barras: 'barras',
    caixa: 'caixas', caixas: 'caixas', cx: 'caixas',
    lata: 'latas', latas: 'latas',
    galao: 'galões', galão: 'galões', galoes: 'galões', galões: 'galões',
    balde: 'baldes', baldes: 'baldes',
    rolo: 'rolos', rolos: 'rolos',
    tubo: 'tubos', tubos: 'tubos',
    vara: 'varas', varas: 'varas',
    quilo: 'kg', quilos: 'kg', kg: 'kg',
    tonelada: 't', toneladas: 't',
    milheiro: 'milheiros', milheiros: 'milheiros',
    unidade: 'un', unidades: 'un', un: 'un', und: 'un',
    pacote: 'pacotes', pacotes: 'pacotes', pct: 'pacotes',
    peca: 'pç', peça: 'pç', pecas: 'pç', peças: 'pç',
    litro: 'L', litros: 'L', l: 'L',
    chapa: 'chapas', chapas: 'chapas',
    folha: 'folhas', folhas: 'folhas',
    caminhao: 'caminhão', caminhão: 'caminhão',
    cacamba: 'caçamba', caçamba: 'caçamba'
  };

  const unitPattern = Object.keys(unitMap)
    .sort((a, b) => b.length - a.length)
    .map((u) => u.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('|');

  const rxFull = new RegExp(`^(\\d+(?:[.,]\\d+)?)\\s*(${unitPattern})\\b\\s*(?:de\\s+|da\\s+|do\\s+)?(.+)$`, 'i');
  const rxQtyOnly = /^(\d+(?:[.,]\d+)?)\s+(?:de\s+)?(.+)$/i;

  const parsed = [];
  chunks.forEach((chunk, idx) => {
    const cleanChunk = chunk.replace(/^(e|com|para|pra)\s+/i, '').trim();
    if (!cleanChunk) return;

    let quantity = '1';
    let unit = 'un';
    let item = cleanChunk;

    const mFull = cleanChunk.match(rxFull);
    if (mFull) {
      quantity = mFull[1];
      unit = unitMap[mFull[2].toLowerCase()] || mFull[2].toLowerCase();
      item = mFull[3].trim();
    } else {
      const mQty = cleanChunk.match(rxQtyOnly);
      if (mQty) {
        quantity = mQty[1];
        item = mQty[2].trim();
      }
    }

    if (item && item.length >= 2) {
      const capitalized = item.charAt(0).toUpperCase() + item.slice(1);
      parsed.push({
        id: `req-it-${Date.now()}-${idx}`,
        quantity,
        unit,
        item: capitalized,
        notes: ''
      });
    }
  });

  return parsed;
}

async function blobToBase64Data(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

async function fetchGeminiWithBackoff(url, payload, retries = 3) {
  let delay = 1000;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) return res.json();
    if (attempt < retries && (res.status === 429 || res.status >= 500)) {
      await new Promise((r) => setTimeout(r, delay));
      delay *= 2;
      continue;
    }
    const errText = await res.text();
    throw new Error(`Erro ${res.status}: ${errText.slice(0, 140)}`);
  }
  throw new Error('Não foi possível processar a solicitação.');
}

async function transcribeAndExtractMaterials({ audioBase64, audioMimeType, manualText, customApiKey }) {
  const apiKey = (customApiKey || DEFAULT_GEMINI_API_KEY || '').trim();
  const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`;

  const systemPrompt =
    'Você é um assistente técnico de suprimentos da Lazertec Piscinas (construção de piscinas em concreto armado). ' +
    'Receba um áudio ou texto de um pedreiro/mestre de obras pedindo materiais, transcreva fielmente em português do Brasil ' +
    'e estruture cada material solicitado em uma tabela clara para envio de orçamento a fornecedores. ' +
    'Normalize unidades comuns de obra (sacos, m³, m², barras, un, kg, rolos, latas, galões, caixas, metros).';

  const parts = [];
  if (audioBase64) {
    parts.push({
      text: 'Transcreva o áudio abaixo do pedreiro e extraia todos os materiais solicitados em formato de tabela para cotação.'
    });
    parts.push({
      inlineData: {
        mimeType: audioMimeType || 'audio/webm',
        data: audioBase64
      }
    });
  } else {
    parts.push({
      text: `Extraia todos os materiais solicitados do texto abaixo em formato de tabela para cotação:\n\n${manualText}`
    });
  }

  const payload = {
    contents: [{ role: 'user', parts }],
    systemInstruction: { parts: [{ text: systemPrompt }] },
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'OBJECT',
        properties: {
          transcription: { type: 'STRING' },
          requester: { type: 'STRING' },
          urgency: { type: 'STRING' },
          notes: { type: 'STRING' },
          items: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                quantity: { type: 'STRING' },
                unit: { type: 'STRING' },
                item: { type: 'STRING' },
                notes: { type: 'STRING' }
              },
              propertyOrdering: ['quantity', 'unit', 'item', 'notes']
            }
          }
        },
        propertyOrdering: ['transcription', 'requester', 'urgency', 'notes', 'items']
      }
    }
  };

  const result = await fetchGeminiWithBackoff(apiUrl, payload);
  const rawJson = result?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawJson) throw new Error('Resposta vazia da IA.');
  const parsed = JSON.parse(rawJson);
  return {
    transcription: parsed.transcription || manualText || '',
    requester: parsed.requester || '',
    urgency: parsed.urgency || 'Normal',
    notes: parsed.notes || '',
    items: Array.isArray(parsed.items)
      ? parsed.items.map((it, idx) => ({
          id: `req-it-${Date.now()}-${idx}`,
          quantity: String(it.quantity || '1'),
          unit: String(it.unit || 'un'),
          item: String(it.item || '').trim(),
          notes: String(it.notes || '').trim()
        })).filter((it) => it.item)
      : []
  };
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function openMaterialRequestPdf(project, reqData) {
  const rowsHtml = (reqData.items || [])
    .map(
      (it, idx) => `
      <tr>
        <td style="text-align:center;color:#475569;">${idx + 1}</td>
        <td style="text-align:center;font-weight:700;">${escapeHtml(it.quantity)}</td>
        <td style="text-align:center;">${escapeHtml(it.unit)}</td>
        <td style="font-weight:700;color:#0f172a;">${escapeHtml(it.item)}</td>
        <td style="color:#475569;">${escapeHtml(it.notes || '—')}</td>
        <td style="text-align:right;color:#94a3b8;">R$</td>
        <td style="text-align:right;color:#94a3b8;">R$</td>
      </tr>`
    )
    .join('');

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>Solicitação de Orçamento - ${escapeHtml(project.nickname)}</title>
  <style>
    @page { size: A4; margin: 14mm; }
    * { box-sizing: border-box; font-family: 'Segoe UI', Arial, sans-serif; }
    body { margin: 0; color: #0f172a; background: #fff; font-size: 12px; line-height: 1.35; }
    .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #0050A5; padding-bottom: 10px; margin-bottom: 12px; }
    .brand { font-size: 22px; font-weight: 900; letter-spacing: -0.5px; color: #041028; }
    .brand span { color: #00A2C9; }
    .subbrand { font-size: 10px; color: #475569; margin-top: 2px; }
    .doc-badge { text-align: right; }
    .doc-badge .title { font-size: 14px; font-weight: 900; color: #0050A5; text-transform: uppercase; }
    .doc-badge .meta { font-size: 11px; color: #334155; }
    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px; margin-bottom: 14px; }
    .info-item { font-size: 11px; }
    .info-item strong { color: #041028; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
    th { background: #041028; color: #fff; font-size: 10.5px; text-transform: uppercase; padding: 7px 6px; border: 1px solid #041028; text-align: left; }
    td { padding: 7px 6px; border: 1px solid #cbd5e1; font-size: 11.5px; vertical-align: top; }
    tr:nth-child(even) td { background: #f8fafc; }
    .notes-box { border: 1px solid #cbd5e1; border-radius: 6px; padding: 9px; background: #fffbeb; margin-bottom: 14px; font-size: 11px; }
    .supplier-box { border: 1px dashed #64748b; border-radius: 6px; padding: 10px; font-size: 11px; display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px; }
    .footer { margin-top: 16px; border-top: 1px solid #e2e8f0; padding-top: 8px; font-size: 10px; color: #64748b; display: flex; justify-content: space-between; }
    .no-print { text-align: right; margin-bottom: 10px; }
    .btn-print { background: #0050A5; color: #fff; border: none; padding: 8px 16px; border-radius: 6px; font-weight: 700; cursor: pointer; font-size: 12px; }
    @media print { .no-print { display: none; } }
  </style>
</head>
<body>
  <div class="no-print">
    <button class="btn-print" onclick="window.print()">Salvar como PDF / Imprimir</button>
  </div>
  <div class="header">
    <div>
      <div class="brand">LAZER<span>TEC</span> PISCINAS</div>
      <div class="subbrand">Rua Guaçuí, 45 • Mooca, São Paulo - SP • WhatsApp: (11) 91063-0741</div>
    </div>
    <div class="doc-badge">
      <div class="title">Solicitação de Orçamento</div>
      <div class="meta">Data: <strong>${escapeHtml(formatDateBR(reqData.date))}</strong> • Urgência: <strong>${escapeHtml(reqData.urgency || 'Normal')}</strong></div>
    </div>
  </div>

  <div class="info-grid">
    <div class="info-item"><strong>Obra:</strong> ${escapeHtml(project.nickname)}</div>
    <div class="info-item"><strong>Solicitante:</strong> ${escapeHtml(reqData.requester || 'Equipe de Obra')}</div>
    <div class="info-item"><strong>Local de Entrega:</strong> ${escapeHtml(reqData.deliveryAddress || [project.address, project.neighborhood].filter(Boolean).join(' - ') || 'A combinar')}</div>
    <div class="info-item"><strong>Responsável Técnico:</strong> ${escapeHtml(project.manager || 'Lazertec Piscinas')}</div>
  </div>

  <table>
    <thead>
      <tr>
        <th style="width:32px;text-align:center;">#</th>
        <th style="width:55px;text-align:center;">Qtd</th>
        <th style="width:65px;text-align:center;">Unid.</th>
        <th>Descrição do Material / Especificação</th>
        <th style="width:160px;">Observações</th>
        <th style="width:82px;text-align:right;">Vlr. Unit.</th>
        <th style="width:88px;text-align:right;">Vlr. Total</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml || '<tr><td colspan="7" style="text-align:center;color:#64748b;">Nenhum item listado.</td></tr>'}
    </tbody>
  </table>

  ${reqData.notes ? `<div class="notes-box"><strong>Observações Gerais do Pedido:</strong> ${escapeHtml(reqData.notes)}</div>` : ''}

  <div class="supplier-box">
    <div><strong>Fornecedor:</strong><br /><br />___________________________</div>
    <div><strong>Prazo de Entrega:</strong><br /><br />___________________________</div>
    <div><strong>Cond. Pagamento / Frete:</strong><br /><br />___________________________</div>
  </div>

  <div class="footer">
    <span>Lazertec Piscinas — 20 anos oferecendo lazer e tecnologia com qualidade</span>
    <span>Enviar cotação para (11) 91063-0741</span>
  </div>
  <script>window.onload = function(){ setTimeout(function(){ window.print(); }, 250); };</script>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=900,height=700');
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
    return true;
  }
  return false;
}

// ============================================================================
// ABA EXTRA: SOLICITAÇÃO DE MATERIAL (ÁUDIO -> TRANSCRIÇÃO -> TABELA -> PDF)
// ============================================================================
function TabSolicitacaoMaterial({ project, updateProject, activeUser }) {
  const savedRequests = project.materialRequests || [];
  const defaultAddress = [project.address, project.neighborhood].filter(Boolean).join(' - ');

  // Estado do pedido em edição
  const [editingId, setEditingId] = useState(null);
  const [reqDate, setReqDate] = useState(todayISO());
  const [requester, setRequester] = useState('');
  const [urgency, setUrgency] = useState('Normal');
  const [deliveryAddress, setDeliveryAddress] = useState(defaultAddress);
  const [transcription, setTranscription] = useState('');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState([]);

  // Estado de ditado ao vivo (Web Speech API - funciona grátis no celular sem chave)
  const [isDictating, setIsDictating] = useState(false);
  const [interimSpeech, setInterimSpeech] = useState('');
  const speechRecRef = React.useRef(null);
  const latestTranscriptRef = React.useRef('');
  const interimTranscriptRef = React.useRef('');
  const dictationActiveRef = React.useRef(false);
  const sessionBaseRef = React.useRef('');
  const extractedOnStopRef = React.useRef(false);
  const textareaRef = React.useRef(null);

  // Estado de gravação/áudio (MediaRecorder / Upload WhatsApp)
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [audioUrl, setAudioUrl] = useState('');
  const [audioBlob, setAudioBlob] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Chave opcional do Gemini para transcrever arquivos .ogg/.mp3 quando publicado na Vercel
  const [showAiKeyBox, setShowAiKeyBox] = useState(false);
  const [geminiApiKey, setGeminiApiKey] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.GEMINI_KEY) || DEFAULT_GEMINI_API_KEY || '';
    } catch {
      return DEFAULT_GEMINI_API_KEY || '';
    }
  });

  const mediaRecorderRef = React.useRef(null);
  const chunksRef = React.useRef([]);
  const timerRef = React.useRef(null);

  // Novo item manual
  const [newQty, setNewQty] = useState('1');
  const [newUnit, setNewUnit] = useState('un');
  const [newItemName, setNewItemName] = useState('');
  const [newItemNote, setNewItemNote] = useState('');

  useEffect(() => {
    latestTranscriptRef.current = transcription;
  }, [transcription]);

  useEffect(() => {
    return () => {
      dictationActiveRef.current = false;
      if (timerRef.current) clearInterval(timerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      if (speechRecRef.current) {
        try {
          speechRecRef.current.abort();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const handleSaveGeminiKey = (val) => {
    setGeminiApiKey(val);
    try {
      localStorage.setItem(STORAGE_KEYS.GEMINI_KEY, val.trim());
    } catch {
      // ignore
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setReqDate(todayISO());
    setRequester('');
    setUrgency('Normal');
    setDeliveryAddress(defaultAddress);
    setTranscription('');
    setInterimSpeech('');
    setNotes('');
    setItems([]);
    setAudioUrl('');
    setAudioBlob(null);
    setStatusMsg('');
    setErrorMsg('');
  };

  const extractTableFromTextWithFallback = async (textToParse) => {
    const clean = String(textToParse || '').trim();
    if (!clean) return;
    setIsProcessing(true);
    setErrorMsg('');
    const activeKey = (geminiApiKey || DEFAULT_GEMINI_API_KEY || '').trim();

    if (!activeKey) {
      // Sem chave IA configurada: usa o conversor inteligente local instantaneamente
      const localItems = parseMaterialsLocally(clean);
      if (localItems.length > 0) {
        setItems((prev) => [...prev, ...localItems]);
        setStatusMsg(`${localItems.length} item(ns) identificado(s) e lançado(s) na tabela!`);
      } else {
        setErrorMsg('Não foram identificados itens automaticamente no texto. Separe os materiais por vírgula (ex: "20 sacos de cimento, 3 metros de areia") ou adicione manualmente na tabela.');
        setStatusMsg('');
      }
      setIsProcessing(false);
      return;
    }

    setStatusMsg('Organizando pedido em tabela de materiais com IA...');
    try {
      const extracted = await transcribeAndExtractMaterials({
        manualText: clean,
        customApiKey: activeKey
      });
      if (extracted.requester && !requester) setRequester(extracted.requester);
      if (extracted.urgency) setUrgency(extracted.urgency);
      if (extracted.notes && !notes) setNotes(extracted.notes);
      if (extracted.items.length > 0) {
        setItems((prev) => [...prev, ...extracted.items]);
        setStatusMsg(`${extracted.items.length} item(ns) extraído(s) com IA para a tabela!`);
      } else {
        const localItems = parseMaterialsLocally(clean);
        setItems((prev) => [...prev, ...localItems]);
        setStatusMsg(`${localItems.length} item(ns) organizado(s) na tabela.`);
      }
    } catch {
      const localItems = parseMaterialsLocally(clean);
      if (localItems.length > 0) {
        setItems((prev) => [...prev, ...localItems]);
        setStatusMsg(`${localItems.length} item(ns) identificado(s) e lançado(s) na tabela!`);
      } else {
        setErrorMsg('Não foram identificados itens automaticamente no texto. Separe os materiais por vírgula ou adicione manualmente na tabela.');
        setStatusMsg('');
      }
    } finally {
      setIsProcessing(false);
    }
  };

  // MODO 1: Ditado ao Vivo pelo Microfone (Web Speech API otimizado para Android e iPhone)
  const startSpeechSession = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) return false;

    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
    const recognition = new SpeechRec();
    recognition.lang = 'pt-BR';
    // No celular, continuous=false evita travamento/duplicação no Chrome Android; reiniciamos no onend
    recognition.continuous = !isMobile;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    sessionBaseRef.current = latestTranscriptRef.current.trim();
    interimTranscriptRef.current = '';

    recognition.onstart = () => {
      setIsDictating(true);
      setErrorMsg('');
      setStatusMsg('Ouvindo... Fale os materiais (ex: "20 sacos de cimento, 3 metros de areia") e toque em Parar.');
    };

    recognition.onresult = (event) => {
      let utteranceFinal = '';
      let utteranceInterim = '';
      for (let i = 0; i < event.results.length; i++) {
        const piece = (event.results[i][0]?.transcript || '').trim();
        if (!piece) continue;
        if (event.results[i].isFinal) {
          utteranceFinal = utteranceFinal ? `${utteranceFinal} ${piece}` : piece;
        } else {
          utteranceInterim = utteranceInterim ? `${utteranceInterim} ${piece}` : piece;
        }
      }

      interimTranscriptRef.current = utteranceInterim;
      setInterimSpeech(utteranceInterim);

      if (utteranceFinal) {
        const combined = sessionBaseRef.current
          ? `${sessionBaseRef.current}, ${utteranceFinal}`
          : utteranceFinal;
        latestTranscriptRef.current = combined;
        setTranscription(combined);
      }
    };

    recognition.onerror = (event) => {
      if (event.error === 'no-speech' || event.error === 'aborted') {
        return;
      }
      dictationActiveRef.current = false;
      setIsDictating(false);
      setInterimSpeech('');
      interimTranscriptRef.current = '';
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setErrorMsg(
          'Permissão de microfone bloqueada pelo navegador. Libere o microfone nas configurações do site, ou toque no campo de texto abaixo e use o microfone do próprio teclado do celular.'
        );
      } else if (event.error === 'network') {
        setErrorMsg('Sem conexão para o reconhecimento de voz. Verifique a internet ou use o microfone do teclado no campo de texto.');
      } else {
        setErrorMsg(`Reconhecimento de voz indisponível neste navegador (${event.error}). Dica: toque no campo de texto abaixo e use o microfone do teclado do celular, ou use "Gravar Áudio".`);
      }
    };

    recognition.onend = () => {
      // Garante que nenhuma palavra falada por último seja perdida
      const leftover = interimTranscriptRef.current.trim();
      if (leftover) {
        const combined = latestTranscriptRef.current.trim()
          ? `${latestTranscriptRef.current.trim()}, ${leftover}`
          : leftover;
        latestTranscriptRef.current = combined;
        setTranscription(combined);
      }
      interimTranscriptRef.current = '';
      setInterimSpeech('');

      if (dictationActiveRef.current) {
        // Continua ouvindo automaticamente no celular até o usuário tocar em "Parar"
        setTimeout(() => {
          if (!dictationActiveRef.current) return;
          try {
            startSpeechSession();
          } catch {
            dictationActiveRef.current = false;
            setIsDictating(false);
            if (!extractedOnStopRef.current && latestTranscriptRef.current.trim()) {
              extractedOnStopRef.current = true;
              extractTableFromTextWithFallback(latestTranscriptRef.current);
            }
          }
        }, 180);
      } else {
        setIsDictating(false);
        if (!extractedOnStopRef.current && latestTranscriptRef.current.trim()) {
          extractedOnStopRef.current = true;
          extractTableFromTextWithFallback(latestTranscriptRef.current);
        }
      }
    };

    speechRecRef.current = recognition;
    recognition.start();
    return true;
  };

  const handleStartDictation = () => {
    setErrorMsg('');
    setStatusMsg('');
    if (window.isSecureContext === false) {
      setErrorMsg('O microfone exige acesso via HTTPS (como na Vercel).');
      return;
    }

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      const hasAiKey = Boolean((geminiApiKey || DEFAULT_GEMINI_API_KEY || '').trim());
      if (hasAiKey) {
        handleStartRecording();
      } else {
        setErrorMsg(
          'Este navegador não suporta ditado direto na página. Toque no campo de texto abaixo e use o microfone do teclado do celular (depois toque em "Extrair Tabela do Texto"), ou configure a Chave IA para gravar áudio.'
        );
        if (textareaRef.current) textareaRef.current.focus();
      }
      return;
    }

    try {
      dictationActiveRef.current = true;
      extractedOnStopRef.current = false;
      startSpeechSession();
    } catch (err) {
      dictationActiveRef.current = false;
      setIsDictating(false);
      setErrorMsg(`Não foi possível iniciar o microfone (${err.message}). Tente usar o microfone do teclado no campo de texto abaixo.`);
    }
  };

  const handleStopDictation = () => {
    dictationActiveRef.current = false;
    const leftover = interimTranscriptRef.current.trim();
    const fullText = [latestTranscriptRef.current.trim(), leftover].filter(Boolean).join(', ').trim();

    if (leftover) {
      latestTranscriptRef.current = fullText;
      setTranscription(fullText);
    }
    interimTranscriptRef.current = '';
    setInterimSpeech('');
    setIsDictating(false);

    if (speechRecRef.current) {
      try {
        speechRecRef.current.stop();
      } catch {
        // ignore
      }
    }

    if (fullText && !extractedOnStopRef.current) {
      extractedOnStopRef.current = true;
      extractTableFromTextWithFallback(fullText);
    }
  };

  // MODO 2: Processar arquivo de áudio gravado ou enviado do WhatsApp
  const processAudioBlob = async (blob, mimeType) => {
    setIsProcessing(true);
    setErrorMsg('');
    setStatusMsg('Transcrevendo arquivo de áudio e montando a tabela...');
    try {
      const base64 = await blobToBase64Data(blob);
      const extracted = await transcribeAndExtractMaterials({
        audioBase64: base64,
        audioMimeType: mimeType || blob.type || 'audio/webm',
        customApiKey: geminiApiKey
      });
      setTranscription(extracted.transcription);
      if (extracted.requester && !requester) setRequester(extracted.requester);
      if (extracted.urgency) setUrgency(extracted.urgency);
      if (extracted.notes) setNotes(extracted.notes);
      setItems((prev) => [...prev, ...extracted.items]);
      setStatusMsg(`Áudio transcrito! ${extracted.items.length} item(ns) identificado(s) na tabela.`);
    } catch (err) {
      setErrorMsg(
        `Para transcrever arquivos de áudio (.ogg/.mp3) na Vercel é necessária uma chave gratuita da IA (clique em "Chave IA" ao lado) OU use o botão vermelho "Ditar Pedido por Voz" que funciona grátis direto no celular. (${err.message})`
      );
      setShowAiKeyBox(true);
      setStatusMsg('');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleStartRecording = async () => {
    setErrorMsg('');
    setStatusMsg('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setErrorMsg('Gravação de microfone não suportada neste navegador. Use "Enviar Áudio" ou digite o pedido.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferredMime = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : '';
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (timerRef.current) clearInterval(timerRef.current);
        const mime = recorder.mimeType || preferredMime || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: mime });
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
        setIsRecording(false);
        processAudioBlob(blob, mime);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setRecordingSeconds(0);
      timerRef.current = setInterval(() => {
        setRecordingSeconds((s) => s + 1);
      }, 1000);
    } catch (err) {
      setErrorMsg(`Permissão de microfone negada ou indisponível (${err.message}).`);
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const handleUploadAudio = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAudioBlob(file);
    setAudioUrl(URL.createObjectURL(file));
    processAudioBlob(file, file.type || 'audio/mpeg');
    e.target.value = '';
  };

  const handleExtractFromText = () => {
    extractTableFromTextWithFallback(transcription);
  };

  const handleAddManualItem = (e) => {
    e.preventDefault();
    if (!newItemName.trim()) return;
    setItems((prev) => [
      ...prev,
      {
        id: `req-it-${Date.now()}`,
        quantity: newQty.trim() || '1',
        unit: newUnit.trim() || 'un',
        item: newItemName.trim(),
        notes: newItemNote.trim()
      }
    ]);
    setNewQty('1');
    setNewItemName('');
    setNewItemNote('');
  };

  const updateItemCell = (id, key, val) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, [key]: val } : it)));
  };

  const removeItemRow = (id) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  const buildCurrentRequestObject = () => ({
    id: editingId || `sol-${Date.now()}`,
    date: reqDate || todayISO(),
    requester: requester.trim() || activeUser || 'Pedreiro / Obra',
    urgency,
    deliveryAddress: deliveryAddress.trim() || defaultAddress,
    transcription: transcription.trim(),
    notes: notes.trim(),
    items
  });

  const handleSaveRequest = () => {
    if (items.length === 0 && !transcription.trim()) {
      setErrorMsg('Grave um áudio ou adicione pelo menos 1 item antes de salvar.');
      return;
    }
    const obj = buildCurrentRequestObject();
    const exists = savedRequests.some((r) => r.id === obj.id);
    const nextList = exists
      ? savedRequests.map((r) => (r.id === obj.id ? obj : r))
      : [obj, ...savedRequests];
    updateProject({ materialRequests: nextList });
    setEditingId(obj.id);
    setStatusMsg('Solicitação salva no histórico da obra!');
    setErrorMsg('');
  };

  const handleGeneratePdf = (reqObj = null) => {
    const target = reqObj || buildCurrentRequestObject();
    if (!target.items || target.items.length === 0) {
      setErrorMsg('Adicione pelo menos 1 item na tabela para gerar o PDF.');
      return;
    }
    const ok = openMaterialRequestPdf(project, target);
    if (!ok) {
      setErrorMsg('Pop-up bloqueado pelo navegador. Permita pop-ups para abrir e salvar o PDF.');
    } else {
      setStatusMsg('PDF aberto! Escolha "Salvar como PDF" para enviar aos fornecedores.');
    }
  };

  const handleCopyWhatsApp = async (reqObj = null) => {
    const target = reqObj || buildCurrentRequestObject();
    const lines = [
      `*SOLICITAÇÃO DE ORÇAMENTO — LAZERTEC PISCINAS*`,
      `Obra: ${project.nickname}`,
      `Entrega: ${target.deliveryAddress || 'A combinar'}`,
      `Data: ${formatDateBR(target.date)} | Urgência: ${target.urgency}`,
      '',
      '*MATERIAIS SOLICITADOS:*',
      ...(target.items || []).map(
        (it, i) => `${i + 1}. ${it.quantity} ${it.unit} — ${it.item}${it.notes ? ` (${it.notes})` : ''}`
      ),
      target.notes ? `\nObs: ${target.notes}` : '',
      '\nFavor retornar com valores unitários, total, prazo de entrega e frete.'
    ].filter((l) => l !== undefined);
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setStatusMsg('Lista copiada! Cole diretamente no WhatsApp dos fornecedores.');
    } catch {
      setErrorMsg('Não foi possível copiar automaticamente.');
    }
  };

  const handleSendToMaterialsTab = () => {
    if (items.length === 0) return;
    const newMaterials = items.map((it, idx) => ({
      id: `materials-${Date.now()}-${idx}`,
      date: reqDate || todayISO(),
      item: `${it.quantity} ${it.unit} - ${it.item}${it.notes ? ` (${it.notes})` : ''}`,
      supplier: 'Em Cotação',
      status: 'A Comprar',
      total: 0
    }));
    updateProject({ materials: [...newMaterials, ...(project.materials || [])] });
    setStatusMsg(`${newMaterials.length} item(ns) enviado(s) para a aba Materiais com status "A Comprar"!`);
  };

  const loadSavedRequest = (r) => {
    setEditingId(r.id);
    setReqDate(r.date || todayISO());
    setRequester(r.requester || '');
    setUrgency(r.urgency || 'Normal');
    setDeliveryAddress(r.deliveryAddress || defaultAddress);
    setTranscription(r.transcription || '');
    setNotes(r.notes || '');
    setItems(r.items || []);
    setAudioUrl('');
    setAudioBlob(null);
    setStatusMsg('Solicitação carregada para edição ou geração de PDF.');
    setErrorMsg('');
  };

  const formatTimer = (sec) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div className="space-y-2.5">
      {/* Bloco 1: Gravação / Envio de Áudio do Pedreiro */}
      <CollapsibleBlock
        title="Solicitação de Material por Áudio (Pedreiro → Tabela → PDF)"
        icon={Mic}
        bodyClassName="p-2.5 space-y-2"
        rightContent={
          <>
            <button
              type="button"
              onClick={() => setShowAiKeyBox((v) => !v)}
              className="text-[10px] font-bold px-2 py-0.5 rounded border border-slate-300 text-slate-700 hover:bg-slate-100"
              title="Configurar chave gratuita do Google Gemini para transcrever arquivos de áudio na Vercel"
            >
              {geminiApiKey ? '✓ Chave IA' : 'Chave IA (Opcional)'}
            </button>
            <button
              type="button"
              onClick={resetForm}
              className="text-[10px] font-bold px-2 py-0.5 rounded border border-slate-300 text-slate-700 hover:bg-slate-100"
            >
              + Nova
            </button>
          </>
        }
      >
        <p className="text-[10.5px] text-slate-600">
          Toque em <strong>Ditar Pedido por Voz</strong> no celular para transcrever na hora em tabela, ou envie um áudio do WhatsApp.
        </p>

        {showAiKeyBox && (
          <div className="bg-slate-50 border border-slate-300 rounded-lg p-2 space-y-1">
            <div className="text-[10px] font-black text-slate-800">
              Chave API Google Gemini (opcional — apenas para enviar arquivos .ogg/.mp3 do WhatsApp na Vercel)
            </div>
            <div className="flex gap-1.5">
              <input
                type="password"
                placeholder="Cole sua chave AIzaSy... (salva neste celular)"
                value={geminiApiKey}
                onChange={(e) => handleSaveGeminiKey(e.target.value)}
                className="flex-1 text-xs border border-slate-300 rounded px-2 py-1 bg-white text-slate-950"
              />
              <button
                type="button"
                onClick={() => setShowAiKeyBox(false)}
                className="text-[11px] font-black bg-[#0050A5] hover:bg-[#003f82] text-white px-2.5 py-1 rounded shrink-0"
              >
                OK
              </button>
            </div>
          </div>
        )}

        {/* Botões grandes de ditado ao vivo, gravação IA e upload (otimizados para celular na obra) */}
        <div className="flex flex-wrap items-center gap-2">
          {!isDictating && !isRecording ? (
            <>
              <button
                type="button"
                onClick={handleStartDictation}
                disabled={isProcessing}
                className="flex-1 sm:flex-none bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-black px-4 py-2.5 rounded-lg flex items-center justify-center gap-2 shadow-sm cursor-pointer"
              >
                <Mic className="w-4 h-4" /> Ditar Pedido por Voz
              </button>
              <button
                type="button"
                onClick={handleStartRecording}
                disabled={isProcessing}
                className="flex-1 sm:flex-none bg-[#041028] hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-black px-3.5 py-2.5 rounded-lg flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                title="Grava o áudio e transcreve via IA (requer Chave IA configurada)"
              >
                <Mic className="w-4 h-4 text-cyan-300" /> Gravar Áudio (IA)
              </button>
            </>
          ) : isDictating ? (
            <button
              type="button"
              onClick={handleStopDictation}
              className="flex-1 sm:flex-none bg-slate-900 hover:bg-slate-800 text-white text-xs font-black px-4 py-2.5 rounded-lg flex items-center justify-center gap-2 shadow-sm animate-pulse cursor-pointer"
            >
              <Square className="w-4 h-4 fill-rose-500 text-rose-500" />
              Parar e Montar Tabela
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStopRecording}
              className="flex-1 sm:flex-none bg-slate-900 hover:bg-slate-800 text-white text-xs font-black px-4 py-2.5 rounded-lg flex items-center justify-center gap-2 shadow-sm animate-pulse cursor-pointer"
            >
              <Square className="w-4 h-4 fill-rose-500 text-rose-500" />
              Parar e Transcrever ({formatTimer(recordingSeconds)})
            </button>
          )}

          <label className="flex-1 sm:flex-none bg-[#0050A5] hover:bg-[#003f82] text-white text-xs font-black px-3.5 py-2.5 rounded-lg flex items-center justify-center gap-1.5 cursor-pointer shadow-sm">
            <Upload className="w-4 h-4" /> Enviar Áudio (WhatsApp/MP3)
            <input
              type="file"
              accept="audio/*,.ogg,.opus,.m4a,.mp3,.wav,.webm"
              className="hidden"
              onChange={handleUploadAudio}
              disabled={isProcessing || isRecording || isDictating}
            />
          </label>

          {audioUrl && (
            <div className="flex items-center gap-2 bg-slate-100 border border-slate-300 rounded-lg px-2 py-1">
              <audio controls src={audioUrl} className="h-8 max-w-[210px]" />
              {audioBlob && !isProcessing && (
                <button
                  type="button"
                  onClick={() => processAudioBlob(audioBlob, audioBlob.type)}
                  className="text-[10.5px] font-black text-[#0050A5] hover:underline whitespace-nowrap"
                >
                  Reprocessar
                </button>
              )}
            </div>
          )}
        </div>

        {interimSpeech && (
          <div className="bg-amber-50 border border-amber-300 text-amber-950 text-xs font-bold px-2.5 py-1 rounded">
            Ouvindo: <span className="italic">{interimSpeech}...</span>
          </div>
        )}
        {isProcessing && (
          <div className="bg-blue-50 border border-blue-300 text-[#0050A5] text-xs font-black px-3 py-1.5 rounded-lg flex items-center gap-2">
            <RefreshCw className="w-3.5 h-3.5 animate-spin" /> {statusMsg || 'Processando pedido...'}
          </div>
        )}
        {!isProcessing && statusMsg && (
          <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold px-3 py-1.5 rounded-lg">
            {statusMsg}
          </div>
        )}
        {errorMsg && (
          <div className="bg-rose-50 border border-rose-300 text-rose-900 text-xs font-bold px-3 py-1.5 rounded-lg">
            {errorMsg}
          </div>
        )}

        {/* Transcrição do Áudio (editável e com extração via texto) */}
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label className="text-[10.5px] font-black text-slate-700">
              Transcrição da Mensagem de Áudio (ou digite/cole o pedido)
            </label>
            <button
              type="button"
              onClick={handleExtractFromText}
              disabled={isProcessing || !transcription.trim()}
              className="text-[10.5px] font-black text-white bg-[#007B9E] hover:bg-[#006482] disabled:opacity-40 px-2.5 py-0.5 rounded flex items-center gap-1"
            >
              <Sparkles className="w-3 h-3" /> Extrair Tabela do Texto
            </button>
          </div>
          <textarea
            ref={textareaRef}
            rows={2}
            placeholder="Ex: Preciso de 20 sacos de cimento CP-II, 3 metros de areia média lavada, 15 barras de ferro 10mm e 2 caixas de prego 18x27 para quinta-feira..."
            value={transcription}
            onChange={(e) => setTranscription(e.target.value)}
            className="w-full text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-slate-50 focus:bg-white"
          />
        </div>

        {/* Dados do Cabeçalho do Pedido */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          <div>
            <label className="text-[10px] font-bold text-slate-600">Data do Pedido</label>
            <input
              type="date"
              value={reqDate}
              onChange={(e) => setReqDate(e.target.value)}
              className="w-full text-xs border border-slate-300 rounded px-2 py-1"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-600">Pedreiro / Solicitante</label>
            <input
              type="text"
              placeholder="Ex: Mestre João"
              value={requester}
              onChange={(e) => setRequester(e.target.value)}
              className="w-full text-xs font-bold border border-slate-300 rounded px-2 py-1"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-600">Urgência</label>
            <select
              value={urgency}
              onChange={(e) => setUrgency(e.target.value)}
              className="w-full text-xs font-bold border border-slate-300 rounded px-2 py-1 bg-white"
            >
              <option value="Normal">Normal</option>
              <option value="Urgente (24h)">Urgente (24h)</option>
              <option value="Programado">Programado</option>
            </select>
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-600">Local de Entrega</label>
            <input
              type="text"
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              placeholder="Endereço da obra"
              className="w-full text-xs border border-slate-300 rounded px-2 py-1"
            />
          </div>
        </div>
      </CollapsibleBlock>

      {/* Bloco 2: Tabela Editável de Materiais Solicitados + Ações de PDF */}
      <CollapsibleBlock
        title={`Tabela de Materiais para Orçamento (${items.length} ${items.length === 1 ? 'item' : 'itens'})`}
        bodyClassName="p-2.5 space-y-2"
        rightContent={
          <button
            type="button"
            onClick={() => handleGeneratePdf()}
            className="text-[10.5px] font-black bg-[#0050A5] hover:bg-[#003f82] text-white px-2 py-0.5 rounded flex items-center gap-1"
          >
            <Printer className="w-3 h-3" /> PDF
          </button>
        }
      >
        <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 pb-1.5">
          <button
            type="button"
            onClick={handleSaveRequest}
            className="text-[11px] font-black bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1 rounded-lg flex items-center gap-1"
          >
            <Check className="w-3.5 h-3.5" /> Salvar Pedido
          </button>
          <button
            type="button"
            onClick={() => handleGeneratePdf()}
            className="text-[11px] font-black bg-[#0050A5] hover:bg-[#003f82] text-white px-2.5 py-1 rounded-lg flex items-center gap-1"
          >
            <Printer className="w-3.5 h-3.5" /> Gerar PDF p/ Fornecedor
          </button>
          <button
            type="button"
            onClick={() => handleCopyWhatsApp()}
            className="text-[11px] font-black bg-[#007B9E] hover:bg-[#006482] text-white px-2.5 py-1 rounded-lg flex items-center gap-1"
          >
            <Copy className="w-3.5 h-3.5" /> Copiar WhatsApp
          </button>
          {items.length > 0 && (
            <button
              type="button"
              onClick={handleSendToMaterialsTab}
              className="text-[11px] font-bold bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 px-2 py-1 rounded-lg flex items-center gap-1"
              title="Lançar itens na aba Materiais como A Comprar"
            >
              <Send className="w-3 h-3" /> Enviar p/ Materiais
            </button>
          )}
        </div>

        {/* Adicionar item manual na tabela */}
        <form onSubmit={handleAddManualItem} className="grid grid-cols-12 gap-1">
          <input
            type="text"
            placeholder="Qtd"
            value={newQty}
            onChange={(e) => setNewQty(e.target.value)}
            className="col-span-2 sm:col-span-1 text-xs font-bold border border-slate-300 rounded px-1.5 py-1 text-center"
          />
          <input
            type="text"
            placeholder="Unid"
            value={newUnit}
            onChange={(e) => setNewUnit(e.target.value)}
            className="col-span-3 sm:col-span-2 text-xs border border-slate-300 rounded px-1.5 py-1"
          />
          <input
            type="text"
            placeholder="Material / Especificação"
            value={newItemName}
            onChange={(e) => setNewItemName(e.target.value)}
            className="col-span-7 sm:col-span-5 text-xs border border-slate-300 rounded px-2 py-1"
            required
          />
          <input
            type="text"
            placeholder="Obs. (marca, bitola...)"
            value={newItemNote}
            onChange={(e) => setNewItemNote(e.target.value)}
            className="col-span-9 sm:col-span-3 text-xs border border-slate-300 rounded px-2 py-1"
          />
          <button type="submit" className="col-span-3 sm:col-span-1 bg-[#041028] hover:bg-slate-800 text-white text-xs font-black rounded py-1">
            + Item
          </button>
        </form>

        {/* Tabela editável */}
        <div className="border border-slate-300 rounded-lg overflow-x-auto">
          <table className="w-full text-xs leading-tight">
            <thead className="bg-[#041028] text-white text-[10px] uppercase">
              <tr>
                <th className="w-8 px-1.5 py-1.5 text-center">#</th>
                <th className="w-16 px-1.5 py-1.5 text-center">Qtd</th>
                <th className="w-20 px-1.5 py-1.5">Unid.</th>
                <th className="px-2 py-1.5 text-left">Material / Especificação</th>
                <th className="px-2 py-1.5 text-left">Observações</th>
                <th className="w-8"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-5 text-slate-500">
                    Grave um áudio do pedreiro ou adicione itens acima para montar a tabela de cotação.
                  </td>
                </tr>
              ) : (
                items.map((it, idx) => (
                  <tr key={it.id} className="hover:bg-blue-50/40">
                    <td className="px-1.5 py-1 text-center font-bold text-slate-500">{idx + 1}</td>
                    <td className="px-1 py-1">
                      <input
                        type="text"
                        value={it.quantity}
                        onChange={(e) => updateItemCell(it.id, 'quantity', e.target.value)}
                        className="w-full text-center font-black border border-slate-200 rounded px-1 py-0.5 bg-white"
                      />
                    </td>
                    <td className="px-1 py-1">
                      <input
                        type="text"
                        value={it.unit}
                        onChange={(e) => updateItemCell(it.id, 'unit', e.target.value)}
                        className="w-full border border-slate-200 rounded px-1 py-0.5 bg-white"
                      />
                    </td>
                    <td className="px-1 py-1">
                      <input
                        type="text"
                        value={it.item}
                        onChange={(e) => updateItemCell(it.id, 'item', e.target.value)}
                        className="w-full font-bold text-slate-950 border border-slate-200 rounded px-1.5 py-0.5 bg-white"
                      />
                    </td>
                    <td className="px-1 py-1">
                      <input
                        type="text"
                        value={it.notes}
                        onChange={(e) => updateItemCell(it.id, 'notes', e.target.value)}
                        className="w-full text-slate-700 border border-slate-200 rounded px-1.5 py-0.5 bg-white"
                      />
                    </td>
                    <td className="px-1 py-1 text-center">
                      <button
                        type="button"
                        onClick={() => removeItemRow(it.id)}
                        className="text-slate-400 hover:text-rose-700"
                        title="Remover linha"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div>
          <label className="text-[10px] font-bold text-slate-600">Observações Gerais para o Fornecedor (sai no PDF)</label>
          <input
            type="text"
            placeholder="Ex: Descarga em condomínio fechado, horário das 08h às 16h..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full text-xs border border-slate-300 rounded px-2 py-1"
          />
        </div>
      </CollapsibleBlock>

      {/* Bloco 3: Histórico de Solicitações Salvas na Obra */}
      {savedRequests.length > 0 && (
        <CollapsibleBlock
          title={`Histórico de Solicitações desta Obra (${savedRequests.length})`}
          headerClassName="bg-slate-100"
          bodyClassName="p-0"
        >
          <div className="divide-y divide-slate-200">
            {savedRequests.map((r) => (
              <div key={r.id} className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 hover:bg-blue-50/40 text-xs">
                <div className="min-w-0 flex-1">
                  <div className="font-black text-slate-950 truncate">
                    {formatDateBR(r.date)} • {r.requester} ({(r.items || []).length} itens)
                  </div>
                  <div className="text-[10.5px] text-slate-600 truncate">
                    {r.transcription || (r.items || []).map((i) => i.item).join(', ')}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => loadSavedRequest(r)}
                    className="text-[10.5px] font-bold px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-800"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGeneratePdf(r)}
                    className="text-[10.5px] font-black px-2 py-1 rounded bg-[#0050A5] hover:bg-[#003f82] text-white flex items-center gap-1"
                  >
                    <Printer className="w-3 h-3" /> PDF
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateProject({ materialRequests: savedRequests.filter((x) => x.id !== r.id) })
                    }
                    className="text-slate-400 hover:text-rose-700 p-1"
                    title="Excluir solicitação"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </CollapsibleBlock>
      )}
    </div>
  );
}

// ============================================================================
// ABA 7: CHECKLISTS (COM CHECADOR, DATA DE CHECAGEM E EXCLUSÃO DE ITEM)
// ============================================================================
function TabChecklist({ project, updateProject, activeUser }) {
  const list = project.checklist || [];
  const [newStage, setNewStage] = useState('Estrutura');
  const [newText, setNewText] = useState('');

  const handleAdd = (e) => {
    e.preventDefault();
    if (!newText.trim()) return;
    const item = {
      id: `ck-${Date.now()}`,
      stage: newStage,
      text: newText.trim(),
      done: false,
      checker: '',
      date: ''
    };
    updateProject({ checklist: [...list, item] });
    setNewText('');
  };

  const toggleItem = (id) => {
    updateProject({
      checklist: list.map((c) => {
        if (c.id !== id) return c;
        const nextDone = !c.done;
        return {
          ...c,
          done: nextDone,
          checker: nextDone ? (c.checker || activeUser || 'Eng. Roberto') : c.checker,
          date: nextDone ? (c.date || todayISO()) : c.date
        };
      })
    });
  };

  const updateField = (id, key, val) => {
    updateProject({
      checklist: list.map((c) => (c.id === id ? { ...c, [key]: val } : c))
    });
  };

  const deleteItem = (id) => {
    updateProject({ checklist: list.filter((c) => c.id !== id) });
  };

  return (
    <div className="space-y-2">
      <form onSubmit={handleAdd} className="bg-white border border-slate-300 rounded-lg p-2 flex flex-wrap gap-1.5 shadow-xs">
        <select
          value={newStage}
          onChange={(e) => setNewStage(e.target.value)}
          className="text-xs font-bold border border-slate-300 rounded px-2 py-1 bg-white"
        >
          {['Pré-Obra', 'Estrutura', 'Instalações', 'Acabamento', 'Entrega'].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <input
          type="text"
          placeholder="Nova atividade de conferência..."
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          className="flex-1 min-w-[200px] text-xs border border-slate-300 rounded px-2 py-1"
          required
        />
        <button type="submit" className="bg-[#0050A5] hover:bg-[#003f82] text-white rounded px-3 py-1 text-xs font-black">
          + Adicionar Atividade
        </button>
      </form>

      <div className="bg-white border border-slate-300 rounded-lg divide-y divide-slate-200 shadow-xs">
        {list.map((item) => (
          <div key={item.id} className="px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-1.5 hover:bg-blue-50/40 leading-tight">
            <div className="flex items-center gap-2 min-w-[200px] flex-1">
              <button
                type="button"
                onClick={() => toggleItem(item.id)}
                className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition ${
                  item.done
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'bg-white border-slate-400 hover:border-[#0050A5]'
                }`}
              >
                {item.done && <Check className="w-3 h-3" />}
              </button>
              <div className="min-w-0">
                <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-200 text-slate-800 mr-1.5">
                  {item.stage}
                </span>
                <span className={`text-xs font-bold ${item.done ? 'line-through text-slate-500' : 'text-slate-950'}`}>
                  {item.text}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1 shrink-0">
              <input
                type="text"
                placeholder="Checador"
                value={item.checker || ''}
                onChange={(e) => updateField(item.id, 'checker', e.target.value)}
                className="w-24 text-[11px] border border-slate-300 rounded px-1.5 py-0.5 text-slate-900"
              />
              <input
                type="date"
                value={item.date || ''}
                onChange={(e) => updateField(item.id, 'date', e.target.value)}
                className="text-[11px] border border-slate-300 rounded px-1 py-0.5 text-slate-900"
              />
              <button
                type="button"
                onClick={() => deleteItem(item.id)}
                className="p-0.5 text-slate-500 hover:text-rose-700 rounded hover:bg-rose-50"
                title="Apagar item do checklist"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// ABA 8: CONTABILIDADE (NOTAS DE SERVIÇO, PRODUTO E RESUMO CONTÁBIL)
// ============================================================================
function TabContabilidade({ project, updateProject }) {
  const m = calcProjectMetrics(project);
  const invoices = project.invoices || [];
  const [date, setDate] = useState(todayISO());
  const [type, setType] = useState('servico');
  const [number, setNumber] = useState('');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [taxAmount, setTaxAmount] = useState('');
  const [attachment, setAttachment] = useState('');

  const handleAdd = (e) => {
    e.preventDefault();
    const val = parseFloat(amount);
    if (!val || val <= 0) return;
    const item = {
      id: `nf-${Date.now()}`,
      date: date || todayISO(),
      type,
      number: number.trim() || (type === 'servico' ? 'NFS-e' : 'NF-e'),
      description: description.trim() || 'Faturamento Obra',
      amount: val,
      taxAmount: parseFloat(taxAmount) || 0,
      attachment
    };
    updateProject({ invoices: [item, ...invoices] });
    setNumber('');
    setDescription('');
    setAmount('');
    setTaxAmount('');
    setAttachment('');
  };

  const pctInvoiced = m.grossSale > 0 ? (m.totalInvoiced / m.grossSale) * 100 : 0;
  const balanceToInvoice = Math.max(0, m.grossSale - m.totalInvoiced);

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
        <div className="bg-white border border-slate-300 rounded-lg p-2">
          <div className="text-[10px] font-bold text-slate-600">Total Serviço (NFS-e)</div>
          <div className="text-sm font-black text-[#0050A5]">{formatBRL(m.totalServiceNF)}</div>
        </div>
        <div className="bg-white border border-slate-300 rounded-lg p-2">
          <div className="text-[10px] font-bold text-slate-600">Total Produto (NF-e)</div>
          <div className="text-sm font-black text-[#007B9E]">{formatBRL(m.totalProductNF)}</div>
        </div>
        <div className="bg-emerald-50 border border-emerald-300 rounded-lg p-2">
          <div className="text-[10px] font-bold text-emerald-800">Total Faturado ({pctInvoiced.toFixed(0)}%)</div>
          <div className="text-sm font-black text-emerald-900">{formatBRL(m.totalInvoiced)}</div>
        </div>
        <div className="bg-amber-50 border border-amber-300 rounded-lg p-2">
          <div className="text-[10px] font-bold text-amber-900">Saldo a Faturar</div>
          <div className="text-sm font-black text-amber-950">{formatBRL(balanceToInvoice)}</div>
        </div>
        <div className="bg-rose-50 border border-rose-300 rounded-lg p-2">
          <div className="text-[10px] font-bold text-rose-800">Impostos nas NFs</div>
          <div className="text-sm font-black text-rose-900">{formatBRL(m.totalInvoiceTax)}</div>
        </div>
      </div>

      <form onSubmit={handleAdd} className="bg-white border border-slate-300 rounded-lg p-2 grid grid-cols-1 sm:grid-cols-12 gap-1.5 shadow-xs">
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="sm:col-span-2 text-xs border border-slate-300 rounded px-2 py-1" />
        <select value={type} onChange={(e) => setType(e.target.value)} className="sm:col-span-2 text-xs font-bold border border-slate-300 rounded px-2 py-1 bg-white">
          <option value="servico">Nota de Serviço</option>
          <option value="produto">Nota de Produto</option>
        </select>
        <input type="text" placeholder="Nº Nota" value={number} onChange={(e) => setNumber(e.target.value)} className="sm:col-span-2 text-xs border border-slate-300 rounded px-2 py-1" />
        <input type="text" placeholder="Descrição" value={description} onChange={(e) => setDescription(e.target.value)} className="sm:col-span-2 text-xs border border-slate-300 rounded px-2 py-1" />
        <input type="number" step="0.01" placeholder="Valor R$" value={amount} onChange={(e) => setAmount(e.target.value)} className="sm:col-span-2 text-xs border border-slate-300 rounded px-2 py-1 font-bold" required />
        <input type="number" step="0.01" placeholder="Imposto R$" value={taxAmount} onChange={(e) => setTaxAmount(e.target.value)} className="sm:col-span-2 text-xs border border-slate-300 rounded px-2 py-1" />
        <div className="sm:col-span-9 flex items-center gap-2">
          <label className="text-[11px] font-bold text-slate-700 bg-slate-50 border border-slate-300 rounded px-2 py-1 cursor-pointer flex items-center gap-1">
            <Paperclip className="w-3 h-3" /> {attachment || 'Anexar PDF/XML'}
            <input type="file" className="hidden" onChange={(e) => setAttachment(e.target.files?.[0]?.name || '')} />
          </label>
        </div>
        <button type="submit" className="sm:col-span-3 bg-[#0050A5] hover:bg-[#003f82] text-white rounded text-xs font-black py-1">
          + Lançar Nota Fiscal
        </button>
      </form>

      <div className="bg-white border border-slate-300 rounded-lg overflow-x-auto shadow-xs">
        <table className="w-full text-xs leading-tight">
          <thead className="bg-slate-100 text-[10px] uppercase text-slate-700 border-b border-slate-300">
            <tr>
              <th className="text-left px-2 py-1.5">Data</th>
              <th className="text-left px-2 py-1.5">Tipo</th>
              <th className="text-left px-2 py-1.5">Número</th>
              <th className="text-left px-2 py-1.5">Descrição</th>
              <th className="text-left px-2 py-1.5">Anexo</th>
              <th className="text-right px-2 py-1.5">Valor</th>
              <th className="text-right px-2 py-1.5">Imposto</th>
              <th className="w-7"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {invoices.length === 0 ? (
              <tr><td colSpan={8} className="text-center py-4 text-slate-500">Nenhuma nota lançada.</td></tr>
            ) : (
              invoices.map((nf) => (
                <tr key={nf.id} className="hover:bg-blue-50/40">
                  <td className="px-2 py-1 whitespace-nowrap text-slate-600">{formatDateBR(nf.date)}</td>
                  <td className="px-2 py-1">
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${nf.type === 'servico' ? 'bg-blue-50 text-[#0050A5]' : 'bg-cyan-50 text-cyan-900'}`}>
                      {nf.type === 'servico' ? 'Serviço' : 'Produto'}
                    </span>
                  </td>
                  <td className="px-2 py-1 font-bold text-slate-900">{nf.number}</td>
                  <td className="px-2 py-1 text-slate-700">{nf.description}</td>
                  <td className="px-2 py-1 text-[11px] text-[#0050A5]">{nf.attachment || '—'}</td>
                  <td className="px-2 py-1 text-right font-black text-slate-950">{formatBRL(nf.amount)}</td>
                  <td className="px-2 py-1 text-right font-bold text-rose-700">{formatBRL(nf.taxAmount)}</td>
                  <td className="px-1.5 py-1 text-center">
                    <button
                      type="button"
                      onClick={() => updateProject({ invoices: invoices.filter((x) => x.id !== nf.id) })}
                      className="text-slate-500 hover:text-rose-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ============================================================================
// ABA 9: DRE DA OBRA
// ============================================================================
function TabDRE({ project }) {
  const m = calcProjectMetrics(project);
  const profitActual = m.netSale - m.actualCosts;
  const profitProjected = m.netSale - m.totalCosts;
  const marginProjected = m.grossSale > 0 ? (profitProjected / m.grossSale) * 100 : 0;

  const rows = [
    { label: '(+) Contrato Base', val: m.baseSale, bold: false },
    { label: '(+/-) Aditivos / Deduções da Venda', val: m.saleAdditives, bold: false },
    { label: '(=) Venda Bruta Total', val: m.grossSale, bold: true, highlight: 'bg-blue-50 text-[#0050A5]' },
    { label: `(-) Impostos Estimados (${project.taxRate || 0}%)`, val: -m.estimatedTax, bold: false, color: 'text-rose-700' },
    { label: '(=) Receita Líquida', val: m.netSale, bold: true, highlight: 'bg-slate-50' },
    { label: '(-) Materiais Realizados', val: -m.matActual, bold: false },
    { label: '(-) Equipamentos Realizados', val: -m.eqActual, bold: false },
    { label: '(-) Mão de Obra Paga', val: -m.laborPaid, bold: false },
    { label: '(=) Resultado Atual (Caixa Obra)', val: profitActual, bold: true, highlight: 'bg-slate-50' },
    { label: '(-) Previsão Materiais + Equipamentos (A Comprar)', val: -m.materialEquipForecast, bold: false, color: 'text-amber-800' },
    { label: '(-) Previsão Saldo Mão de Obra', val: -m.laborForecast, bold: false, color: 'text-amber-800' },
    {
      label: `(=) Lucro Líquido Projetado (Margem ${marginProjected.toFixed(1)}%)`,
      val: profitProjected,
      bold: true,
      highlight: profitProjected >= 0 ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
    }
  ];

  return (
    <CollapsibleBlock
      title={`Demonstrativo de Resultado da Obra (DRE) — ${project.nickname}`}
      icon={TrendingUp}
      iconClassName="text-[#00A2C9]"
      darkHeader
      className="max-w-2xl"
      bodyClassName="p-0"
    >
      <div className="divide-y divide-slate-200">
        {rows.map((r, idx) => (
          <div key={idx} className={`px-3 py-1.5 flex items-center justify-between text-xs ${r.highlight || ''}`}>
            <span className={r.bold ? 'font-black' : 'font-medium text-slate-800'}>{r.label}</span>
            <span className={`${r.bold ? 'font-black' : 'font-bold'} ${r.color || ''}`}>{formatBRL(r.val)}</span>
          </div>
        ))}
      </div>
    </CollapsibleBlock>
  );
}

// ============================================================================
// COMPONENTE PRINCIPAL (APP)
// ============================================================================
export default function App() {
  const [projects, setProjects] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.PROJECTS);
      return saved ? JSON.parse(saved) : INITIAL_PROJECTS;
    } catch {
      return INITIAL_PROJECTS;
    }
  });

  const [contractorPayments, setContractorPayments] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CONTRACTOR_PAYMENTS);
      return saved ? JSON.parse(saved) : INITIAL_CONTRACTOR_LEDGER_PAYMENTS;
    } catch {
      return INITIAL_CONTRACTOR_LEDGER_PAYMENTS;
    }
  });

  const [supabaseCfg, setSupabaseCfg] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SUPABASE_CFG);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          url: parsed.url || DEFAULT_SUPABASE_URL,
          key: parsed.key || DEFAULT_SUPABASE_ANON_KEY,
          connected: Boolean(parsed.url || DEFAULT_SUPABASE_URL) && Boolean(parsed.key || DEFAULT_SUPABASE_ANON_KEY)
        };
      }
    } catch {
      // ignore
    }
    return {
      url: DEFAULT_SUPABASE_URL,
      key: DEFAULT_SUPABASE_ANON_KEY,
      connected: Boolean(DEFAULT_SUPABASE_URL && DEFAULT_SUPABASE_ANON_KEY)
    };
  });

  const [activeUser, setActiveUser] = useState(() => localStorage.getItem(STORAGE_KEYS.ACTIVE_USER) || 'Eng. Roberto');
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [overviewTab, setOverviewTab] = useState('painel');
  const [projectTab, setProjectTab] = useState('onepage');
  const [searchQuery, setSearchQuery] = useState('');

  // Modais
  const [showNewModal, setShowNewModal] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [drillDownMetric, setDrillDownMetric] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [showSupabaseModal, setShowSupabaseModal] = useState(false);
  const [sbUrlInput, setSbUrlInput] = useState(supabaseCfg.url);
  const [sbKeyInput, setSbKeyInput] = useState(supabaseCfg.key);
  const [sbStatusMsg, setSbStatusMsg] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);

  // Persistência Local
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(projects));
    } catch {
      // ignore
    }
  }, [projects]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CONTRACTOR_PAYMENTS, JSON.stringify(contractorPayments));
    } catch {
      // ignore
    }
  }, [contractorPayments]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ACTIVE_USER, activeUser);
    } catch {
      // ignore
    }
  }, [activeUser]);

  // Funções Supabase REST API
  const supabaseHeaders = (key) => ({
    apikey: key,
    Authorization: `Bearer ${key}`,
    'Content-Type': 'application/json',
    Prefer: 'resolution=merge-duplicates'
  });

  const syncProjectToSupabase = async (project, cfg = supabaseCfg) => {
    const baseUrl = cleanSupabaseUrl(cfg.url);
    if (!baseUrl || !cfg.key) return;
    try {
      const m = calcProjectMetrics(project);
      await fetch(`${baseUrl}/rest/v1/lazertec_obras`, {
        method: 'POST',
        headers: supabaseHeaders(cfg.key),
        body: JSON.stringify({
          id: project.id,
          apelido: project.nickname,
          cliente: project.client,
          endereco: project.address,
          bairro: project.neighborhood,
          status_atual: project.stage,
          valor_venda_bruto: m.grossSale,
          dados: project,
          updated_at: new Date().toISOString(),
          updated_by: activeUser
        })
      });
    } catch {
      // fallback local mantido
    }
  };

  const deleteProjectFromSupabase = async (id, cfg = supabaseCfg) => {
    const baseUrl = cleanSupabaseUrl(cfg.url);
    if (!baseUrl || !cfg.key) return;
    try {
      await fetch(`${baseUrl}/rest/v1/lazertec_obras?id=eq.${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: supabaseHeaders(cfg.key)
      });
    } catch {
      // ignore
    }
  };

  const fetchProjectsFromSupabase = async (cfg = supabaseCfg) => {
    const baseUrl = cleanSupabaseUrl(cfg.url);
    if (!baseUrl || !cfg.key) return { ok: false, error: 'URL ou Chave não informada.' };
    setIsSyncing(true);
    try {
      const res = await fetch(`${baseUrl}/rest/v1/lazertec_obras?select=id,dados&order=updated_at.desc`, {
        headers: { apikey: cfg.key, Authorization: `Bearer ${cfg.key}` }
      });
      if (!res.ok) {
        const txt = await res.text();
        setIsSyncing(false);
        return { ok: false, error: `Erro ${res.status}: ${txt}` };
      }
      const rows = await res.json();
      if (Array.isArray(rows) && rows.length > 0) {
        const loaded = rows.map((r) => r.dados).filter(Boolean);
        if (loaded.length > 0) setProjects(loaded);
      }
      setIsSyncing(false);
      return { ok: true, count: rows.length };
    } catch (err) {
      setIsSyncing(false);
      return { ok: false, error: err.message };
    }
  };

  useEffect(() => {
    if (supabaseCfg.connected) {
      fetchProjectsFromSupabase(supabaseCfg);
    }
  }, []);

  const handleTestAndConnectSupabase = async () => {
    const cleanUrl = cleanSupabaseUrl(sbUrlInput);
    const cleanKey = sbKeyInput.trim();
    setSbUrlInput(cleanUrl);
    setSbStatusMsg('Testando conexão...');
    const res = await fetchProjectsFromSupabase({ url: cleanUrl, key: cleanKey, connected: true });
    if (res.ok) {
      const nextCfg = { url: cleanUrl, key: cleanKey, connected: true };
      setSupabaseCfg(nextCfg);
      localStorage.setItem(STORAGE_KEYS.SUPABASE_CFG, JSON.stringify(nextCfg));
      setSbStatusMsg(`Conectado com sucesso! (${res.count} obra(s) na nuvem)`);
    } else {
      setSbStatusMsg(`Falha ao conectar: ${res.error}`);
    }
  };

  const handlePushAllToCloud = async () => {
    if (!supabaseCfg.connected) return;
    setIsSyncing(true);
    setSbStatusMsg('Enviando obras locais para o Supabase...');
    for (const p of projects) {
      await syncProjectToSupabase(p, supabaseCfg);
    }
    setIsSyncing(false);
    setSbStatusMsg(`${projects.length} obra(s) sincronizada(s) na nuvem!`);
  };

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        (p.nickname || '').toLowerCase().includes(q) ||
        (p.client || '').toLowerCase().includes(q) ||
        (p.neighborhood || '').toLowerCase().includes(q)
    );
  }, [projects, searchQuery]);

  const activeProject = projects.find((p) => p.id === selectedProjectId) || null;

  const updateProjectById = (id, patch) => {
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const updated = { ...p, ...patch };
        if (supabaseCfg.connected) syncProjectToSupabase(updated);
        return updated;
      })
    );
  };

  const handleAttachProjectFile = (project, field, e) => {
    const file = e.target.files?.[0];
    if (!file || !project) return;
    const blobUrl = URL.createObjectURL(file);
    const persistAttachment = (dataUrl) => {
      updateProjectById(project.id, {
        attachments: { ...(project.attachments || {}), [field]: file.name },
        attachmentFiles: {
          ...(project.attachmentFiles || {}),
          [field]: {
            name: file.name,
            type: file.type || '',
            dataUrl: dataUrl || '',
            blobUrl
          }
        }
      });
    };

    if (file.size <= 3 * 1024 * 1024) {
      const reader = new FileReader();
      reader.onload = () => persistAttachment(typeof reader.result === 'string' ? reader.result : '');
      reader.onerror = () => persistAttachment('');
      reader.readAsDataURL(file);
    } else {
      persistAttachment('');
    }
  };

  const handleCreateProject = (e) => {
    e.preventDefault();
    const proj = createEmptyProject(newProjectName.trim() || `Obra Lazertec ${projects.length + 1}`);
    setProjects((prev) => [proj, ...prev]);
    if (supabaseCfg.connected) syncProjectToSupabase(proj);
    setSelectedProjectId(proj.id);
    setProjectTab('cadastro');
    setNewProjectName('');
    setShowNewModal(false);
  };

  const confirmDeleteProject = () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    setProjects((prev) => prev.filter((p) => p.id !== id));
    if (supabaseCfg.connected) deleteProjectFromSupabase(id);
    if (selectedProjectId === id) setSelectedProjectId(null);
    setDeleteTarget(null);
  };

  const allContractorNames = useMemo(() => {
    const set = new Set();
    projects.forEach((p) => {
      Object.values(p.laborContractors || {}).forEach((n) => {
        if (n && n.trim()) set.add(n.trim());
      });
    });
    contractorPayments.forEach((cp) => {
      if (cp.contractorName && cp.contractorName.trim()) set.add(cp.contractorName.trim());
    });
    return Array.from(set).sort();
  }, [projects, contractorPayments]);

  const projectTabs = [
    { id: 'onepage', label: '1 Página', icon: Layers },
    { id: 'cadastro', label: 'Dados Cadastrais', icon: FileText },
    { id: 'venda', label: 'Vendas', icon: DollarSign },
    { id: 'mdo', label: 'Mão de Obra', icon: Wrench },
    { id: 'materiais', label: 'Materiais', icon: Package },
    { id: 'solicitacao', label: 'Solicitação Material', icon: Mic },
    { id: 'equipamentos', label: 'Equipamentos', icon: Droplets },
    { id: 'checklist', label: 'Checklists', icon: ClipboardCheck },
    { id: 'contabilidade', label: 'Contabilidade', icon: Calculator },
    { id: 'dre', label: 'DRE', icon: TrendingUp }
  ];

  return (
    <div className="lazertec-app min-h-screen bg-slate-200/80 text-slate-950 flex flex-col md:flex-row font-sans leading-snug">
      <style>{`
        :root, html, body { color-scheme: light !important; }
        .lazertec-app input:not(.dark-field):not([type="checkbox"]):not([type="radio"]),
        .lazertec-app select:not(.dark-field),
        .lazertec-app textarea:not(.dark-field) {
          background-color: #ffffff !important;
          color: #0f172a !important;
          color-scheme: light !important;
          -webkit-text-fill-color: #0f172a;
        }
        .lazertec-app input:not(.dark-field)::placeholder,
        .lazertec-app textarea:not(.dark-field)::placeholder {
          color: #64748b !important;
          opacity: 1 !important;
          -webkit-text-fill-color: #64748b;
        }
      `}</style>
      {/* BARRA LATERAL DESKTOP (COMPACTA) */}
      <aside className="hidden md:flex md:flex-col w-52 bg-[#041028] text-white shrink-0 border-r border-slate-800">
        <div className="p-2.5 border-b border-white/10">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#00A2C9] to-[#0050A5] flex items-center justify-center font-black text-white shadow">
              LT
            </div>
            <div className="leading-tight">
              <div className="text-sm font-black tracking-tight">
                LAZER<span className="text-[#00A2C9]">TEC</span>
              </div>
              <div className="text-[9px] text-cyan-200/80 font-semibold">ERP Obras de Piscinas</div>
            </div>
          </div>
        </div>

        {/* Navegação Visão Geral */}
        <div className="p-2 space-y-0.5 border-b border-white/10">
          <button
            type="button"
            onClick={() => { setSelectedProjectId(null); setOverviewTab('painel'); }}
            className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-bold transition ${
              !selectedProjectId && overviewTab === 'painel'
                ? 'bg-[#007B9E] text-white'
                : 'text-slate-300 hover:bg-white/10'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" /> Visão Geral
          </button>
          <button
            type="button"
            onClick={() => { setSelectedProjectId(null); setOverviewTab('gestao_financeira'); }}
            className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-bold transition ${
              !selectedProjectId && overviewTab === 'gestao_financeira'
                ? 'bg-[#007B9E] text-white'
                : 'text-slate-300 hover:bg-white/10'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" /> Gestão Financeira
          </button>
          <button
            type="button"
            onClick={() => { setSelectedProjectId(null); setOverviewTab('gestao_prazos'); }}
            className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-bold transition ${
              !selectedProjectId && overviewTab === 'gestao_prazos'
                ? 'bg-[#007B9E] text-white'
                : 'text-slate-300 hover:bg-white/10'
            }`}
          >
            <Clock className="w-3.5 h-3.5" /> Gestão de Prazos
          </button>
          <button
            type="button"
            onClick={() => { setSelectedProjectId(null); setOverviewTab('gestao_mdo'); }}
            className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-bold transition ${
              !selectedProjectId && overviewTab === 'gestao_mdo'
                ? 'bg-[#007B9E] text-white'
                : 'text-slate-300 hover:bg-white/10'
            }`}
          >
            <Wallet className="w-3.5 h-3.5" /> Gestão de Mão de Obra
          </button>
        </div>

        {/* Lista de Obras */}
        <div className="p-2 flex-1 flex flex-col min-h-0">
          <div className="flex items-center justify-between px-1 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Obras ({projects.length})
            </span>
            <button
              type="button"
              onClick={() => setShowNewModal(true)}
              className="text-[10px] font-black bg-[#0050A5] hover:bg-[#007B9E] text-white px-2 py-0.5 rounded flex items-center gap-0.5"
            >
              <Plus className="w-3 h-3" /> Nova
            </button>
          </div>

          <div className="relative mb-1.5">
            <Search className="w-3 h-3 text-slate-400 absolute left-2 top-2" />
            <input
              type="text"
              placeholder="Buscar obra..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="dark-field w-full bg-white/10 text-white placeholder-slate-400 text-[11px] rounded pl-6 pr-2 py-1 focus:outline-none focus:ring-1 focus:ring-[#00A2C9]"
            />
          </div>

          <div className="space-y-0.5 overflow-y-auto flex-1 pr-0.5">
            {filteredProjects.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => { setSelectedProjectId(p.id); setProjectTab('onepage'); }}
                className={`w-full text-left px-2.5 py-1.5 rounded-lg transition ${
                  selectedProjectId === p.id
                    ? 'bg-white/15 text-white border-l-2 border-[#00A2C9]'
                    : 'text-slate-300 hover:bg-white/5'
                }`}
              >
                <div className="text-xs font-bold truncate">{p.nickname}</div>
                <div className="text-[9px] text-slate-400 truncate">{p.stage}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="p-2 border-t border-white/10">
          <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mb-1">
            <User className="w-3 h-3" /> Usuário ativo:
          </div>
          <input
            type="text"
            value={activeUser}
            onChange={(e) => setActiveUser(e.target.value)}
            className="dark-field w-full bg-white/10 text-white text-[11px] font-bold rounded px-2 py-1"
          />
        </div>
      </aside>

      {/* ÁREA PRINCIPAL */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* TOPBAR COMPACTA (ALTO CONTRASTE NO CELULAR) */}
        <header className="bg-[#041028] md:bg-white text-white md:text-slate-950 border-b border-slate-800 md:border-slate-300 px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-1.5 sticky top-0 z-30 shadow-xs">
          <div className="flex items-center gap-1.5 min-w-0">
            <div className="flex md:hidden items-center gap-1.5">
              <div className="w-7 h-7 rounded bg-[#007B9E] text-white font-black text-xs flex items-center justify-center shrink-0">
                LT
              </div>
              <select
                value={
                  selectedProjectId ||
                  (overviewTab === 'gestao_financeira'
                    ? '__gestao_financeira__'
                    : overviewTab === 'gestao_prazos'
                    ? '__gestao_prazos__'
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
                  } else if (val === '__gestao_mdo__') {
                    setSelectedProjectId(null);
                    setOverviewTab('gestao_mdo');
                  } else {
                    setSelectedProjectId(val);
                    setProjectTab('onepage');
                  }
                }}
                className="dark-field text-xs font-black border border-cyan-400/50 rounded px-2 py-1 bg-[#0d1f44] text-white max-w-[185px]"
              >
                <option value="__overview__">📊 Visão Geral</option>
                <option value="__gestao_financeira__">📈 Gestão Financeira</option>
                <option value="__gestao_prazos__">⏱️ Gestão de Prazos</option>
                <option value="__gestao_mdo__">💼 Gestão Mão de Obra</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>🏊 {p.nickname}</option>
                ))}
              </select>
            </div>

            <div className="hidden md:flex items-center gap-2 min-w-0">
              {activeProject ? (
                <>
                  <button
                    type="button"
                    onClick={() => setSelectedProjectId(null)}
                    className="p-1 rounded hover:bg-slate-100 text-slate-600"
                    title="Voltar para Visão Geral"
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
                    {overviewTab === 'gestao_financeira'
                      ? 'Gestão Financeira (DRE Consolidado)'
                      : overviewTab === 'gestao_prazos'
                      ? 'Gestão de Prazos (Consolidado por Obra)'
                      : overviewTab === 'gestao_mdo'
                      ? 'Gestão de Mão de Obra (Conta-Corrente)'
                      : 'Visão Geral da Carteira'}
                  </h1>
                  <div className="text-[10px] text-slate-600">Lazertec Piscinas • Concreto Armado & Engenharia</div>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setShowNewModal(true)}
              className="md:hidden bg-[#007B9E] hover:bg-[#006482] text-white px-2 py-1 rounded text-[11px] font-black flex items-center gap-0.5"
            >
              <Plus className="w-3.5 h-3.5" /> Obra
            </button>

            {activeProject && (
              <button
                type="button"
                onClick={() => setDeleteTarget(activeProject)}
                className="text-[11px] font-bold text-rose-200 md:text-rose-700 hover:bg-rose-950/60 md:hover:bg-rose-50 border border-rose-400/50 md:border-rose-300 px-2 py-1 rounded-lg flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Excluir Obra</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowSupabaseModal(true)}
              className={`text-[11px] font-bold px-2 py-1 rounded-lg border flex items-center gap-1 transition ${
                supabaseCfg.connected
                  ? 'bg-emerald-600 md:bg-emerald-50 text-white md:text-emerald-800 border-emerald-400 md:border-emerald-300'
                  : 'bg-amber-500 md:bg-amber-50 text-slate-950 md:text-amber-900 border-amber-400 md:border-amber-300'
              }`}
            >
              {supabaseCfg.connected ? <Cloud className="w-3.5 h-3.5" /> : <CloudOff className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">
                {isSyncing ? 'Sincronizando...' : supabaseCfg.connected ? 'Supabase Online' : 'Modo Local (Conectar)'}
              </span>
            </button>
          </div>
        </header>

        {/* SUB-NAVEGAÇÃO */}
        {!activeProject ? (
          <div className="bg-white border-b border-slate-300 px-2 flex items-center gap-1 overflow-x-auto">
            <button
              type="button"
              onClick={() => setOverviewTab('painel')}
              className={`py-1.5 px-2 text-xs font-black border-b-2 transition flex items-center gap-1 whitespace-nowrap ${
                overviewTab === 'painel'
                  ? 'border-[#0050A5] text-[#0050A5] bg-blue-50/60'
                  : 'border-transparent text-slate-600 hover:text-slate-950'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" /> Painel Geral
            </button>
            <button
              type="button"
              onClick={() => setOverviewTab('gestao_financeira')}
              className={`py-1.5 px-2 text-xs font-black border-b-2 transition flex items-center gap-1 whitespace-nowrap ${
                overviewTab === 'gestao_financeira'
                  ? 'border-[#0050A5] text-[#0050A5] bg-blue-50/60'
                  : 'border-transparent text-slate-600 hover:text-slate-950'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" /> Gestão Financeira
            </button>
            <button
              type="button"
              onClick={() => setOverviewTab('gestao_prazos')}
              className={`py-1.5 px-2 text-xs font-black border-b-2 transition flex items-center gap-1 whitespace-nowrap ${
                overviewTab === 'gestao_prazos'
                  ? 'border-[#0050A5] text-[#0050A5] bg-blue-50/60'
                  : 'border-transparent text-slate-600 hover:text-slate-950'
              }`}
            >
              <Clock className="w-3.5 h-3.5" /> Gestão de Prazos
            </button>
            <button
              type="button"
              onClick={() => setOverviewTab('gestao_mdo')}
              className={`py-1.5 px-2 text-xs font-black border-b-2 transition flex items-center gap-1 whitespace-nowrap ${
                overviewTab === 'gestao_mdo'
                  ? 'border-[#0050A5] text-[#0050A5] bg-blue-50/60'
                  : 'border-transparent text-slate-600 hover:text-slate-950'
              }`}
            >
              <Wallet className="w-3.5 h-3.5" /> Gestão de Mão de Obra
            </button>
          </div>
        ) : (
          <div className="bg-white border-b border-slate-300 px-1.5 overflow-x-auto">
            <div className="flex items-center gap-0.5 min-w-max">
              {projectTabs.map((t) => {
                const Icon = t.icon;
                const isActive = projectTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setProjectTab(t.id)}
                    className={`py-1.5 px-2 text-[11px] font-black border-b-2 transition flex items-center gap-1 whitespace-nowrap ${
                      isActive
                        ? 'border-[#0050A5] text-[#0050A5] bg-blue-50/60'
                        : 'border-transparent text-slate-600 hover:text-slate-950'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" /> {t.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* CONTEÚDO PRINCIPAL */}
        <main className="p-2 sm:p-2.5 flex-1 overflow-y-auto">
          {!activeProject ? (
            overviewTab === 'painel' ? (
              <OverviewPanel
                projects={filteredProjects}
                onSelectProject={(id) => { setSelectedProjectId(id); setProjectTab('onepage'); }}
                onRequestDeleteProject={(p) => setDeleteTarget(p)}
                onOpenDrillDown={(key) => setDrillDownMetric(key)}
              />
            ) : overviewTab === 'gestao_financeira' ? (
              <GestaoFinanceiraView
                projects={filteredProjects}
                onOpenProjectTab={(id, tab) => {
                  setSelectedProjectId(id);
                  setProjectTab(tab);
                }}
              />
            ) : overviewTab === 'gestao_prazos' ? (
              <GestaoPrazosView
                projects={filteredProjects}
                onOpenProjectTab={(id, tab) => {
                  setSelectedProjectId(id);
                  setProjectTab(tab);
                }}
              />
            ) : (
              <GestaoMaoDeObraView
                projects={projects}
                updateProjectById={updateProjectById}
                contractorPayments={contractorPayments}
                addContractorPayment={(cp) => setContractorPayments((prev) => [cp, ...prev])}
                deleteContractorPayment={(id) => setContractorPayments((prev) => prev.filter((x) => x.id !== id))}
                allContractorNames={allContractorNames}
              />
            )
          ) : (
            <>
              {projectTab === 'onepage' && (
                <TabOnePage
                  project={activeProject}
                  updateProject={(patch) => updateProjectById(activeProject.id, patch)}
                  onNavigateTab={setProjectTab}
                  onOpenDrillDown={(key) => setDrillDownMetric(key)}
                  onPreviewAttachment={(doc) => setPreviewDoc(doc)}
                />
              )}
              {projectTab === 'cadastro' && (
                <TabDadosCadastrais
                  project={activeProject}
                  updateProject={(patch) => updateProjectById(activeProject.id, patch)}
                />
              )}
              {projectTab === 'venda' && (
                <TabVenda
                  project={activeProject}
                  updateProject={(patch) => updateProjectById(activeProject.id, patch)}
                  onAttachFile={(field, e) => handleAttachProjectFile(activeProject, field, e)}
                  onPreviewAttachment={(doc) => setPreviewDoc(doc)}
                />
              )}
              {projectTab === 'mdo' && (
                <TabMaoDeObra
                  project={activeProject}
                  updateProject={(patch) => updateProjectById(activeProject.id, patch)}
                  allContractorNames={allContractorNames}
                  onOpenGestaoMdo={() => {
                    setSelectedProjectId(null);
                    setOverviewTab('gestao_mdo');
                  }}
                />
              )}
              {projectTab === 'materiais' && (
                <TabSupplyItems
                  project={activeProject}
                  updateProject={(patch) => updateProjectById(activeProject.id, patch)}
                  field="materials"
                  title="Materiais"
                />
              )}
              {projectTab === 'solicitacao' && (
                <TabSolicitacaoMaterial
                  project={activeProject}
                  updateProject={(patch) => updateProjectById(activeProject.id, patch)}
                  activeUser={activeUser}
                />
              )}
              {projectTab === 'equipamentos' && (
                <TabSupplyItems
                  project={activeProject}
                  updateProject={(patch) => updateProjectById(activeProject.id, patch)}
                  field="equipment"
                  title="Equipamentos"
                />
              )}
              {projectTab === 'checklist' && (
                <TabChecklist
                  project={activeProject}
                  updateProject={(patch) => updateProjectById(activeProject.id, patch)}
                  activeUser={activeUser}
                />
              )}
              {projectTab === 'contabilidade' && (
                <TabContabilidade
                  project={activeProject}
                  updateProject={(patch) => updateProjectById(activeProject.id, patch)}
                />
              )}
              {projectTab === 'dre' && <TabDRE project={activeProject} />}
            </>
          )}
        </main>
      </div>

      {/* MODAL DRILL-DOWN */}
      {drillDownMetric && (
        <DrillDownModal
          metricKey={drillDownMetric}
          projects={projects}
          singleProject={activeProject}
          onClose={() => setDrillDownMetric(null)}
          onJumpToProjectTab={(projId, tab) => {
            setSelectedProjectId(projId);
            setProjectTab(tab);
          }}
        />
      )}

      {/* MODAL VISUALIZAR ANEXO */}
      {previewDoc && (
        <AttachmentPreviewModal
          docInfo={previewDoc}
          onClose={() => setPreviewDoc(null)}
          onAttachFile={
            activeProject ? (field, e) => handleAttachProjectFile(activeProject, field, e) : null
          }
        />
      )}

      {/* MODAL NOVA OBRA */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-3">
          <form onSubmit={handleCreateProject} className="bg-white rounded-xl p-4 w-full max-w-sm space-y-3 shadow-2xl">
            <h3 className="text-sm font-black text-slate-900">Cadastrar Nova Obra</h3>
            <input
              type="text"
              autoFocus
              placeholder="Apelido da obra (ex: Residência Tatuapé)"
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2 font-bold"
              required
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowNewModal(false)} className="px-3 py-1.5 text-xs font-bold text-slate-600 rounded-lg hover:bg-slate-100">
                Cancelar
              </button>
              <button type="submit" className="px-4 py-1.5 text-xs font-black text-white bg-[#0050A5] hover:bg-[#003f82] rounded-lg">
                Criar Obra
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL CONFIRMAR EXCLUSÃO DE OBRA */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-3">
          <div className="bg-white rounded-xl p-4 w-full max-w-sm space-y-3 shadow-2xl border border-rose-200">
            <div className="flex items-center gap-2 text-rose-600">
              <AlertTriangle className="w-5 h-5" />
              <h3 className="text-sm font-black">Excluir Obra Permanentemente?</h3>
            </div>
            <p className="text-xs text-slate-600">
              Você está prestes a excluir a obra <strong className="text-slate-900">{deleteTarget.nickname}</strong>.
              Ela será removida deste dispositivo e do Supabase (se conectado).
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setDeleteTarget(null)} className="px-3 py-1.5 text-xs font-bold text-slate-600 rounded-lg hover:bg-slate-100">
                Cancelar
              </button>
              <button type="button" onClick={confirmDeleteProject} className="px-4 py-1.5 text-xs font-black text-white bg-rose-600 hover:bg-rose-700 rounded-lg">
                Sim, Excluir Obra
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CONFIGURAÇÃO SUPABASE */}
      {showSupabaseModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-3">
          <div className="bg-white rounded-xl p-4 w-full max-w-md space-y-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                <Database className="w-4 h-4 text-[#007B9E]" /> Conexão Supabase (Nuvem)
              </h3>
              <button type="button" onClick={() => setShowSupabaseModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2">
              <div>
                <label className="text-[10px] font-bold text-slate-600">Project URL (ex: https://xyz.supabase.co)</label>
                <input
                  type="text"
                  value={sbUrlInput}
                  onChange={(e) => setSbUrlInput(e.target.value)}
                  placeholder="https://seu-projeto.supabase.co"
                  className="w-full text-xs border border-slate-300 rounded px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-600">Anon Public Key</label>
                <input
                  type="password"
                  value={sbKeyInput}
                  onChange={(e) => setSbKeyInput(e.target.value)}
                  placeholder="eyJhbGciOi..."
                  className="w-full text-xs border border-slate-300 rounded px-2.5 py-1.5"
                />
              </div>
            </div>
            {sbStatusMsg && (
              <div className="text-[11px] font-bold p-2 rounded bg-slate-50 border border-slate-200 text-slate-700">
                {sbStatusMsg}
              </div>
            )}
            <div className="flex flex-wrap gap-2 justify-end">
              {supabaseCfg.connected && (
                <button
                  type="button"
                  onClick={handlePushAllToCloud}
                  className="px-3 py-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center gap-1"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Enviar Obras Locais para Nuvem
                </button>
              )}
              <button
                type="button"
                onClick={handleTestAndConnectSupabase}
                className="px-4 py-1.5 text-xs font-black bg-[#0050A5] hover:bg-[#003f82] text-white rounded-lg"
              >
                Testar e Conectar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}