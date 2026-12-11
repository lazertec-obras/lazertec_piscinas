import React, { useState, useEffect, useMemo } from 'react';
import {
  Plus,
  Trash2,
  Building2,
  CheckCircle2,
  Circle,
  Cloud,
  CloudOff,
  RefreshCw,
  Database,
  X,
  DollarSign,
  TrendingUp,
  Calendar,
  ClipboardList,
  Wrench,
  Package,
  HardHat,
  FileText,
  Receipt,
  LayoutDashboard,
  User,
  Upload,
  AlertTriangle,
  Clock,
  Sun,
  CloudRain,
  BarChart3,
  FileCheck2,
  Paperclip,
  Copy,
  Check,
  Search
} from 'lucide-react';

// ============================================================================
// CONFIGURAÇÃO PADRÃO DO SUPABASE (COLE SUAS CHAVES AQUI PARA USO NO ANDROID)
// ============================================================================
const DEFAULT_SUPABASE_URL = 'https://nojtlsfhpuesvhhfsbhy.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5vanRsc2ZocHVlc3ZoaGZzYmh5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY4Njc0MjMsImV4cCI6MjExMjQ0MzQyM30.E7aTiOmFuNJV6qV1_oJZmLOnbQjYBSYFHl26LGEXJGw';

const STORAGE_KEY_PROJECTS = 'lazertec_obras_v3';
const STORAGE_KEY_SUPABASE = 'lazertec_supabase_cfg_v1';
const STORAGE_KEY_USER = 'lazertec_active_user_v1';

const SUPABASE_SQL_SCRIPT = `-- Script SQL para criar a tabela da Construtora Lazertec no Supabase
CREATE TABLE IF NOT EXISTS public.lazertec_obras (
  id text PRIMARY KEY,
  apelido text,
  cliente text,
  endereco text,
  bairro text,
  status_atual text,
  valor_venda_bruto numeric DEFAULT 0,
  dados jsonb NOT NULL,
  updated_at timestamptz DEFAULT now(),
  updated_by text
);

ALTER TABLE public.lazertec_obras ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Acesso total equipe Lazertec" ON public.lazertec_obras;
CREATE POLICY "Acesso total equipe Lazertec"
  ON public.lazertec_obras
  FOR ALL
  USING (true)
  WITH CHECK (true);`;

const STAGES = [
  'Pré-Obra / Projetos',
  'Escavação',
  'Estrutura / Alvenaria',
  'Hidráulica & Elétrica',
  'Revestimento / Vinil',
  'Acabamento / Pedras',
  'Casa de Máquinas',
  'Entrega / Finalizada'
];

const WEATHER_OPTIONS = [
  { id: 'sol', label: 'Sol / Normal' },
  { id: 'nublado', label: 'Nublado' },
  { id: 'chuva', label: 'Chuva (Parada)' }
];

const CONTRACTORS = [
  'Civil / Alvenaria',
  'Hidráulica',
  'Elétrica',
  'Revestimento / Vinil',
  'Acabamento / Pedras',
  'Outros'
];

const ITEM_STATUSES = [
  'A Comprar',
  'Comprado Não Entregue',
  'Entregue'
];

const CHANNELS = [
  'Indicação',
  'Instagram / Tráfego',
  'Arquiteto / Parceiro',
  'Google / Site',
  'Loja / Showroom'
];

// ============================================================================
// UTILITÁRIOS DE FORMATAÇÃO E CÁLCULO
// ============================================================================
const formatBRL = (value) => {
  const num = Number(value) || 0;
  return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
};

const todayISO = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const formatDateBR = (iso) => {
  if (!iso || typeof iso !== 'string') return '-';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
};

const sanitizeSupabaseUrl = (raw) => {
  if (!raw) return '';
  let clean = raw.trim();
  const idx = clean.indexOf('/rest/v1');
  if (idx !== -1) clean = clean.slice(0, idx);
  return clean.replace(/\/+$/, '');
};

const getStatusBadgeClass = (status) => {
  if (status === 'Entregue') {
    return 'bg-emerald-100 text-emerald-800 border-emerald-200';
  }
  if (status === 'Comprado Não Entregue') {
    return 'bg-amber-100 text-amber-800 border-amber-200';
  }
  return 'bg-rose-100 text-rose-800 border-rose-200';
};

const calcContractorBudget = (proj, contractor) => {
  const base = Number(proj?.laborBudgets?.[contractor]) || 0;
  const additives = (proj?.laborAdditives || [])
    .filter((a) => a.contractor === contractor)
    .reduce((acc, a) => acc + (a.type === 'deducao' ? -Math.abs(Number(a.amount) || 0) : Math.abs(Number(a.amount) || 0)), 0);
  const paid = (proj?.laborPayments || [])
    .filter((p) => p.contractor === contractor)
    .reduce((acc, p) => acc + (Number(p.amount) || 0), 0);
  const total = Math.max(0, base + additives);
  const balance = Math.max(0, total - paid);
  const pct = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;
  return { base, additives, total, paid, balance, pct };
};

const calcScheduleMetrics = (proj) => {
  const start = proj?.startDate ? new Date(`${proj.startDate}T00:00:00`) : null;
  const plannedDays = Math.max(1, Number(proj?.plannedDays) || 45);
  let end = proj?.expectedEndDate ? new Date(`${proj.expectedEndDate}T00:00:00`) : null;

  if (start && !end) {
    end = new Date(start.getTime() + plannedDays * 86400000);
  }

  if (!start || Number.isNaN(start.getTime())) {
    return { elapsedDays: 0, totalDays: plannedDays, pct: 0, overdueDays: 0, isOverdue: false };
  }

  const now = new Date();
  const totalDays = end && !Number.isNaN(end.getTime())
    ? Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400000))
    : plannedDays;

  const elapsedDays = Math.max(0, Math.round((now.getTime() - start.getTime()) / 86400000));
  const rawPct = Math.round((elapsedDays / totalDays) * 100);
  const isFinished = proj?.status === 'Entrega / Finalizada';
  const overdueDays = !isFinished && elapsedDays > totalDays ? elapsedDays - totalDays : 0;

  return {
    elapsedDays,
    totalDays,
    pct: isFinished ? 100 : Math.min(100, Math.max(0, rawPct)),
    overdueDays,
    isOverdue: overdueDays > 0
  };
};

const calcProjectMetrics = (proj) => {
  const baseSale = Number(proj?.saleValue) || 0;
  const additives = (proj?.saleAdditives || []).reduce(
    (acc, a) => acc + (a.type === 'deducao' ? -Math.abs(Number(a.amount) || 0) : Math.abs(Number(a.amount) || 0)),
    0
  );
  const totalSale = Math.max(0, baseSale + additives);
  const taxRate = Number(proj?.taxRate) || 0;
  const taxValue = totalSale * (taxRate / 100);
  const netSale = totalSale - taxValue;

  const received = (proj?.receipts || []).reduce((acc, r) => acc + (Number(r.amount) || 0), 0);
  const balanceToReceive = Math.max(0, totalSale - received);
  const receivedPct = totalSale > 0 ? Math.min(100, Math.round((received / totalSale) * 100)) : 0;

  const matCost = (proj?.materials || []).reduce(
    (acc, m) => acc + (Number(m.quantity) || 0) * (Number(m.unitPrice) || 0),
    0
  );
  const eqCost = (proj?.equipments || []).reduce(
    (acc, e) => acc + (Number(e.quantity) || 0) * (Number(e.unitPrice) || 0),
    0
  );
  const labCost = (proj?.laborPayments || []).reduce((acc, l) => acc + (Number(l.amount) || 0), 0);
  const civilLabCost = (proj?.laborPayments || [])
    .filter((l) => l.contractor === 'Civil / Alvenaria')
    .reduce((acc, l) => acc + (Number(l.amount) || 0), 0);

  const totalCost = matCost + eqCost + labCost;
  const costPct = totalSale > 0 ? Math.round((totalCost / totalSale) * 100) : 0;
  const civilCostPct = totalSale > 0 ? Math.round((civilLabCost / totalSale) * 100) : 0;

  const previsaoMaterialApenas = (proj?.materials || [])
    .filter((m) => m.status === 'A Comprar')
    .reduce((acc, m) => acc + (Number(m.quantity) || 0) * (Number(m.unitPrice) || 0), 0);

  const previsaoEquipApenas = (proj?.equipments || [])
    .filter((e) => e.status === 'A Comprar')
    .reduce((acc, e) => acc + (Number(e.quantity) || 0) * (Number(e.unitPrice) || 0), 0);

  const previsaoGastosMaterial = previsaoMaterialApenas + previsaoEquipApenas;

  const totalPlannedLabor = CONTRACTORS.reduce(
    (acc, c) => acc + calcContractorBudget(proj, c).total,
    0
  );
  const previsaoGastosMdo = Math.max(0, totalPlannedLabor - labCost);
  const previsaoGastosTotal = previsaoGastosMaterial + previsaoGastosMdo;

  const schedule = calcScheduleMetrics(proj);
  const profit = netSale - totalCost;
  const marginPct = totalSale > 0 ? Math.round((profit / totalSale) * 100) : 0;

  return {
    baseSale,
    additives,
    totalSale,
    taxRate,
    taxValue,
    netSale,
    received,
    balanceToReceive,
    receivedPct,
    matCost,
    labCost,
    civilLabCost,
    eqCost,
    totalCost,
    costPct,
    civilCostPct,
    previsaoGastosMaterial,
    totalPlannedLabor,
    previsaoGastosMdo,
    previsaoGastosTotal,
    schedule,
    profit,
    marginPct
  };
};

// ============================================================================
// DADOS INICIAIS DE EXEMPLO
// ============================================================================
const createDefaultChecklists = () => [
  { id: 'ck-1', group: 'Pré-Obra', task: 'Conferência de medidas e projeto executivo', done: true, checker: 'Engenharia', checkedAt: '2026-10-05' },
  { id: 'ck-2', group: 'Pré-Obra', task: 'Liberação de acesso / condomínio', done: true, checker: 'Engenharia', checkedAt: '2026-10-06' },
  { id: 'ck-3', group: 'Estrutura', task: 'Escavação e nivelamento do fundo', done: true, checker: 'Mestre', checkedAt: '2026-10-12' },
  { id: 'ck-4', group: 'Estrutura', task: 'Ferragem, radier e impermeabilização', done: false, checker: '', checkedAt: '' },
  { id: 'ck-5', group: 'Instalações', task: 'Teste de estanqueidade hidráulica', done: false, checker: '', checkedAt: '' },
  { id: 'ck-6', group: 'Entrega', task: 'Start-up da casa de máquinas e entrega técnica', done: false, checker: '', checkedAt: '' }
];

