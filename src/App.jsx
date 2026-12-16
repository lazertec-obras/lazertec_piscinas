import React, { useState, useEffect, useMemo, useRef } from 'react';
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
  Send,
  LogOut,
  Lock,
  ShieldCheck,
  History
} from 'lucide-react';

// ============================================================================
// CONFIGURAÇÕES SUPABASE (COLE SUAS CHAVES ABAIXO AO PUBLICAR NO STACKBLITZ)
// ============================================================================
const DEFAULT_SUPABASE_URL = 'https://nojtlsfhpuesvhhfsbhy.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5vanRsc2ZocHVlc3ZoaGZzYmh5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY4Njc0MjMsImV4cCI6MjExMjQ0MzQyM30.E7aTiOmFuNJV6qV1_oJZmLOnbQjYBSYFHl26LGEXJGw';
const DEFAULT_GEMINI_API_KEY = '';
const APP_VERSION = 'v2.13';

const STORAGE_KEYS = {
  PROJECTS: 'lazertec_erp_projects_v2',
  CONTRACTOR_PAYMENTS: 'lazertec_erp_contractor_payments_v1',
  SUPABASE_CFG: 'lazertec_erp_supabase_cfg_v2',
  ACTIVE_USER: 'lazertec_erp_active_user_v1',
  GEMINI_KEY: 'lazertec_erp_gemini_key_v1',
  AUTH_SESSION: 'lazertec_erp_auth_session_v1',
  ACCESS_LOGS: 'lazertec_erp_access_logs_v1'
};

// ============================================================================
// CONSTANTES DE NEGÓCIO, PERFIS E DADOS INICIAIS
// ============================================================================
const STAGES = [
  'Pré-Obra / Projeto',
  'Escavação',
  'Ferragem e Caixaria',
  'Concretagem',
  'Impermeabilização',
  'Hidráulica e Elétrica',
  'Revestimento e Borda',
  'Casa de Máquinas / Equipamentos',
  'Acabamento e Limpeza',
  'Concluída'
];

const ITEM_STATUSES = ['A Comprar', 'Comprado Não Entregue', 'Entregue'];

const SYSTEM_USERS = [
  {
    id: 'diretoria-guilherme',
    login: 'Diretoria: Guilherme',
    password: '123mudar',
    isMaster: true,
    allProjects: true,
    canViewGestaoMdo: true,
    matchName: '',
    checklistFilter: null,
    allowedTabs: [
      'onepage',
      'cadastro',
      'venda',
      'mdo',
      'materiais',
      'solicitacao',
      'equipamentos',
      'checklist',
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
    matchName: '',
    checklistFilter: null,
    allowedTabs: ['cadastro', 'materiais', 'solicitacao', 'equipamentos', 'checklist']
  },
  {
    id: 'empreiteiro-ismael',
    login: 'Empreiteiro: Ismael',
    password: '123mudar',
    isMaster: false,
    allProjects: false,
    canViewGestaoMdo: true,
    matchName: 'Ismael',
    checklistFilter: null,
    allowedTabs: ['cadastro', 'solicitacao', 'checklist']
  },
  {
    id: 'empreiteiro-nino',
    login: 'Empreiteiro: Nino',
    password: '123mudar',
    isMaster: false,
    allProjects: false,
    canViewGestaoMdo: true,
    matchName: 'Nino',
    checklistFilter: null,
    allowedTabs: ['cadastro', 'solicitacao', 'checklist']
  },
  {
    id: 'montagem-aristeu',
    login: 'Montagem: Aristeu',
    password: '123mudar',
    isMaster: false,
    allProjects: false,
    canViewGestaoMdo: true,
    matchName: 'Aristeu',
    checklistFilter: 'Revestimento',
    allowedTabs: ['cadastro', 'solicitacao', 'equipamentos', 'checklist']
  },
  {
    id: 'revestimento-lucicleuson',
    login: 'Revestimento: Lucicleuson',
    password: '123mudar',
    isMaster: false,
    allProjects: false,
    canViewGestaoMdo: true,
    matchName: 'Lucicleuson',
    checklistFilter: 'Revestimento',
    allowedTabs: ['cadastro', 'solicitacao', 'checklist']
  }
];

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function normalizeText(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function cleanSupabaseUrl(url) {
  return String(url || '').trim().replace(/\/+$/, '');
}

function formatBRL(val) {
  const num = Number(val) || 0;
  return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatCompactBRL(val) {
  const num = Number(val) || 0;
  const abs = Math.abs(num);
  if (abs >= 1000000) return `R$ ${(num / 1000000).toFixed(1)}M`;
  if (abs >= 1000) return `R$ ${(num / 1000).toFixed(0)}k`;
  return formatBRL(num);
}

function formatDateBR(iso) {
  if (!iso) return '—';
  const clean = String(iso).slice(0, 10);
  const parts = clean.split('-');
  if (parts.length !== 3) return clean;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function formatDateTimeBR(iso) {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    return d.toLocaleString('pt-BR');
  } catch {
    return String(iso);
  }
}

function addCalendarDays(isoDate, days) {
  if (!isoDate) return '';
  const d = new Date(`${isoDate.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  d.setDate(d.getDate() + (Number(days) || 0));
  return d.toISOString().slice(0, 10);
}

function addBusinessDays(isoDate, days) {
  if (!isoDate) return '';
  const d = new Date(`${isoDate.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  let remaining = Math.max(0, Number(days) || 0);
  while (remaining > 0) {
    d.setDate(d.getDate() + 1);
    const dow = d.getDay();
    if (dow !== 0 && dow !== 6) remaining -= 1;
  }
  return d.toISOString().slice(0, 10);
}

function countCalendarDaysBetween(startIso, endIso) {
  if (!startIso || !endIso) return 0;
  const a = new Date(`${startIso.slice(0, 10)}T12:00:00`);
  const b = new Date(`${endIso.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return 0;
  return Math.max(0, Math.round((b - a) / (1000 * 60 * 60 * 24)));
}

function countBusinessDaysBetween(startIso, endIso) {
  if (!startIso || !endIso) return 0;
  const a = new Date(`${startIso.slice(0, 10)}T12:00:00`);
  const b = new Date(`${endIso.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime()) || b <= a) return 0;
  let count = 0;
  const cur = new Date(a);
  while (cur < b) {
    cur.setDate(cur.getDate() + 1);
    const dow = cur.getDay();
    if (dow !== 0 && dow !== 6) count += 1;
  }
  return count;
}

function getProjectLaborGroups(project) {
  if (Array.isArray(project.laborGroups) && project.laborGroups.length > 0) {
    return project.laborGroups;
  }
  return ['Obra Civil', 'Revestimento', 'Casa de Máquinas'];
}

function calcContractorBudget(project, group) {
  const base = Number(project.laborBudgets?.[group]) || 0;
  const additives = (project.laborAdditives || [])
    .filter((a) => a.group === group)
    .reduce((s, a) => s + (Number(a.amount) || 0), 0);
  const paid = (project.laborPayments || [])
    .filter((lp) => lp.group === group)
    .reduce((s, lp) => s + (Number(lp.amount) || 0), 0);
  const totalBudget = base + additives;
  const balance = Math.max(0, totalBudget - paid);
  const pct = totalBudget > 0 ? Math.min(100, (paid / totalBudget) * 100) : 0;
  return { base, additives, totalBudget, paid, balance, pct };
}

function getSupplyRowTotal(item) {
  if (item.unitPrice !== undefined && item.unitPrice !== null && item.unitPrice !== '') {
    const q = Number(item.quantity);
    const qty = Number.isFinite(q) && q > 0 ? q : 1;
    return qty * (Number(item.unitPrice) || 0);
  }
  return Number(item.total) || 0;
}

function calcProjectMetrics(project) {
  const baseSale = Number(project.baseSale) || 0;
  const saleAdditives = (project.saleAdditives || []).reduce((s, a) => {
    const val = Number(a.amount) || 0;
    return a.type === 'deducao' ? s - val : s + val;
  }, 0);
  const grossSale = Math.max(0, baseSale + saleAdditives);
  const taxRate = Number(project.taxRate) || 0;
  const estimatedTax = grossSale * (taxRate / 100);
  const netSale = grossSale - estimatedTax;

  const received = (project.receipts || []).reduce((s, r) => s + (Number(r.amount) || 0), 0);
  const balanceToReceive = Math.max(0, grossSale - received);

  const materials = project.materials || [];
  const equipment = project.equipment || [];

  const matActual = materials
    .filter((i) => i.status !== 'A Comprar')
    .reduce((s, i) => s + getSupplyRowTotal(i), 0);
  const matForecast = materials
    .filter((i) => i.status === 'A Comprar')
    .reduce((s, i) => s + getSupplyRowTotal(i), 0);

  const eqActual = equipment
    .filter((i) => i.status !== 'A Comprar')
    .reduce((s, i) => s + getSupplyRowTotal(i), 0);
  const eqForecast = equipment
    .filter((i) => i.status === 'A Comprar')
    .reduce((s, i) => s + getSupplyRowTotal(i), 0);

  const groups = getProjectLaborGroups(project);
  let laborTotalBudget = 0;
  let laborPaid = 0;
  let laborForecast = 0;
  groups.forEach((g) => {
    const b = calcContractorBudget(project, g);
    laborTotalBudget += b.totalBudget;
    laborPaid += b.paid;
    laborForecast += b.balance;
  });

  const civilLaborPaid = (project.laborPayments || [])
    .filter((lp) => normalizeText(lp.group).includes('civil'))
    .reduce((s, lp) => s + (Number(lp.amount) || 0), 0);

  const actualCosts = matActual + eqActual + laborPaid;
  const materialEquipForecast = matForecast + eqForecast;
  const forecastCosts = materialEquipForecast + laborForecast;
  const totalCosts = actualCosts + forecastCosts;

  const invoices = project.invoices || [];
  const totalServiceNF = invoices
    .filter((nf) => nf.type === 'servico')
    .reduce((s, nf) => s + (Number(nf.amount) || 0), 0);
  const totalProductNF = invoices
    .filter((nf) => nf.type === 'produto')
    .reduce((s, nf) => s + (Number(nf.amount) || 0), 0);
  const totalInvoiced = totalServiceNF + totalProductNF;
  const totalInvoiceTax = invoices.reduce((s, nf) => s + (Number(nf.taxAmount) || 0), 0);

  const today = todayISO();
  const daysTotal =
    project.startDate && project.dueDate
      ? Math.max(1, countCalendarDaysBetween(project.startDate, project.dueDate))
      : Math.max(1, Number(project.deadlineDays) || 60);
  const daysElapsed = project.startDate ? countCalendarDaysBetween(project.startDate, today) : 0;
  const pctSchedule = Math.min(100, Math.round((daysElapsed / daysTotal) * 100));
  const isOverdue = Boolean(
    project.dueDate && today > project.dueDate && project.stage !== 'Concluída'
  );
  const daysOverdue = isOverdue ? countCalendarDaysBetween(project.dueDate, today) : 0;

  const checklist = project.checklist || [];
  const checklistTotal = checklist.length;
  const checklistDone = checklist.filter((c) => c.done).length;
  const pctChecklist = checklistTotal > 0 ? Math.round((checklistDone / checklistTotal) * 100) : 0;

  return {
    baseSale,
    saleAdditives,
    grossSale,
    estimatedTax,
    netSale,
    received,
    balanceToReceive,
    pctReceived: grossSale > 0 ? (received / grossSale) * 100 : 0,
    matActual,
    matForecast,
    eqActual,
    eqForecast,
    laborTotalBudget,
    laborPaid,
    laborForecast,
    civilLaborPaid,
    actualCosts,
    pctActualCosts: grossSale > 0 ? (actualCosts / grossSale) * 100 : 0,
    materialEquipForecast,
    forecastCosts,
    totalCosts,
    pctTotalCosts: grossSale > 0 ? (totalCosts / grossSale) * 100 : 0,
    pctCivilMdo: grossSale > 0 ? (civilLaborPaid / grossSale) * 100 : 0,
    totalServiceNF,
    totalProductNF,
    totalInvoiced,
    totalInvoiceTax,
    daysTotal,
    daysElapsed,
    pctSchedule,
    isOverdue,
    daysOverdue,
    checklistTotal,
    checklistDone,
    pctChecklist
  };
}

function userCanAccessProject(user, project) {
  if (!user) return false;
  if (user.isMaster || user.allProjects) return true;
  const target = normalizeText(user.matchName);
  if (!target) return false;
  const contractors = Object.values(project.laborContractors || {}).map(normalizeText);
  return contractors.some((c) => c.includes(target));
}

function createEmptyProject(nickname) {
  const start = todayISO();
  return {
    id: `obra-${Date.now()}`,
    nickname: nickname || 'Nova Obra Lazertec',
    client: '',
    manager: 'Eng. Roberto',
    address: '',
    neighborhood: 'São Paulo - SP',
    stage: STAGES[0],
    poolType: 'Concreto Armado',
    dimensions: '8,00m x 4,00m x 1,40m',
    channel: 'Indicação / Site',
    notes: '',
    startDate: start,
    deadlineDays: 60,
    deadlineType: 'corridos',
    dueDate: addCalendarDays(start, 60),
    baseSale: 0,
    taxRate: 8,
    saleAdditives: [],
    receipts: [],
    laborGroups: ['Obra Civil', 'Revestimento', 'Casa de Máquinas'],
    laborBudgets: { 'Obra Civil': 0, Revestimento: 0, 'Casa de Máquinas': 0 },
    laborContractors: { 'Obra Civil': '', Revestimento: '', 'Casa de Máquinas': '' },
    laborDates: {},
    laborAdditives: [],
    laborPayments: [],
    materials: [],
    equipment: [],
    materialRequests: [],
    checklist: [
      { id: `ck-init-1-${Date.now()}`, stage: 'Pré-Obra', text: 'Locação e conferência de gabarito', done: false, checker: '', date: '', subitems: [] },
      { id: `ck-init-2-${Date.now()}`, stage: 'Estrutura', text: 'Conferência de ferragem dupla e cobrimento', done: false, checker: '', date: '', subitems: [] },
      { id: `ck-init-3-${Date.now()}`, stage: 'Instalações', text: 'Teste de estanqueidade das tubulações', done: false, checker: '', date: '', subitems: [] },
      { id: `ck-init-4-${Date.now()}`, stage: 'Revestimento', text: 'Regularização e impermeabilização curada', done: false, checker: '', date: '', subitems: [] }
    ],
    invoices: [],
    andamentoHistorico: [
      { id: `and-init-${Date.now()}`, date: start, stage: STAGES[0], description: 'Cadastro inicial da obra no sistema' }
    ],
    attachments: {},
    attachmentFiles: {}
  };
}

const INITIAL_PROJECTS = [
  {
    id: 'obra-jardins-01',
    nickname: 'Residência Jardins — Família Mendes',
    client: 'Dr. Carlos Mendes',
    manager: 'Eng. Roberto',
    address: 'Rua Oscar Freire, 1420',
    neighborhood: 'Jardins — São Paulo/SP',
    stage: 'Revestimento e Borda',
    poolType: 'Concreto Armado c/ Prainha e Spa',
    dimensions: '10,00m x 4,50m x 1,45m',
    channel: 'Arquiteto Parceiro',
    notes: 'Piscina com borda infinita lateral, iluminação LED RGB e aquecimento trocador de calor.',
    startDate: '2026-10-15',
    deadlineDays: 75,
    deadlineType: 'corridos',
    dueDate: '2026-12-29',
    baseSale: 185000,
    taxRate: 8,
    saleAdditives: [
      { id: 'sa-1', date: '2026-11-05', type: 'aditivo', reference: 'Aditivo Banco Hidromassagem Spa', amount: 14500 }
    ],
    receipts: [
      { id: 'rec-1', date: '2026-10-16', description: 'Sinal Contrato (40%)', amount: 74000 },
      { id: 'rec-2', date: '2026-11-18', description: 'Conclusão Concretagem (30%)', amount: 55500 },
      { id: 'rec-3', date: '2026-12-05', description: 'Aditivo Spa + Parcela Impermeabilização', amount: 34500 }
    ],
    laborGroups: ['Obra Civil', 'Revestimento', 'Casa de Máquinas'],
    laborBudgets: {
      'Obra Civil': 34000,
      Revestimento: 12500,
      'Casa de Máquinas': 6800
    },
    laborContractors: {
      'Obra Civil': 'Ismael',
      Revestimento: 'Lucicleuson',
      'Casa de Máquinas': 'Aristeu'
    },
    laborDates: {
      'Obra Civil': { start: '2026-10-18', end: '2026-11-25' },
      Revestimento: { start: '2026-12-02', end: '2026-12-20' },
      'Casa de Máquinas': { start: '2026-12-15', end: '2026-12-26' }
    },
    laborAdditives: [
      { id: 'la-1', date: '2026-11-06', group: 'Obra Civil', contractorName: 'Ismael', description: 'Execução banco spa', amount: 2800 }
    ],
    laborPayments: [
      { id: 'lp-1', date: '2026-10-30', group: 'Obra Civil', contractorName: 'Ismael', description: 'Medição Escavação e Ferragem', amount: 16000 },
      { id: 'lp-2', date: '2026-11-22', group: 'Obra Civil', contractorName: 'Ismael', description: 'Medição Concretagem Monolítica', amount: 18000 },
      { id: 'lp-3', date: '2026-12-10', group: 'Revestimento', contractorName: 'Lucicleuson', description: 'Adiantamento assentamento pastilhas', amount: 6000 }
    ],
    materials: [
      { id: 'mat-1', date: '2026-10-20', deliveryDate: '2026-10-22', item: 'Aço CA-50 10mm e 8mm (Malha Dupla)', supplier: 'Gerdau Comercial', status: 'Entregue', quantity: 1, unitPrice: 11400, total: 11400 },
      { id: 'mat-2', date: '2026-11-12', deliveryDate: '2026-11-12', item: 'Concreto Usinado FCK 30 Impermeável (28m³)', supplier: 'Polimix Concreto', status: 'Entregue', quantity: 28, unitPrice: 540, total: 15120 },
      { id: 'mat-3', date: '2026-11-28', deliveryDate: '2026-12-01', item: 'Impermeabilizante Cristalizante + Tela Poliéster', supplier: 'Vedacit / Sika', status: 'Entregue', quantity: 1, unitPrice: 4350, total: 4350 },
      { id: 'mat-4', date: '', deliveryDate: '', item: 'Rejunte Epóxi Piscina Azul Caribe (18 baldes)', supplier: 'Portobello Shop', status: 'A Comprar', quantity: 18, unitPrice: 195, total: 3510 }
    ],
    equipment: [
      { id: 'eq-1', date: '2026-11-25', deliveryDate: '2026-11-29', item: 'Filtro Jacuzzi 19TP + Motobomba 1CV', supplier: 'Jacuzzi Brasil', status: 'Entregue', quantity: 1, unitPrice: 4890, total: 4890 },
      { id: 'eq-2', date: '2026-12-04', deliveryDate: '2026-12-18', item: 'Trocador de Calor Inverter 60.000 BTU', supplier: 'Nautilus / Sodramar', status: 'Comprado Não Entregue', quantity: 1, unitPrice: 11200, total: 11200 },
      { id: 'eq-3', date: '', deliveryDate: '', item: 'Kit 4 Refletores LED RGB Inox + Central Wi-Fi', supplier: 'Sodramar', status: 'A Comprar', quantity: 1, unitPrice: 2650, total: 2650 }
    ],
    materialRequests: [],
    checklist: [
      { id: 'ck-1', stage: 'Pré-Obra', text: 'Gabarito, níveis e esquadro conferidos', done: true, checker: 'Eng. Roberto', date: '2026-10-18', subitems: [] },
      { id: 'ck-2', stage: 'Estrutura', text: 'Armadura dupla e espaçadores antes da concretagem', done: true, checker: 'Eng. Roberto', date: '2026-11-11', subitems: [] },
      { id: 'ck-3', stage: 'Instalações', text: 'Teste de pressão hidrostática (4 kgf/cm²)', done: true, checker: 'Aristeu', date: '2026-11-26', subitems: [] },
      {
        id: 'ck-4',
        stage: 'Revestimento',
        text: 'Assentamento de pastilhas e borda atérmica',
        done: false,
        checker: '',
        date: '',
        subitems: [
          { id: 'sub-1', text: 'Conferir alinhamento da linha d’água', done: true, checker: 'Lucicleuson', date: '2026-12-08' },
          { id: 'sub-2', text: 'Aplicar rejunte epóxi nas paredes e fundo', done: false, checker: '', date: '' }
        ]
      }
    ],
    invoices: [
      { id: 'nf-1', date: '2026-10-17', type: 'servico', number: 'NFS-1042', description: '1ª Medição Engenharia e Execução', amount: 74000, taxAmount: 5920, attachment: '' },
      { id: 'nf-2', date: '2026-11-19', type: 'servico', number: 'NFS-1089', description: '2ª Medição Estrutura Concreto Armado', amount: 55500, taxAmount: 4440, attachment: '' }
    ],
    andamentoHistorico: [
      { id: 'and-1', date: '2026-12-11', stage: 'Revestimento e Borda', description: 'Iniciado assentamento de pastilhas na prainha e paredes laterais' },
      { id: 'and-2', date: '2026-11-29', stage: 'Impermeabilização', description: 'Concluída 4ª demão cruzada de impermeabilizante e teste de lâmina d’água' },
      { id: 'and-3', date: '2026-11-12', stage: 'Concretagem', description: 'Concretagem monolítica fundo e paredes concluída sem juntas frias' }
    ],
    attachments: {},
    attachmentFiles: {}
  },
  {
    id: 'obra-mooca-02',
    nickname: 'Cobertura Mooca — Sr. Henrique',
    client: 'Henrique Vasconcelos',
    manager: 'Eng. Roberto',
    address: 'Rua da Mooca, 2890',
    neighborhood: 'Mooca — São Paulo/SP',
    stage: 'Hidráulica e Elétrica',
    poolType: 'Piscina Elevada Concreto Armado c/ Visor',
    dimensions: '6,50m x 3,20m x 1,30m',
    channel: 'Instagram @lazertec.piscinas',
    notes: 'Obra em cobertura com acesso por içamento e tratamento acústico na casa de máquinas.',
    startDate: '2026-11-10',
    deadlineDays: 55,
    deadlineType: 'corridos',
    dueDate: '2027-01-04',
    baseSale: 138000,
    taxRate: 8,
    saleAdditives: [],
    receipts: [
      { id: 'rec-m1', date: '2026-11-10', description: 'Entrada Contrato', amount: 55200 },
      { id: 'rec-m2', date: '2026-12-03', description: 'Parcela Estrutura', amount: 41400 }
    ],
    laborGroups: ['Obra Civil', 'Revestimento', 'Casa de Máquinas'],
    laborBudgets: {
      'Obra Civil': 26000,
      Revestimento: 9500,
      'Casa de Máquinas': 5500
    },
    laborContractors: {
      'Obra Civil': 'Nino',
      Revestimento: 'Lucicleuson',
      'Casa de Máquinas': 'Aristeu'
    },
    laborDates: {
      'Obra Civil': { start: '2026-11-12', end: '2026-12-12' },
      Revestimento: { start: '2026-12-18', end: '2026-12-30' },
      'Casa de Máquinas': { start: '2026-12-20', end: '2027-01-02' }
    },
    laborAdditives: [],
    laborPayments: [
      { id: 'lp-m1', date: '2026-11-28', group: 'Obra Civil', contractorName: 'Nino', description: '1ª Quinzena Formas e Ferragem', amount: 13000 }
    ],
    materials: [
      { id: 'mat-m1', date: '2026-11-14', deliveryDate: '2026-11-16', item: 'Tubulação PVC Soldável 50mm Tigre + Conexões', supplier: 'Telhanorte Pro', status: 'Entregue', quantity: 1, unitPrice: 3200, total: 3200 },
      { id: 'mat-m2', date: '', deliveryDate: '', item: 'Revestimento Hijau Natural 10x10 (34m²)', supplier: 'Palimanan', status: 'A Comprar', quantity: 34, unitPrice: 280, total: 9520 }
    ],
    equipment: [
      { id: 'eq-m1', date: '2026-12-02', deliveryDate: '2026-12-15', item: 'Gerador de Cloro a Base de Sal + Motobomba', supplier: 'Nautilus', status: 'Comprado Não Entregue', quantity: 1, unitPrice: 6450, total: 6450 }
    ],
    materialRequests: [],
    checklist: [
      { id: 'ck-m1', stage: 'Estrutura', text: 'Reforço estrutural laje e pilares de apoio', done: true, checker: 'Eng. Roberto', date: '2026-11-27', subitems: [] },
      { id: 'ck-m2', stage: 'Instalações', text: 'Ralos de fundo anti-aprisionamento instalados', done: false, checker: '', date: '', subitems: [] }
    ],
    invoices: [
      { id: 'nf-m1', date: '2026-11-11', type: 'servico', number: 'NFS-1071', description: 'Sinal Obra Cobertura Mooca', amount: 55200, taxAmount: 4416, attachment: '' }
    ],
    andamentoHistorico: [
      { id: 'and-m1', date: '2026-12-09', stage: 'Hidráulica e Elétrica', description: 'Passagem de tubulação de sucção, retorno e eletrodutos dos refletores' }
    ],
    attachments: {},
    attachmentFiles: {}
  }
];

const INITIAL_CONTRACTOR_LEDGER_PAYMENTS = [];

// ============================================================================
// COMPONENTES DE UI REUTILIZÁVEIS (BLOCO RETRÁTIL, ANÉIS, 9 KPIs, MODAIS)
// ============================================================================
function CollapsibleBlock({
  title,
  icon: Icon,
  iconClassName = 'text-[#0050A5]',
  darkHeader = false,
  defaultCollapsed = false,
  rightContent = null,
  bodyClassName = 'p-2.5',
  className = '',
  children
}) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);

  return (
    <div className={`bg-white border border-slate-300 rounded-xl overflow-hidden shadow-xs ${className}`}>
      <div
        className={`px-3 py-2 flex items-center justify-between gap-2 border-b ${
          darkHeader
            ? 'bg-[#041028] text-white border-slate-800'
            : 'bg-slate-50 text-[#041028] border-slate-200'
        }`}
      >
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          className="flex items-center gap-1.5 text-left min-w-0 flex-1 cursor-pointer"
        >
          <span
            className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
              darkHeader
                ? 'border-white/30 bg-white/10 text-cyan-300'
                : 'border-slate-300 bg-white text-[#0050A5]'
            }`}
          >
            {collapsed ? <Plus className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
          </span>
          {Icon && <Icon className={`w-3.5 h-3.5 shrink-0 ${iconClassName}`} />}
          <span className="text-xs font-black truncate">{title}</span>
        </button>
        {rightContent && <div className="shrink-0">{rightContent}</div>}
      </div>
      {!collapsed && <div className={bodyClassName}>{children}</div>}
    </div>
  );
}

function MiniRing({ pct = 0, color = '#0050A5', label = '', sublabel = '' }) {
  const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
  const r = 18;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-11 h-11 flex items-center justify-center">
        <svg className="w-11 h-11 -rotate-90" viewBox="0 0 44 44">
          <circle cx="22" cy="22" r={r} fill="none" stroke="#e2e8f0" strokeWidth="4" />
          <circle
            cx="22"
            cy="22"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="4"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            strokeLinecap="round"
          />
        </svg>
        <span className="absolute text-[9.5px] font-black text-slate-900">{Math.round(clamped)}%</span>
      </div>
      <div className="text-[10px] font-black text-slate-800 mt-0.5 leading-tight">{label}</div>
      {sublabel && <div className="text-[9px] text-slate-500 leading-tight">{sublabel}</div>}
    </div>
  );
}

function KpiStrip({ metrics, onOpenDrillDown, isOverview = false }) {
  const cards = [
    {
      key: 'grossSale',
      label: isOverview ? 'Venda Bruta Carteira' : 'Venda Bruta',
      value: formatBRL(metrics.grossSale),
      sub: `Líq.: ${formatCompactBRL(metrics.netSale)}`,
      tone: 'border-blue-300 bg-white text-[#041028]'
    },
    {
      key: 'received',
      label: 'Recebido',
      value: formatBRL(metrics.received),
      sub: `${metrics.pctReceived.toFixed(0)}% da venda`,
      tone: 'border-emerald-300 bg-emerald-50/60 text-emerald-950'
    },
    {
      key: 'balanceToReceive',
      label: 'Saldo a Receber',
      value: formatBRL(metrics.balanceToReceive),
      sub: 'A faturar/receber',
      tone: 'border-cyan-300 bg-cyan-50/60 text-cyan-950'
    },
    {
      key: 'actualCosts',
      label: 'Custos Realizados',
      value: formatBRL(metrics.actualCosts),
      sub: `${metrics.pctActualCosts.toFixed(0)}% da venda`,
      tone: 'border-rose-300 bg-rose-50/60 text-rose-950'
    },
    {
      key: 'materialEquipForecast',
      label: 'Prev. Mat/Equip',
      value: formatBRL(metrics.materialEquipForecast),
      sub: 'A Comprar',
      tone: 'border-amber-300 bg-amber-50/60 text-amber-950'
    },
    {
      key: 'laborForecast',
      label: 'Prev. Mão de Obra',
      value: formatBRL(metrics.laborForecast),
      sub: 'Saldo empreiteiros',
      tone: 'border-amber-300 bg-amber-50/60 text-amber-950'
    },
    {
      key: 'totalCosts',
      label: 'Custo Total Proj.',
      value: formatBRL(metrics.totalCosts),
      sub: `${metrics.pctTotalCosts.toFixed(0)}% da venda`,
      tone: 'border-slate-300 bg-white text-slate-950'
    },
    {
      key: 'civilMdo',
      label: 'MDO Civil Paga',
      value: formatBRL(metrics.civilLaborPaid),
      sub: `${metrics.pctCivilMdo.toFixed(1)}% da venda`,
      tone: 'border-indigo-300 bg-indigo-50/50 text-indigo-950'
    },
    {
      key: 'schedule',
      label: isOverview ? 'Prazo Médio' : 'Prazo da Obra',
      value: `${Math.round(metrics.pctSchedule)}%`,
      sub: isOverview
        ? `${metrics.overdueCount || 0} obra(s) atrasada(s)`
        : metrics.isOverdue
        ? `Atraso +${metrics.daysOverdue}d`
        : `${metrics.daysElapsed}d / ${metrics.daysTotal}d`,
      tone: metrics.isOverdue || (isOverview && metrics.overdueCount > 0)
        ? 'border-rose-400 bg-rose-100/70 text-rose-950'
        : 'border-slate-300 bg-white text-[#0050A5]'
    }
  ];

  return (
    <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-1.5">
      {cards.map((c) => (
        <button
          key={c.key}
          type="button"
          onClick={() => onOpenDrillDown && onOpenDrillDown(c.key)}
          className={`text-left border rounded-lg p-2 shadow-xs hover:ring-2 hover:ring-[#0050A5]/30 transition cursor-pointer ${c.tone}`}
          title="Clique para detalhar"
        >
          <div className="text-[9.5px] font-bold uppercase tracking-tight opacity-75 truncate">{c.label}</div>
          <div className="text-xs sm:text-[13px] font-black truncate mt-0.5">{c.value}</div>
          <div className="text-[9px] font-semibold opacity-75 truncate">{c.sub}</div>
        </button>
      ))}
    </div>
  );
}

