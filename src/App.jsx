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
// CONFIGURAÇÕES INICIAIS & CONSTANTES LAZERTEC PISCINAS (v2.16)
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
const APP_VERSION = 'v2.16';

const STORAGE_KEYS = {
  PROJECTS: 'lazertec_erp_projects_v2',
  CONTRACTOR_PAYMENTS: 'lazertec_erp_contractor_payments_v1',
  AUTH_SESSION: 'lazertec_erp_auth_session_v1',
  ACCESS_LOGS: 'lazertec_erp_access_logs_v1',
  SUPABASE_URL: 'lazertec_supabase_url',
  SUPABASE_KEY: 'lazertec_supabase_key',
  GEMINI_KEY: 'lazertec_gemini_key'
};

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
// FUNÇÕES UTILITÁRIAS & CÁLCULOS FINANCEIROS / PRAZOS
// ============================================================================
const formatBRL = (val) => {
  const num = Number(val) || 0;
  return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
};

const formatCompactBRL = (val) => {
  const num = Number(val) || 0;
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';
  if (abs >= 1000000) return `${sign}R$ ${(abs / 1000000).toFixed(2).replace('.', ',')}M`;
  if (abs >= 1000) return `${sign}R$ ${(abs / 1000).toFixed(1).replace('.', ',')}k`;
  return formatBRL(num);
};

const formatDateBR = (isoDate) => {
  if (!isoDate) return '-';
  const parts = isoDate.split('T')[0].split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
};

const todayISO = () => new Date().toISOString().split('T')[0];

const normalizeText = (str) =>
  (str || '')
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

const getSupplyRowTotal = (item) => {
  if (!item) return 0;
  const qty = Number(item.quantity);
  const unit = Number(item.unitPrice);
  if (item.unitPrice !== undefined && item.unitPrice !== null && item.unitPrice !== '' && !Number.isNaN(unit)) {
    const validQty = !Number.isNaN(qty) && qty > 0 ? qty : 1;
    return validQty * unit;
  }
  return Number(item.total) || 0;
};

function addDeadlineDays(startDateStr, days, type = 'uteis') {
  if (!startDateStr || !days) return null;
  const [y, m, d] = startDateStr.split('-').map(Number);
  if (!y || !m || !d) return null;
  const date = new Date(y, m - 1, d);
  let remaining = Math.max(0, Number(days));
  if (type === 'corridos') {
    date.setDate(date.getDate() + remaining);
  } else {
    while (remaining > 0) {
      date.setDate(date.getDate() + 1);
      const dayOfWeek = date.getDay();
      if (dayOfWeek !== 0 && dayOfWeek !== 6) {
        remaining--;
      }
    }
  }
  return date.toISOString().split('T')[0];
}

function diffDaysBetween(fromIso, toIso) {
  if (!fromIso || !toIso) return 0;
  const d1 = new Date(fromIso + 'T00:00:00');
  const d2 = new Date(toIso + 'T00:00:00');
  return Math.round((d2 - d1) / (1000 * 60 * 60 * 24));
}

function calcProjectMetrics(project) {
  const baseSale = Number(project.baseSaleValue) || 0;
  const salesAdd = (project.salesAdditions || []).reduce((s, a) => s + (Number(a.value) || 0), 0);
  const grossSale = baseSale + salesAdd;

  const received = (project.receipts || []).reduce((s, r) => s + (Number(r.value) || 0), 0);
  const toReceive = Math.max(0, grossSale - received);

  const laborGroups = project.laborGroups || [];
  let laborContracted = 0;
  let laborPaid = 0;
  laborGroups.forEach((g) => {
    const gAdd = (g.additions || []).reduce((s, a) => s + (Number(a.value) || 0), 0);
    laborContracted += (Number(g.budget) || 0) + gAdd;
    laborPaid += (g.payments || []).reduce((s, p) => s + (Number(p.value) || 0), 0);
  });
  const laborToPay = Math.max(0, laborContracted - laborPaid);

  const materials = project.materials || [];
  const matRealized = materials
    .filter((m) => m.status !== 'A Comprar')
    .reduce((s, m) => s + getSupplyRowTotal(m), 0);
  const matForecast = materials
    .filter((m) => m.status === 'A Comprar')
    .reduce((s, m) => s + getSupplyRowTotal(m), 0);
  const matTotal = matRealized + matForecast;

  const equipment = project.equipment || [];
  const eqRealized = equipment
    .filter((e) => e.status !== 'A Comprar')
    .reduce((s, e) => s + getSupplyRowTotal(e), 0);
  const eqForecast = equipment
    .filter((e) => e.status === 'A Comprar')
    .reduce((s, e) => s + getSupplyRowTotal(e), 0);
  const eqTotal = eqRealized + eqForecast;

  const invoicedTotal = (project.invoices || []).reduce((s, nf) => s + (Number(nf.value) || 0), 0);
  const taxesInvoiced = (project.invoices || []).reduce((s, nf) => s + (Number(nf.taxAmount) || 0), 0);
  const taxRate = Number(project.estimatedTaxRate) || 0;
  const toInvoice = Math.max(0, grossSale - invoicedTotal);
  const taxesForecast = toInvoice * (taxRate / 100);
  const taxesTotal = taxesInvoiced > 0 ? taxesInvoiced + taxesForecast : grossSale * (taxRate / 100);

  const realizedCosts = laborPaid + matRealized + eqRealized + taxesInvoiced;
  const forecastCosts = laborToPay + matForecast + eqForecast + taxesForecast;
  const totalCosts = realizedCosts + forecastCosts;

  const realBalance = received - realizedCosts;
  const projectedProfit = grossSale - totalCosts;
  const projectedMarginPct = grossSale > 0 ? (projectedProfit / grossSale) * 100 : 0;

  const pctReceived = grossSale > 0 ? (received / grossSale) * 100 : 0;
  const pctCosts = grossSale > 0 ? (totalCosts / grossSale) * 100 : 0;

  const checklists = project.checklists || [];
  const checkTotal = checklists.length;
  const checkDone = checklists.filter((c) => c.checked).length;
  const pctChecklist = checkTotal > 0 ? Math.round((checkDone / checkTotal) * 100) : 0;

  const stageIdx = Math.max(0, STAGES.indexOf(project.stage));
  const pctStage = Math.round((stageIdx / (STAGES.length - 1)) * 100);

  const estimatedEndDate = addDeadlineDays(project.startDate, project.deadlineDays, project.deadlineType);
  const today = todayISO();
  let pctSchedule = 0;
  let daysRemaining = null;
  let isOverdue = false;
  let daysOverdue = 0;

  if (project.startDate && estimatedEndDate) {
    const totalSpan = Math.max(1, diffDaysBetween(project.startDate, estimatedEndDate));
    const elapsed = Math.max(0, diffDaysBetween(project.startDate, today));
    pctSchedule = Math.min(100, Math.round((elapsed / totalSpan) * 100));
    const diffEnd = diffDaysBetween(today, estimatedEndDate);
    if (project.stage !== 'Concluída' && diffEnd < 0) {
      isOverdue = true;
      daysOverdue = Math.abs(diffEnd);
      daysRemaining = 0;
    } else {
      daysRemaining = Math.max(0, diffEnd);
    }
  }

  return {
    baseSale,
    salesAdd,
    grossSale,
    received,
    toReceive,
    laborContracted,
    laborPaid,
    laborToPay,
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
    totalCosts,
    realBalance,
    projectedProfit,
    projectedMarginPct,
    pctReceived,
    pctCosts,
    checkTotal,
    checkDone,
    pctChecklist,
    pctStage,
    estimatedEndDate,
    pctSchedule,
    daysRemaining,
    isOverdue,
    daysOverdue
  };
}

// ============================================================================
// PARSER LOCAL GRATUITO (VOZ / ÁUDIO PARA ITENS DE OBRA)
// ============================================================================
function parseMaterialsLocally(transcriptText) {
  if (!transcriptText || !transcriptText.trim()) return [];
  const cleaned = transcriptText
    .replace(/\b(preciso de|manda|comprar|solicito|favor enviar|por favor|também|e mais)\b/gi, ',')
    .replace(/\b(e)\b(?=\s*\d)/gi, ',');

  const parts = cleaned
    .split(/[,;\n.]+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 2);

  const unitRegex =
    /^(\d+(?:[.,]\d+)?)\s*(sacos?|saco|m3|m³|metros?\s*c[uú]bicos?|m2|m²|metros?\s*quadrados?|metros?|m|latas?|gal[õo]es?|gal[ãa]o|barras?|varas?|unidades?|unid\.?|un|pe[çc]as?|p[çc]s?|caixas?|cxs?|rolos?|kg|quilos?|litros?|l|baldes?)\s*(?:de\s+)?(.+)$/i;
  const qtyOnlyRegex = /^(\d+(?:[.,]\d+)?)\s+(?:de\s+)?(.+)$/i;

  return parts.map((segment, idx) => {
    const mUnit = segment.match(unitRegex);
    if (mUnit) {
      return {
        id: `loc-${Date.now()}-${idx}`,
        quantity: mUnit[1].replace(',', '.'),
        unit: mUnit[2].toLowerCase(),
        description: mUnit[3].charAt(0).toUpperCase() + mUnit[3].slice(1),
        observation: ''
      };
    }
    const mQty = segment.match(qtyOnlyRegex);
    if (mQty) {
      return {
        id: `loc-${Date.now()}-${idx}`,
        quantity: mQty[1].replace(',', '.'),
        unit: 'un',
        description: mQty[2].charAt(0).toUpperCase() + mQty[2].slice(1),
        observation: ''
      };
    }
    return {
      id: `loc-${Date.now()}-${idx}`,
      quantity: '1',
      unit: 'un',
      description: segment.charAt(0).toUpperCase() + segment.slice(1),
      observation: ''
    };
  });
}

// ============================================================================
// COMPONENTE DE BLOCO COMPACTÁVEL (+ / −)
// ============================================================================
function CollapsibleBlock({
  title,
  icon: Icon,
  defaultOpen = true,
  rightContent = null,
  children,
  className = '',
  bodyClassName = 'p-2.5',
  darkHeader = false
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className={`bg-white border border-slate-300 rounded-lg shadow-xs overflow-hidden ${className}`}>
      <div
        className={`flex items-center justify-between px-2.5 py-1.5 border-b select-none ${
          darkHeader
            ? 'bg-[#041028] text-white border-slate-800'
            : 'bg-slate-100/90 text-slate-900 border-slate-300'
        }`}
      >
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="flex items-center gap-1.5 text-left font-bold text-xs tracking-tight flex-1 min-w-0 cursor-pointer"
        >
          <span
            className={`w-4 h-4 rounded flex items-center justify-center text-[11px] font-black shrink-0 ${
              darkHeader
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40'
                : 'bg-white text-[#0050A5] border border-slate-300'
            }`}
          >
            {open ? '−' : '+'}
          </span>
          {Icon && <Icon className={`w-3.5 h-3.5 shrink-0 ${darkHeader ? 'text-[#00A2C9]' : 'text-[#0050A5]'}`} />}
          <span className="truncate">{title}</span>
        </button>
        {rightContent && <div className="flex items-center gap-1.5 shrink-0 ml-2">{rightContent}</div>}
      </div>
      {open && <div className={bodyClassName}>{children}</div>}
    </div>
  );
}