const INITIAL_PROJECTS = [
  {
    id: 'obra-alphaville-01',
    nickname: 'Residência Alphaville 12',
    client: 'Carlos Eduardo Mendes',
    phone: '(11) 98765-4321',
    address: 'Al. das Acácias, 245',
    neighborhood: 'Alphaville',
    channel: 'Arquiteto / Parceiro',
    poolSpecs: '8,0m x 4,0m • Alvenaria + Vinil + Prainha + Aquecimento',
    notes: 'Obra em condomínio com horário restrito das 08h às 17h.',
    status: 'Estrutura / Alvenaria',
    weather: 'sol',
    startDate: '2026-10-05',
    plannedDays: 60,
    expectedEndDate: '2026-12-04',
    saleValue: 145000,
    taxRate: 8,
    attachments: {
      contrato: 'Contrato_Alphaville12_Assinado.pdf',
      orcamento: 'Orcamento_Final_Rev3.pdf',
      projetos: 'Projeto_Executivo_Hidraulico.pdf'
    },
    saleAdditives: [
      { id: 'sa-1', date: '2026-10-20', type: 'aditivo', amount: 12500, reference: 'Inclusão de cascata inox e iluminação LED RGB' }
    ],
    receipts: [
      { id: 'rc-1', date: '2026-10-05', description: 'Entrada (40%)', amount: 58000, method: 'PIX' },
      { id: 'rc-2', date: '2026-11-05', description: 'Parcela Estrutura', amount: 42000, method: 'TED' }
    ],
    laborBudgets: {
      'Civil / Alvenaria': 28000,
      'Hidráulica': 6500,
      'Elétrica': 4000,
      'Revestimento / Vinil': 7500,
      'Acabamento / Pedras': 8000,
      'Outros': 2000
    },
    laborAdditives: [
      { id: 'la-1', date: '2026-10-22', contractor: 'Civil / Alvenaria', type: 'aditivo', amount: 3000, reference: 'Base extra para casa de máquinas enterrada' }
    ],
    laborPayments: [
      { id: 'lp-1', date: '2026-10-18', contractor: 'Civil / Alvenaria', description: 'Medição 1 - Escavação e radier', amount: 12000 },
      { id: 'lp-2', date: '2026-11-10', contractor: 'Civil / Alvenaria', description: 'Medição 2 - Alvenaria estrutural', amount: 9000 },
      { id: 'lp-3', date: '2026-11-15', contractor: 'Hidráulica', description: 'Passagem de tubulação primária', amount: 3500 }
    ],
    materials: [
      { id: 'mt-1', date: '2026-10-10', name: 'Blocos estruturais e cimento', supplier: 'Depósito Central', quantity: 1, unitPrice: 14500, status: 'Entregue' },
      { id: 'mt-2', date: '2026-11-08', name: 'Tubos e conexões PVC 50mm', supplier: 'HidraSul', quantity: 1, unitPrice: 4200, status: 'Comprado Não Entregue' },
      { id: 'mt-3', date: '2026-11-20', name: 'Pedra Hijau / Borda atérmica', supplier: 'Pedras Prime', quantity: 42, unitPrice: 280, status: 'A Comprar' }
    ],
    equipments: [
      { id: 'eq-1', date: '2026-10-25', name: 'Filtro + Motobomba 1CV', supplier: 'Sodramar', quantity: 1, unitPrice: 5400, status: 'Entregue' },
      { id: 'eq-2', date: '2026-11-18', name: 'Trocador de Calor Inverter', supplier: 'Nautilus', quantity: 1, unitPrice: 11800, status: 'A Comprar' }
    ],
    checklists: createDefaultChecklists(),
    accountingNotes: [
      { id: 'nf-1', date: '2026-10-06', number: 'NFS-1042', type: 'Serviço', amount: 58000, taxAmount: 4640, attachment: 'NFS_1042.pdf', notes: 'Faturamento entrada' },
      { id: 'nf-2', date: '2026-11-06', number: 'NFE-0388', type: 'Produto', amount: 19900, taxAmount: 1592, attachment: 'NFE_0388.pdf', notes: 'Equipamentos e insumos' }
    ]
  },
  {
    id: 'obra-granjaviana-02',
    nickname: 'Chácara Granja Viana',
    client: 'Fernanda & Roberto Silva',
    phone: '(11) 99123-8877',
    address: 'Rua das Figueiras, 88',
    neighborhood: 'Granja Viana',
    channel: 'Instagram / Tráfego',
    poolSpecs: '6,0m x 3,5m • Pastilha + Spa Integrado',
    notes: 'Cliente acompanha obra aos sábados.',
    status: 'Hidráulica & Elétrica',
    weather: 'nublado',
    startDate: '2026-11-01',
    plannedDays: 55,
    expectedEndDate: '2026-12-26',
    saleValue: 112000,
    taxRate: 8,
    attachments: {
      contrato: 'Contrato_GranjaViana.pdf',
      orcamento: 'Orcamento_Granja.pdf',
      projetos: ''
    },
    saleAdditives: [],
    receipts: [
      { id: 'rc-21', date: '2026-11-02', description: 'Sinal + Início', amount: 50000, method: 'PIX' }
    ],
    laborBudgets: {
      'Civil / Alvenaria': 22000,
      'Hidráulica': 5500,
      'Elétrica': 3500,
      'Revestimento / Vinil': 9000,
      'Acabamento / Pedras': 6000,
      'Outros': 1500
    },
    laborAdditives: [],
    laborPayments: [
      { id: 'lp-21', date: '2026-11-16', contractor: 'Civil / Alvenaria', description: 'Medição 1 - Estrutura', amount: 11000 }
    ],
    materials: [
      { id: 'mt-21', date: '2026-11-05', name: 'Aço CA-50, areia e brita', supplier: 'Construmax', quantity: 1, unitPrice: 12800, status: 'Entregue' },
      { id: 'mt-22', date: '2026-11-22', name: 'Pastilha porcelana azul 5x5', supplier: 'Atlas', quantity: 55, unitPrice: 145, status: 'A Comprar' }
    ],
    equipments: [
      { id: 'eq-21', date: '2026-11-12', name: 'Kit Hidro + Blower Spa', supplier: 'Sodramar', quantity: 1, unitPrice: 4800, status: 'Comprado Não Entregue' }
    ],
    checklists: createDefaultChecklists(),
    accountingNotes: [
      { id: 'nf-21', date: '2026-11-03', number: 'NFS-1051', type: 'Serviço', amount: 50000, taxAmount: 4000, attachment: 'NFS_1051.pdf', notes: 'Sinal contrato' }
    ]
  }
];

const createBlankProject = (nickname, client) => {
  const start = todayISO();
  const endObj = new Date(Date.now() + 60 * 86400000);
  const end = `${endObj.getFullYear()}-${String(endObj.getMonth() + 1).padStart(2, '0')}-${String(endObj.getDate()).padStart(2, '0')}`;
  return {
    id: `obra-${Date.now()}`,
    nickname: nickname.trim() || 'Nova Obra',
    client: client.trim() || 'Cliente a definir',
    phone: '',
    address: '',
    neighborhood: '',
    channel: CHANNELS[0],
    poolSpecs: '',
    notes: '',
    status: STAGES[0],
    weather: 'sol',
    startDate: start,
    plannedDays: 60,
    expectedEndDate: end,
    saleValue: 0,
    taxRate: 8,
    attachments: { contrato: '', orcamento: '', projetos: '' },
    saleAdditives: [],
    receipts: [],
    laborBudgets: CONTRACTORS.reduce((acc, c) => ({ ...acc, [c]: 0 }), {}),
    laborAdditives: [],
    laborPayments: [],
    materials: [],
    equipments: [],
    checklists: createDefaultChecklists().map((c, idx) => ({
      ...c,
      id: `ck-${Date.now()}-${idx}`,
      done: false,
      checker: '',
      checkedAt: ''
    })),
    accountingNotes: []
  };
};

// ============================================================================
// COMPONENTES VISUAIS COMPACTOS (SVG RINGS E GRÁFICOS DA VISÃO GERAL)
// ============================================================================
function MiniRingChart({ value, label, color = '#0ea5e9', subtext }) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  const r = 18;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-12 h-12 flex items-center justify-center">
        <svg className="w-12 h-12 -rotate-90" viewBox="0 0 44 44">
          <circle cx="22" cy="22" r={r} fill="none" stroke="#e2e8f0" strokeWidth="4.5" />
          <circle
            cx="22"
            cy="22"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="4.5"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            strokeLinecap="round"
          />
        </svg>
        <span className="absolute text-[10px] font-black text-slate-800">{pct}%</span>
      </div>
      <span className="text-[9px] font-bold text-slate-600 leading-tight mt-0.5">{label}</span>
      {subtext && <span className="text-[8px] text-slate-400 leading-tight">{subtext}</span>}
    </div>
  );
}

