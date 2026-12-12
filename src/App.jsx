import React, { useState, useEffect, useMemo } from 'react';
import {
  Building2,
  Plus,
  Trash2,
  Cloud,
  CloudOff,
  CheckCircle2,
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
  Pencil
} from 'lucide-react';

// ============================================================================
// CONFIGURAÇÃO SUPABASE (Cole suas chaves aqui para login automático no Android)
// ============================================================================
const DEFAULT_SUPABASE_URL = 'https://nojtlsfhpuesvhhfsbhy.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5vanRsc2ZocHVlc3ZoaGZzYmh5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY4Njc0MjMsImV4cCI6MjExMjQ0MzQyM30.E7aTiOmFuNJV6qV1_oJZmLOnbQjYBSYFHl26LGEXJGw';

const STORAGE_KEYS = {
  PROJECTS: 'lazertec_erp_projects_v5',
  CONTRACTOR_PAYMENTS: 'lazertec_erp_contractor_payments_v5',
  SUPABASE_CFG: 'lazertec_erp_supabase_cfg_v5',
  ACTIVE_USER: 'lazertec_erp_active_user_v5'
};

const CONTRACTORS = [
  'Civil / Alvenaria',
  'Hidráulica',
  'Elétrica',
  'Revestimento / Vinil',
  'Acabamento / Pedras',
  'Outros'
];

const STAGES = [
  'Pré-Obra / Projetos',
  'Escavação',
  'Armação / Ferragem',
  'Estrutura / Concreto Armado',
  'Hidráulica e Elétrica',
  'Impermeabilização',
  'Revestimento / Acabamento',
  'Casa de Máquinas / Equipamentos',
  'Entrega / Finalizada'
];

const ITEM_STATUSES = ['A Comprar', 'Comprado Não Entregue', 'Entregue'];

const DEFAULT_CHECKLIST_ITEMS = [
  { id: 'ck1', stage: 'Pré-Obra', text: 'Alvará / Liberação do Condomínio', done: false, checker: '', date: '' },
  { id: 'ck2', stage: 'Pré-Obra', text: 'Marcação e Conferência de Medidas no Terreno', done: false, checker: '', date: '' },
  { id: 'ck3', stage: 'Estrutura', text: 'Conferência da Armação de Aço (Concreto Armado)', done: false, checker: '', date: '' },
  { id: 'ck4', stage: 'Estrutura', text: 'Teste de Estanqueidade / Impermeabilização', done: false, checker: '', date: '' },
  { id: 'ck5', stage: 'Instalações', text: 'Teste de Pressão na Tubulação Hidráulica', done: false, checker: '', date: '' },
  { id: 'ck6', stage: 'Entrega', text: 'Partida da Casa de Máquinas e Treinamento do Cliente', done: false, checker: '', date: '' }
];