// ============================================================================
// COMPONENTE MINI ANEL DE PROGRESSO (SVG LEVE)
// ============================================================================
function MiniRing({ pct = 0, size = 34, stroke = 3.5, color = '#0050A5' }) {
  const safePct = Math.max(0, Math.min(100, Number(pct) || 0));
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (safePct / 100) * circ;
  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e2e8f0" strokeWidth={stroke} />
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
      <span className="absolute text-[9px] font-black text-slate-900">{safePct}%</span>
    </div>
  );
}

// ============================================================================
// FAIXA PADRONIZADA DOS 9 INDICADORES PRINCIPAIS (CLICÁVEIS -> DRILL-DOWN)
// ============================================================================
function KpiStrip({ metrics, onSelectKpi }) {
  const cards = [
    {
      key: 'venda_bruta',
      label: 'Venda Bruta',
      value: formatBRL(metrics.grossSale),
      sub: `Base ${formatCompactBRL(metrics.baseSale)} + Adit. ${formatCompactBRL(metrics.salesAdd)}`,
      tone: 'border-slate-300 bg-white',
      valColor: 'text-slate-950'
    },
    {
      key: 'recebido',
      label: 'Recebido',
      value: formatBRL(metrics.received),
      sub: `${metrics.pctReceived.toFixed(1)}% do contrato`,
      tone: 'border-emerald-300 bg-emerald-50/70',
      valColor: 'text-emerald-800'
    },
    {
      key: 'a_receber',
      label: 'A Receber',
      value: formatBRL(metrics.toReceive),
      sub: `${(100 - metrics.pctReceived).toFixed(1)}% saldo cliente`,
      tone: 'border-sky-300 bg-sky-50/70',
      valColor: 'text-[#0050A5]'
    },
    {
      key: 'custo_realizado',
      label: 'Custo Realizado',
      value: formatBRL(metrics.realizedCosts),
      sub: `MDO + Mat/Eq + Impostos pagos`,
      tone: 'border-rose-300 bg-rose-50/70',
      valColor: 'text-rose-800'
    },
    {
      key: 'custo_previsto',
      label: 'Custo Previsto',
      value: formatBRL(metrics.forecastCosts),
      sub: `A pagar MDO + A comprar + Imp.`,
      tone: 'border-amber-300 bg-amber-50/70',
      valColor: 'text-amber-900'
    },
    {
      key: 'custo_total',
      label: 'Custo Total',
      value: formatBRL(metrics.totalCosts),
      sub: `${metrics.pctCosts.toFixed(1)}% da venda bruta`,
      tone: 'border-slate-300 bg-slate-50',
      valColor: 'text-slate-900'
    },
    {
      key: 'saldo_real',
      label: 'Saldo Real Obra',
      value: formatBRL(metrics.realBalance),
      sub: `Recebido − Custo Realizado`,
      tone: metrics.realBalance >= 0 ? 'border-teal-400 bg-teal-50/80' : 'border-rose-400 bg-rose-100/80',
      valColor: metrics.realBalance >= 0 ? 'text-teal-900' : 'text-rose-900'
    },
    {
      key: 'lucro_projetado',
      label: 'Lucro Projetado',
      value: formatBRL(metrics.projectedProfit),
      sub: `Margem ${metrics.projectedMarginPct.toFixed(1)}%`,
      tone: metrics.projectedProfit >= 0 ? 'border-blue-400 bg-blue-50/80' : 'border-rose-400 bg-rose-100/80',
      valColor: metrics.projectedProfit >= 0 ? 'text-[#0050A5]' : 'text-rose-900'
    },
    {
      key: 'prazo_obra',
      label: 'Prazo Obra',
      value: metrics.estimatedEndDate ? formatDateBR(metrics.estimatedEndDate) : 'Sem data',
      sub: metrics.isOverdue
        ? `ATRASADA (${metrics.daysOverdue}d)`
        : metrics.daysRemaining !== null
        ? `${metrics.daysRemaining}d restantes (${metrics.pctSchedule}%)`
        : 'Definir início/prazo',
      tone: metrics.isOverdue ? 'border-rose-500 bg-rose-50' : 'border-cyan-300 bg-cyan-50/60',
      valColor: metrics.isOverdue ? 'text-rose-800' : 'text-[#041028]'
    }
  ];

  return (
    <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-1.5">
      {cards.map((c) => (
        <button
          key={c.key}
          type="button"
          onClick={() => onSelectKpi && onSelectKpi(c.key)}
          title="Clique para detalhar (Drill-Down)"
          className={`text-left border rounded-lg px-2 py-1.5 shadow-2xs hover:ring-2 hover:ring-[#00A2C9] transition cursor-pointer ${c.tone}`}
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[9.5px] font-bold uppercase tracking-tight text-slate-600 truncate">{c.label}</span>
            <ChevronRight className="w-2.5 h-2.5 text-slate-400 shrink-0" />
          </div>
          <div className={`text-xs sm:text-[13px] font-black leading-tight mt-0.5 truncate ${c.valColor}`}>
            {c.value}
          </div>
          <div className="text-[9px] text-slate-600 truncate mt-0.5">{c.sub}</div>
        </button>
      ))}
    </div>
  );
}