function DrillDownModal({ metricKey, projects, singleProject, onClose, onJumpToProjectTab }) {
  const scope = singleProject ? [singleProject] : projects;
  const titles = {
    grossSale: 'Detalhamento — Venda Bruta',
    received: 'Detalhamento — Recebimentos',
    balanceToReceive: 'Detalhamento — Saldo a Receber',
    actualCosts: 'Detalhamento — Custos Realizados',
    materialEquipForecast: 'Detalhamento — Previsão Materiais e Equipamentos (A Comprar)',
    laborForecast: 'Detalhamento — Saldo Previsão Mão de Obra',
    totalCosts: 'Detalhamento — Custo Total Projetado',
    civilMdo: 'Detalhamento — Mão de Obra Civil Paga',
    schedule: 'Detalhamento — Prazos das Obras'
  };

  const tabMap = {
    grossSale: 'venda',
    received: 'venda',
    balanceToReceive: 'venda',
    actualCosts: 'dre',
    materialEquipForecast: 'materiais',
    laborForecast: 'mdo',
    totalCosts: 'dre',
    civilMdo: 'mdo',
    schedule: 'cadastro'
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white rounded-xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden border border-slate-300">
        <div className="px-3.5 py-2.5 bg-[#041028] text-white flex items-center justify-between gap-2">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">Rastreabilidade Financeira</div>
            <h3 className="text-xs sm:text-sm font-black">{titles[metricKey] || 'Detalhamento'}</h3>
          </div>
          <button type="button" onClick={onClose} className="text-slate-300 hover:text-white p-1">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-2.5 overflow-y-auto flex-1 divide-y divide-slate-200 text-xs">
          {scope.map((p) => {
            const m = calcProjectMetrics(p);
            const valMap = {
              grossSale: formatBRL(m.grossSale),
              received: formatBRL(m.received),
              balanceToReceive: formatBRL(m.balanceToReceive),
              actualCosts: formatBRL(m.actualCosts),
              materialEquipForecast: formatBRL(m.materialEquipForecast),
              laborForecast: formatBRL(m.laborForecast),
              totalCosts: formatBRL(m.totalCosts),
              civilMdo: formatBRL(m.civilLaborPaid),
              schedule: `${m.pctSchedule}% (${m.daysElapsed}d / ${m.daysTotal}d)`
            };
            return (
              <div key={p.id} className="py-2 flex items-center justify-between gap-2">
                <div>
                  <div className="font-black text-slate-900">{p.nickname}</div>
                  <div className="text-[10.5px] text-slate-500">{p.stage} • Prazo: {formatDateBR(p.dueDate)}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-black text-[#0050A5]">{valMap[metricKey]}</span>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onJumpToProjectTab(p.id, tabMap[metricKey] || 'onepage');
                    }}
                    className="text-[10.5px] font-black bg-slate-100 hover:bg-blue-50 text-[#0050A5] border border-slate-300 px-2 py-1 rounded"
                  >
                    Abrir →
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

function AttachmentPreviewModal({ docInfo, onClose, onAttachFile }) {
  if (!docInfo) return null;
  const src = docInfo.fileData?.dataUrl || docInfo.fileData?.blobUrl || '';
  const isImage =
    /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(docInfo.name || '') ||
    String(docInfo.fileData?.type || '').startsWith('image/');
  const isPdf =
    /\.pdf$/i.test(docInfo.name || '') || docInfo.fileData?.type === 'application/pdf';

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white rounded-xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden border border-slate-300">
        <div className="px-3.5 py-2.5 bg-[#041028] text-white flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase text-cyan-300">{docInfo.label}</div>
            <h3 className="text-xs sm:text-sm font-black truncate">{docInfo.name}</h3>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {onAttachFile && docInfo.field && (
              <label className="text-[11px] font-black bg-[#007B9E] hover:bg-[#006482] text-white px-2.5 py-1 rounded cursor-pointer">
                Trocar Arquivo
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    onAttachFile(docInfo.field, e);
                    onClose();
                  }}
                />
              </label>
            )}
            {src && (
              <a
                href={src}
                download={docInfo.name || 'documento'}
                className="text-[11px] font-black bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1 rounded flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" /> Baixar
              </a>
            )}
            <button type="button" onClick={onClose} className="text-slate-300 hover:text-white p-1">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="p-3 flex-1 overflow-auto bg-slate-100 flex items-center justify-center min-h-[280px]">
          {!src ? (
            <div className="text-center space-y-2 max-w-sm">
              <FileText className="w-10 h-10 text-slate-400 mx-auto" />
              <div className="text-xs font-black text-slate-800">{docInfo.name}</div>
              <p className="text-[11px] text-slate-600">
                Pré-visualização indisponível para arquivo grande ou enviado de outro aparelho. Clique em <strong>Trocar Arquivo</strong> para reanexar neste dispositivo.
              </p>
            </div>
          ) : isImage ? (
            <img src={src} alt={docInfo.name} className="max-w-full max-h-[72vh] object-contain rounded shadow" />
          ) : isPdf ? (
            <iframe src={src} title={docInfo.name} className="w-full h-[72vh] rounded border border-slate-300 bg-white" />
          ) : (
            <div className="text-center space-y-2">
              <FileText className="w-10 h-10 text-[#0050A5] mx-auto" />
              <div className="text-xs font-black text-slate-900">{docInfo.name}</div>
              <a
                href={src}
                download={docInfo.name}
                className="inline-flex items-center gap-1 text-xs font-black bg-[#0050A5] text-white px-3 py-1.5 rounded"
              >
                <Download className="w-3.5 h-3.5" /> Baixar Arquivo
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// ABA 5 E 6: MATERIAIS & EQUIPAMENTOS (QTD, VALOR TOTAL, ORDENAÇÃO E FILTROS)
// ============================================================================
function TabSupplyItems({ project, updateProject, field, title }) {
  const items = project[field] || [];
  const [purchaseDate, setPurchaseDate] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [itemName, setItemName] = useState('');
  const [supplier, setSupplier] = useState('');
  const [status, setStatus] = useState(ITEM_STATUSES[0]);
  const [quantity, setQuantity] = useState('1');
  const [unitPrice, setUnitPrice] = useState('');

  // Filtros e ordenação da tabela
  const [statusFilter, setStatusFilter] = useState('todos'); // 'todos' | 'comprado_entregue' | 'a_comprar'
  const [supplierFilter, setSupplierFilter] = useState('__todos__');
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  const [copiedFeedback, setCopiedFeedback] = useState(false);

  const getItemQty = (it) => {
    const q = Number(it.quantity);
    return Number.isFinite(q) && q > 0 ? q : 1;
  };

  const getItemUnitPrice = (it) => {
    if (it.unitPrice !== undefined && it.unitPrice !== null && it.unitPrice !== '') {
      return Number(it.unitPrice) || 0;
    }
    const q = getItemQty(it);
    return q > 0 ? (Number(it.total) || 0) / q : 0;
  };

  const getItemTotal = (it) => {
    if (it.unitPrice !== undefined && it.unitPrice !== null && it.unitPrice !== '') {
      return getItemQty(it) * (Number(it.unitPrice) || 0);
    }
    return Number(it.total) || 0;
  };

  const draftQty = Math.max(0, parseFloat(quantity) || 0);
  const draftUnit = Math.max(0, parseFloat(unitPrice) || 0);
  const draftTotal = draftQty * draftUnit;

  const handleAdd = (e) => {
    e.preventDefault();
    if (!itemName.trim()) return;
    const qtyVal = parseFloat(quantity) > 0 ? parseFloat(quantity) : 1;
    const unitVal = parseFloat(unitPrice) || 0;
    const totalVal = Number((qtyVal * unitVal).toFixed(2));
    const newItem = {
      id: `${field}-${Date.now()}`,
      date: purchaseDate || '',
      deliveryDate: deliveryDate || '',
      item: itemName.trim(),
      supplier: supplier.trim(),
      status,
      quantity: qtyVal,
      unitPrice: unitVal,
      total: totalVal
    };
    updateProject({ [field]: [newItem, ...items] });
    setItemName('');
    setSupplier('');
    setPurchaseDate('');
    setDeliveryDate('');
    setQuantity('1');
    setUnitPrice('');
  };

  const updateItemField = (id, key, value) => {
    updateProject({
      [field]: items.map((i) => {
        if (i.id !== id) return i;
        const updated = { ...i, [key]: value };
        if (key === 'quantity' || key === 'unitPrice') {
          const q = key === 'quantity' ? (Number(value) || 0) : getItemQty(i);
          const u = key === 'unitPrice' ? (Number(value) || 0) : getItemUnitPrice(i);
          updated.quantity = q;
          updated.unitPrice = u;
          updated.total = Number((q * u).toFixed(2));
        }
        return updated;
      })
    });
  };

  const handleSort = (key) => {
    setSortConfig((prev) => {
      if (prev.key !== key) return { key, direction: 'asc' };
      if (prev.direction === 'asc') return { key, direction: 'desc' };
      return { key: null, direction: 'asc' };
    });
  };

  const renderSortIndicator = (key) => {
    if (sortConfig.key !== key) return <span className="text-slate-400 ml-0.5">↕</span>;
    return <span className="text-[#0050A5] ml-0.5">{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>;
  };

  const supplierOptions = useMemo(() => {
    const set = new Set();
    let hasEmpty = false;
    items.forEach((i) => {
      const s = (i.supplier || '').trim();
      if (s) set.add(s);
      else hasEmpty = true;
    });
    return {
      list: Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR')),
      hasEmpty
    };
  }, [items]);

  const filteredItems = useMemo(() => {
    const filtered = items.filter((i) => {
      if (statusFilter === 'comprado_entregue' && i.status === 'A Comprar') return false;
      if (statusFilter === 'a_comprar' && i.status !== 'A Comprar') return false;
      if (supplierFilter === '__sem_fornecedor__') {
        if ((i.supplier || '').trim() !== '') return false;
      } else if (supplierFilter !== '__todos__') {
        if ((i.supplier || '').trim() !== supplierFilter) return false;
      }
      return true;
    });

    if (!sortConfig.key) return filtered;

    const dir = sortConfig.direction === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      if (sortConfig.key === 'supplier') {
        return String(a.supplier || '').localeCompare(String(b.supplier || ''), 'pt-BR') * dir;
      }
      if (sortConfig.key === 'status') {
        return String(a.status || '').localeCompare(String(b.status || ''), 'pt-BR') * dir;
      }
      if (sortConfig.key === 'total') {
        return (getItemTotal(a) - getItemTotal(b)) * dir;
      }
      return 0;
    });
  }, [items, statusFilter, supplierFilter, sortConfig]);

  const totalActual = items.filter((i) => i.status !== 'A Comprar').reduce((s, i) => s + getItemTotal(i), 0);
  const totalForecast = items.filter((i) => i.status === 'A Comprar').reduce((s, i) => s + getItemTotal(i), 0);
  const countActual = items.filter((i) => i.status !== 'A Comprar').length;
  const countForecast = items.filter((i) => i.status === 'A Comprar').length;
  const filteredTotal = filteredItems.reduce((s, i) => s + getItemTotal(i), 0);

  const toggleStatusFilter = (target) => {
    setStatusFilter((prev) => (prev === target ? 'todos' : target));
  };

  const handleCopyFilteredWhatsApp = async () => {
    const statusLabel =
      statusFilter === 'comprado_entregue'
        ? 'Comprado / Entregue'
        : statusFilter === 'a_comprar'
        ? 'Previsão (A Comprar)'
        : 'Todos os Status';
    const supplierLabel =
      supplierFilter === '__todos__'
        ? 'Todos os Fornecedores'
        : supplierFilter === '__sem_fornecedor__'
        ? 'Sem Fornecedor'
        : supplierFilter;

    const deliveryAddress = [project.address, project.neighborhood].filter(Boolean).join(' - ');
    const lines = [
      `*LAZERTEC PISCINAS — ${title.toUpperCase()}*`,
      `Obra: *${project.nickname}*`,
      deliveryAddress ? `Entrega: ${deliveryAddress}` : null,
      `Fornecedor: *${supplierLabel}*`,
      `Filtro: ${statusLabel} (${filteredItems.length} item(ns))`,
      '',
      ...filteredItems.map((it, idx) => {
        const q = getItemQty(it);
        const u = getItemUnitPrice(it);
        const tot = getItemTotal(it);
        const compra = it.date ? `Compra: ${formatDateBR(it.date)}` : '';
        const entrega = it.deliveryDate ? `Entrega: ${formatDateBR(it.deliveryDate)}` : '';
        const datas = [compra, entrega].filter(Boolean).join(' | ');
        const forn = supplierFilter === '__todos__' && it.supplier ? ` [${it.supplier}]` : '';
        return `${idx + 1}. ${q}x ${it.item}${forn} — ${it.status} — Unit: ${formatBRL(u)} | *Total: ${formatBRL(tot)}*${datas ? ` (${datas})` : ''}`;
      }),
      '',
      `*Total Listado:* ${formatBRL(filteredTotal)}`
    ].filter((l) => l !== null);

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedFeedback(true);
      setTimeout(() => setCopiedFeedback(false), 2500);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = lines.join('\n');
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiedFeedback(true);
      setTimeout(() => setCopiedFeedback(false), 2500);
    }
  };

  return (
    <div className="space-y-2">
      {/* Blocos clicáveis como filtro da tabela */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={() => toggleStatusFilter('comprado_entregue')}
          className={`text-left rounded-lg p-2 border transition cursor-pointer ${
            statusFilter === 'comprado_entregue'
              ? 'bg-blue-50 border-[#0050A5] ring-2 ring-[#0050A5]/30 shadow-sm'
              : 'bg-white border-slate-300 hover:border-[#0050A5]'
          }`}
          title="Clique para filtrar somente itens Comprados / Entregues"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] font-bold text-slate-600">Comprado / Entregue ({countActual})</span>
            {statusFilter === 'comprado_entregue' && (
              <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-[#0050A5] text-white">
                Filtro Ativo
              </span>
            )}
          </div>
          <div className="text-sm font-black text-[#0050A5]">{formatBRL(totalActual)}</div>
        </button>

        <button
          type="button"
          onClick={() => toggleStatusFilter('a_comprar')}
          className={`text-left rounded-lg p-2 border transition cursor-pointer ${
            statusFilter === 'a_comprar'
              ? 'bg-amber-100 border-amber-600 ring-2 ring-amber-500/30 shadow-sm'
              : 'bg-amber-50 border-amber-300 hover:border-amber-500'
          }`}
          title="Clique para filtrar somente itens em Previsão (A Comprar)"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] font-bold text-amber-900">Previsão (A Comprar) ({countForecast})</span>
            {statusFilter === 'a_comprar' && (
              <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-amber-700 text-white">
                Filtro Ativo
              </span>
            )}
          </div>
          <div className="text-sm font-black text-amber-950">{formatBRL(totalForecast)}</div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('todos')}
          className={`text-left rounded-lg p-2 border transition cursor-pointer ${
            statusFilter === 'todos'
              ? 'bg-slate-100 border-slate-700 ring-2 ring-slate-500/20 shadow-sm'
              : 'bg-white border-slate-300 hover:border-slate-500'
          }`}
          title="Clique para exibir todos os itens"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] font-bold text-slate-600">Total {title} ({items.length})</span>
            {statusFilter === 'todos' && (
              <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-800 text-white">
                Todos
              </span>
            )}
          </div>
          <div className="text-sm font-black text-slate-950">{formatBRL(totalActual + totalForecast)}</div>
        </button>
      </div>

      {/* Formulário de novo lançamento com Quantidade, Valor Unit., Valor Total e Datas após Valor Total */}
      <form onSubmit={handleAdd} className="bg-white border border-slate-300 rounded-lg p-2 grid grid-cols-2 sm:grid-cols-12 gap-1.5 shadow-xs items-end">
        <div className="col-span-2 sm:col-span-3">
          <label className="block text-[9.5px] font-bold text-slate-600 mb-0.5">Item / Descrição</label>
          <input
            type="text"
            placeholder={`Descrição do ${title.toLowerCase()}...`}
            value={itemName}
            onChange={(e) => setItemName(e.target.value)}
            className="w-full text-[11px] font-normal border border-slate-300 rounded px-2 py-1"
            required
          />
        </div>
        <div className="col-span-1 sm:col-span-2">
          <label className="block text-[9.5px] font-bold text-slate-600 mb-0.5">Fornecedor</label>
          <input
            type="text"
            placeholder="Fornecedor"
            value={supplier}
            onChange={(e) => setSupplier(e.target.value)}
            className="w-full text-[11px] border border-slate-300 rounded px-2 py-1"
          />
        </div>
        <div className="col-span-1 sm:col-span-1">
          <label className="block text-[9.5px] font-bold text-slate-600 mb-0.5">Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full text-[11px] border border-slate-300 rounded px-1 py-1 bg-white font-bold"
          >
            {ITEM_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="col-span-1 sm:col-span-1">
          <label className="block text-[9.5px] font-bold text-slate-600 mb-0.5">Qtd</label>
          <input
            type="number"
            step="0.01"
            min="0"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="w-full text-[11px] border border-slate-300 rounded px-1.5 py-1 text-right font-bold"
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
            className="w-full text-[11px] border border-slate-300 rounded px-1.5 py-1 text-right font-bold"
          />
        </div>
        <div className="col-span-1 sm:col-span-1">
          <label className="block text-[9.5px] font-bold text-slate-600 mb-0.5">Valor Total</label>
          <div className="w-full text-[11px] font-black bg-slate-100 border border-slate-300 rounded px-1.5 py-1 text-right text-[#0050A5] truncate">
            {formatBRL(draftTotal)}
          </div>
        </div>
        <div className="col-span-1 sm:col-span-1">
          <label className="block text-[9.5px] font-bold text-slate-600 mb-0.5">Data Compra</label>
          <input
            type="date"
            value={purchaseDate}
            onChange={(e) => setPurchaseDate(e.target.value)}
            className="w-full text-[11px] border border-slate-300 rounded px-1 py-1"
          />
        </div>
        <div className="col-span-1 sm:col-span-1">
          <label className="block text-[9.5px] font-bold text-slate-600 mb-0.5">Data Entrega</label>
          <input
            type="date"
            value={deliveryDate}
            onChange={(e) => setDeliveryDate(e.target.value)}
            className="w-full text-[11px] border border-slate-300 rounded px-1 py-1"
          />
        </div>
        <div className="col-span-1 sm:col-span-1">
          <button type="submit" className="w-full bg-[#0050A5] hover:bg-[#003f82] text-white rounded text-xs font-black py-1.5">
            + Add
          </button>
        </div>
      </form>

      {/* Barra de filtro por Fornecedor + Copiar para WhatsApp */}
      <div className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <span className="text-[10.5px] font-black text-slate-700">Fornecedor:</span>
            <select
              value={supplierFilter}
              onChange={(e) => setSupplierFilter(e.target.value)}
              className="text-xs font-bold border border-slate-300 rounded px-2 py-1 bg-white"
            >
              <option value="__todos__">Todos os Fornecedores</option>
              {supplierOptions.list.map((sup) => (
                <option key={sup} value={sup}>{sup}</option>
              ))}
              {supplierOptions.hasEmpty && (
                <option value="__sem_fornecedor__">Sem Fornecedor</option>
              )}
            </select>
          </div>

          {(statusFilter !== 'todos' || supplierFilter !== '__todos__' || sortConfig.key !== null) && (
            <button
              type="button"
              onClick={() => {
                setStatusFilter('todos');
                setSupplierFilter('__todos__');
                setSortConfig({ key: null, direction: 'asc' });
              }}
              className="text-[10.5px] font-bold text-rose-700 hover:underline flex items-center gap-0.5"
            >
              <X className="w-3 h-3" /> Limpar filtros/ordem
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold text-slate-600">
            Exibindo <strong>{filteredItems.length}</strong> • <strong className="text-[#0050A5]">{formatBRL(filteredTotal)}</strong>
          </span>
          <button
            type="button"
            onClick={handleCopyFilteredWhatsApp}
            disabled={filteredItems.length === 0}
            className="text-[11px] font-black bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white px-2.5 py-1 rounded-lg flex items-center gap-1 shadow-xs transition cursor-pointer"
            title="Copiar itens filtrados para colar no WhatsApp"
          >
            {copiedFeedback ? (
              <>
                <Check className="w-3.5 h-3.5" /> Copiado p/ WhatsApp!
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" /> Copiar p/ WhatsApp
              </>
            )}
          </button>
        </div>
      </div>

      {/* Tabela compacta com Qtd, Valor Unit., Valor Total (calculado), Ordenação e Datas após Valor Total */}
      <div className="bg-white border border-slate-300 rounded-lg overflow-x-auto shadow-xs">
        <table className="w-full text-[11px] leading-tight">
          <thead className="bg-slate-100 text-[10px] uppercase text-slate-700 border-b border-slate-300">
            <tr>
              <th className="text-left px-1.5 py-1">Item</th>
              <th className="text-left px-1.5 py-1">
                <button
                  type="button"
                  onClick={() => handleSort('supplier')}
                  className="inline-flex items-center font-bold uppercase hover:text-[#0050A5] cursor-pointer"
                  title="Ordenar por Fornecedor"
                >
                  Fornecedor {renderSortIndicator('supplier')}
                </button>
              </th>
              <th className="text-left px-1.5 py-1">
                <button
                  type="button"
                  onClick={() => handleSort('status')}
                  className="inline-flex items-center font-bold uppercase hover:text-[#0050A5] cursor-pointer"
                  title="Ordenar por Status"
                >
                  Status {renderSortIndicator('status')}
                </button>
              </th>
              <th className="text-right px-1.5 py-1 whitespace-nowrap">Qtd</th>
              <th className="text-right px-1.5 py-1 whitespace-nowrap">Valor (R$)</th>
              <th className="text-right px-1.5 py-1 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => handleSort('total')}
                  className="inline-flex items-center justify-end font-bold uppercase hover:text-[#0050A5] cursor-pointer ml-auto"
                  title="Ordenar por Valor Total"
                >
                  Valor Total {renderSortIndicator('total')}
                </button>
              </th>
              <th className="text-left px-1.5 py-1 whitespace-nowrap">Data da Compra</th>
              <th className="text-left px-1.5 py-1 whitespace-nowrap">Data da Entrega</th>
              <th className="w-6"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {filteredItems.length === 0 ? (
              <tr>
                <td colSpan={9} className="text-center py-4 text-slate-500">
                  {items.length === 0
                    ? 'Nenhum registro lançado.'
                    : 'Nenhum item encontrado para os filtros selecionados.'}
                </td>
              </tr>
            ) : (
              filteredItems.map((item) => {
                const qty = getItemQty(item);
                const unit = getItemUnitPrice(item);
                const rowTotal = getItemTotal(item);
                return (
                  <tr key={item.id} className="hover:bg-blue-50/40">
                    <td className="px-1.5 py-0.5 font-normal text-[11px] text-slate-900 min-w-[140px]">
                      {item.item}
                    </td>
                    <td className="px-1 py-0.5 min-w-[105px]">
                      <input
                        type="text"
                        value={item.supplier || ''}
                        placeholder="—"
                        onChange={(e) => updateItemField(item.id, 'supplier', e.target.value)}
                        className="w-full text-[11px] font-normal border border-transparent hover:border-slate-300 focus:border-[#0050A5] rounded px-1 py-0.5 text-slate-800"
                      />
                    </td>
                    <td className="px-1 py-0.5">
                      <select
                        value={item.status}
                        onChange={(e) => updateItemField(item.id, 'status', e.target.value)}
                        className="text-[10.5px] font-bold border border-slate-300 rounded px-1 py-0.5 bg-white text-slate-900"
                      >
                        {ITEM_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </td>
                    <td className="px-1 py-0.5 text-right whitespace-nowrap">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={qty}
                        onChange={(e) => updateItemField(item.id, 'quantity', parseFloat(e.target.value) || 0)}
                        className="w-14 text-right text-[11px] font-bold border border-slate-300 focus:border-[#0050A5] rounded px-1 py-0.5 text-slate-950"
                        title="Editar quantidade"
                      />
                    </td>
                    <td className="px-1 py-0.5 text-right whitespace-nowrap">
                      <input
                        type="number"
                        step="0.01"
                        value={unit}
                        onChange={(e) => updateItemField(item.id, 'unitPrice', parseFloat(e.target.value) || 0)}
                        className="w-20 text-right text-[11px] font-bold border border-slate-300 focus:border-[#0050A5] rounded px-1 py-0.5 text-slate-950"
                        title="Editar valor unitário"
                      />
                    </td>
                    <td className="px-1.5 py-0.5 text-right whitespace-nowrap font-black text-[11px] text-[#0050A5]">
                      {formatBRL(rowTotal)}
                    </td>
                    <td className="px-1 py-0.5 whitespace-nowrap">
                      <input
                        type="date"
                        value={item.date || ''}
                        onChange={(e) => updateItemField(item.id, 'date', e.target.value)}
                        className="text-[10.5px] border border-slate-200 hover:border-slate-400 rounded px-1 py-0.5 text-slate-800"
                      />
                    </td>
                    <td className="px-1 py-0.5 whitespace-nowrap">
                      <input
                        type="date"
                        value={item.deliveryDate || ''}
                        onChange={(e) => updateItemField(item.id, 'deliveryDate', e.target.value)}
                        className="text-[10.5px] border border-slate-200 hover:border-slate-400 rounded px-1 py-0.5 text-slate-800"
                      />
                    </td>
                    <td className="px-1 py-0.5 text-center">
                      <button
                        type="button"
                        onClick={() => updateProject({ [field]: items.filter((x) => x.id !== item.id) })}
                        className="text-slate-500 hover:text-rose-700"
                        title="Excluir item"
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
    </div>
  );
}

// ============================================================================
// AUXILIARES DE IA (TRANSCRIÇÃO DE ÁUDIO) E GERAÇÃO DE PDF PARA COTAÇÃO
// ============================================================================
function parseMaterialsLocally(rawText) {
  const cleaned = String(rawText || '').trim();
  if (!cleaned) return [];
  const chunks = cleaned
    .split(/[\n;]+|,\s*(?=\d)|(?:\s+e\s+(?=\d))/i)
    .map((s) => s.trim())
    .filter(Boolean);

  return chunks.map((chunk, idx) => {
    const match = chunk.match(
      /^(\d+(?:[.,]\d+)?)\s*(sacos?|unid(?:ades?)?|un|m²|m2|m³|m3|metros?|m|barras?|caixas?|cx|latas?|baldes?|kg|quilos?|litros?|l|rolos?|peças?|pçs?|tubos?|milheiros?)?\s*(?:de\s+)?(.+)$/i
    );
    if (match) {
      return {
        id: `req-item-${Date.now()}-${idx}`,
        qty: match[1].replace(',', '.'),
        unit: (match[2] || 'un').toLowerCase(),
        item: match[3].trim(),
        notes: ''
      };
    }
    return {
      id: `req-item-${Date.now()}-${idx}`,
      qty: '1',
      unit: 'un',
      item: chunk,
      notes: ''
    };
  });
}

function openMaterialRequestPDF(project, requestTitle, items, activeUser) {
  const win = window.open('', '_blank');
  if (!win) return;
  const addressLine = [project.address, project.neighborhood].filter(Boolean).join(' - ');
  const rowsHtml = items
    .map(
      (it, i) => `
      <tr>
        <td style="text-align:center;">${i + 1}</td>
        <td><strong>${it.item || ''}</strong></td>
        <td style="text-align:center;">${it.qty || ''}</td>
        <td style="text-align:center;">${it.unit || ''}</td>
        <td>${it.notes || ''}</td>
        <td style="width:110px;"></td>
      </tr>`
    )
    .join('');

  win.document.write(`
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="UTF-8" />
      <title>Solicitação de Materiais - ${project.nickname}</title>
      <style>
        body { font-family: Arial, sans-serif; color: #0f172a; margin: 24px; }
        .header { display:flex; justify-content:space-between; align-items:center; border-bottom:3px solid #0050A5; padding-bottom:12px; margin-bottom:16px; }
        .brand { font-size:22px; font-weight:900; color:#041028; }
        .brand span { color:#00A2C9; }
        .meta { font-size:12px; color:#334155; line-height:1.5; margin-bottom:16px; background:#f8fafc; border:1px solid #cbd5e1; border-radius:6px; padding:10px 12px; }
        table { width:100%; border-collapse:collapse; font-size:12px; }
        th { background:#041028; color:#fff; padding:8px; text-align:left; }
        td { border:1px solid #cbd5e1; padding:7px 8px; }
        tr:nth-child(even) td { background:#f8fafc; }
        .footer { margin-top:24px; font-size:11px; color:#64748b; text-align:center; }
      </style>
    </head>
    <body>
      <div class="header">
        <div>
          <div class="brand">LAZER<span>TEC</span> PISCINAS</div>
          <div style="font-size:11px;color:#475569;">Solicitação de Materiais para Cotação</div>
        </div>
        <div style="text-align:right;font-size:12px;">
          <strong>Data:</strong> ${formatDateBR(todayISO())}<br/>
          <strong>Solicitante:</strong> ${activeUser || 'Equipe Lazertec'}
        </div>
      </div>
      <div class="meta">
        <strong>Obra:</strong> ${project.nickname} &nbsp;|&nbsp; <strong>Cliente:</strong> ${project.client || '—'}<br/>
        <strong>Endereço de Entrega:</strong> ${addressLine || 'A confirmar'}<br/>
        <strong>Referência:</strong> ${requestTitle || 'Pedido de Materiais'}
      </div>
      <table>
        <thead>
          <tr>
            <th style="width:36px;text-align:center;">#</th>
            <th>Descrição do Material</th>
            <th style="width:70px;text-align:center;">Qtd</th>
            <th style="width:70px;text-align:center;">Unid.</th>
            <th>Observações</th>
            <th style="width:110px;">Valor Unit.</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      <div class="footer">Lazertec Piscinas • www.lazertecpiscinas.com.br • (11) 91063-0741</div>
      <script>window.onload = function(){ window.print(); };</script>
    </body>
    </html>
  `);
  win.document.close();
}

function TabSolicitacaoMaterial({ project, updateProject, activeUser }) {
  const requests = project.materialRequests || [];
  const [title, setTitle] = useState('');
  const [rawText, setRawText] = useState('');
  const [items, setItems] = useState([]);
  const [isListening, setIsListening] = useState(false);
  const [isProcessingAI, setIsProcessingAI] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [geminiKey, setGeminiKey] = useState(
    () => localStorage.getItem(STORAGE_KEYS.GEMINI_KEY) || DEFAULT_GEMINI_API_KEY
  );
  const [showKeyBox, setShowKeyBox] = useState(false);

  const recognitionRef = useRef(null);

  const saveGeminiKey = (val) => {
    setGeminiKey(val);
    try {
      localStorage.setItem(STORAGE_KEYS.GEMINI_KEY, val);
    } catch {
      // ignore
    }
  };

  const toggleLiveVoice = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setStatusMsg('Seu navegador não suporta ditado ao vivo. Use Chrome ou digite/cole o pedido abaixo.');
      return;
    }
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }
    const rec = new SpeechRec();
    rec.lang = 'pt-BR';
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (event) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += `${event.results[i][0].transcript} `;
      }
      setRawText((prev) => `${prev ? `${prev}\n` : ''}${transcript.trim()}`);
    };
    rec.onerror = () => {
      setIsListening(false);
      setStatusMsg('Não foi possível capturar o microfone. Verifique a permissão no navegador.');
    };
    rec.onend = () => setIsListening(false);
    recognitionRef.current = rec;
    rec.start();
    setIsListening(true);
    setStatusMsg('Ouvindo... Fale os itens (ex: "20 sacos de cimento CP2, 5 metros de areia média").');
  };

  const handleOrganizeText = () => {
    const parsed = parseMaterialsLocally(rawText);
    if (parsed.length === 0) {
      setStatusMsg('Digite ou dite pelo menos um material antes de organizar.');
      return;
    }
    setItems((prev) => [...prev, ...parsed]);
    setRawText('');
    setStatusMsg(`${parsed.length} item(ns) organizado(s) na tabela.`);
  };

  const handleAudioUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!geminiKey.trim()) {
      setShowKeyBox(true);
      setStatusMsg('Informe sua chave da API Gemini para transcrever arquivos de áudio do WhatsApp.');
      return;
    }
    setIsProcessingAI(true);
    setStatusMsg('Transcrevendo áudio com IA Gemini...');
    try {
      const base64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || '').split(',')[1] || '');
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(geminiKey.trim())}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: 'Transcreva este áudio de obra de piscina e extraia a lista de materiais em JSON puro no formato [{"qty":"10","unit":"sacos","item":"Cimento CP2","notes":""}]. Retorne somente o JSON.'
                  },
                  {
                    inline_data: {
                      mime_type: file.type || 'audio/ogg',
                      data: base64
                    }
                  }
                ]
              }
            ]
          })
        }
      );
      const json = await res.json();
      const textOut = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const cleanJson = textOut.replace(/```json|```/g, '').trim();
      const parsedArr = JSON.parse(cleanJson);
      if (Array.isArray(parsedArr)) {
        const normalized = parsedArr.map((it, idx) => ({
          id: `ai-${Date.now()}-${idx}`,
          qty: String(it.qty || '1'),
          unit: String(it.unit || 'un'),
          item: String(it.item || ''),
          notes: String(it.notes || '')
        }));
        setItems((prev) => [...prev, ...normalized]);
        setStatusMsg(`IA extraiu ${normalized.length} item(ns) do áudio!`);
      } else {
        setRawText(textOut);
        setStatusMsg('Áudio transcrito no campo de texto. Clique em "Organizar em Tabela".');
      }
    } catch (err) {
      setStatusMsg(`Falha ao processar áudio com IA: ${err.message}`);
    } finally {
      setIsProcessingAI(false);
      e.target.value = '';
    }
  };

  const addEmptyRow = () => {
    setItems((prev) => [
      ...prev,
      { id: `row-${Date.now()}`, qty: '1', unit: 'un', item: '', notes: '' }
    ]);
  };

  const updateRow = (id, key, val) => {
    setItems((prev) => prev.map((r) => (r.id === id ? { ...r, [key]: val } : r)));
  };

  const handleSaveRequest = () => {
    const valid = items.filter((i) => i.item.trim());
    if (valid.length === 0) return;
    const req = {
      id: `mreq-${Date.now()}`,
      date: todayISO(),
      requester: activeUser || 'Equipe',
      title: title.trim() || `Pedido ${formatDateBR(todayISO())}`,
      items: valid
    };
    updateProject({ materialRequests: [req, ...requests] });
    setStatusMsg('Solicitação salva no histórico da obra!');
  };

  const handleSendToMaterials = () => {
    const valid = items.filter((i) => i.item.trim());
    if (valid.length === 0) return;
    const toAdd = valid.map((it, idx) => ({
      id: `materials-${Date.now()}-${idx}`,
      date: '',
      deliveryDate: '',
      item: `${it.unit} — ${it.item}${it.notes ? ` (${it.notes})` : ''}`,
      supplier: '',
      status: 'A Comprar',
      quantity: parseFloat(it.qty) > 0 ? parseFloat(it.qty) : 1,
      unitPrice: 0,
      total: 0
    }));
    updateProject({ materials: [...toAdd, ...(project.materials || [])] });
    setStatusMsg(`${toAdd.length} item(ns) enviado(s) para a aba Materiais como "A Comprar"!`);
  };

  const handleCopyWhatsApp = async (reqItems = items, reqTitle = title) => {
    const valid = reqItems.filter((i) => i.item.trim());
    if (valid.length === 0) return;
    const addr = [project.address, project.neighborhood].filter(Boolean).join(' - ');
    const text = [
      `*SOLICITAÇÃO DE MATERIAIS — LAZERTEC PISCINAS*`,
      `Obra: *${project.nickname}*`,
      addr ? `Entrega: ${addr}` : null,
      reqTitle ? `Ref.: ${reqTitle}` : null,
      '',
      ...valid.map((it, i) => `${i + 1}. *${it.qty} ${it.unit}* — ${it.item}${it.notes ? ` (${it.notes})` : ''}`)
    ]
      .filter((l) => l !== null)
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedMsg(true);
    setTimeout(() => setCopiedMsg(false), 2200);
  };

  return (
    <div className="space-y-2.5">
      <CollapsibleBlock
        title="Nova Solicitação de Materiais (Voz, Áudio WhatsApp ou Texto)"
        icon={Mic}
        bodyClassName="p-2.5 space-y-2"
        rightContent={
          <button
            type="button"
            onClick={() => setShowKeyBox((v) => !v)}
            className="text-[10px] font-bold text-slate-600 hover:text-[#0050A5] flex items-center gap-1"
          >
            <Sparkles className="w-3 h-3" /> Chave IA
          </button>
        }
      >
        {showKeyBox && (
          <div className="bg-blue-50 border border-blue-200 rounded p-2 flex flex-wrap items-center gap-2">
            <input
              type="password"
              placeholder="Cole sua Google Gemini API Key (opcional para áudio MP3/OGG)..."
              value={geminiKey}
              onChange={(e) => saveGeminiKey(e.target.value)}
              className="flex-1 min-w-[200px] text-xs border border-slate-300 rounded px-2 py-1"
            />
            <span className="text-[10px] text-slate-600">Salva apenas neste navegador.</span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-1.5">
          <input
            type="text"
            placeholder="Título do pedido (ex: Materiais Reboco / Concretagem)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="flex-1 min-w-[200px] text-xs font-bold border border-slate-300 rounded px-2 py-1.5"
          />
          <button
            type="button"
            onClick={toggleLiveVoice}
            className={`text-xs font-black px-3 py-1.5 rounded-lg flex items-center gap-1.5 cursor-pointer ${
              isListening
                ? 'bg-rose-600 text-white animate-pulse'
                : 'bg-[#0050A5] hover:bg-[#003f82] text-white'
            }`}
          >
            {isListening ? <Square className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            {isListening ? 'Parar Ditado' : 'Ditar por Voz'}
          </button>

          <label className="text-xs font-black bg-[#007B9E] hover:bg-[#006482] text-white px-3 py-1.5 rounded-lg flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            {isProcessingAI ? 'Transcrevendo...' : 'Áudio WhatsApp'}
            <input type="file" accept="audio/*" className="hidden" onChange={handleAudioUpload} />
          </label>
        </div>

        <div className="flex flex-col sm:flex-row gap-1.5">
          <textarea
            rows={2}
            placeholder="Digite ou dite os materiais (ex: 30 sacos cimento CP2, 4 metros areia média, 10 barras ferro 10mm)..."
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            className="flex-1 text-xs border border-slate-300 rounded px-2 py-1.5"
          />
          <button
            type="button"
            onClick={handleOrganizeText}
            className="sm:w-40 bg-slate-900 hover:bg-slate-800 text-white text-xs font-black rounded px-3 py-2 shrink-0"
          >
            Organizar em Tabela
          </button>
        </div>

        {statusMsg && (
          <div className="text-[11px] font-bold text-[#0050A5] bg-blue-50 border border-blue-200 rounded px-2.5 py-1">
            {statusMsg}
          </div>
        )}

        {/* Tabela Editável */}
        <div className="border border-slate-300 rounded-lg overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-100 text-[10px] uppercase text-slate-700 border-b border-slate-300">
              <tr>
                <th className="text-left px-2 py-1.5 w-20">Qtd</th>
                <th className="text-left px-2 py-1.5 w-24">Unid.</th>
                <th className="text-left px-2 py-1.5">Material</th>
                <th className="text-left px-2 py-1.5">Observações</th>
                <th className="w-8"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-4 text-slate-500">
                    Nenhum item na tabela ainda. Dite por voz, envie um áudio ou clique em "+ Linha".
                  </td>
                </tr>
              ) : (
                items.map((row) => (
                  <tr key={row.id}>
                    <td className="px-1.5 py-1">
                      <input
                        type="text"
                        value={row.qty}
                        onChange={(e) => updateRow(row.id, 'qty', e.target.value)}
                        className="w-full text-xs font-bold border border-slate-300 rounded px-1.5 py-0.5"
                      />
                    </td>
                    <td className="px-1.5 py-1">
                      <input
                        type="text"
                        value={row.unit}
                        onChange={(e) => updateRow(row.id, 'unit', e.target.value)}
                        className="w-full text-xs border border-slate-300 rounded px-1.5 py-0.5"
                      />
                    </td>
                    <td className="px-1.5 py-1">
                      <input
                        type="text"
                        value={row.item}
                        onChange={(e) => updateRow(row.id, 'item', e.target.value)}
                        className="w-full text-xs font-bold border border-slate-300 rounded px-1.5 py-0.5"
                      />
                    </td>
                    <td className="px-1.5 py-1">
                      <input
                        type="text"
                        value={row.notes}
                        onChange={(e) => updateRow(row.id, 'notes', e.target.value)}
                        className="w-full text-xs border border-slate-300 rounded px-1.5 py-0.5"
                      />
                    </td>
                    <td className="px-1 py-1 text-center">
                      <button
                        type="button"
                        onClick={() => setItems((prev) => prev.filter((x) => x.id !== row.id))}
                        className="text-slate-400 hover:text-rose-700"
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

        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <button
            type="button"
            onClick={addEmptyRow}
            className="text-xs font-black border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800 px-2.5 py-1 rounded"
          >
            + Linha Manual
          </button>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => openMaterialRequestPDF(project, title, items, activeUser)}
              disabled={items.length === 0}
              className="text-xs font-black bg-slate-800 hover:bg-slate-900 disabled:opacity-40 text-white px-2.5 py-1 rounded flex items-center gap-1"
            >
              <Printer className="w-3.5 h-3.5" /> Gerar PDF
            </button>
            <button
              type="button"
              onClick={() => handleCopyWhatsApp()}
              disabled={items.length === 0}
              className="text-xs font-black bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white px-2.5 py-1 rounded flex items-center gap-1"
            >
              {copiedMsg ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedMsg ? 'Copiado!' : 'WhatsApp'}
            </button>
            <button
              type="button"
              onClick={handleSendToMaterials}
              disabled={items.length === 0}
              className="text-xs font-black bg-[#007B9E] hover:bg-[#006482] disabled:opacity-40 text-white px-2.5 py-1 rounded flex items-center gap-1"
            >
              <Send className="w-3.5 h-3.5" /> Lançar em Materiais
            </button>
            <button
              type="button"
              onClick={handleSaveRequest}
              disabled={items.length === 0}
              className="text-xs font-black bg-[#0050A5] hover:bg-[#003f82] disabled:opacity-40 text-white px-2.5 py-1 rounded"
            >
              Salvar Pedido
            </button>
          </div>
        </div>
      </CollapsibleBlock>

      {/* Histórico de Solicitações */}
      <CollapsibleBlock title={`Histórico de Solicitações (${requests.length})`} icon={History} bodyClassName="p-2 space-y-1.5">
        {requests.length === 0 ? (
          <div className="text-center py-3 text-xs text-slate-500">Nenhuma solicitação salva ainda.</div>
        ) : (
          requests.map((req) => (
            <div key={req.id} className="bg-slate-50 border border-slate-200 rounded-lg p-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <div className="font-black text-slate-900">{req.title}</div>
                <div className="text-[10.5px] text-slate-600">
                  {formatDateBR(req.date)} • {req.requester} • {req.items?.length || 0} item(ns)
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openMaterialRequestPDF(project, req.title, req.items || [], req.requester)}
                  className="text-[11px] font-bold bg-white border border-slate-300 px-2 py-0.5 rounded hover:bg-slate-100"
                >
                  PDF
                </button>
                <button
                  type="button"
                  onClick={() => handleCopyWhatsApp(req.items || [], req.title)}
                  className="text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded"
                >
                  WhatsApp
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateProject({ materialRequests: requests.filter((x) => x.id !== req.id) })
                  }
                  className="text-slate-400 hover:text-rose-700 p-0.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </CollapsibleBlock>
    </div>
  );
}

// ============================================================================
// ABA 7: CHECKLISTS (COM SUBITENS, AGRUPAMENTO POR ETAPA, CHECADOR E DATA)
// ============================================================================
function TabChecklist({ project, updateProject, activeUser, checklistFilter = null }) {
  const fullList = project.checklist || [];
  const isFiltered = Boolean(checklistFilter);
  const visibleList = isFiltered
    ? fullList.filter(
        (c) =>
          normalizeText(c.stage).includes(normalizeText(checklistFilter)) ||
          normalizeText(c.text).includes(normalizeText(checklistFilter))
      )
    : fullList;

  const [newStage, setNewStage] = useState(checklistFilter || 'Estrutura');
  const [newText, setNewText] = useState('');

  // Agrupamento e expansão
  const [groupByStage, setGroupByStage] = useState(true);
  const [collapsedStages, setCollapsedStages] = useState({});
  const [expandedSubitems, setExpandedSubitems] = useState({});
  const [subitemDrafts, setSubitemDrafts] = useState({});

  useEffect(() => {
    if (checklistFilter) setNewStage(checklistFilter);
  }, [checklistFilter]);

  const handleAdd = (e) => {
    e.preventDefault();
    if (!newText.trim()) return;
    const item = {
      id: `ck-${Date.now()}`,
      stage: checklistFilter || newStage,
      text: newText.trim(),
      done: false,
      checker: '',
      date: '',
      subitems: []
    };
    updateProject({ checklist: [...fullList, item] });
    setNewText('');
  };

  const toggleItem = (id) => {
    updateProject({
      checklist: fullList.map((c) => {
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
      checklist: fullList.map((c) => (c.id === id ? { ...c, [key]: val } : c))
    });
  };

  const deleteItem = (id) => {
    updateProject({ checklist: fullList.filter((c) => c.id !== id) });
  };

  // Subitens
  const handleAddSubitem = (parentId, e) => {
    e.preventDefault();
    const text = (subitemDrafts[parentId] || '').trim();
    if (!text) return;
    const newSub = {
      id: `sub-${Date.now()}`,
      text,
      done: false,
      checker: '',
      date: ''
    };
    updateProject({
      checklist: fullList.map((c) =>
        c.id === parentId ? { ...c, subitems: [...(c.subitems || []), newSub] } : c
      )
    });
    setSubitemDrafts((prev) => ({ ...prev, [parentId]: '' }));
    setExpandedSubitems((prev) => ({ ...prev, [parentId]: true }));
  };

  const toggleSubitem = (parentId, subId) => {
    updateProject({
      checklist: fullList.map((c) => {
        if (c.id !== parentId) return c;
        const nextSubs = (c.subitems || []).map((s) => {
          if (s.id !== subId) return s;
          const nextDone = !s.done;
          return {
            ...s,
            done: nextDone,
            checker: nextDone ? (s.checker || activeUser || 'Eng. Roberto') : s.checker,
            date: nextDone ? (s.date || todayISO()) : s.date
          };
        });
        return { ...c, subitems: nextSubs };
      })
    });
  };

  const deleteSubitem = (parentId, subId) => {
    updateProject({
      checklist: fullList.map((c) =>
        c.id === parentId
          ? { ...c, subitems: (c.subitems || []).filter((s) => s.id !== subId) }
          : c
      )
    });
  };

  const groupedByStage = useMemo(() => {
    const map = {};
    visibleList.forEach((item) => {
      const key = item.stage || 'Geral';
      if (!map[key]) map[key] = [];
      map[key].push(item);
    });
    return Object.entries(map);
  }, [visibleList]);

  const toggleAllGroups = (collapse) => {
    const next = {};
    groupedByStage.forEach(([stageName]) => {
      next[stageName] = collapse;
    });
    setCollapsedStages(next);
  };

  const renderChecklistRow = (item) => {
    const subs = item.subitems || [];
    const subsDone = subs.filter((s) => s.done).length;
    const isSubOpen = Boolean(expandedSubitems[item.id]);

    return (
      <div key={item.id} className="px-2.5 py-1.5 hover:bg-blue-50/30 leading-tight">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5 min-w-[200px] flex-1">
            <button
              type="button"
              onClick={() =>
                setExpandedSubitems((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
              }
              className="w-5 h-5 rounded border border-slate-300 bg-slate-50 hover:bg-blue-50 text-[#0050A5] flex items-center justify-center shrink-0"
              title={isSubOpen ? 'Recolher subitens' : 'Expandir / adicionar subitens'}
            >
              {isSubOpen ? <Minus className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
            </button>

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

            <div className="min-w-0 flex flex-wrap items-center gap-1">
              {!groupByStage && (
                <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-200 text-slate-800">
                  {item.stage}
                </span>
              )}
              <span className={`text-xs font-bold ${item.done ? 'line-through text-slate-500' : 'text-slate-950'}`}>
                {item.text}
              </span>
              {subs.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setExpandedSubitems((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                  }
                  className="text-[9.5px] font-black px-1.5 py-0.5 rounded bg-blue-50 text-[#0050A5] border border-blue-200"
                >
                  {subsDone}/{subs.length} subitens
                </button>
              )}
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

        {/* Área de Subitens */}
        {isSubOpen && (
          <div className="mt-1.5 ml-6 pl-2.5 border-l-2 border-[#00A2C9]/60 space-y-1">
            {subs.map((sub) => (
              <div
                key={sub.id}
                className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded px-2 py-1 text-[11px]"
              >
                <div className="flex items-center gap-1.5 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => toggleSubitem(item.id, sub.id)}
                    className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 transition ${
                      sub.done
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'bg-white border-slate-400 hover:border-[#0050A5]'
                    }`}
                  >
                    {sub.done && <Check className="w-2.5 h-2.5" />}
                  </button>
                  <span className={sub.done ? 'line-through text-slate-500 truncate' : 'font-semibold text-slate-900 truncate'}>
                    {sub.text}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0 text-[10px] text-slate-500">
                  {sub.checker && <span>{sub.checker}</span>}
                  {sub.date && <span>{formatDateBR(sub.date)}</span>}
                  <button
                    type="button"
                    onClick={() => deleteSubitem(item.id, sub.id)}
                    className="text-slate-400 hover:text-rose-700"
                    title="Remover subitem"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}

            <form
              onSubmit={(e) => handleAddSubitem(item.id, e)}
              className="flex items-center gap-1 pt-0.5"
            >
              <input
                type="text"
                placeholder="Adicionar subitem..."
                value={subitemDrafts[item.id] || ''}
                onChange={(e) =>
                  setSubitemDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                }
                className="flex-1 text-[11px] border border-slate-300 rounded px-2 py-0.5"
              />
              <button
                type="submit"
                className="text-[10.5px] font-black bg-[#007B9E] hover:bg-[#006482] text-white px-2 py-0.5 rounded shrink-0"
              >
                + Subitem
              </button>
            </form>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-2">
      {isFiltered && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg px-3 py-1.5 text-[11px] font-bold text-[#0050A5]">
          Exibindo somente checklists de <strong>{checklistFilter}</strong> ({visibleList.length} item(ns)).
        </div>
      )}

      {/* Formulário + Controles de Agrupamento */}
      <form onSubmit={handleAdd} className="bg-white border border-slate-300 rounded-lg p-2 flex flex-wrap gap-1.5 shadow-xs">
        <select
          value={checklistFilter || newStage}
          onChange={(e) => setNewStage(e.target.value)}
          disabled={isFiltered}
          className="text-xs font-bold border border-slate-300 rounded px-2 py-1 bg-white disabled:opacity-75"
        >
          {(isFiltered
            ? [checklistFilter]
            : ['Pré-Obra', 'Estrutura', 'Instalações', 'Revestimento', 'Acabamento', 'Entrega']
          ).map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <input
          type="text"
          placeholder={
            isFiltered
              ? `Nova atividade de ${checklistFilter}...`
              : 'Nova atividade de conferência...'
          }
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          className="flex-1 min-w-[200px] text-xs border border-slate-300 rounded px-2 py-1"
          required
        />
        <button type="submit" className="bg-[#0050A5] hover:bg-[#003f82] text-white rounded px-3 py-1 text-xs font-black">
          + Adicionar Atividade
        </button>
      </form>

      {/* Barra de Agrupamento */}
      <div className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2 shadow-xs">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setGroupByStage((v) => !v)}
            className={`text-[11px] font-black px-2.5 py-1 rounded-lg border flex items-center gap-1 transition cursor-pointer ${
              groupByStage
                ? 'bg-[#0050A5] text-white border-[#0050A5]'
                : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            {groupByStage ? 'Agrupado por Etapa' : 'Agrupar por Etapa'}
          </button>
          {groupByStage && groupedByStage.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => toggleAllGroups(false)}
                className="text-[10.5px] font-bold px-2 py-1 rounded border border-slate-300 text-slate-700 hover:bg-slate-100"
              >
                Expandir Tudo
              </button>
              <button
                type="button"
                onClick={() => toggleAllGroups(true)}
                className="text-[10.5px] font-bold px-2 py-1 rounded border border-slate-300 text-slate-700 hover:bg-slate-100"
              >
                Recolher Tudo
              </button>
            </>
          )}
        </div>
        <div className="text-[10.5px] font-bold text-slate-600">
          Toque no <strong>+</strong> de cada atividade para abrir ou incluir subitens
        </div>
      </div>

      {/* Lista ou Grupos por Etapa */}
      {visibleList.length === 0 ? (
        <div className="bg-white border border-slate-300 rounded-lg text-center py-5 text-xs text-slate-500 shadow-xs">
          {isFiltered
            ? `Nenhum checklist de ${checklistFilter} cadastrado nesta obra.`
            : 'Nenhum item de checklist cadastrado.'}
        </div>
      ) : groupByStage ? (
        <div className="space-y-2">
          {groupedByStage.map(([stageName, stageItems]) => {
            const doneCount = stageItems.filter((i) => i.done).length;
            const pctStage = Math.round((doneCount / stageItems.length) * 100);
            const isCollapsed = Boolean(collapsedStages[stageName]);
            return (
              <div key={stageName} className="bg-white border border-slate-300 rounded-lg overflow-hidden shadow-xs">
                <button
                  type="button"
                  onClick={() =>
                    setCollapsedStages((prev) => ({ ...prev, [stageName]: !prev[stageName] }))
                  }
                  className="w-full px-3 py-2 bg-slate-100 hover:bg-blue-50/50 border-b border-slate-200 flex items-center justify-between gap-2 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-1.5">
                    {isCollapsed ? (
                      <ChevronRight className="w-4 h-4 text-[#0050A5]" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#0050A5]" />
                    )}
                    <span className="text-xs font-black text-[#041028]">{stageName}</span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white border border-slate-300 text-slate-700">
                      {doneCount}/{stageItems.length} ({pctStage}%)
                    </span>
                  </div>
                  <div className="w-24 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-600 transition-all" style={{ width: `${pctStage}%` }} />
                  </div>
                </button>
                {!isCollapsed && (
                  <div className="divide-y divide-slate-200">
                    {stageItems.map((item) => renderChecklistRow(item))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white border border-slate-300 rounded-lg divide-y divide-slate-200 shadow-xs">
          {visibleList.map((item) => renderChecklistRow(item))}
        </div>
      )}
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
// TELA DE LOGIN COM REGISTRO DE HORÁRIO E LOCALIZAÇÃO
// ============================================================================
function LoginScreen({ onLoginSuccess }) {
  const [selectedLogin, setSelectedLogin] = useState(SYSTEM_USERS[0].login);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const user = SYSTEM_USERS.find((u) => u.login === selectedLogin);
    if (!user || user.password !== password) {
      setError('Usuário ou senha incorretos. Verifique e tente novamente.');
      return;
    }
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
    const baseLog = {
      id: `log-${Date.now()}`,
      userId: user.id,
      userLogin: user.login,
      timestamp: new Date().toISOString(),
      device: isMobile ? 'Celular / Mobile' : 'Computador / Desktop',
      lat: null,
      lng: null,
      accuracy: null,
      locationStatus: 'Obtendo GPS...'
    };
    setError('');
    onLoginSuccess(user, baseLog);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#041028] via-[#0a2351] to-[#0050A5] flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="bg-[#041028] px-5 py-5 text-white text-center space-y-1.5">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#00A2C9] to-[#0050A5] flex items-center justify-center font-black text-lg mx-auto shadow-lg">
            LT
          </div>
          <div className="text-xl font-black tracking-tight">
            LAZER<span className="text-[#00A2C9]">TEC</span> PISCINAS
          </div>
          <div className="text-[11px] text-cyan-200/90 font-semibold flex items-center justify-center gap-1.5">
            <span>Gestão de Obras de Piscinas</span>
            <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 text-[10px] font-black border border-cyan-400/30">
              {APP_VERSION}
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          <div>
            <label className="block text-[11px] font-black text-slate-700 mb-1 flex items-center gap-1">
              <User className="w-3.5 h-3.5 text-[#0050A5]" /> Usuário
            </label>
            <select
              value={selectedLogin}
              onChange={(e) => {
                setSelectedLogin(e.target.value);
                setError('');
              }}
              className="w-full text-xs font-bold border border-slate-300 rounded-lg px-3 py-2 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#007B9E]"
            >
              {SYSTEM_USERS.map((u) => (
                <option key={u.id} value={u.login}>
                  {u.login}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-black text-slate-700 mb-1 flex items-center gap-1">
              <Lock className="w-3.5 h-3.5 text-[#0050A5]" /> Senha
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError('');
              }}
              placeholder="Digite sua senha..."
              className="w-full text-xs font-bold border border-slate-300 rounded-lg px-3 py-2 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#007B9E]"
              required
            />
          </div>

          {error && (
            <div className="bg-rose-50 border border-rose-300 text-rose-800 text-[11px] font-bold px-3 py-2 rounded-lg">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="w-full bg-[#0050A5] hover:bg-[#003f82] text-white text-xs font-black py-2.5 rounded-lg shadow transition flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" /> Entrar no Sistema
          </button>

          <p className="text-[10px] text-slate-500 text-center leading-snug">
            O acesso registra automaticamente data, horário e localização (GPS) para auditoria da Diretoria.
          </p>
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// MODAL HISTÓRICO DE ACESSOS (EXCLUSIVO DIRETORIA)
// ============================================================================
function AccessLogsModal({ logs, onClearLogs, onClose }) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white rounded-xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden border border-slate-300">
        <div className="px-3.5 py-2.5 bg-[#041028] text-white flex items-center justify-between gap-2">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">Auditoria de Segurança</div>
            <h3 className="text-xs sm:text-sm font-black flex items-center gap-1.5">
              <History className="w-4 h-4 text-[#00A2C9]" /> Registro de Acessos ({logs.length})
            </h3>
          </div>
          <div className="flex items-center gap-2">
            {logs.length > 0 && (
              <button
                type="button"
                onClick={onClearLogs}
                className="text-[10.5px] font-bold bg-rose-700 hover:bg-rose-800 text-white px-2.5 py-1 rounded"
              >
                Limpar Histórico
              </button>
            )}
            <button type="button" onClick={onClose} className="text-slate-300 hover:text-white p-1">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-2.5 overflow-y-auto flex-1 space-y-1.5">
          {logs.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-500">Nenhum acesso registrado ainda.</div>
          ) : (
            logs.map((log) => (
              <div
                key={log.id}
                className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-black text-slate-950">{log.userLogin}</div>
                  <div className="text-[10.5px] text-slate-600">
                    {formatDateTimeBR(log.timestamp)} • {log.device}
                  </div>
                </div>
                <div className="text-right text-[10.5px] shrink-0">
                  {log.lat != null && log.lng != null ? (
                    <a
                      href={`https://www.google.com/maps?q=${log.lat},${log.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-black text-[#0050A5] hover:underline bg-blue-50 border border-blue-200 px-2 py-1 rounded"
                    >
                      <MapPin className="w-3 h-3" /> Ver no Mapa ({Number(log.lat).toFixed(4)}, {Number(log.lng).toFixed(4)})
                    </a>
                  ) : (
                    <span className="text-slate-500 font-semibold">{log.locationStatus || 'Sem GPS'}</span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// TELA INICIAL PARA PERFIS RESTRITOS (EMPREITEIROS, COMPRAS, MONTAGEM, REVEST.)
// ============================================================================
function RestrictedProjectsHome({ user, projects, onSelectProject }) {
  return (
    <div className="space-y-2.5">
      <div className="bg-[#041028] text-white rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[10px] uppercase font-bold text-cyan-300">Bem-vindo(a)</div>
          <div className="text-sm font-black">{user.login}</div>
          <div className="text-[11px] text-slate-300">
            {user.allProjects
              ? `Você tem acesso a todas as ${projects.length} obra(s) cadastradas.`
              : `Exibindo as ${projects.length} obra(s) vinculadas ao seu nome (${user.matchName}).`}
          </div>
        </div>
      </div>

      {projects.length === 0 ? (
        <div className="bg-white border border-slate-300 rounded-xl p-6 text-center space-y-1">
          <div className="text-xs font-black text-slate-800">Nenhuma obra vinculada ao seu perfil</div>
          <div className="text-[11px] text-slate-500">
            Solicite à Diretoria para cadastrar seu nome ({user.matchName}) na aba Mão de Obra das suas obras.
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {projects.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelectProject(p.id)}
              className="text-left bg-white border border-slate-300 hover:border-[#0050A5] hover:bg-blue-50/40 rounded-xl p-3 shadow-xs transition flex flex-col justify-between gap-2 cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-[#041028] truncate">{p.nickname}</span>
                  <ChevronRight className="w-4 h-4 text-[#0050A5] shrink-0" />
                </div>
                <div className="text-[11px] text-slate-600 truncate mt-0.5">
                  {p.client || 'Sem cliente'} • {p.neighborhood || p.address || 'São Paulo'}
                </div>
              </div>
              <div className="flex items-center justify-between text-[10px] pt-1.5 border-t border-slate-100">
                <span className="font-bold px-2 py-0.5 rounded bg-blue-50 text-[#0050A5]">{p.stage}</span>
                <span className="text-slate-500 font-semibold">
                  Prazo: {formatDateBR(p.dueDate)}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// VISÃO GERAL: PAINEL GERAL (9 KPIs, 12 MESES MÓVEIS, COMPARATIVO %, CARTEIRA)
// ============================================================================
function OverviewPanel({ projects, onSelectProject, onRequestDeleteProject, onOpenDrillDown }) {
  const portfolioMetrics = useMemo(() => {
    const acc = {
      grossSale: 0,
      netSale: 0,
      received: 0,
      balanceToReceive: 0,
      actualCosts: 0,
      materialEquipForecast: 0,
      laborForecast: 0,
      forecastCosts: 0,
      totalCosts: 0,
      civilLaborPaid: 0,
      overdueCount: 0,
      pctScheduleSum: 0
    };
    projects.forEach((p) => {
      const m = calcProjectMetrics(p);
      acc.grossSale += m.grossSale;
      acc.netSale += m.netSale;
      acc.received += m.received;
      acc.balanceToReceive += m.balanceToReceive;
      acc.actualCosts += m.actualCosts;
      acc.materialEquipForecast += m.materialEquipForecast;
      acc.laborForecast += m.laborForecast;
      acc.forecastCosts += m.forecastCosts;
      acc.totalCosts += m.totalCosts;
      acc.civilLaborPaid += m.civilLaborPaid;
      if (m.isOverdue) acc.overdueCount += 1;
      acc.pctScheduleSum += m.pctSchedule;
    });
    return {
      ...acc,
      pctReceived: acc.grossSale > 0 ? (acc.received / acc.grossSale) * 100 : 0,
      pctActualCosts: acc.grossSale > 0 ? (acc.actualCosts / acc.grossSale) * 100 : 0,
      pctTotalCosts: acc.grossSale > 0 ? (acc.totalCosts / acc.grossSale) * 100 : 0,
      pctCivilMdo: acc.grossSale > 0 ? (acc.civilLaborPaid / acc.grossSale) * 100 : 0,
      pctSchedule: projects.length > 0 ? acc.pctScheduleSum / projects.length : 0
    };
  }, [projects]);

  // 12 meses móveis fixos (Faturamento x Despesas, sem Notas Fiscais)
  const monthlySeries = useMemo(() => {
    const now = new Date();
    const months = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }).replace('.', '');
      months.push({ ym, label, revenue: 0, expenses: 0 });
    }
    const byYm = Object.fromEntries(months.map((m) => [m.ym, m]));

    projects.forEach((p) => {
      (p.receipts || []).forEach((r) => {
        const key = String(r.date || '').slice(0, 7);
        if (byYm[key]) byYm[key].revenue += Number(r.amount) || 0;
      });
      (p.materials || [])
        .filter((i) => i.status !== 'A Comprar')
        .forEach((i) => {
          const key = String(i.date || '').slice(0, 7);
          if (byYm[key]) byYm[key].expenses += Number(i.total) || 0;
        });
      (p.equipment || [])
        .filter((i) => i.status !== 'A Comprar')
        .forEach((i) => {
          const key = String(i.date || '').slice(0, 7);
          if (byYm[key]) byYm[key].expenses += Number(i.total) || 0;
        });
      (p.laborPayments || []).forEach((lp) => {
        const key = String(lp.date || '').slice(0, 7);
        if (byYm[key]) byYm[key].expenses += Number(lp.amount) || 0;
      });
    });

    const maxVal = Math.max(1, ...months.map((m) => Math.max(m.revenue, m.expenses)));
    return { months, maxVal };
  }, [projects]);

  // Comparativo Financeiro por Obra em escala %
  const projectComparisonPct = useMemo(() => {
    const rows = projects.map((p) => {
      const m = calcProjectMetrics(p);
      const pctReceived = m.grossSale > 0 ? (m.received / m.grossSale) * 100 : 0;
      const pctActual = m.grossSale > 0 ? (m.actualCosts / m.grossSale) * 100 : 0;
      const pctTotal = m.grossSale > 0 ? (m.totalCosts / m.grossSale) * 100 : 0;
      return { project: p, m, pctReceived, pctActual, pctTotal };
    });
    const maxPct = Math.max(
      100,
      ...rows.map((r) => Math.max(r.pctReceived, r.pctActual, r.pctTotal))
    );
    return { rows, maxPct };
  }, [projects]);

  return (
    <div className="space-y-2.5">
      <KpiStrip metrics={portfolioMetrics} onOpenDrillDown={onOpenDrillDown} isOverview />

      {/* Gráficos Lado a Lado */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
        {/* Gráfico 1: Mensal: Faturamento x Despesas (12 Meses Móveis Fixos) */}
        <CollapsibleBlock
          title="Mensal: Faturamento × Despesas (12 Meses Móveis)"
          icon={BarChart3}
          bodyClassName="p-2.5"
          rightContent={
            <div className="flex items-center gap-2 text-[10px] font-bold">
              <span className="flex items-center gap-1 text-[#0050A5]">
                <span className="w-2 h-2 rounded-xs bg-[#0050A5] inline-block" /> Faturamento
              </span>
              <span className="flex items-center gap-1 text-rose-600">
                <span className="w-2 h-2 rounded-xs bg-rose-500 inline-block" /> Despesas
              </span>
            </div>
          }
        >
          <div className="h-40 flex items-end gap-1.5 pt-4 pb-1 px-1 overflow-x-auto">
            {monthlySeries.months.map((m) => {
              const revH = Math.round((m.revenue / monthlySeries.maxVal) * 100);
              const expH = Math.round((m.expenses / monthlySeries.maxVal) * 100);
              return (
                <div
                  key={m.ym}
                  className="flex-1 min-w-[26px] h-full flex flex-col justify-end items-center gap-1"
                  title={`${m.label}\nFaturamento: ${formatBRL(m.revenue)}\nDespesas: ${formatBRL(m.expenses)}`}
                >
                  <div className="w-full flex-1 flex items-end justify-center gap-0.5">
                    <div
                      className="w-2.5 bg-[#0050A5] rounded-t transition-all"
                      style={{ height: `${Math.max(m.revenue > 0 ? 4 : 0, revH)}%` }}
                    />
                    <div
                      className="w-2.5 bg-rose-500 rounded-t transition-all"
                      style={{ height: `${Math.max(m.expenses > 0 ? 4 : 0, expH)}%` }}
                    />
                  </div>
                  <span className="text-[9px] font-bold text-slate-600 truncate">{m.label}</span>
                </div>
              );
            })}
          </div>
        </CollapsibleBlock>

        {/* Gráfico 2: Comparativo Financeiro por Obra (Escala %) */}
        <CollapsibleBlock
          title="Comparativo Financeiro por Obra (% sobre Venda Bruta)"
          icon={TrendingUp}
          bodyClassName="p-2.5 space-y-2"
          rightContent={
            <div className="flex items-center gap-2 text-[9.5px] font-bold">
              <span className="text-emerald-700">■ Rec.%</span>
              <span className="text-rose-700">■ Atual%</span>
              <span className="text-amber-700">■ Total%</span>
            </div>
          }
        >
          {projectComparisonPct.rows.length === 0 ? (
            <div className="text-center py-6 text-xs text-slate-500">Nenhuma obra cadastrada.</div>
          ) : (
            <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
              {projectComparisonPct.rows.map(({ project, m, pctReceived, pctActual, pctTotal }) => (
                <div
                  key={project.id}
                  className="space-y-0.5"
                  title={`${project.nickname}\nVenda Bruta: ${formatBRL(m.grossSale)}\nRecebido: ${formatBRL(m.received)} (${pctReceived.toFixed(1)}%)\nCustos Atuais: ${formatBRL(m.actualCosts)} (${pctActual.toFixed(1)}%)\nTotal Custos: ${formatBRL(m.totalCosts)} (${pctTotal.toFixed(1)}%)`}
                >
                  <div className="flex items-center justify-between text-[10.5px]">
                    <button
                      type="button"
                      onClick={() => onSelectProject(project.id)}
                      className="font-black text-slate-900 hover:text-[#0050A5] truncate"
                    >
                      {project.nickname}
                    </button>
                    <span className="text-[9.5px] font-bold text-slate-600 shrink-0">
                      Rec {pctReceived.toFixed(0)}% • Atual {pctActual.toFixed(0)}% • Total {pctTotal.toFixed(0)}%
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 rounded-full"
                        style={{ width: `${Math.min(100, (pctReceived / projectComparisonPct.maxPct) * 100)}%` }}
                      />
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-rose-600 rounded-full"
                        style={{ width: `${Math.min(100, (pctActual / projectComparisonPct.maxPct) * 100)}%` }}
                      />
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-500 rounded-full"
                        style={{ width: `${Math.min(100, (pctTotal / projectComparisonPct.maxPct) * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CollapsibleBlock>
      </div>

      {/* Carteira de Obras */}
      <CollapsibleBlock
        title={`Carteira de Obras (${projects.length})`}
        icon={Layers}
        darkHeader
        bodyClassName="p-0"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-xs leading-tight">
            <thead className="bg-slate-100 text-[10px] uppercase text-slate-700 border-b border-slate-300">
              <tr>
                <th className="text-left px-2.5 py-1.5">Obra / Cliente</th>
                <th className="text-left px-2 py-1.5">Etapa</th>
                <th className="text-right px-2 py-1.5">Venda Bruta</th>
                <th className="text-right px-2 py-1.5">Recebido</th>
                <th className="text-right px-2 py-1.5">Custos Totais</th>
                <th className="text-center px-2 py-1.5">% Prazo</th>
                <th className="w-8"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {projects.map((p) => {
                const m = calcProjectMetrics(p);
                return (
                  <tr key={p.id} className="hover:bg-blue-50/50">
                    <td className="px-2.5 py-1.5">
                      <button
                        type="button"
                        onClick={() => onSelectProject(p.id)}
                        className="text-left group"
                      >
                        <div className="font-black text-[#0050A5] group-hover:underline">{p.nickname}</div>
                        <div className="text-[10px] text-slate-600">{p.client || 'Sem cliente'} • {p.neighborhood || 'SP'}</div>
                      </button>
                    </td>
                    <td className="px-2 py-1.5">
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 whitespace-nowrap">
                        {p.stage}
                      </span>
                    </td>
                    <td className="px-2 py-1.5 text-right font-black text-slate-900 whitespace-nowrap">{formatBRL(m.grossSale)}</td>
                    <td className="px-2 py-1.5 text-right font-bold text-emerald-800 whitespace-nowrap">
                      {formatBRL(m.received)} <span className="text-[9.5px] text-slate-500">({m.pctReceived.toFixed(0)}%)</span>
                    </td>
                    <td className="px-2 py-1.5 text-right font-bold text-rose-800 whitespace-nowrap">{formatBRL(m.totalCosts)}</td>
                    <td className="px-2 py-1.5 text-center whitespace-nowrap">
                      <span className={`text-[10px] font-black px-1.5 py-0.5 rounded ${m.isOverdue ? 'bg-rose-100 text-rose-800' : 'bg-blue-50 text-[#0050A5]'}`}>
                        {m.pctSchedule}%{m.isOverdue ? ` (+${m.daysOverdue}d)` : ''}
                      </span>
                    </td>
                    <td className="px-1.5 py-1.5 text-center">
                      <button
                        type="button"
                        onClick={() => onRequestDeleteProject(p)}
                        className="text-slate-400 hover:text-rose-700 p-1"
                        title="Excluir obra"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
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
// ABA 1: 1 PÁGINA DA OBRA (9 KPIs + ANDAMENTO COMPACTO SEM CLIMA + RESUMOS)
// ============================================================================
function TabOnePage({ project, updateProject, onNavigateTab, onOpenDrillDown, onPreviewAttachment }) {
  const m = calcProjectMetrics(project);
  const groups = getProjectLaborGroups(project);
  const history = [...(project.andamentoHistorico || [])].sort((a, b) =>
    String(b.date || '').localeCompare(String(a.date || ''))
  );

  const [showAddAndamento, setShowAddAndamento] = useState(false);
  const [newDate, setNewDate] = useState(todayISO());
  const [newStage, setNewStage] = useState(project.stage || STAGES[0]);
  const [newDesc, setNewDesc] = useState('');
  const [editingEntryId, setEditingEntryId] = useState(null);
  const [editDate, setEditDate] = useState('');
  const [editStage, setEditStage] = useState('');
  const [editDesc, setEditDesc] = useState('');

  const handleAddAndamento = (e) => {
    e.preventDefault();
    const item = {
      id: `and-${Date.now()}`,
      date: newDate || todayISO(),
      stage: newStage || project.stage,
      description: newDesc.trim() || 'Atualização de andamento'
    };
    updateProject({
      stage: item.stage,
      andamentoHistorico: [item, ...(project.andamentoHistorico || [])]
    });
    setNewDesc('');
    setShowAddAndamento(false);
  };

  const startEditEntry = (entry) => {
    setEditingEntryId(entry.id);
    setEditDate(entry.date || todayISO());
    setEditStage(entry.stage || STAGES[0]);
    setEditDesc(entry.description || '');
  };

  const saveEditEntry = (id) => {
    const next = (project.andamentoHistorico || []).map((h) =>
      h.id === id ? { ...h, date: editDate, stage: editStage, description: editDesc } : h
    );
    const latest = [...next].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))[0];
    updateProject({
      andamentoHistorico: next,
      ...(latest ? { stage: latest.stage } : {})
    });
    setEditingEntryId(null);
  };

  const deleteEntry = (id) => {
    updateProject({
      andamentoHistorico: (project.andamentoHistorico || []).filter((h) => h.id !== id)
    });
  };

  const projectDocName = project.attachments?.projects || '';

  return (
    <div className="space-y-2.5">
      <KpiStrip metrics={m} onOpenDrillDown={onOpenDrillDown} isOverview={false} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-2">
        {/* Andamento da Obra Compacto (SEM CLIMA) */}
        <div className="lg:col-span-7">
          <CollapsibleBlock
            title="Andamento da Obra"
            icon={Calendar}
            bodyClassName="p-2 space-y-1.5"
            rightContent={
              <div className="flex items-center gap-1">
                {projectDocName && (
                  <button
                    type="button"
                    onClick={() =>
                      onPreviewAttachment({
                        label: 'Projeto da Obra',
                        field: 'projects',
                        name: projectDocName,
                        fileData: project.attachmentFiles?.projects || null
                      })
                    }
                    className="text-[10px] font-black bg-[#007B9E] hover:bg-[#006482] text-white px-2 py-0.5 rounded flex items-center gap-1"
                  >
                    <Eye className="w-3 h-3" /> Projeto
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setNewStage(project.stage || STAGES[0]);
                    setShowAddAndamento((v) => !v);
                  }}
                  className="text-[10px] font-black bg-[#0050A5] hover:bg-[#003f82] text-white px-2 py-0.5 rounded"
                >
                  {showAddAndamento ? 'Fechar' : '+ Atualizar'}
                </button>
              </div>
            }
          >
            {/* Linha única de Etapa Atual */}
            <div className="flex flex-wrap items-center justify-between gap-1.5 bg-slate-50 border border-slate-200 rounded px-2 py-1">
              <span className="text-[10.5px] font-black text-slate-700">Etapa Atual:</span>
              <select
                value={project.stage || STAGES[0]}
                onChange={(e) => updateProject({ stage: e.target.value })}
                className="flex-1 min-w-[160px] text-xs font-black border border-slate-300 rounded px-2 py-0.5 bg-white text-[#0050A5]"
              >
                {STAGES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <span className="text-[10px] font-bold text-slate-600">
                Prazo: {formatDateBR(project.dueDate)}
              </span>
            </div>

            {showAddAndamento && (
              <form onSubmit={handleAddAndamento} className="bg-blue-50/70 border border-blue-200 rounded p-2 grid grid-cols-1 sm:grid-cols-12 gap-1.5">
                <input
                  type="date"
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="sm:col-span-3 text-xs border border-slate-300 rounded px-1.5 py-1"
                  required
                />
                <select
                  value={newStage}
                  onChange={(e) => setNewStage(e.target.value)}
                  className="sm:col-span-4 text-xs font-bold border border-slate-300 rounded px-1.5 py-1 bg-white"
                >
                  {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <input
                  type="text"
                  placeholder="Descrição breve do avanço..."
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="sm:col-span-4 text-xs border border-slate-300 rounded px-2 py-1"
                />
                <button type="submit" className="sm:col-span-1 bg-[#0050A5] text-white text-xs font-black rounded py-1">
                  OK
                </button>
              </form>
            )}

            {/* Histórico compacto em 1 linha por registro */}
            <div className="divide-y divide-slate-200 max-h-48 overflow-y-auto">
              {history.length === 0 ? (
                <div className="text-center py-3 text-[11px] text-slate-500">
                  Nenhum registro de andamento. Toque em <strong>+ Atualizar</strong>.
                </div>
              ) : (
                history.map((h) =>
                  editingEntryId === h.id ? (
                    <div key={h.id} className="py-1.5 flex flex-wrap items-center gap-1 bg-amber-50/70 px-1 rounded">
                      <input
                        type="date"
                        value={editDate}
                        onChange={(e) => setEditDate(e.target.value)}
                        className="text-[11px] border border-slate-300 rounded px-1 py-0.5"
                      />
                      <select
                        value={editStage}
                        onChange={(e) => setEditStage(e.target.value)}
                        className="text-[11px] font-bold border border-slate-300 rounded px-1 py-0.5 bg-white"
                      >
                        {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                      <input
                        type="text"
                        value={editDesc}
                        onChange={(e) => setEditDesc(e.target.value)}
                        className="flex-1 min-w-[120px] text-[11px] border border-slate-300 rounded px-1.5 py-0.5"
                      />
                      <button
                        type="button"
                        onClick={() => saveEditEntry(h.id)}
                        className="text-[10px] font-black bg-emerald-600 text-white px-2 py-0.5 rounded"
                      >
                        Salvar
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingEntryId(null)}
                        className="text-[10px] font-bold text-slate-600 px-1.5 py-0.5"
                      >
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <div
                      key={h.id}
                      className="py-1 flex items-center justify-between gap-2 text-[11px] hover:bg-slate-50"
                    >
                      <button
                        type="button"
                        onClick={() => startEditEntry(h)}
                        className="flex items-center gap-1.5 min-w-0 flex-1 text-left"
                        title="Clique para editar"
                      >
                        <span className="font-black text-slate-500 shrink-0">
                          {formatDateBR(h.date).slice(0, 5)}
                        </span>
                        <span className="font-black text-[#0050A5] shrink-0">• {h.stage}</span>
                        {h.description && (
                          <span className="text-slate-700 truncate">— {h.description}</span>
                        )}
                      </button>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditEntry(h)}
                          className="text-slate-400 hover:text-[#0050A5] p-0.5"
                          title="Editar"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteEntry(h.id)}
                          className="text-slate-400 hover:text-rose-700 p-0.5"
                          title="Excluir"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  )
                )
              )}
            </div>
          </CollapsibleBlock>
        </div>

        {/* Painel de Anéis + Previsão & Suprimentos */}
        <div className="lg:col-span-5 space-y-2">
          <CollapsibleBlock title="Previsão & Suprimentos" icon={Package} bodyClassName="p-2.5 space-y-2">
            <div className="grid grid-cols-4 gap-1 text-center">
              <MiniRing pct={m.pctReceived} color="#059669" label="Recebido" sublabel={formatCompactBRL(m.received)} />
              <MiniRing pct={m.pctTotalCosts} color="#e11d48" label="Custos" sublabel={formatCompactBRL(m.totalCosts)} />
              <MiniRing pct={m.pctSchedule} color={m.isOverdue ? '#be123c' : '#007B9E'} label="Prazo" sublabel={`${m.daysElapsed}d/${m.daysTotal}d`} />
              <MiniRing pct={m.pctChecklist} color="#0050A5" label="Checklist" sublabel={`${m.checklistDone}/${m.checklistTotal}`} />
            </div>

            <div className="grid grid-cols-2 gap-1.5 text-[11px] pt-1 border-t border-slate-100">
              <button
                type="button"
                onClick={() => onNavigateTab('materiais')}
                className="text-left bg-slate-50 hover:bg-blue-50 border border-slate-200 rounded p-1.5"
              >
                <div className="text-[9.5px] font-bold text-slate-500">Materiais (A Comprar)</div>
                <div className="font-black text-amber-800">{formatBRL(m.matForecast)}</div>
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('equipamentos')}
                className="text-left bg-slate-50 hover:bg-blue-50 border border-slate-200 rounded p-1.5"
              >
                <div className="text-[9.5px] font-bold text-slate-500">Equipamentos (A Comprar)</div>
                <div className="font-black text-amber-800">{formatBRL(m.eqForecast)}</div>
              </button>
            </div>
          </CollapsibleBlock>

          <CollapsibleBlock
            title={`Mão de Obra (${groups.length} grupos)`}
            icon={Wrench}
            bodyClassName="p-2 space-y-1"
            rightContent={
              <button
                type="button"
                onClick={() => onNavigateTab('mdo')}
                className="text-[10px] font-black text-[#0050A5] hover:underline"
              >
                Abrir aba →
              </button>
            }
          >
            {groups.map((g) => {
              const b = calcContractorBudget(project, g);
              return (
                <div key={g} className="text-[11px] flex items-center justify-between gap-2 py-0.5 border-b border-slate-100 last:border-0">
                  <div className="min-w-0">
                    <span className="font-bold text-slate-900">{g}</span>
                    {project.laborContractors?.[g] && (
                      <span className="text-[10px] text-slate-500 ml-1">({project.laborContractors[g]})</span>
                    )}
                  </div>
                  <div className="shrink-0 font-black text-slate-800">
                    {formatCompactBRL(b.paid)} / {formatCompactBRL(b.totalBudget)}
                  </div>
                </div>
              );
            })}
          </CollapsibleBlock>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// BLOCO REUTILIZÁVEL: PRAZO ACORDADO (DIAS ÚTEIS / CORRIDOS + DIAS ATÉ HOJE)
// ============================================================================
function PrazoAcordadoBlock({ project, updateProject }) {
  const startDate = project.startDate || '';
  const dueDate = project.dueDate || '';
  const deadlineType = project.deadlineType || 'corridos';
  const deadlineDays = project.deadlineDays ?? (startDate && dueDate ? countCalendarDaysBetween(startDate, dueDate) : 60);

  const today = todayISO();
  const elapsedCalendar = startDate ? countCalendarDaysBetween(startDate, today) : 0;
  const elapsedBusiness = startDate ? countBusinessDaysBetween(startDate, today) : 0;

  const recalcDueDate = (nextStart, nextDays, nextType) => {
    if (!nextStart) return dueDate;
    return nextType === 'uteis'
      ? addBusinessDays(nextStart, nextDays)
      : addCalendarDays(nextStart, nextDays);
  };

  return (
    <CollapsibleBlock title="Prazo Acordado" icon={Clock} bodyClassName="p-2.5 space-y-2">
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
        <div>
          <label className="text-[10px] font-bold text-slate-600">Data de Início</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => {
              const nextStart = e.target.value;
              updateProject({
                startDate: nextStart,
                dueDate: recalcDueDate(nextStart, deadlineDays, deadlineType)
              });
            }}
            className="w-full text-xs border border-slate-300 rounded px-2 py-1"
          />
        </div>

        <div>
          <label className="text-[10px] font-bold text-slate-600">Prazo (Dias)</label>
          <input
            type="number"
            min="0"
            value={deadlineDays}
            onChange={(e) => {
              const nextDays = parseInt(e.target.value, 10) || 0;
              updateProject({
                deadlineDays: nextDays,
                dueDate: recalcDueDate(startDate, nextDays, deadlineType)
              });
            }}
            className="w-full text-xs font-black border border-slate-300 rounded px-2 py-1"
          />
        </div>

        <div>
          <label className="text-[10px] font-bold text-slate-600">Tipo de Contagem</label>
          <select
            value={deadlineType}
            onChange={(e) => {
              const nextType = e.target.value;
              updateProject({
                deadlineType: nextType,
                dueDate: recalcDueDate(startDate, deadlineDays, nextType)
              });
            }}
            className="w-full text-xs font-bold border border-slate-300 rounded px-2 py-1 bg-white"
          >
            <option value="corridos">Dias Corridos</option>
            <option value="uteis">Dias Úteis</option>
          </select>
        </div>

        <div>
          <label className="text-[10px] font-bold text-slate-600">Previsão de Término</label>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => updateProject({ dueDate: e.target.value })}
            className="w-full text-xs font-black border border-slate-300 rounded px-2 py-1 text-[#0050A5]"
          />
        </div>

        <div className="col-span-2 sm:col-span-1 bg-blue-50 border border-blue-200 rounded px-2 py-1 flex flex-col justify-center">
          <div className="text-[9.5px] font-bold text-[#0050A5] uppercase">Dias até hoje</div>
          <div className="text-xs font-black text-[#041028]">
            {elapsedCalendar}d corr. • {elapsedBusiness}d úteis
          </div>
        </div>
      </div>
    </CollapsibleBlock>
  );
}

// ============================================================================
// ABA 2: DADOS CADASTRAIS
// ============================================================================
function TabDadosCadastrais({ project, updateProject }) {
  return (
    <div className="space-y-2.5">
      <CollapsibleBlock title="Dados Acordados na Venda & Identificação da Obra" icon={FileText} bodyClassName="p-2.5 space-y-2">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          <div>
            <label className="text-[10px] font-bold text-slate-600">Apelido da Obra</label>
            <input
              type="text"
              value={project.nickname || ''}
              onChange={(e) => updateProject({ nickname: e.target.value })}
              className="w-full text-xs font-black border border-slate-300 rounded px-2 py-1"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-600">Nome do Cliente</label>
            <input
              type="text"
              value={project.client || ''}
              onChange={(e) => updateProject({ client: e.target.value })}
              className="w-full text-xs font-bold border border-slate-300 rounded px-2 py-1"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-600">Responsável Técnico / Engenheiro</label>
            <input
              type="text"
              value={project.manager || ''}
              onChange={(e) => updateProject({ manager: e.target.value })}
              className="w-full text-xs border border-slate-300 rounded px-2 py-1"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-600">Endereço Completo</label>
            <input
              type="text"
              value={project.address || ''}
              onChange={(e) => updateProject({ address: e.target.value })}
              className="w-full text-xs border border-slate-300 rounded px-2 py-1"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-600">Bairro / Cidade</label>
            <input
              type="text"
              value={project.neighborhood || ''}
              onChange={(e) => updateProject({ neighborhood: e.target.value })}
              className="w-full text-xs border border-slate-300 rounded px-2 py-1"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-600">Etapa Atual</label>
            <select
              value={project.stage || STAGES[0]}
              onChange={(e) => updateProject({ stage: e.target.value })}
              className="w-full text-xs font-bold border border-slate-300 rounded px-2 py-1 bg-white"
            >
              {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-600">Tipo de Piscina</label>
            <input
              type="text"
              value={project.poolType || ''}
              onChange={(e) => updateProject({ poolType: e.target.value })}
              className="w-full text-xs border border-slate-300 rounded px-2 py-1"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-600">Dimensões (C × L × P)</label>
            <input
              type="text"
              value={project.dimensions || ''}
              onChange={(e) => updateProject({ dimensions: e.target.value })}
              className="w-full text-xs border border-slate-300 rounded px-2 py-1"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-600">Canal de Origem</label>
            <input
              type="text"
              value={project.channel || ''}
              onChange={(e) => updateProject({ channel: e.target.value })}
              className="w-full text-xs border border-slate-300 rounded px-2 py-1"
            />
          </div>
        </div>
        <div>
          <label className="text-[10px] font-bold text-slate-600">Observações Técnicas / Escopo</label>
          <textarea
            rows={2}
            value={project.notes || ''}
            onChange={(e) => updateProject({ notes: e.target.value })}
            className="w-full text-xs border border-slate-300 rounded px-2 py-1"
          />
        </div>
      </CollapsibleBlock>

      <PrazoAcordadoBlock project={project} updateProject={updateProject} />
    </div>
  );
}

// ============================================================================
// ABA 3: VENDAS (SEM ORÇAMENTO MDO, PRAZO ACORDADO E ANEXOS NO FINAL)
// ============================================================================
function TabVenda({ project, updateProject, onAttachFile, onPreviewAttachment }) {
  const m = calcProjectMetrics(project);

  // Aditivos da Venda
  const [addDate, setAddDate] = useState(todayISO());
  const [addType, setAddType] = useState('aditivo');
  const [addRef, setAddRef] = useState('');
  const [addAmount, setAddAmount] = useState('');

  // Recebimentos do Cliente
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
      reference: addRef.trim() || (addType === 'deducao' ? 'Dedução Contratual' : 'Aditivo de Venda'),
      amount: val
    };
    updateProject({ saleAdditives: [item, ...(project.saleAdditives || [])] });
    setAddRef('');
    setAddAmount('');
  };

  const handleAddReceipt = (e) => {
    e.preventDefault();
    const val = parseFloat(recAmount);
    if (!val || val <= 0) return;
    const item = {
      id: `rec-${Date.now()}`,
      date: recDate || todayISO(),
      description: recDesc.trim() || 'Parcela Recebida',
      amount: val
    };
    updateProject({ receipts: [item, ...(project.receipts || [])] });
    setRecDesc('');
    setRecAmount('');
  };

  const attachmentSlots = [
    { field: 'contract', label: 'Contrato Assinado' },
    { field: 'budget', label: 'Orçamento Aprovado' },
    { field: 'projects', label: 'Projetos (Estrutural / Hidráulico)' }
  ];

  return (
    <div className="space-y-2.5">
      {/* Valores da Venda & Impostos */}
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
              value={project.taxRate ?? 8}
              onChange={(e) => updateProject({ taxRate: parseFloat(e.target.value) || 0 })}
              className="w-full text-xs font-bold border border-slate-300 rounded px-2 py-1"
            />
          </div>
          <div className="bg-blue-50 border border-blue-200 rounded px-2 py-1">
            <div className="text-[9.5px] font-bold text-[#0050A5]">Venda Bruta Total</div>
            <div className="text-xs font-black text-[#041028]">{formatBRL(m.grossSale)}</div>
          </div>
          <div className="bg-rose-50 border border-rose-200 rounded px-2 py-1">
            <div className="text-[9.5px] font-bold text-rose-700">Impostos Est.</div>
            <div className="text-xs font-black text-rose-900">{formatBRL(m.estimatedTax)}</div>
          </div>
          <div className="bg-emerald-50 border border-emerald-200 rounded px-2 py-1">
            <div className="text-[9.5px] font-bold text-emerald-700">Receita Líquida</div>
            <div className="text-xs font-black text-emerald-900">{formatBRL(m.netSale)}</div>
          </div>
        </div>
      </CollapsibleBlock>

      {/* Prazo Acordado */}
      <PrazoAcordadoBlock project={project} updateProject={updateProject} />

      {/* Aditivos e Recebimentos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 items-start">
        <CollapsibleBlock title={`Aditivos / Deduções da Venda (${(project.saleAdditives || []).length})`} bodyClassName="p-2.5 space-y-2">
          <form onSubmit={handleAddSaleAdditive} className="grid grid-cols-12 gap-1.5">
            <input type="date" value={addDate} onChange={(e) => setAddDate(e.target.value)} className="col-span-4 text-xs border border-slate-300 rounded px-1.5 py-1" />
            <select value={addType} onChange={(e) => setAddType(e.target.value)} className="col-span-4 text-xs font-bold border border-slate-300 rounded px-1.5 py-1 bg-white">
              <option value="aditivo">+ Aditivo</option>
              <option value="deducao">- Dedução</option>
            </select>
            <input type="number" step="0.01" placeholder="Valor R$" value={addAmount} onChange={(e) => setAddAmount(e.target.value)} className="col-span-4 text-xs font-black border border-slate-300 rounded px-1.5 py-1" required />
            <input type="text" placeholder="Motivo / Referência..." value={addRef} onChange={(e) => setAddRef(e.target.value)} className="col-span-9 text-xs border border-slate-300 rounded px-2 py-1" />
            <button type="submit" className="col-span-3 bg-[#0050A5] text-white text-xs font-black rounded py-1">+ Add</button>
          </form>
          <div className="divide-y divide-slate-200">
            {(project.saleAdditives || []).map((a) => (
              <div key={a.id} className="py-1 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <span className="text-[10px] text-slate-500 mr-1.5">{formatDateBR(a.date)}</span>
                  <span className="font-bold text-slate-900">{a.reference}</span>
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
            ))}
          </div>
        </CollapsibleBlock>

        <CollapsibleBlock
          title={`Recebimentos do Cliente (${(project.receipts || []).length})`}
          bodyClassName="p-2.5 space-y-2"
          rightContent={
            <span className="text-[10px] font-black text-emerald-800">
              Total: {formatBRL(m.received)}
            </span>
          }
        >
          <form onSubmit={handleAddReceipt} className="grid grid-cols-12 gap-1.5">
            <input type="date" value={recDate} onChange={(e) => setRecDate(e.target.value)} className="col-span-4 text-xs border border-slate-300 rounded px-1.5 py-1" />
            <input type="text" placeholder="Descrição da parcela..." value={recDesc} onChange={(e) => setRecDesc(e.target.value)} className="col-span-5 text-xs border border-slate-300 rounded px-2 py-1" />
            <input type="number" step="0.01" placeholder="Valor R$" value={recAmount} onChange={(e) => setRecAmount(e.target.value)} className="col-span-3 text-xs font-black border border-slate-300 rounded px-1.5 py-1" required />
            <button type="submit" className="col-span-12 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black rounded py-1">
              + Registrar Recebimento
            </button>
          </form>
          <div className="divide-y divide-slate-200">
            {(project.receipts || []).map((r) => (
              <div key={r.id} className="py-1 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <span className="text-[10px] text-slate-500 mr-1.5">{formatDateBR(r.date)}</span>
                  <span className="font-bold text-slate-900">{r.description}</span>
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
            ))}
          </div>
        </CollapsibleBlock>
      </div>

      {/* Anexos Acordados NO FINAL da aba Vendas (3 colunas no desktop) */}
      <CollapsibleBlock title="Anexos Acordados (Contrato, Orçamento e Projetos)" icon={Paperclip} bodyClassName="p-2.5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          {attachmentSlots.map(({ field, label }) => {
            const fileName = project.attachments?.[field] || '';
            const fileData = project.attachmentFiles?.[field] || null;
            return (
              <div key={field} className="border border-slate-300 rounded-lg p-2 bg-slate-50 flex flex-col justify-between gap-1.5">
                <div>
                  <div className="text-[10px] font-black uppercase text-slate-600">{label}</div>
                  <div className="text-xs font-bold text-slate-900 truncate mt-0.5">
                    {fileName || 'Nenhum arquivo anexado'}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <label className="flex-1 text-center text-[11px] font-black bg-white hover:bg-blue-50 text-[#0050A5] border border-slate-300 rounded px-2 py-1 cursor-pointer">
                    {fileName ? 'Trocar Arquivo' : '+ Anexar'}
                    <input
                      type="file"
                      accept="image/*,.pdf,.dwg,.dxf,.doc,.docx,.xls,.xlsx"
                      className="hidden"
                      onChange={(e) => onAttachFile(field, e)}
                    />
                  </label>
                  {fileName && (
                    <button
                      type="button"
                      onClick={() => onPreviewAttachment({ label, field, name: fileName, fileData })}
                      className="text-[11px] font-black bg-[#007B9E] hover:bg-[#006482] text-white rounded px-2.5 py-1 flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" /> Visualizar
                    </button>
                  )}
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
// ABA 4: MÃO DE OBRA (GRUPOS CONFIGURÁVEIS, EMPREITEIRO, DATA INÍCIO E FIM)
// ============================================================================
function TabMaoDeObra({ project, updateProject, allContractorNames, onOpenGestaoMdo }) {
  const groups = getProjectLaborGroups(project);
  const [newGroupName, setNewGroupName] = useState('');
  const [newContractorName, setNewContractorName] = useState('');
  const [newStartDate, setNewStartDate] = useState('');
  const [newEndDate, setNewEndDate] = useState('');
  const [newBudget, setNewBudget] = useState('');
  const [confirmDeleteGroup, setConfirmDeleteGroup] = useState(null);

  const handleAddGroup = (e) => {
    e.preventDefault();
    const clean = newGroupName.trim();
    if (!clean || groups.includes(clean)) return;
    updateProject({
      laborGroups: [...groups, clean],
      laborBudgets: { ...(project.laborBudgets || {}), [clean]: parseFloat(newBudget) || 0 },
      laborContractors: { ...(project.laborContractors || {}), [clean]: newContractorName.trim() },
      laborDates: {
        ...(project.laborDates || {}),
        [clean]: { start: newStartDate, end: newEndDate }
      }
    });
    setNewGroupName('');
    setNewContractorName('');
    setNewStartDate('');
    setNewEndDate('');
    setNewBudget('');
  };

  const handleDeleteGroup = (group) => {
    const nextGroups = groups.filter((g) => g !== group);
    const nextBudgets = { ...(project.laborBudgets || {}) };
    delete nextBudgets[group];
    const nextContractors = { ...(project.laborContractors || {}) };
    delete nextContractors[group];
    const nextDates = { ...(project.laborDates || {}) };
    delete nextDates[group];
    updateProject({
      laborGroups: nextGroups,
      laborBudgets: nextBudgets,
      laborContractors: nextContractors,
      laborDates: nextDates
    });
    setConfirmDeleteGroup(null);
  };

  return (
    <div className="space-y-2.5">
      {/* Cabeçalho / Adicionar Grupo Configurável */}
      <CollapsibleBlock
        title={`Grupos de Mão de Obra (${groups.length})`}
        icon={Wrench}
        bodyClassName="p-2.5 space-y-2"
        rightContent={
          <button
            type="button"
            onClick={onOpenGestaoMdo}
            className="text-[10.5px] font-black bg-[#0050A5] hover:bg-[#003f82] text-white px-2.5 py-1 rounded flex items-center gap-1"
          >
            <Wallet className="w-3.5 h-3.5" /> Lançar Pagamento (Conta-Corrente)
          </button>
        }
      >
        <form onSubmit={handleAddGroup} className="grid grid-cols-1 sm:grid-cols-12 gap-1.5">
          <input
            type="text"
            placeholder="Nome do grupo (ex: Escavação)"
            value={newGroupName}
            onChange={(e) => setNewGroupName(e.target.value)}
            className="sm:col-span-3 text-xs font-bold border border-slate-300 rounded px-2 py-1"
            required
          />
          <input
            type="text"
            list="lazertec-mdo-empreiteiros"
            placeholder="Nome do Empreiteiro"
            value={newContractorName}
            onChange={(e) => setNewContractorName(e.target.value)}
            className="sm:col-span-3 text-xs border border-slate-300 rounded px-2 py-1"
          />
          <input
            type="date"
            title="Data Início"
            value={newStartDate}
            onChange={(e) => setNewStartDate(e.target.value)}
            className="sm:col-span-2 text-xs border border-slate-300 rounded px-1.5 py-1"
          />
          <input
            type="date"
            title="Data Fim"
            value={newEndDate}
            onChange={(e) => setNewEndDate(e.target.value)}
            className="sm:col-span-2 text-xs border border-slate-300 rounded px-1.5 py-1"
          />
          <input
            type="number"
            step="0.01"
            placeholder="Orç. R$"
            value={newBudget}
            onChange={(e) => setNewBudget(e.target.value)}
            className="sm:col-span-1 text-xs font-bold border border-slate-300 rounded px-1.5 py-1"
          />
          <button type="submit" className="sm:col-span-1 bg-[#0050A5] hover:bg-[#003f82] text-white text-xs font-black rounded py-1">
            + Add
          </button>
        </form>
      </CollapsibleBlock>

      {/* Lista de Cartões por Grupo */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
        {groups.map((group) => {
          const b = calcContractorBudget(project, group);
          const groupPayments = (project.laborPayments || []).filter((lp) => lp.group === group);
          const dates = project.laborDates?.[group] || { start: '', end: '' };
          const dur = dates.start && dates.end ? countCalendarDaysBetween(dates.start, dates.end) : null;
          const hasData = b.totalBudget > 0 || b.paid > 0;

          return (
            <CollapsibleBlock
              key={group}
              title={group}
              bodyClassName="p-2.5 space-y-2"
              rightContent={
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-black text-emerald-800">{Math.round(b.pct)}% pago</span>
                  {confirmDeleteGroup === group ? (
                    <div className="flex items-center gap-1">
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
                        className="text-[10px] font-bold text-slate-600 px-1"
                      >
                        Não
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => (hasData ? setConfirmDeleteGroup(group) : handleDeleteGroup(group))}
                      className="text-slate-400 hover:text-rose-700 p-0.5"
                      title="Excluir grupo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              }
            >
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                <div className="col-span-2">
                  <label className="text-[9.5px] font-bold text-slate-500">Empreiteiro</label>
                  <input
                    type="text"
                    list="lazertec-mdo-empreiteiros"
                    placeholder="Nome do empreiteiro"
                    value={project.laborContractors?.[group] || ''}
                    onChange={(e) =>
                      updateProject({
                        laborContractors: { ...(project.laborContractors || {}), [group]: e.target.value }
                      })
                    }
                    className="w-full text-xs font-bold border border-slate-300 rounded px-2 py-0.5"
                  />
                </div>
                <div>
                  <label className="text-[9.5px] font-bold text-slate-500">Orçamento Base (R$)</label>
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
                    className="w-full text-xs font-black border border-slate-300 rounded px-2 py-0.5"
                  />
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded px-2 py-0.5 flex flex-col justify-center">
                  <div className="text-[9px] font-bold text-slate-500">Saldo Restante</div>
                  <div className="text-xs font-black text-amber-800">{formatBRL(b.balance)}</div>
                </div>

                <div>
                  <label className="text-[9.5px] font-bold text-slate-500">Início</label>
                  <input
                    type="date"
                    value={dates.start || ''}
                    onChange={(e) =>
                      updateProject({
                        laborDates: {
                          ...(project.laborDates || {}),
                          [group]: { ...dates, start: e.target.value }
                        }
                      })
                    }
                    className="w-full text-[11px] border border-slate-300 rounded px-1.5 py-0.5"
                  />
                </div>
                <div>
                  <label className="text-[9.5px] font-bold text-slate-500">
                    Fim {dur !== null ? `(${dur}d)` : ''}
                  </label>
                  <input
                    type="date"
                    value={dates.end || ''}
                    onChange={(e) =>
                      updateProject({
                        laborDates: {
                          ...(project.laborDates || {}),
                          [group]: { ...dates, end: e.target.value }
                        }
                      })
                    }
                    className="w-full text-[11px] border border-slate-300 rounded px-1.5 py-0.5"
                  />
                </div>
                <div className="bg-blue-50/70 border border-blue-200 rounded px-2 py-0.5 flex flex-col justify-center">
                  <div className="text-[9px] font-bold text-[#0050A5]">Aditivos</div>
                  <div className="text-xs font-black text-[#041028]">{formatBRL(b.additives)}</div>
                </div>
                <div className="bg-emerald-50/70 border border-emerald-200 rounded px-2 py-0.5 flex flex-col justify-center">
                  <div className="text-[9px] font-bold text-emerald-700">Pago</div>
                  <div className="text-xs font-black text-emerald-900">{formatBRL(b.paid)}</div>
                </div>
              </div>

              <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-600 transition-all" style={{ width: `${b.pct}%` }} />
              </div>

              {groupPayments.length > 0 && (
                <div className="divide-y divide-slate-100 text-[11px] pt-1">
                  {groupPayments.map((lp) => (
                    <div key={lp.id} className="py-1 flex items-center justify-between gap-2">
                      <span className="text-slate-700 truncate">
                        <strong className="text-slate-500 mr-1">{formatDateBR(lp.date)}</strong>
                        {lp.description || 'Pagamento'}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="font-black text-rose-700">{formatBRL(lp.amount)}</span>
                        <button
                          type="button"
                          onClick={() =>
                            updateProject({
                              laborPayments: (project.laborPayments || []).filter((x) => x.id !== lp.id)
                            })
                          }
                          className="text-slate-400 hover:text-rose-700"
                          title="Excluir pagamento"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CollapsibleBlock>
          );
        })}
      </div>

      <datalist id="lazertec-mdo-empreiteiros">
        {allContractorNames.map((n) => <option key={n} value={n} />)}
      </datalist>
    </div>
  );
}

// ============================================================================
// VISÃO GERAL: GESTÃO FINANCEIRA (DRE CONSOLIDADO DA CARTEIRA)
// ============================================================================
function GestaoFinanceiraView({ projects, onOpenProjectTab }) {
  const totals = useMemo(() => {
    return projects.reduce(
      (acc, p) => {
        const m = calcProjectMetrics(p);
        acc.baseSale += m.baseSale;
        acc.saleAdditives += m.saleAdditives;
        acc.grossSale += m.grossSale;
        acc.estimatedTax += m.estimatedTax;
        acc.netSale += m.netSale;
        acc.received += m.received;
        acc.matActual += m.matActual;
        acc.eqActual += m.eqActual;
        acc.laborPaid += m.laborPaid;
        acc.actualCosts += m.actualCosts;
        acc.materialEquipForecast += m.materialEquipForecast;
        acc.laborForecast += m.laborForecast;
        acc.totalCosts += m.totalCosts;
        return acc;
      },
      {
        baseSale: 0,
        saleAdditives: 0,
        grossSale: 0,
        estimatedTax: 0,
        netSale: 0,
        received: 0,
        matActual: 0,
        eqActual: 0,
        laborPaid: 0,
        actualCosts: 0,
        materialEquipForecast: 0,
        laborForecast: 0,
        totalCosts: 0
      }
    );
  }, [projects]);

  const profitProjected = totals.netSale - totals.totalCosts;
  const marginPct = totals.grossSale > 0 ? (profitProjected / totals.grossSale) * 100 : 0;

  return (
    <div className="space-y-2.5">
      <CollapsibleBlock title="DRE Consolidado da Carteira" icon={TrendingUp} darkHeader bodyClassName="p-0">
        <div className="divide-y divide-slate-200 text-xs">
          {[
            { label: '(+) Contrato Base', val: totals.baseSale },
            { label: '(+/-) Aditivos / Deduções', val: totals.saleAdditives },
            { label: '(=) Venda Bruta Consolidada', val: totals.grossSale, bold: true, bg: 'bg-blue-50 text-[#0050A5]' },
            { label: '(-) Impostos Estimados', val: -totals.estimatedTax, color: 'text-rose-700' },
            { label: '(=) Receita Líquida', val: totals.netSale, bold: true, bg: 'bg-slate-50' },
            { label: '(-) Materiais Realizados', val: -totals.matActual },
            { label: '(-) Equipamentos Realizados', val: -totals.eqActual },
            { label: '(-) Mão de Obra Paga', val: -totals.laborPaid },
            { label: '(-) Previsão Mat/Equip (A Comprar)', val: -totals.materialEquipForecast, color: 'text-amber-800' },
            { label: '(-) Previsão Saldo Mão de Obra', val: -totals.laborForecast, color: 'text-amber-800' },
            {
              label: `(=) Lucro Líquido Projetado (Margem ${marginPct.toFixed(1)}%)`,
              val: profitProjected,
              bold: true,
              bg: profitProjected >= 0 ? 'bg-emerald-50 text-emerald-900' : 'bg-rose-50 text-rose-900'
            }
          ].map((r, i) => (
            <div key={i} className={`px-3 py-1.5 flex items-center justify-between ${r.bg || ''}`}>
              <span className={r.bold ? 'font-black' : 'font-medium text-slate-800'}>{r.label}</span>
              <span className={`${r.bold ? 'font-black' : 'font-bold'} ${r.color || ''}`}>{formatBRL(r.val)}</span>
            </div>
          ))}
        </div>
      </CollapsibleBlock>

      <CollapsibleBlock title="Resultado por Obra" icon={Layers} bodyClassName="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-100 text-[10px] uppercase text-slate-700 border-b border-slate-300">
              <tr>
                <th className="text-left px-2.5 py-1.5">Obra</th>
                <th className="text-right px-2 py-1.5">Venda Bruta</th>
                <th className="text-right px-2 py-1.5">Recebido</th>
                <th className="text-right px-2 py-1.5">Custos Totais</th>
                <th className="text-right px-2 py-1.5">Lucro Proj.</th>
                <th className="text-right px-2 py-1.5">Margem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {projects.map((p) => {
                const m = calcProjectMetrics(p);
                const prof = m.netSale - m.totalCosts;
                const mg = m.grossSale > 0 ? (prof / m.grossSale) * 100 : 0;
                return (
                  <tr key={p.id} className="hover:bg-blue-50/40">
                    <td className="px-2.5 py-1.5">
                      <button
                        type="button"
                        onClick={() => onOpenProjectTab(p.id, 'dre')}
                        className="font-black text-[#0050A5] hover:underline text-left"
                      >
                        {p.nickname}
                      </button>
                    </td>
                    <td className="px-2 py-1.5 text-right font-bold">{formatBRL(m.grossSale)}</td>
                    <td className="px-2 py-1.5 text-right font-bold text-emerald-800">{formatBRL(m.received)}</td>
                    <td className="px-2 py-1.5 text-right font-bold text-rose-800">{formatBRL(m.totalCosts)}</td>
                    <td className={`px-2 py-1.5 text-right font-black ${prof >= 0 ? 'text-emerald-800' : 'text-rose-800'}`}>
                      {formatBRL(prof)}
                    </td>
                    <td className="px-2 py-1.5 text-right font-black">{mg.toFixed(1)}%</td>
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
// VISÃO GERAL: GESTÃO DE PRAZOS
// ============================================================================
function GestaoPrazosView({ projects, onOpenProjectTab }) {
  return (
    <CollapsibleBlock title={`Gestão de Prazos (${projects.length} obras)`} icon={Clock} darkHeader bodyClassName="p-0">
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-slate-100 text-[10px] uppercase text-slate-700 border-b border-slate-300">
            <tr>
              <th className="text-left px-2.5 py-1.5">Obra</th>
              <th className="text-left px-2 py-1.5">Etapa Atual</th>
              <th className="text-center px-2 py-1.5">Início</th>
              <th className="text-center px-2 py-1.5">Término Prev.</th>
              <th className="text-center px-2 py-1.5">Decorrido</th>
              <th className="text-center px-2 py-1.5">Checklist</th>
              <th className="text-center px-2 py-1.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {projects.map((p) => {
              const m = calcProjectMetrics(p);
              return (
                <tr key={p.id} className="hover:bg-blue-50/40">
                  <td className="px-2.5 py-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenProjectTab(p.id, 'onepage')}
                      className="font-black text-[#0050A5] hover:underline text-left"
                    >
                      {p.nickname}
                    </button>
                  </td>
                  <td className="px-2 py-1.5 font-semibold text-slate-800">{p.stage}</td>
                  <td className="px-2 py-1.5 text-center text-slate-600">{formatDateBR(p.startDate)}</td>
                  <td className="px-2 py-1.5 text-center font-bold text-slate-900">{formatDateBR(p.dueDate)}</td>
                  <td className="px-2 py-1.5 text-center font-bold">{m.daysElapsed}d / {m.daysTotal}d ({m.pctSchedule}%)</td>
                  <td className="px-2 py-1.5 text-center">
                    <button
                      type="button"
                      onClick={() => onOpenProjectTab(p.id, 'checklist')}
                      className="font-bold text-[#007B9E] hover:underline"
                    >
                      {m.checklistDone}/{m.checklistTotal} ({m.pctChecklist}%)
                    </button>
                  </td>
                  <td className="px-2 py-1.5 text-center">
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded ${m.isOverdue ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'}`}>
                      {m.isOverdue ? `Atrasada +${m.daysOverdue}d` : p.stage === 'Concluída' ? 'Concluída' : 'No Prazo'}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </CollapsibleBlock>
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
  allContractorNames,
  restrictedContractorMatch = null
}) {
  const isRestricted = Boolean(restrictedContractorMatch);
  const [selectedContractor, setSelectedContractor] = useState(
    restrictedContractorMatch || allContractorNames[0] || 'Ismael'
  );

  // Formulário Débito (Pagamento / Medição) — Empreiteiro obrigatório, Obra opcional
  const [debContractor, setDebContractor] = useState(allContractorNames[0] || '');
  const [debCustomContractor, setDebCustomContractor] = useState('');
  const [debProjectId, setDebProjectId] = useState('__avulso__');
  const [debCustomProjectName, setDebCustomProjectName] = useState('');
  const [debGroup, setDebGroup] = useState('Obra Civil');
  const [debDate, setDebDate] = useState(todayISO());
  const [debDesc, setDebDesc] = useState('');
  const [debAmount, setDebAmount] = useState('');

  // Formulário Crédito (Valor de Obra / Aditivo) — Empreiteiro obrigatório, Obra obrigatória
  const [credContractor, setCredContractor] = useState(allContractorNames[0] || '');
  const [credCustomContractor, setCredCustomContractor] = useState('');
  const [credProjectId, setCredProjectId] = useState(projects[0]?.id || '__avulso__');
  const [credCustomProjectName, setCredCustomProjectName] = useState('');
  const [credGroup, setCredGroup] = useState('Obra Civil');
  const [credDate, setCredDate] = useState(todayISO());
  const [credDesc, setCredDesc] = useState('');
  const [credAmount, setCredAmount] = useState('');

  useEffect(() => {
    if (restrictedContractorMatch) {
      setSelectedContractor(restrictedContractorMatch);
    }
  }, [restrictedContractorMatch]);

  const effectiveContractor = restrictedContractorMatch || selectedContractor;

  const debProjectObj = projects.find((p) => p.id === debProjectId) || null;
  const credProjectObj = projects.find((p) => p.id === credProjectId) || null;

  const handleAddDebit = (e) => {
    e.preventDefault();
    const contractorName = (debContractor === '__outro__' ? debCustomContractor : debContractor).trim();
    const val = parseFloat(debAmount);
    if (!contractorName || !val || val <= 0) return;

    if (debProjectObj) {
      const payment = {
        id: `lp-${Date.now()}`,
        date: debDate || todayISO(),
        group: debGroup || 'Obra Civil',
        contractorName,
        description: debDesc.trim() || 'Pagamento / Medição',
        amount: val
      };
      updateProjectById(debProjectObj.id, {
        laborPayments: [payment, ...(debProjectObj.laborPayments || [])]
      });
    } else {
      addContractorPayment({
        id: `cp-${Date.now()}`,
        entryType: 'debito',
        date: debDate || todayISO(),
        contractorName,
        projectName: debCustomProjectName.trim(),
        description: debDesc.trim() || 'Pagamento / Medição Geral',
        amount: val
      });
    }
    setDebDesc('');
    setDebAmount('');
    setDebCustomProjectName('');
    setSelectedContractor(contractorName);
  };

  const handleAddCredit = (e) => {
    e.preventDefault();
    const contractorName = (credContractor === '__outro__' ? credCustomContractor : credContractor).trim();
    const val = parseFloat(credAmount);
    if (!contractorName || !val || val <= 0) return;
    if (!credProjectObj && !credCustomProjectName.trim()) return;

    if (credProjectObj) {
      const additive = {
        id: `la-${Date.now()}`,
        date: credDate || todayISO(),
        group: credGroup || 'Obra Civil',
        contractorName,
        description: credDesc.trim() || 'Valor de Obra / Aditivo',
        amount: val
      };
      updateProjectById(credProjectObj.id, {
        laborAdditives: [additive, ...(credProjectObj.laborAdditives || [])]
      });
    } else {
      addContractorPayment({
        id: `cp-${Date.now()}`,
        entryType: 'credito',
        date: credDate || todayISO(),
        contractorName,
        projectName: credCustomProjectName.trim(),
        description: credDesc.trim() || 'Valor de Obra / Aditivo',
        amount: val
      });
    }
    setCredDesc('');
    setCredAmount('');
    setCredCustomProjectName('');
    setSelectedContractor(contractorName);
  };

  // Monta extrato conta-corrente do empreiteiro selecionado
  const ledgerEntries = useMemo(() => {
    const target = normalizeText(effectiveContractor);
    if (!target) return [];
    const list = [];

    projects.forEach((p) => {
      const groups = getProjectLaborGroups(p);
      groups.forEach((g) => {
        const cName = p.laborContractors?.[g] || '';
        if (normalizeText(cName).includes(target)) {
          const base = Number(p.laborBudgets?.[g]) || 0;
          if (base > 0) {
            list.push({
              id: `base-${p.id}-${g}`,
              date: p.startDate || todayISO(),
              type: 'credito',
              projectName: p.nickname,
              description: `Orçamento Base — ${g}`,
              amount: base,
              deletable: false
            });
          }
        }
      });

      (p.laborAdditives || []).forEach((a) => {
        const cName = a.contractorName || p.laborContractors?.[a.group] || '';
        if (normalizeText(cName).includes(target)) {
          list.push({
            id: a.id,
            date: a.date || todayISO(),
            type: 'credito',
            projectName: p.nickname,
            description: `${a.description || 'Aditivo'} (${a.group || 'MDO'})`,
            amount: Number(a.amount) || 0,
            deletable: true,
            source: 'project_additive',
            projectId: p.id
          });
        }
      });

      (p.laborPayments || []).forEach((lp) => {
        const cName = lp.contractorName || p.laborContractors?.[lp.group] || '';
        if (normalizeText(cName).includes(target)) {
          list.push({
            id: lp.id,
            date: lp.date || todayISO(),
            type: 'debito',
            projectName: p.nickname,
            description: `${lp.description || 'Pagamento'} (${lp.group || 'MDO'})`,
            amount: Number(lp.amount) || 0,
            deletable: true,
            source: 'project_payment',
            projectId: p.id
          });
        }
      });
    });

    (contractorPayments || []).forEach((cp) => {
      if (normalizeText(cp.contractorName).includes(target)) {
        list.push({
          id: cp.id,
          date: cp.date || todayISO(),
          type: cp.entryType === 'credito' ? 'credito' : 'debito',
          projectName: cp.projectName || 'Conta-Corrente Geral',
          description: cp.description || 'Lançamento',
          amount: Number(cp.amount) || 0,
          deletable: true,
          source: 'ledger'
        });
      }
    });

    return list.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  }, [projects, contractorPayments, effectiveContractor]);

  const totalCredit = ledgerEntries.filter((e) => e.type === 'credito').reduce((s, e) => s + e.amount, 0);
  const totalDebit = ledgerEntries.filter((e) => e.type === 'debito').reduce((s, e) => s + e.amount, 0);
  const currentBalance = totalCredit - totalDebit;

  const handleDeleteEntry = (entry) => {
    if (!entry.deletable) return;
    if (entry.source === 'ledger') {
      deleteContractorPayment(entry.id);
    } else if (entry.source === 'project_payment') {
      const p = projects.find((x) => x.id === entry.projectId);
      if (p) {
        updateProjectById(p.id, {
          laborPayments: (p.laborPayments || []).filter((x) => x.id !== entry.id)
        });
      }
    } else if (entry.source === 'project_additive') {
      const p = projects.find((x) => x.id === entry.projectId);
      if (p) {
        updateProjectById(p.id, {
          laborAdditives: (p.laborAdditives || []).filter((x) => x.id !== entry.id)
        });
      }
    }
  };

  return (
    <div className="space-y-2.5">
      {!isRestricted && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
          {/* Lançar Pagamento / Medição (Débito) */}
          <CollapsibleBlock title="Lançar Pagamento / Medição (Débito)" icon={Wallet} iconClassName="text-rose-700" bodyClassName="p-2.5">
            <form onSubmit={handleAddDebit} className="grid grid-cols-2 sm:grid-cols-12 gap-1.5">
              <div className="col-span-2 sm:col-span-6">
                <label className="text-[10px] font-black text-slate-700">Nome do Empreiteiro *</label>
                <select
                  value={debContractor}
                  onChange={(e) => setDebContractor(e.target.value)}
                  className="w-full text-xs font-bold border border-slate-300 rounded px-2 py-1 bg-white"
                  required
                >
                  {allContractorNames.map((n) => <option key={n} value={n}>{n}</option>)}
                  <option value="__outro__">+ Outro empreiteiro (digitar)...</option>
                </select>
              </div>
              {debContractor === '__outro__' && (
                <div className="col-span-2 sm:col-span-6">
                  <label className="text-[10px] font-black text-slate-700">Digite o Empreiteiro *</label>
                  <input
                    type="text"
                    value={debCustomContractor}
                    onChange={(e) => setDebCustomContractor(e.target.value)}
                    placeholder="Nome do empreiteiro"
                    className="w-full text-xs font-bold border border-slate-300 rounded px-2 py-1"
                    required
                  />
                </div>
              )}

              <div className="col-span-2 sm:col-span-6">
                <label className="text-[10px] font-bold text-slate-600">Obra (opcional)</label>
                <select
                  value={debProjectId}
                  onChange={(e) => {
                    setDebProjectId(e.target.value);
                    const p = projects.find((x) => x.id === e.target.value);
                    if (p) setDebGroup(getProjectLaborGroups(p)[0] || 'Obra Civil');
                  }}
                  className="w-full text-xs border border-slate-300 rounded px-2 py-1 bg-white"
                >
                  <option value="__avulso__">Sem obra vinculada (Conta-Corrente Geral)</option>
                  {projects.map((p) => <option key={p.id} value={p.id}>{p.nickname}</option>)}
                </select>
              </div>

              {debProjectObj ? (
                <div className="col-span-2 sm:col-span-6">
                  <label className="text-[10px] font-bold text-slate-600">Grupo MDO</label>
                  <select
                    value={debGroup}
                    onChange={(e) => setDebGroup(e.target.value)}
                    className="w-full text-xs border border-slate-300 rounded px-2 py-1 bg-white"
                  >
                    {getProjectLaborGroups(debProjectObj).map((g) => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
              ) : (
                <div className="col-span-2 sm:col-span-6">
                  <label className="text-[10px] font-bold text-slate-600">Nome da Obra (opcional)</label>
                  <input
                    type="text"
                    placeholder="Ex: Reforma Mooca (opcional)"
                    value={debCustomProjectName}
                    onChange={(e) => setDebCustomProjectName(e.target.value)}
                    className="w-full text-xs border border-slate-300 rounded px-2 py-1"
                  />
                </div>
              )}

              <div className="col-span-1 sm:col-span-4">
                <label className="text-[10px] font-bold text-slate-600">Data</label>
                <input type="date" value={debDate} onChange={(e) => setDebDate(e.target.value)} className="w-full text-xs border border-slate-300 rounded px-1.5 py-1" />
              </div>
              <div className="col-span-1 sm:col-span-4">
                <label className="text-[10px] font-bold text-slate-600">Valor R$ *</label>
                <input type="number" step="0.01" placeholder="0,00" value={debAmount} onChange={(e) => setDebAmount(e.target.value)} className="w-full text-xs font-black border border-slate-300 rounded px-2 py-1" required />
              </div>
              <div className="col-span-2 sm:col-span-4">
                <label className="text-[10px] font-bold text-slate-600">Descrição</label>
                <input type="text" placeholder="Ex: PIX sexta" value={debDesc} onChange={(e) => setDebDesc(e.target.value)} className="w-full text-xs border border-slate-300 rounded px-2 py-1" />
              </div>
              <button type="submit" className="col-span-2 sm:col-span-12 bg-rose-700 hover:bg-rose-800 text-white text-xs font-black rounded py-1.5">
                - Lançar Pagamento (Débito)
              </button>
            </form>
          </CollapsibleBlock>

          {/* Lançar Valor de Obra / Aditivo (Crédito) */}
          <CollapsibleBlock title="Lançar Valor de Obra / Aditivo (Crédito)" icon={DollarSign} iconClassName="text-emerald-700" bodyClassName="p-2.5">
            <form onSubmit={handleAddCredit} className="grid grid-cols-2 sm:grid-cols-12 gap-1.5">
              <div className="col-span-2 sm:col-span-6">
                <label className="text-[10px] font-black text-slate-700">Nome do Empreiteiro *</label>
                <select
                  value={credContractor}
                  onChange={(e) => setCredContractor(e.target.value)}
                  className="w-full text-xs font-bold border border-slate-300 rounded px-2 py-1 bg-white"
                  required
                >
                  {allContractorNames.map((n) => <option key={n} value={n}>{n}</option>)}
                  <option value="__outro__">+ Outro empreiteiro (digitar)...</option>
                </select>
              </div>
              {credContractor === '__outro__' && (
                <div className="col-span-2 sm:col-span-6">
                  <label className="text-[10px] font-black text-slate-700">Digite o Empreiteiro *</label>
                  <input
                    type="text"
                    value={credCustomContractor}
                    onChange={(e) => setCredCustomContractor(e.target.value)}
                    placeholder="Nome do empreiteiro"
                    className="w-full text-xs font-bold border border-slate-300 rounded px-2 py-1"
                    required
                  />
                </div>
              )}

              <div className="col-span-2 sm:col-span-6">
                <label className="text-[10px] font-black text-slate-700">Obra *</label>
                <select
                  value={credProjectId}
                  onChange={(e) => {
                    setCredProjectId(e.target.value);
                    const p = projects.find((x) => x.id === e.target.value);
                    if (p) setCredGroup(getProjectLaborGroups(p)[0] || 'Obra Civil');
                  }}
                  className="w-full text-xs font-bold border border-slate-300 rounded px-2 py-1 bg-white"
                >
                  {projects.map((p) => <option key={p.id} value={p.id}>{p.nickname}</option>)}
                  <option value="__avulso__">+ Outra obra (digitar nome)...</option>
                </select>
              </div>

              {credProjectObj ? (
                <div className="col-span-2 sm:col-span-6">
                  <label className="text-[10px] font-bold text-slate-600">Grupo MDO</label>
                  <select
                    value={credGroup}
                    onChange={(e) => setCredGroup(e.target.value)}
                    className="w-full text-xs border border-slate-300 rounded px-2 py-1 bg-white"
                  >
                    {getProjectLaborGroups(credProjectObj).map((g) => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
              ) : (
                <div className="col-span-2 sm:col-span-6">
                  <label className="text-[10px] font-black text-slate-700">Nome da Obra *</label>
                  <input
                    type="text"
                    placeholder="Digite o nome da obra"
                    value={credCustomProjectName}
                    onChange={(e) => setCredCustomProjectName(e.target.value)}
                    className="w-full text-xs font-bold border border-slate-300 rounded px-2 py-1"
                    required
                  />
                </div>
              )}

              <div className="col-span-1 sm:col-span-4">
                <label className="text-[10px] font-bold text-slate-600">Data</label>
                <input type="date" value={credDate} onChange={(e) => setCredDate(e.target.value)} className="w-full text-xs border border-slate-300 rounded px-1.5 py-1" />
              </div>
              <div className="col-span-1 sm:col-span-4">
                <label className="text-[10px] font-bold text-slate-600">Valor R$ *</label>
                <input type="number" step="0.01" placeholder="0,00" value={credAmount} onChange={(e) => setCredAmount(e.target.value)} className="w-full text-xs font-black border border-slate-300 rounded px-2 py-1" required />
              </div>
              <div className="col-span-2 sm:col-span-4">
                <label className="text-[10px] font-bold text-slate-600">Descrição</label>
                <input type="text" placeholder="Ex: Aditivo prainha" value={credDesc} onChange={(e) => setCredDesc(e.target.value)} className="w-full text-xs border border-slate-300 rounded px-2 py-1" />
              </div>
              <button type="submit" className="col-span-2 sm:col-span-12 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black rounded py-1.5">
                + Lançar Valor de Obra / Aditivo (Crédito)
              </button>
            </form>
          </CollapsibleBlock>
        </div>
      )}

      {/* Extrato Conta-Corrente */}
      <CollapsibleBlock
        title={`Extrato Conta-Corrente — ${effectiveContractor}`}
        icon={FileText}
        darkHeader
        bodyClassName="p-2.5 space-y-2"
        rightContent={
          !isRestricted && (
            <select
              value={selectedContractor}
              onChange={(e) => setSelectedContractor(e.target.value)}
              className="dark-field text-xs font-black bg-[#0d1f44] text-white border border-cyan-400/50 rounded px-2 py-0.5"
            >
              {allContractorNames.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          )
        }
      >
        <div className="grid grid-cols-3 gap-1.5">
          <div className="bg-emerald-50 border border-emerald-200 rounded p-2">
            <div className="text-[10px] font-bold text-emerald-800">Total Créditos (Obras)</div>
            <div className="text-sm font-black text-emerald-950">{formatBRL(totalCredit)}</div>
          </div>
          <div className="bg-rose-50 border border-rose-200 rounded p-2">
            <div className="text-[10px] font-bold text-rose-800">Total Pago (Débitos)</div>
            <div className="text-sm font-black text-rose-950">{formatBRL(totalDebit)}</div>
          </div>
          <div className="bg-blue-50 border border-blue-200 rounded p-2">
            <div className="text-[10px] font-bold text-[#0050A5]">Saldo Atual a Pagar</div>
            <div className="text-sm font-black text-[#041028]">{formatBRL(currentBalance)}</div>
          </div>
        </div>

        <div className="border border-slate-300 rounded-lg overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-100 text-[10px] uppercase text-slate-700 border-b border-slate-300">
              <tr>
                <th className="text-left px-2 py-1.5">Data</th>
                <th className="text-left px-2 py-1.5">Obra</th>
                <th className="text-left px-2 py-1.5">Descrição</th>
                <th className="text-right px-2 py-1.5">Valor</th>
                {!isRestricted && <th className="w-8"></th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {ledgerEntries.length === 0 ? (
                <tr>
                  <td colSpan={isRestricted ? 4 : 5} className="text-center py-4 text-slate-500">
                    Nenhum lançamento encontrado para {effectiveContractor}.
                  </td>
                </tr>
              ) : (
                ledgerEntries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-blue-50/40">
                    <td className="px-2 py-1.5 whitespace-nowrap text-slate-600">{formatDateBR(entry.date)}</td>
                    <td className="px-2 py-1.5 font-bold text-slate-900">{entry.projectName}</td>
                    <td className="px-2 py-1.5 text-slate-700">{entry.description}</td>
                    <td className={`px-2 py-1.5 text-right font-black whitespace-nowrap ${entry.type === 'credito' ? 'text-emerald-800' : 'text-rose-700'}`}>
                      {entry.type === 'credito' ? '+' : '-'} {formatBRL(entry.amount)}
                    </td>
                    {!isRestricted && (
                      <td className="px-1.5 py-1.5 text-center">
                        {entry.deletable && (
                          <button
                            type="button"
                            onClick={() => handleDeleteEntry(entry)}
                            className="text-slate-400 hover:text-rose-700"
                            title="Excluir lançamento"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </CollapsibleBlock>
    </div>
  );
}

// ============================================================================
// COMPONENTE PRINCIPAL (APP)
// ============================================================================
export default function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const savedId = localStorage.getItem(STORAGE_KEYS.AUTH_SESSION);
      if (savedId) {
        return SYSTEM_USERS.find((u) => u.id === savedId) || null;
      }
    } catch {
      // ignore
    }
    return null;
  });

  const [accessLogs, setAccessLogs] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ACCESS_LOGS);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [showAccessLogsModal, setShowAccessLogsModal] = useState(false);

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

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ACCESS_LOGS, JSON.stringify(accessLogs));
    } catch {
      // ignore
    }
  }, [accessLogs]);

  const handleLoginSuccess = (user, baseLog) => {
    setCurrentUser(user);
    setActiveUser(user.login);
    setSelectedProjectId(null);
    setOverviewTab('painel');
    setProjectTab(user.allowedTabs[0] || 'cadastro');
    try {
      localStorage.setItem(STORAGE_KEYS.AUTH_SESSION, user.id);
    } catch {
      // ignore
    }

    setAccessLogs((prev) => [baseLog, ...prev].slice(0, 200));

    // Captura localização GPS de forma assíncrona sem travar o login
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setAccessLogs((prev) =>
            prev.map((l) =>
              l.id === baseLog.id
                ? {
                    ...l,
                    lat: pos.coords.latitude,
                    lng: pos.coords.longitude,
                    accuracy: Math.round(pos.coords.accuracy || 0),
                    locationStatus: 'GPS registrado'
                  }
                : l
            )
          );
        },
        (err) => {
          const reason =
            err.code === 1
              ? 'Localização não autorizada'
              : err.code === 2
              ? 'GPS indisponível'
              : 'Tempo esgotado no GPS';
          setAccessLogs((prev) =>
            prev.map((l) => (l.id === baseLog.id ? { ...l, locationStatus: reason } : l))
          );
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
      );
    } else {
      setAccessLogs((prev) =>
        prev.map((l) =>
          l.id === baseLog.id ? { ...l, locationStatus: 'Navegador sem GPS' } : l
        )
      );
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setSelectedProjectId(null);
    try {
      localStorage.removeItem(STORAGE_KEYS.AUTH_SESSION);
    } catch {
      // ignore
    }
  };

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
    setSbStatusMsg('Enviando obras locais para o Supabase...');
    setIsSyncing(true);
    try {
      for (const p of projects) {
        await syncProjectToSupabase(p, supabaseCfg);
      }
      setSbStatusMsg(`${projects.length} obra(s) sincronizada(s) com sucesso na nuvem!`);
    } catch (err) {
      setSbStatusMsg(`Erro ao enviar: ${err.message}`);
    } finally {
      setIsSyncing(false);
    }
  };

  const accessibleProjects = useMemo(() => {
    if (!currentUser) return [];
    return projects.filter((p) => userCanAccessProject(currentUser, p));
  }, [projects, currentUser]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return accessibleProjects;
    return accessibleProjects.filter(
      (p) =>
        (p.nickname || '').toLowerCase().includes(q) ||
        (p.client || '').toLowerCase().includes(q) ||
        (p.neighborhood || '').toLowerCase().includes(q)
    );
  }, [accessibleProjects, searchQuery]);

  const activeProject = accessibleProjects.find((p) => p.id === selectedProjectId) || null;

  // Garante que a aba selecionada da obra sempre seja permitida ao usuário logado
  useEffect(() => {
    if (currentUser && activeProject && !currentUser.allowedTabs.includes(projectTab)) {
      setProjectTab(currentUser.allowedTabs[0] || 'cadastro');
    }
  }, [currentUser, activeProject, projectTab]);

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
    const set = new Set(['Ismael', 'Nino', 'Lucicleuson', 'Aristeu']);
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

  const allProjectTabs = [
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

  const projectTabs = currentUser
    ? allProjectTabs.filter((t) => currentUser.allowedTabs.includes(t.id))
    : [];

  if (!currentUser) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  const isMaster = currentUser.isMaster;
  const defaultProjectTab = currentUser.allowedTabs[0] || 'cadastro';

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
            <BarChart3 className="w-3.5 h-3.5" /> {isMaster ? 'Visão Geral' : 'Minhas Obras'}
          </button>
          {isMaster && (
            <>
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
            </>
          )}
          {currentUser.canViewGestaoMdo && (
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
          )}
        </div>

        {/* Lista de Obras */}
        <div className="p-2 flex-1 flex flex-col min-h-0">
          <div className="flex items-center justify-between px-1 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Obras ({accessibleProjects.length})
            </span>
            {isMaster && (
              <button
                type="button"
                onClick={() => setShowNewModal(true)}
                className="text-[10px] font-black bg-[#0050A5] hover:bg-[#007B9E] text-white px-2 py-0.5 rounded flex items-center gap-0.5"
              >
                <Plus className="w-3 h-3" /> Nova
              </button>
            )}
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
                onClick={() => { setSelectedProjectId(p.id); setProjectTab(defaultProjectTab); }}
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

        <div className="p-2 border-t border-white/10 space-y-1.5">
          <div className="flex items-center justify-between gap-1.5 text-[10px] text-slate-400">
            <span className="flex items-center gap-1.5">
              <User className="w-3 h-3" /> Usuário ativo:
            </span>
            <span
              className="text-[9.5px] font-black px-1.5 py-0.5 rounded bg-[#00A2C9]/20 text-[#00A2C9] border border-[#00A2C9]/40"
              title="Versão atual da atualização"
            >
              {APP_VERSION}
            </span>
          </div>
          <div className="bg-white/10 text-white text-[11px] font-black rounded px-2 py-1 truncate">
            {currentUser.login}
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full text-[11px] font-bold text-rose-200 hover:text-white bg-rose-900/40 hover:bg-rose-700/70 rounded px-2 py-1 flex items-center justify-center gap-1.5 transition"
          >
            <LogOut className="w-3.5 h-3.5" /> Sair / Trocar Usuário
          </button>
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
              <span className="text-[9px] font-black px-1 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-400/40 shrink-0">
                {APP_VERSION}
              </span>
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
                    setProjectTab(defaultProjectTab);
                  }
                }}
                className="dark-field text-xs font-black border border-cyan-400/50 rounded px-2 py-1 bg-[#0d1f44] text-white max-w-[175px]"
              >
                <option value="__overview__">{isMaster ? '📊 Visão Geral' : '📋 Minhas Obras'}</option>
                {isMaster && <option value="__gestao_financeira__">📈 Gestão Financeira</option>}
                {isMaster && <option value="__gestao_prazos__">⏱️ Gestão de Prazos</option>}
                {currentUser.canViewGestaoMdo && <option value="__gestao_mdo__">💼 Gestão Mão de Obra</option>}
                {accessibleProjects.map((p) => (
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

          <div className="flex items-center gap-1">
            {isMaster && (
              <button
                type="button"
                onClick={() => setShowNewModal(true)}
                className="md:hidden bg-[#007B9E] hover:bg-[#006482] text-white px-2 py-1 rounded text-[11px] font-black flex items-center gap-0.5"
              >
                <Plus className="w-3.5 h-3.5" /> Obra
              </button>
            )}

            {isMaster && activeProject && (
              <button
                type="button"
                onClick={() => setDeleteTarget(activeProject)}
                className="text-[11px] font-bold text-rose-200 md:text-rose-700 hover:bg-rose-950/60 md:hover:bg-rose-50 border border-rose-400/50 md:border-rose-300 px-2 py-1 rounded-lg flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Excluir Obra</span>
              </button>
            )}

            {isMaster && (
              <button
                type="button"
                onClick={() => setShowAccessLogsModal(true)}
                className="text-[11px] font-bold px-2 py-1 rounded-lg border bg-white/10 md:bg-slate-100 text-white md:text-slate-800 border-white/25 md:border-slate-300 hover:md:bg-slate-200 flex items-center gap-1"
                title="Histórico de acessos com horário e localização"
              >
                <History className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Acessos ({accessLogs.length})</span>
              </button>
            )}

            {isMaster && (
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
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="md:hidden text-[11px] font-bold px-2 py-1 rounded-lg border border-rose-400/50 bg-rose-900/50 text-rose-100 flex items-center gap-1"
              title="Sair / Trocar Usuário"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        {/* SUB-NAVEGAÇÃO HORIZONTAL MAIS LARGA */}
        {!activeProject ? (
          <div className="bg-white border-b border-slate-300 px-3 flex items-center gap-2 overflow-x-auto">
            <button
              type="button"
              onClick={() => setOverviewTab('painel')}
              className={`py-2.5 px-4 text-xs sm:text-[13px] font-black border-b-[3px] transition flex items-center gap-1.5 whitespace-nowrap ${
                overviewTab === 'painel'
                  ? 'border-[#0050A5] text-[#0050A5] bg-blue-50/70'
                  : 'border-transparent text-slate-600 hover:text-slate-950 hover:bg-slate-50'
              }`}
            >
              <BarChart3 className="w-4 h-4" /> {isMaster ? 'Painel Geral' : 'Minhas Obras'}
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
                  <TrendingUp className="w-4 h-4" /> Gestão Financeira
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
          <div className="bg-white border-b border-slate-300 px-3 overflow-x-auto">
            <div className="flex items-center gap-1.5 min-w-max">
              {projectTabs.map((t) => {
                const Icon = t.icon;
                const isActive = projectTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setProjectTab(t.id)}
                    className={`py-2.5 px-4 text-xs sm:text-[13px] font-black border-b-[3px] transition flex items-center gap-1.5 whitespace-nowrap ${
                      isActive
                        ? 'border-[#0050A5] text-[#0050A5] bg-blue-50/70'
                        : 'border-transparent text-slate-600 hover:text-slate-950 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-4 h-4" /> {t.label}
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
              isMaster ? (
                <OverviewPanel
                  projects={filteredProjects}
                  onSelectProject={(id) => { setSelectedProjectId(id); setProjectTab(defaultProjectTab); }}
                  onRequestDeleteProject={(p) => setDeleteTarget(p)}
                  onOpenDrillDown={(key) => setDrillDownMetric(key)}
                />
              ) : (
                <RestrictedProjectsHome
                  user={currentUser}
                  projects={filteredProjects}
                  onSelectProject={(id) => { setSelectedProjectId(id); setProjectTab(defaultProjectTab); }}
                />
              )
            ) : overviewTab === 'gestao_financeira' && isMaster ? (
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
            ) : currentUser.canViewGestaoMdo ? (
              <GestaoMaoDeObraView
                projects={isMaster ? projects : accessibleProjects}
                updateProjectById={updateProjectById}
                contractorPayments={contractorPayments}
                addContractorPayment={(cp) => setContractorPayments((prev) => [cp, ...prev])}
                deleteContractorPayment={(id) => setContractorPayments((prev) => prev.filter((x) => x.id !== id))}
                allContractorNames={allContractorNames}
                restrictedContractorMatch={isMaster ? null : currentUser.matchName}
              />
            ) : (
              <RestrictedProjectsHome
                user={currentUser}
                projects={filteredProjects}
                onSelectProject={(id) => { setSelectedProjectId(id); setProjectTab(defaultProjectTab); }}
              />
            )
          ) : (
            <>
              {projectTab === 'onepage' && currentUser.allowedTabs.includes('onepage') && (
                <TabOnePage
                  project={activeProject}
                  updateProject={(patch) => updateProjectById(activeProject.id, patch)}
                  onNavigateTab={setProjectTab}
                  onOpenDrillDown={(key) => setDrillDownMetric(key)}
                  onPreviewAttachment={(doc) => setPreviewDoc(doc)}
                />
              )}
              {projectTab === 'cadastro' && currentUser.allowedTabs.includes('cadastro') && (
                <TabDadosCadastrais
                  project={activeProject}
                  updateProject={(patch) => updateProjectById(activeProject.id, patch)}
                />
              )}
              {projectTab === 'venda' && currentUser.allowedTabs.includes('venda') && (
                <TabVenda
                  project={activeProject}
                  updateProject={(patch) => updateProjectById(activeProject.id, patch)}
                  onAttachFile={(field, e) => handleAttachProjectFile(activeProject, field, e)}
                  onPreviewAttachment={(doc) => setPreviewDoc(doc)}
                />
              )}
              {projectTab === 'mdo' && currentUser.allowedTabs.includes('mdo') && (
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
              {projectTab === 'materiais' && currentUser.allowedTabs.includes('materiais') && (
                <TabSupplyItems
                  project={activeProject}
                  updateProject={(patch) => updateProjectById(activeProject.id, patch)}
                  field="materials"
                  title="Materiais"
                />
              )}
              {projectTab === 'solicitacao' && currentUser.allowedTabs.includes('solicitacao') && (
                <TabSolicitacaoMaterial
                  project={activeProject}
                  updateProject={(patch) => updateProjectById(activeProject.id, patch)}
                  activeUser={activeUser}
                />
              )}
              {projectTab === 'equipamentos' && currentUser.allowedTabs.includes('equipamentos') && (
                <TabSupplyItems
                  project={activeProject}
                  updateProject={(patch) => updateProjectById(activeProject.id, patch)}
                  field="equipment"
                  title="Equipamentos"
                />
              )}
              {projectTab === 'checklist' && currentUser.allowedTabs.includes('checklist') && (
                <TabChecklist
                  project={activeProject}
                  updateProject={(patch) => updateProjectById(activeProject.id, patch)}
                  activeUser={activeUser}
                  checklistFilter={currentUser.checklistFilter}
                />
              )}
              {projectTab === 'contabilidade' && currentUser.allowedTabs.includes('contabilidade') && (
                <TabContabilidade
                  project={activeProject}
                  updateProject={(patch) => updateProjectById(activeProject.id, patch)}
                />
              )}
              {projectTab === 'dre' && currentUser.allowedTabs.includes('dre') && <TabDRE project={activeProject} />}
            </>
          )}
        </main>
      </div>

      {/* MODAL REGISTRO DE ACESSOS (EXCLUSIVO DIRETORIA) */}
      {showAccessLogsModal && isMaster && (
        <AccessLogsModal
          logs={accessLogs}
          onClearLogs={() => setAccessLogs([])}
          onClose={() => setShowAccessLogsModal(false)}
        />
      )}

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