// ============================================================================
// FUNÇÕES AUXILIARES DE FORMATAÇÃO, CÁLCULO E DADOS INICIAIS
// ============================================================================
function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatBRL(val) {
  const num = Number(val) || 0;
  return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatCompactBRL(val) {
  const num = Number(val) || 0;
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';
  if (abs >= 1000000) return `${sign}R$ ${(abs / 1000000).toFixed(1).replace('.', ',')}M`;
  if (abs >= 1000) return `${sign}R$ ${(abs / 1000).toFixed(1).replace('.', ',')}k`;
  return `${sign}R$ ${Math.round(abs)}`;
}

function formatDateBR(iso) {
  if (!iso || typeof iso !== 'string') return '—';
  const parts = iso.slice(0, 10).split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function toISODate(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addCalendarDays(startIso, days) {
  if (!startIso) return '';
  const dt = new Date(`${startIso}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return '';
  dt.setDate(dt.getDate() + (parseInt(days, 10) || 0));
  return toISODate(dt);
}

function addBusinessDays(startIso, businessDays) {
  if (!startIso) return '';
  const dt = new Date(`${startIso}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return '';
  const target = Math.max(0, parseInt(businessDays, 10) || 0);
  let added = 0;
  while (added < target) {
    dt.setDate(dt.getDate() + 1);
    const day = dt.getDay();
    if (day !== 0 && day !== 6) added += 1;
  }
  return toISODate(dt);
}

function countCalendarDaysBetween(startIso, endIso) {
  if (!startIso || !endIso) return 0;
  const s = new Date(`${startIso}T00:00:00`);
  const e = new Date(`${endIso}T00:00:00`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e <= s) return 0;
  return Math.round((e - s) / 86400000);
}

function countBusinessDaysBetween(startIso, endIso) {
  if (!startIso || !endIso) return 0;
  const s = new Date(`${startIso}T00:00:00`);
  const e = new Date(`${endIso}T00:00:00`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e <= s) return 0;
  let count = 0;
  const cur = new Date(s);
  while (cur < e) {
    cur.setDate(cur.getDate() + 1);
    const day = cur.getDay();
    if (day !== 0 && day !== 6) count += 1;
  }
  return count;
}

function cleanSupabaseUrl(url) {
  return String(url || '').trim().replace(/\/+$/, '');
}

function getProjectLaborGroups(project) {
  if (Array.isArray(project?.laborGroups) && project.laborGroups.length > 0) {
    return project.laborGroups;
  }
  return CONTRACTORS;
}

function calcContractorBudget(project, group) {
  const base = Number(project?.laborBudgets?.[group]) || 0;
  const additives = (project?.laborAdditives || [])
    .filter((a) => a.contractor === group)
    .reduce((sum, a) => sum + (a.type === 'deducao' ? -(Number(a.amount) || 0) : Number(a.amount) || 0), 0);
  const totalBudget = Math.max(0, base + additives);
  const paid = (project?.laborPayments || [])
    .filter((p) => p.contractor === group)
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const balance = Math.max(0, totalBudget - paid);
  const pct = totalBudget > 0 ? Math.min(100, (paid / totalBudget) * 100) : 0;
  return { base, additives, totalBudget, paid, balance, pct };
}

function calcProjectMetrics(project) {
  const baseSale = Number(project?.saleValue) || 0;
  const saleAdditives = (project?.saleAdditives || []).reduce(
    (sum, a) => sum + (a.type === 'deducao' ? -(Number(a.amount) || 0) : Number(a.amount) || 0),
    0
  );
  const grossSale = baseSale + saleAdditives;
  const taxRate = Number(project?.taxRate) || 0;
  const estimatedTax = grossSale * (taxRate / 100);
  const netSale = grossSale - estimatedTax;

  const received = (project?.receipts || []).reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
  const balanceToReceive = Math.max(0, grossSale - received);
  const pctReceived = grossSale > 0 ? (received / grossSale) * 100 : 0;

  const materials = project?.materials || [];
  const equipment = project?.equipment || [];
  const matActual = materials.filter((m) => m.status !== 'A Comprar').reduce((s, m) => s + (Number(m.total) || 0), 0);
  const matForecast = materials.filter((m) => m.status === 'A Comprar').reduce((s, m) => s + (Number(m.total) || 0), 0);
  const eqActual = equipment.filter((e) => e.status !== 'A Comprar').reduce((s, e) => s + (Number(e.total) || 0), 0);
  const eqForecast = equipment.filter((e) => e.status === 'A Comprar').reduce((s, e) => s + (Number(e.total) || 0), 0);
  const materialEquipForecast = matForecast + eqForecast;

  const groups = getProjectLaborGroups(project);
  let laborBudgetTotal = 0;
  let laborForecast = 0;
  groups.forEach((g) => {
    const b = calcContractorBudget(project, g);
    laborBudgetTotal += b.totalBudget;
    laborForecast += b.balance;
  });

  const laborPayments = project?.laborPayments || [];
  const laborPaid = laborPayments.reduce((s, lp) => s + (Number(lp.amount) || 0), 0);
  const civilLaborPaid = laborPayments
    .filter((lp) => String(lp.contractor || '').toLowerCase().includes('civil'))
    .reduce((s, lp) => s + (Number(lp.amount) || 0), 0);

  const actualCosts = matActual + eqActual + laborPaid;
  const forecastCosts = materialEquipForecast + laborForecast;
  const totalCosts = actualCosts + forecastCosts;

  const pctActualCosts = grossSale > 0 ? (actualCosts / grossSale) * 100 : 0;
  const pctTotalCosts = grossSale > 0 ? (totalCosts / grossSale) * 100 : 0;
  const pctCivilMdo = grossSale > 0 ? (civilLaborPaid / grossSale) * 100 : 0;

  // Cronograma / Prazo
  let daysTotal = 0;
  let daysElapsed = 0;
  let pctSchedule = 0;
  let isOverdue = false;
  let daysOverdue = 0;

  if (project?.startDate && project?.dueDate) {
    const start = new Date(`${project.startDate}T00:00:00`);
    const due = new Date(`${project.dueDate}T00:00:00`);
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    daysTotal = Math.max(1, Math.round((due - start) / 86400000));
    daysElapsed = Math.max(0, Math.round((now - start) / 86400000));
    pctSchedule = Math.min(100, Math.max(0, Math.round((daysElapsed / daysTotal) * 100)));
    if (now > due && project.stage !== 'Entrega / Finalizada') {
      isOverdue = true;
      daysOverdue = Math.round((now - due) / 86400000);
    }
  }

  // Checklist
  const checklist = project?.checklist || [];
  const checklistTotal = checklist.length;
  const checklistDone = checklist.filter((c) => c.done).length;
  const pctChecklist = checklistTotal > 0 ? Math.round((checklistDone / checklistTotal) * 100) : 0;

  // Contabilidade (NFs)
  const invoices = project?.invoices || [];
  const totalServiceNF = invoices.filter((i) => i.type === 'servico').reduce((s, i) => s + (Number(i.amount) || 0), 0);
  const totalProductNF = invoices.filter((i) => i.type === 'produto').reduce((s, i) => s + (Number(i.amount) || 0), 0);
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
    laborBudgetTotal,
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
    pctSchedule,
    isOverdue,
    daysOverdue,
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
  const dueDateObj = new Date();
  dueDateObj.setDate(dueDateObj.getDate() + 60);
  const due = `${dueDateObj.getFullYear()}-${String(dueDateObj.getMonth() + 1).padStart(2, '0')}-${String(dueDateObj.getDate()).padStart(2, '0')}`;

  return {
    id: `obra-${Date.now()}`,
    nickname,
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
    saleValue: 0,
    taxRate: 6,
    saleAdditives: [],
    receipts: [],
    attachments: { contract: '', budget: '', projects: '' },
    laborGroups: [...CONTRACTORS],
    laborBudgets: {},
    laborContractors: {},
    laborDates: {},
    laborAdditives: [],
    laborPayments: [],
    materials: [],
    equipment: [],
    checklist: DEFAULT_CHECKLIST_ITEMS.map((c) => ({ ...c, id: `${c.id}-${Date.now()}` })),
    invoices: [],
    andamentoHistorico: [
      { id: `and-${Date.now()}`, date: start, stage: STAGES[0], description: 'Cadastro inicial da obra.' }
    ]
  };
}

const INITIAL_PROJECTS = [
  {
    id: 'obra-mooca-01',
    nickname: 'Residência Mooca (8x4m)',
    client: 'Carlos Eduardo Mendes',
    address: 'Rua da Mooca, 1420',
    neighborhood: 'Mooca - SP',
    poolType: 'Concreto Armado + Prainha',
    dimensions: '8,0m x 4,0m x 1,40m',
    channel: 'Instagram',
    manager: 'Eng. Roberto',
    notes: 'Revestimento Hijau + Aquecimento trocador de calor.',
    stage: 'Estrutura / Concreto Armado',
    startDate: '2026-10-15',
    dueDate: '2027-01-15',
    saleValue: 185000,
    taxRate: 6,
    saleAdditives: [
      { id: 'sa-1', date: '2026-11-05', type: 'aditivo', amount: 12000, reference: 'Cascata embutida + LED RGB' }
    ],
    receipts: [
      { id: 'rec-1', date: '2026-10-15', description: 'Sinal Contrato (30%)', amount: 55500 },
      { id: 'rec-2', date: '2026-11-20', description: 'Medição Estrutura', amount: 45000 }
    ],
    attachments: { contract: 'Contrato_Mooca_Assinado.pdf', budget: 'Orcamento_Lazertec_v2.pdf', projects: 'Projeto_Estrutural.pdf' },
    laborGroups: [...CONTRACTORS],
    laborBudgets: {
      'Civil / Alvenaria': 38000,
      'Hidráulica': 9500,
      'Elétrica': 5500,
      'Revestimento / Vinil': 14000,
      'Acabamento / Pedras': 8000
    },
    laborContractors: {
      'Civil / Alvenaria': 'Mestre João Silva',
      'Hidráulica': 'HidroTech SP',
      'Elétrica': 'Marcos Elétrica',
      'Revestimento / Vinil': 'Equipe Azulejo Sul',
      'Acabamento / Pedras': 'Mestre João Silva'
    },
    laborDates: {
      'Civil / Alvenaria': { start: '2026-10-20', end: '2026-12-10' },
      'Hidráulica': { start: '2026-12-01', end: '2026-12-20' }
    },
    laborAdditives: [],
    laborPayments: [
      { id: 'lp-1', date: '2026-11-02', contractor: 'Civil / Alvenaria', description: 'Escavação e radier', amount: 15000 },
      { id: 'lp-2', date: '2026-11-25', contractor: 'Civil / Alvenaria', description: 'Concretagem paredes', amount: 12000 },
      { id: 'lp-3', date: '2026-12-05', contractor: 'Hidráulica', description: 'Tubulação espera', amount: 4000 }
    ],
    materials: [
      { id: 'mat-1', date: '2026-10-22', item: 'Aço CA-50 10mm e 8mm', supplier: 'Gerdau SP', status: 'Entregue', total: 14200 },
      { id: 'mat-2', date: '2026-11-18', item: 'Concreto Usinado FCK 30 + Bomba', supplier: 'Polimix', status: 'Entregue', total: 11800 },
      { id: 'mat-3', date: '2026-12-10', item: 'Revestimento Pedra Hijau 48m²', supplier: 'Palimanan', status: 'A Comprar', total: 16500 }
    ],
    equipment: [
      { id: 'eq-1', date: '2026-12-02', item: 'Motobomba 1CV + Filtro Areia', supplier: 'Sodramar', status: 'Comprado Não Entregue', total: 4800 },
      { id: 'eq-2', date: '2026-12-10', item: 'Trocador de Calor Inverter', supplier: 'Nautilus', status: 'A Comprar', total: 11900 }
    ],
    checklist: DEFAULT_CHECKLIST_ITEMS.map((c, i) => ({
      ...c,
      done: i < 3,
      checker: i < 3 ? 'Eng. Roberto' : '',
      date: i < 3 ? '2026-11-15' : ''
    })),
    invoices: [
      { id: 'nf-1', date: '2026-10-16', type: 'servico', number: 'NFS-1042', description: 'Sinal Obra', amount: 55500, taxAmount: 3330, attachment: '' }
    ],
    andamentoHistorico: [
      { id: 'and-1', date: '2026-12-08', stage: 'Estrutura / Concreto Armado', description: 'Cura úmida concluída; início da impermeabilização.' },
      { id: 'and-2', date: '2026-11-18', stage: 'Armação / Ferragem', description: 'Conferência da ferragem dupla aprovada.' }
    ]
  },
  {
    id: 'obra-alphaville-02',
    nickname: 'Cond. Alphaville Residencial 2',
    client: 'Fernanda & Marcelo Costa',
    address: 'Alameda das Acácias, 88',
    neighborhood: 'Alphaville - Barueri',
    poolType: 'Borda Infinita + Spa Integrado',
    dimensions: '10,0m x 4,5m',
    channel: 'Arquiteta Parceira',
    manager: 'Eng. Roberto',
    notes: 'Automação via celular + Prainha com hidro.',
    stage: 'Revestimento / Acabamento',
    startDate: '2026-09-01',
    dueDate: '2026-12-05',
    saleValue: 265000,
    taxRate: 6,
    saleAdditives: [],
    receipts: [
      { id: 'rec-21', date: '2026-09-01', description: 'Entrada', amount: 90000 },
      { id: 'rec-22', date: '2026-10-20', description: 'Estrutura Concluída', amount: 85000 },
      { id: 'rec-23', date: '2026-11-28', description: 'Impermeabilização', amount: 45000 }
    ],
    attachments: { contract: 'Contrato_Alphaville.pdf', budget: 'Orcamento_Alpha.pdf', projects: '' },
    laborGroups: [...CONTRACTORS],
    laborBudgets: {
      'Civil / Alvenaria': 52000,
      'Hidráulica': 14000,
      'Elétrica': 8500,
      'Revestimento / Vinil': 22000
    },
    laborContractors: {
      'Civil / Alvenaria': 'Mestre João Silva',
      'Hidráulica': 'HidroTech SP',
      'Elétrica': 'Marcos Elétrica',
      'Revestimento / Vinil': 'Equipe Azulejo Sul'
    },
    laborDates: {
      'Civil / Alvenaria': { start: '2026-09-05', end: '2026-10-25' },
      'Revestimento / Vinil': { start: '2026-11-25', end: '2026-12-18' }
    },
    laborAdditives: [],
    laborPayments: [
      { id: 'lp-21', date: '2026-10-10', contractor: 'Civil / Alvenaria', description: 'Medição Estrutura', amount: 48000 },
      { id: 'lp-22', date: '2026-11-12', contractor: 'Hidráulica', description: 'Casa de máquinas e spa', amount: 11000 }
    ],
    materials: [
      { id: 'mat-21', date: '2026-09-10', item: 'Aço e Concreto Usinado', supplier: 'Votorantim', status: 'Entregue', total: 36500 },
      { id: 'mat-22', date: '2026-11-20', item: 'Argamassa ACIII + Rejunte Epóxi', supplier: 'Quartzolit', status: 'Entregue', total: 7400 }
    ],
    equipment: [
      { id: 'eq-21', date: '2026-11-15', item: 'Kit Automação + Clorador Salino', supplier: 'Sodramar', status: 'Entregue', total: 14200 }
    ],
    checklist: DEFAULT_CHECKLIST_ITEMS.map((c, i) => ({
      ...c,
      done: i < 5,
      checker: i < 5 ? 'Eng. Roberto' : '',
      date: i < 5 ? '2026-11-28' : ''
    })),
    invoices: [
      { id: 'nf-21', date: '2026-09-05', type: 'servico', number: 'NFS-1020', description: 'Medição 1', amount: 90000, taxAmount: 5400, attachment: '' }
    ],
    andamentoHistorico: [
      { id: 'and-21', date: '2026-12-09', stage: 'Revestimento / Acabamento', description: 'Assentamento de pastilhas na borda infinita.' }
    ]
  }
];

const INITIAL_CONTRACTOR_LEDGER_PAYMENTS = [
  { id: 'cp-1', date: '2026-12-04', contractorName: 'Mestre João Silva', description: 'Adiantamento semanal equipe civil', amount: 6500 }
];

// ============================================================================
// MINI GRÁFICO CIRCULAR (SVG) PARA RESUMO DAS OBRAS
// ============================================================================
function MiniRing({ pct = 0, color = '#00A2C9', label, sublabel }) {
  const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
  const r = 18;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;

  return (
    <div className="flex flex-col items-center text-center">
      <div className="relative w-12 h-12 flex items-center justify-center">
        <svg className="w-12 h-12 -rotate-90" viewBox="0 0 44 44">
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
        <span className="absolute text-[10px] font-black text-slate-800">{Math.round(clamped)}%</span>
      </div>
      <div className="text-[9px] font-bold text-slate-600 leading-tight mt-0.5">{label}</div>
      {sublabel && <div className="text-[9px] font-black text-slate-900 truncate max-w-full">{sublabel}</div>}
    </div>
  );
}

// ============================================================================
// MODAL DE DRILL-DOWN DOS 9 INDICADORES (OBRA -> CATEGORIA -> REGISTRO FINAL)
// ============================================================================
function DrillDownModal({ metricKey, projects, singleProject, onClose, onJumpToProjectTab }) {
  const [selectedProjId, setSelectedProjId] = useState(singleProject ? singleProject.id : null);
  const [selectedCat, setSelectedCat] = useState(null);

  const scopeProjects = singleProject ? [singleProject] : projects;
  const currentProj = scopeProjects.find((p) => p.id === selectedProjId) || null;

  const titles = {
    venda_bruta: 'Composição: Venda Bruta',
    recebido: 'Composição: Recebido',
    saldo_receber: 'Composição: Saldo a Receber',
    custos_atuais: 'Composição: Custos Atuais',
    custos_previstos: 'Composição: Custos Previstos',
    total_custos: 'Composição: Total de Custos',
    saldo_obras_real: 'Composição: Saldo Obras Real (A Receber − Previstos)',
    margem_pct: 'Composição: % Margem (Faturado / Total de Custos)',
    prazo: 'Composição: % Prazo & Cronograma'
  };

  const getProjMetricDisplay = (p) => {
    const m = calcProjectMetrics(p);
    switch (metricKey) {
      case 'venda_bruta':
        return formatBRL(m.grossSale);
      case 'recebido':
        return `${formatBRL(m.received)} (${m.pctReceived.toFixed(0)}%)`;
      case 'saldo_receber':
        return formatBRL(m.balanceToReceive);
      case 'custos_atuais':
        return formatBRL(m.actualCosts);
      case 'custos_previstos':
        return formatBRL(m.forecastCosts);
      case 'total_custos':
        return formatBRL(m.totalCosts);
      case 'saldo_obras_real':
        return formatBRL(m.balanceToReceive - m.forecastCosts);
      case 'margem_pct': {
        const mg = m.totalCosts > 0 ? (m.received / m.totalCosts) * 100 : 0;
        return `${mg.toFixed(1).replace('.', ',')}%`;
      }
      case 'prazo':
        return `${m.pctSchedule}%${m.isOverdue ? ` (Atraso ${m.daysOverdue}d)` : ''}`;
      default:
        return '—';
    }
  };

  const getCategoriesForProject = (p) => {
    const m = calcProjectMetrics(p);
    if (metricKey === 'venda_bruta' || metricKey === 'recebido' || metricKey === 'saldo_receber') {
      return [
        {
          key: 'contrato',
          label: 'Contrato Base & Aditivos da Venda',
          value: formatBRL(m.grossSale),
          tab: 'venda',
          records: [
            { id: 'base', date: p.startDate, title: 'Valor Contrato Base', sub: p.client || 'Cliente', amount: m.baseSale },
            ...(p.saleAdditives || []).map((a) => ({
              id: a.id,
              date: a.date,
              title: a.reference,
              sub: a.type === 'deducao' ? 'Dedução' : 'Aditivo',
              amount: a.type === 'deducao' ? -a.amount : a.amount
            }))
          ]
        },
        {
          key: 'recebimentos',
          label: 'Parcelas Recebidas',
          value: formatBRL(m.received),
          tab: 'venda',
          records: (p.receipts || []).map((r) => ({
            id: r.id,
            date: r.date,
            title: r.description,
            sub: 'Recebimento',
            amount: r.amount
          }))
        }
      ];
    }

    if (metricKey === 'custos_atuais') {
      return [
        {
          key: 'mat_real',
          label: 'Materiais Realizados (Comprados/Entregues)',
          value: formatBRL(m.matActual),
          tab: 'materiais',
          records: (p.materials || [])
            .filter((x) => x.status !== 'A Comprar')
            .map((x) => ({ id: x.id, date: x.date, title: x.item, sub: `${x.supplier || 'Sem forn.'} • ${x.status}`, amount: x.total }))
        },
        {
          key: 'eq_real',
          label: 'Equipamentos Realizados',
          value: formatBRL(m.eqActual),
          tab: 'equipamentos',
          records: (p.equipment || [])
            .filter((x) => x.status !== 'A Comprar')
            .map((x) => ({ id: x.id, date: x.date, title: x.item, sub: `${x.supplier || 'Sem forn.'} • ${x.status}`, amount: x.total }))
        },
        {
          key: 'mdo_real',
          label: 'Mão de Obra Paga',
          value: formatBRL(m.laborPaid),
          tab: 'mdo',
          records: (p.laborPayments || []).map((lp) => ({
            id: lp.id,
            date: lp.date,
            title: lp.description,
            sub: lp.contractor,
            amount: lp.amount
          }))
        }
      ];
    }

    if (metricKey === 'custos_previstos') {
      const groups = getProjectLaborGroups(p);
      return [
        {
          key: 'mat_prev',
          label: 'Materiais A Comprar',
          value: formatBRL(m.matForecast),
          tab: 'materiais',
          records: (p.materials || [])
            .filter((x) => x.status === 'A Comprar')
            .map((x) => ({ id: x.id, date: x.date, title: x.item, sub: x.supplier || 'A Comprar', amount: x.total }))
        },
        {
          key: 'eq_prev',
          label: 'Equipamentos A Comprar',
          value: formatBRL(m.eqForecast),
          tab: 'equipamentos',
          records: (p.equipment || [])
            .filter((x) => x.status === 'A Comprar')
            .map((x) => ({ id: x.id, date: x.date, title: x.item, sub: x.supplier || 'A Comprar', amount: x.total }))
        },
        {
          key: 'mdo_prev',
          label: 'Saldo a Pagar de Mão de Obra',
          value: formatBRL(m.laborForecast),
          tab: 'mdo',
          records: groups
            .map((g) => ({ g, b: calcContractorBudget(p, g) }))
            .filter(({ b }) => b.balance > 0)
            .map(({ g, b }) => ({
              id: g,
              date: '',
              title: g,
              sub: p.laborContractors?.[g] || 'Empreiteiro não definido',
              amount: b.balance
            }))
        }
      ];
    }

    if (metricKey === 'prazo') {
      return [
        {
          key: 'checklist',
          label: `Checklists (${m.checklistDone}/${m.checklistTotal})`,
          value: `${m.pctChecklist}%`,
          tab: 'checklist',
          records: (p.checklist || []).map((c) => ({
            id: c.id,
            date: c.date,
            title: `${c.done ? '✓ ' : '○ '}${c.text}`,
            sub: `${c.stage}${c.checker ? ` • ${c.checker}` : ''}`,
            amount: null
          }))
        },
        {
          key: 'andamento',
          label: 'Histórico de Andamento por Data',
          value: `${(p.andamentoHistorico || []).length} reg.`,
          tab: 'onepage',
          records: (p.andamentoHistorico || []).map((h) => ({
            id: h.id,
            date: h.date,
            title: h.stage,
            sub: h.description || 'Sem descrição',
            amount: null
          }))
        }
      ];
    }

    // total_custos, saldo_obras_real, margem_pct
    return [
      {
        key: 'resumo_fin',
        label: 'Resumo Financeiro da Obra',
        value: getProjMetricDisplay(p),
        tab: 'dre',
        records: [
          { id: 'r1', date: '', title: 'Venda Bruta', sub: 'Contrato + Aditivos', amount: m.grossSale },
          { id: 'r2', date: '', title: 'Recebido (Faturado)', sub: `${m.pctReceived.toFixed(1)}% da venda`, amount: m.received },
          { id: 'r3', date: '', title: 'Saldo a Receber', sub: 'A receber do cliente', amount: m.balanceToReceive },
          { id: 'r4', date: '', title: 'Custos Atuais (Realizados)', sub: 'Mat + Equip + MDO paga', amount: m.actualCosts },
          { id: 'r5', date: '', title: 'Custos Previstos', sub: 'A Comprar + Saldo MDO', amount: m.forecastCosts },
          { id: 'r6', date: '', title: 'Total de Custos', sub: 'Atuais + Previstos', amount: m.totalCosts },
          { id: 'r7', date: '', title: 'Saldo Obras Real', sub: 'Saldo a Receber − Custos Previstos', amount: m.balanceToReceive - m.forecastCosts }
        ]
      }
    ];
  };

  const categories = currentProj ? getCategoriesForProject(currentProj) : [];
  const activeCategoryObj = categories.find((c) => c.key === selectedCat) || null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-3">
      <div className="bg-white rounded-xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="px-4 py-3 bg-[#041028] text-white flex items-center justify-between">
          <div>
            <h3 className="text-sm font-black">{titles[metricKey] || 'Detalhamento'}</h3>
            <div className="text-[10px] text-cyan-200 flex items-center gap-1 mt-0.5">
              <button
                type="button"
                onClick={() => {
                  if (!singleProject) setSelectedProjId(null);
                  setSelectedCat(null);
                }}
                className="hover:underline"
              >
                {singleProject ? singleProject.nickname : 'Todas as Obras'}
              </button>
              {currentProj && !singleProject && (
                <>
                  <span>›</span>
                  <button type="button" onClick={() => setSelectedCat(null)} className="hover:underline">
                    {currentProj.nickname}
                  </button>
                </>
              )}
              {activeCategoryObj && (
                <>
                  <span>›</span>
                  <span className="font-bold text-white">{activeCategoryObj.label}</span>
                </>
              )}
            </div>
          </div>
          <button type="button" onClick={onClose} className="text-slate-300 hover:text-white p-1">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 overflow-y-auto flex-1 space-y-2">
          {/* Nível 1: Lista de Obras */}
          {!currentProj && (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
              {scopeProjects.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedProjId(p.id)}
                  className="w-full px-3 py-2.5 flex items-center justify-between hover:bg-sky-50/60 transition text-left"
                >
                  <div>
                    <div className="text-xs font-black text-slate-900">{p.nickname}</div>
                    <div className="text-[10px] text-slate-500">{p.client || 'Sem cliente'} • {p.stage}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-[#0050A5]">{getProjMetricDisplay(p)}</span>
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Nível 2: Categorias da Obra */}
          {currentProj && !activeCategoryObj && (
            <div className="space-y-2">
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                {categories.map((cat) => (
                  <button
                    key={cat.key}
                    type="button"
                    onClick={() => setSelectedCat(cat.key)}
                    className="w-full px-3 py-2.5 flex items-center justify-between hover:bg-sky-50/60 transition text-left"
                  >
                    <div>
                      <div className="text-xs font-black text-slate-900">{cat.label}</div>
                      <div className="text-[10px] text-slate-500">{cat.records.length} registro(s)</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-[#0050A5]">{cat.value}</span>
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Nível 3: Registros Finais */}
          {currentProj && activeCategoryObj && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setSelectedCat(null)}
                  className="text-xs font-bold text-[#0050A5] hover:underline flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Voltar para categorias
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onJumpToProjectTab(currentProj.id, activeCategoryObj.tab);
                    onClose();
                  }}
                  className="text-[11px] font-black bg-[#0050A5] hover:bg-[#003f82] text-white px-2.5 py-1 rounded flex items-center gap-1"
                >
                  Editar na Obra <ExternalLink className="w-3 h-3" />
                </button>
              </div>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                {activeCategoryObj.records.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-400">Nenhum registro encontrado nesta categoria.</div>
                ) : (
                  activeCategoryObj.records.map((rec) => (
                    <div key={rec.id} className="px-3 py-2 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <div className="font-bold text-slate-800 truncate">{rec.title}</div>
                        <div className="text-[10px] text-slate-500">
                          {rec.date ? `${formatDateBR(rec.date)} • ` : ''}{rec.sub}
                        </div>
                      </div>
                      {rec.amount !== null && rec.amount !== undefined && (
                        <span className="font-black text-slate-900 shrink-0">{formatBRL(rec.amount)}</span>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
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
  // Form 1: Lançar Pagamento / Medição (Débito) — apenas Data, Nome, Descrição e Valor
  const [payDate, setPayDate] = useState(todayISO());
  const [payName, setPayName] = useState('');
  const [payDesc, setPayDesc] = useState('');
  const [payAmount, setPayAmount] = useState('');

  // Form 2: Lançar Valor de Obra / Aditivo (Crédito)
  const [credProjId, setCredProjId] = useState(projects[0]?.id || '');
  const [credGroup, setCredGroup] = useState('');
  const [credDate, setCredDate] = useState(todayISO());
  const [credRef, setCredRef] = useState('');
  const [credAmount, setCredAmount] = useState('');

  const [expandedContractor, setExpandedContractor] = useState(null);

  const selectedCredProj = projects.find((p) => p.id === credProjId) || projects[0] || null;
  const selectedCredGroups = selectedCredProj ? getProjectLaborGroups(selectedCredProj) : CONTRACTORS;

  const handleAddDebit = (e) => {
    e.preventDefault();
    const val = parseFloat(payAmount);
    if (!payName.trim() || !val || val <= 0) return;
    addContractorPayment({
      id: `cp-${Date.now()}`,
      date: payDate || todayISO(),
      contractorName: payName.trim(),
      description: payDesc.trim() || 'Pagamento / Medição',
      amount: val
    });
    setPayDesc('');
    setPayAmount('');
  };

  const handleAddCredit = (e) => {
    e.preventDefault();
    const val = parseFloat(credAmount);
    if (!selectedCredProj || !val || val <= 0) return;
    const grp = credGroup || selectedCredGroups[0];
    const item = {
      id: `la-${Date.now()}`,
      date: credDate || todayISO(),
      contractor: grp,
      type: 'aditivo',
      amount: val,
      reference: credRef.trim() || 'Valor de Obra / Aditivo'
    };
    updateProjectById(selectedCredProj.id, {
      laborAdditives: [...(selectedCredProj.laborAdditives || []), item]
    });
    setCredRef('');
    setCredAmount('');
  };

  // Consolidação da Conta-Corrente por Empreiteiro (ordenado pelo maior valor de obra)
  const contractorAccounts = useMemo(() => {
    const map = {};
    const ensure = (name) => {
      const clean = (name || 'Sem Empreiteiro').trim() || 'Sem Empreiteiro';
      if (!map[clean]) {
        map[clean] = { name: clean, totalWorkValue: 0, totalPaid: 0, entries: [] };
      }
      return map[clean];
    };

    projects.forEach((p) => {
      const groups = getProjectLaborGroups(p);
      groups.forEach((g) => {
        const cname = p.laborContractors?.[g];
        const base = Number(p.laborBudgets?.[g]) || 0;
        const adds = (p.laborAdditives || []).filter((a) => a.contractor === g);
        const pays = (p.laborPayments || []).filter((lp) => lp.contractor === g);

        if (!cname && base === 0 && adds.length === 0 && pays.length === 0) return;
        const acc = ensure(cname || g);

        if (base > 0) {
          acc.totalWorkValue += base;
          acc.entries.push({
            id: `base-${p.id}-${g}`,
            date: p.startDate || '',
            type: 'credito',
            title: `${p.nickname} • ${g} (Orçamento Base)`,
            amount: base,
            deletable: false
          });
        }

        adds.forEach((a) => {
          const signed = a.type === 'deducao' ? -(Number(a.amount) || 0) : Number(a.amount) || 0;
          acc.totalWorkValue += signed;
          acc.entries.push({
            id: a.id,
            date: a.date || '',
            type: signed >= 0 ? 'credito' : 'debito',
            title: `${p.nickname} • ${g} (${a.reference || 'Aditivo'})`,
            amount: Math.abs(signed),
            deletable: false
          });
        });

        pays.forEach((lp) => {
          const val = Number(lp.amount) || 0;
          acc.totalPaid += val;
          acc.entries.push({
            id: lp.id,
            date: lp.date || '',
            type: 'debito',
            title: `${p.nickname} • ${lp.description || 'Pagamento'}`,
            amount: val,
            deletable: false
          });
        });
      });
    });

    (contractorPayments || []).forEach((cp) => {
      const acc = ensure(cp.contractorName);
      const val = Number(cp.amount) || 0;
      acc.totalPaid += val;
      acc.entries.push({
        id: cp.id,
        date: cp.date || '',
        type: 'debito',
        title: cp.description || 'Pagamento Conta-Corrente',
        amount: val,
        deletable: true
      });
    });

    return Object.values(map)
      .map((acc) => ({
        ...acc,
        balance: acc.totalWorkValue - acc.totalPaid,
        entries: acc.entries.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
      }))
      .sort((a, b) => b.totalWorkValue - a.totalWorkValue);
  }, [projects, contractorPayments]);

  return (
    <div className="space-y-3">
      <datalist id="lazertec-cc-empreiteiros">
        {allContractorNames.map((n) => (
          <option key={n} value={n} />
        ))}
      </datalist>

      {/* Formulários: Débito (Pagamento) e Crédito (Valor de Obra/Aditivo) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
        {/* Form 1: Lançar Pagamento / Medição (Débito) */}
        <form onSubmit={handleAddDebit} className="bg-white border border-slate-200 rounded-lg p-3 space-y-2 shadow-sm">
          <h3 className="text-xs font-black text-rose-700 border-b border-slate-100 pb-1.5">
            Lançar Pagamento / Medição (Débito)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            <input
              type="date"
              value={payDate}
              onChange={(e) => setPayDate(e.target.value)}
              className="text-xs border border-slate-200 rounded px-2 py-1.5"
              required
            />
            <input
              type="text"
              list="lazertec-cc-empreiteiros"
              placeholder="Nome do Empreiteiro"
              value={payName}
              onChange={(e) => setPayName(e.target.value)}
              className="text-xs font-bold border border-slate-200 rounded px-2 py-1.5"
              required
            />
            <input
              type="text"
              placeholder="Descrição do pagamento..."
              value={payDesc}
              onChange={(e) => setPayDesc(e.target.value)}
              className="text-xs border border-slate-200 rounded px-2 py-1.5"
            />
            <input
              type="number"
              step="0.01"
              placeholder="Valor R$"
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              className="text-xs font-black border border-slate-200 rounded px-2 py-1.5"
              required
            />
          </div>
          <button
            type="submit"
            className="w-full bg-rose-600 hover:bg-rose-700 text-white rounded py-1.5 text-xs font-black"
          >
            - Lançar Pagamento (Débito)
          </button>
        </form>

        {/* Form 2: Lançar Valor de Obra / Aditivo (Crédito) */}
        <form onSubmit={handleAddCredit} className="bg-white border border-slate-200 rounded-lg p-3 space-y-2 shadow-sm">
          <h3 className="text-xs font-black text-[#0050A5] border-b border-slate-100 pb-1.5">
            Lançar Valor de Obra / Aditivo (Crédito)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            <select
              value={selectedCredProj?.id || ''}
              onChange={(e) => {
                setCredProjId(e.target.value);
                setCredGroup('');
              }}
              className="text-xs font-bold border border-slate-200 rounded px-2 py-1.5 bg-white"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.nickname}</option>
              ))}
            </select>
            <select
              value={credGroup || selectedCredGroups[0] || ''}
              onChange={(e) => setCredGroup(e.target.value)}
              className="text-xs border border-slate-200 rounded px-2 py-1.5 bg-white"
            >
              {selectedCredGroups.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
            <input
              type="date"
              value={credDate}
              onChange={(e) => setCredDate(e.target.value)}
              className="text-xs border border-slate-200 rounded px-2 py-1.5"
            />
            <input
              type="number"
              step="0.01"
              placeholder="Valor Crédito R$"
              value={credAmount}
              onChange={(e) => setCredAmount(e.target.value)}
              className="text-xs font-black border border-slate-200 rounded px-2 py-1.5"
              required
            />
            <input
              type="text"
              placeholder="Referência / Serviço adicional..."
              value={credRef}
              onChange={(e) => setCredRef(e.target.value)}
              className="sm:col-span-2 text-xs border border-slate-200 rounded px-2 py-1.5"
            />
          </div>
          <button
            type="submit"
            className="w-full bg-[#0050A5] hover:bg-[#003f82] text-white rounded py-1.5 text-xs font-black"
          >
            + Lançar Crédito em Obra
          </button>
        </form>
      </div>

      {/* Extrato Conta-Corrente Consolidado por Empreiteiro (Maior Valor -> Menor) */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-sm">
        <div className="px-3 py-2 bg-[#041028] text-white flex items-center justify-between">
          <h3 className="text-xs font-black flex items-center gap-1.5">
            <Wallet className="w-3.5 h-3.5 text-[#00A2C9]" />
            Extrato Conta-Corrente (Consolidado por Empreiteiro)
          </h3>
          <span className="text-[10px] text-cyan-200">Ordenado pelo maior valor de obra • Clique para drill-down</span>
        </div>

        <div className="divide-y divide-slate-100">
          {contractorAccounts.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400">Nenhum lançamento de empreiteiro cadastrado.</div>
          ) : (
            contractorAccounts.map((acc) => {
              const isOpen = expandedContractor === acc.name;
              return (
                <div key={acc.name}>
                  <button
                    type="button"
                    onClick={() => setExpandedContractor(isOpen ? null : acc.name)}
                    className="w-full px-3 py-2.5 hover:bg-sky-50/40 transition flex flex-wrap items-center justify-between gap-2 text-left"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {isOpen ? (
                        <ChevronDown className="w-4 h-4 text-[#00A2C9] shrink-0" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                      <div>
                        <div className="text-xs font-black text-slate-900">{acc.name}</div>
                        <div className="text-[10px] text-slate-500">{acc.entries.length} lançamento(s)</div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3 text-right text-[11px]">
                      <div>
                        <div className="text-[9px] font-bold text-slate-400">Valor Obras</div>
                        <div className="font-black text-[#0050A5]">{formatBRL(acc.totalWorkValue)}</div>
                      </div>
                      <div>
                        <div className="text-[9px] font-bold text-slate-400">Total Pago</div>
                        <div className="font-black text-emerald-700">{formatBRL(acc.totalPaid)}</div>
                      </div>
                      <div>
                        <div className="text-[9px] font-bold text-slate-400">Saldo</div>
                        <div className={`font-black ${acc.balance >= 0 ? 'text-amber-700' : 'text-rose-700'}`}>
                          {formatBRL(acc.balance)}
                        </div>
                      </div>
                    </div>
                  </button>

                  {isOpen && (
                    <div className="bg-slate-50/80 px-3 py-2 border-t border-slate-100 divide-y divide-slate-200/70">
                      {acc.entries.map((ent) => (
                        <div key={ent.id} className="py-1.5 flex items-center justify-between gap-2 text-xs">
                          <div className="min-w-0">
                            <span className="text-[10px] font-bold text-slate-500 mr-2">{formatDateBR(ent.date)}</span>
                            <span className="font-semibold text-slate-800">{ent.title}</span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className={`font-black ${ent.type === 'credito' ? 'text-[#0050A5]' : 'text-rose-600'}`}>
                              {ent.type === 'credito' ? '+' : '-'} {formatBRL(ent.amount)}
                            </span>
                            {ent.deletable && (
                              <button
                                type="button"
                                onClick={() => deleteContractorPayment(ent.id)}
                                className="text-slate-400 hover:text-rose-600"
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
      accent: 'border-l-[#0050A5] hover:bg-sky-50/50',
      valColor: 'text-[#041028]'
    },
    {
      key: 'recebido',
      label: 'Recebido',
      value: formatBRL(metrics.received),
      sub: `${metrics.pctReceived.toFixed(1)}% da venda`,
      accent: 'border-l-emerald-500 hover:bg-emerald-50/40',
      valColor: 'text-emerald-700'
    },
    {
      key: 'saldo_receber',
      label: 'Saldo a Receber',
      value: formatBRL(metrics.balanceToReceive),
      sub: `${(100 - metrics.pctReceived).toFixed(1)}% restante`,
      accent: 'border-l-amber-500 hover:bg-amber-50/40',
      valColor: 'text-amber-700'
    },
    {
      key: 'custos_atuais',
      label: 'Custos Atuais',
      value: formatBRL(metrics.actualCosts),
      sub: `${metrics.pctActualCosts.toFixed(1)}% venda • MDO Civil ${metrics.pctCivilMdo.toFixed(1)}%`,
      accent: 'border-l-rose-500 hover:bg-rose-50/40',
      valColor: 'text-rose-700'
    },
    {
      key: 'custos_previstos',
      label: 'Custos Previstos',
      value: formatBRL(metrics.forecastCosts),
      sub: `Mat ${formatCompactBRL(metrics.materialEquipForecast)} • MDO ${formatCompactBRL(metrics.laborForecast)}`,
      accent: 'border-l-orange-500 hover:bg-orange-50/40',
      valColor: 'text-orange-700'
    },
    {
      key: 'total_custos',
      label: 'Total de Custos',
      value: formatBRL(metrics.totalCosts),
      sub: `${metrics.pctTotalCosts.toFixed(1)}% venda`,
      accent: 'border-l-slate-700 hover:bg-slate-100/70',
      valColor: 'text-slate-900'
    },
    {
      key: 'saldo_obras_real',
      label: 'Saldo Obras Real',
      value: formatBRL(saldoObrasReal),
      sub: 'A Receber − Previstos',
      accent:
        saldoObrasReal >= 0
          ? 'border-l-emerald-600 hover:bg-emerald-50/40'
          : 'border-l-rose-600 bg-rose-50/30 hover:bg-rose-50/60',
      valColor: saldoObrasReal >= 0 ? 'text-emerald-700' : 'text-rose-700'
    },
    {
      key: 'margem_pct',
      label: '% Margem',
      value: `${margemPct.toFixed(1).replace('.', ',')}%`,
      sub: 'Faturado / Custos',
      accent: 'border-l-indigo-600 hover:bg-indigo-50/40',
      valColor: margemPct >= 100 ? 'text-emerald-700' : 'text-indigo-700'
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
        ? 'border-l-rose-600 bg-rose-50/40 hover:bg-rose-50'
        : 'border-l-[#00A2C9] hover:bg-cyan-50/40',
      valColor: (metrics.overdueCount > 0 || metrics.isOverdue) ? 'text-rose-700' : 'text-[#0050A5]'
    }
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9 gap-1.5">
      {cards.map((c) => (
        <button
          key={c.key}
          type="button"
          onClick={() => onOpenDrillDown(c.key)}
          className={`text-left bg-white border border-slate-200 border-l-4 ${c.accent} rounded-lg px-2.5 py-2 shadow-sm transition group cursor-pointer`}
          title={`Clique para abrir composição (drill-down) de ${c.label}`}
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 truncate">{c.label}</span>
            <ChevronRight className="w-3 h-3 text-slate-300 group-hover:text-[#00A2C9] shrink-0 transition" />
          </div>
          <div className={`text-sm font-black leading-tight mt-0.5 truncate ${c.valColor}`}>{c.value}</div>
          <div className="text-[9px] font-semibold text-slate-500 truncate mt-0.5">{c.sub}</div>
        </button>
      ))}
    </div>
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
    { key: 'grossSale', label: '(+) Receita Bruta + Aditivos', val: summary.totals.grossSale, bold: true, highlight: 'bg-sky-50 text-[#0050A5]', getProjVal: (x) => x.m.grossSale },
    { key: 'estimatedTax', label: '(-) Deduções / Impostos Estimados', val: -summary.totals.estimatedTax, color: 'text-rose-700', getProjVal: (x) => -x.m.estimatedTax },
    { key: 'netSale', label: '(=) Receita Líquida Consolidada', val: summary.totals.netSale, bold: true, highlight: 'bg-slate-50', getProjVal: (x) => x.m.netSale },
    { key: 'matActual', label: '(-) Custos de Materiais (Realizados)', val: -summary.totals.matActual, getProjVal: (x) => -x.m.matActual },
    { key: 'eqActual', label: '(-) Custos de Equipamentos (Realizados)', val: -summary.totals.eqActual, getProjVal: (x) => -x.m.eqActual },
    { key: 'laborPaid', label: '(-) Custos de Mão de Obra (Pagos)', val: -summary.totals.laborPaid, getProjVal: (x) => -x.m.laborPaid },
    { key: 'actualCosts', label: '(=) Total de Custos Realizados', val: -summary.totals.actualCosts, bold: true, color: 'text-rose-700', getProjVal: (x) => -x.m.actualCosts },
    { key: 'profitActual', label: '(=) Resultado Atual (Receita Líquida − Realizados)', val: summary.totals.profitActual, bold: true, highlight: 'bg-slate-50', getProjVal: (x) => x.profitActual },
    { key: 'forecastCosts', label: '(-) Custos Previstos (A Comprar + Saldo MDO)', val: -summary.totals.forecastCosts, color: 'text-amber-700', getProjVal: (x) => -x.m.forecastCosts },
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
    <div className="space-y-3">
      {/* Resumo Financeiro Consolidado */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div className="bg-white border border-slate-200 rounded-lg p-2.5">
          <div className="text-[10px] font-bold uppercase text-slate-500">Receita Líquida</div>
          <div className="text-base font-black text-[#0050A5]">{formatBRL(summary.totals.netSale)}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-2.5">
          <div className="text-[10px] font-bold uppercase text-slate-500">Total Custos (Atuais + Prev.)</div>
          <div className="text-base font-black text-rose-700">{formatBRL(summary.totals.totalCosts)}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-2.5">
          <div className="text-[10px] font-bold uppercase text-slate-500">Resultado Projetado</div>
          <div className={`text-base font-black ${summary.totals.profitProjected >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
            {formatBRL(summary.totals.profitProjected)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-2.5">
          <div className="text-[10px] font-bold uppercase text-slate-500">Margem Projetada</div>
          <div className={`text-base font-black ${summary.marginProjected >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
            {summary.marginProjected.toFixed(1).replace('.', ',')}%
          </div>
        </div>
      </div>

      {/* DRE Consolidado (clicável para abrir drill-down da linha por obra) */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-sm">
        <div className="px-3 py-2 bg-[#041028] text-white flex items-center justify-between">
          <h3 className="text-xs font-black flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-[#00A2C9]" />
            DRE Consolidado da Carteira ({projects.length} obras)
          </h3>
          <span className="text-[10px] text-cyan-200">Clique em qualquer linha para ver o drill-down por obra</span>
        </div>
        <div className="divide-y divide-slate-100">
          {dreRows.map((row) => {
            const isOpen = expandedDreRow === row.key;
            return (
              <div key={row.key}>
                <button
                  type="button"
                  onClick={() => setExpandedDreRow(isOpen ? null : row.key)}
                  className={`w-full px-3 py-2 flex items-center justify-between text-xs hover:brightness-95 transition text-left ${row.highlight || ''}`}
                >
                  <span className="flex items-center gap-1.5">
                    {isOpen ? (
                      <ChevronDown className="w-3.5 h-3.5 text-[#00A2C9] shrink-0" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    )}
                    <span className={row.bold ? 'font-black' : 'font-medium text-slate-700'}>{row.label}</span>
                  </span>
                  <span className={`${row.bold ? 'font-black' : 'font-bold'} ${row.color || ''}`}>
                    {formatBRL(row.val)}
                  </span>
                </button>
                {isOpen && (
                  <div className="bg-slate-50/90 px-4 py-2 border-t border-slate-100 space-y-1">
                    {summary.perProject.map((item) => (
                      <div key={item.project.id} className="flex items-center justify-between text-[11px] py-0.5">
                        <span className="font-bold text-slate-700 truncate pr-2">{item.project.nickname}</span>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-black text-slate-900">{formatBRL(row.getProjVal(item))}</span>
                          <button
                            type="button"
                            onClick={() => onOpenProjectTab(item.project.id, 'dre')}
                            className="text-[10px] font-bold text-[#0050A5] hover:underline flex items-center gap-0.5"
                          >
                            DRE <ExternalLink className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Demonstrativo Consolidado por Obra com Drill-Down Completo */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-sm">
        <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-xs font-black text-slate-900">
            Demonstrativo por Obra (Clique na obra para Drill-Down Completo do DRE)
          </h3>
        </div>
        <div className="divide-y divide-slate-100">
          {summary.perProject.map(({ project, m, profitActual, profitProjected, marginProjected }) => {
            const isOpen = expandedProjectId === project.id;
            return (
              <div key={project.id}>
                <button
                  type="button"
                  onClick={() => setExpandedProjectId(isOpen ? null : project.id)}
                  className="w-full px-3 py-2.5 hover:bg-sky-50/40 transition text-left flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {isOpen ? (
                      <ChevronDown className="w-4 h-4 text-[#00A2C9] shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-black text-slate-900 truncate">{project.nickname}</div>
                      <div className="text-[10px] text-slate-500 truncate">{project.client || 'Sem cliente'} • {project.stage}</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-right text-[11px]">
                    <div>
                      <div className="text-[9px] text-slate-400 font-bold">Rec. Líq.</div>
                      <div className="font-black text-[#0050A5]">{formatCompactBRL(m.netSale)}</div>
                    </div>
                    <div>
                      <div className="text-[9px] text-slate-400 font-bold">Materiais</div>
                      <div className="font-bold text-slate-700">{formatCompactBRL(m.matActual + m.matForecast)}</div>
                    </div>
                    <div>
                      <div className="text-[9px] text-slate-400 font-bold">Equip.</div>
                      <div className="font-bold text-slate-700">{formatCompactBRL(m.eqActual + m.eqForecast)}</div>
                    </div>
                    <div>
                      <div className="text-[9px] text-slate-400 font-bold">M.O.</div>
                      <div className="font-bold text-slate-700">{formatCompactBRL(m.laborBudgetTotal)}</div>
                    </div>
                    <div>
                      <div className="text-[9px] text-slate-400 font-bold">Resultado</div>
                      <div className={`font-black ${profitProjected >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                        {formatCompactBRL(profitProjected)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[9px] text-slate-400 font-bold">Margem</div>
                      <div className={`font-black ${marginProjected >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                        {marginProjected.toFixed(1)}%
                      </div>
                    </div>
                  </div>
                </button>

                {isOpen && (
                  <div className="bg-slate-50/80 px-3 pb-3 pt-2 border-t border-slate-100 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black text-slate-700">
                        DRE Detalhado — {project.nickname}
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenProjectTab(project.id, 'dre')}
                        className="text-[11px] font-black px-2.5 py-1 rounded bg-[#0050A5] hover:bg-[#003f82] text-white flex items-center gap-1"
                      >
                        Abrir Aba DRE da Obra <ExternalLink className="w-3 h-3" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                      <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-100">
                        <div className="px-2.5 py-1.5 flex justify-between"><span className="text-slate-600">(+) Contrato Base</span><span className="font-bold">{formatBRL(m.baseSale)}</span></div>
                        <div className="px-2.5 py-1.5 flex justify-between"><span className="text-slate-600">(+/-) Aditivos Venda</span><span className="font-bold">{formatBRL(m.saleAdditives)}</span></div>
                        <div className="px-2.5 py-1.5 flex justify-between bg-sky-50 font-black text-[#0050A5]"><span>(=) Venda Bruta</span><span>{formatBRL(m.grossSale)}</span></div>
                        <div className="px-2.5 py-1.5 flex justify-between text-rose-700"><span>(-) Impostos ({project.taxRate || 0}%)</span><span className="font-bold">{formatBRL(-m.estimatedTax)}</span></div>
                        <div className="px-2.5 py-1.5 flex justify-between bg-slate-50 font-black"><span>(=) Receita Líquida</span><span>{formatBRL(m.netSale)}</span></div>
                      </div>
                      <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-100">
                        <div className="px-2.5 py-1.5 flex justify-between"><span className="text-slate-600">(-) Materiais Realizados</span><span className="font-bold">{formatBRL(-m.matActual)}</span></div>
                        <div className="px-2.5 py-1.5 flex justify-between"><span className="text-slate-600">(-) Equipamentos Realizados</span><span className="font-bold">{formatBRL(-m.eqActual)}</span></div>
                        <div className="px-2.5 py-1.5 flex justify-between"><span className="text-slate-600">(-) Mão de Obra Paga</span><span className="font-bold">{formatBRL(-m.laborPaid)}</span></div>
                        <div className="px-2.5 py-1.5 flex justify-between bg-slate-50 font-bold"><span>(=) Resultado Atual</span><span>{formatBRL(profitActual)}</span></div>
                        <div className="px-2.5 py-1.5 flex justify-between text-amber-700"><span>(-) Previsto (Mat/Equip + Saldo MDO)</span><span className="font-bold">{formatBRL(-m.forecastCosts)}</span></div>
                        <div className={`px-2.5 py-1.5 flex justify-between font-black ${profitProjected >= 0 ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'}`}>
                          <span>(=) Lucro Projetado ({marginProjected.toFixed(1)}%)</span>
                          <span>{formatBRL(profitProjected)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// VISÃO GERAL: GESTÃO DE PRAZOS (CONSOLIDADO POR OBRA COM DRILL-DOWN POR ETAPA)
// ============================================================================
function GestaoPrazosView({ projects, onOpenProjectTab }) {
  const [expandedProjectId, setExpandedProjectId] = useState(null);

  const stats = useMemo(() => {
    let overdue = 0;
    let onTime = 0;
    let pctSum = 0;
    const list = projects.map((p) => {
      const m = calcProjectMetrics(p);
      if (m.isOverdue) overdue += 1;
      else onTime += 1;
      pctSum += m.pctSchedule;
      const daysRemaining = m.daysTotal > 0 ? Math.max(0, m.daysTotal - m.daysElapsed) : 0;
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
    <div className="space-y-3">
      {/* Resumo Consolidado de Prazos */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div className="bg-white border border-slate-200 rounded-lg p-2.5">
          <div className="text-[10px] font-bold uppercase text-slate-500">Total de Obras</div>
          <div className="text-base font-black text-[#041028]">{stats.total}</div>
        </div>
        <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-2.5">
          <div className="text-[10px] font-bold uppercase text-emerald-700">Obras no Prazo</div>
          <div className="text-base font-black text-emerald-800">{stats.onTime}</div>
        </div>
        <div className={`border rounded-lg p-2.5 ${stats.overdue > 0 ? 'bg-rose-50 border-rose-200' : 'bg-white border-slate-200'}`}>
          <div className={`text-[10px] font-bold uppercase ${stats.overdue > 0 ? 'text-rose-700' : 'text-slate-500'}`}>Obras em Atraso</div>
          <div className={`text-base font-black ${stats.overdue > 0 ? 'text-rose-700' : 'text-slate-800'}`}>{stats.overdue}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-2.5">
          <div className="text-[10px] font-bold uppercase text-slate-500">Média % Prazo</div>
          <div className="text-base font-black text-[#0050A5]">{stats.avgPct}%</div>
        </div>
      </div>

      {/* Lista Consolidada por Obra com Drill-Down por Etapa */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-sm">
        <div className="px-3 py-2 bg-[#041028] text-white flex items-center justify-between">
          <h3 className="text-xs font-black flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#00A2C9]" />
            Gestão de Prazos por Obra (Clique para Drill-Down por Etapa)
          </h3>
        </div>
        <div className="divide-y divide-slate-100">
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
                  className="w-full px-3 py-2.5 hover:bg-sky-50/40 transition text-left flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 min-w-[200px] flex-1">
                    {isOpen ? (
                      <ChevronDown className="w-4 h-4 text-[#00A2C9] shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-black text-slate-900 truncate">{project.nickname}</span>
                        {m.isOverdue && (
                          <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 shrink-0">
                            Atraso {m.daysOverdue}d
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-500 truncate">
                        {project.client || 'Sem cliente'} • Etapa: <strong className="text-[#0050A5]">{project.stage}</strong>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-[11px]">
                    <div className="text-right">
                      <div className="text-[9px] font-bold text-slate-400">Início → Fim</div>
                      <div className="font-bold text-slate-700">{formatDateBR(project.startDate)} → {formatDateBR(project.dueDate)}</div>
                    </div>
                    <div className="text-right min-w-[75px]">
                      <div className="text-[9px] font-bold text-slate-400">Decorr. / Rest.</div>
                      <div className={`font-black ${m.isOverdue ? 'text-rose-700' : 'text-slate-800'}`}>
                        {m.isOverdue ? `+${m.daysOverdue}d atraso` : `${m.daysElapsed}d / ${daysRemaining}d`}
                      </div>
                    </div>
                    <div className="w-24">
                      <div className="flex justify-between text-[9px] font-bold mb-0.5">
                        <span className="text-slate-500">Prazo</span>
                        <span className={m.isOverdue ? 'text-rose-700' : 'text-[#0050A5]'}>{m.pctSchedule}%</span>
                      </div>
                      <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                        <div className={`h-full ${m.isOverdue ? 'bg-rose-600' : 'bg-[#00A2C9]'}`} style={{ width: `${m.pctSchedule}%` }} />
                      </div>
                    </div>
                    <div className="text-right min-w-[55px]">
                      <div className="text-[9px] font-bold text-slate-400">Checklist</div>
                      <div className="font-black text-emerald-700">{m.checklistDone}/{m.checklistTotal}</div>
                    </div>
                  </div>
                </button>

                {/* Drill-Down por Etapa */}
                {isOpen && (
                  <div className="bg-slate-50/80 px-3 pb-3 pt-2 border-t border-slate-100 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black text-slate-700">
                        Detalhamento por Etapa — {project.nickname}
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenProjectTab(project.id, 'onepage')}
                        className="text-[11px] font-black px-2.5 py-1 rounded bg-[#0050A5] hover:bg-[#003f82] text-white flex items-center gap-1"
                      >
                        Abrir Obra <ExternalLink className="w-3 h-3" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-2">
                      {/* 1. Etapas / Grupos de Mão de Obra */}
                      <div className="bg-white border border-slate-200 rounded-lg p-2.5 space-y-1.5">
                        <div className="text-[10px] font-black uppercase text-slate-500 border-b border-slate-100 pb-1">
                          Etapas / Grupos de Mão de Obra ({groups.length})
                        </div>
                        <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                          {groups.map((g) => {
                            const b = calcContractorBudget(project, g);
                            const st = project.laborDates?.[g]?.start || '';
                            const en = project.laborDates?.[g]?.end || '';
                            const dur =
                              st && en
                                ? Math.max(0, Math.round((new Date(`${en}T00:00:00`) - new Date(`${st}T00:00:00`)) / 86400000))
                                : null;
                            return (
                              <div key={g} className="text-[11px] border-b border-slate-100 pb-1 last:border-0">
                                <div className="flex justify-between font-bold text-slate-800">
                                  <span className="truncate">{g}</span>
                                  <span className="text-emerald-700 shrink-0">{Math.round(b.pct)}%</span>
                                </div>
                                <div className="text-[10px] text-slate-500 flex justify-between">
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

                      {/* 2. Etapas de Checklist */}
                      <div className="bg-white border border-slate-200 rounded-lg p-2.5 space-y-1.5">
                        <div className="text-[10px] font-black uppercase text-slate-500 border-b border-slate-100 pb-1">
                          Etapas de Checklist ({m.pctChecklist}% concluído)
                        </div>
                        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                          {Object.entries(checklistByStage).map(([stageName, items]) => {
                            const doneCount = items.filter((i) => i.done).length;
                            const pctStage = Math.round((doneCount / items.length) * 100);
                            return (
                              <div key={stageName} className="space-y-1">
                                <div className="flex justify-between text-[11px] font-black text-slate-800">
                                  <span>{stageName}</span>
                                  <span className="text-[#0050A5]">{doneCount}/{items.length} ({pctStage}%)</span>
                                </div>
                                {items.map((it) => (
                                  <div key={it.id} className="text-[10px] text-slate-600 flex justify-between gap-1 pl-2">
                                    <span className={it.done ? 'line-through text-slate-400 truncate' : 'truncate'}>
                                      {it.done ? '✓ ' : '○ '}{it.text}
                                    </span>
                                    <span className="text-slate-400 shrink-0">
                                      {it.checker ? `${it.checker} ` : ''}{it.date ? formatDateBR(it.date) : ''}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* 3. Histórico de Andamento por Data */}
                      <div className="bg-white border border-slate-200 rounded-lg p-2.5 space-y-1.5">
                        <div className="text-[10px] font-black uppercase text-slate-500 border-b border-slate-100 pb-1">
                          Histórico de Andamento por Data ({history.length})
                        </div>
                        <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                          {history.length === 0 ? (
                            <div className="text-[11px] text-slate-400 py-3 text-center">
                              Nenhum registro de andamento por data lançado na aba 1 Página.
                            </div>
                          ) : (
                            history.map((h) => (
                              <div key={h.id} className="text-[11px] border-b border-slate-100 pb-1 last:border-0">
                                <div className="flex justify-between items-center">
                                  <span className="font-black text-[#0050A5]">{h.stage}</span>
                                  <span className="text-[10px] font-bold text-slate-500">{formatDateBR(h.date)}</span>
                                </div>
                                {h.description && <div className="text-[10px] text-slate-600">{h.description}</div>}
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
      </div>
    </div>
  );
}

// ============================================================================
// VISÃO GERAL: PAINEL GERAL (KPIs, GRÁFICOS E CARDS DE OBRA)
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

  // Dados para Gráfico Mensal (Faturamento x Despesas) — Escala fixa de 12 meses móveis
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
      if (map[ym]) {
        map[ym][field] += Number(amount) || 0;
      }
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

  // Escala % dinâmica para o Comparativo Financeiro por Obra (mínimo 100%)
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
    <div className="space-y-3">
      {/* 9 Indicadores Clicáveis na Visão Geral */}
      <KpiStrip metrics={portfolio} onOpenDrillDown={onOpenDrillDown} isOverview />

      {/* Faixa de Gráficos: Mensal (12 meses móveis) + Comparativo Financeiro por Obra (%) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
        {/* Gráfico 1: Barras Mensal — 12 Meses Móveis */}
        <div className="bg-white border border-slate-200 rounded-lg p-3 shadow-sm">
          <div className="flex items-center justify-between gap-2 mb-2">
            <h3 className="text-xs font-black text-slate-900 flex items-center gap-1.5">
              <BarChart3 className="w-3.5 h-3.5 text-[#00A2C9]" />
              Mensal: Faturamento × Despesas
            </h3>
            <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
              12 meses móveis
            </span>
          </div>

          <div className="h-36 flex items-end justify-between gap-1 pt-4 px-0.5 overflow-x-auto">
            {monthlyData.list.map((d) => {
              const revH = d.revenue > 0 ? Math.max(4, (d.revenue / monthlyData.maxVal) * 100) : 0;
              const expH = d.expense > 0 ? Math.max(4, (d.expense / monthlyData.maxVal) * 100) : 0;
              const [y, m] = d.ym.split('-');
              return (
                <div key={d.ym} className="flex-1 min-w-[26px] flex flex-col items-center h-full justify-end">
                  <div className="w-full flex items-end justify-center gap-0.5 h-24">
                    <div
                      className="w-2.5 sm:w-3 bg-[#00A2C9] rounded-t transition-all"
                      style={{ height: `${revH}%` }}
                      title={`${m}/${y} • Faturamento: ${formatBRL(d.revenue)}`}
                    />
                    <div
                      className="w-2.5 sm:w-3 bg-rose-500 rounded-t transition-all"
                      style={{ height: `${expH}%` }}
                      title={`${m}/${y} • Despesas: ${formatBRL(d.expense)}`}
                    />
                  </div>
                  <div className="text-[9px] font-bold text-slate-600 mt-1 whitespace-nowrap">{`${m}/${y.slice(2)}`}</div>
                </div>
              );
            })}
          </div>
          <div className="flex items-center justify-center gap-4 mt-2 pt-1.5 border-t border-slate-100 text-[10px] font-bold text-slate-600">
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs bg-[#00A2C9]" /> Faturamento (Recebimentos)</span>
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs bg-rose-500" /> Despesas Realizadas</span>
          </div>
        </div>

        {/* Gráfico 2: Comparativo Financeiro por Obra (Escala %) */}
        <div className="bg-white border border-slate-200 rounded-lg p-3 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-black text-slate-900 flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-[#0050A5]" />
              Comparativo Financeiro por Obra (%)
            </h3>
            <div className="flex items-center gap-2 text-[9px] font-bold text-slate-500">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-xs bg-[#0050A5]" /> Venda (100%)</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-xs bg-emerald-500" /> Recebido %</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-xs bg-rose-500" /> Custos %</span>
            </div>
          </div>
          <div className="space-y-2.5 max-h-40 overflow-y-auto pr-1">
            {projects.map((p) => {
              const m = calcProjectMetrics(p);
              const salePct = m.grossSale > 0 ? 100 : 0;
              const recPct = m.grossSale > 0 ? (m.received / m.grossSale) * 100 : 0;
              const costPct = m.grossSale > 0 ? (m.actualCosts / m.grossSale) * 100 : 0;
              return (
                <div key={p.id} className="space-y-0.5">
                  <div className="flex justify-between text-[10px] font-bold text-slate-700 gap-2">
                    <span className="truncate">{p.nickname}</span>
                    <span className="text-slate-500 shrink-0">
                      Rec <strong className="text-emerald-700">{recPct.toFixed(0)}%</strong> • Cust <strong className="text-rose-700">{costPct.toFixed(0)}%</strong>
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    <div
                      className="h-1.5 bg-slate-100 rounded-full overflow-hidden"
                      title={`Venda Bruta: ${formatBRL(m.grossSale)} (100%)`}
                    >
                      <div className="h-full bg-[#0050A5]" style={{ width: `${(salePct / maxCompPct) * 100}%` }} />
                    </div>
                    <div
                      className="h-1.5 bg-slate-100 rounded-full overflow-hidden"
                      title={`Recebido: ${formatBRL(m.received)} (${recPct.toFixed(1)}%)`}
                    >
                      <div className="h-full bg-emerald-500" style={{ width: `${(recPct / maxCompPct) * 100}%` }} />
                    </div>
                    <div
                      className="h-1.5 bg-slate-100 rounded-full overflow-hidden"
                      title={`Custos Atuais: ${formatBRL(m.actualCosts)} (${costPct.toFixed(1)}%)`}
                    >
                      <div className="h-full bg-rose-500" style={{ width: `${(costPct / maxCompPct) * 100}%` }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex justify-between text-[9px] font-bold text-slate-400 mt-2 pt-1 border-t border-slate-100">
            <span>0%</span>
            <span>{Math.round(maxCompPct / 2)}%</span>
            <span>{maxCompPct}%</span>
          </div>
        </div>
      </div>

      {/* Cards de Resumo das Obras */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
        {projects.map((p) => {
          const m = calcProjectMetrics(p);
          return (
            <div
              key={p.id}
              className="bg-white border border-slate-200 hover:border-[#00A2C9] rounded-xl p-3 shadow-sm transition flex flex-col justify-between gap-2.5"
            >
              {/* Cabeçalho do Card */}
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onSelectProject(p.id)}
                  className="text-left min-w-0 flex-1 group"
                >
                  <div className="flex items-center gap-1.5">
                    <h4 className="text-sm font-black text-[#041028] group-hover:text-[#0050A5] truncate">
                      {p.nickname}
                    </h4>
                    {m.isOverdue && (
                      <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 shrink-0">
                        Atraso {m.daysOverdue}d
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">
                    {p.client || 'Cliente não informado'} • {p.neighborhood || p.address || 'Sem local'}
                  </div>
                  <span className="inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-50 text-[#0050A5] border border-sky-200">
                    {p.stage}
                  </span>
                </button>
                <div className="text-right shrink-0">
                  <div className="text-[9px] font-bold uppercase text-slate-400">Venda Bruta</div>
                  <div className="text-xs font-black text-[#041028]">{formatBRL(m.grossSale)}</div>
                </div>
              </div>

              {/* 3 Gráficos Circulares */}
              <div className="grid grid-cols-3 gap-1 bg-slate-50/80 rounded-lg py-2 px-1 border border-slate-100">
                <MiniRing pct={m.pctReceived} color="#10b981" label="Recebido" sublabel={formatCompactBRL(m.received)} />
                <MiniRing pct={m.pctActualCosts} color="#f43f5e" label="Custos Atuais" sublabel={formatCompactBRL(m.actualCosts)} />
                <MiniRing pct={m.pctSchedule} color={m.isOverdue ? '#e11d48' : '#00A2C9'} label="Prazo" sublabel={formatDateBR(p.dueDate)} />
              </div>

              {/* Previsão de Gastos (Material, MDO e Total) */}
              <div className="bg-amber-50/70 border border-amber-200/80 rounded-lg p-2 space-y-1">
                <div className="text-[9px] font-black uppercase tracking-wider text-amber-800">
                  Previsão de Gastos Restantes
                </div>
                <div className="grid grid-cols-3 gap-1 text-center">
                  <div className="bg-white/80 rounded px-1 py-1 border border-amber-100">
                    <div className="text-[8px] font-bold text-slate-500">Material/Equip</div>
                    <div className="text-[11px] font-black text-amber-800">{formatCompactBRL(m.materialEquipForecast)}</div>
                  </div>
                  <div className="bg-white/80 rounded px-1 py-1 border border-amber-100">
                    <div className="text-[8px] font-bold text-slate-500">Saldo MDO</div>
                    <div className="text-[11px] font-black text-amber-800">{formatCompactBRL(m.laborForecast)}</div>
                  </div>
                  <div className="bg-amber-100/80 rounded px-1 py-1 border border-amber-300">
                    <div className="text-[8px] font-black text-amber-900">Total Previsto</div>
                    <div className="text-[11px] font-black text-amber-950">{formatCompactBRL(m.forecastCosts)}</div>
                  </div>
                </div>
              </div>

              {/* Rodapé do Card */}
              <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onRequestDeleteProject(p)}
                  className="text-[11px] font-bold text-rose-600 hover:text-rose-800 hover:bg-rose-50 px-2 py-1 rounded flex items-center gap-1 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Excluir Obra
                </button>
                <button
                  type="button"
                  onClick={() => onSelectProject(p.id)}
                  className="text-[11px] font-black text-white bg-[#0050A5] hover:bg-[#003f82] px-3 py-1 rounded-lg flex items-center gap-1 transition"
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
function TabOnePage({ project, updateProject, onNavigateTab, onOpenDrillDown }) {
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
    <div className="space-y-2.5">
      {/* Mesmos 9 indicadores da Visão Geral com Drill-Down */}
      <KpiStrip metrics={m} onOpenDrillDown={onOpenDrillDown} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-2.5">
        {/* Coluna 1: Andamento da Obra (Ultra-Compacto) e Checklists */}
        <div className="bg-white border border-slate-200 rounded-lg p-2.5 space-y-2 shadow-sm">
          <div className="flex items-center justify-between gap-1 border-b border-slate-100 pb-1">
            <span className="text-xs font-black text-slate-900">Andamento da Obra</span>
            <div className="flex items-center gap-1.5">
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
              <button type="button" onClick={() => onNavigateTab('cadastro')} className="text-[10px] font-bold text-[#0050A5] hover:underline">
                Cadastro →
              </button>
            </div>
          </div>

          {/* Etapa Atual em 1 linha compacta */}
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-bold text-slate-500 shrink-0">Etapa:</span>
            <select
              value={project.stage}
              onChange={(e) => updateProject({ stage: e.target.value })}
              className="flex-1 min-w-0 text-[11px] font-bold border border-slate-200 rounded px-2 py-1 bg-sky-50/60 text-[#0050A5]"
            >
              {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          {/* Formulário rápido expansível */}
          {showAddLog && (
            <form onSubmit={handleAddLog} className="bg-sky-50/50 border border-sky-200 rounded p-1.5 space-y-1">
              <div className="grid grid-cols-2 gap-1">
                <input
                  type="date"
                  value={newLogDate}
                  onChange={(e) => setNewLogDate(e.target.value)}
                  className="text-[10px] border border-slate-200 rounded px-1.5 py-0.5 bg-white"
                  required
                />
                <select
                  value={newLogStage}
                  onChange={(e) => setNewLogStage(e.target.value)}
                  className="text-[10px] font-bold border border-slate-200 rounded px-1 py-0.5 bg-white"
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
                  className="flex-1 text-[10px] border border-slate-200 rounded px-1.5 py-0.5 bg-white"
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

          {/* Lista ultra-compacta de histórico (1 linha por registro, clique para editar) */}
          <div className="divide-y divide-slate-100 border border-slate-100 rounded max-h-40 overflow-y-auto">
            {history.length === 0 ? (
              <div className="text-[10px] text-slate-400 text-center py-2">
                Nenhum registro lançado. Clique em <strong>+ Atualizar</strong>.
              </div>
            ) : (
              history.map((item) => {
                const isEditing = editingLogId === item.id;
                if (isEditing) {
                  return (
                    <div key={item.id} className="p-1.5 bg-sky-50/40 space-y-1">
                      <div className="flex items-center gap-1">
                        <input
                          type="date"
                          value={item.date || ''}
                          onChange={(e) => handleUpdateLog(item.id, 'date', e.target.value)}
                          className="text-[10px] font-bold border border-slate-200 rounded px-1 py-0.5 bg-white"
                        />
                        <select
                          value={item.stage || STAGES[0]}
                          onChange={(e) => handleUpdateLog(item.id, 'stage', e.target.value)}
                          className="flex-1 min-w-0 text-[10px] font-bold text-[#0050A5] border border-slate-200 rounded px-1 py-0.5 bg-white"
                        >
                          {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                        <button
                          type="button"
                          onClick={() => setEditingLogId(null)}
                          className="text-emerald-600 hover:bg-emerald-50 p-0.5 rounded shrink-0"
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
                        className="w-full text-[10px] text-slate-700 border border-slate-200 rounded px-1.5 py-0.5 bg-white"
                      />
                    </div>
                  );
                }
                return (
                  <div
                    key={item.id}
                    className="px-1.5 py-1 hover:bg-slate-50 flex items-center justify-between gap-1.5 text-[10px] group"
                  >
                    <button
                      type="button"
                      onClick={() => setEditingLogId(item.id)}
                      className="flex-1 min-w-0 text-left flex items-center gap-1.5 truncate"
                      title="Clique para editar"
                    >
                      <span className="font-bold text-slate-400 shrink-0">{formatDateBR(item.date).slice(0, 5)}</span>
                      <span className="font-black text-[#0050A5] shrink-0 max-w-[115px] truncate">{item.stage}</span>
                      {item.description && (
                        <span className="text-slate-600 truncate">— {item.description}</span>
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

          <div className="bg-slate-50 rounded p-1.5 border border-slate-100 space-y-1">
            <div className="flex justify-between text-[10px] font-bold">
              <span className="text-slate-600">Checklists ({m.checklistDone}/{m.checklistTotal})</span>
              <button type="button" onClick={() => onNavigateTab('checklist')} className="text-[#0050A5] hover:underline">
                {m.pctChecklist}% →
              </button>
            </div>
            <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
              <div className="h-full bg-[#00A2C9]" style={{ width: `${m.pctChecklist}%` }} />
            </div>
          </div>
        </div>

        {/* Coluna 2: Mão de Obra por Grupo */}
        <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
            <span className="text-xs font-black text-slate-900">Mão de Obra ({groups.length} grupos)</span>
            <button type="button" onClick={() => onNavigateTab('mdo')} className="text-[10px] font-bold text-[#0050A5] hover:underline">
              Gerenciar →
            </button>
          </div>
          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
            {groups.map((g) => {
              const b = calcContractorBudget(project, g);
              const cname = project.laborContractors?.[g];
              return (
                <div key={g} className="text-[11px] space-y-0.5">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-800 truncate">
                      {g}{cname ? ` • ${cname}` : ''}
                    </span>
                    <span className="text-[10px] font-bold text-slate-500 shrink-0">
                      {formatCompactBRL(b.paid)} / {formatCompactBRL(b.totalBudget)}
                    </span>
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500" style={{ width: `${b.pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Coluna 3: Previsões, Materiais e Recebimentos */}
        <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
            <span className="text-xs font-black text-slate-900">Previsão & Suprimentos</span>
            <button type="button" onClick={() => onNavigateTab('materiais')} className="text-[10px] font-bold text-[#0050A5] hover:underline">
              Materiais →
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1.5 text-center bg-amber-50 border border-amber-200 rounded-lg p-2">
            <div>
              <div className="text-[9px] font-bold text-slate-500">Prev. Material</div>
              <div className="text-xs font-black text-amber-800">{formatCompactBRL(m.materialEquipForecast)}</div>
            </div>
            <div>
              <div className="text-[9px] font-bold text-slate-500">Prev. MDO</div>
              <div className="text-xs font-black text-amber-800">{formatCompactBRL(m.laborForecast)}</div>
            </div>
            <div>
              <div className="text-[9px] font-black text-amber-900">Prev. Total</div>
              <div className="text-xs font-black text-amber-950">{formatCompactBRL(m.forecastCosts)}</div>
            </div>
          </div>
          <div className="space-y-1 text-[11px]">
            <div className="font-bold text-slate-500 text-[10px] uppercase">Itens A Comprar</div>
            {[...(project.materials || []), ...(project.equipment || [])]
              .filter((i) => i.status === 'A Comprar')
              .slice(0, 4)
              .map((i) => (
                <div key={i.id} className="flex justify-between items-center py-0.5 border-b border-slate-100">
                  <span className="truncate text-slate-700 pr-2">{i.item}</span>
                  <span className="font-black text-amber-700 shrink-0">{formatCompactBRL(i.total)}</span>
                </div>
              ))}
          </div>
        </div>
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
    <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2.5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
        <h3 className="text-xs font-black text-slate-900 flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-[#00A2C9]" />
          Prazo Acordado
        </h3>
        <div className="inline-flex rounded-lg border border-slate-200 overflow-hidden bg-slate-50 text-[10px] font-black">
          <button
            type="button"
            onClick={() => handleTypeChange('corridos')}
            className={`px-2 py-0.5 transition ${
              deadlineType === 'corridos' ? 'bg-[#0050A5] text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Dias Corridos
          </button>
          <button
            type="button"
            onClick={() => handleTypeChange('uteis')}
            className={`px-2 py-0.5 transition ${
              deadlineType === 'uteis' ? 'bg-[#0050A5] text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Dias Úteis
          </button>
        </div>
      </div>

      <div className={`grid gap-2 ${compact ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-4'}`}>
        <div>
          <label className="text-[10px] font-bold text-slate-500">Data de Início</label>
          <input
            type="date"
            value={project.startDate || ''}
            onChange={(e) => handleStartChange(e.target.value)}
            className="w-full text-xs border border-slate-200 rounded px-2 py-1.5"
          />
        </div>
        <div>
          <label className="text-[10px] font-bold text-slate-500">
            Prazo ({deadlineType === 'uteis' ? 'Dias Úteis' : 'Dias Corridos'})
          </label>
          <input
            type="number"
            min="0"
            placeholder="Ex: 60"
            value={deadlineDays}
            onChange={(e) => handleDaysChange(e.target.value)}
            className="w-full text-xs font-black border border-slate-200 rounded px-2 py-1.5"
          />
        </div>
        <div>
          <label className="text-[10px] font-bold text-slate-500">Data Prevista de Término</label>
          <input
            type="date"
            value={project.dueDate || ''}
            onChange={(e) => updateProject({ dueDate: e.target.value })}
            className="w-full text-xs font-bold text-[#0050A5] border border-slate-200 rounded px-2 py-1.5 bg-sky-50/40"
          />
        </div>
        <div className="bg-sky-50/70 border border-sky-200 rounded-lg px-2.5 py-1.5 flex flex-col justify-center">
          <div className="text-[9px] font-bold uppercase text-slate-500">Dias até a data atual</div>
          <div className="text-xs font-black text-[#0050A5]">
            {deadlineType === 'uteis' ? `${elapsedBusiness} dias úteis` : `${elapsedCalendar} dias corridos`}
          </div>
          <div className="text-[9px] font-semibold text-slate-500">
            {deadlineType === 'uteis' ? `${elapsedCalendar} corridos` : `${elapsedBusiness} úteis`} até hoje ({formatDateBR(today)})
          </div>
        </div>
      </div>

      <div className="bg-slate-50 border border-slate-200 rounded-lg p-2 space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold">
          <span className="text-slate-600">
            Prazo Total: <strong className="text-slate-900">{m.daysTotal} corridos</strong> ({totalBusiness} úteis)
          </span>
          <span className="text-[#0050A5]">
            Progresso: {m.pctSchedule}%
          </span>
        </div>
        <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
          <div
            className={`h-full ${m.isOverdue ? 'bg-rose-600' : 'bg-[#00A2C9]'}`}
            style={{ width: `${m.pctSchedule}%` }}
          />
        </div>
        {m.isOverdue && (
          <div className="text-[11px] font-black text-rose-700 flex items-center gap-1 pt-0.5">
            <AlertTriangle className="w-3.5 h-3.5" /> Obra com {m.daysOverdue} dias de atraso!
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// ABA 2: DADOS CADASTRAIS (DADOS ACORDADOS NA VENDA + PRAZO ACORDADO)
// ============================================================================
function TabDadosCadastrais({ project, updateProject }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-2.5">
      {/* Dados Acordados na Venda */}
      <div className="lg:col-span-2 bg-white border border-slate-200 rounded-lg p-3 space-y-2.5 shadow-sm">
        <h3 className="text-xs font-black text-slate-900 border-b border-slate-100 pb-1.5">
          Dados Acordados na Venda
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <label className="text-[10px] font-bold text-slate-500">Apelido da Obra</label>
            <input
              type="text"
              value={project.nickname || ''}
              onChange={(e) => updateProject({ nickname: e.target.value })}
              className="w-full text-xs border border-slate-200 rounded px-2 py-1.5 font-bold"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-500">Nome do Cliente</label>
            <input
              type="text"
              value={project.client || ''}
              onChange={(e) => updateProject({ client: e.target.value })}
              className="w-full text-xs border border-slate-200 rounded px-2 py-1.5"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-500">Endereço</label>
            <input
              type="text"
              value={project.address || ''}
              onChange={(e) => updateProject({ address: e.target.value })}
              className="w-full text-xs border border-slate-200 rounded px-2 py-1.5"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-500">Bairro / Condomínio</label>
            <input
              type="text"
              value={project.neighborhood || ''}
              onChange={(e) => updateProject({ neighborhood: e.target.value })}
              className="w-full text-xs border border-slate-200 rounded px-2 py-1.5"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-500">Tipo de Piscina / Estrutura</label>
            <input
              type="text"
              value={project.poolType || ''}
              onChange={(e) => updateProject({ poolType: e.target.value })}
              className="w-full text-xs border border-slate-200 rounded px-2 py-1.5"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-500">Dimensões / Especificação</label>
            <input
              type="text"
              value={project.dimensions || ''}
              onChange={(e) => updateProject({ dimensions: e.target.value })}
              className="w-full text-xs border border-slate-200 rounded px-2 py-1.5"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-500">Canal Comercial</label>
            <input
              type="text"
              value={project.channel || ''}
              onChange={(e) => updateProject({ channel: e.target.value })}
              className="w-full text-xs border border-slate-200 rounded px-2 py-1.5"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-500">Engenheiro / Responsável</label>
            <input
              type="text"
              value={project.manager || ''}
              onChange={(e) => updateProject({ manager: e.target.value })}
              className="w-full text-xs border border-slate-200 rounded px-2 py-1.5"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-[10px] font-bold text-slate-500">Observações Gerais Acordadas</label>
            <textarea
              rows={2}
              value={project.notes || ''}
              onChange={(e) => updateProject({ notes: e.target.value })}
              className="w-full text-xs border border-slate-200 rounded px-2 py-1.5"
            />
          </div>
        </div>
      </div>

      {/* Prazo Acordado */}
      <PrazoAcordadoCard project={project} updateProject={updateProject} compact />
    </div>
  );
}

// ============================================================================
// ABA 3: VENDAS (VALORES, PRAZO ACORDADO, ADITIVOS, RECEBIMENTOS E ANEXOS)
// ============================================================================
function TabVenda({ project, updateProject }) {
  const m = calcProjectMetrics(project);

  // Aditivos da Venda
  const [addDate, setAddDate] = useState(todayISO());
  const [addType, setAddType] = useState('aditivo');
  const [addAmount, setAddAmount] = useState('');
  const [addRef, setAddRef] = useState('');

  // Recebimentos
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

  const handleFileAttach = (field, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    updateProject({
      attachments: { ...(project.attachments || {}), [field]: file.name }
    });
  };

  return (
    <div className="space-y-3">
      {/* Bloco 1: Valores da Venda & Impostos */}
      <div className="bg-white border border-slate-200 rounded-lg p-3 shadow-sm">
        <h3 className="text-xs font-black text-slate-900 border-b border-slate-100 pb-1.5 mb-2">
          Valores da Venda & Impostos
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          <div>
            <label className="text-[10px] font-bold text-slate-500">Valor Contrato Base (R$)</label>
            <input
              type="number"
              step="0.01"
              value={project.saleValue || 0}
              onChange={(e) => updateProject({ saleValue: parseFloat(e.target.value) || 0 })}
              className="w-full text-xs font-black border border-slate-200 rounded px-2 py-1.5"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-500">Alíquota Imposto (%)</label>
            <input
              type="number"
              step="0.1"
              value={project.taxRate || 0}
              onChange={(e) => updateProject({ taxRate: parseFloat(e.target.value) || 0 })}
              className="w-full text-xs font-bold border border-slate-200 rounded px-2 py-1.5"
            />
          </div>
          <div className="bg-sky-50 border border-sky-200 rounded p-2">
            <div className="text-[9px] font-bold text-slate-500">Venda Bruta (c/ Adit.)</div>
            <div className="text-xs font-black text-[#0050A5]">{formatBRL(m.grossSale)}</div>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded p-2">
            <div className="text-[9px] font-bold text-slate-500">Imposto Estimado</div>
            <div className="text-xs font-black text-rose-700">{formatBRL(m.estimatedTax)}</div>
          </div>
          <div className="bg-emerald-50 border border-emerald-200 rounded p-2">
            <div className="text-[9px] font-bold text-slate-500">Venda Líquida</div>
            <div className="text-xs font-black text-emerald-700">{formatBRL(m.netSale)}</div>
          </div>
        </div>
      </div>

      {/* Bloco 1.5: Prazo Acordado (Dias Úteis / Corridos + Dias até a data atual) */}
      <PrazoAcordadoCard project={project} updateProject={updateProject} />

      {/* Bloco 2: Aditivos/Deduções e Recebimentos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
        {/* Aditivos & Deduções */}
        <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2 shadow-sm">
          <h3 className="text-xs font-black text-slate-900">Aditivos & Deduções da Venda</h3>
          <form onSubmit={handleAddSaleAdditive} className="grid grid-cols-12 gap-1.5">
            <input
              type="date"
              value={addDate}
              onChange={(e) => setAddDate(e.target.value)}
              className="col-span-4 text-xs border border-slate-200 rounded px-1.5 py-1"
            />
            <select
              value={addType}
              onChange={(e) => setAddType(e.target.value)}
              className="col-span-4 text-xs border border-slate-200 rounded px-1.5 py-1 bg-white font-bold"
            >
              <option value="aditivo">+ Aditivo</option>
              <option value="deducao">- Dedução</option>
            </select>
            <input
              type="number"
              step="0.01"
              placeholder="Valor R$"
              value={addAmount}
              onChange={(e) => setAddAmount(e.target.value)}
              className="col-span-4 text-xs border border-slate-200 rounded px-1.5 py-1 font-bold"
              required
            />
            <input
              type="text"
              placeholder="Referência / Descrição do aditivo..."
              value={addRef}
              onChange={(e) => setAddRef(e.target.value)}
              className="col-span-9 text-xs border border-slate-200 rounded px-2 py-1"
            />
            <button type="submit" className="col-span-3 bg-[#0050A5] text-white rounded text-xs font-black py-1">
              Incluir
            </button>
          </form>

          <div className="divide-y divide-slate-100 max-h-40 overflow-y-auto">
            {(project.saleAdditives || []).map((a) => (
              <div key={a.id} className="py-1.5 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <span className="text-[10px] text-slate-400 mr-1.5">{formatDateBR(a.date)}</span>
                  <span className="font-bold text-slate-800">{a.reference}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`font-black ${a.type === 'deducao' ? 'text-rose-600' : 'text-emerald-700'}`}>
                    {a.type === 'deducao' ? '-' : '+'} {formatBRL(a.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateProject({ saleAdditives: (project.saleAdditives || []).filter((x) => x.id !== a.id) })}
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recebimentos do Cliente */}
        <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-black text-slate-900">Recebimentos do Cliente</h3>
            <span className="text-[10px] font-black text-emerald-700">
              Recebido: {formatBRL(m.received)} ({m.pctReceived.toFixed(0)}%)
            </span>
          </div>
          <form onSubmit={handleAddReceipt} className="grid grid-cols-12 gap-1.5">
            <input
              type="date"
              value={recDate}
              onChange={(e) => setRecDate(e.target.value)}
              className="col-span-4 text-xs border border-slate-200 rounded px-1.5 py-1"
            />
            <input
              type="text"
              placeholder="Parcela / Descrição"
              value={recDesc}
              onChange={(e) => setRecDesc(e.target.value)}
              className="col-span-5 text-xs border border-slate-200 rounded px-2 py-1"
            />
            <input
              type="number"
              step="0.01"
              placeholder="Valor R$"
              value={recAmount}
              onChange={(e) => setRecAmount(e.target.value)}
              className="col-span-3 text-xs border border-slate-200 rounded px-1.5 py-1 font-bold"
              required
            />
            <button type="submit" className="col-span-12 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-black py-1">
              + Lançar Recebimento
            </button>
          </form>

          <div className="divide-y divide-slate-100 max-h-40 overflow-y-auto">
            {(project.receipts || []).map((r) => (
              <div key={r.id} className="py-1.5 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <span className="text-[10px] text-slate-400 mr-1.5">{formatDateBR(r.date)}</span>
                  <span className="font-bold text-slate-800">{r.description}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-black text-emerald-700">{formatBRL(r.amount)}</span>
                  <button
                    type="button"
                    onClick={() => updateProject({ receipts: (project.receipts || []).filter((x) => x.id !== r.id) })}
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bloco Final: Anexos Acordados (Contrato, Orçamento e Projetos) */}
      <div className="bg-white border border-slate-200 rounded-lg p-3 shadow-sm">
        <h3 className="text-xs font-black text-slate-900 border-b border-slate-100 pb-1.5 mb-2 flex items-center gap-1.5">
          <Paperclip className="w-3.5 h-3.5 text-[#00A2C9]" />
          Anexos Acordados (Contrato, Orçamento e Projetos)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          {[
            { key: 'contract', label: 'Contrato Assinado' },
            { key: 'budget', label: 'Orçamento Aprovado' },
            { key: 'projects', label: 'Projetos (Estrutural / Hidráulico)' }
          ].map((doc) => (
            <div key={doc.key} className="border border-slate-200 rounded-lg p-2 bg-slate-50/70 space-y-1.5">
              <div className="text-[10px] font-black text-slate-700">{doc.label}</div>
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-semibold text-[#0050A5] truncate">
                  {project.attachments?.[doc.key] || 'Nenhum arquivo anexado'}
                </span>
                {project.attachments?.[doc.key] && (
                  <button
                    type="button"
                    onClick={() => updateProject({ attachments: { ...(project.attachments || {}), [doc.key]: '' } })}
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <label className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-600 bg-white border border-slate-200 rounded px-2 py-1 cursor-pointer hover:border-[#00A2C9]">
                <Paperclip className="w-3 h-3" /> Anexar arquivo
                <input type="file" className="hidden" onChange={(e) => handleFileAttach(doc.key, e)} />
              </label>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// ABA 4: MÃO DE OBRA (GRUPOS CONFIGURÁVEIS + EMPREITEIRO + DATA INÍCIO E FIM)
// ============================================================================
function TabMaoDeObra({ project, updateProject, allContractorNames = [], onOpenGestaoMdo }) {
  const laborGroups = getProjectLaborGroups(project);
  const [newGroupName, setNewGroupName] = useState('');
  const [newContractorName, setNewContractorName] = useState('');
  const [newStartDate, setNewStartDate] = useState('');
  const [newEndDate, setNewEndDate] = useState('');
  const [groupError, setGroupError] = useState('');
  const [confirmDeleteGroup, setConfirmDeleteGroup] = useState(null);

  const handleAddGroup = (e) => {
    e.preventDefault();
    const clean = newGroupName.trim();
    if (!clean) return;
    const exists = laborGroups.some((g) => g.toLowerCase() === clean.toLowerCase());
    if (exists) {
      setGroupError('Já existe um grupo com esse nome.');
      return;
    }
    setGroupError('');
    const nextGroups = [...laborGroups, clean];
    updateProject({
      laborGroups: nextGroups,
      laborBudgets: { ...(project.laborBudgets || {}), [clean]: 0 },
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
  };

  const executeDeleteGroup = (groupName) => {
    const nextGroups = laborGroups.filter((g) => g !== groupName);
    const nextBudgets = { ...(project.laborBudgets || {}) };
    delete nextBudgets[groupName];
    const nextContractors = { ...(project.laborContractors || {}) };
    delete nextContractors[groupName];
    const nextDates = { ...(project.laborDates || {}) };
    delete nextDates[groupName];
    const nextPayments = (project.laborPayments || []).filter((p) => p.contractor !== groupName);
    const nextAdditives = (project.laborAdditives || []).filter((a) => a.contractor !== groupName);

    updateProject({
      laborGroups: nextGroups,
      laborBudgets: nextBudgets,
      laborContractors: nextContractors,
      laborDates: nextDates,
      laborPayments: nextPayments,
      laborAdditives: nextAdditives
    });
    setConfirmDeleteGroup(null);
  };

  const updateGroupDate = (groupName, field, value) => {
    const current = project.laborDates?.[groupName] || { start: '', end: '' };
    updateProject({
      laborDates: {
        ...(project.laborDates || {}),
        [groupName]: { ...current, [field]: value }
      }
    });
  };

  return (
    <div className="space-y-3">
      <datalist id="lazertec-empreiteiros-list">
        {allContractorNames.map((n) => (
          <option key={n} value={n} />
        ))}
      </datalist>

      {/* Cabeçalho e Form para Adicionar Grupo Configurável */}
      <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-black text-slate-900">
            Grupos de Mão de Obra ({laborGroups.length})
          </h3>
          <button
            type="button"
            onClick={onOpenGestaoMdo}
            className="text-[11px] font-black px-2.5 py-1 rounded-lg bg-[#0050A5] hover:bg-[#003f82] text-white flex items-center gap-1"
          >
            <Wallet className="w-3.5 h-3.5" /> Lançar Pagamento (Conta-Corrente)
          </button>
        </div>

        <form onSubmit={handleAddGroup} className="grid grid-cols-1 sm:grid-cols-12 gap-1.5">
          <input
            type="text"
            placeholder="Novo grupo (ex: Escavação, Impermeabilização...)"
            value={newGroupName}
            onChange={(e) => {
              setNewGroupName(e.target.value);
              if (groupError) setGroupError('');
            }}
            className="sm:col-span-3 text-xs border border-slate-200 rounded px-2.5 py-1.5"
          />
          <input
            type="text"
            list="lazertec-empreiteiros-list"
            placeholder="Nome do Empreiteiro"
            value={newContractorName}
            onChange={(e) => setNewContractorName(e.target.value)}
            className="sm:col-span-3 text-xs border border-slate-200 rounded px-2.5 py-1.5"
          />
          <div className="sm:col-span-2 flex items-center gap-1 border border-slate-200 rounded px-1.5 py-1 bg-slate-50">
            <span className="text-[9px] font-bold text-slate-500 shrink-0">Início</span>
            <input
              type="date"
              value={newStartDate}
              onChange={(e) => setNewStartDate(e.target.value)}
              className="w-full text-[11px] bg-transparent focus:outline-none"
              title="Data de início do grupo"
            />
          </div>
          <div className="sm:col-span-2 flex items-center gap-1 border border-slate-200 rounded px-1.5 py-1 bg-slate-50">
            <span className="text-[9px] font-bold text-slate-500 shrink-0">Fim</span>
            <input
              type="date"
              value={newEndDate}
              onChange={(e) => setNewEndDate(e.target.value)}
              className="w-full text-[11px] bg-transparent focus:outline-none"
              title="Data de fim do grupo"
            />
          </div>
          <button
            type="submit"
            className="sm:col-span-2 bg-[#00A2C9] hover:bg-[#0089ab] text-white rounded px-3 py-1.5 text-xs font-black flex items-center justify-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Adicionar
          </button>
        </form>
        {groupError && <p className="text-[10px] font-bold text-rose-600">{groupError}</p>}
      </div>

      {/* Grupos Divididos Individualmente */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
        {laborGroups.map((group) => {
          const b = calcContractorBudget(project, group);
          const groupPayments = (project.laborPayments || []).filter((p) => p.contractor === group);
          const contractorName = project.laborContractors?.[group] || '';
          const groupStart = project.laborDates?.[group]?.start || '';
          const groupEnd = project.laborDates?.[group]?.end || '';
          const durationDays =
            groupStart && groupEnd
              ? Math.max(
                  0,
                  Math.round(
                    (new Date(`${groupEnd}T00:00:00`) - new Date(`${groupStart}T00:00:00`)) / 86400000
                  )
                )
              : null;
          const isConfirming = confirmDeleteGroup === group;

          return (
            <div key={group} className="bg-white border border-slate-200 rounded-lg p-3 space-y-2 shadow-sm flex flex-col justify-between">
              <div className="space-y-2">
                {/* Cabeçalho do Grupo */}
                <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2">
                  <div className="min-w-0 flex-1 space-y-1">
                    <h4 className="text-xs font-black text-slate-900 truncate">{group}</h4>
                    <div className="flex items-center gap-1.5">
                      <User className="w-3 h-3 text-[#00A2C9] shrink-0" />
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
                        className="w-full max-w-[220px] text-[11px] font-bold text-[#0050A5] bg-sky-50/70 border border-sky-200 rounded px-1.5 py-0.5 focus:outline-none focus:border-[#00A2C9]"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded px-1.5 py-0.5">
                        <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="text-[9px] font-bold text-slate-500">Início:</span>
                        <input
                          type="date"
                          value={groupStart}
                          onChange={(e) => updateGroupDate(group, 'start', e.target.value)}
                          className="text-[10px] font-semibold text-slate-700 bg-transparent focus:outline-none"
                        />
                      </div>
                      <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded px-1.5 py-0.5">
                        <span className="text-[9px] font-bold text-slate-500">Fim:</span>
                        <input
                          type="date"
                          value={groupEnd}
                          onChange={(e) => updateGroupDate(group, 'end', e.target.value)}
                          className="text-[10px] font-semibold text-slate-700 bg-transparent focus:outline-none"
                        />
                      </div>
                      {durationDays !== null && (
                        <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-sky-50 text-[#0050A5] border border-sky-200">
                          {durationDays}d
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Orçamento Base + Excluir Grupo */}
                  <div className="text-right shrink-0 space-y-1">
                    <div className="flex items-center justify-end gap-1">
                      <span className="text-[9px] font-bold text-slate-400">Orç. R$</span>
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
                        className="w-24 text-right text-xs font-black border border-slate-200 rounded px-1.5 py-0.5"
                      />
                    </div>
                    {!isConfirming ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteGroup(group)}
                        className="text-[10px] font-bold text-slate-400 hover:text-rose-600 inline-flex items-center gap-0.5"
                      >
                        <Trash2 className="w-3 h-3" /> Excluir grupo
                      </button>
                    ) : (
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => executeDeleteGroup(group)}
                          className="text-[10px] font-black px-1.5 py-0.5 rounded bg-rose-600 text-white"
                        >
                          Confirmar
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteGroup(null)}
                          className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-200 text-slate-700"
                        >
                          Cancelar
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Resumo Financeiro do Grupo */}
                <div className="grid grid-cols-4 gap-1 text-center bg-slate-50 rounded p-1.5 border border-slate-100 text-[10px]">
                  <div>
                    <div className="text-slate-400 font-bold">Aditivos</div>
                    <div className="font-black text-[#0050A5]">{formatCompactBRL(b.additives)}</div>
                  </div>
                  <div>
                    <div className="text-slate-400 font-bold">Total</div>
                    <div className="font-black text-slate-900">{formatCompactBRL(b.totalBudget)}</div>
                  </div>
                  <div>
                    <div className="text-slate-400 font-bold">Pago</div>
                    <div className="font-black text-emerald-700">{formatCompactBRL(b.paid)}</div>
                  </div>
                  <div>
                    <div className="text-slate-400 font-bold">Saldo</div>
                    <div className="font-black text-amber-700">{formatCompactBRL(b.balance)}</div>
                  </div>
                </div>

                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500" style={{ width: `${b.pct}%` }} />
                </div>

                {/* Lista de Pagamentos vinculados */}
                {groupPayments.length > 0 && (
                  <div className="divide-y divide-slate-100 max-h-28 overflow-y-auto text-[11px]">
                    {groupPayments.map((lp) => (
                      <div key={lp.id} className="py-1 flex justify-between items-center gap-2">
                        <span className="truncate text-slate-600">
                          <span className="text-slate-400 mr-1">{formatDateBR(lp.date)}</span>
                          {lp.description}
                        </span>
                        <span className="font-black text-emerald-700 shrink-0">{formatBRL(lp.amount)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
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
    <div className="space-y-2.5">
      <div className="grid grid-cols-3 gap-2">
        <div className="bg-white border border-slate-200 rounded-lg p-2">
          <div className="text-[10px] font-bold text-slate-500">Comprado / Entregue</div>
          <div className="text-sm font-black text-[#0050A5]">{formatBRL(totalActual)}</div>
        </div>
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-2">
          <div className="text-[10px] font-bold text-amber-800">Previsão (A Comprar)</div>
          <div className="text-sm font-black text-amber-900">{formatBRL(totalForecast)}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-2">
          <div className="text-[10px] font-bold text-slate-500">Total {title}</div>
          <div className="text-sm font-black text-slate-900">{formatBRL(totalActual + totalForecast)}</div>
        </div>
      </div>

      <form onSubmit={handleAdd} className="bg-white border border-slate-200 rounded-lg p-2.5 grid grid-cols-1 sm:grid-cols-12 gap-1.5 shadow-sm">
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="sm:col-span-2 text-xs border border-slate-200 rounded px-2 py-1.5" />
        <input type="text" placeholder={`Descrição do ${title.toLowerCase()}...`} value={itemName} onChange={(e) => setItemName(e.target.value)} className="sm:col-span-3 text-xs border border-slate-200 rounded px-2 py-1.5" required />
        <input type="text" placeholder="Fornecedor" value={supplier} onChange={(e) => setSupplier(e.target.value)} className="sm:col-span-2 text-xs border border-slate-200 rounded px-2 py-1.5" />
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="sm:col-span-2 text-xs border border-slate-200 rounded px-2 py-1.5 bg-white font-bold">
          {ITEM_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <input type="number" step="0.01" placeholder="Total R$" value={total} onChange={(e) => setTotal(e.target.value)} className="sm:col-span-2 text-xs border border-slate-200 rounded px-2 py-1.5 font-bold" />
        <button type="submit" className="sm:col-span-1 bg-[#0050A5] hover:bg-[#003f82] text-white rounded text-xs font-black py-1.5">
          + Add
        </button>
      </form>

      <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto shadow-sm">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 text-[10px] uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="text-left px-2.5 py-2">Data</th>
              <th className="text-left px-2.5 py-2">Item</th>
              <th className="text-left px-2.5 py-2">Fornecedor</th>
              <th className="text-left px-2.5 py-2">Status</th>
              <th className="text-right px-2.5 py-2">Valor</th>
              <th className="w-8"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.length === 0 ? (
              <tr><td colSpan={6} className="text-center py-6 text-slate-400">Nenhum registro lançado.</td></tr>
            ) : (
              items.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="px-2.5 py-1.5 whitespace-nowrap text-slate-500">{formatDateBR(item.date)}</td>
                  <td className="px-2.5 py-1.5 font-bold text-slate-800">{item.item}</td>
                  <td className="px-2.5 py-1.5 text-slate-600">{item.supplier || '—'}</td>
                  <td className="px-2.5 py-1.5">
                    <select
                      value={item.status}
                      onChange={(e) => updateItemStatus(item.id, e.target.value)}
                      className="text-[11px] font-bold border border-slate-200 rounded px-1.5 py-0.5 bg-white"
                    >
                      {ITEM_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  <td className="px-2.5 py-1.5 text-right font-black text-slate-900 whitespace-nowrap">{formatBRL(item.total)}</td>
                  <td className="px-2 py-1.5 text-center">
                    <button
                      type="button"
                      onClick={() => updateProject({ [field]: items.filter((x) => x.id !== item.id) })}
                      className="text-slate-400 hover:text-rose-600"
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
    <div className="space-y-2.5">
      <form onSubmit={handleAdd} className="bg-white border border-slate-200 rounded-lg p-2.5 flex flex-wrap gap-1.5 shadow-sm">
        <select
          value={newStage}
          onChange={(e) => setNewStage(e.target.value)}
          className="text-xs font-bold border border-slate-200 rounded px-2 py-1.5 bg-white"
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
          className="flex-1 min-w-[200px] text-xs border border-slate-200 rounded px-2.5 py-1.5"
          required
        />
        <button type="submit" className="bg-[#0050A5] hover:bg-[#003f82] text-white rounded px-3 py-1.5 text-xs font-black">
          + Adicionar Atividade
        </button>
      </form>

      <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-100 shadow-sm">
        {list.map((item) => (
          <div key={item.id} className="p-2.5 flex flex-wrap items-center justify-between gap-2 hover:bg-slate-50/70">
            <div className="flex items-center gap-2 min-w-[220px] flex-1">
              <button
                type="button"
                onClick={() => toggleItem(item.id)}
                className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition ${
                  item.done
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'bg-white border-slate-300 hover:border-[#00A2C9]'
                }`}
              >
                {item.done && <Check className="w-3.5 h-3.5" />}
              </button>
              <div className="min-w-0">
                <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 mr-1.5">
                  {item.stage}
                </span>
                <span className={`text-xs font-bold ${item.done ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                  {item.text}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <input
                type="text"
                placeholder="Checador"
                value={item.checker || ''}
                onChange={(e) => updateField(item.id, 'checker', e.target.value)}
                className="w-28 text-[11px] border border-slate-200 rounded px-1.5 py-1"
              />
              <input
                type="date"
                value={item.date || ''}
                onChange={(e) => updateField(item.id, 'date', e.target.value)}
                className="text-[11px] border border-slate-200 rounded px-1.5 py-1"
              />
              <button
                type="button"
                onClick={() => deleteItem(item.id)}
                className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50"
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
    <div className="space-y-2.5">
      {/* Resumo Contábil */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        <div className="bg-white border border-slate-200 rounded-lg p-2">
          <div className="text-[10px] font-bold text-slate-500">Total Serviço (NFS-e)</div>
          <div className="text-sm font-black text-[#0050A5]">{formatBRL(m.totalServiceNF)}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-2">
          <div className="text-[10px] font-bold text-slate-500">Total Produto (NF-e)</div>
          <div className="text-sm font-black text-[#00A2C9]">{formatBRL(m.totalProductNF)}</div>
        </div>
        <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-2">
          <div className="text-[10px] font-bold text-emerald-700">Total Faturado ({pctInvoiced.toFixed(0)}%)</div>
          <div className="text-sm font-black text-emerald-800">{formatBRL(m.totalInvoiced)}</div>
        </div>
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-2">
          <div className="text-[10px] font-bold text-amber-800">Saldo a Faturar</div>
          <div className="text-sm font-black text-amber-900">{formatBRL(balanceToInvoice)}</div>
        </div>
        <div className="bg-rose-50 border border-rose-200 rounded-lg p-2">
          <div className="text-[10px] font-bold text-rose-700">Impostos nas NFs</div>
          <div className="text-sm font-black text-rose-800">{formatBRL(m.totalInvoiceTax)}</div>
        </div>
      </div>

      {/* Formulário Lançar Nota */}
      <form onSubmit={handleAdd} className="bg-white border border-slate-200 rounded-lg p-2.5 grid grid-cols-1 sm:grid-cols-12 gap-1.5 shadow-sm">
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="sm:col-span-2 text-xs border border-slate-200 rounded px-2 py-1.5" />
        <select value={type} onChange={(e) => setType(e.target.value)} className="sm:col-span-2 text-xs font-bold border border-slate-200 rounded px-2 py-1.5 bg-white">
          <option value="servico">Nota de Serviço</option>
          <option value="produto">Nota de Produto</option>
        </select>
        <input type="text" placeholder="Nº Nota" value={number} onChange={(e) => setNumber(e.target.value)} className="sm:col-span-2 text-xs border border-slate-200 rounded px-2 py-1.5" />
        <input type="text" placeholder="Descrição" value={description} onChange={(e) => setDescription(e.target.value)} className="sm:col-span-2 text-xs border border-slate-200 rounded px-2 py-1.5" />
        <input type="number" step="0.01" placeholder="Valor R$" value={amount} onChange={(e) => setAmount(e.target.value)} className="sm:col-span-2 text-xs border border-slate-200 rounded px-2 py-1.5 font-bold" required />
        <input type="number" step="0.01" placeholder="Imposto R$" value={taxAmount} onChange={(e) => setTaxAmount(e.target.value)} className="sm:col-span-2 text-xs border border-slate-200 rounded px-2 py-1.5" />
        <div className="sm:col-span-9 flex items-center gap-2">
          <label className="text-[11px] font-bold text-slate-600 bg-slate-50 border border-slate-200 rounded px-2 py-1 cursor-pointer flex items-center gap-1">
            <Paperclip className="w-3 h-3" /> {attachment || 'Anexar PDF/XML'}
            <input type="file" className="hidden" onChange={(e) => setAttachment(e.target.files?.[0]?.name || '')} />
          </label>
        </div>
        <button type="submit" className="sm:col-span-3 bg-[#0050A5] hover:bg-[#003f82] text-white rounded text-xs font-black py-1.5">
          + Lançar Nota Fiscal
        </button>
      </form>

      {/* Tabela de Notas */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto shadow-sm">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 text-[10px] uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="text-left px-2.5 py-2">Data</th>
              <th className="text-left px-2.5 py-2">Tipo</th>
              <th className="text-left px-2.5 py-2">Número</th>
              <th className="text-left px-2.5 py-2">Descrição</th>
              <th className="text-left px-2.5 py-2">Anexo</th>
              <th className="text-right px-2.5 py-2">Valor</th>
              <th className="text-right px-2.5 py-2">Imposto</th>
              <th className="w-8"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {invoices.length === 0 ? (
              <tr><td colSpan={8} className="text-center py-6 text-slate-400">Nenhuma nota lançada.</td></tr>
            ) : (
              invoices.map((nf) => (
                <tr key={nf.id} className="hover:bg-slate-50">
                  <td className="px-2.5 py-1.5 whitespace-nowrap text-slate-500">{formatDateBR(nf.date)}</td>
                  <td className="px-2.5 py-1.5">
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${nf.type === 'servico' ? 'bg-sky-50 text-[#0050A5]' : 'bg-cyan-50 text-cyan-800'}`}>
                      {nf.type === 'servico' ? 'Serviço' : 'Produto'}
                    </span>
                  </td>
                  <td className="px-2.5 py-1.5 font-bold text-slate-800">{nf.number}</td>
                  <td className="px-2.5 py-1.5 text-slate-600">{nf.description}</td>
                  <td className="px-2.5 py-1.5 text-[11px] text-[#0050A5]">{nf.attachment || '—'}</td>
                  <td className="px-2.5 py-1.5 text-right font-black text-slate-900">{formatBRL(nf.amount)}</td>
                  <td className="px-2.5 py-1.5 text-right font-bold text-rose-700">{formatBRL(nf.taxAmount)}</td>
                  <td className="px-2 py-1.5 text-center">
                    <button
                      type="button"
                      onClick={() => updateProject({ invoices: invoices.filter((x) => x.id !== nf.id) })}
                      className="text-slate-400 hover:text-rose-600"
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
    { label: '(=) Venda Bruta Total', val: m.grossSale, bold: true, highlight: 'bg-sky-50 text-[#0050A5]' },
    { label: `(-) Impostos Estimados (${project.taxRate || 0}%)`, val: -m.estimatedTax, bold: false, color: 'text-rose-700' },
    { label: '(=) Receita Líquida', val: m.netSale, bold: true, highlight: 'bg-slate-50' },
    { label: '(-) Materiais Realizados', val: -m.matActual, bold: false },
    { label: '(-) Equipamentos Realizados', val: -m.eqActual, bold: false },
    { label: '(-) Mão de Obra Paga', val: -m.laborPaid, bold: false },
    { label: '(=) Resultado Atual (Caixa Obra)', val: profitActual, bold: true, highlight: 'bg-slate-50' },
    { label: '(-) Previsão Materiais + Equipamentos (A Comprar)', val: -m.materialEquipForecast, bold: false, color: 'text-amber-700' },
    { label: '(-) Previsão Saldo Mão de Obra', val: -m.laborForecast, bold: false, color: 'text-amber-700' },
    {
      label: `(=) Lucro Líquido Projetado (Margem ${marginProjected.toFixed(1)}%)`,
      val: profitProjected,
      bold: true,
      highlight: profitProjected >= 0 ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
    }
  ];

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-sm max-w-2xl">
      <div className="px-3 py-2 bg-[#041028] text-white text-xs font-black">
        Demonstrativo de Resultado da Obra (DRE) — {project.nickname}
      </div>
      <div className="divide-y divide-slate-100">
        {rows.map((r, idx) => (
          <div key={idx} className={`px-3 py-2 flex items-center justify-between text-xs ${r.highlight || ''}`}>
            <span className={r.bold ? 'font-black' : 'font-medium text-slate-700'}>{r.label}</span>
            <span className={`${r.bold ? 'font-black' : 'font-bold'} ${r.color || ''}`}>{formatBRL(r.val)}</span>
          </div>
        ))}
      </div>
    </div>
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
  const [selectedProjectId, setSelectedProjectId] = useState(null); // null = Visão Geral
  const [overviewTab, setOverviewTab] = useState('painel'); // 'painel' | 'gestao_mdo'
  const [projectTab, setProjectTab] = useState('onepage');
  const [searchQuery, setSearchQuery] = useState('');

  // Modais
  const [showNewModal, setShowNewModal] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [drillDownMetric, setDrillDownMetric] = useState(null);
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

  // Operações de Obras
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

  // Lista única de empreiteiros para autocompletar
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
    { id: 'equipamentos', label: 'Equipamentos', icon: Droplets },
    { id: 'checklist', label: 'Checklists', icon: ClipboardCheck },
    { id: 'contabilidade', label: 'Contabilidade', icon: Calculator },
    { id: 'dre', label: 'DRE', icon: TrendingUp }
  ];

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col md:flex-row font-sans">
      {/* BARRA LATERAL DESKTOP (COMPACTA) */}
      <aside className="hidden md:flex md:flex-col w-56 bg-[#041028] text-white shrink-0 border-r border-slate-800">
        <div className="p-3 border-b border-white/10">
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
        <div className="p-2 space-y-1 border-b border-white/10">
          <button
            type="button"
            onClick={() => { setSelectedProjectId(null); setOverviewTab('painel'); }}
            className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-bold transition ${
              !selectedProjectId && overviewTab === 'painel'
                ? 'bg-[#00A2C9] text-white'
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
                ? 'bg-[#00A2C9] text-white'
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
                ? 'bg-[#00A2C9] text-white'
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
                ? 'bg-[#00A2C9] text-white'
                : 'text-slate-300 hover:bg-white/10'
            }`}
          >
            <Wallet className="w-3.5 h-3.5" /> Gestão de Mão de Obra
          </button>
        </div>

        {/* Lista de Obras */}
        <div className="p-2 flex-1 flex flex-col min-h-0">
          <div className="flex items-center justify-between px-1 mb-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Obras ({projects.length})
            </span>
            <button
              type="button"
              onClick={() => setShowNewModal(true)}
              className="text-[10px] font-black bg-[#0050A5] hover:bg-[#00A2C9] text-white px-2 py-0.5 rounded flex items-center gap-0.5"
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
              className="w-full bg-white/10 text-white placeholder-slate-400 text-[11px] rounded pl-6 pr-2 py-1 focus:outline-none focus:ring-1 focus:ring-[#00A2C9]"
            />
          </div>

          <div className="space-y-1 overflow-y-auto flex-1 pr-0.5">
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

        {/* Rodapé Usuário */}
        <div className="p-2 border-t border-white/10">
          <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mb-1">
            <User className="w-3 h-3" /> Usuário ativo:
          </div>
          <input
            type="text"
            value={activeUser}
            onChange={(e) => setActiveUser(e.target.value)}
            className="w-full bg-white/10 text-white text-[11px] font-bold rounded px-2 py-1"
          />
        </div>
      </aside>

      {/* ÁREA PRINCIPAL */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* TOPBAR COMPACTA */}
        <header className="bg-white border-b border-slate-200 px-3 py-2 flex flex-wrap items-center justify-between gap-2 sticky top-0 z-30">
          <div className="flex items-center gap-2 min-w-0">
            {/* Seletor Mobile (Android 1 linha) */}
            <div className="flex md:hidden items-center gap-1.5">
              <div className="w-7 h-7 rounded bg-[#041028] text-[#00A2C9] font-black text-xs flex items-center justify-center">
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
                className="text-xs font-black border border-slate-200 rounded px-2 py-1 bg-slate-50 max-w-[180px]"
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

            {/* Título Desktop */}
            <div className="hidden md:flex items-center gap-2 min-w-0">
              {activeProject ? (
                <>
                  <button
                    type="button"
                    onClick={() => setSelectedProjectId(null)}
                    className="p-1 rounded hover:bg-slate-100 text-slate-500"
                    title="Voltar para Visão Geral"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div className="min-w-0">
                    <h1 className="text-sm font-black text-[#041028] truncate">{activeProject.nickname}</h1>
                    <div className="text-[10px] text-slate-500 truncate flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-[#00A2C9]" />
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
                  <div className="text-[10px] text-slate-500">Lazertec Piscinas • Concreto Armado & Engenharia</div>
                </div>
              )}
            </div>
          </div>

          {/* Ações Direita */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowNewModal(true)}
              className="md:hidden bg-[#0050A5] text-white px-2 py-1 rounded text-[11px] font-black flex items-center gap-0.5"
            >
              <Plus className="w-3.5 h-3.5" /> Obra
            </button>

            {activeProject && (
              <button
                type="button"
                onClick={() => setDeleteTarget(activeProject)}
                className="text-[11px] font-bold text-rose-600 hover:bg-rose-50 border border-rose-200 px-2 py-1 rounded-lg flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Excluir Obra</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowSupabaseModal(true)}
              className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border flex items-center gap-1 transition ${
                supabaseCfg.connected
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                  : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
              }`}
            >
              {supabaseCfg.connected ? <Cloud className="w-3.5 h-3.5" /> : <CloudOff className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">
                {isSyncing ? 'Sincronizando...' : supabaseCfg.connected ? 'Supabase Online' : 'Modo Local (Conectar)'}
              </span>
            </button>
          </div>
        </header>

        {/* SUB-NAVEGAÇÃO (VISÃO GERAL OU ABAS DA OBRA) */}
        {!activeProject ? (
          <div className="bg-white border-b border-slate-200 px-3 flex items-center gap-2 overflow-x-auto">
            <button
              type="button"
              onClick={() => setOverviewTab('painel')}
              className={`py-2 px-2 text-xs font-black border-b-2 transition flex items-center gap-1.5 whitespace-nowrap ${
                overviewTab === 'painel'
                  ? 'border-[#00A2C9] text-[#0050A5]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" /> Painel Geral
            </button>
            <button
              type="button"
              onClick={() => setOverviewTab('gestao_financeira')}
              className={`py-2 px-2 text-xs font-black border-b-2 transition flex items-center gap-1.5 whitespace-nowrap ${
                overviewTab === 'gestao_financeira'
                  ? 'border-[#00A2C9] text-[#0050A5]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" /> Gestão Financeira
            </button>
            <button
              type="button"
              onClick={() => setOverviewTab('gestao_prazos')}
              className={`py-2 px-2 text-xs font-black border-b-2 transition flex items-center gap-1.5 whitespace-nowrap ${
                overviewTab === 'gestao_prazos'
                  ? 'border-[#00A2C9] text-[#0050A5]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Clock className="w-3.5 h-3.5" /> Gestão de Prazos
            </button>
            <button
              type="button"
              onClick={() => setOverviewTab('gestao_mdo')}
              className={`py-2 px-2 text-xs font-black border-b-2 transition flex items-center gap-1.5 whitespace-nowrap ${
                overviewTab === 'gestao_mdo'
                  ? 'border-[#00A2C9] text-[#0050A5]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Wallet className="w-3.5 h-3.5" /> Gestão de Mão de Obra
            </button>
          </div>
        ) : (
          <div className="bg-white border-b border-slate-200 px-2 overflow-x-auto">
            <div className="flex items-center gap-1 min-w-max">
              {projectTabs.map((t) => {
                const Icon = t.icon;
                const isActive = projectTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setProjectTab(t.id)}
                    className={`py-2 px-2.5 text-[11px] font-black border-b-2 transition flex items-center gap-1 whitespace-nowrap ${
                      isActive
                        ? 'border-[#00A2C9] text-[#0050A5]'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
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
        <main className="p-2.5 sm:p-3 flex-1 overflow-y-auto">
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
                <Database className="w-4 h-4 text-[#00A2C9]" /> Conexão Supabase (Nuvem)
              </h3>
              <button type="button" onClick={() => setShowSupabaseModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2">
              <div>
                <label className="text-[10px] font-bold text-slate-500">Project URL (ex: https://xyz.supabase.co)</label>
                <input
                  type="text"
                  value={sbUrlInput}
                  onChange={(e) => setSbUrlInput(e.target.value)}
                  placeholder="https://seu-projeto.supabase.co"
                  className="w-full text-xs border border-slate-300 rounded px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500">Anon Public Key</label>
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
