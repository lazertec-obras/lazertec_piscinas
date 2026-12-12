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
  Sun,
  CloudRain,
  Droplets,
  MapPin,
  Check,
  ExternalLink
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
  'Estrutura / Concreto Armado',
  'Hidráulica e Elétrica',
  'Impermeabilização',
  'Revestimento / Acabamento',
  'Casa de Máquinas / Equipamentos',
  'Entrega / Finalizada'
];

const WEATHER_OPTIONS = [
  { id: 'sol', label: 'Sol / Normal', icon: 'sun' },
  { id: 'chuva_leve', label: 'Chuva Leve', icon: 'drops' },
  { id: 'chuva_forte', label: 'Chuva / Paralisada', icon: 'rain' }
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
// UTILITÁRIOS DE FORMATAÇÃO E CÁLCULO
// ============================================================================
const formatBRL = (value) => {
  const num = Number(value) || 0;
  return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
};

const formatCompactBRL = (value) => {
  const num = Number(value) || 0;
  if (Math.abs(num) >= 1000000) return `R$ ${(num / 1000000).toFixed(1)}M`;
  if (Math.abs(num) >= 1000) return `R$ ${(num / 1000).toFixed(1)}k`;
  return `R$ ${num.toFixed(0)}`;
};

const formatDateBR = (iso) => {
  if (!iso) return '—';
  const parts = String(iso).split('T')[0].split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
};

const todayISO = () => new Date().toISOString().split('T')[0];

const cleanSupabaseUrl = (raw) => {
  if (!raw) return '';
  let url = raw.trim().replace(/\/+$/, '');
  const idx = url.indexOf('/rest/v1');
  if (idx !== -1) url = url.slice(0, idx);
  return url;
};

const getProjectLaborGroups = (project) => {
  if (Array.isArray(project.laborGroups) && project.laborGroups.length > 0) {
    return project.laborGroups;
  }
  const fromBudgets = Object.keys(project.laborBudgets || {});
  return fromBudgets.length > 0 ? fromBudgets : [...CONTRACTORS];
};

const calcContractorBudget = (project, group) => {
  const base = Number(project.laborBudgets?.[group]) || 0;
  const additives = (project.laborAdditives || [])
    .filter((a) => a.contractor === group)
    .reduce((sum, a) => sum + (a.type === 'deducao' ? -Math.abs(Number(a.amount) || 0) : Math.abs(Number(a.amount) || 0)), 0);
  const totalBudget = Math.max(0, base + additives);
  const paid = (project.laborPayments || [])
    .filter((p) => p.contractor === group)
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const balance = Math.max(0, totalBudget - paid);
  const pct = totalBudget > 0 ? Math.min(100, (paid / totalBudget) * 100) : 0;
  return { base, additives, totalBudget, paid, balance, pct };
};

const calcProjectMetrics = (project) => {
  const baseSale = Number(project.saleValue) || 0;
  const saleAdditives = (project.saleAdditives || []).reduce(
    (sum, a) => sum + (a.type === 'deducao' ? -Math.abs(Number(a.amount) || 0) : Math.abs(Number(a.amount) || 0)),
    0
  );
  const grossSale = Math.max(0, baseSale + saleAdditives);
  const taxRate = Number(project.taxRate) || 0;
  const estimatedTax = grossSale * (taxRate / 100);
  const netSale = grossSale - estimatedTax;

  const received = (project.receipts || []).reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
  const balanceToReceive = Math.max(0, grossSale - received);
  const pctReceived = grossSale > 0 ? Math.min(100, (received / grossSale) * 100) : 0;

  // Materiais e Equipamentos (Atuais = Comprado Não Entregue ou Entregue; Previstos = A Comprar)
  const materials = project.materials || [];
  const equipment = project.equipment || [];

  const matActual = materials
    .filter((m) => m.status !== 'A Comprar')
    .reduce((sum, m) => sum + (Number(m.total) || 0), 0);
  const matForecast = materials
    .filter((m) => m.status === 'A Comprar')
    .reduce((sum, m) => sum + (Number(m.total) || 0), 0);

  const eqActual = equipment
    .filter((e) => e.status !== 'A Comprar')
    .reduce((sum, e) => sum + (Number(e.total) || 0), 0);
  const eqForecast = equipment
    .filter((e) => e.status === 'A Comprar')
    .reduce((sum, e) => sum + (Number(e.total) || 0), 0);

  // Mão de Obra
  const groups = getProjectLaborGroups(project);
  let laborPaid = 0;
  let laborForecast = 0;
  let laborBudgetTotal = 0;
  let civilLaborPaid = 0;
  let civilLaborTotal = 0;

  groups.forEach((g) => {
    const b = calcContractorBudget(project, g);
    laborPaid += b.paid;
    laborForecast += b.balance;
    laborBudgetTotal += b.totalBudget;
    if (g.toLowerCase().includes('civil') || g.toLowerCase().includes('alvenaria')) {
      civilLaborPaid += b.paid;
      civilLaborTotal += b.totalBudget;
    }
  });

  const actualCosts = matActual + eqActual + laborPaid;
  const materialEquipForecast = matForecast + eqForecast;
  const forecastCosts = materialEquipForecast + laborForecast;
  const totalCosts = actualCosts + forecastCosts;

  const pctActualCosts = grossSale > 0 ? (actualCosts / grossSale) * 100 : 0;
  const pctTotalCosts = grossSale > 0 ? (totalCosts / grossSale) * 100 : 0;
  const pctCivilMdo = grossSale > 0 ? (civilLaborPaid / grossSale) * 100 : 0;
  const pctCivilMdoTotal = grossSale > 0 ? (civilLaborTotal / grossSale) * 100 : 0;

  // Prazo
  let pctSchedule = 0;
  let daysTotal = 0;
  let daysElapsed = 0;
  let daysOverdue = 0;
  let isOverdue = false;

  if (project.startDate && project.dueDate) {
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

  // Checklists
  const checklist = project.checklist || [];
  const checklistDone = checklist.filter((c) => c.done).length;
  const pctChecklist = checklist.length > 0 ? Math.round((checklistDone / checklist.length) * 100) : 0;

  // Contabilidade
  const invoices = project.invoices || [];
  const totalServiceNF = invoices
    .filter((i) => i.type === 'servico')
    .reduce((sum, i) => sum + (Number(i.amount) || 0), 0);
  const totalProductNF = invoices
    .filter((i) => i.type === 'produto')
    .reduce((sum, i) => sum + (Number(i.amount) || 0), 0);
  const totalInvoiced = totalServiceNF + totalProductNF;
  const totalInvoiceTax = invoices.reduce((sum, i) => sum + (Number(i.taxAmount) || 0), 0);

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
    laborBudgetTotal,
    civilLaborPaid,
    civilLaborTotal,
    actualCosts,
    forecastCosts,
    totalCosts,
    pctActualCosts,
    pctTotalCosts,
    pctCivilMdo,
    pctCivilMdoTotal,
    pctSchedule,
    daysTotal,
    daysElapsed,
    daysOverdue,
    isOverdue,
    checklistDone,
    checklistTotal: checklist.length,
    pctChecklist,
    totalServiceNF,
    totalProductNF,
    totalInvoiced,
    totalInvoiceTax
  };
};

// ============================================================================
// DADOS INICIAIS DE EXEMPLO (LAZERTEC PISCINAS)
// ============================================================================
const INITIAL_PROJECTS = [
  {
    id: 'obra-alphaville-01',
    nickname: 'Residência Alphaville 08',
    client: 'Ricardo & Fernanda Mendes',
    address: 'Alameda das Orquídeas, 412',
    neighborhood: 'Alphaville - Barueri',
    channel: 'Indicação Arquiteto',
    manager: 'Eng. Roberto',
    dimensions: '8,0m x 4,0m + Prainha + Spa',
    poolType: 'Concreto Armado Pastilha',
    stage: 'Estrutura / Concreto Armado',
    weather: 'sol',
    startDate: '2026-10-05',
    dueDate: '2026-12-28',
    saleValue: 185000,
    taxRate: 11.5,
    notes: 'Piscina com borda infinita e aquecimento solar + trocador de calor.',
    attachments: {
      contract: 'Contrato_Alphaville08_Assinado.pdf',
      budget: 'Orcamento_Lazertec_Rev03.pdf',
      projects: 'Projeto_Estrutural_Hidraulico_v2.dwg'
    },
    saleAdditives: [
      { id: 'sa1', date: '2026-10-22', type: 'aditivo', amount: 14500, reference: 'Cascata em aço inox + iluminação LED RGB extra' }
    ],
    receipts: [
      { id: 'r1', date: '2026-10-02', description: 'Sinal Contrato (35%)', amount: 64750 },
      { id: 'r2', date: '2026-11-10', description: 'Medição Concretagem', amount: 55000 }
    ],
    laborGroups: [...CONTRACTORS],
    laborBudgets: {
      'Civil / Alvenaria': 38000,
      'Hidráulica': 9500,
      'Elétrica': 5500,
      'Revestimento / Vinil': 14000,
      'Acabamento / Pedras': 8500,
      'Outros': 2500
    },
    laborContractors: {
      'Civil / Alvenaria': 'Mestre Zé Carlos',
      'Hidráulica': 'Equipe HidroSul',
      'Elétrica': 'Carlos Elétrica',
      'Revestimento / Vinil': 'VinilPro',
      'Acabamento / Pedras': 'Pedras & Arte',
      'Outros': ''
    },
    laborDates: {
      'Civil / Alvenaria': { start: '2026-10-08', end: '2026-11-18' },
      'Hidráulica': { start: '2026-11-12', end: '2026-11-25' }
    },
    laborAdditives: [
      { id: 'la1', date: '2026-10-25', contractor: 'Civil / Alvenaria', type: 'aditivo', amount: 3200, reference: 'Reforço de estacas no talude' }
    ],
    laborPayments: [
      { id: 'lp1', date: '2026-10-18', contractor: 'Civil / Alvenaria', contractorName: 'Mestre Zé Carlos', description: 'Medição 1 - Escavação e Ferragem', amount: 18000 },
      { id: 'lp2', date: '2026-11-05', contractor: 'Civil / Alvenaria', contractorName: 'Mestre Zé Carlos', description: 'Medição 2 - Concretagem', amount: 12000 },
      { id: 'lp3', date: '2026-11-15', contractor: 'Hidráulica', contractorName: 'Equipe HidroSul', description: 'Passagem de tubulação base', amount: 4500 }
    ],
    materials: [
      { id: 'm1', date: '2026-10-09', item: 'Aço CA-50 10mm e 8mm (1.400kg)', supplier: 'Gerdau / Casa do Ferro', status: 'Entregue', total: 14800 },
      { id: 'm2', date: '2026-10-28', item: 'Concreto Usinado FCK 30 Impermeável (28m³)', supplier: 'Supermix Concreto', status: 'Entregue', total: 17920 },
      { id: 'm3', date: '2026-11-20', item: 'Impermeabilizante Cristalizante + Manta', supplier: 'Viapol Distribuidora', status: 'Comprado Não Entregue', total: 6400 },
      { id: 'm4', date: '2026-12-01', item: 'Pastilha Hijau 10x10 + Argamassa ACIII', supplier: 'Portobello Shop', status: 'A Comprar', total: 18500 }
    ],
    equipment: [
      { id: 'e1', date: '2026-11-12', item: 'Filtro Sodramar FM-60 + Bomba 1.5CV', supplier: 'Sodramar', status: 'Comprado Não Entregue', total: 6850 },
      { id: 'e2', date: '2026-12-02', item: 'Trocador de Calor Inverter 60.000 BTUs + Gerador Cloro', supplier: 'Nautilus', status: 'A Comprar', total: 16200 }
    ],
    checklist: [
      { id: 'ck1', stage: 'Pré-Obra', text: 'Alvará / Liberação do Condomínio', done: true, checker: 'Eng. Roberto', date: '2026-10-03' },
      { id: 'ck2', stage: 'Pré-Obra', text: 'Marcação e Conferência de Medidas no Terreno', done: true, checker: 'Eng. Roberto', date: '2026-10-06' },
      { id: 'ck3', stage: 'Estrutura', text: 'Conferência da Armação de Aço (Concreto Armado)', done: true, checker: 'Mestre Zé Carlos', date: '2026-10-26' },
      { id: 'ck4', stage: 'Estrutura', text: 'Teste de Estanqueidade / Impermeabilização', done: false, checker: '', date: '' },
      { id: 'ck5', stage: 'Instalações', text: 'Teste de Pressão na Tubulação Hidráulica', done: false, checker: '', date: '' },
      { id: 'ck6', stage: 'Entrega', text: 'Partida da Casa de Máquinas e Treinamento do Cliente', done: false, checker: '', date: '' }
    ],
    invoices: [
      { id: 'nf1', date: '2026-10-05', type: 'servico', number: 'NFS-e 1042', description: 'Serviços de Engenharia e Construção - Parcela 1', amount: 64750, taxAmount: 5827.5, attachment: 'NFSe_1042.pdf' },
      { id: 'nf2', date: '2026-11-12', type: 'produto', number: 'NF-e 00418', description: 'Fornecimento de Equipamentos Hidráulicos', amount: 28000, taxAmount: 3360, attachment: 'NFe_00418.pdf' }
    ]
  },
  {
    id: 'obra-mooca-02',
    nickname: 'Casa Mooca - Reforma & Spa',
    client: 'Marcelo Oliveira',
    address: 'Rua Taquari, 890',
    neighborhood: 'Mooca - São Paulo',
    channel: 'Instagram Lazertec',
    manager: 'Eng. Roberto',
    dimensions: '6,0m x 3,0m + Hidro 6 bicos',
    poolType: 'Concreto Armado Reforma',
    stage: 'Hidráulica e Elétrica',
    weather: 'sol',
    startDate: '2026-11-02',
    dueDate: '2026-12-10',
    saleValue: 112000,
    taxRate: 10,
    notes: 'Reforma estrutural com troca completa da tubulação e revestimento em porcelanato.',
    attachments: {
      contract: 'Contrato_Mooca_890.pdf',
      budget: 'Orcamento_Reforma_Mooca.pdf',
      projects: ''
    },
    saleAdditives: [],
    receipts: [
      { id: 'r1', date: '2026-11-01', description: 'Entrada (40%)', amount: 44800 },
      { id: 'r2', date: '2026-11-25', description: 'Parcela Intermediária', amount: 30000 }
    ],
    laborGroups: [...CONTRACTORS],
    laborBudgets: {
      'Civil / Alvenaria': 24000,
      'Hidráulica': 7000,
      'Elétrica': 4000,
      'Revestimento / Vinil': 9500,
      'Acabamento / Pedras': 5000,
      'Outros': 1500
    },
    laborContractors: {
      'Civil / Alvenaria': 'Mestre Zé Carlos',
      'Hidráulica': 'Equipe HidroSul',
      'Elétrica': 'Carlos Elétrica',
      'Revestimento / Vinil': 'Pastilha Fina',
      'Acabamento / Pedras': 'Pedras & Arte',
      'Outros': ''
    },
    laborDates: {
      'Civil / Alvenaria': { start: '2026-11-04', end: '2026-12-05' }
    },
    laborAdditives: [],
    laborPayments: [
      { id: 'lp1', date: '2026-11-14', contractor: 'Civil / Alvenaria', contractorName: 'Mestre Zé Carlos', description: 'Demolição e reboco estrutural', amount: 11000 },
      { id: 'lp2', date: '2026-11-28', contractor: 'Hidráulica', contractorName: 'Equipe HidroSul', description: 'Instalação bicos hidro', amount: 3500 }
    ],
    materials: [
      { id: 'm1', date: '2026-11-06', item: 'Cimento, Areia, Aditivos Impermeabilizantes', supplier: 'Telhanorte', status: 'Entregue', total: 8900 },
      { id: 'm2', date: '2026-12-01', item: 'Porcelanato Eliane Pool 20x20 + Rejunte Epóxi', supplier: 'C&C', status: 'A Comprar', total: 11400 }
    ],
    equipment: [
      { id: 'e1', date: '2026-11-18', item: 'Motobomba Hidro 2CV + Quadro Comando Wi-Fi', supplier: 'Sodramar', status: 'Entregue', total: 5400 },
      { id: 'e2', date: '2026-12-03', item: 'Refletores LED Inox + Transformador', supplier: 'Tholz', status: 'A Comprar', total: 2900 }
    ],
    checklist: DEFAULT_CHECKLIST_ITEMS.map((c, idx) => ({
      ...c,
      id: `m-ck-${idx}`,
      done: idx < 2,
      checker: idx < 2 ? 'Eng. Roberto' : '',
      date: idx < 2 ? '2026-11-05' : ''
    })),
    invoices: [
      { id: 'nf1', date: '2026-11-03', type: 'servico', number: 'NFS-e 1051', description: 'Reforma Piscina - Entrada', amount: 44800, taxAmount: 4032, attachment: 'NFSe_1051.pdf' }
    ]
  }
];

const INITIAL_CONTRACTOR_LEDGER_PAYMENTS = [
  { id: 'cp-1', date: '2026-11-29', contractorName: 'Mestre Zé Carlos', description: 'Adiantamento semanal equipes', amount: 4000 }
];

const createEmptyProject = (nickname) => ({
  id: `obra-${Date.now()}`,
  nickname: nickname || 'Nova Obra Lazertec',
  client: '',
  address: '',
  neighborhood: '',
  channel: 'Direto / WhatsApp',
  manager: 'Eng. Roberto',
  dimensions: '',
  poolType: 'Concreto Armado',
  stage: STAGES[0],
  weather: 'sol',
  startDate: todayISO(),
  dueDate: '',
  saleValue: 0,
  taxRate: 10,
  notes: '',
  attachments: { contract: '', budget: '', projects: '' },
  saleAdditives: [],
  receipts: [],
  laborGroups: [...CONTRACTORS],
  laborBudgets: CONTRACTORS.reduce((acc, c) => ({ ...acc, [c]: 0 }), {}),
  laborContractors: CONTRACTORS.reduce((acc, c) => ({ ...acc, [c]: '' }), {}),
  laborDates: CONTRACTORS.reduce((acc, c) => ({ ...acc, [c]: { start: '', end: '' } }), {}),
  laborAdditives: [],
  laborPayments: [],
  materials: [],
  equipment: [],
  checklist: DEFAULT_CHECKLIST_ITEMS.map((item, i) => ({ ...item, id: `ck-${Date.now()}-${i}` })),
  invoices: []
});

// ============================================================================
// COMPONENTES VISUAIS COMPACTOS (GRÁFICOS SVG & BADGES)
// ============================================================================
function MiniRing({ pct = 0, color = '#00A2C9', label, sublabel }) {
  const safePct = Math.max(0, Math.min(100, Number(pct) || 0));
  const r = 17;
  const circ = 2 * Math.PI * r;
  const offset = circ - (safePct / 100) * circ;
  return (
    <div className="flex flex-col items-center">
      <div className="relative w-11 h-11 flex items-center justify-center">
        <svg className="w-11 h-11 -rotate-90" viewBox="0 0 42 42">
          <circle cx="21" cy="21" r={r} fill="none" stroke="#e2e8f0" strokeWidth="4.5" />
          <circle
            cx="21"
            cy="21"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="4.5"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            strokeLinecap="round"
          />
        </svg>
        <span className="absolute text-[9px] font-black text-slate-800">{Math.round(safePct)}%</span>
      </div>
      <span className="text-[9px] font-bold text-slate-600 leading-tight mt-0.5">{label}</span>
      {sublabel && <span className="text-[8px] text-slate-400 leading-tight">{sublabel}</span>}
    </div>
  );
}

function StatusBadge({ status }) {
  const styles = {
    'A Comprar': 'bg-amber-50 text-amber-700 border-amber-200',
    'Comprado Não Entregue': 'bg-sky-50 text-sky-700 border-sky-200',
    'Entregue': 'bg-emerald-50 text-emerald-700 border-emerald-200'
  };
  return (
    <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold border ${styles[status] || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
      {status}
    </span>
  );
}

// ============================================================================
// FAIXA DOS 7 INDICADORES CLICÁVEIS (PADRONIZADA: VISÃO GERAL E OBRA)
// ============================================================================
function KpiStrip({ metrics, onOpenDrillDown, isOverview = false }) {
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
    <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-1.5">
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
// MODAL DE DRILL-DOWN DOS 7 INDICADORES (OBRA -> CATEGORIA -> REGISTRO FINAL)
// ============================================================================
function DrillDownModal({ metricKey, projects, singleProject = null, onClose, onJumpToProjectTab }) {
  const [selectedProjectId, setSelectedProjectId] = useState(singleProject ? singleProject.id : null);
  const [selectedCategory, setSelectedCategory] = useState(null);

  const scopeProjects = singleProject ? [singleProject] : projects;
  const activeProject = scopeProjects.find((p) => p.id === selectedProjectId) || null;

  const titles = {
    venda_bruta: 'Composição: Venda Bruta',
    recebido: 'Composição: Recebido',
    saldo_receber: 'Composição: Saldo a Receber',
    custos_atuais: 'Composição: Custos Atuais (Realizados)',
    custos_previstos: 'Composição: Custos Previstos (A Comprar + Saldo MDO)',
    total_custos: 'Composição: Total de Custos (Atuais + Previstos)',
    prazo: 'Composição: Andamento de Prazo e Checklists'
  };

  const getProjectMetricValue = (p) => {
    const m = calcProjectMetrics(p);
    switch (metricKey) {
      case 'venda_bruta': return m.grossSale;
      case 'recebido': return m.received;
      case 'saldo_receber': return m.balanceToReceive;
      case 'custos_atuais': return m.actualCosts;
      case 'custos_previstos': return m.forecastCosts;
      case 'total_custos': return m.totalCosts;
      case 'prazo': return m.pctSchedule;
      default: return 0;
    }
  };

  const getCategoriesForProject = (p) => {
    const m = calcProjectMetrics(p);
    const groups = getProjectLaborGroups(p);
    if (metricKey === 'venda_bruta') {
      return [
        {
          id: 'contrato',
          label: 'Contrato Base + Aditivos da Venda',
          amount: m.grossSale,
          tab: 'venda',
          records: [
            { date: p.startDate, title: 'Valor Base do Contrato', detail: p.poolType || 'Contrato', status: 'Base', amount: m.baseSale },
            ...(p.saleAdditives || []).map((a) => ({
              date: a.date,
              title: a.reference || 'Aditivo/Dedução',
              detail: a.type === 'deducao' ? 'Dedução' : 'Aditivo',
              status: a.type === 'deducao' ? 'Dedução' : 'Aditivo',
              amount: a.type === 'deducao' ? -Math.abs(Number(a.amount) || 0) : Math.abs(Number(a.amount) || 0)
            }))
          ]
        }
      ];
    }
    if (metricKey === 'recebido' || metricKey === 'saldo_receber') {
      return [
        {
          id: 'recebimentos',
          label: 'Parcelas Recebidas do Cliente',
          amount: m.received,
          tab: 'venda',
          records: (p.receipts || []).map((r) => ({
            date: r.date,
            title: r.description || 'Recebimento',
            detail: p.client || 'Cliente',
            status: 'Recebido',
            amount: Number(r.amount) || 0
          }))
        },
        ...(metricKey === 'saldo_receber'
          ? [{
              id: 'saldo',
              label: 'Saldo Remanescente a Receber',
              amount: m.balanceToReceive,
              tab: 'venda',
              records: [{
                date: p.dueDate,
                title: 'Saldo em Aberto (Venda Bruta - Recebido)',
                detail: `${formatBRL(m.grossSale)} - ${formatBRL(m.received)}`,
                status: 'A Receber',
                amount: m.balanceToReceive
              }]
            }]
          : [])
      ];
    }
    if (metricKey === 'custos_atuais') {
      return [
        {
          id: 'mat_atual',
          label: 'Materiais (Comprados / Entregues)',
          amount: m.matActual,
          tab: 'materiais',
          records: (p.materials || []).filter((x) => x.status !== 'A Comprar').map((x) => ({
            date: x.date,
            title: x.item,
            detail: x.supplier || 'Fornecedor',
            status: x.status,
            amount: Number(x.total) || 0
          }))
        },
        {
          id: 'eq_atual',
          label: 'Equipamentos (Comprados / Entregues)',
          amount: m.eqActual,
          tab: 'equipamentos',
          records: (p.equipment || []).filter((x) => x.status !== 'A Comprar').map((x) => ({
            date: x.date,
            title: x.item,
            detail: x.supplier || 'Fornecedor',
            status: x.status,
            amount: Number(x.total) || 0
          }))
        },
        {
          id: 'mdo_atual',
          label: 'Mão de Obra Paga',
          amount: m.laborPaid,
          tab: 'mdo',
          records: (p.laborPayments || []).map((x) => ({
            date: x.date,
            title: x.description || 'Pagamento MDO',
            detail: `${x.contractor}${x.contractorName ? ` (${x.contractorName})` : ''}`,
            status: 'Pago',
            amount: Number(x.amount) || 0
          }))
        }
      ];
    }
    if (metricKey === 'custos_previstos') {
      return [
        {
          id: 'mat_prev',
          label: 'Materiais (A Comprar)',
          amount: m.matForecast,
          tab: 'materiais',
          records: (p.materials || []).filter((x) => x.status === 'A Comprar').map((x) => ({
            date: x.date,
            title: x.item,
            detail: x.supplier || 'Fornecedor',
            status: x.status,
            amount: Number(x.total) || 0
          }))
        },
        {
          id: 'eq_prev',
          label: 'Equipamentos (A Comprar)',
          amount: m.eqForecast,
          tab: 'equipamentos',
          records: (p.equipment || []).filter((x) => x.status === 'A Comprar').map((x) => ({
            date: x.date,
            title: x.item,
            detail: x.supplier || 'Fornecedor',
            status: x.status,
            amount: Number(x.total) || 0
          }))
        },
        {
          id: 'mdo_prev',
          label: 'Saldo a Pagar de Mão de Obra por Grupo',
          amount: m.laborForecast,
          tab: 'mdo',
          records: groups.map((g) => {
            const b = calcContractorBudget(p, g);
            return {
              date: p.laborDates?.[g]?.end || '',
              title: g,
              detail: p.laborContractors?.[g] || 'Empreiteiro não definido',
              status: `Pago ${formatCompactBRL(b.paid)} / Orç ${formatCompactBRL(b.totalBudget)}`,
              amount: b.balance
            };
          }).filter((r) => r.amount > 0)
        }
      ];
    }
    if (metricKey === 'total_custos') {
      return [
        {
          id: 'all_mat',
          label: 'Materiais (Total)',
          amount: m.matActual + m.matForecast,
          tab: 'materiais',
          records: (p.materials || []).map((x) => ({
            date: x.date,
            title: x.item,
            detail: x.supplier || 'Fornecedor',
            status: x.status,
            amount: Number(x.total) || 0
          }))
        },
        {
          id: 'all_eq',
          label: 'Equipamentos (Total)',
          amount: m.eqActual + m.eqForecast,
          tab: 'equipamentos',
          records: (p.equipment || []).map((x) => ({
            date: x.date,
            title: x.item,
            detail: x.supplier || 'Fornecedor',
            status: x.status,
            amount: Number(x.total) || 0
          }))
        },
        {
          id: 'all_mdo',
          label: 'Mão de Obra (Orçado + Aditivos)',
          amount: m.laborBudgetTotal,
          tab: 'mdo',
          records: groups.map((g) => {
            const b = calcContractorBudget(p, g);
            return {
              date: p.laborDates?.[g]?.start || '',
              title: g,
              detail: p.laborContractors?.[g] || 'Sem empreiteiro',
              status: `Pago ${Math.round(b.pct)}%`,
              amount: b.totalBudget
            };
          }).filter((r) => r.amount > 0)
        }
      ];
    }
    if (metricKey === 'prazo') {
      return [
        {
          id: 'checklist',
          label: `Checklists da Obra (${m.checklistDone}/${m.checklistTotal})`,
          amount: m.pctChecklist,
          isPct: true,
          tab: 'checklist',
          records: (p.checklist || []).map((c) => ({
            date: c.date,
            title: c.text,
            detail: c.checker ? `Checador: ${c.checker}` : c.stage,
            status: c.done ? 'Concluído' : 'Pendente',
            amount: null
          }))
        }
      ];
    }
    return [];
  };

  const categories = activeProject ? getCategoriesForProject(activeProject) : [];
  const activeCategoryObj = categories.find((c) => c.id === selectedCategory) || null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden">
        {/* Cabeçalho */}
        <div className="bg-[#041028] text-white px-4 py-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-sm font-black truncate">{titles[metricKey] || 'Detalhamento'}</h3>
            <div className="flex items-center gap-1 text-[11px] text-cyan-200 flex-wrap mt-0.5">
              {!singleProject && (
                <button
                  type="button"
                  onClick={() => { setSelectedProjectId(null); setSelectedCategory(null); }}
                  className={`hover:underline ${!activeProject ? 'font-black text-white' : ''}`}
                >
                  Todas as Obras
                </button>
              )}
              {activeProject && (
                <>
                  {!singleProject && <ChevronRight className="w-3 h-3" />}
                  <button
                    type="button"
                    onClick={() => setSelectedCategory(null)}
                    className={`hover:underline ${!activeCategoryObj ? 'font-black text-white' : ''}`}
                  >
                    {activeProject.nickname}
                  </button>
                </>
              )}
              {activeCategoryObj && (
                <>
                  <ChevronRight className="w-3 h-3" />
                  <span className="font-black text-white">{activeCategoryObj.label}</span>
                </>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Corpo */}
        <div className="p-3 overflow-y-auto space-y-2 flex-1">
          {/* Nível 1: Lista de Obras */}
          {!activeProject && (
            <div className="space-y-1.5">
              {scopeProjects.map((p) => {
                const val = getProjectMetricValue(p);
                const m = calcProjectMetrics(p);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedProjectId(p.id)}
                    className="w-full flex items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-200 hover:border-[#00A2C9] hover:bg-sky-50/40 transition text-left"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-black text-slate-900 truncate">{p.nickname}</div>
                      <div className="text-[10px] text-slate-500 truncate">{p.client || 'Sem cliente'} • {p.stage}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-black text-[#0050A5]">
                        {metricKey === 'prazo' ? `${Math.round(val)}% ${m.isOverdue ? `(Atraso ${m.daysOverdue}d)` : ''}` : formatBRL(val)}
                      </span>
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Nível 2: Categorias da Obra */}
          {activeProject && !activeCategoryObj && (
            <div className="space-y-1.5">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-200 hover:border-[#00A2C9] hover:bg-sky-50/30 transition"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className="flex-1 text-left min-w-0"
                  >
                    <div className="text-xs font-black text-slate-900">{cat.label}</div>
                    <div className="text-[10px] text-slate-500">{cat.records.length} registro(s) — clique para ver itens</div>
                  </button>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-black text-slate-900">
                      {cat.isPct ? `${cat.amount}%` : formatBRL(cat.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onJumpToProjectTab(activeProject.id, cat.tab);
                        onClose();
                      }}
                      className="text-[10px] font-bold px-2 py-1 rounded bg-sky-50 text-[#0050A5] hover:bg-sky-100 border border-sky-200 flex items-center gap-1"
                    >
                      Editar <ExternalLink className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className="p-1 text-slate-400 hover:text-[#00A2C9]"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Nível 3: Registros Finais */}
          {activeProject && activeCategoryObj && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500">
                  {activeCategoryObj.records.length} registro(s) encontrado(s)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onJumpToProjectTab(activeProject.id, activeCategoryObj.tab);
                    onClose();
                  }}
                  className="text-[11px] font-black px-2.5 py-1 rounded bg-[#0050A5] text-white hover:bg-[#003f82] flex items-center gap-1"
                >
                  Abrir Aba na Obra <ExternalLink className="w-3 h-3" />
                </button>
              </div>
              {activeCategoryObj.records.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-400 border border-dashed border-slate-200 rounded-lg">
                  Nenhum registro lançado nesta categoria.
                </div>
              ) : (
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 text-[10px] uppercase text-slate-500">
                      <tr>
                        <th className="text-left px-2.5 py-1.5">Data</th>
                        <th className="text-left px-2.5 py-1.5">Registro / Item</th>
                        <th className="text-left px-2.5 py-1.5">Detalhe</th>
                        <th className="text-left px-2.5 py-1.5">Status</th>
                        <th className="text-right px-2.5 py-1.5">Valor</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {activeCategoryObj.records.map((rec, i) => (
                        <tr key={i} className="hover:bg-slate-50">
                          <td className="px-2.5 py-1.5 whitespace-nowrap text-slate-500">{formatDateBR(rec.date)}</td>
                          <td className="px-2.5 py-1.5 font-bold text-slate-800">{rec.title}</td>
                          <td className="px-2.5 py-1.5 text-slate-600">{rec.detail}</td>
                          <td className="px-2.5 py-1.5">
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                              {rec.status}
                            </span>
                          </td>
                          <td className="px-2.5 py-1.5 text-right font-black text-slate-900 whitespace-nowrap">
                            {rec.amount === null ? '—' : formatBRL(rec.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// VISÃO GERAL: GESTÃO DE MÃO DE OBRA (EXCLUSIVA NA VISÃO GERAL - CONTA-CORRENTE)
// ============================================================================
function GestaoMaoDeObraView({
  projects,
  updateProjectById,
  contractorPayments,
  addContractorPayment,
  deleteContractorPayment,
  allContractorNames
}) {
  // Form 1: Lançar Pagamento / Medição (Débito) -> SOMENTE Data, Nome, Descrição e Valor
  const [payDate, setPayDate] = useState(todayISO());
  const [payName, setPayName] = useState('');
  const [payDesc, setPayDesc] = useState('');
  const [payAmount, setPayAmount] = useState('');

  // Form 2: Lançar Valor de Obra / Aditivo (Crédito)
  const [credDate, setCredDate] = useState(todayISO());
  const [credProjectId, setCredProjectId] = useState(projects[0]?.id || '');
  const [credGroup, setCredGroup] = useState('');
  const [credAmount, setCredAmount] = useState('');
  const [credRef, setCredRef] = useState('');

  const [expandedContractor, setExpandedContractor] = useState(null);

  const selectedCredProject = projects.find((p) => p.id === credProjectId) || projects[0];
  const credProjectGroups = selectedCredProject ? getProjectLaborGroups(selectedCredProject) : [];

  useEffect(() => {
    if (selectedCredProject && (!credGroup || !credProjectGroups.includes(credGroup))) {
      setCredGroup(credProjectGroups[0] || '');
    }
  }, [credProjectId, selectedCredProject]);

  // Consolidação da Conta-Corrente por Empreiteiro
  const contractorAccounts = useMemo(() => {
    const map = {};
    const ensure = (name) => {
      const clean = (name || '').trim() || 'Sem Empreiteiro Definido';
      if (!map[clean]) {
        map[clean] = {
          name: clean,
          totalCredits: 0,
          totalDebits: 0,
          balance: 0,
          entries: []
        };
      }
      return map[clean];
    };

    // 1. Créditos (Orçamentos + Aditivos das Obras) e Pagamentos legados dentro das obras
    projects.forEach((p) => {
      const groups = getProjectLaborGroups(p);
      groups.forEach((g) => {
        const cName = (p.laborContractors?.[g] || '').trim() || g;
        const base = Number(p.laborBudgets?.[g]) || 0;
        if (base > 0) {
          const acc = ensure(cName);
          acc.totalCredits += base;
          acc.entries.push({
            id: `base-${p.id}-${g}`,
            date: p.laborDates?.[g]?.start || p.startDate || '2026-01-01',
            type: 'credito',
            description: `Orçamento Obra: ${p.nickname} (${g})`,
            amount: base,
            removable: false
          });
        }
        (p.laborAdditives || [])
          .filter((a) => a.contractor === g)
          .forEach((a) => {
            const val = a.type === 'deducao' ? -Math.abs(Number(a.amount) || 0) : Math.abs(Number(a.amount) || 0);
            const acc = ensure(cName);
            acc.totalCredits += val;
            acc.entries.push({
              id: `add-${p.id}-${a.id}`,
              date: a.date || p.startDate || '2026-01-01',
              type: val >= 0 ? 'credito' : 'debito',
              description: `${val >= 0 ? 'Aditivo' : 'Dedução'} ${p.nickname} (${g}): ${a.reference || 'Sem ref.'}`,
              amount: Math.abs(val),
              removable: false
            });
          });
        (p.laborPayments || [])
          .filter((lp) => lp.contractor === g)
          .forEach((lp) => {
            const targetName = (lp.contractorName || p.laborContractors?.[g] || g).trim();
            const val = Number(lp.amount) || 0;
            const acc = ensure(targetName);
            acc.totalDebits += val;
            acc.entries.push({
              id: `lp-${p.id}-${lp.id}`,
              date: lp.date || '2026-01-01',
              type: 'debito',
              description: `Pgto Obra ${p.nickname}: ${lp.description || g}`,
              amount: val,
              removable: false
            });
          });
      });
    });

    // 2. Débitos lançados diretamente na Conta-Corrente
    (contractorPayments || []).forEach((cp) => {
      const acc = ensure(cp.contractorName);
      const val = Number(cp.amount) || 0;
      acc.totalDebits += val;
      acc.entries.push({
        id: cp.id,
        date: cp.date || '2026-01-01',
        type: 'debito',
        description: cp.description || 'Pagamento / Medição',
        amount: val,
        removable: true
      });
    });

    // Ordenar lançamentos do mais recente para o mais antigo e empreiteiros pelo maior valor de obra (totalCredits)
    return Object.values(map)
      .map((acc) => {
        acc.balance = acc.totalCredits - acc.totalDebits;
        acc.entries.sort((a, b) => String(b.date).localeCompare(String(a.date)));
        return acc;
      })
      .sort((a, b) => b.totalCredits - a.totalCredits);
  }, [projects, contractorPayments]);

  const handleDebitSubmit = (e) => {
    e.preventDefault();
    const cleanName = payName.trim();
    const val = parseFloat(payAmount);
    if (!cleanName || !val || val <= 0) return;
    addContractorPayment({
      id: `cp-${Date.now()}`,
      date: payDate || todayISO(),
      contractorName: cleanName,
      description: payDesc.trim() || 'Pagamento / Medição',
      amount: val
    });
    setPayDesc('');
    setPayAmount('');
  };

  const handleCreditSubmit = (e) => {
    e.preventDefault();
    const val = parseFloat(credAmount);
    if (!selectedCredProject || !credGroup || !val || val <= 0) return;
    const newAdd = {
      id: `la-${Date.now()}`,
      date: credDate || todayISO(),
      contractor: credGroup,
      type: 'aditivo',
      amount: val,
      reference: credRef.trim() || 'Crédito de Obra / Aditivo'
    };
    updateProjectById(selectedCredProject.id, {
      laborAdditives: [...(selectedCredProject.laborAdditives || []), newAdd]
    });
    setCredAmount('');
    setCredRef('');
  };

  const totalCreditsAll = contractorAccounts.reduce((s, a) => s + a.totalCredits, 0);
  const totalDebitsAll = contractorAccounts.reduce((s, a) => s + a.totalDebits, 0);
  const totalBalanceAll = totalCreditsAll - totalDebitsAll;

  return (
    <div className="space-y-3">
      <datalist id="lazertec-cc-empreiteiros">
        {allContractorNames.map((n) => (
          <option key={n} value={n} />
        ))}
      </datalist>

      {/* Resumo Conta-Corrente */}
      <div className="grid grid-cols-3 gap-2">
        <div className="bg-white border border-slate-200 rounded-lg p-2.5">
          <div className="text-[10px] font-bold uppercase text-slate-500">Total Obras / Créditos</div>
          <div className="text-base font-black text-[#0050A5]">{formatBRL(totalCreditsAll)}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-2.5">
          <div className="text-[10px] font-bold uppercase text-slate-500">Total Pago / Débitos</div>
          <div className="text-base font-black text-emerald-700">{formatBRL(totalDebitsAll)}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-2.5">
          <div className="text-[10px] font-bold uppercase text-slate-500">Saldo em Conta-Corrente</div>
          <div className={`text-base font-black ${totalBalanceAll >= 0 ? 'text-amber-700' : 'text-rose-700'}`}>
            {formatBRL(totalBalanceAll)}
          </div>
        </div>
      </div>

      {/* Formulários: Débito (Simplificado) e Crédito */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
        {/* Form 1: Lançar Pagamento / Medição (Débito) - SOMENTE Data, Nome, Descrição e Valor */}
        <form onSubmit={handleDebitSubmit} className="bg-white border border-slate-200 rounded-lg p-3 space-y-2 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-black text-slate-900 flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5 text-rose-600" />
              Lançar Pagamento / Medição (Débito)
            </h3>
            <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded">Saída</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-1.5">
            <input
              type="date"
              value={payDate}
              onChange={(e) => setPayDate(e.target.value)}
              className="sm:col-span-3 text-xs border border-slate-200 rounded px-2 py-1.5"
              required
            />
            <input
              type="text"
              list="lazertec-cc-empreiteiros"
              placeholder="Nome do Empreiteiro"
              value={payName}
              onChange={(e) => setPayName(e.target.value)}
              className="sm:col-span-4 text-xs border border-slate-200 rounded px-2 py-1.5"
              required
            />
            <input
              type="text"
              placeholder="Descrição"
              value={payDesc}
              onChange={(e) => setPayDesc(e.target.value)}
              className="sm:col-span-3 text-xs border border-slate-200 rounded px-2 py-1.5"
            />
            <input
              type="number"
              step="0.01"
              placeholder="Valor R$"
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              className="sm:col-span-2 text-xs border border-slate-200 rounded px-2 py-1.5 font-bold"
              required
            />
          </div>
          <button
            type="submit"
            className="w-full bg-rose-600 hover:bg-rose-700 text-white rounded py-1.5 text-xs font-black transition"
          >
            Registrar Pagamento (Débito)
          </button>
        </form>

        {/* Form 2: Lançar Valor de Obra / Aditivo (Crédito) */}
        <form onSubmit={handleCreditSubmit} className="bg-white border border-slate-200 rounded-lg p-3 space-y-2 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-black text-slate-900 flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5 text-[#0050A5]" />
              Lançar Valor de Obra / Aditivo (Crédito)
            </h3>
            <span className="text-[10px] font-bold text-[#0050A5] bg-sky-50 px-1.5 py-0.5 rounded">Entrada</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-1.5">
            <input
              type="date"
              value={credDate}
              onChange={(e) => setCredDate(e.target.value)}
              className="sm:col-span-3 text-xs border border-slate-200 rounded px-2 py-1.5"
              required
            />
            <select
              value={credProjectId}
              onChange={(e) => setCredProjectId(e.target.value)}
              className="sm:col-span-4 text-xs border border-slate-200 rounded px-2 py-1.5 bg-white"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.nickname}</option>
              ))}
            </select>
            <select
              value={credGroup}
              onChange={(e) => setCredGroup(e.target.value)}
              className="sm:col-span-3 text-xs border border-slate-200 rounded px-2 py-1.5 bg-white"
            >
              {credProjectGroups.map((g) => (
                <option key={g} value={g}>
                  {g}{selectedCredProject?.laborContractors?.[g] ? ` (${selectedCredProject.laborContractors[g]})` : ''}
                </option>
              ))}
            </select>
            <input
              type="number"
              step="0.01"
              placeholder="Valor R$"
              value={credAmount}
              onChange={(e) => setCredAmount(e.target.value)}
              className="sm:col-span-2 text-xs border border-slate-200 rounded px-2 py-1.5 font-bold"
              required
            />
          </div>
          <div className="flex gap-1.5">
            <input
              type="text"
              placeholder="Referência / Motivo do aditivo ou valor de obra..."
              value={credRef}
              onChange={(e) => setCredRef(e.target.value)}
              className="flex-1 text-xs border border-slate-200 rounded px-2 py-1.5"
            />
            <button
              type="submit"
              className="bg-[#0050A5] hover:bg-[#003f82] text-white rounded px-3 py-1.5 text-xs font-black shrink-0"
            >
              Lançar Crédito
            </button>
          </div>
        </form>
      </div>

      {/* Extrato Conta-Corrente (Consolidado) - Por Empreiteiro (Maior Valor de Obra) com Drill-Down por Data (Recente -> Antiga) */}
      <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
        <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-xs font-black text-slate-900">
            Extrato Conta-Corrente (Consolidado por Empreiteiro — Maior Valor de Obra)
          </h3>
          <span className="text-[10px] font-semibold text-slate-500">
            Clique no empreiteiro para abrir o drill-down por data
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {contractorAccounts.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400">
              Nenhum lançamento de mão de obra encontrado.
            </div>
          ) : (
            contractorAccounts.map((acc) => {
              const isOpen = expandedContractor === acc.name;
              const pctPaid = acc.totalCredits > 0 ? Math.min(100, (acc.totalDebits / acc.totalCredits) * 100) : 0;
              return (
                <div key={acc.name}>
                  <button
                    type="button"
                    onClick={() => setExpandedContractor(isOpen ? null : acc.name)}
                    className="w-full px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 hover:bg-sky-50/40 transition text-left"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {isOpen ? (
                        <ChevronDown className="w-4 h-4 text-[#00A2C9] shrink-0" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                      <div>
                        <div className="text-xs font-black text-slate-900">{acc.name}</div>
                        <div className="text-[10px] text-slate-500">
                          {acc.entries.length} lançamento(s) • {Math.round(pctPaid)}% pago
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 text-right">
                      <div>
                        <div className="text-[9px] uppercase font-bold text-slate-400">Valor Obra</div>
                        <div className="text-xs font-black text-[#0050A5]">{formatBRL(acc.totalCredits)}</div>
                      </div>
                      <div>
                        <div className="text-[9px] uppercase font-bold text-slate-400">Pago</div>
                        <div className="text-xs font-black text-emerald-700">{formatBRL(acc.totalDebits)}</div>
                      </div>
                      <div className="min-w-[90px]">
                        <div className="text-[9px] uppercase font-bold text-slate-400">Saldo</div>
                        <div className={`text-xs font-black ${acc.balance >= 0 ? 'text-amber-700' : 'text-rose-700'}`}>
                          {formatBRL(acc.balance)}
                        </div>
                      </div>
                    </div>
                  </button>

                  {/* Drill-Down por data (Mais recente para a mais antiga) */}
                  {isOpen && (
                    <div className="bg-slate-50/80 px-3 pb-3 pt-1 border-t border-slate-100">
                      <div className="overflow-x-auto bg-white border border-slate-200 rounded-lg">
                        <table className="w-full text-xs">
                          <thead className="bg-slate-100 text-[10px] uppercase text-slate-500">
                            <tr>
                              <th className="text-left px-2.5 py-1.5">Data (Recente → Antiga)</th>
                              <th className="text-left px-2.5 py-1.5">Descrição</th>
                              <th className="text-left px-2.5 py-1.5">Tipo</th>
                              <th className="text-right px-2.5 py-1.5">Valor</th>
                              <th className="w-8"></th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {acc.entries.map((entry) => (
                              <tr key={entry.id} className="hover:bg-slate-50">
                                <td className="px-2.5 py-1.5 whitespace-nowrap font-semibold text-slate-600">
                                  {formatDateBR(entry.date)}
                                </td>
                                <td className="px-2.5 py-1.5 text-slate-800">{entry.description}</td>
                                <td className="px-2.5 py-1.5">
                                  <span
                                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                      entry.type === 'credito'
                                        ? 'bg-sky-50 text-[#0050A5]'
                                        : 'bg-rose-50 text-rose-700'
                                    }`}
                                  >
                                    {entry.type === 'credito' ? '+ Crédito' : '- Débito'}
                                  </span>
                                </td>
                                <td
                                  className={`px-2.5 py-1.5 text-right font-black whitespace-nowrap ${
                                    entry.type === 'credito' ? 'text-[#0050A5]' : 'text-rose-700'
                                  }`}
                                >
                                  {entry.type === 'credito' ? '+' : '-'} {formatBRL(entry.amount)}
                                </td>
                                <td className="px-1.5 py-1.5 text-center">
                                  {entry.removable && (
                                    <button
                                      type="button"
                                      onClick={() => deleteContractorPayment(entry.id)}
                                      className="text-slate-400 hover:text-rose-600 p-0.5"
                                      title="Excluir lançamento"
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
// VISÃO GERAL: PAINEL GERAL (KPIs, GRÁFICOS E CARDS DE OBRA)
// ============================================================================
function OverviewPanel({ projects, onSelectProject, onRequestDeleteProject, onOpenDrillDown }) {
  const [monthlyRevSource, setMonthlyRevSource] = useState('recebimentos'); // 'recebimentos' | 'nfs'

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

  // Dados para Gráfico Mensal (Faturamento x Despesas)
  const monthlyData = useMemo(() => {
    const map = {};
    const addMonth = (iso, field, amount) => {
      if (!iso || !amount) return;
      const ym = String(iso).slice(0, 7);
      if (ym.length !== 7) return;
      if (!map[ym]) map[ym] = { ym, revenue: 0, expense: 0 };
      map[ym][field] += Number(amount) || 0;
    };

    projects.forEach((p) => {
      if (monthlyRevSource === 'recebimentos') {
        (p.receipts || []).forEach((r) => addMonth(r.date, 'revenue', r.amount));
      } else {
        (p.invoices || []).forEach((nf) => addMonth(nf.date, 'revenue', nf.amount));
      }
      (p.materials || []).filter((m) => m.status !== 'A Comprar').forEach((m) => addMonth(m.date, 'expense', m.total));
      (p.equipment || []).filter((e) => e.status !== 'A Comprar').forEach((e) => addMonth(e.date, 'expense', e.total));
      (p.laborPayments || []).forEach((lp) => addMonth(lp.date, 'expense', lp.amount));
    });

    const list = Object.values(map).sort((a, b) => a.ym.localeCompare(b.ym)).slice(-6);
    const maxVal = Math.max(1, ...list.flatMap((d) => [d.revenue, d.expense]));
    return { list, maxVal };
  }, [projects, monthlyRevSource]);

  const maxProjectVal = Math.max(1, ...projects.map((p) => calcProjectMetrics(p).grossSale));

  return (
    <div className="space-y-3">
      {/* 7 Indicadores Clicáveis */}
      <KpiStrip metrics={portfolio} onOpenDrillDown={onOpenDrillDown} isOverview />

      {/* Faixa de Gráficos: Mensal (Faturamento x Despesas) + Comparativo Financeiro por Obra */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
        {/* Gráfico 1: Barras Mensal */}
        <div className="bg-white border border-slate-200 rounded-lg p-3 shadow-sm">
          <div className="flex items-center justify-between gap-2 mb-2">
            <h3 className="text-xs font-black text-slate-900 flex items-center gap-1.5">
              <BarChart3 className="w-3.5 h-3.5 text-[#00A2C9]" />
              Mensal: Faturamento × Despesas
            </h3>
            <div className="flex bg-slate-100 rounded p-0.5 text-[10px] font-bold">
              <button
                type="button"
                onClick={() => setMonthlyRevSource('recebimentos')}
                className={`px-2 py-0.5 rounded ${monthlyRevSource === 'recebimentos' ? 'bg-white text-[#0050A5] shadow-xs' : 'text-slate-500'}`}
              >
                Recebimentos
              </button>
              <button
                type="button"
                onClick={() => setMonthlyRevSource('nfs')}
                className={`px-2 py-0.5 rounded ${monthlyRevSource === 'nfs' ? 'bg-white text-[#0050A5] shadow-xs' : 'text-slate-500'}`}
              >
                Notas Fiscais
              </button>
            </div>
          </div>

          {monthlyData.list.length === 0 ? (
            <div className="h-32 flex items-center justify-center text-xs text-slate-400">
              Sem lançamentos com data para o gráfico mensal.
            </div>
          ) : (
            <div className="h-36 flex items-end justify-around gap-2 pt-4 px-1">
              {monthlyData.list.map((d) => {
                const revH = Math.max(4, (d.revenue / monthlyData.maxVal) * 100);
                const expH = Math.max(4, (d.expense / monthlyData.maxVal) * 100);
                const [y, m] = d.ym.split('-');
                return (
                  <div key={d.ym} className="flex-1 flex flex-col items-center h-full justify-end">
                    <div className="w-full flex items-end justify-center gap-1 h-24">
                      <div
                        className="w-4 sm:w-5 bg-[#00A2C9] rounded-t transition-all relative group"
                        style={{ height: `${revH}%` }}
                        title={`Faturamento: ${formatBRL(d.revenue)}`}
                      />
                      <div
                        className="w-4 sm:w-5 bg-rose-500 rounded-t transition-all relative group"
                        style={{ height: `${expH}%` }}
                        title={`Despesas: ${formatBRL(d.expense)}`}
                      />
                    </div>
                    <div className="text-[10px] font-bold text-slate-600 mt-1">{`${m}/${y.slice(2)}`}</div>
                    <div className="text-[8px] text-slate-400 truncate max-w-full">
                      {formatCompactBRL(d.revenue)} / {formatCompactBRL(d.expense)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <div className="flex items-center justify-center gap-4 mt-2 pt-1.5 border-t border-slate-100 text-[10px] font-bold text-slate-600">
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs bg-[#00A2C9]" /> Faturamento</span>
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs bg-rose-500" /> Despesas Realizadas</span>
          </div>
        </div>

        {/* Gráfico 2: Comparativo Financeiro por Obra */}
        <div className="bg-white border border-slate-200 rounded-lg p-3 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-black text-slate-900 flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-[#0050A5]" />
              Comparativo Financeiro por Obra
            </h3>
            <div className="flex items-center gap-2 text-[9px] font-bold text-slate-500">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-xs bg-[#0050A5]" /> Venda</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-xs bg-emerald-500" /> Recebido</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-xs bg-rose-500" /> Custos</span>
            </div>
          </div>
          <div className="space-y-2.5 max-h-40 overflow-y-auto pr-1">
            {projects.map((p) => {
              const m = calcProjectMetrics(p);
              return (
                <div key={p.id} className="space-y-0.5">
                  <div className="flex justify-between text-[10px] font-bold text-slate-700">
                    <span className="truncate max-w-[60%]">{p.nickname}</span>
                    <span className="text-slate-500">{formatCompactBRL(m.grossSale)}</span>
                  </div>
                  <div className="space-y-0.5">
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-[#0050A5]" style={{ width: `${(m.grossSale / maxProjectVal) * 100}%` }} />
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500" style={{ width: `${(m.received / maxProjectVal) * 100}%` }} />
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-rose-500" style={{ width: `${(m.actualCosts / maxProjectVal) * 100}%` }} />
                    </div>
                  </div>
                </div>
              );
            })}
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

  return (
    <div className="space-y-2.5">
      {/* Mesmos 7 indicadores da Visão Geral com Drill-Down */}
      <KpiStrip metrics={m} onOpenDrillDown={onOpenDrillDown} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-2.5">
        {/* Coluna 1: Status, Clima, Prazo e Checklists */}
        <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2.5 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
            <span className="text-xs font-black text-slate-900">Andamento & Clima</span>
            <button type="button" onClick={() => onNavigateTab('cadastro')} className="text-[10px] font-bold text-[#0050A5] hover:underline">
              Cadastro →
            </button>
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-500">Etapa Atual</label>
            <select
              value={project.stage}
              onChange={(e) => updateProject({ stage: e.target.value })}
              className="w-full mt-0.5 text-xs font-bold border border-slate-200 rounded px-2 py-1.5 bg-sky-50/50 text-[#0050A5]"
            >
              {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-500">Clima na Obra</label>
            <div className="grid grid-cols-3 gap-1 mt-0.5">
              {WEATHER_OPTIONS.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => updateProject({ weather: w.id })}
                  className={`px-1.5 py-1 rounded text-[10px] font-bold border flex items-center justify-center gap-1 ${
                    project.weather === w.id
                      ? 'bg-[#00A2C9] text-white border-[#00A2C9]'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {w.icon === 'sun' && <Sun className="w-3 h-3" />}
                  {w.icon === 'drops' && <Droplets className="w-3 h-3" />}
                  {w.icon === 'rain' && <CloudRain className="w-3 h-3" />}
                  <span className="truncate">{w.label.split(' ')[0]}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="bg-slate-50 rounded-lg p-2 border border-slate-100 space-y-1">
            <div className="flex justify-between text-[11px] font-bold">
              <span className="text-slate-600">Checklists ({m.checklistDone}/{m.checklistTotal})</span>
              <span className="text-[#0050A5]">{m.pctChecklist}%</span>
            </div>
            <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
              <div className="h-full bg-[#00A2C9]" style={{ width: `${m.pctChecklist}%` }} />
            </div>
            <button type="button" onClick={() => onNavigateTab('checklist')} className="text-[10px] font-bold text-[#0050A5] hover:underline">
              Abrir Checklists →
            </button>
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
// ABA 2: DADOS CADASTRAIS (DADOS ACORDADOS NA VENDA + PRAZO ACORDADO)
// ============================================================================
function TabDadosCadastrais({ project, updateProject }) {
  const m = calcProjectMetrics(project);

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
      <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2.5 shadow-sm">
        <h3 className="text-xs font-black text-slate-900 border-b border-slate-100 pb-1.5 flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-[#00A2C9]" />
          Prazo Acordado
        </h3>
        <div className="space-y-2">
          <div>
            <label className="text-[10px] font-bold text-slate-500">Data de Início</label>
            <input
              type="date"
              value={project.startDate || ''}
              onChange={(e) => updateProject({ startDate: e.target.value })}
              className="w-full text-xs border border-slate-200 rounded px-2 py-1.5"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-500">Data Prevista de Término</label>
            <input
              type="date"
              value={project.dueDate || ''}
              onChange={(e) => updateProject({ dueDate: e.target.value })}
              className="w-full text-xs border border-slate-200 rounded px-2 py-1.5"
            />
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 space-y-1.5">
            <div className="flex justify-between text-xs font-bold">
              <span className="text-slate-500">Prazo Total:</span>
              <span className="text-slate-900">{m.daysTotal} dias</span>
            </div>
            <div className="flex justify-between text-xs font-bold">
              <span className="text-slate-500">Decorrido:</span>
              <span className="text-[#0050A5]">{m.daysElapsed} dias ({m.pctSchedule}%)</span>
            </div>
            <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
              <div
                className={`h-full ${m.isOverdue ? 'bg-rose-600' : 'bg-[#00A2C9]'}`}
                style={{ width: `${m.pctSchedule}%` }}
              />
            </div>
            {m.isOverdue && (
              <div className="text-[11px] font-black text-rose-700 flex items-center gap-1 pt-1">
                <AlertTriangle className="w-3.5 h-3.5" /> Obra com {m.daysOverdue} dias de atraso!
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// ABA 3: VENDAS (VALORES, ADITIVOS, RECEBIMENTOS E ANEXOS NO FINAL)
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
                value={selectedProjectId || (overviewTab === 'gestao_mdo' ? '__gestao_mdo__' : '__overview__')}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '__overview__') {
                    setSelectedProjectId(null);
                    setOverviewTab('painel');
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
                    {overviewTab === 'gestao_mdo' ? 'Gestão de Mão de Obra (Conta-Corrente)' : 'Visão Geral da Carteira'}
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
          <div className="bg-white border-b border-slate-200 px-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setOverviewTab('painel')}
              className={`py-2 px-2 text-xs font-black border-b-2 transition flex items-center gap-1.5 ${
                overviewTab === 'painel'
                  ? 'border-[#00A2C9] text-[#0050A5]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" /> Painel Geral
            </button>
            <button
              type="button"
              onClick={() => setOverviewTab('gestao_mdo')}
              className={`py-2 px-2 text-xs font-black border-b-2 transition flex items-center gap-1.5 ${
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