function PortfolioChartsStrip({ projects }) {
  const [revenueSource, setRevenueSource] = useState('receipts'); // 'receipts' | 'notes'

  const monthNames = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const formatCompactK = (v) => {
    const n = Number(v) || 0;
    if (n >= 1000) return `${(n / 1000).toFixed(n >= 100000 ? 0 : 1).replace('.', ',')}k`;
    return `${Math.round(n)}`;
  };

  const monthlyData = useMemo(() => {
    const buckets = {};
    const ensureBucket = (dateStr) => {
      if (!dateStr || typeof dateStr !== 'string' || dateStr.length < 7) return null;
      const key = dateStr.slice(0, 7);
      if (!/^\d{4}-\d{2}$/.test(key)) return null;
      if (!buckets[key]) {
        const [y, m] = key.split('-');
        const mIdx = Math.max(0, Math.min(11, Number(m) - 1));
        buckets[key] = {
          key,
          label: `${monthNames[mIdx]}/${y.slice(2)}`,
          faturamento: 0,
          despesas: 0
        };
      }
      return buckets[key];
    };

    projects.forEach((p) => {
      const revList = revenueSource === 'notes' ? p.accountingNotes || [] : p.receipts || [];
      revList.forEach((r) => {
        const b = ensureBucket(r.date || p.startDate);
        if (b) b.faturamento += Number(r.amount) || 0;
      });

      (p.laborPayments || []).forEach((l) => {
        const b = ensureBucket(l.date || p.startDate);
        if (b) b.despesas += Number(l.amount) || 0;
      });

      (p.materials || []).forEach((m) => {
        const b = ensureBucket(m.date || p.startDate);
        if (b) b.despesas += (Number(m.quantity) || 0) * (Number(m.unitPrice) || 0);
      });

      (p.equipments || []).forEach((e) => {
        const b = ensureBucket(e.date || p.startDate);
        if (b) b.despesas += (Number(e.quantity) || 0) * (Number(e.unitPrice) || 0);
      });
    });

    return Object.values(buckets).sort((a, b) => a.key.localeCompare(b.key)).slice(-8);
  }, [projects, revenueSource]);

  const maxMonthlyVal = Math.max(1, ...monthlyData.map((d) => Math.max(d.faturamento, d.despesas)));

  const chartRows = projects.map((p) => {
    const m = calcProjectMetrics(p);
    return {
      id: p.id,
      name: p.nickname,
      sale: m.totalSale,
      received: m.received,
      costs: m.totalCost
    };
  });

  const maxVal = Math.max(1, ...chartRows.map((r) => Math.max(r.sale, r.received, r.costs)));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
      {/* GRÁFICO DE BARRAS MENSAL: FATURAMENTO × DESPESAS */}
      <div className="bg-white rounded-lg border border-slate-200 p-2.5 shadow-sm flex flex-col justify-between">
        <div className="flex flex-wrap items-center justify-between gap-1.5 mb-2">
          <div className="flex items-center gap-2">
            <h3 className="text-[11px] font-black text-slate-900">
              Faturamento × Despesas (Mensal)
            </h3>
            <div className="inline-flex rounded border border-slate-200 overflow-hidden text-[9px] font-bold">
              <button
                type="button"
                onClick={() => setRevenueSource('receipts')}
                className={`px-1.5 py-0.5 ${
                  revenueSource === 'receipts'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                Recebimentos
              </button>
              <button
                type="button"
                onClick={() => setRevenueSource('notes')}
                className={`px-1.5 py-0.5 ${
                  revenueSource === 'notes'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                NFs
              </button>
            </div>
          </div>
          <div className="flex items-center gap-2.5 text-[9px] font-bold text-slate-600">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-sm bg-emerald-500 inline-block" /> Faturamento
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-sm bg-rose-500 inline-block" /> Despesas
            </span>
          </div>
        </div>

        {monthlyData.length === 0 ? (
          <p className="text-[10px] text-slate-400 py-8 text-center">
            Sem lançamentos mensais com data cadastrada.
          </p>
        ) : (
          <div className="h-40 flex items-end justify-around gap-2 pt-4 pb-1 px-1 border-b border-slate-100">
            {monthlyData.map((d) => {
              const revH = Math.max(d.faturamento > 0 ? 6 : 0, Math.round((d.faturamento / maxMonthlyVal) * 100));
              const expH = Math.max(d.despesas > 0 ? 6 : 0, Math.round((d.despesas / maxMonthlyVal) * 100));
              return (
                <div
                  key={d.key}
                  className="flex-1 max-w-[68px] h-full flex flex-col items-center justify-end gap-1"
                  title={`${d.label} • Faturamento: ${formatBRL(d.faturamento)} | Despesas: ${formatBRL(d.despesas)}`}
                >
                  <div className="w-full flex-1 flex items-end justify-center gap-1">
                    <div className="flex-1 h-full flex flex-col items-center justify-end">
                      {d.faturamento > 0 && (
                        <span className="text-[8px] font-bold text-emerald-700 leading-none mb-0.5">
                          {formatCompactK(d.faturamento)}
                        </span>
                      )}
                      <div
                        className="w-full max-w-[20px] bg-emerald-500 rounded-t transition-all"
                        style={{ height: `${revH}%` }}
                      />
                    </div>
                    <div className="flex-1 h-full flex flex-col items-center justify-end">
                      {d.despesas > 0 && (
                        <span className="text-[8px] font-bold text-rose-600 leading-none mb-0.5">
                          {formatCompactK(d.despesas)}
                        </span>
                      )}
                      <div
                        className="w-full max-w-[20px] bg-rose-500 rounded-t transition-all"
                        style={{ height: `${expH}%` }}
                      />
                    </div>
                  </div>
                  <span className="text-[9px] font-extrabold text-slate-600 leading-none">
                    {d.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* COMPARATIVO FINANCEIRO POR OBRA */}
      <div className="bg-white rounded-lg border border-slate-200 p-2.5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <h3 className="text-[11px] font-black text-slate-900">
            Comparativo Financeiro por Obra
          </h3>
          <div className="flex items-center gap-2.5 text-[9px] font-bold text-slate-600">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-sm bg-slate-800 inline-block" /> Venda
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-sm bg-emerald-500 inline-block" /> Recebido
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-sm bg-amber-500 inline-block" /> Custos
            </span>
          </div>
        </div>

        {chartRows.length === 0 ? (
          <p className="text-[10px] text-slate-400">Nenhuma obra cadastrada.</p>
        ) : (
          <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
            {chartRows.map((row) => (
              <div key={row.id} className="space-y-0.5">
                <div className="flex items-center justify-between text-[10px] font-bold">
                  <span className="text-slate-800 truncate max-w-[45%]">{row.name}</span>
                  <span className="text-[9px] text-slate-500 shrink-0">
                    Venda {formatBRL(row.sale)} • Rec {formatBRL(row.received)} • Custo {formatBRL(row.costs)}
                  </span>
                </div>
                <div className="space-y-0.5">
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-slate-800 rounded-full"
                      style={{ width: `${Math.min(100, (row.sale / maxVal) * 100)}%` }}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full"
                        style={{ width: `${Math.min(100, (row.received / maxVal) * 100)}%` }}
                      />
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-500 rounded-full"
                        style={{ width: `${Math.min(100, (row.costs / maxVal) * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// ABAS INTERNAS DA OBRA
// ============================================================================
function TabOnePage({ project, updateProject, onNavigate }) {
  const m = calcProjectMetrics(project);
  const doneChecks = (project.checklists || []).filter((c) => c.done).length;
  const totalChecks = (project.checklists || []).length;
  const checkPct = totalChecks > 0 ? Math.round((doneChecks / totalChecks) * 100) : 0;

  return (
    <div className="space-y-2.5">
      {/* 6 KPIs COMPACTOS NO TOPO */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        <div className="bg-white border border-slate-200 rounded-lg p-2">
          <p className="text-[9px] font-bold uppercase text-slate-500">Venda Bruta</p>
          <p className="text-sm font-black text-slate-900">{formatBRL(m.totalSale)}</p>
          <p className="text-[9px] text-slate-400">Líq: {formatBRL(m.netSale)}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-2">
          <p className="text-[9px] font-bold uppercase text-emerald-700">Recebido</p>
          <p className="text-sm font-black text-emerald-700">{formatBRL(m.received)}</p>
          <p className="text-[9px] text-emerald-600">{m.receivedPct}% da venda</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-2">
          <p className="text-[9px] font-bold uppercase text-sky-700">Saldo a Receber</p>
          <p className="text-sm font-black text-sky-700">{formatBRL(m.balanceToReceive)}</p>
          <p className="text-[9px] text-slate-400">{100 - m.receivedPct}% restante</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-2">
          <p className="text-[9px] font-bold uppercase text-amber-700">Total Custos</p>
          <p className="text-sm font-black text-slate-900">{formatBRL(m.totalCost)}</p>
          <p className="text-[9px] text-amber-700">{m.costPct}% venda • Civil {m.civilCostPct}%</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-2">
          <p className="text-[9px] font-bold uppercase text-slate-500">Margem Est.</p>
          <p className={`text-sm font-black ${m.profit >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
            {formatBRL(m.profit)}
          </p>
          <p className="text-[9px] text-slate-400">{m.marginPct}% s/ venda</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-2">
          <p className="text-[9px] font-bold uppercase text-slate-500">Prazo</p>
          <p className={`text-sm font-black ${m.schedule.isOverdue ? 'text-rose-600' : 'text-slate-900'}`}>
            {m.schedule.pct}%
          </p>
          <p className="text-[9px] text-slate-400">
            {m.schedule.isOverdue ? `Atraso ${m.schedule.overdueDays}d` : `${m.schedule.elapsedDays}/${m.schedule.totalDays}d`}
          </p>
        </div>
      </div>

      {/* 3 COLUNAS ONE-PAGE */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-2.5">
        {/* COLUNA 1: STATUS, CLIMA, CHECKLIST E PREVISÕES */}
        <div className="space-y-2.5">
          <div className="bg-white border border-slate-200 rounded-lg p-2.5 space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-[11px] font-black text-slate-900">Andamento & Clima</h4>
              <button
                type="button"
                onClick={() => onNavigate('cadastro')}
                className="text-[10px] font-bold text-sky-600 hover:underline"
              >
                Dados Cadastrais →
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <label className="text-[9px] font-bold text-slate-500">Etapa Atual</label>
                <select
                  value={project.status}
                  onChange={(e) => updateProject({ status: e.target.value })}
                  className="w-full text-[11px] font-semibold border border-slate-200 rounded px-2 py-1 bg-slate-50"
                >
                  {STAGES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[9px] font-bold text-slate-500">Clima na Obra</label>
                <select
                  value={project.weather || 'sol'}
                  onChange={(e) => updateProject({ weather: e.target.value })}
                  className="w-full text-[11px] font-semibold border border-slate-200 rounded px-2 py-1 bg-slate-50"
                >
                  {WEATHER_OPTIONS.map((w) => (
                    <option key={w.id} value={w.id}>{w.label}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="text-[10px] text-slate-600 flex flex-wrap gap-x-3 gap-y-0.5 pt-1 border-t border-slate-100">
              <span><strong>Início:</strong> {formatDateBR(project.startDate)}</span>
              <span><strong>Prev. Entrega:</strong> {formatDateBR(project.expectedEndDate)}</span>
            </div>
          </div>

          {/* PREVISÃO DE GASTOS */}
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-2.5 space-y-1.5">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <p className="text-[8px] font-extrabold uppercase text-amber-800">
                  Prev. Gastos Material
                </p>
                <p className="text-xs font-black text-slate-900">
                  {formatBRL(m.previsaoGastosMaterial)}
                </p>
              </div>
              <div className="border-l border-amber-200 pl-2">
                <p className="text-[8px] font-extrabold uppercase text-amber-800">
                  Prev. Gastos MDO
                </p>
                <p className="text-xs font-black text-slate-900">
                  {formatBRL(m.previsaoGastosMdo)}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-between border-t border-amber-200 pt-1">
              <span className="text-[9px] font-extrabold uppercase text-amber-900">
                Prev. Gastos Totais (Mat + MDO)
              </span>
              <span className="text-xs font-black text-amber-950">
                {formatBRL(m.previsaoGastosTotal)}
              </span>
            </div>
          </div>

          {/* CHECKLIST RESUMO */}
          <div className="bg-white border border-slate-200 rounded-lg p-2.5 space-y-1.5">
            <div className="flex items-center justify-between">
              <h4 className="text-[11px] font-black text-slate-900">
                Checklist ({doneChecks}/{totalChecks})
              </h4>
              <button
                type="button"
                onClick={() => onNavigate('checklists')}
                className="text-[10px] font-bold text-sky-600 hover:underline"
              >
                Abrir →
              </button>
            </div>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${checkPct}%` }} />
            </div>
            <div className="space-y-1 max-h-28 overflow-y-auto">
              {(project.checklists || []).slice(0, 5).map((ck) => (
                <div key={ck.id} className="flex items-center justify-between text-[10px] gap-1">
                  <span className={`truncate ${ck.done ? 'line-through text-slate-400' : 'text-slate-700'}`}>
                    {ck.done ? '✓' : '○'} {ck.task}
                  </span>
                  {ck.checker && <span className="text-[9px] text-slate-400 shrink-0">{ck.checker}</span>}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* COLUNA 2: MÃO DE OBRA POR EMPREITEIRO */}
        <div className="bg-white border border-slate-200 rounded-lg p-2.5 space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-[11px] font-black text-slate-900">Mão de Obra por Empreiteiro</h4>
            <button
              type="button"
              onClick={() => onNavigate('mao_de_obra')}
              className="text-[10px] font-bold text-sky-600 hover:underline"
            >
              Lançar →
            </button>
          </div>
          <div className="space-y-2">
            {CONTRACTORS.map((c) => {
              const b = calcContractorBudget(project, c);
              if (b.total === 0 && b.paid === 0) return null;
              return (
                <div key={c} className="space-y-0.5">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-bold text-slate-800">{c}</span>
                    <span className="text-slate-600">
                      Pago {formatBRL(b.paid)} / <strong>{formatBRL(b.total)}</strong>
                    </span>
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-sky-600 rounded-full" style={{ width: `${b.pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* COLUNA 3: MATERIAIS, EQUIPAMENTOS E RECEBIMENTOS */}
        <div className="space-y-2.5">
          <div className="bg-white border border-slate-200 rounded-lg p-2.5 space-y-1.5">
            <div className="flex items-center justify-between">
              <h4 className="text-[11px] font-black text-slate-900">Materiais & Equipamentos</h4>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate('materiais')}
                  className="text-[10px] font-bold text-sky-600 hover:underline"
                >
                  Mat →
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('equipamentos')}
                  className="text-[10px] font-bold text-sky-600 hover:underline"
                >
                  Equip →
                </button>
              </div>
            </div>
            <div className="space-y-1 max-h-36 overflow-y-auto">
              {[...(project.materials || []), ...(project.equipments || [])].slice(0, 6).map((item) => (
                <div key={item.id} className="flex items-center justify-between text-[10px] gap-1 border-b border-slate-50 pb-1">
                  <span className="truncate text-slate-700 font-medium">{item.name}</span>
                  <span className={`px-1.5 py-0.5 rounded border text-[8px] font-bold shrink-0 ${getStatusBadgeClass(item.status)}`}>
                    {item.status}
                  </span>
                </div>
              ))}
              {(project.materials || []).length === 0 && (project.equipments || []).length === 0 && (
                <p className="text-[10px] text-slate-400">Nenhum item cadastrado.</p>
              )}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-2.5 space-y-1.5">
            <div className="flex items-center justify-between">
              <h4 className="text-[11px] font-black text-slate-900">Últimos Recebimentos</h4>
              <button
                type="button"
                onClick={() => onNavigate('venda')}
                className="text-[10px] font-bold text-sky-600 hover:underline"
              >
                Vendas →
              </button>
            </div>
            <div className="space-y-1 max-h-28 overflow-y-auto">
              {(project.receipts || []).slice(0, 4).map((r) => (
                <div key={r.id} className="flex items-center justify-between text-[10px]">
                  <span className="text-slate-700 truncate">
                    {formatDateBR(r.date)} • {r.description}
                  </span>
                  <span className="font-bold text-emerald-700 shrink-0">{formatBRL(r.amount)}</span>
                </div>
              ))}
              {(project.receipts || []).length === 0 && (
                <p className="text-[10px] text-slate-400">Nenhum recebimento lançado.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function TabDadosCadastrais({ project, updateProject }) {
  const schedule = calcScheduleMetrics(project);

  const handleStartOrDaysChange = (newStart, newDays) => {
    const patch = { startDate: newStart, plannedDays: Number(newDays) || 0 };
    if (newStart && Number(newDays) > 0) {
      const s = new Date(`${newStart}T00:00:00`);
      if (!Number.isNaN(s.getTime())) {
        const e = new Date(s.getTime() + Number(newDays) * 86400000);
        patch.expectedEndDate = `${e.getFullYear()}-${String(e.getMonth() + 1).padStart(2, '0')}-${String(e.getDate()).padStart(2, '0')}`;
      }
    }
    updateProject(patch);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
      {/* DADOS ACORDADOS NA VENDA */}
      <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2.5">
        <h3 className="text-xs font-black text-slate-900 uppercase tracking-wide border-b border-slate-100 pb-1.5">
          Dados Acordados na Venda
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <label className="text-[10px] font-bold text-slate-600">Apelido da Obra</label>
            <input
              type="text"
              value={project.nickname || ''}
              onChange={(e) => updateProject({ nickname: e.target.value })}
              className="w-full text-xs border border-slate-200 rounded px-2 py-1.5"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-600">Nome do Cliente</label>
            <input
              type="text"
              value={project.client || ''}
              onChange={(e) => updateProject({ client: e.target.value })}
              className="w-full text-xs border border-slate-200 rounded px-2 py-1.5"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-600">Telefone / WhatsApp</label>
            <input
              type="text"
              value={project.phone || ''}
              onChange={(e) => updateProject({ phone: e.target.value })}
              className="w-full text-xs border border-slate-200 rounded px-2 py-1.5"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-600">Canal Comercial</label>
            <select
              value={project.channel || CHANNELS[0]}
              onChange={(e) => updateProject({ channel: e.target.value })}
              className="w-full text-xs border border-slate-200 rounded px-2 py-1.5 bg-white"
            >
              {CHANNELS.map((ch) => (
                <option key={ch} value={ch}>{ch}</option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="text-[10px] font-bold text-slate-600">Endereço da Obra</label>
            <input
              type="text"
              value={project.address || ''}
              onChange={(e) => updateProject({ address: e.target.value })}
              className="w-full text-xs border border-slate-200 rounded px-2 py-1.5"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-600">Bairro / Condomínio</label>
            <input
              type="text"
              value={project.neighborhood || ''}
              onChange={(e) => updateProject({ neighborhood: e.target.value })}
              className="w-full text-xs border border-slate-200 rounded px-2 py-1.5"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-600">Especificação da Piscina</label>
            <input
              type="text"
              value={project.poolSpecs || ''}
              onChange={(e) => updateProject({ poolSpecs: e.target.value })}
              placeholder="Ex: 8x4m, vinil, prainha, aquecimento"
              className="w-full text-xs border border-slate-200 rounded px-2 py-1.5"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-[10px] font-bold text-slate-600">Observações Gerais / Regras</label>
            <textarea
              rows={3}
              value={project.notes || ''}
              onChange={(e) => updateProject({ notes: e.target.value })}
              className="w-full text-xs border border-slate-200 rounded px-2 py-1.5"
            />
          </div>
        </div>
      </div>

      {/* PRAZO ACORDADO */}
      <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-3">
        <h3 className="text-xs font-black text-slate-900 uppercase tracking-wide border-b border-slate-100 pb-1.5">
          Prazo Acordado & Cronograma
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div>
            <label className="text-[10px] font-bold text-slate-600">Data de Início</label>
            <input
              type="date"
              value={project.startDate || ''}
              onChange={(e) => handleStartOrDaysChange(e.target.value, project.plannedDays)}
              className="w-full text-xs border border-slate-200 rounded px-2 py-1.5"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-600">Prazo Acordado (dias)</label>
            <input
              type="number"
              min="1"
              value={project.plannedDays || 60}
              onChange={(e) => handleStartOrDaysChange(project.startDate, e.target.value)}
              className="w-full text-xs border border-slate-200 rounded px-2 py-1.5"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-600">Previsão de Entrega</label>
            <input
              type="date"
              value={project.expectedEndDate || ''}
              onChange={(e) => updateProject({ expectedEndDate: e.target.value })}
              className="w-full text-xs border border-slate-200 rounded px-2 py-1.5"
            />
          </div>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-slate-700">Evolução do Prazo</span>
            <span className={schedule.isOverdue ? 'text-rose-600' : 'text-sky-700'}>
              {schedule.pct}% ({schedule.elapsedDays} de {schedule.totalDays} dias)
            </span>
          </div>
          <div className="h-2.5 bg-slate-200 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full ${schedule.isOverdue ? 'bg-rose-500' : 'bg-sky-600'}`}
              style={{ width: `${schedule.pct}%` }}
            />
          </div>
          {schedule.isOverdue && (
            <p className="text-[11px] font-bold text-rose-600 flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5" /> Obra com {schedule.overdueDays} dias além do prazo previsto.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function TabVenda({ project, updateProject }) {
  const m = calcProjectMetrics(project);

  // Form Aditivo Venda
  const [saleAdd, setSaleAdd] = useState({ date: todayISO(), type: 'aditivo', amount: '', reference: '' });
  // Form Recebimento
  const [receipt, setReceipt] = useState({ date: todayISO(), description: '', amount: '', method: 'PIX' });
  // Form Aditivo Empreiteiro
  const [labAdd, setLabAdd] = useState({
    date: todayISO(),
    contractor: CONTRACTORS[0],
    type: 'aditivo',
    amount: '',
    reference: ''
  });

  const handleAttachment = (field, file) => {
    if (!file) return;
    updateProject({
      attachments: { ...(project.attachments || {}), [field]: file.name }
    });
  };

  const addSaleAdditive = (e) => {
    e.preventDefault();
    if (!saleAdd.amount || !saleAdd.reference.trim()) return;
    const next = [
      ...(project.saleAdditives || []),
      { id: `sa-${Date.now()}`, ...saleAdd, amount: Number(saleAdd.amount) || 0 }
    ];
    updateProject({ saleAdditives: next });
    setSaleAdd({ date: todayISO(), type: 'aditivo', amount: '', reference: '' });
  };

  const addReceipt = (e) => {
    e.preventDefault();
    if (!receipt.amount || !receipt.description.trim()) return;
    const next = [
      ...(project.receipts || []),
      { id: `rc-${Date.now()}`, ...receipt, amount: Number(receipt.amount) || 0 }
    ];
    updateProject({ receipts: next });
    setReceipt({ date: todayISO(), description: '', amount: '', method: 'PIX' });
  };

  const addLaborAdditive = (e) => {
    e.preventDefault();
    if (!labAdd.amount || !labAdd.reference.trim()) return;
    const next = [
      ...(project.laborAdditives || []),
      { id: `la-${Date.now()}`, ...labAdd, amount: Number(labAdd.amount) || 0 }
    ];
    updateProject({ laborAdditives: next });
    setLabAdd({ date: todayISO(), contractor: labAdd.contractor, type: 'aditivo', amount: '', reference: '' });
  };

  return (
    <div className="space-y-3">
      {/* BLOCO 1: VALORES DA VENDA, IMPOSTOS E ANEXOS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2.5">
          <h3 className="text-xs font-black text-slate-900 uppercase border-b border-slate-100 pb-1.5">
            Valores da Venda & Impostos
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <div>
              <label className="text-[10px] font-bold text-slate-600">Valor Contrato Base (R$)</label>
              <input
                type="number"
                value={project.saleValue || ''}
                onChange={(e) => updateProject({ saleValue: Number(e.target.value) || 0 })}
                className="w-full text-xs font-bold border border-slate-200 rounded px-2 py-1.5"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-600">Imposto Previsto (%)</label>
              <input
                type="number"
                step="0.5"
                value={project.taxRate ?? 8}
                onChange={(e) => updateProject({ taxRate: Number(e.target.value) || 0 })}
                className="w-full text-xs font-bold border border-slate-200 rounded px-2 py-1.5"
              />
            </div>
            <div className="bg-slate-50 rounded p-1.5 border border-slate-200">
              <p className="text-[9px] font-bold text-slate-500">Venda Total (c/ Aditivos)</p>
              <p className="text-xs font-black text-slate-900">{formatBRL(m.totalSale)}</p>
              <p className="text-[9px] text-slate-500">Líq: {formatBRL(m.netSale)}</p>
            </div>
          </div>

          {/* ANEXOS: CONTRATO, ORÇAMENTO E PROJETOS */}
          <div className="pt-2 border-t border-slate-100">
            <p className="text-[10px] font-extrabold text-slate-700 mb-1.5">Anexos da Venda</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {[
                { key: 'contrato', label: 'Contrato' },
                { key: 'orcamento', label: 'Orçamento' },
                { key: 'projetos', label: 'Projetos' }
              ].map((doc) => (
                <label
                  key={doc.key}
                  className="flex flex-col justify-between border border-dashed border-slate-300 rounded-md p-2 cursor-pointer hover:bg-slate-50"
                >
                  <span className="text-[10px] font-bold text-slate-700 flex items-center gap-1">
                    <Paperclip className="w-3 h-3 text-sky-600" /> {doc.label}
                  </span>
                  <span className="text-[9px] text-slate-500 truncate mt-1">
                    {project.attachments?.[doc.key] || 'Clique para anexar PDF/img'}
                  </span>
                  <input
                    type="file"
                    className="hidden"
                    onChange={(e) => handleAttachment(doc.key, e.target.files?.[0])}
                  />
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* ADITIVOS E DEDUÇÕES DA VENDA */}
        <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2">
          <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
            <h3 className="text-xs font-black text-slate-900 uppercase">
              Aditivos & Deduções da Venda
            </h3>
            <span className={`text-xs font-black ${m.additives >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
              Saldo: {formatBRL(m.additives)}
            </span>
          </div>
          <form onSubmit={addSaleAdditive} className="grid grid-cols-2 sm:grid-cols-12 gap-1.5">
            <input
              type="date"
              value={saleAdd.date}
              onChange={(e) => setSaleAdd({ ...saleAdd, date: e.target.value })}
              className="sm:col-span-3 text-[11px] border border-slate-200 rounded px-1.5 py-1"
            />
            <select
              value={saleAdd.type}
              onChange={(e) => setSaleAdd({ ...saleAdd, type: e.target.value })}
              className="sm:col-span-2 text-[11px] border border-slate-200 rounded px-1 py-1 bg-white"
            >
              <option value="aditivo">+ Aditivo</option>
              <option value="deducao">- Dedução</option>
            </select>
            <input
              type="number"
              placeholder="Valor R$"
              value={saleAdd.amount}
              onChange={(e) => setSaleAdd({ ...saleAdd, amount: e.target.value })}
              className="sm:col-span-2 text-[11px] border border-slate-200 rounded px-1.5 py-1"
            />
            <input
              type="text"
              placeholder="Referência / Motivo"
              value={saleAdd.reference}
              onChange={(e) => setSaleAdd({ ...saleAdd, reference: e.target.value })}
              className="col-span-2 sm:col-span-4 text-[11px] border border-slate-200 rounded px-1.5 py-1"
            />
            <button
              type="submit"
              className="col-span-2 sm:col-span-1 bg-slate-900 text-white rounded text-xs font-bold py-1 flex items-center justify-center hover:bg-slate-800"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </form>
          <div className="space-y-1 max-h-32 overflow-y-auto">
            {(project.saleAdditives || []).map((a) => (
              <div key={a.id} className="flex items-center justify-between text-[11px] bg-slate-50 px-2 py-1 rounded">
                <div className="truncate pr-2">
                  <span className="text-slate-400 mr-1.5">{formatDateBR(a.date)}</span>
                  <span className="font-semibold text-slate-800">{a.reference}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`font-black ${a.type === 'deducao' ? 'text-rose-600' : 'text-emerald-700'}`}>
                    {a.type === 'deducao' ? '-' : '+'}{formatBRL(a.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateProject({ saleAdditives: (project.saleAdditives || []).filter((x) => x.id !== a.id) })
                    }
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
            {(project.saleAdditives || []).length === 0 && (
              <p className="text-[10px] text-slate-400">Nenhum aditivo ou dedução lançado.</p>
            )}
          </div>
        </div>
      </div>

      {/* BLOCO 2: RECEBIMENTOS DO CLIENTE */}
      <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
          <h3 className="text-xs font-black text-slate-900 uppercase">Recebimentos do Cliente</h3>
          <div className="flex items-center gap-3 text-[11px] font-bold">
            <span className="text-emerald-700">Recebido: {formatBRL(m.received)} ({m.receivedPct}%)</span>
            <span className="text-sky-700">Saldo: {formatBRL(m.balanceToReceive)}</span>
          </div>
        </div>
        <form onSubmit={addReceipt} className="grid grid-cols-2 sm:grid-cols-12 gap-1.5">
          <input
            type="date"
            value={receipt.date}
            onChange={(e) => setReceipt({ ...receipt, date: e.target.value })}
            className="sm:col-span-2 text-xs border border-slate-200 rounded px-2 py-1"
          />
          <input
            type="text"
            placeholder="Descrição (Ex: Entrada 40%, Parcela 2)"
            value={receipt.description}
            onChange={(e) => setReceipt({ ...receipt, description: e.target.value })}
            className="col-span-2 sm:col-span-5 text-xs border border-slate-200 rounded px-2 py-1"
          />
          <select
            value={receipt.method}
            onChange={(e) => setReceipt({ ...receipt, method: e.target.value })}
            className="sm:col-span-2 text-xs border border-slate-200 rounded px-2 py-1 bg-white"
          >
            <option>PIX</option>
            <option>TED</option>
            <option>Boleto</option>
            <option>Cartão</option>
            <option>Dinheiro</option>
          </select>
          <input
            type="number"
            placeholder="Valor R$"
            value={receipt.amount}
            onChange={(e) => setReceipt({ ...receipt, amount: e.target.value })}
            className="sm:col-span-2 text-xs border border-slate-200 rounded px-2 py-1"
          />
          <button
            type="submit"
            className="col-span-2 sm:col-span-1 bg-emerald-600 text-white rounded text-xs font-bold py-1 hover:bg-emerald-700"
          >
            + Add
          </button>
        </form>
        <div className="overflow-x-auto">
          <table className="w-full text-[11px]">
            <thead>
              <tr className="text-left text-slate-500 border-b border-slate-100">
                <th className="py-1">Data</th>
                <th className="py-1">Descrição</th>
                <th className="py-1">Forma</th>
                <th className="py-1 text-right">Valor</th>
                <th className="py-1 w-8"></th>
              </tr>
            </thead>
            <tbody>
              {(project.receipts || []).map((r) => (
                <tr key={r.id} className="border-b border-slate-50">
                  <td className="py-1 text-slate-500">{formatDateBR(r.date)}</td>
                  <td className="py-1 font-semibold text-slate-800">{r.description}</td>
                  <td className="py-1 text-slate-500">{r.method}</td>
                  <td className="py-1 text-right font-black text-emerald-700">{formatBRL(r.amount)}</td>
                  <td className="py-1 text-right">
                    <button
                      type="button"
                      onClick={() => updateProject({ receipts: (project.receipts || []).filter((x) => x.id !== r.id) })}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* BLOCO 3: VALOR NEGOCIADO POR EMPREITEIRO + ADITIVOS POR EMPREITEIRO */}
      <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
          <h3 className="text-xs font-black text-slate-900 uppercase">
            Valor Negociado por Empreiteiro (Orçamento Mão de Obra)
          </h3>
          <span className="text-xs font-black text-slate-900">
            Total Orçado MDO: {formatBRL(m.totalPlannedLabor)}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {CONTRACTORS.map((c) => {
            const cb = calcContractorBudget(project, c);
            return (
              <div key={c} className="bg-slate-50 border border-slate-200 rounded p-2 space-y-1">
                <label className="text-[10px] font-bold text-slate-700 block truncate" title={c}>{c}</label>
                <input
                  type="number"
                  value={project.laborBudgets?.[c] ?? 0}
                  onChange={(e) =>
                    updateProject({
                      laborBudgets: { ...(project.laborBudgets || {}), [c]: Number(e.target.value) || 0 }
                    })
                  }
                  className="w-full text-xs font-bold border border-slate-200 rounded px-1.5 py-1 bg-white"
                />
                {cb.additives !== 0 && (
                  <p className="text-[9px] font-bold text-amber-700">
                    Adit: {cb.additives >= 0 ? '+' : ''}{formatBRL(cb.additives)} • Tot: {formatBRL(cb.total)}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* ADITIVOS POR EMPREITEIRO */}
        <div className="pt-2 border-t border-slate-100 space-y-2">
          <h4 className="text-[11px] font-black text-slate-800">
            Aditivos / Deduções por Empreiteiro
          </h4>
          <form onSubmit={addLaborAdditive} className="grid grid-cols-2 sm:grid-cols-12 gap-1.5">
            <input
              type="date"
              value={labAdd.date}
              onChange={(e) => setLabAdd({ ...labAdd, date: e.target.value })}
              className="sm:col-span-2 text-xs border border-slate-200 rounded px-1.5 py-1"
            />
            <select
              value={labAdd.contractor}
              onChange={(e) => setLabAdd({ ...labAdd, contractor: e.target.value })}
              className="sm:col-span-3 text-xs border border-slate-200 rounded px-1.5 py-1 bg-white"
            >
              {CONTRACTORS.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select
              value={labAdd.type}
              onChange={(e) => setLabAdd({ ...labAdd, type: e.target.value })}
              className="sm:col-span-2 text-xs border border-slate-200 rounded px-1.5 py-1 bg-white"
            >
              <option value="aditivo">+ Aditivo</option>
              <option value="deducao">- Dedução</option>
            </select>
            <input
              type="number"
              placeholder="Valor R$"
              value={labAdd.amount}
              onChange={(e) => setLabAdd({ ...labAdd, amount: e.target.value })}
              className="sm:col-span-2 text-xs border border-slate-200 rounded px-1.5 py-1"
            />
            <input
              type="text"
              placeholder="Referência"
              value={labAdd.reference}
              onChange={(e) => setLabAdd({ ...labAdd, reference: e.target.value })}
              className="col-span-2 sm:col-span-2 text-xs border border-slate-200 rounded px-1.5 py-1"
            />
            <button
              type="submit"
              className="col-span-2 sm:col-span-1 bg-slate-900 text-white rounded text-xs font-bold py-1 hover:bg-slate-800"
            >
              + Add
            </button>
          </form>

          <div className="space-y-1">
            {(project.laborAdditives || []).map((a) => (
              <div key={a.id} className="flex items-center justify-between text-[11px] bg-amber-50/70 border border-amber-100 px-2 py-1 rounded">
                <div className="truncate pr-2">
                  <span className="text-slate-400 mr-1.5">{formatDateBR(a.date)}</span>
                  <span className="font-bold text-slate-900 mr-1.5">[{a.contractor}]</span>
                  <span className="text-slate-700">{a.reference}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`font-black ${a.type === 'deducao' ? 'text-rose-600' : 'text-amber-800'}`}>
                    {a.type === 'deducao' ? '-' : '+'}{formatBRL(a.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateProject({ laborAdditives: (project.laborAdditives || []).filter((x) => x.id !== a.id) })
                    }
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
    </div>
  );
}

function TabMaoDeObra({ project, updateProject }) {
  const [form, setForm] = useState({
    date: todayISO(),
    contractor: CONTRACTORS[0],
    description: '',
    amount: ''
  });

  const handleAdd = (e) => {
    e.preventDefault();
    if (!form.amount || !form.description.trim()) return;
    const next = [
      ...(project.laborPayments || []),
      { id: `lp-${Date.now()}`, ...form, amount: Number(form.amount) || 0 }
    ];
    updateProject({ laborPayments: next });
    setForm({ date: todayISO(), contractor: form.contractor, description: '', amount: '' });
  };

  return (
    <div className="space-y-3">
      {/* RESUMO POR EMPREITEIRO */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {CONTRACTORS.map((c) => {
          const b = calcContractorBudget(project, c);
          return (
            <div key={c} className="bg-white border border-slate-200 rounded-lg p-2 space-y-1">
              <p className="text-[10px] font-black text-slate-800 truncate" title={c}>{c}</p>
              <div className="text-[10px] space-y-0.5">
                <div className="flex justify-between text-slate-500">
                  <span>Orçado:</span>
                  <span className="font-bold text-slate-800">{formatBRL(b.total)}</span>
                </div>
                <div className="flex justify-between text-emerald-700">
                  <span>Pago:</span>
                  <span className="font-bold">{formatBRL(b.paid)}</span>
                </div>
                <div className="flex justify-between text-amber-700">
                  <span>Saldo:</span>
                  <span className="font-black">{formatBRL(b.balance)}</span>
                </div>
              </div>
              <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-sky-600 rounded-full" style={{ width: `${b.pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>

      {/* LANÇAR PAGAMENTO */}
      <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2.5">
        <h3 className="text-xs font-black text-slate-900 uppercase">Lançar Pagamento / Medição</h3>
        <form onSubmit={handleAdd} className="grid grid-cols-2 sm:grid-cols-12 gap-1.5">
          <input
            type="date"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
            className="sm:col-span-2 text-xs border border-slate-200 rounded px-2 py-1.5"
          />
          <select
            value={form.contractor}
            onChange={(e) => setForm({ ...form, contractor: e.target.value })}
            className="sm:col-span-3 text-xs border border-slate-200 rounded px-2 py-1.5 bg-white"
          >
            {CONTRACTORS.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Descrição da medição / serviço"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="col-span-2 sm:col-span-4 text-xs border border-slate-200 rounded px-2 py-1.5"
          />
          <input
            type="number"
            placeholder="Valor R$"
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
            className="sm:col-span-2 text-xs border border-slate-200 rounded px-2 py-1.5"
          />
          <button
            type="submit"
            className="col-span-2 sm:col-span-1 bg-slate-900 text-white rounded text-xs font-bold py-1.5 hover:bg-slate-800"
          >
            + Add
          </button>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-[11px]">
            <thead>
              <tr className="text-left text-slate-500 border-b border-slate-100">
                <th className="py-1.5">Data</th>
                <th className="py-1.5">Empreiteiro</th>
                <th className="py-1.5">Descrição</th>
                <th className="py-1.5 text-right">Valor</th>
                <th className="py-1.5 w-8"></th>
              </tr>
            </thead>
            <tbody>
              {(project.laborPayments || []).map((p) => (
                <tr key={p.id} className="border-b border-slate-50">
                  <td className="py-1.5 text-slate-500">{formatDateBR(p.date)}</td>
                  <td className="py-1.5 font-bold text-slate-800">{p.contractor}</td>
                  <td className="py-1.5 text-slate-700">{p.description}</td>
                  <td className="py-1.5 text-right font-black text-slate-900">{formatBRL(p.amount)}</td>
                  <td className="py-1.5 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        updateProject({ laborPayments: (project.laborPayments || []).filter((x) => x.id !== p.id) })
                      }
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function TabItemsList({ project, updateProject, fieldKey, title }) {
  const items = project[fieldKey] || [];
  const [form, setForm] = useState({
    date: todayISO(),
    name: '',
    supplier: '',
    quantity: 1,
    unitPrice: '',
    status: ITEM_STATUSES[0]
  });

  const totalValue = items.reduce((acc, i) => acc + (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0), 0);
  const aComprarValue = items
    .filter((i) => i.status === 'A Comprar')
    .reduce((acc, i) => acc + (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0), 0);

  const handleAdd = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const next = [
      ...items,
      {
        id: `${fieldKey}-${Date.now()}`,
        ...form,
        quantity: Number(form.quantity) || 1,
        unitPrice: Number(form.unitPrice) || 0
      }
    ];
    updateProject({ [fieldKey]: next });
    setForm({ date: todayISO(), name: '', supplier: '', quantity: 1, unitPrice: '', status: ITEM_STATUSES[0] });
  };

  const updateItemStatus = (id, status) => {
    updateProject({
      [fieldKey]: items.map((i) => (i.id === id ? { ...i, status } : i))
    });
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
        <h3 className="text-xs font-black text-slate-900 uppercase">{title}</h3>
        <div className="flex items-center gap-3 text-[11px] font-bold">
          <span className="text-amber-700">A Comprar: {formatBRL(aComprarValue)}</span>
          <span className="text-slate-900">Total: {formatBRL(totalValue)}</span>
        </div>
      </div>

      <form onSubmit={handleAdd} className="grid grid-cols-2 sm:grid-cols-12 gap-1.5">
        <input
          type="date"
          value={form.date}
          onChange={(e) => setForm({ ...form, date: e.target.value })}
          className="sm:col-span-2 text-xs border border-slate-200 rounded px-1.5 py-1.5"
        />
        <input
          type="text"
          placeholder="Item / Descrição"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="col-span-2 sm:col-span-3 text-xs border border-slate-200 rounded px-2 py-1.5"
        />
        <input
          type="text"
          placeholder="Fornecedor / Marca"
          value={form.supplier}
          onChange={(e) => setForm({ ...form, supplier: e.target.value })}
          className="sm:col-span-2 text-xs border border-slate-200 rounded px-2 py-1.5"
        />
        <input
          type="number"
          min="1"
          placeholder="Qtd"
          value={form.quantity}
          onChange={(e) => setForm({ ...form, quantity: e.target.value })}
          className="sm:col-span-1 text-xs border border-slate-200 rounded px-1.5 py-1.5"
        />
        <input
          type="number"
          placeholder="Unit. R$"
          value={form.unitPrice}
          onChange={(e) => setForm({ ...form, unitPrice: e.target.value })}
          className="sm:col-span-1 text-xs border border-slate-200 rounded px-1.5 py-1.5"
        />
        <select
          value={form.status}
          onChange={(e) => setForm({ ...form, status: e.target.value })}
          className="sm:col-span-2 text-xs border border-slate-200 rounded px-1.5 py-1.5 bg-white"
        >
          {ITEM_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <button
          type="submit"
          className="col-span-2 sm:col-span-1 bg-slate-900 text-white rounded text-xs font-bold py-1.5 hover:bg-slate-800"
        >
          + Add
        </button>
      </form>

      <div className="overflow-x-auto">
        <table className="w-full text-[11px]">
          <thead>
            <tr className="text-left text-slate-500 border-b border-slate-100">
              <th className="py-1.5">Data</th>
              <th className="py-1.5">Item</th>
              <th className="py-1.5">Fornecedor</th>
              <th className="py-1.5 text-right">Qtd</th>
              <th className="py-1.5 text-right">Total</th>
              <th className="py-1.5">Status</th>
              <th className="py-1.5 w-8"></th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-b border-slate-50">
                <td className="py-1.5 text-slate-500">{formatDateBR(item.date)}</td>
                <td className="py-1.5 font-semibold text-slate-800">{item.name}</td>
                <td className="py-1.5 text-slate-600">{item.supplier || '-'}</td>
                <td className="py-1.5 text-right text-slate-700">{item.quantity}</td>
                <td className="py-1.5 text-right font-black text-slate-900">
                  {formatBRL((Number(item.quantity) || 0) * (Number(item.unitPrice) || 0))}
                </td>
                <td className="py-1.5">
                  <select
                    value={item.status}
                    onChange={(e) => updateItemStatus(item.id, e.target.value)}
                    className={`text-[10px] font-bold rounded border px-1.5 py-0.5 ${getStatusBadgeClass(item.status)}`}
                  >
                    {ITEM_STATUSES.map((s) => (
                      <option key={s} value={s} className="bg-white text-slate-900">{s}</option>
                    ))}
                  </select>
                </td>
                <td className="py-1.5 text-right">
                  <button
                    type="button"
                    onClick={() => updateProject({ [fieldKey]: items.filter((x) => x.id !== item.id) })}
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function TabChecklists({ project, updateProject, activeUser }) {
  const [newTask, setNewTask] = useState({ group: 'Estrutura', task: '' });
  const list = project.checklists || [];

  const toggleItem = (id) => {
    updateProject({
      checklists: list.map((item) => {
        if (item.id !== id) return item;
        const nextDone = !item.done;
        return {
          ...item,
          done: nextDone,
          checker: nextDone ? item.checker || activeUser || 'Equipe' : '',
          checkedAt: nextDone ? item.checkedAt || todayISO() : ''
        };
      })
    });
  };

  const updateItemField = (id, patch) => {
    updateProject({
      checklists: list.map((item) => (item.id === id ? { ...item, ...patch } : item))
    });
  };

  const deleteItem = (id) => {
    updateProject({ checklists: list.filter((item) => item.id !== id) });
  };

  const addItem = (e) => {
    e.preventDefault();
    if (!newTask.task.trim()) return;
    updateProject({
      checklists: [
        ...list,
        {
          id: `ck-${Date.now()}`,
          group: newTask.group,
          task: newTask.task.trim(),
          done: false,
          checker: '',
          checkedAt: ''
        }
      ]
    });
    setNewTask({ ...newTask, task: '' });
  };

  const doneCount = list.filter((i) => i.done).length;

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
        <h3 className="text-xs font-black text-slate-900 uppercase">
          Checklist de Qualidade ({doneCount}/{list.length})
        </h3>
      </div>

      <form onSubmit={addItem} className="grid grid-cols-1 sm:grid-cols-12 gap-1.5">
        <select
          value={newTask.group}
          onChange={(e) => setNewTask({ ...newTask, group: e.target.value })}
          className="sm:col-span-3 text-xs border border-slate-200 rounded px-2 py-1.5 bg-white"
        >
          <option>Pré-Obra</option>
          <option>Estrutura</option>
          <option>Instalações</option>
          <option>Acabamento</option>
          <option>Entrega</option>
        </select>
        <input
          type="text"
          placeholder="Nova atividade do checklist..."
          value={newTask.task}
          onChange={(e) => setNewTask({ ...newTask, task: e.target.value })}
          className="sm:col-span-8 text-xs border border-slate-200 rounded px-2 py-1.5"
        />
        <button
          type="submit"
          className="sm:col-span-1 bg-slate-900 text-white rounded text-xs font-bold py-1.5 hover:bg-slate-800"
        >
          + Add
        </button>
      </form>

      <div className="space-y-1.5">
        {list.map((item) => (
          <div
            key={item.id}
            className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2 bg-slate-50 border border-slate-200/80 rounded px-2.5 py-1.5"
          >
            <div className="sm:col-span-6 flex items-center gap-2 min-w-0">
              <button type="button" onClick={() => toggleItem(item.id)} className="shrink-0">
                {item.done ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Circle className="w-4 h-4 text-slate-400" />
                )}
              </button>
              <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 shrink-0">
                {item.group}
              </span>
              <span className={`text-xs truncate ${item.done ? 'line-through text-slate-400' : 'font-semibold text-slate-800'}`}>
                {item.task}
              </span>
            </div>

            <div className="sm:col-span-3">
              <input
                type="text"
                placeholder="Checador"
                value={item.checker || ''}
                onChange={(e) => updateItemField(item.id, { checker: e.target.value })}
                className="w-full text-[11px] border border-slate-200 rounded px-2 py-1 bg-white"
              />
            </div>

            <div className="sm:col-span-2">
              <input
                type="date"
                value={item.checkedAt || ''}
                onChange={(e) => updateItemField(item.id, { checkedAt: e.target.value })}
                className="w-full text-[11px] border border-slate-200 rounded px-1.5 py-1 bg-white"
              />
            </div>

            <div className="sm:col-span-1 flex justify-end">
              <button
                type="button"
                onClick={() => deleteItem(item.id)}
                title="Apagar item do checklist"
                className="p-1 text-slate-400 hover:text-rose-600 rounded"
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

function TabContabilidade({ project, updateProject }) {
  const m = calcProjectMetrics(project);
  const notes = project.accountingNotes || [];

  const [form, setForm] = useState({
    date: todayISO(),
    number: '',
    type: 'Serviço',
    amount: '',
    taxAmount: '',
    attachment: '',
    notes: ''
  });

  const totalServico = notes.filter((n) => n.type === 'Serviço').reduce((a, n) => a + (Number(n.amount) || 0), 0);
  const totalProduto = notes.filter((n) => n.type === 'Produto').reduce((a, n) => a + (Number(n.amount) || 0), 0);
  const totalFaturado = totalServico + totalProduto;
  const totalImpostos = notes.reduce((a, n) => a + (Number(n.taxAmount) || 0), 0);
  const pctFaturado = m.totalSale > 0 ? Math.round((totalFaturado / m.totalSale) * 100) : 0;
  const saldoFaturar = Math.max(0, m.totalSale - totalFaturado);

  const handleAdd = (e) => {
    e.preventDefault();
    if (!form.number.trim() || !form.amount) return;
    updateProject({
      accountingNotes: [
        ...notes,
        {
          id: `nf-${Date.now()}`,
          ...form,
          amount: Number(form.amount) || 0,
          taxAmount: Number(form.taxAmount) || 0
        }
      ]
    });
    setForm({ date: todayISO(), number: '', type: 'Serviço', amount: '', taxAmount: '', attachment: '', notes: '' });
  };

  return (
    <div className="space-y-3">
      {/* RESUMO CONTÁBIL */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        <div className="bg-white border border-slate-200 rounded-lg p-2">
          <p className="text-[9px] font-bold uppercase text-slate-500">NFS-e (Serviço)</p>
          <p className="text-sm font-black text-sky-700">{formatBRL(totalServico)}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-2">
          <p className="text-[9px] font-bold uppercase text-slate-500">NF-e (Produto)</p>
          <p className="text-sm font-black text-indigo-700">{formatBRL(totalProduto)}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-2">
          <p className="text-[9px] font-bold uppercase text-slate-500">Total Faturado</p>
          <p className="text-sm font-black text-emerald-700">{formatBRL(totalFaturado)}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-2">
          <p className="text-[9px] font-bold uppercase text-slate-500">% Faturado</p>
          <p className="text-sm font-black text-slate-900">{pctFaturado}%</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-2">
          <p className="text-[9px] font-bold uppercase text-slate-500">Saldo a Faturar</p>
          <p className="text-sm font-black text-amber-700">{formatBRL(saldoFaturar)}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-2">
          <p className="text-[9px] font-bold uppercase text-slate-500">Impostos NFs</p>
          <p className="text-sm font-black text-rose-600">{formatBRL(totalImpostos)}</p>
        </div>
      </div>

      {/* LANÇAMENTO DE NOTAS */}
      <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2.5">
        <h3 className="text-xs font-black text-slate-900 uppercase">Lançar Nota Fiscal (Serviço ou Produto)</h3>
        <form onSubmit={handleAdd} className="grid grid-cols-2 sm:grid-cols-12 gap-1.5">
          <input
            type="date"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
            className="sm:col-span-2 text-xs border border-slate-200 rounded px-1.5 py-1.5"
          />
          <select
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value })}
            className="sm:col-span-2 text-xs border border-slate-200 rounded px-1.5 py-1.5 bg-white"
          >
            <option value="Serviço">Serviço (NFS-e)</option>
            <option value="Produto">Produto (NF-e)</option>
          </select>
          <input
            type="text"
            placeholder="Nº da Nota"
            value={form.number}
            onChange={(e) => setForm({ ...form, number: e.target.value })}
            className="sm:col-span-2 text-xs border border-slate-200 rounded px-2 py-1.5"
          />
          <input
            type="number"
            placeholder="Valor R$"
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
            className="sm:col-span-2 text-xs border border-slate-200 rounded px-2 py-1.5"
          />
          <input
            type="number"
            placeholder="Imposto R$"
            value={form.taxAmount}
            onChange={(e) => setForm({ ...form, taxAmount: e.target.value })}
            className="sm:col-span-1 text-xs border border-slate-200 rounded px-1.5 py-1.5"
          />
          <label className="sm:col-span-2 text-[11px] border border-dashed border-slate-300 rounded px-2 py-1.5 flex items-center gap-1 cursor-pointer hover:bg-slate-50 truncate">
            <Paperclip className="w-3.5 h-3.5 text-sky-600 shrink-0" />
            <span className="truncate">{form.attachment || 'Anexar PDF'}</span>
            <input
              type="file"
              className="hidden"
              onChange={(e) => setForm({ ...form, attachment: e.target.files?.[0]?.name || '' })}
            />
          </label>
          <button
            type="submit"
            className="col-span-2 sm:col-span-1 bg-slate-900 text-white rounded text-xs font-bold py-1.5 hover:bg-slate-800"
          >
            + Add
          </button>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-[11px]">
            <thead>
              <tr className="text-left text-slate-500 border-b border-slate-100">
                <th className="py-1.5">Data</th>
                <th className="py-1.5">Tipo</th>
                <th className="py-1.5">Número</th>
                <th className="py-1.5">Anexo</th>
                <th className="py-1.5 text-right">Valor</th>
                <th className="py-1.5 text-right">Imposto</th>
                <th className="py-1.5 w-8"></th>
              </tr>
            </thead>
            <tbody>
              {notes.map((n) => (
                <tr key={n.id} className="border-b border-slate-50">
                  <td className="py-1.5 text-slate-500">{formatDateBR(n.date)}</td>
                  <td className="py-1.5">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                        n.type === 'Serviço' ? 'bg-sky-100 text-sky-800' : 'bg-indigo-100 text-indigo-800'
                      }`}
                    >
                      {n.type}
                    </span>
                  </td>
                  <td className="py-1.5 font-bold text-slate-800">{n.number}</td>
                  <td className="py-1.5 text-slate-500">{n.attachment || '-'}</td>
                  <td className="py-1.5 text-right font-black text-slate-900">{formatBRL(n.amount)}</td>
                  <td className="py-1.5 text-right text-rose-600 font-bold">{formatBRL(n.taxAmount)}</td>
                  <td className="py-1.5 text-right">
                    <button
                      type="button"
                      onClick={() => updateProject({ accountingNotes: notes.filter((x) => x.id !== n.id) })}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function TabDRE({ project }) {
  const m = calcProjectMetrics(project);
  const rows = [
    { label: 'Venda Base Contrato', value: m.baseSale, bold: false },
    { label: '(+/-) Aditivos e Deduções', value: m.additives, bold: false },
    { label: '(=) Venda Bruta Total', value: m.totalSale, bold: true, bg: 'bg-slate-50' },
    { label: `(-) Impostos (${m.taxRate}%)`, value: -m.taxValue, bold: false, color: 'text-rose-600' },
    { label: '(=) Receita Líquida', value: m.netSale, bold: true, bg: 'bg-slate-50' },
    { label: '(-) Materiais', value: -m.matCost, bold: false, color: 'text-rose-600' },
    { label: '(-) Equipamentos', value: -m.eqCost, bold: false, color: 'text-rose-600' },
    { label: '(-) Mão de Obra Civil', value: -m.civilLabCost, bold: false, color: 'text-rose-600' },
    { label: '(-) Outras Mãos de Obra', value: -(m.labCost - m.civilLabCost), bold: false, color: 'text-rose-600' },
    {
      label: `(=) Resultado / Lucro Líquido (${m.marginPct}%)`,
      value: m.profit,
      bold: true,
      bg: m.profit >= 0 ? 'bg-emerald-50' : 'bg-rose-50',
      color: m.profit >= 0 ? 'text-emerald-800' : 'text-rose-700'
    }
  ];

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-3 max-w-2xl space-y-2">
      <h3 className="text-xs font-black text-slate-900 uppercase border-b border-slate-100 pb-1.5">
        DRE Gerencial da Obra
      </h3>
      <div className="divide-y divide-slate-100">
        {rows.map((r, i) => (
          <div key={i} className={`flex items-center justify-between px-2 py-1.5 text-xs ${r.bg || ''}`}>
            <span className={r.bold ? 'font-black text-slate-900' : 'text-slate-700'}>{r.label}</span>
            <span className={`${r.bold ? 'font-black' : 'font-semibold'} ${r.color || 'text-slate-900'}`}>
              {formatBRL(r.value)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// COMPONENTE PRINCIPAL: APP
// ============================================================================
export default function App() {
  const [projects, setProjects] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_PROJECTS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // fallback
    }
    return INITIAL_PROJECTS;
  });

  const [selectedId, setSelectedId] = useState(null); // null = Visão Geral
  const [activeTab, setActiveTab] = useState('onepage');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeUser, setActiveUser] = useState(() => localStorage.getItem(STORAGE_KEY_USER) || 'Diretoria');

  // Supabase state
  const [supaConfig, setSupaConfig] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_SUPABASE) || 'null');
      if (saved?.url && saved?.anonKey) return saved;
    } catch {
      // ignore
    }
    return {
      url: sanitizeSupabaseUrl(DEFAULT_SUPABASE_URL),
      anonKey: DEFAULT_SUPABASE_ANON_KEY.trim(),
      connected: Boolean(DEFAULT_SUPABASE_URL && DEFAULT_SUPABASE_ANON_KEY)
    };
  });

  const [showSupaModal, setShowSupaModal] = useState(false);
  const [supaDraft, setSupaDraft] = useState({ url: supaConfig.url, anonKey: supaConfig.anonKey });
  const [supaStatusMsg, setSupaStatusMsg] = useState('');
  const [supaLoading, setSupaLoading] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  // Modais (Nova Obra e Confirmar Exclusão - sem alert/confirm)
  const [showNewModal, setShowNewModal] = useState(false);
  const [newForm, setNewForm] = useState({ nickname: '', client: '' });
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_PROJECTS, JSON.stringify(projects));
    } catch {
      // ignore quota error
    }
  }, [projects]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_USER, activeUser);
    } catch {
      // ignore
    }
  }, [activeUser]);

  // Funções de sincronização Supabase via REST API
  const supaHeaders = (key) => ({
    apikey: key,
    Authorization: `Bearer ${key}`,
    'Content-Type': 'application/json',
    Prefer: 'resolution=merge-duplicates'
  });

  const pullFromSupabase = async (cfg = supaConfig) => {
    const cleanUrl = sanitizeSupabaseUrl(cfg.url);
    if (!cleanUrl || !cfg.anonKey) return false;
    setSupaLoading(true);
    try {
      const res = await fetch(`${cleanUrl}/rest/v1/lazertec_obras?select=*&order=updated_at.desc`, {
        headers: { apikey: cfg.anonKey, Authorization: `Bearer ${cfg.anonKey}` }
      });
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(`Erro ${res.status}: ${txt}`);
      }
      const rows = await res.json();
      if (Array.isArray(rows) && rows.length > 0) {
        const mapped = rows.map((r) => r.dados).filter(Boolean);
        if (mapped.length > 0) setProjects(mapped);
      }
      setSupaStatusMsg(`Conectado! ${rows.length} obra(s) sincronizada(s) da nuvem.`);
      return true;
    } catch (err) {
      setSupaStatusMsg(`Falha ao conectar: ${err.message}`);
      return false;
    } finally {
      setSupaLoading(false);
    }
  };

  const upsertProjectToSupabase = async (proj, cfg = supaConfig) => {
    if (!cfg.connected || !cfg.url || !cfg.anonKey) return;
    const cleanUrl = sanitizeSupabaseUrl(cfg.url);
    const m = calcProjectMetrics(proj);
    try {
      await fetch(`${cleanUrl}/rest/v1/lazertec_obras`, {
        method: 'POST',
        headers: supaHeaders(cfg.anonKey),
        body: JSON.stringify({
          id: proj.id,
          apelido: proj.nickname,
          cliente: proj.client,
          endereco: proj.address || '',
          bairro: proj.neighborhood || '',
          status_atual: proj.status,
          valor_venda_bruto: m.totalSale,
          dados: proj,
          updated_at: new Date().toISOString(),
          updated_by: activeUser
        })
      });
    } catch {
      // silent fallback to localStorage
    }
  };

  const deleteProjectFromSupabase = async (id, cfg = supaConfig) => {
    if (!cfg.connected || !cfg.url || !cfg.anonKey) return;
    const cleanUrl = sanitizeSupabaseUrl(cfg.url);
    try {
      await fetch(`${cleanUrl}/rest/v1/lazertec_obras?id=eq.${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { apikey: cfg.anonKey, Authorization: `Bearer ${cfg.anonKey}` }
      });
    } catch {
      // ignore
    }
  };

  const pushAllToSupabase = async () => {
    if (!supaConfig.url || !supaConfig.anonKey) return;
    setSupaLoading(true);
    try {
      for (const p of projects) {
        await upsertProjectToSupabase(p, { ...supaConfig, connected: true });
      }
      setSupaStatusMsg(`${projects.length} obra(s) enviada(s) para o Supabase com sucesso!`);
    } catch (err) {
      setSupaStatusMsg(`Erro ao enviar: ${err.message}`);
    } finally {
      setSupaLoading(false);
    }
  };

  // Auto-pull inicial se tiver chaves configuradas
  useEffect(() => {
    if (supaConfig.connected && supaConfig.url && supaConfig.anonKey) {
      pullFromSupabase(supaConfig);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleTestAndSaveSupabase = async (e) => {
    e.preventDefault();
    const cleanUrl = sanitizeSupabaseUrl(supaDraft.url);
    const cleanKey = supaDraft.anonKey.trim();
    const nextCfg = { url: cleanUrl, anonKey: cleanKey, connected: false };
    const ok = await pullFromSupabase(nextCfg);
    if (ok) {
      const savedCfg = { url: cleanUrl, anonKey: cleanKey, connected: true };
      setSupaConfig(savedCfg);
      localStorage.setItem(STORAGE_KEY_SUPABASE, JSON.stringify(savedCfg));
    }
  };

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedId) || null,
    [projects, selectedId]
  );

  const filteredProjects = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        (p.nickname || '').toLowerCase().includes(q) ||
        (p.client || '').toLowerCase().includes(q) ||
        (p.neighborhood || '').toLowerCase().includes(q)
    );
  }, [projects, searchTerm]);

  const updateSelectedProject = (patch) => {
    if (!selectedId) return;
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== selectedId) return p;
        const updated = { ...p, ...patch };
        upsertProjectToSupabase(updated);
        return updated;
      })
    );
  };

  const handleCreateProject = (e) => {
    e.preventDefault();
    if (!newForm.nickname.trim()) return;
    const created = createBlankProject(newForm.nickname, newForm.client);
    setProjects((prev) => [created, ...prev]);
    upsertProjectToSupabase(created);
    setSelectedId(created.id);
    setActiveTab('onepage');
    setNewForm({ nickname: '', client: '' });
    setShowNewModal(false);
  };

  const confirmDeleteProject = async () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    setProjects((prev) => prev.filter((p) => p.id !== id));
    if (selectedId === id) setSelectedId(null);
    await deleteProjectFromSupabase(id);
    setDeleteTarget(null);
  };

  // KPIs CONSOLIDADOS DA VISÃO GERAL
  const portfolioKPIs = useMemo(() => {
    let vendaBruta = 0;
    let vendaLiquida = 0;
    let recebido = 0;
    let saldoReceber = 0;
    let totalCustos = 0;
    let mdoCivil = 0;
    let prazoSum = 0;
    let overdueCount = 0;

    projects.forEach((p) => {
      const m = calcProjectMetrics(p);
      vendaBruta += m.totalSale;
      vendaLiquida += m.netSale;
      recebido += m.received;
      saldoReceber += m.balanceToReceive;
      totalCustos += m.totalCost;
      mdoCivil += m.civilLabCost;
      prazoSum += m.schedule.pct;
      if (m.schedule.isOverdue) overdueCount += 1;
    });

    const pctRecebido = vendaBruta > 0 ? Math.round((recebido / vendaBruta) * 100) : 0;
    const pctCustosTotal = vendaBruta > 0 ? Math.round((totalCustos / vendaBruta) * 100) : 0;
    const pctCustosCivil = vendaBruta > 0 ? Math.round((mdoCivil / vendaBruta) * 100) : 0;
    const pctPrazoMedio = projects.length > 0 ? Math.round(prazoSum / projects.length) : 0;

    return {
      vendaBruta,
      vendaLiquida,
      recebido,
      pctRecebido,
      saldoReceber,
      totalCustos,
      pctCustosTotal,
      pctCustosCivil,
      pctPrazoMedio,
      overdueCount
    };
  }, [projects]);

  const TABS = [
    { id: 'onepage', label: '1 Página', icon: LayoutDashboard },
    { id: 'cadastro', label: 'Dados Cadastrais', icon: Building2 },
    { id: 'venda', label: 'Vendas', icon: DollarSign },
    { id: 'mao_de_obra', label: 'Mão de Obra', icon: HardHat },
    { id: 'materiais', label: 'Materiais', icon: Package },
    { id: 'equipamentos', label: 'Equipamentos', icon: Wrench },
    { id: 'checklists', label: 'Checklists', icon: ClipboardList },
    { id: 'contabilidade', label: 'Contabilidade', icon: Receipt },
    { id: 'dre', label: 'DRE', icon: BarChart3 }
  ];

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col">
      {/* TOP BAR COMPACTA */}
      <header className="bg-slate-900 text-white px-3 py-2 flex flex-wrap items-center justify-between gap-2 sticky top-0 z-30 shadow">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedId(null)}
            className="flex items-center gap-1.5 text-left"
          >
            <div className="w-7 h-7 rounded-md bg-sky-500 flex items-center justify-center font-black text-xs">
              LT
            </div>
            <div>
              <h1 className="text-xs font-black tracking-tight leading-none">LAZERTEC ERP</h1>
              <p className="text-[9px] text-sky-300 leading-none mt-0.5">Gestão de Obras de Piscinas</p>
            </div>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* STATUS SUPABASE */}
          <button
            type="button"
            onClick={() => {
              setSupaDraft({ url: supaConfig.url, anonKey: supaConfig.anonKey });
              setShowSupaModal(true);
            }}
            className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] font-bold border ${
              supaConfig.connected
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                : 'bg-amber-500/20 text-amber-200 border-amber-400/40'
            }`}
          >
            {supaConfig.connected ? <Cloud className="w-3.5 h-3.5" /> : <CloudOff className="w-3.5 h-3.5" />}
            <span>{supaConfig.connected ? 'Nuvem: Supabase Conectado' : 'Modo Local (Conectar Supabase)'}</span>
          </button>

          {/* USUÁRIO ATIVO */}
          <div className="hidden sm:flex items-center gap-1 bg-slate-800 border border-slate-700 rounded px-2 py-0.5">
            <User className="w-3 h-3 text-slate-400" />
            <input
              type="text"
              value={activeUser}
              onChange={(e) => setActiveUser(e.target.value)}
              className="bg-transparent text-[10px] font-bold text-white w-20 focus:outline-none"
              title="Usuário ativo para checagens e sincronização"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowNewModal(true)}
            className="bg-sky-500 hover:bg-sky-400 text-white px-2.5 py-1 rounded text-[11px] font-black flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Nova Obra
          </button>
        </div>
      </header>

      {/* SELETOR COMPACTO MOBILE (ANDROID) */}
      <div className="md:hidden bg-white border-b border-slate-200 px-2.5 py-1.5 flex items-center gap-2">
        <select
          value={selectedId || ''}
          onChange={(e) => {
            setSelectedId(e.target.value || null);
            setActiveTab('onepage');
          }}
          className="flex-1 text-xs font-bold border border-slate-200 rounded px-2 py-1 bg-slate-50"
        >
          <option value="">📊 Visão Geral ({projects.length} obras)</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              🏊 {p.nickname} — {p.status}
            </option>
          ))}
        </select>
      </div>

      {/* CORPO PRINCIPAL */}
      <div className="flex-1 flex min-h-0">
        {/* SIDEBAR DESKTOP ENXUTA */}
        <aside className="hidden md:flex w-56 bg-white border-r border-slate-200 flex-col shrink-0">
          <div className="p-2 border-b border-slate-100 space-y-1.5">
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded text-xs font-black ${
                !selectedId ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" /> Visão Geral ({projects.length})
            </button>
            <div className="relative">
              <Search className="w-3 h-3 text-slate-400 absolute left-2 top-2" />
              <input
                type="text"
                placeholder="Filtrar obra..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full text-[11px] border border-slate-200 rounded pl-6 pr-2 py-1 bg-slate-50"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-1.5 space-y-1">
            {filteredProjects.map((p) => {
              const m = calcProjectMetrics(p);
              const active = p.id === selectedId;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(p.id);
                    setActiveTab('onepage');
                  }}
                  className={`w-full text-left px-2.5 py-1.5 rounded border transition ${
                    active
                      ? 'bg-sky-50 border-sky-300 text-sky-950'
                      : 'bg-white border-transparent hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-black truncate">{p.nickname}</span>
                    {m.schedule.isOverdue && (
                      <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" title="Atrasada" />
                    )}
                  </div>
                  <p className="text-[9px] text-slate-500 truncate">{p.status}</p>
                </button>
              );
            })}
          </div>
        </aside>

        {/* ÁREA DE CONTEÚDO */}
        <main className="flex-1 p-2.5 md:p-3 overflow-y-auto space-y-2.5 min-w-0">
          {!selectedProject ? (
            /* ============================================================
               VISÃO GERAL (TELA INICIAL)
               ============================================================ */
            <div className="space-y-2.5">
              {/* 5 INDICADORES SOLICITADOS */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                <div className="bg-white rounded-lg border border-slate-200 p-2.5 shadow-sm">
                  <p className="text-[9px] font-extrabold uppercase text-slate-500">Venda Bruta</p>
                  <p className="text-base font-black text-slate-900 leading-tight mt-0.5">
                    {formatBRL(portfolioKPIs.vendaBruta)}
                  </p>
                  <p className="text-[9px] text-slate-500 mt-0.5">
                    Líq: {formatBRL(portfolioKPIs.vendaLiquida)}
                  </p>
                </div>

                <div className="bg-white rounded-lg border border-slate-200 p-2.5 shadow-sm">
                  <p className="text-[9px] font-extrabold uppercase text-emerald-700">Recebido</p>
                  <p className="text-base font-black text-emerald-700 leading-tight mt-0.5">
                    {formatBRL(portfolioKPIs.recebido)}
                  </p>
                  <p className="text-[9px] font-bold text-emerald-600 mt-0.5">
                    {portfolioKPIs.pctRecebido}% da venda
                  </p>
                </div>

                <div className="bg-white rounded-lg border border-slate-200 p-2.5 shadow-sm">
                  <p className="text-[9px] font-extrabold uppercase text-sky-700">Saldo a Receber</p>
                  <p className="text-base font-black text-sky-700 leading-tight mt-0.5">
                    {formatBRL(portfolioKPIs.saldoReceber)}
                  </p>
                  <p className="text-[9px] text-slate-500 mt-0.5">
                    {100 - portfolioKPIs.pctRecebido}% restante
                  </p>
                </div>

                <div className="bg-white rounded-lg border border-slate-200 p-2.5 shadow-sm">
                  <p className="text-[9px] font-extrabold uppercase text-amber-700">Total de Custos</p>
                  <p className="text-base font-black text-slate-900 leading-tight mt-0.5">
                    {formatBRL(portfolioKPIs.totalCustos)}
                  </p>
                  <div className="flex items-center gap-2 text-[9px] font-bold mt-0.5">
                    <span className="text-amber-700">Custos: {portfolioKPIs.pctCustosTotal}%</span>
                    <span className="text-slate-400">•</span>
                    <span className="text-indigo-700">MDO Civil: {portfolioKPIs.pctCustosCivil}%</span>
                  </div>
                </div>

                <div className="col-span-2 sm:col-span-1 bg-white rounded-lg border border-slate-200 p-2.5 shadow-sm">
                  <p className="text-[9px] font-extrabold uppercase text-slate-500">% Prazo</p>
                  <p className="text-base font-black text-slate-900 leading-tight mt-0.5">
                    {portfolioKPIs.pctPrazoMedio}%
                  </p>
                  <p className={`text-[9px] font-bold mt-0.5 ${portfolioKPIs.overdueCount > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                    {portfolioKPIs.overdueCount > 0
                      ? `${portfolioKPIs.overdueCount} obra(s) em atraso`
                      : 'Todas dentro do prazo'}
                  </p>
                </div>
              </div>

              {/* PRIMEIRA PARTE: GRÁFICO MENSAL (FATURAMENTO × DESPESAS) + COMPARATIVO POR OBRA */}
              <PortfolioChartsStrip projects={filteredProjects} />

              {/* CARDS DE RESUMO DAS OBRAS */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
                {filteredProjects.map((p) => {
                  const m = calcProjectMetrics(p);
                  return (
                    <div
                      key={p.id}
                      className="bg-white rounded-lg border border-slate-200 p-2.5 shadow-sm flex flex-col justify-between gap-2 hover:border-sky-300 transition"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-1.5">
                          <div className="min-w-0">
                            <h3 className="text-xs font-black text-slate-900 truncate">{p.nickname}</h3>
                            <p className="text-[10px] text-slate-500 truncate">{p.client}</p>
                          </div>
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[9px] font-bold shrink-0">
                            {p.status}
                          </span>
                        </div>

                        {/* 3 GRÁFICOS CIRCULARES */}
                        <div className="grid grid-cols-3 gap-1 py-1 bg-slate-50 rounded-md border border-slate-100">
                          <MiniRingChart value={m.receivedPct} label="Recebido" color="#10b981" />
                          <MiniRingChart value={m.costPct} label="Custos" color="#f59e0b" />
                          <MiniRingChart
                            value={m.schedule.pct}
                            label="Prazo"
                            color={m.schedule.isOverdue ? '#ef4444' : '#0284c7'}
                          />
                        </div>

                        {/* RESUMO FINANCEIRO COMPACTO */}
                        <div className="grid grid-cols-2 gap-1 text-[10px]">
                          <div>
                            <span className="text-slate-400">Venda: </span>
                            <strong className="text-slate-900">{formatBRL(m.totalSale)}</strong>
                          </div>
                          <div className="text-right">
                            <span className="text-slate-400">Saldo: </span>
                            <strong className="text-sky-700">{formatBRL(m.balanceToReceive)}</strong>
                          </div>
                        </div>

                        {/* PREVISÃO DE GASTOS: MATERIAL, MDO E TOTAL */}
                        <div className="bg-amber-50/70 border border-amber-200/80 rounded-md px-2 py-1.5 space-y-1">
                          <div className="grid grid-cols-2 gap-1.5">
                            <div className="min-w-0">
                              <p className="text-[8px] font-extrabold uppercase text-amber-800 truncate">
                                Prev. Gastos Material
                              </p>
                              <p className="text-[10px] font-black text-slate-900 truncate">
                                {formatBRL(m.previsaoGastosMaterial)}
                              </p>
                            </div>
                            <div className="min-w-0 border-l border-amber-200 pl-1.5">
                              <p className="text-[8px] font-extrabold uppercase text-amber-800 truncate">
                                Prev. Gastos MDO
                              </p>
                              <p className="text-[10px] font-black text-slate-900 truncate">
                                {formatBRL(m.previsaoGastosMdo)}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center justify-between border-t border-amber-200/90 pt-1">
                            <span className="text-[8px] font-extrabold uppercase text-amber-900">
                              Prev. Gastos Totais (Mat + MDO)
                            </span>
                            <span className="text-[11px] font-black text-amber-950">
                              {formatBRL(m.previsaoGastosTotal)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedId(p.id);
                            setActiveTab('onepage');
                          }}
                          className="flex-1 bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold py-1 rounded"
                        >
                          Abrir Obra
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(p)}
                          className="px-2 py-1 rounded border border-rose-200 text-rose-600 hover:bg-rose-50 text-[10px] font-bold flex items-center gap-1"
                          title="Excluir obra"
                        >
                          <Trash2 className="w-3 h-3" /> Excluir
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* ============================================================
               PAINEL INTERNO DA OBRA SELECIONADA
               ============================================================ */
            <div className="space-y-2.5">
              {/* CABEÇALHO DA OBRA */}
              <div className="bg-white border border-slate-200 rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2 shadow-sm">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-black text-slate-900 truncate">
                      {selectedProject.nickname}
                    </h2>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-sky-100 text-sky-800">
                      {selectedProject.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 truncate">
                    {selectedProject.client} • {selectedProject.neighborhood || 'Sem bairro'}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="hidden sm:inline text-[10px] font-bold px-2 py-1 rounded bg-slate-100 text-slate-600">
                    {selectedProject.channel || 'Direto'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(selectedProject)}
                    className="px-2.5 py-1 rounded bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 text-[11px] font-bold flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Excluir Obra
                  </button>
                </div>
              </div>

              {/* NAVEGAÇÃO POR ABAS COMPACTA */}
              <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                {TABS.map((t) => {
                  const Icon = t.icon;
                  const active = activeTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActiveTab(t.id)}
                      className={`flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-bold whitespace-nowrap border transition ${
                        active
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {t.label}
                    </button>
                  );
                })}
              </div>

              {/* CONTEÚDO DA ABA ATIVA */}
              {activeTab === 'onepage' && (
                <TabOnePage
                  project={selectedProject}
                  updateProject={updateSelectedProject}
                  onNavigate={setActiveTab}
                />
              )}
              {activeTab === 'cadastro' && (
                <TabDadosCadastrais project={selectedProject} updateProject={updateSelectedProject} />
              )}
              {activeTab === 'venda' && (
                <TabVenda project={selectedProject} updateProject={updateSelectedProject} />
              )}
              {activeTab === 'mao_de_obra' && (
                <TabMaoDeObra project={selectedProject} updateProject={updateSelectedProject} />
              )}
              {activeTab === 'materiais' && (
                <TabItemsList
                  project={selectedProject}
                  updateProject={updateSelectedProject}
                  fieldKey="materials"
                  title="Controle de Materiais"
                />
              )}
              {activeTab === 'equipamentos' && (
                <TabItemsList
                  project={selectedProject}
                  updateProject={updateSelectedProject}
                  fieldKey="equipments"
                  title="Controle de Equipamentos"
                />
              )}
              {activeTab === 'checklists' && (
                <TabChecklists
                  project={selectedProject}
                  updateProject={updateSelectedProject}
                  activeUser={activeUser}
                />
              )}
              {activeTab === 'contabilidade' && (
                <TabContabilidade project={selectedProject} updateProject={updateSelectedProject} />
              )}
              {activeTab === 'dre' && <TabDRE project={selectedProject} />}
            </div>
          )}
        </main>
      </div>

      {/* ====================================================================
          MODAL: NOVA OBRA
          ==================================================================== */}
      {showNewModal && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-3">
          <div className="bg-white rounded-xl border border-slate-200 w-full max-w-sm p-4 space-y-3 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">Cadastrar Nova Obra</h3>
              <button type="button" onClick={() => setShowNewModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateProject} className="space-y-2.5">
              <div>
                <label className="text-[11px] font-bold text-slate-600">Apelido da Obra *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Residência Tamboré 5"
                  value={newForm.nickname}
                  onChange={(e) => setNewForm({ ...newForm, nickname: e.target.value })}
                  className="w-full text-xs border border-slate-200 rounded px-2.5 py-2 mt-0.5"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-600">Nome do Cliente</label>
                <input
                  type="text"
                  placeholder="Ex: João Silva"
                  value={newForm.client}
                  onChange={(e) => setNewForm({ ...newForm, client: e.target.value })}
                  className="w-full text-xs border border-slate-200 rounded px-2.5 py-2 mt-0.5"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="px-3 py-1.5 rounded border border-slate-200 text-xs font-bold text-slate-600"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded bg-sky-600 hover:bg-sky-700 text-white text-xs font-black"
                >
                  Criar Obra
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL: CONFIRMAR EXCLUSÃO DE OBRA
          ==================================================================== */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-3">
          <div className="bg-white rounded-xl border border-slate-200 w-full max-w-sm p-4 space-y-3 shadow-xl">
            <div className="flex items-center gap-2 text-rose-600">
              <AlertTriangle className="w-5 h-5" />
              <h3 className="text-sm font-black">Excluir Obra?</h3>
            </div>
            <p className="text-xs text-slate-600">
              Tem certeza que deseja excluir permanentemente a obra{' '}
              <strong className="text-slate-900">{deleteTarget.nickname}</strong>? Essa ação remove os dados localmente e no Supabase.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-3 py-1.5 rounded border border-slate-200 text-xs font-bold text-slate-600"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmDeleteProject}
                className="px-3 py-1.5 rounded bg-rose-600 hover:bg-rose-700 text-white text-xs font-black"
              >
                Sim, Excluir Obra
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL: CONFIGURAÇÃO SUPABASE
          ==================================================================== */}
      {showSupaModal && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-3">
          <div className="bg-white rounded-xl border border-slate-200 w-full max-w-lg p-4 space-y-3 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                <Database className="w-4 h-4 text-sky-600" /> Conexão Nuvem (Supabase)
              </h3>
              <button type="button" onClick={() => setShowSupaModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleTestAndSaveSupabase} className="space-y-2.5">
              <div>
                <label className="text-[11px] font-bold text-slate-600">Project URL (somente até .supabase.co)</label>
                <input
                  type="text"
                  placeholder="https://seu-projeto.supabase.co"
                  value={supaDraft.url}
                  onChange={(e) => setSupaDraft({ ...supaDraft, url: e.target.value })}
                  className="w-full text-xs border border-slate-200 rounded px-2.5 py-1.5 mt-0.5"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-600">Anon Public Key</label>
                <input
                  type="text"
                  placeholder="eyJhbGci..."
                  value={supaDraft.anonKey}
                  onChange={(e) => setSupaDraft({ ...supaDraft, anonKey: e.target.value })}
                  className="w-full text-xs border border-slate-200 rounded px-2.5 py-1.5 mt-0.5"
                />
              </div>

              {supaStatusMsg && (
                <p className="text-[11px] font-semibold bg-slate-100 text-slate-800 p-2 rounded">
                  {supaStatusMsg}
                </p>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={supaLoading}
                  className="px-3 py-1.5 rounded bg-sky-600 hover:bg-sky-700 text-white text-xs font-black flex items-center gap-1"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${supaLoading ? 'animate-spin' : ''}`} />
                  Testar e Conectar
                </button>
                {supaConfig.connected && (
                  <button
                    type="button"
                    onClick={pushAllToSupabase}
                    disabled={supaLoading}
                    className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1"
                  >
                    <Upload className="w-3.5 h-3.5" /> Enviar Obras Locais para Nuvem
                  </button>
                )}
              </div>
            </form>

            <div className="pt-2 border-t border-slate-100 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-slate-600 uppercase">Script SQL (Supabase SQL Editor)</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(SUPABASE_SQL_SCRIPT);
                    setCopiedSql(true);
                    setTimeout(() => setCopiedSql(false), 2000);
                  }}
                  className="text-[10px] font-bold text-sky-600 flex items-center gap-1"
                >
                  {copiedSql ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  {copiedSql ? 'Copiado!' : 'Copiar SQL'}
                </button>
              </div>
              <pre className="text-[10px] bg-slate-900 text-slate-100 p-2 rounded overflow-x-auto">
                {SUPABASE_SQL_SCRIPT}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