// ============================================================================
// MODAL DE DRILL-DOWN (NÍVEL 1: OBRAS / CATEGORIAS -> NÍVEL 2: LANÇAMENTOS)
// ============================================================================
function DrillDownModal({ drillState, projects, onClose, onNavigateToTab }) {
  const [selectedProjectId, setSelectedProjectId] = useState(drillState?.projectId || null);

  useEffect(() => {
    setSelectedProjectId(drillState?.projectId || null);
  }, [drillState]);

  if (!drillState) return null;

  const kpiTitles = {
    venda_bruta: 'Detalhamento — Venda Bruta',
    recebido: 'Detalhamento — Valores Recebidos',
    a_receber: 'Detalhamento — Saldo a Receber',
    custo_realizado: 'Detalhamento — Custos Realizados',
    custo_previsto: 'Detalhamento — Custos Previstos',
    custo_total: 'Detalhamento — Custo Total Consolidado',
    saldo_real: 'Detalhamento — Saldo Real (Caixa da Obra)',
    lucro_projetado: 'Detalhamento — Lucro Projetado',
    prazo_obra: 'Detalhamento — Prazos e Cronograma'
  };

  const getMetricValue = (m, key) => {
    switch (key) {
      case 'venda_bruta':
        return m.grossSale;
      case 'recebido':
        return m.received;
      case 'a_receber':
        return m.toReceive;
      case 'custo_realizado':
        return m.realizedCosts;
      case 'custo_previsto':
        return m.forecastCosts;
      case 'custo_total':
        return m.totalCosts;
      case 'saldo_real':
        return m.realBalance;
      case 'lucro_projetado':
        return m.projectedProfit;
      default:
        return 0;
    }
  };

  const activeProject = selectedProjectId ? projects.find((p) => p.id === selectedProjectId) : null;

  const buildDetailedRows = (proj, key) => {
    const rows = [];
    const m = calcProjectMetrics(proj);

    if (key === 'venda_bruta' || key === 'a_receber' || key === 'lucro_projetado') {
      rows.push({
        cat: 'Contrato Base',
        desc: `Contrato Principal (${proj.nickname})`,
        date: proj.contractDate,
        val: m.baseSale,
        tab: 'vendas'
      });
      (proj.salesAdditions || []).forEach((a) =>
        rows.push({ cat: 'Aditivo Venda', desc: a.description, date: a.date, val: Number(a.value) || 0, tab: 'vendas' })
      );
    }

    if (key === 'recebido' || key === 'saldo_real') {
      (proj.receipts || []).forEach((r) =>
        rows.push({
          cat: 'Recebimento',
          desc: r.description,
          date: r.date,
          val: Number(r.value) || 0,
          tab: 'vendas'
        })
      );
    }

    if (key === 'custo_realizado' || key === 'custo_total' || key === 'saldo_real' || key === 'lucro_projetado') {
      const sign = key === 'saldo_real' || key === 'lucro_projetado' ? -1 : 1;
      (proj.laborGroups || []).forEach((g) => {
        (g.payments || []).forEach((p) =>
          rows.push({
            cat: `MDO Pago (${g.contractor || g.name})`,
            desc: p.description,
            date: p.date,
            val: sign * (Number(p.value) || 0),
            tab: 'mao_de_obra'
          })
        );
      });
      (proj.materials || [])
        .filter((it) => it.status !== 'A Comprar')
        .forEach((it) =>
          rows.push({
            cat: `Material (${it.status})`,
            desc: `${it.item} (${it.supplier || 'S/ Forn.'})`,
            date: it.date,
            val: sign * getSupplyRowTotal(it),
            tab: 'materiais'
          })
        );
      (proj.equipment || [])
        .filter((it) => it.status !== 'A Comprar')
        .forEach((it) =>
          rows.push({
            cat: `Equipamento (${it.status})`,
            desc: `${it.item} (${it.supplier || 'S/ Forn.'})`,
            date: it.date,
            val: sign * getSupplyRowTotal(it),
            tab: 'equipamentos'
          })
        );
      if (m.taxesInvoiced > 0) {
        rows.push({
          cat: 'Impostos NFs Emitidas',
          desc: 'Tributos apurados sobre notas emitidas',
          date: '',
          val: sign * m.taxesInvoiced,
          tab: 'contabilidade'
        });
      }
    }

    if (key === 'custo_previsto' || key === 'custo_total' || key === 'lucro_projetado') {
      const sign = key === 'lucro_projetado' ? -1 : 1;
      (proj.laborGroups || []).forEach((g) => {
        const gBudget =
          (Number(g.budget) || 0) + (g.additions || []).reduce((s, a) => s + (Number(a.value) || 0), 0);
        const gPaid = (g.payments || []).reduce((s, p) => s + (Number(p.value) || 0), 0);
        const rem = Math.max(0, gBudget - gPaid);
        if (rem > 0) {
          rows.push({
            cat: 'MDO a Pagar',
            desc: `${g.name} — ${g.contractor || 'A definir'}`,
            date: g.endDate,
            val: sign * rem,
            tab: 'mao_de_obra'
          });
        }
      });
      (proj.materials || [])
        .filter((it) => it.status === 'A Comprar')
        .forEach((it) =>
          rows.push({
            cat: 'Material (Previsão)',
            desc: it.item,
            date: it.date,
            val: sign * getSupplyRowTotal(it),
            tab: 'materiais'
          })
        );
      (proj.equipment || [])
        .filter((it) => it.status === 'A Comprar')
        .forEach((it) =>
          rows.push({
            cat: 'Equipamento (Previsão)',
            desc: it.item,
            date: it.date,
            val: sign * getSupplyRowTotal(it),
            tab: 'equipamentos'
          })
        );
      if (m.taxesForecast > 0) {
        rows.push({
          cat: 'Impostos Previstos',
          desc: `Estimativa (${proj.estimatedTaxRate || 0}% sobre saldo a faturar)`,
          date: '',
          val: sign * m.taxesForecast,
          tab: 'contabilidade'
        });
      }
    }

    if (key === 'prazo_obra') {
      rows.push({
        cat: 'Cronograma',
        desc: `Início: ${formatDateBR(proj.startDate)} | Prazo: ${proj.deadlineDays} dias ${proj.deadlineType} | Término Previsto: ${formatDateBR(m.estimatedEndDate)}`,
        date: m.estimatedEndDate,
        val: null,
        tab: 'cadastro'
      });
      (proj.stageHistory || []).forEach((h) =>
        rows.push({
          cat: `Etapa: ${h.stage}`,
          desc: h.notes || 'Avanço registrado',
          date: h.date,
          val: null,
          tab: 'onepage'
        })
      );
    }

    return rows;
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white border border-slate-300 rounded-xl shadow-2xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="bg-[#041028] text-white px-4 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            {activeProject && !drillState.projectId && (
              <button
                type="button"
                onClick={() => setSelectedProjectId(null)}
                className="p-1 rounded bg-white/10 hover:bg-white/20 text-cyan-300"
                title="Voltar para todas as obras"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div className="truncate">
              <div className="text-xs sm:text-sm font-bold truncate">
                {kpiTitles[drillState.kpiKey] || 'Detalhamento'}
              </div>
              <div className="text-[10px] text-cyan-300 truncate">
                {activeProject
                  ? `Obra: ${activeProject.nickname} — Clique em um lançamento para abrir a aba`
                  : 'Nível 1: Selecione uma obra para ver os lançamentos individuais'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-white/15 text-slate-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 overflow-y-auto space-y-2 text-xs">
          {!activeProject ? (
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-100 text-[10px] uppercase text-slate-700 border-b border-slate-300">
                  <tr>
                    <th className="py-1.5 px-2.5">Obra</th>
                    <th className="py-1.5 px-2">Etapa Atual</th>
                    <th className="py-1.5 px-2 text-right">
                      {drillState.kpiKey === 'prazo_obra' ? 'Término Previsto' : 'Valor Apurado'}
                    </th>
                    <th className="py-1.5 px-2 text-center">Detalhar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {projects.map((p) => {
                    const m = calcProjectMetrics(p);
                    const val = getMetricValue(m, drillState.kpiKey);
                    return (
                      <tr
                        key={p.id}
                        onClick={() => setSelectedProjectId(p.id)}
                        className="hover:bg-blue-50/70 cursor-pointer"
                      >
                        <td className="py-1.5 px-2.5 font-bold text-[#0050A5]">{p.nickname}</td>
                        <td className="py-1.5 px-2 text-slate-700">{p.stage}</td>
                        <td className="py-1.5 px-2 text-right font-black text-slate-900">
                          {drillState.kpiKey === 'prazo_obra'
                            ? `${formatDateBR(m.estimatedEndDate)} (${m.isOverdue ? `Atrasada ${m.daysOverdue}d` : `${m.daysRemaining ?? 0}d`})`
                            : formatBRL(val)}
                        </td>
                        <td className="py-1.5 px-2 text-center">
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#007B9E]">
                            Abrir <ChevronRight className="w-3 h-3" />
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-slate-100 text-[10px] uppercase text-slate-700 border-b border-slate-300">
                    <tr>
                      <th className="py-1.5 px-2.5">Categoria</th>
                      <th className="py-1.5 px-2">Descrição / Lançamento</th>
                      <th className="py-1.5 px-2">Data</th>
                      <th className="py-1.5 px-2 text-right">Valor</th>
                      <th className="py-1.5 px-2 text-center">Ir p/ Aba</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {buildDetailedRows(activeProject, drillState.kpiKey).map((row, i) => (
                      <tr key={i} className="hover:bg-slate-50">
                        <td className="py-1.5 px-2.5 font-semibold text-slate-700 whitespace-nowrap">{row.cat}</td>
                        <td className="py-1.5 px-2 text-slate-900">{row.desc}</td>
                        <td className="py-1.5 px-2 text-slate-600 whitespace-nowrap">{formatDateBR(row.date)}</td>
                        <td
                          className={`py-1.5 px-2 text-right font-bold whitespace-nowrap ${
                            row.val !== null && row.val < 0 ? 'text-rose-700' : 'text-slate-900'
                          }`}
                        >
                          {row.val !== null ? formatBRL(row.val) : '—'}
                        </td>
                        <td className="py-1.5 px-2 text-center">
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onNavigateToTab(activeProject.id, row.tab);
                            }}
                            className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-[#0050A5] hover:bg-[#0050A5] hover:text-white transition"
                          >
                            Ver Aba
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MODAL DE VISUALIZAÇÃO DE ANEXO (PROJETO / COMPROVANTE / NF)
// ============================================================================
function AttachmentPreviewModal({ attachment, onClose }) {
  if (!attachment) return null;
  const isPdf = attachment.type?.includes('pdf') || attachment.name?.toLowerCase().endsWith('.pdf');
  const isImage = attachment.type?.startsWith('image/');

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-300 w-full max-w-4xl h-[85vh] flex flex-col overflow-hidden">
        <div className="bg-[#041028] text-white px-4 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2 truncate">
            <FileText className="w-4 h-4 text-[#00A2C9] shrink-0" />
            <span className="text-xs sm:text-sm font-bold truncate">{attachment.name || 'Documento Anexo'}</span>
          </div>
          <div className="flex items-center gap-2">
            {attachment.dataUrl && (
              <a
                href={attachment.dataUrl}
                download={attachment.name || 'anexo-lazertec'}
                className="text-xs font-bold bg-[#007B9E] hover:bg-[#00A2C9] text-white px-2.5 py-1 rounded flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" /> Baixar
              </a>
            )}
            <button type="button" onClick={onClose} className="p-1 rounded hover:bg-white/15">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="flex-1 bg-slate-100 flex items-center justify-center overflow-auto p-3">
          {!attachment.dataUrl ? (
            <div className="text-center max-w-md p-6 bg-white rounded-xl border border-slate-300">
              <FileText className="w-10 h-10 text-[#0050A5] mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-900">{attachment.name}</p>
              <p className="text-xs text-slate-600 mt-1">
                Arquivo demonstrativo vinculado. Faça o upload de um arquivo PDF ou imagem real na aba Dados Cadastrais para visualizá-lo aqui.
              </p>
            </div>
          ) : isPdf ? (
            <iframe src={attachment.dataUrl} title={attachment.name} className="w-full h-full rounded border bg-white" />
          ) : isImage ? (
            <img src={attachment.dataUrl} alt={attachment.name} className="max-w-full max-h-full object-contain rounded shadow" />
          ) : (
            <div className="text-center p-6 bg-white rounded-xl border">
              <p className="text-sm font-bold text-slate-900 mb-2">{attachment.name}</p>
              <a
                href={attachment.dataUrl}
                download={attachment.name}
                className="inline-flex items-center gap-1.5 text-xs font-bold bg-[#0050A5] text-white px-4 py-2 rounded-lg"
              >
                <Download className="w-4 h-4" /> Fazer Download do Arquivo
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// VISÃO GERAL: PAINEL PRINCIPAL (9 KPIs + GRÁFICOS 12M & % + CARTEIRA)
// ============================================================================
function OverviewPanel({
  projects,
  onSelectProject,
  onOpenNewProject,
  onOpenDrillDown,
  onRequestDeleteProject
}) {
  const [chartMode, setChartMode] = useState('ambos'); // 'ambos' | 'mensal' | 'percentual'

  const portfolio = useMemo(() => {
    let grossSale = 0,
      baseSale = 0,
      salesAdd = 0,
      received = 0,
      toReceive = 0,
      realizedCosts = 0,
      forecastCosts = 0,
      totalCosts = 0,
      realBalance = 0,
      projectedProfit = 0,
      laborTotal = 0,
      matTotal = 0,
      eqTotal = 0,
      taxesTotal = 0;

    projects.forEach((p) => {
      const m = calcProjectMetrics(p);
      grossSale += m.grossSale;
      baseSale += m.baseSale;
      salesAdd += m.salesAdd;
      received += m.received;
      toReceive += m.toReceive;
      realizedCosts += m.realizedCosts;
      forecastCosts += m.forecastCosts;
      totalCosts += m.totalCosts;
      realBalance += m.realBalance;
      projectedProfit += m.projectedProfit;
      laborTotal += m.laborContracted;
      matTotal += m.matTotal;
      eqTotal += m.eqTotal;
      taxesTotal += m.taxesTotal;
    });

    const pctReceived = grossSale > 0 ? (received / grossSale) * 100 : 0;
    const pctCosts = grossSale > 0 ? (totalCosts / grossSale) * 100 : 0;
    const projectedMarginPct = grossSale > 0 ? (projectedProfit / grossSale) * 100 : 0;

    return {
      grossSale,
      baseSale,
      salesAdd,
      received,
      toReceive,
      realizedCosts,
      forecastCosts,
      totalCosts,
      realBalance,
      projectedProfit,
      projectedMarginPct,
      pctReceived,
      pctCosts,
      laborTotal,
      matTotal,
      eqTotal,
      taxesTotal,
      estimatedEndDate: null,
      daysRemaining: null,
      isOverdue: false,
      daysOverdue: 0,
      pctSchedule: 0
    };
  }, [projects]);

  // Gráfico Mensal (Últimos 12 meses móveis)
  const monthly12 = useMemo(() => {
    const now = new Date();
    const months = [];
    const monthNames = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      months.push({
        ym,
        label: `${monthNames[d.getMonth()]}/${String(d.getFullYear()).slice(2)}`,
        vendas: 0,
        recebido: 0,
        custos: 0
      });
    }

    const addToMonth = (dateStr, field, amount) => {
      if (!dateStr || !amount) return;
      const ym = dateStr.slice(0, 7);
      const found = months.find((m) => m.ym === ym);
      if (found) found[field] += Number(amount) || 0;
    };

    projects.forEach((p) => {
      addToMonth(p.contractDate || p.startDate, 'vendas', p.baseSaleValue);
      (p.salesAdditions || []).forEach((a) => addToMonth(a.date, 'vendas', a.value));
      (p.receipts || []).forEach((r) => addToMonth(r.date, 'recebido', r.value));
      (p.laborGroups || []).forEach((g) => {
        (g.payments || []).forEach((pay) => addToMonth(pay.date, 'custos', pay.value));
      });
      (p.materials || [])
        .filter((it) => it.status !== 'A Comprar')
        .forEach((it) => addToMonth(it.date, 'custos', getSupplyRowTotal(it)));
      (p.equipment || [])
        .filter((it) => it.status !== 'A Comprar')
        .forEach((it) => addToMonth(it.date, 'custos', getSupplyRowTotal(it)));
    });

    const maxVal = Math.max(10000, ...months.flatMap((m) => [m.vendas, m.recebido, m.custos]));
    return { months, maxVal };
  }, [projects]);

  const pctDenominator = Math.max(1, portfolio.grossSale);
  const expenseSegments = [
    {
      key: 'mdo',
      label: 'Mão de Obra',
      val: portfolio.laborTotal,
      pct: (portfolio.laborTotal / pctDenominator) * 100,
      color: 'bg-[#0050A5]'
    },
    {
      key: 'mat',
      label: 'Materiais',
      val: portfolio.matTotal,
      pct: (portfolio.matTotal / pctDenominator) * 100,
      color: 'bg-[#007B9E]'
    },
    {
      key: 'eq',
      label: 'Equipamentos',
      val: portfolio.eqTotal,
      pct: (portfolio.eqTotal / pctDenominator) * 100,
      color: 'bg-cyan-500'
    },
    {
      key: 'imp',
      label: 'Impostos',
      val: portfolio.taxesTotal,
      pct: (portfolio.taxesTotal / pctDenominator) * 100,
      color: 'bg-amber-500'
    }
  ];

  const pctBars = [
    {
      key: 'venda',
      label: 'Venda Bruta',
      val: portfolio.grossSale,
      pct: 100,
      color: 'bg-[#041028]'
    },
    {
      key: 'recebido',
      label: 'Recebido',
      val: portfolio.received,
      pct: (portfolio.received / pctDenominator) * 100,
      color: 'bg-emerald-600'
    },
    {
      key: 'despesas',
      label: 'Despesas (MDO + Mat. + Equip. + Imp.)',
      val: portfolio.totalCosts,
      pct: (portfolio.totalCosts / pctDenominator) * 100,
      segments: expenseSegments
    },
    {
      key: 'lucro',
      label: 'Lucro Projetado',
      val: portfolio.projectedProfit,
      pct: Math.max(0, (portfolio.projectedProfit / pctDenominator) * 100),
      color: portfolio.projectedProfit >= 0 ? 'bg-teal-600' : 'bg-rose-600'
    }
  ];

  return (
    <div className="space-y-2.5">
      {/* 9 Indicadores Principais */}
      <KpiStrip
        metrics={portfolio}
        onSelectKpi={(kpiKey) => onOpenDrillDown({ kpiKey, projectId: null })}
      />

      {/* Gráficos Consolidados */}
      <CollapsibleBlock
        title="Análise Gráfica da Carteira (Últimos 12 Meses & Comparativo %)"
        icon={TrendingUp}
        rightContent={
          <div className="flex items-center gap-1 bg-white border border-slate-300 rounded p-0.5 text-[10px]">
            {[
              { id: 'ambos', label: 'Ambos' },
              { id: 'mensal', label: '12 Meses' },
              { id: 'percentual', label: 'Comparativo %' }
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setChartMode(opt.id)}
                className={`px-2 py-0.5 rounded font-bold transition ${
                  chartMode === opt.id ? 'bg-[#0050A5] text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        }
      >
        <div className={`grid gap-3 ${chartMode === 'ambos' ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'}`}>
          {(chartMode === 'ambos' || chartMode === 'mensal') && (
            <div className="border border-slate-200 rounded-lg p-2.5 bg-slate-50/50">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-800">Evolução Mensal (Últimos 12 Meses)</span>
                <div className="flex items-center gap-2 text-[9.5px] font-semibold">
                  <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-xs bg-[#0050A5] inline-block" /> Vendas</span>
                  <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-xs bg-emerald-600 inline-block" /> Recebido</span>
                  <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-xs bg-rose-500 inline-block" /> Custos</span>
                </div>
              </div>
              <div className="h-36 flex items-end gap-1 pt-4 border-b border-slate-300">
                {monthly12.months.map((m) => {
                  const hV = Math.round((m.vendas / monthly12.maxVal) * 100);
                  const hR = Math.round((m.recebido / monthly12.maxVal) * 100);
                  const hC = Math.round((m.custos / monthly12.maxVal) * 100);
                  return (
                    <div key={m.ym} className="flex-1 flex flex-col items-center h-full justify-end group">
                      <div className="w-full flex items-end justify-center gap-[1px] h-full">
                        <div
                          style={{ height: `${Math.max(2, hV)}%` }}
                          title={`${m.label} • Vendas: ${formatBRL(m.vendas)}`}
                          className="w-1/3 bg-[#0050A5] rounded-t-xs transition-all"
                        />
                        <div
                          style={{ height: `${Math.max(2, hR)}%` }}
                          title={`${m.label} • Recebido: ${formatBRL(m.recebido)}`}
                          className="w-1/3 bg-emerald-600 rounded-t-xs transition-all"
                        />
                        <div
                          style={{ height: `${Math.max(2, hC)}%` }}
                          title={`${m.label} • Custos: ${formatBRL(m.custos)}`}
                          className="w-1/3 bg-rose-500 rounded-t-xs transition-all"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="flex justify-between gap-1 mt-1">
                {monthly12.months.map((m) => (
                  <span key={m.ym} className="flex-1 text-center text-[8.5px] font-semibold text-slate-600 truncate">
                    {m.label}
                  </span>
                ))}
              </div>
            </div>
          )}

          {(chartMode === 'ambos' || chartMode === 'percentual') && (
            <div className="border border-slate-200 rounded-lg p-2.5 bg-slate-50/50">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-800">Composição Financeira (% sobre Venda Bruta)</span>
                <span className="text-[10px] font-bold text-[#0050A5]">{formatBRL(portfolio.grossSale)}</span>
              </div>
              <div className="space-y-2.5">
                {pctBars.map((b) => (
                  <div key={b.key} className="space-y-1">
                    <div className="flex justify-between text-[10.5px]">
                      <span className="font-bold text-slate-700">{b.label}</span>
                      <span className="font-bold text-slate-900">
                        {formatBRL(b.val)} <span className="text-slate-500">({b.pct.toFixed(1)}%)</span>
                      </span>
                    </div>
                    {b.segments ? (
                      <>
                        <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden flex">
                          {b.segments.map((seg) => (
                            <div
                              key={seg.key}
                              title={`${seg.label}: ${formatBRL(seg.val)} (${seg.pct.toFixed(1)}%)`}
                              className={`h-full ${seg.color} first:rounded-l-full last:rounded-r-full border-r border-white/50 last:border-r-0 transition-all`}
                              style={{ width: `${Math.min(100, Math.max(0, seg.pct))}%` }}
                            />
                          ))}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 pt-0.5 text-[9.5px] text-slate-700">
                          {b.segments.map((seg) => (
                            <span key={seg.key} className="inline-flex items-center gap-1">
                              <i className={`w-2 h-2 rounded-xs ${seg.color} inline-block`} />
                              <span className="font-semibold">{seg.label}:</span>
                              <b>{formatCompactBRL(seg.val)}</b> ({seg.pct.toFixed(1)}%)
                            </span>
                          ))}
                        </div>
                      </>
                    ) : (
                      <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${b.color}`}
                          style={{ width: `${Math.min(100, Math.max(1, b.pct))}%` }}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </CollapsibleBlock>

      {/* Carteira de Obras */}
      <CollapsibleBlock
        title={`Carteira de Obras (${projects.length})`}
        icon={Building2}
        bodyClassName="p-0"
        rightContent={
          <button
            type="button"
            onClick={onOpenNewProject}
            className="bg-[#0050A5] hover:bg-[#041028] text-white text-[11px] font-bold px-2.5 py-1 rounded flex items-center gap-1 transition"
          >
            <Plus className="w-3.5 h-3.5" /> Nova Obra
          </button>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-100 text-[10px] uppercase text-slate-700 border-b border-slate-300">
              <tr>
                <th className="py-1.5 px-2.5 w-[38%] min-w-[230px]">Obra / Cliente</th>
                <th className="py-1.5 px-2">Etapa</th>
                <th className="py-1.5 px-2 text-right">Venda Bruta</th>
                <th className="py-1.5 px-2 text-right">Recebido</th>
                <th className="py-1.5 px-2 text-right">Custo Total</th>
                <th className="py-1.5 px-2 text-center">Prazo</th>
                <th className="py-1.5 px-1.5 text-center">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {projects.map((p) => {
                const m = calcProjectMetrics(p);
                return (
                  <tr key={p.id} className="hover:bg-blue-50/50">
                    <td className="px-2.5 py-1.5 w-[38%] min-w-[230px]">
                      <button
                        type="button"
                        onClick={() => onSelectProject(p.id)}
                        className="text-left group w-full"
                      >
                        <div className="text-[10px] font-bold text-[#0050A5] group-hover:underline leading-tight">{p.nickname}</div>
                        <div className="text-[10px] text-slate-600 leading-tight">{p.client || 'Sem cliente'} • {p.neighborhood || 'SP'}</div>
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
// VISÃO GERAL: GESTÃO FINANCEIRA (DRE CONSOLIDADO + DRILL-DOWN)
// ============================================================================
function GestaoFinanceiraView({ projects, onOpenProjectTab }) {
  const [expandedRow, setExpandedRow] = useState(null);

  const summary = useMemo(() => {
    const perProject = projects.map((p) => ({ project: p, m: calcProjectMetrics(p) }));
    const sum = (fn) => perProject.reduce((acc, item) => acc + fn(item.m), 0);

    return {
      perProject,
      grossSale: sum((m) => m.grossSale),
      received: sum((m) => m.received),
      toReceive: sum((m) => m.toReceive),
      laborContracted: sum((m) => m.laborContracted),
      laborPaid: sum((m) => m.laborPaid),
      matTotal: sum((m) => m.matTotal),
      matRealized: sum((m) => m.matRealized),
      eqTotal: sum((m) => m.eqTotal),
      eqRealized: sum((m) => m.eqRealized),
      taxesTotal: sum((m) => m.taxesTotal),
      taxesInvoiced: sum((m) => m.taxesInvoiced),
      totalCosts: sum((m) => m.totalCosts),
      realizedCosts: sum((m) => m.realizedCosts),
      realBalance: sum((m) => m.realBalance),
      projectedProfit: sum((m) => m.projectedProfit)
    };
  }, [projects]);

  const rows = [
    { id: 'venda', label: '(+) Venda Bruta Contratada', realized: summary.received, projected: summary.grossSale, tab: 'vendas', getR: (m) => m.received, getP: (m) => m.grossSale },
    { id: 'mdo', label: '(−) Mão de Obra Empreiteiros', realized: -summary.laborPaid, projected: -summary.laborContracted, tab: 'mao_de_obra', getR: (m) => -m.laborPaid, getP: (m) => -m.laborContracted },
    { id: 'mat', label: '(−) Materiais de Construção', realized: -summary.matRealized, projected: -summary.matTotal, tab: 'materiais', getR: (m) => -m.matRealized, getP: (m) => -m.matTotal },
    { id: 'eq', label: '(−) Equipamentos & Automação', realized: -summary.eqRealized, projected: -summary.eqTotal, tab: 'equipamentos', getR: (m) => -m.eqRealized, getP: (m) => -m.eqTotal },
    { id: 'imp', label: '(−) Impostos / Tributação', realized: -summary.taxesInvoiced, projected: -summary.taxesTotal, tab: 'contabilidade', getR: (m) => -m.taxesInvoiced, getP: (m) => -m.taxesTotal },
    { id: 'res', label: '(=) Resultado / Lucro Operacional', realized: summary.realBalance, projected: summary.projectedProfit, tab: 'dre', highlight: true, getR: (m) => m.realBalance, getP: (m) => m.projectedProfit }
  ];

  const basePct = Math.max(1, summary.grossSale);

  return (
    <div className="space-y-2.5">
      <CollapsibleBlock
        title="DRE Consolidado da Carteira (Clique em uma linha para abrir por obra)"
        icon={PieChart}
        darkHeader
        bodyClassName="p-0"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead className="bg-slate-100 text-[10px] uppercase text-slate-700 border-b border-slate-300">
              <tr>
                <th className="py-2 px-3 text-left">Conta / Rubrica DRE</th>
                <th className="py-2 px-2.5 text-right">Realizado (Caixa)</th>
                <th className="py-2 px-2.5 text-right">Projetado (Total)</th>
                <th className="py-2 px-2.5 text-right">% s/ Venda</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {rows.map((r) => {
                const isExp = expandedRow === r.id;
                const pct = (Math.abs(r.projected) / basePct) * 100;
                return (
                  <React.Fragment key={r.id}>
                    <tr
                      onClick={() => setExpandedRow(isExp ? null : r.id)}
                      className={`cursor-pointer ${
                        r.highlight ? 'bg-blue-50 font-black text-[#041028]' : 'hover:bg-slate-50 font-semibold'
                      }`}
                    >
                      <td className="py-2 px-3 flex items-center gap-1.5">
                        {isExp ? <ChevronDown className="w-3.5 h-3.5 text-[#0050A5]" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-400" />}
                        {r.label}
                      </td>
                      <td className={`py-2 px-2.5 text-right ${r.realized < 0 ? 'text-rose-700' : 'text-emerald-800'}`}>
                        {formatBRL(r.realized)}
                      </td>
                      <td className={`py-2 px-2.5 text-right ${r.projected < 0 ? 'text-rose-800' : 'text-[#0050A5]'}`}>
                        {formatBRL(r.projected)}
                      </td>
                      <td className="py-2 px-2.5 text-right text-slate-600">{pct.toFixed(1)}%</td>
                    </tr>
                    {isExp && (
                      <tr>
                        <td colSpan={4} className="bg-slate-50 px-4 py-2 border-y border-slate-200">
                          <div className="space-y-1">
                            {summary.perProject.map(({ project, m }) => (
                              <div
                                key={project.id}
                                className="flex items-center justify-between text-[11px] py-1 px-2 bg-white rounded border border-slate-200"
                              >
                                <button
                                  type="button"
                                  onClick={() => onOpenProjectTab(project.id, r.tab)}
                                  className="font-bold text-[#0050A5] hover:underline text-left"
                                >
                                  {project.nickname}
                                </button>
                                <div className="flex items-center gap-4">
                                  <span className="text-slate-600">Realiz.: <b>{formatBRL(r.getR(m))}</b></span>
                                  <span className="text-slate-900">Projet.: <b>{formatBRL(r.getP(m))}</b></span>
                                </div>
                              </div>
                            ))}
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
    </div>
  );
}

// ============================================================================
// VISÃO GERAL: GESTÃO DE PRAZOS CONSOLIDADA
// ============================================================================
function GestaoPrazosView({ projects, onOpenProjectTab }) {
  const overdueCount = projects.filter((p) => calcProjectMetrics(p).isOverdue).length;

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-3 gap-2">
        <div className="bg-white border border-slate-300 rounded-lg p-2.5">
          <div className="text-[10px] font-bold uppercase text-slate-500">Total de Obras</div>
          <div className="text-base font-black text-slate-900">{projects.length}</div>
        </div>
        <div className="bg-emerald-50 border border-emerald-300 rounded-lg p-2.5">
          <div className="text-[10px] font-bold uppercase text-emerald-800">Dentro do Prazo</div>
          <div className="text-base font-black text-emerald-900">{projects.length - overdueCount}</div>
        </div>
        <div className="bg-rose-50 border border-rose-300 rounded-lg p-2.5">
          <div className="text-[10px] font-bold uppercase text-rose-800">Com Atraso</div>
          <div className="text-base font-black text-rose-900">{overdueCount}</div>
        </div>
      </div>

      <CollapsibleBlock title="Cronograma Consolidado por Obra" icon={Clock} darkHeader bodyClassName="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead className="bg-slate-100 text-[10px] uppercase text-slate-700 border-b border-slate-300">
              <tr>
                <th className="py-1.5 px-2.5 text-left">Obra</th>
                <th className="py-1.5 px-2 text-left">Etapa Atual</th>
                <th className="py-1.5 px-2 text-center">Início</th>
                <th className="py-1.5 px-2 text-center">Término Previsto</th>
                <th className="py-1.5 px-2 text-center">Prazo %</th>
                <th className="py-1.5 px-2 text-center">Checklist %</th>
                <th className="py-1.5 px-2 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {projects.map((p) => {
                const m = calcProjectMetrics(p);
                return (
                  <tr key={p.id} className="hover:bg-blue-50/40">
                    <td className="py-1.5 px-2.5">
                      <button
                        type="button"
                        onClick={() => onOpenProjectTab(p.id, 'onepage')}
                        className="font-bold text-[#0050A5] hover:underline text-left"
                      >
                        {p.nickname}
                      </button>
                    </td>
                    <td className="py-1.5 px-2 text-slate-800">{p.stage}</td>
                    <td className="py-1.5 px-2 text-center text-slate-600">{formatDateBR(p.startDate)}</td>
                    <td className="py-1.5 px-2 text-center font-bold text-slate-900">{formatDateBR(m.estimatedEndDate)}</td>
                    <td className="py-1.5 px-2 text-center font-bold">{m.pctSchedule}%</td>
                    <td className="py-1.5 px-2 text-center font-bold text-[#007B9E]">{m.pctChecklist}%</td>
                    <td className="py-1.5 px-2 text-center">
                      {m.isOverdue ? (
                        <span className="text-[10px] font-black px-2 py-0.5 rounded bg-rose-100 text-rose-800">
                          Atrasada (+{m.daysOverdue}d)
                        </span>
                      ) : (
                        <span className="text-[10px] font-black px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                          No Prazo ({m.daysRemaining ?? 0}d)
                        </span>
                      )}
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
// VISÃO GERAL: GESTÃO DE MÃO DE OBRA (CONTA-CORRENTE POR EMPREITEIRO)
// ============================================================================
function GestaoMaoDeObraView({
  projects,
  contractorPayments,
  onAddStandaloneEntry,
  onDeleteStandaloneEntry,
  currentUser,
  onOpenProjectTab
}) {
  const isMaster = currentUser.isMaster;
  const [selectedContractor, setSelectedContractor] = useState(
    isMaster ? '__todos__' : currentUser.matchName || '__todos__'
  );
  const [entryType, setEntryType] = useState('debito');
  const [contractorName, setContractorName] = useState(isMaster ? '' : currentUser.matchName || '');
  const [projectId, setProjectId] = useState('');
  const [date, setDate] = useState(todayISO());
  const [description, setDescription] = useState('');
  const [value, setValue] = useState('');

  // Monta todos os lançamentos (das obras + avulsos)
  const ledger = useMemo(() => {
    const items = [];

    projects.forEach((p) => {
      (p.laborGroups || []).forEach((g) => {
        const cName = (g.contractor || 'Sem Empreiteiro').trim();
        if (!isMaster && currentUser.matchName && !normalizeText(cName).includes(normalizeText(currentUser.matchName))) {
          return;
        }
        const gAdd = (g.additions || []).reduce((s, a) => s + (Number(a.value) || 0), 0);
        const creditVal = (Number(g.budget) || 0) + gAdd;
        if (creditVal > 0) {
          items.push({
            id: `cr-${p.id}-${g.id}`,
            contractor: cName,
            projectId: p.id,
            projectName: p.nickname,
            date: g.startDate || p.startDate || '',
            type: 'credito',
            description: `Contrato: ${g.name}`,
            value: creditVal,
            standalone: false
          });
        }
        (g.payments || []).forEach((pay) => {
          items.push({
            id: `db-${p.id}-${g.id}-${pay.id}`,
            contractor: cName,
            projectId: p.id,
            projectName: p.nickname,
            date: pay.date || '',
            type: 'debito',
            description: `${g.name} — ${pay.description}`,
            value: Number(pay.value) || 0,
            standalone: false
          });
        });
      });
    });

    (contractorPayments || []).forEach((sp) => {
      const cName = (sp.contractor || 'Sem Empreiteiro').trim();
      if (!isMaster && currentUser.matchName && !normalizeText(cName).includes(normalizeText(currentUser.matchName))) {
        return;
      }
      const linkedProj = projects.find((p) => p.id === sp.projectId);
      items.push({
        id: sp.id,
        contractor: cName,
        projectId: sp.projectId || '',
        projectName: linkedProj ? linkedProj.nickname : 'Lançamento Geral / Avulso',
        date: sp.date || '',
        type: sp.type || 'debito',
        description: sp.description,
        value: Number(sp.value) || 0,
        standalone: true
      });
    });

    return items.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [projects, contractorPayments, isMaster, currentUser]);

  const contractorsList = useMemo(() => {
    const map = {};
    ledger.forEach((it) => {
      const key = it.contractor || 'Sem Empreiteiro';
      if (!map[key]) map[key] = { name: key, credits: 0, debits: 0, balance: 0 };
      if (it.type === 'credito') map[key].credits += it.value;
      else map[key].debits += it.value;
      map[key].balance = map[key].credits - map[key].debits;
    });
    return Object.values(map).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }, [ledger]);

  const filteredLedger = useMemo(() => {
    if (!isMaster && currentUser.matchName) {
      return ledger.filter((it) => normalizeText(it.contractor).includes(normalizeText(currentUser.matchName)));
    }
    if (selectedContractor === '__todos__') return ledger;
    return ledger.filter((it) => it.contractor === selectedContractor);
  }, [ledger, selectedContractor, isMaster, currentUser]);

  const totals = useMemo(() => {
    const credits = filteredLedger.filter((i) => i.type === 'credito').reduce((s, i) => s + i.value, 0);
    const debits = filteredLedger.filter((i) => i.type === 'debito').reduce((s, i) => s + i.value, 0);
    return { credits, debits, balance: credits - debits };
  }, [filteredLedger]);

  const handleAdd = (e) => {
    e.preventDefault();
    if (!isMaster) return;
    const valNum = Number(value);
    if (!contractorName.trim() || !description.trim() || valNum <= 0) return;
    onAddStandaloneEntry({
      id: `sp-${Date.now()}`,
      contractor: contractorName.trim(),
      projectId,
      date,
      type: entryType,
      description: description.trim(),
      value: valNum
    });
    setDescription('');
    setValue('');
  };

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-3 gap-2">
        <div className="bg-blue-50 border border-blue-300 rounded-lg p-2.5">
          <div className="text-[10px] font-bold uppercase text-[#0050A5]">Créditos (Acordado)</div>
          <div className="text-sm sm:text-base font-black text-[#041028]">{formatBRL(totals.credits)}</div>
        </div>
        <div className="bg-rose-50 border border-rose-300 rounded-lg p-2.5">
          <div className="text-[10px] font-bold uppercase text-rose-800">Débitos (Pago / Adiantado)</div>
          <div className="text-sm sm:text-base font-black text-rose-900">{formatBRL(totals.debits)}</div>
        </div>
        <div className="bg-emerald-50 border border-emerald-300 rounded-lg p-2.5">
          <div className="text-[10px] font-bold uppercase text-emerald-800">Saldo a Pagar</div>
          <div className="text-sm sm:text-base font-black text-emerald-950">{formatBRL(totals.balance)}</div>
        </div>
      </div>

      {isMaster && (
        <>
          {/* Resumo por Empreiteiro */}
          <CollapsibleBlock title="Saldo por Empreiteiro / Prestador" icon={Users} bodyClassName="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-100 text-[10px] uppercase text-slate-700 border-b border-slate-300">
                  <tr>
                    <th className="py-1.5 px-2.5 text-left">Empreiteiro</th>
                    <th className="py-1.5 px-2 text-right">Créditos</th>
                    <th className="py-1.5 px-2 text-right">Débitos</th>
                    <th className="py-1.5 px-2 text-right">Saldo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {contractorsList.map((c) => (
                    <tr
                      key={c.name}
                      onClick={() => setSelectedContractor((prev) => (prev === c.name ? '__todos__' : c.name))}
                      className={`cursor-pointer hover:bg-blue-50/60 ${selectedContractor === c.name ? 'bg-blue-50 font-black' : ''}`}
                    >
                      <td className="py-1.5 px-2.5 font-bold text-[#0050A5]">{c.name}</td>
                      <td className="py-1.5 px-2 text-right">{formatBRL(c.credits)}</td>
                      <td className="py-1.5 px-2 text-right text-rose-700">{formatBRL(c.debits)}</td>
                      <td className="py-1.5 px-2 text-right font-black text-emerald-800">{formatBRL(c.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CollapsibleBlock>

          {/* Lançamento Avulso / Geral */}
          <CollapsibleBlock title="Novo Lançamento na Conta-Corrente (Pagamento ou Crédito)" icon={Plus}>
            <form onSubmit={handleAdd} className="grid grid-cols-2 sm:grid-cols-6 gap-1.5 items-end">
              <div>
                <label className="block text-[9.5px] font-bold text-slate-600 mb-0.5">Tipo</label>
                <select
                  value={entryType}
                  onChange={(e) => setEntryType(e.target.value)}
                  className="w-full text-xs font-bold border border-slate-300 rounded px-2 py-1"
                >
                  <option value="debito">Débito (Pagamento)</option>
                  <option value="credito">Crédito (Acordo/Extra)</option>
                </select>
              </div>
              <div>
                <label className="block text-[9.5px] font-bold text-slate-600 mb-0.5">Empreiteiro</label>
                <input
                  type="text"
                  list="contractors-datalist"
                  placeholder="Ex: Ismael"
                  value={contractorName}
                  onChange={(e) => setContractorName(e.target.value)}
                  className="w-full text-xs border border-slate-300 rounded px-2 py-1"
                />
                <datalist id="contractors-datalist">
                  {contractorsList.map((c) => (
                    <option key={c.name} value={c.name} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="block text-[9.5px] font-bold text-slate-600 mb-0.5">Obra (Opcional)</label>
                <select
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className="w-full text-xs border border-slate-300 rounded px-2 py-1"
                >
                  <option value="">Geral / Sem Obra</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>{p.nickname}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[9.5px] font-bold text-slate-600 mb-0.5">Data</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full text-xs border border-slate-300 rounded px-2 py-1"
                />
              </div>
              <div>
                <label className="block text-[9.5px] font-bold text-slate-600 mb-0.5">Descrição</label>
                <input
                  type="text"
                  placeholder="Adiantamento semanal..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full text-xs border border-slate-300 rounded px-2 py-1"
                />
              </div>
              <div className="flex gap-1">
                <input
                  type="number"
                  step="0.01"
                  placeholder="R$ Valor"
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  className="w-full text-xs font-bold border border-slate-300 rounded px-2 py-1"
                />
                <button
                  type="submit"
                  className="bg-[#0050A5] hover:bg-[#041028] text-white text-xs font-bold px-3 py-1 rounded shrink-0"
                >
                  Lançar
                </button>
              </div>
            </form>
          </CollapsibleBlock>
        </>
      )}

      {/* Extrato Cronológico */}
      <CollapsibleBlock
        title={`Extrato Cronológico (${filteredLedger.length})`}
        icon={Wallet}
        darkHeader
        bodyClassName="p-0"
        rightContent={
          isMaster && selectedContractor !== '__todos__' ? (
            <button
              type="button"
              onClick={() => setSelectedContractor('__todos__')}
              className="text-[10px] font-bold text-cyan-300 hover:underline"
            >
              Ver Todos
            </button>
          ) : null
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-[11px]">
            <thead className="bg-slate-100 text-[10px] uppercase text-slate-700 border-b border-slate-300">
              <tr>
                <th className="py-1.5 px-2.5 text-left">Data</th>
                <th className="py-1.5 px-2 text-left">Empreiteiro</th>
                <th className="py-1.5 px-2 text-left">Obra</th>
                <th className="py-1.5 px-2 text-left">Descrição</th>
                <th className="py-1.5 px-2 text-right">Crédito</th>
                <th className="py-1.5 px-2 text-right">Débito</th>
                {isMaster && <th className="py-1.5 px-1.5 text-center">Ação</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredLedger.map((it) => (
                <tr key={it.id} className="hover:bg-slate-50">
                  <td className="py-1 px-2.5 whitespace-nowrap text-slate-600">{formatDateBR(it.date)}</td>
                  <td className="py-1 px-2 font-bold text-slate-900">{it.contractor}</td>
                  <td className="py-1 px-2">
                    {it.projectId ? (
                      <button
                        type="button"
                        onClick={() => onOpenProjectTab(it.projectId, 'mao_de_obra')}
                        className="text-[#0050A5] font-bold hover:underline text-left"
                      >
                        {it.projectName}
                      </button>
                    ) : (
                      <span className="text-slate-500">{it.projectName}</span>
                    )}
                  </td>
                  <td className="py-1 px-2 text-slate-800">{it.description}</td>
                  <td className="py-1 px-2 text-right font-bold text-emerald-700">
                    {it.type === 'credito' ? formatBRL(it.value) : '—'}
                  </td>
                  <td className="py-1 px-2 text-right font-bold text-rose-700">
                    {it.type === 'debito' ? formatBRL(it.value) : '—'}
                  </td>
                  {isMaster && (
                    <td className="py-1 px-1.5 text-center">
                      {it.standalone ? (
                        <button
                          type="button"
                          onClick={() => onDeleteStandaloneEntry(it.id)}
                          className="text-slate-400 hover:text-rose-700"
                          title="Excluir lançamento avulso"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <span className="text-[9px] text-slate-400">Obra</span>
                      )}
                    </td>
                  )}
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
// VISÃO GERAL: GESTÃO DE MATERIAIS & EQUIPAMENTOS (CONSOLIDADO ANALÍTICO)
// ============================================================================
function GestaoMateriaisView({ projects, onOpenProjectTab }) {
  const [categoryFilter, setCategoryFilter] = useState('todos');
  const [statusFilter, setStatusFilter] = useState('todos');
  const [projectFilter, setProjectFilter] = useState('__todas__');
  const [supplierFilter, setSupplierFilter] = useState('__todos__');
  const [dateFieldFilter, setDateFieldFilter] = useState('compra');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedFeedback, setCopiedFeedback] = useState(false);

  const allRows = useMemo(() => {
    const list = [];
    projects.forEach((p) => {
      (p.materials || []).forEach((it) => {
        const qty = Number(it.quantity) > 0 ? Number(it.quantity) : 1;
        const unit =
          it.unitPrice !== undefined && it.unitPrice !== null && it.unitPrice !== ''
            ? Number(it.unitPrice) || 0
            : qty > 0
            ? (Number(it.total) || 0) / qty
            : 0;
        list.push({
          ...it,
          category: 'materials',
          categoryLabel: 'Material',
          projectId: p.id,
          projectName: p.nickname,
          projectAddress: [p.address, p.neighborhood].filter(Boolean).join(' - '),
          qty,
          unitPriceCalc: unit,
          totalCalc: getSupplyRowTotal(it)
        });
      });

      (p.equipment || []).forEach((it) => {
        const qty = Number(it.quantity) > 0 ? Number(it.quantity) : 1;
        const unit =
          it.unitPrice !== undefined && it.unitPrice !== null && it.unitPrice !== ''
            ? Number(it.unitPrice) || 0
            : qty > 0
            ? (Number(it.total) || 0) / qty
            : 0;
        list.push({
          ...it,
          category: 'equipment',
          categoryLabel: 'Equipamento',
          projectId: p.id,
          projectName: p.nickname,
          projectAddress: [p.address, p.neighborhood].filter(Boolean).join(' - '),
          qty,
          unitPriceCalc: unit,
          totalCalc: getSupplyRowTotal(it)
        });
      });
    });
    return list;
  }, [projects]);

  const supplierOptions = useMemo(() => {
    const set = new Set();
    let hasEmpty = false;
    allRows.forEach((r) => {
      const s = (r.supplier || '').trim();
      if (s) set.add(s);
      else hasEmpty = true;
    });
    return {
      list: Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR')),
      hasEmpty
    };
  }, [allRows]);

  const filteredRows = useMemo(() => {
    const q = normalizeText(searchTerm);
    return allRows.filter((r) => {
      if (categoryFilter !== 'todos' && r.category !== categoryFilter) return false;
      if (statusFilter === 'gastos') {
        if (r.status === 'A Comprar') return false;
      } else if (statusFilter !== 'todos') {
        if (r.status !== statusFilter) return false;
      }
      if (projectFilter !== '__todas__' && r.projectId !== projectFilter) return false;
      if (supplierFilter === '__sem_fornecedor__') {
        if ((r.supplier || '').trim() !== '') return false;
      } else if (supplierFilter !== '__todos__') {
        if ((r.supplier || '').trim() !== supplierFilter) return false;
      }
      if (dateFrom || dateTo) {
        const targetDate = dateFieldFilter === 'entrega' ? (r.deliveryDate || '') : (r.date || '');
        if (!targetDate) return false;
        if (dateFrom && targetDate < dateFrom) return false;
        if (dateTo && targetDate > dateTo) return false;
      }
      if (q) {
        const hay = normalizeText(`${r.item} ${r.supplier} ${r.projectName} ${r.status}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    allRows,
    categoryFilter,
    statusFilter,
    projectFilter,
    supplierFilter,
    dateFieldFilter,
    dateFrom,
    dateTo,
    searchTerm
  ]);

  const kpis = useMemo(() => {
    const entregue = filteredRows
      .filter((r) => r.status === 'Entregue')
      .reduce((s, r) => s + r.totalCalc, 0);
    const compradoNaoEntregue = filteredRows
      .filter((r) => r.status === 'Comprado Não Entregue')
      .reduce((s, r) => s + r.totalCalc, 0);
    const gastoTotal = entregue + compradoNaoEntregue;
    const previsaoComprar = filteredRows
      .filter((r) => r.status === 'A Comprar')
      .reduce((s, r) => s + r.totalCalc, 0);
    const totalGeral = gastoTotal + previsaoComprar;
    const totalMateriais = filteredRows
      .filter((r) => r.category === 'materials')
      .reduce((s, r) => s + r.totalCalc, 0);
    const totalEquipamentos = filteredRows
      .filter((r) => r.category === 'equipment')
      .reduce((s, r) => s + r.totalCalc, 0);

    return {
      entregue,
      compradoNaoEntregue,
      gastoTotal,
      previsaoComprar,
      totalGeral,
      totalMateriais,
      totalEquipamentos
    };
  }, [filteredRows]);

  const summaryByProject = useMemo(() => {
    const map = {};
    filteredRows.forEach((r) => {
      if (!map[r.projectId]) {
        map[r.projectId] = {
          projectId: r.projectId,
          projectName: r.projectName,
          gasto: 0,
          aGastar: 0,
          total: 0,
          count: 0
        };
      }
      if (r.status === 'A Comprar') map[r.projectId].aGastar += r.totalCalc;
      else map[r.projectId].gasto += r.totalCalc;
      map[r.projectId].total += r.totalCalc;
      map[r.projectId].count += 1;
    });
    return Object.values(map).sort((a, b) => b.total - a.total);
  }, [filteredRows]);

  const summaryBySupplier = useMemo(() => {
    const map = {};
    filteredRows.forEach((r) => {
      const key = (r.supplier || '').trim() || 'Sem Fornecedor';
      if (!map[key]) {
        map[key] = {
          supplier: key,
          gasto: 0,
          aGastar: 0,
          total: 0,
          count: 0
        };
      }
      if (r.status === 'A Comprar') map[key].aGastar += r.totalCalc;
      else map[key].gasto += r.totalCalc;
      map[key].total += r.totalCalc;
      map[key].count += 1;
    });
    return Object.values(map).sort((a, b) => b.total - a.total);
  }, [filteredRows]);

  const clearAllFilters = () => {
    setCategoryFilter('todos');
    setStatusFilter('todos');
    setProjectFilter('__todas__');
    setSupplierFilter('__todos__');
    setDateFrom('');
    setDateTo('');
    setSearchTerm('');
  };

  const handleCopyWhatsApp = async () => {
    if (filteredRows.length === 0) return;
    const lines = [
      '*LAZERTEC PISCINAS — GESTÃO DE MATERIAIS E EQUIPAMENTOS*',
      `Itens filtrados: ${filteredRows.length} | Total: *${formatBRL(kpis.totalGeral)}*`,
      `Gasto (Comprado/Entregue): ${formatBRL(kpis.gastoTotal)} | Previsão (A Comprar): ${formatBRL(kpis.previsaoComprar)}`,
      '',
      ...filteredRows.map((it, idx) => {
        const datas = [
          it.date ? `Compra: ${formatDateBR(it.date)}` : '',
          it.deliveryDate ? `Entrega: ${formatDateBR(it.deliveryDate)}` : ''
        ]
          .filter(Boolean)
          .join(' | ');
        return `${idx + 1}. [${it.projectName}] ${it.qty}x ${it.item}${it.supplier ? ` (${it.supplier})` : ''} — ${it.status} — *${formatBRL(it.totalCalc)}*${datas ? ` [${datas}]` : ''}`;
      })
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
    setCopiedFeedback(true);
    setTimeout(() => setCopiedFeedback(false), 2400);
  };

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5">
        <button
          type="button"
          onClick={() => setStatusFilter((prev) => (prev === 'gastos' ? 'todos' : 'gastos'))}
          className={`text-left border rounded-lg p-2 shadow-xs transition cursor-pointer ${
            statusFilter === 'gastos'
              ? 'bg-blue-100 border-[#0050A5] ring-2 ring-[#0050A5]/30'
              : 'bg-white border-blue-300 hover:border-[#0050A5]'
          }`}
        >
          <div className="text-[9.5px] font-bold uppercase text-[#0050A5]">Valores Gastos</div>
          <div className="text-xs sm:text-sm font-black text-[#041028] mt-0.5">{formatBRL(kpis.gastoTotal)}</div>
          <div className="text-[9px] text-slate-600">Entregue + Comprado</div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter((prev) => (prev === 'Entregue' ? 'todos' : 'Entregue'))}
          className={`text-left border rounded-lg p-2 shadow-xs transition cursor-pointer ${
            statusFilter === 'Entregue'
              ? 'bg-emerald-100 border-emerald-600 ring-2 ring-emerald-500/30'
              : 'bg-emerald-50/60 border-emerald-300 hover:border-emerald-500'
          }`}
        >
          <div className="text-[9.5px] font-bold uppercase text-emerald-800">Entregue na Obra</div>
          <div className="text-xs sm:text-sm font-black text-emerald-950 mt-0.5">{formatBRL(kpis.entregue)}</div>
          <div className="text-[9px] text-emerald-700">Recebido e conferido</div>
        </button>

        <button
          type="button"
          onClick={() =>
            setStatusFilter((prev) => (prev === 'Comprado Não Entregue' ? 'todos' : 'Comprado Não Entregue'))
          }
          className={`text-left border rounded-lg p-2 shadow-xs transition cursor-pointer ${
            statusFilter === 'Comprado Não Entregue'
              ? 'bg-cyan-100 border-cyan-600 ring-2 ring-cyan-500/30'
              : 'bg-cyan-50/60 border-cyan-300 hover:border-cyan-500'
          }`}
        >
          <div className="text-[9.5px] font-bold uppercase text-cyan-800">Comprado (A Entregar)</div>
          <div className="text-xs sm:text-sm font-black text-cyan-950 mt-0.5">{formatBRL(kpis.compradoNaoEntregue)}</div>
          <div className="text-[9px] text-cyan-700">Aguardando entrega</div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter((prev) => (prev === 'A Comprar' ? 'todos' : 'A Comprar'))}
          className={`text-left border rounded-lg p-2 shadow-xs transition cursor-pointer ${
            statusFilter === 'A Comprar'
              ? 'bg-amber-100 border-amber-600 ring-2 ring-amber-500/30'
              : 'bg-amber-50/70 border-amber-300 hover:border-amber-500'
          }`}
        >
          <div className="text-[9.5px] font-bold uppercase text-amber-900">A Gastar / Previsão</div>
          <div className="text-xs sm:text-sm font-black text-amber-950 mt-0.5">{formatBRL(kpis.previsaoComprar)}</div>
          <div className="text-[9px] text-amber-800">Status: A Comprar</div>
        </button>

        <div className="bg-white border border-slate-300 rounded-lg p-2 shadow-xs">
          <div className="text-[9.5px] font-bold uppercase text-slate-600">Materiais vs Equip.</div>
          <div className="text-[11px] font-black text-slate-900 mt-0.5">Mat: {formatCompactBRL(kpis.totalMateriais)}</div>
          <div className="text-[10px] font-bold text-[#007B9E]">Equip: {formatCompactBRL(kpis.totalEquipamentos)}</div>
        </div>

        <button
          type="button"
          onClick={() => setStatusFilter('todos')}
          className="text-left bg-[#041028] text-white border border-slate-800 rounded-lg p-2 shadow-xs cursor-pointer"
        >
          <div className="text-[9.5px] font-bold uppercase text-cyan-300">Total Geral ({filteredRows.length})</div>
          <div className="text-xs sm:text-sm font-black mt-0.5">{formatBRL(kpis.totalGeral)}</div>
          <div className="text-[9px] text-slate-300">Gasto + Previsão</div>
        </button>
      </div>

      <CollapsibleBlock
        title="Filtros Analíticos (Categoria, Status, Obra, Fornecedor e Período)"
        icon={Search}
        bodyClassName="p-2.5 space-y-2"
        rightContent={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={clearAllFilters}
              className="text-[10.5px] font-bold text-rose-700 hover:underline"
            >
              Limpar Filtros
            </button>
            <button
              type="button"
              onClick={handleCopyWhatsApp}
              disabled={filteredRows.length === 0}
              className="text-[10.5px] font-black bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white px-2.5 py-1 rounded flex items-center gap-1"
            >
              {copiedFeedback ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              {copiedFeedback ? 'Copiado!' : 'WhatsApp'}
            </button>
          </div>
        }
      >
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-12 gap-1.5 items-end">
          <div className="col-span-1 lg:col-span-2">
            <label className="block text-[9.5px] font-bold text-slate-600 mb-0.5">Categoria</label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full text-xs font-bold border border-slate-300 rounded px-2 py-1 bg-white"
            >
              <option value="todos">Materiais + Equipamentos</option>
              <option value="materials">Somente Materiais</option>
              <option value="equipment">Somente Equipamentos</option>
            </select>
          </div>

          <div className="col-span-1 lg:col-span-2">
            <label className="block text-[9.5px] font-bold text-slate-600 mb-0.5">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full text-xs font-bold border border-slate-300 rounded px-2 py-1 bg-white"
            >
              <option value="todos">Todos os Status</option>
              <option value="gastos">Valores Gastos (Comprado + Entregue)</option>
              <option value="A Comprar">Previsão (A Comprar)</option>
              <option value="Comprado Não Entregue">Comprado Não Entregue</option>
              <option value="Entregue">Entregue</option>
            </select>
          </div>

          <div className="col-span-1 lg:col-span-2">
            <label className="block text-[9.5px] font-bold text-slate-600 mb-0.5">Obra</label>
            <select
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className="w-full text-xs font-bold border border-slate-300 rounded px-2 py-1 bg-white"
            >
              <option value="__todas__">Todas as Obras</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.nickname}</option>
              ))}
            </select>
          </div>

          <div className="col-span-1 lg:col-span-2">
            <label className="block text-[9.5px] font-bold text-slate-600 mb-0.5">Fornecedor</label>
            <select
              value={supplierFilter}
              onChange={(e) => setSupplierFilter(e.target.value)}
              className="w-full text-xs font-bold border border-slate-300 rounded px-2 py-1 bg-white"
            >
              <option value="__todos__">Todos os Fornecedores</option>
              {supplierOptions.list.map((sup) => (
                <option key={sup} value={sup}>{sup}</option>
              ))}
              {supplierOptions.hasEmpty && <option value="__sem_fornecedor__">Sem Fornecedor</option>}
            </select>
          </div>

          <div className="col-span-2 lg:col-span-4 grid grid-cols-3 gap-1">
            <div>
              <label className="block text-[9.5px] font-bold text-slate-600 mb-0.5">Data Base</label>
              <select
                value={dateFieldFilter}
                onChange={(e) => setDateFieldFilter(e.target.value)}
                className="w-full text-xs font-bold border border-slate-300 rounded px-1.5 py-1 bg-white"
              >
                <option value="compra">Data Compra</option>
                <option value="entrega">Data Entrega</option>
              </select>
            </div>
            <div>
              <label className="block text-[9.5px] font-bold text-slate-600 mb-0.5">De</label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full text-[11px] border border-slate-300 rounded px-1.5 py-1"
              />
            </div>
            <div>
              <label className="block text-[9.5px] font-bold text-slate-600 mb-0.5">Até</label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full text-[11px] border border-slate-300 rounded px-1.5 py-1"
              />
            </div>
          </div>

          <div className="col-span-2 sm:col-span-4 lg:col-span-12">
            <input
              type="text"
              placeholder="Buscar por nome do item, material, equipamento, obra ou fornecedor..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full text-xs border border-slate-300 rounded px-2.5 py-1"
            />
          </div>
        </div>
      </CollapsibleBlock>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
        <CollapsibleBlock title={`Resumo por Obra (${summaryByProject.length})`} icon={Layers} bodyClassName="p-0">
          <div className="overflow-x-auto max-h-48">
            <table className="w-full text-[11px]">
              <thead className="bg-slate-100 text-[10px] uppercase text-slate-700 border-b border-slate-300">
                <tr>
                  <th className="text-left px-2 py-1">Obra</th>
                  <th className="text-right px-2 py-1">Gasto</th>
                  <th className="text-right px-2 py-1">Previsão</th>
                  <th className="text-right px-2 py-1">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {summaryByProject.length === 0 ? (
                  <tr><td colSpan={4} className="text-center py-3 text-slate-500">Sem dados no filtro.</td></tr>
                ) : (
                  summaryByProject.map((row) => (
                    <tr
                      key={row.projectId}
                      onClick={() =>
                        setProjectFilter((prev) => (prev === row.projectId ? '__todas__' : row.projectId))
                      }
                      className={`cursor-pointer hover:bg-blue-50/60 ${
                        projectFilter === row.projectId ? 'bg-blue-50 font-black' : ''
                      }`}
                    >
                      <td className="px-2 py-1 text-[#0050A5] font-bold truncate max-w-[180px]">{row.projectName}</td>
                      <td className="px-2 py-1 text-right font-bold text-slate-800">{formatBRL(row.gasto)}</td>
                      <td className="px-2 py-1 text-right font-bold text-amber-800">{formatBRL(row.aGastar)}</td>
                      <td className="px-2 py-1 text-right font-black text-slate-950">{formatBRL(row.total)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CollapsibleBlock>

        <CollapsibleBlock title={`Resumo por Fornecedor (${summaryBySupplier.length})`} icon={Package} bodyClassName="p-0">
          <div className="overflow-x-auto max-h-48">
            <table className="w-full text-[11px]">
              <thead className="bg-slate-100 text-[10px] uppercase text-slate-700 border-b border-slate-300">
                <tr>
                  <th className="text-left px-2 py-1">Fornecedor</th>
                  <th className="text-right px-2 py-1">Gasto</th>
                  <th className="text-right px-2 py-1">Previsão</th>
                  <th className="text-right px-2 py-1">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {summaryBySupplier.length === 0 ? (
                  <tr><td colSpan={4} className="text-center py-3 text-slate-500">Sem dados no filtro.</td></tr>
                ) : (
                  summaryBySupplier.map((row) => {
                    const filterVal = row.supplier === 'Sem Fornecedor' ? '__sem_fornecedor__' : row.supplier;
                    return (
                      <tr
                        key={row.supplier}
                        onClick={() =>
                          setSupplierFilter((prev) => (prev === filterVal ? '__todos__' : filterVal))
                        }
                        className={`cursor-pointer hover:bg-blue-50/60 ${
                          supplierFilter === filterVal ? 'bg-blue-50 font-black' : ''
                        }`}
                      >
                        <td className="px-2 py-1 font-bold text-slate-900 truncate max-w-[180px]">{row.supplier}</td>
                        <td className="px-2 py-1 text-right font-bold text-slate-800">{formatBRL(row.gasto)}</td>
                        <td className="px-2 py-1 text-right font-bold text-amber-800">{formatBRL(row.aGastar)}</td>
                        <td className="px-2 py-1 text-right font-black text-slate-950">{formatBRL(row.total)}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </CollapsibleBlock>
      </div>

      <CollapsibleBlock
        title={`Itens Consolidados (${filteredRows.length})`}
        icon={ClipboardCheck}
        darkHeader
        bodyClassName="p-0"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-[11px] leading-tight">
            <thead className="bg-slate-100 text-[10px] uppercase text-slate-700 border-b border-slate-300">
              <tr>
                <th className="text-left px-2 py-1.5">Obra</th>
                <th className="text-left px-2 py-1.5">Tipo</th>
                <th className="text-left px-2 py-1.5">Item</th>
                <th className="text-left px-2 py-1.5">Fornecedor</th>
                <th className="text-left px-2 py-1.5">Status</th>
                <th className="text-right px-2 py-1.5">Qtd</th>
                <th className="text-right px-2 py-1.5">Valor Unit.</th>
                <th className="text-right px-2 py-1.5">Valor Total</th>
                <th className="text-left px-2 py-1.5 whitespace-nowrap">Data Compra</th>
                <th className="text-left px-2 py-1.5 whitespace-nowrap">Data Entrega</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="text-center py-5 text-slate-500">
                    Nenhum material ou equipamento encontrado para os filtros aplicados.
                  </td>
                </tr>
              ) : (
                filteredRows.map((it) => (
                  <tr key={`${it.projectId}-${it.id}`} className="hover:bg-blue-50/40">
                    <td className="px-2 py-1 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenProjectTab(it.projectId, it.category === 'equipment' ? 'equipamentos' : 'materiais')
                        }
                        className="text-[10.5px] font-bold text-[#0050A5] hover:underline text-left"
                      >
                        {it.projectName}
                      </button>
                    </td>
                    <td className="px-2 py-1 whitespace-nowrap">
                      <span
                        className={`text-[9.5px] font-black px-1.5 py-0.5 rounded ${
                          it.category === 'equipment'
                            ? 'bg-cyan-50 text-cyan-900 border border-cyan-200'
                            : 'bg-blue-50 text-[#0050A5] border border-blue-200'
                        }`}
                      >
                        {it.categoryLabel}
                      </span>
                    </td>
                    <td className="px-2 py-1 text-slate-900">{it.item}</td>
                    <td className="px-2 py-1 text-slate-700">{it.supplier || '—'}</td>
                    <td className="px-2 py-1 whitespace-nowrap">
                      <span
                        className={`text-[9.5px] font-bold px-1.5 py-0.5 rounded ${
                          it.status === 'Entregue'
                            ? 'bg-emerald-50 text-emerald-800'
                            : it.status === 'Comprado Não Entregue'
                            ? 'bg-cyan-50 text-cyan-900'
                            : 'bg-amber-50 text-amber-900'
                        }`}
                      >
                        {it.status}
                      </span>
                    </td>
                    <td className="px-2 py-1 text-right font-bold">{it.qty}</td>
                    <td className="px-2 py-1 text-right text-slate-700">{formatBRL(it.unitPriceCalc)}</td>
                    <td className="px-2 py-1 text-right font-black text-[#0050A5] whitespace-nowrap">
                      {formatBRL(it.totalCalc)}
                    </td>
                    <td className="px-2 py-1 whitespace-nowrap text-slate-600">{formatDateBR(it.date)}</td>
                    <td className="px-2 py-1 whitespace-nowrap text-slate-600">{formatDateBR(it.deliveryDate)}</td>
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
// ABA 1: 1 PÁGINA DA OBRA (9 KPIs + ANDAMENTO COMPACTO + RESUMOS)
// ============================================================================
function TabOnePage({ project, updateProject, onNavigateTab, onOpenDrillDown, onPreviewAttachment }) {
  const m = calcProjectMetrics(project);
  const [stageNote, setStageNote] = useState('');

  const handleStageChange = (newStage) => {
    const newHist = [
      { id: `sh-${Date.now()}`, date: todayISO(), stage: newStage, notes: stageNote || 'Etapa atualizada' },
      ...(project.stageHistory || [])
    ];
    updateProject({ stage: newStage, stageHistory: newHist });
    setStageNote('');
  };

  return (
    <div className="space-y-2.5">
      <KpiStrip
        metrics={m}
        onSelectKpi={(kpiKey) => onOpenDrillDown({ kpiKey, projectId: project.id })}
      />

      {/* Andamento Compacto (sem bloco de clima) */}
      <CollapsibleBlock
        title="Andamento da Obra & Controle de Etapas"
        icon={Layers}
        rightContent={
          project.projectFile?.name ? (
            <button
              type="button"
              onClick={() => onPreviewAttachment(project.projectFile)}
              className="text-[10.5px] font-bold bg-blue-50 text-[#0050A5] hover:bg-[#0050A5] hover:text-white px-2 py-0.5 rounded border border-blue-200 flex items-center gap-1 transition"
            >
              <Eye className="w-3 h-3" /> Projeto Executivo
            </button>
          ) : null
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
          <div className="md:col-span-5 space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-slate-700">Etapa Atual:</span>
              <select
                value={project.stage}
                onChange={(e) => handleStageChange(e.target.value)}
                className="text-xs font-black text-[#0050A5] border border-slate-300 rounded px-2 py-0.5 bg-white"
              >
                {STAGES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap gap-2 text-[10.5px] text-slate-600">
              <span>Início: <b className="text-slate-900">{formatDateBR(project.startDate)}</b></span>
              <span>• Prazo: <b className="text-slate-900">{project.deadlineDays}d {project.deadlineType}</b></span>
              <span>• Prev. Término: <b className="text-slate-900">{formatDateBR(m.estimatedEndDate)}</b></span>
            </div>
          </div>

          <div className="md:col-span-4 flex items-center justify-around bg-slate-50 border border-slate-200 rounded-lg py-1.5 px-2">
            <div className="flex items-center gap-1.5">
              <MiniRing pct={m.pctStage} color="#0050A5" />
              <div className="text-[10px] leading-tight">
                <div className="font-bold text-slate-800">Etapas</div>
                <div className="text-slate-500">{STAGES.indexOf(project.stage) + 1}/{STAGES.length}</div>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <MiniRing pct={m.pctChecklist} color="#00A2C9" />
              <div className="text-[10px] leading-tight">
                <div className="font-bold text-slate-800">Checklist</div>
                <div className="text-slate-500">{m.checkDone}/{m.checkTotal}</div>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <MiniRing pct={m.pctSchedule} color={m.isOverdue ? '#be123c' : '#059669'} />
              <div className="text-[10px] leading-tight">
                <div className="font-bold text-slate-800">Prazo</div>
                <div className="text-slate-500">{m.isOverdue ? `+${m.daysOverdue}d` : `${m.daysRemaining ?? 0}d`}</div>
              </div>
            </div>
          </div>

          <div className="md:col-span-3 flex gap-1">
            <input
              type="text"
              placeholder="Nota p/ próxima etapa..."
              value={stageNote}
              onChange={(e) => setStageNote(e.target.value)}
              className="w-full text-[11px] border border-slate-300 rounded px-2 py-1"
            />
          </div>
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
// COMPONENTE PRINCIPAL: APP LAZERTEC ERP (v2.14)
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