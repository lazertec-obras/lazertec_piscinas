import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Building2,
  Plus,
  Trash2,
  Eye,
  Download,
  Upload,
  FileText,
  DollarSign,
  Calendar,
  Cloud,
  CloudOff,
  RefreshCw,
  Database,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  UserCircle2,
  CheckCircle2,
  Circle,
  AlertTriangle,
  Sun,
  CloudRain,
  CloudSun,
  Camera,
  Mic,
  MicOff,
  Sparkles,
  Send,
  Copy,
  X,
  Package,
  Wrench,
  Hammer,
  ClipboardCheck,
  BarChart3,
  ArrowLeft,
  Search,
  Loader2,
  Check,
  FileCheck2,
  KeyRound,
  RotateCcw,
  Receipt,
  Layers,
} from 'lucide-react';

// ============================================================================
// CONFIGURAÇÃO SUPABASE (COLE SUAS CHAVES AQUI PARA PUBLICAR NA VERCEL/ANDROID)
// ============================================================================
// Ao preencher estas constantes antes do deploy, toda a equipe conectará
// automaticamente ao banco na nuvem sem precisar configurar no celular.
const DEFAULT_SUPABASE_URL = 'https://wnmkftffokarupczlfev.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndubWtmdGZmb2thcnVwY3psZmV2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY3NjAwODcsImV4cCI6MjExMjMzNjA4N30.7lgC2m_wIcfa50rBKWAPqk_kSD_CPGwBZcbWXZaDrtg';

const SUPABASE_TABLE = 'lazertec_obras';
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

-- Habilita Row Level Security (RLS)
ALTER TABLE public.lazertec_obras ENABLE ROW LEVEL SECURITY;

-- Política de acesso para leitura e escrita via Anon Key (equipe interna)
DROP POLICY IF EXISTS "Acesso total equipe Lazertec" ON public.lazertec_obras;
CREATE POLICY "Acesso total equipe Lazertec"
  ON public.lazertec_obras
  FOR ALL
  USING (true)
  WITH CHECK (true);`;

// ============================================================================
// CONFIGURAÇÕES E CONSTANTES DE DOMÍNIO (CONSTRUTORA LAZERTEC)
// ============================================================================

const USERS = [
  'Diretoria / Guilherme',
  'Engenheiro de Obra',
  'Comprador',
  'Financeiro',
];

const CHANNELS = [
  'Arquiteto (B2B)',
  'Construtora (B2B)',
  'Cliente Final (B2C)',
];

const WORK_STAGES = [
  'Escavação/Demolição',
  'Estrutura',
  'Impermeabilização',
  'Revestimento',
  'Montagem',
];

const WEATHER_OPTIONS = [
  {
    id: 'Sol',
    label: 'Sol / Tempo Bom',
    color: 'bg-amber-100 text-amber-800 border-amber-200',
  },
  {
    id: 'Chuva',
    label: 'Chuva (Impacto Obra)',
    color: 'bg-sky-100 text-sky-800 border-sky-200',
  },
  {
    id: 'Nublado',
    label: 'Nublado / Parcial',
    color: 'bg-slate-100 text-slate-700 border-slate-200',
  },
];

const MATERIAL_STATUSES = [
  'Solicitado',
  'Pagar',
  'Pago a Receber',
  'Pago Recebido',
];

const EQUIPMENT_STATUSES = ['A Comprar', 'Comprado Não Entregue', 'Entregue'];

const EQUIPMENT_CATEGORIES = [
  'Filtragem & Bombas',
  'Aquecimento / Trocador',
  'Iluminação LED & Automação',
  'Tratamento / Ozônio / Sal',
  'Dispositivos & Ralos',
  'Spa / Hidromassagem',
  'Outros',
];

const CONTRACTORS = ['Civil', 'Revestimento', 'Montagem'];

const TABS = [
  { id: 'registro', label: 'Registro da Obra', icon: Building2 },
  { id: 'venda', label: 'Venda', icon: DollarSign },
  { id: 'operacoes', label: 'Operações', icon: Layers },
  { id: 'materiais', label: 'Materiais', icon: Package },
  { id: 'maoDeObra', label: 'Mão de Obra', icon: Hammer },
  { id: 'equipamentos', label: 'Equipamentos', icon: Wrench },
  { id: 'checklists', label: 'Checklists', icon: ClipboardCheck },
  { id: 'relatorios', label: 'Relatórios', icon: BarChart3 },
];

const DEFAULT_CHECKLISTS = {
  Civil: [
    {
      id: 'c1',
      text: 'Locação e gabarito conferidos com projeto arquitetônico',
      done: true,
    },
    {
      id: 'c2',
      text: 'Escavação concluída e fundo compactado com lastro de brita/magro',
      done: true,
    },
    {
      id: 'c3',
      text: 'Armação dupla CA-50 (laje e paredes) com espaçadores e cobrimento',
      done: true,
    },
    {
      id: 'c4',
      text: 'Concretagem monolítica FCK >= 30 MPa com aditivo impermeabilizante',
      done: false,
    },
    {
      id: 'c5',
      text: 'Cura úmida executada por mínimo de 7 dias',
      done: false,
    },
  ],
  Hidráulica: [
    {
      id: 'h1',
      text: 'Passagens de espera (flanges, ralos de fundo, retornos, skimmer) posicionadas',
      done: true,
    },
    {
      id: 'h2',
      text: 'Tubulação PVC marrom/soldável classe adequada testada sob pressão',
      done: false,
    },
    {
      id: 'h3',
      text: 'Interligação casa de máquinas com registros individuais por linha',
      done: false,
    },
    {
      id: 'h4',
      text: 'Dreno de fundo duplo anti-aprisionamento conforme norma ABNT',
      done: false,
    },
  ],
  Revestimento: [
    {
      id: 'r1',
      text: 'Impermeabilização estrutural (argamassa polimérica + dupla manta asfáltica)',
      done: false,
    },
    {
      id: 'r2',
      text: 'Teste de estanqueidade 72h aprovado sem perda de lâmina',
      done: false,
    },
    { id: 'r3', text: 'Proteção mecânica estruturada com tela', done: false },
    {
      id: 'r4',
      text: 'Assentamento de revestimento (Pedra Hijau / Pastilha) com argamassa ACIII-E',
      done: false,
    },
    {
      id: 'r5',
      text: 'Rejuntamento epóxi/piscina e limpeza pós-obra',
      done: false,
    },
  ],
  Montagem: [
    {
      id: 'm1',
      text: 'Instalação de motobombas, filtros e carga filtrante',
      done: false,
    },
    {
      id: 'm2',
      text: 'Quadro de comando elétrico com DR, disjuntores e automação',
      done: false,
    },
    {
      id: 'm3',
      text: 'Instalação e teste de iluminação LED RGB e trocador de calor',
      done: false,
    },
    {
      id: 'm4',
      text: 'Enchimento, tratamento químico inicial e entrega técnica ao cliente',
      done: false,
    },
  ],
};

// ============================================================================
// UTILITÁRIOS DE FORMATAÇÃO E CÁLCULO
// ============================================================================

const formatBRL = (value) => {
  const num = Number(value) || 0;
  return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
};

const formatDateBR = (isoDate) => {
  if (!isoDate) return '-';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
};

const todayISO = () => new Date().toISOString().split('T')[0];

const uid = (prefix = 'id') =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

const calcScheduleMetrics = (startDate, endDate) => {
  if (!startDate)
    return {
      daysElapsed: 0,
      totalDays: 0,
      percentComplete: 0,
      isOverdue: false,
    };
  const start = new Date(`${startDate}T00:00:00`);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const diffMs = now.getTime() - start.getTime();
  const daysElapsed = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));

  if (!endDate)
    return { daysElapsed, totalDays: 0, percentComplete: 0, isOverdue: false };
  const end = new Date(`${endDate}T00:00:00`);
  const totalDays = Math.max(
    1,
    Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))
  );
  const rawPct = Math.round((daysElapsed / totalDays) * 100);
  const percentComplete = Math.min(100, Math.max(0, rawPct));
  return {
    daysElapsed,
    totalDays,
    percentComplete,
    isOverdue: now.getTime() > end.getTime(),
  };
};

const fileToBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

// ============================================================================
// DADOS INICIAIS DE DEMONSTRAÇÃO (CONSTRUTORA LAZERTEC)
// ============================================================================

const INITIAL_PROJECTS = [
  {
    id: 'obra_alphaville_01',
    clientName: 'Residência Família Mendes',
    nickname: 'Piscina Borda Infinita Alphaville 10',
    address: 'Alameda das Palmeiras, 412',
    neighborhood: 'Alphaville Residencial 10 - Santana de Parnaíba/SP',
    channel: 'Arquiteto (B2B)',
    partnerName: 'Studio Vértice Arquitetura',
    startDate: '2026-10-15',
    expectedEndDate: '2027-01-30',
    contracts: [
      {
        id: 'doc_c1',
        name: 'Contrato_Lazertec_Mendes_Assinado.pdf',
        date: '2026-10-10',
        type: 'application/pdf',
        size: '1.4 MB',
        dataUrl: '',
      },
    ],
    blueprints: [
      {
        id: 'doc_p1',
        name: 'Projeto_Estrutural_Hidraulico_Rev03.pdf',
        date: '2026-10-12',
        type: 'application/pdf',
        size: '4.8 MB',
        dataUrl: '',
      },
    ],
    negotiatedContractors: {
      Civil: 48000,
      Revestimento: 24500,
      Montagem: 12000,
    },
    grossWorkValue: 265000,
    grossSaleValue: 340000,
    taxRate: 11.5,
    receipts: [
      {
        id: 'rec_1',
        date: '2026-10-15',
        amount: 102000,
        description: 'Sinal 30% assinatura de contrato',
      },
      {
        id: 'rec_2',
        date: '2026-11-18',
        amount: 85000,
        description: 'Medição 25% conclusão concretagem',
      },
    ],
    statusLogs: [
      {
        id: 'st_1',
        date: '2026-10-16',
        stage: 'Escavação/Demolição',
        note: 'Escavação mecanizada concluída sem rocha.',
      },
      {
        id: 'st_2',
        date: '2026-11-05',
        stage: 'Estrutura',
        note: 'Armação dupla CA-50 e concretagem FCK 35 MPa.',
      },
      {
        id: 'st_3',
        date: '2026-11-28',
        stage: 'Impermeabilização',
        note: 'Aplicação de dupla manta asfáltica 4mm + 3mm.',
      },
    ],
    weatherLogs: [
      {
        id: 'w_1',
        date: '2026-12-08',
        condition: 'Sol',
        note: 'Dia produtivo para proteção mecânica.',
      },
      {
        id: 'w_2',
        date: '2026-12-09',
        condition: 'Chuva',
        note: 'Chuva forte à tarde; atividade externa suspensa.',
      },
    ],
    visitPhotos: [],
    materials: [
      {
        id: 'mat_1',
        date: '2026-10-28',
        supplier: 'Gerdau / Distribuidora Aço SP',
        item: 'Aço CA-50 10mm e 8mm (barras 12m)',
        quantity: 180,
        unit: 'barra',
        unitPrice: 64.5,
        status: 'Pago Recebido',
        user: 'Comprador',
        deliveryDate: '2026-10-30',
      },
      {
        id: 'mat_2',
        date: '2026-11-04',
        supplier: 'Votorantim Concreteira',
        item: 'Concreto Usinado FCK 35 MPa c/ Impermeabilizante',
        quantity: 32,
        unit: 'm³',
        unitPrice: 590,
        status: 'Pago Recebido',
        user: 'Engenheiro de Obra',
        deliveryDate: '2026-11-05',
      },
      {
        id: 'mat_3',
        date: '2026-11-25',
        supplier: 'Viapol / Casa do Impermeabilizante',
        item: 'Manta Asfáltica Poliéster 4mm (rolo 10m²)',
        quantity: 14,
        unit: 'rolo',
        unitPrice: 345,
        status: 'Pagar',
        user: 'Comprador',
        deliveryDate: '2026-11-27',
      },
    ],
    purchaseRequests: [],
    laborPayments: [
      {
        id: 'lab_1',
        date: '2026-10-30',
        contractor: 'Civil',
        amount: 18000,
        note: '1ª parcela escavação + armação',
      },
      {
        id: 'lab_2',
        date: '2026-11-15',
        contractor: 'Civil',
        amount: 20000,
        note: '2ª parcela concretagem e formas',
      },
      {
        id: 'lab_3',
        date: '2026-12-02',
        contractor: 'Revestimento',
        amount: 6500,
        note: 'Adiantamento impermeabilização',
      },
    ],
    equipments: [
      {
        id: 'eq_1',
        supplier: 'Sodramar',
        category: 'Filtragem & Bombas',
        item: 'Filtro FM-60 + Motobomba BMC-150 1.5CV',
        quantity: 1,
        unitPrice: 4850,
        status: 'Entregue',
      },
      {
        id: 'eq_2',
        supplier: 'Nautilus',
        category: 'Aquecimento / Trocador',
        item: 'Trocador de Calor TermaMax Inverter 85.000 BTU',
        quantity: 1,
        unitPrice: 14900,
        status: 'Comprado Não Entregue',
      },
      {
        id: 'eq_3',
        supplier: 'Fluidra / AstralPool',
        category: 'Iluminação LED & Automação',
        item: 'Refletor LED RGB Inox 316 + Central Wi-Fi',
        quantity: 6,
        unitPrice: 680,
        status: 'A Comprar',
      },
    ],
    checklists: JSON.parse(JSON.stringify(DEFAULT_CHECKLISTS)),
  },
  {
    id: 'obra_jardins_02',
    clientName: 'Construtora Horizonte Ltda',
    nickname: 'Raia 18m + Spa Residencial Jardins',
    address: 'Rua Canadá, 920',
    neighborhood: 'Jardim América - São Paulo/SP',
    channel: 'Construtora (B2B)',
    partnerName: 'Construtora Horizonte',
    startDate: '2026-11-20',
    expectedEndDate: '2027-03-15',
    contracts: [],
    blueprints: [],
    negotiatedContractors: {
      Civil: 62000,
      Revestimento: 32000,
      Montagem: 15500,
    },
    grossWorkValue: 350000,
    grossSaleValue: 445000,
    taxRate: 12.0,
    receipts: [
      {
        id: 'rec_21',
        date: '2026-11-20',
        amount: 133500,
        description: 'Sinal 30% mobilização',
      },
    ],
    statusLogs: [
      {
        id: 'st_21',
        date: '2026-11-22',
        stage: 'Escavação/Demolição',
        note: 'Início escavação com contenção em cortina.',
      },
    ],
    weatherLogs: [
      {
        id: 'w_21',
        date: '2026-12-09',
        condition: 'Nublado',
        note: 'Tempo firme, escavação em andamento.',
      },
    ],
    visitPhotos: [],
    materials: [
      {
        id: 'mat_21',
        date: '2026-11-29',
        supplier: 'Tigre / Distribuidora Hidráulica SP',
        item: 'Tubulação PVC Soldável 50mm e Conexões',
        quantity: 1,
        unit: 'lote',
        unitPrice: 4320,
        status: 'Solicitado',
        user: 'Engenheiro de Obra',
        deliveryDate: '2026-12-12',
      },
    ],
    purchaseRequests: [],
    laborPayments: [
      {
        id: 'lab_21',
        date: '2026-12-01',
        contractor: 'Civil',
        amount: 15000,
        note: 'Mobilização e gabarito',
      },
    ],
    equipments: [
      {
        id: 'eq_21',
        supplier: 'Jacuzzi',
        category: 'Spa / Hidromassagem',
        item: 'Motobomba Hidro 3CV + Blower 1.5CV + 8 Jatos Inox',
        quantity: 1,
        unitPrice: 11200,
        status: 'A Comprar',
      },
    ],
    checklists: JSON.parse(JSON.stringify(DEFAULT_CHECKLISTS)),
  },
];

// ============================================================================
// INTEGRAÇÃO SUPABASE (POSTGREST VIA FETCH NATIVO - ZERO DEPENDÊNCIAS EXTRAS)
// ============================================================================

const cleanSupabaseUrl = (url) => (url || '').trim().replace(/\/+$/, '');

const buildSupabaseHeaders = (anonKey, extra = {}) => ({
  apikey: anonKey.trim(),
  Authorization: `Bearer ${anonKey.trim()}`,
  'Content-Type': 'application/json',
  ...extra,
});

const projectToSupabaseRow = (p, updatedBy) => {
  const sortedStatus = [...(p.statusLogs || [])].sort((a, b) =>
    b.date > a.date ? 1 : -1
  );
  return {
    id: p.id,
    apelido: p.nickname || '',
    cliente: p.clientName || '',
    endereco: p.address || '',
    bairro: p.neighborhood || '',
    status_atual: sortedStatus[0]?.stage || 'Escavação/Demolição',
    valor_venda_bruto: Number(p.grossSaleValue) || 0,
    dados: p,
    updated_at: new Date().toISOString(),
    updated_by: updatedBy || 'Sistema',
  };
};

async function supabaseFetchProjects(url, anonKey) {
  const base = cleanSupabaseUrl(url);
  const res = await fetch(
    `${base}/rest/v1/${SUPABASE_TABLE}?select=*&order=updated_at.desc`,
    {
      method: 'GET',
      headers: buildSupabaseHeaders(anonKey),
    }
  );
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(
      `Erro ${res.status}: ${
        errText || 'Falha ao consultar tabela lazertec_obras'
      }`
    );
  }
  const rows = await res.json();
  return (rows || []).map((r) => r.dados).filter(Boolean);
}

async function supabaseUpsertProjects(url, anonKey, projectList, updatedBy) {
  const base = cleanSupabaseUrl(url);
  const payload = projectList.map((p) => projectToSupabaseRow(p, updatedBy));
  const res = await fetch(`${base}/rest/v1/${SUPABASE_TABLE}`, {
    method: 'POST',
    headers: buildSupabaseHeaders(anonKey, {
      Prefer: 'resolution=merge-duplicates,return=minimal',
    }),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(
      `Erro ${res.status}: ${errText || 'Falha ao salvar no Supabase'}`
    );
  }
}

async function supabaseDeleteProject(url, anonKey, projectId) {
  const base = cleanSupabaseUrl(url);
  const res = await fetch(
    `${base}/rest/v1/${SUPABASE_TABLE}?id=eq.${encodeURIComponent(projectId)}`,
    {
      method: 'DELETE',
      headers: buildSupabaseHeaders(anonKey),
    }
  );
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(
      `Erro ${res.status}: ${errText || 'Falha ao excluir no Supabase'}`
    );
  }
}

// ============================================================================
// INTEGRAÇÃO GEMINI API (ÁUDIO PARA LISTA DE COMPRAS & FOTO DE NOTA FISCAL)
// ============================================================================

async function callGeminiMultimodal({ apiKey, prompt, mimeType, base64Data }) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
    apiKey.trim()
  )}`;
  const parts = [{ text: prompt }];
  if (mimeType && base64Data) {
    parts.push({
      inline_data: {
        mime_type: mimeType,
        data: base64Data,
      },
    });
  }

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts }],
      generationConfig: {
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!res.ok) {
    const errTxt = await res.text();
    throw new Error(`Gemini API erro ${res.status}: ${errTxt}`);
  }

  const data = await res.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
  return JSON.parse(rawText);
}

// ============================================================================
// COMPONENTE PRINCIPAL (APP)
// ============================================================================

export default function App() {
  const [projects, setProjects] = useState(() => {
    try {
      const saved = localStorage.getItem('lazertec_erp_v4_projects');
      return saved ? JSON.parse(saved) : INITIAL_PROJECTS;
    } catch {
      return INITIAL_PROJECTS;
    }
  });

  // Configuração Supabase (prioriza localStorage, depois constantes DEFAULT)
  const [supabaseConfig, setSupabaseConfig] = useState(() => {
    try {
      const saved = localStorage.getItem('lazertec_supabase_config');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.url && parsed.anonKey) return parsed;
      }
    } catch {
      // ignora erro de parse
    }
    return {
      url: DEFAULT_SUPABASE_URL,
      anonKey: DEFAULT_SUPABASE_ANON_KEY,
    };
  });

  const [geminiKey, setGeminiKey] = useState(() => {
    try {
      return localStorage.getItem('lazertec_gemini_key') || '';
    } catch {
      return '';
    }
  });

  const [isSupabaseConnected, setIsSupabaseConnected] = useState(false);
  const [syncState, setSyncState] = useState('idle'); // 'idle' | 'saving' | 'saved' | 'syncing' | 'error'
  const [isSupabaseModalOpen, setIsSupabaseModalOpen] = useState(false);

  const [currentUser, setCurrentUser] = useState(USERS[0]);
  const [viewMode, setViewMode] = useState('overview'); // 'overview' | 'detail'
  const [selectedProjectId, setSelectedProjectId] = useState(
    INITIAL_PROJECTS[0].id
  );
  const [activeTab, setActiveTab] = useState('registro');
  const [searchTerm, setSearchTerm] = useState('');
  const [channelFilter, setChannelFilter] = useState('Todos');

  // Modais globais
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [previewFile, setPreviewFile] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(
        'lazertec_erp_v4_projects',
        JSON.stringify(projects)
      );
    } catch (e) {
      console.error('Erro ao salvar no localStorage:', e);
    }
  }, [projects]);

  useEffect(() => {
    try {
      localStorage.setItem('lazertec_gemini_key', geminiKey);
    } catch {
      // ignora
    }
  }, [geminiKey]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3400);
  };

  // Sincronização inicial automática se houver URL e Key configuradas
  const syncFromCloud = async (cfg = supabaseConfig, silent = false) => {
    if (!cfg?.url || !cfg?.anonKey) return false;
    setSyncState('syncing');
    try {
      const cloudProjects = await supabaseFetchProjects(cfg.url, cfg.anonKey);
      setIsSupabaseConnected(true);
      if (cloudProjects.length > 0) {
        setProjects(cloudProjects);
      }
      setSyncState('saved');
      if (!silent) showToast('Sincronizado com o Supabase!');
      return true;
    } catch (err) {
      setIsSupabaseConnected(false);
      setSyncState('error');
      if (!silent) showToast(`Erro Supabase: ${err.message}`);
      return false;
    }
  };

  useEffect(() => {
    if (supabaseConfig.url && supabaseConfig.anonKey) {
      syncFromCloud(supabaseConfig, true);
    }
  }, []);

  // Polling leve a cada 30 segundos quando conectado
  useEffect(() => {
    if (!isSupabaseConnected || !supabaseConfig.url || !supabaseConfig.anonKey)
      return;
    const interval = setInterval(() => {
      syncFromCloud(supabaseConfig, true);
    }, 30000);
    return () => clearInterval(interval);
  }, [isSupabaseConnected, supabaseConfig]);

  const pushSingleProjectToCloud = async (proj) => {
    if (!isSupabaseConnected || !supabaseConfig.url || !supabaseConfig.anonKey)
      return;
    setSyncState('saving');
    try {
      await supabaseUpsertProjects(
        supabaseConfig.url,
        supabaseConfig.anonKey,
        [proj],
        currentUser
      );
      setSyncState('saved');
    } catch (err) {
      setSyncState('error');
      showToast(`Salvo localmente. Erro na nuvem: ${err.message}`);
    }
  };

  const activeProject = useMemo(
    () =>
      projects.find((p) => p.id === selectedProjectId) || projects[0] || null,
    [projects, selectedProjectId]
  );

  const updateProject = (updater, msg) => {
    if (!activeProject) return;
    let updatedProj = null;
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id === activeProject.id) {
          updatedProj = updater(p);
          return updatedProj;
        }
        return p;
      })
    );
    if (msg) showToast(msg);
    if (updatedProj) {
      pushSingleProjectToCloud(updatedProj);
    }
  };

  const handleCreateProject = (newProj) => {
    setProjects((prev) => [newProj, ...prev]);
    setSelectedProjectId(newProj.id);
    setViewMode('detail');
    setActiveTab('registro');
    setIsNewModalOpen(false);
    showToast(`Obra "${newProj.nickname}" cadastrada com sucesso!`);
    pushSingleProjectToCloud(newProj);
  };

  const handleDeleteProject = async (projectId) => {
    const remaining = projects.filter((p) => p.id !== projectId);
    setProjects(remaining);
    if (selectedProjectId === projectId) {
      setSelectedProjectId(remaining[0]?.id || null);
      setViewMode('overview');
    }
    setConfirmDeleteId(null);
    showToast('Obra excluída com sucesso.');
    if (isSupabaseConnected && supabaseConfig.url && supabaseConfig.anonKey) {
      setSyncState('saving');
      try {
        await supabaseDeleteProject(
          supabaseConfig.url,
          supabaseConfig.anonKey,
          projectId
        );
        setSyncState('saved');
      } catch (err) {
        setSyncState('error');
        showToast(`Erro ao excluir na nuvem: ${err.message}`);
      }
    }
  };

  const handleResetDemo = () => {
    setProjects(INITIAL_PROJECTS);
    setSelectedProjectId(INITIAL_PROJECTS[0].id);
    setConfirmReset(false);
    showToast('Dados de demonstração restaurados.');
  };

  // KPIs consolidados da Visão Geral
  const portfolioStats = useMemo(() => {
    let totalSale = 0;
    let totalNet = 0;
    let totalReceived = 0;
    let totalCosts = 0;

    projects.forEach((p) => {
      const sale = Number(p.grossSaleValue) || 0;
      const tax = (sale * (Number(p.taxRate) || 0)) / 100;
      const received = (p.receipts || []).reduce(
        (acc, r) => acc + (Number(r.amount) || 0),
        0
      );
      const matCost = (p.materials || []).reduce(
        (acc, m) =>
          acc + (Number(m.quantity) || 0) * (Number(m.unitPrice) || 0),
        0
      );
      const labCost = (p.laborPayments || []).reduce(
        (acc, l) => acc + (Number(l.amount) || 0),
        0
      );
      const eqCost = (p.equipments || []).reduce(
        (acc, e) =>
          acc + (Number(e.quantity) || 0) * (Number(e.unitPrice) || 0),
        0
      );

      totalSale += sale;
      totalNet += sale - tax;
      totalReceived += received;
      totalCosts += matCost + labCost + eqCost;
    });

    return {
      totalSale,
      totalNet,
      totalReceived,
      totalCosts,
      projectedMargin: totalNet - totalCosts,
    };
  }, [projects]);

  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      const matchesChannel =
        channelFilter === 'Todos' || p.channel === channelFilter;
      const q = searchTerm.toLowerCase().trim();
      const matchesQuery =
        !q ||
        (p.nickname || '').toLowerCase().includes(q) ||
        (p.clientName || '').toLowerCase().includes(q) ||
        (p.neighborhood || '').toLowerCase().includes(q);
      return matchesChannel && matchesQuery;
    });
  }, [projects, channelFilter, searchTerm]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row font-sans">
      {/* SIDEBAR DESKTOP */}
      <aside className="w-full lg:w-72 bg-slate-950 text-slate-100 flex flex-col shrink-0 border-b lg:border-b-0 lg:border-r border-slate-800">
        <div className="p-5 border-b border-slate-800 flex items-center justify-between lg:block">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center shadow-lg shadow-sky-900/40 shrink-0">
              <Building2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-black text-base tracking-tight text-white leading-tight">
                LAZERTEC
              </h1>
              <p className="text-[11px] font-semibold text-sky-400 tracking-wide uppercase">
                Piscinas Alto Padrão
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsNewModalOpen(true)}
            className="lg:hidden bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Nova Obra
          </button>
        </div>

        <div className="p-4 space-y-2 flex-1 overflow-y-auto">
          <button
            onClick={() => setViewMode('overview')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${
              viewMode === 'overview'
                ? 'bg-sky-600 text-white shadow-md'
                : 'text-slate-300 hover:bg-slate-800/80'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <BarChart3 className="w-4 h-4" />
              Visão Geral (Obras)
            </span>
            <span className="text-xs bg-slate-900/50 px-2 py-0.5 rounded-full">
              {projects.length}
            </span>
          </button>

          <button
            onClick={() => setIsNewModalOpen(true)}
            className="hidden lg:flex w-full items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sky-300 text-xs font-extrabold py-2.5 rounded-xl transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Cadastrar Nova Obra
          </button>

          <div className="pt-4">
            <p className="px-3 text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-2">
              Obras em Carteira
            </p>
            <div className="space-y-1.5 max-h-48 lg:max-h-none overflow-y-auto">
              {projects.map((proj) => {
                const isSelected =
                  viewMode === 'detail' && activeProject?.id === proj.id;
                const latestStatus =
                  [...(proj.statusLogs || [])].sort((a, b) =>
                    b.date > a.date ? 1 : -1
                  )[0]?.stage || 'Escavação/Demolição';
                return (
                  <button
                    key={proj.id}
                    onClick={() => {
                      setSelectedProjectId(proj.id);
                      setViewMode('detail');
                    }}
                    className={`w-full text-left px-3 py-2.5 rounded-xl transition-all border cursor-pointer ${
                      isSelected
                        ? 'bg-slate-800 border-sky-500/60 text-white'
                        : 'bg-transparent border-transparent hover:bg-slate-900 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs truncate">
                        {proj.nickname}
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    </div>
                    <div className="text-[11px] text-slate-400 truncate mt-0.5">
                      {proj.clientName}
                    </div>
                    <div className="mt-1.5 inline-block text-[10px] font-bold px-2 py-0.5 rounded-md bg-sky-950 text-sky-300 border border-sky-800/60">
                      {latestStatus}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
          <span>ERP Lazertec v4.2</span>
          <button
            onClick={() => setConfirmReset(true)}
            className="hover:text-slate-300 flex items-center gap-1 cursor-pointer"
            title="Restaurar dados iniciais"
          >
            <RotateCcw className="w-3 h-3" /> Demo
          </button>
        </div>
      </aside>

      {/* ÁREA PRINCIPAL */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* TOPBAR COM STATUS SUPABASE E SELETOR DE USUÁRIO ATUAL */}
        <header className="bg-white border-b border-slate-200 px-4 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-30">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-700">
            <Building2 className="w-4 h-4 text-sky-600" />
            <span>Construtora Lazertec — Gestão de Obras & Custos</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Indicador discreto de sincronização */}
            {isSupabaseConnected && (
              <div className="flex items-center gap-1.5">
                {syncState === 'saving' && (
                  <span className="text-[11px] font-bold text-sky-700 flex items-center gap-1 bg-sky-50 px-2.5 py-1 rounded-lg">
                    <Loader2 className="w-3 h-3 animate-spin" /> Salvando na
                    nuvem...
                  </span>
                )}
                {syncState === 'saved' && (
                  <span className="text-[11px] font-bold text-emerald-700 hidden md:inline">
                    Salvo no Supabase
                  </span>
                )}
                <button
                  onClick={() => syncFromCloud(supabaseConfig, false)}
                  title="Atualizar dados da nuvem agora"
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 cursor-pointer"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${
                      syncState === 'syncing' ? 'animate-spin text-sky-600' : ''
                    }`}
                  />
                </button>
              </div>
            )}

            {/* Badge Status Supabase */}
            <button
              onClick={() => setIsSupabaseModalOpen(true)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                isSupabaseConnected
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                  : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
              }`}
            >
              {isSupabaseConnected ? (
                <>
                  <Cloud className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Nuvem: Supabase Conectado</span>
                </>
              ) : (
                <>
                  <CloudOff className="w-3.5 h-3.5 text-amber-600" />
                  <span>Modo Local (Conectar Supabase)</span>
                </>
              )}
            </button>

            {/* Seletor de Usuário Atual */}
            <div className="flex items-center gap-2 bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-xl">
              <UserCircle2 className="w-4 h-4 text-sky-600 shrink-0" />
              <span className="text-[11px] font-bold uppercase text-slate-500 hidden sm:inline">
                Usuário:
              </span>
              <select
                value={currentUser}
                onChange={(e) => setCurrentUser(e.target.value)}
                className="bg-transparent text-xs sm:text-sm font-extrabold text-slate-900 focus:outline-none cursor-pointer"
              >
                {USERS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </header>

        {/* CONTEÚDO */}
        <main className="p-4 sm:p-8 flex-1 max-w-7xl w-full mx-auto">
          {viewMode === 'overview' || !activeProject ? (
            <div className="space-y-6">
              {/* CABEÇALHO VISÃO GERAL */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-black text-slate-900">
                    Painel Executivo de Obras
                  </h2>
                  <p className="text-sm text-slate-500">
                    Controle financeiro, operacional, materiais e equipamentos
                    por piscina
                  </p>
                </div>
                <button
                  onClick={() => setIsNewModalOpen(true)}
                  className="bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold px-4 py-2.5 rounded-xl flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Nova Obra
                </button>
              </div>

              {/* KPI CARDS */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <KpiCard
                  title="Venda Bruta Contratada"
                  value={formatBRL(portfolioStats.totalSale)}
                  sub={`Líquido pós-impostos: ${formatBRL(
                    portfolioStats.totalNet
                  )}`}
                  color="text-slate-900"
                />
                <KpiCard
                  title="Total Recebido"
                  value={formatBRL(portfolioStats.totalReceived)}
                  sub={
                    portfolioStats.totalSale > 0
                      ? `${Math.round(
                          (portfolioStats.totalReceived /
                            portfolioStats.totalSale) *
                            100
                        )}% do faturamento total`
                      : '0%'
                  }
                  color="text-emerald-700"
                />
                <KpiCard
                  title="Custos Lançados"
                  value={formatBRL(portfolioStats.totalCosts)}
                  sub="Materiais + Mão de Obra + Equip."
                  color="text-amber-700"
                />
                <KpiCard
                  title="Saldo Líquido Projetado"
                  value={formatBRL(portfolioStats.projectedMargin)}
                  sub="Receita Líquida - Custos Atuais"
                  color={
                    portfolioStats.projectedMargin >= 0
                      ? 'text-sky-700'
                      : 'text-rose-700'
                  }
                />
              </div>

              {/* FILTROS */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Buscar por apelido, cliente ou bairro..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {['Todos', ...CHANNELS].map((ch) => (
                    <button
                      key={ch}
                      onClick={() => setChannelFilter(ch)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        channelFilter === ch
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {ch}
                    </button>
                  ))}
                </div>
              </div>

              {/* LISTA DE OBRAS */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredProjects.map((proj) => {
                  const sched = calcScheduleMetrics(
                    proj.startDate,
                    proj.expectedEndDate
                  );
                  const received = (proj.receipts || []).reduce(
                    (a, r) => a + (Number(r.amount) || 0),
                    0
                  );
                  const sale = Number(proj.grossSaleValue) || 0;
                  const recPct =
                    sale > 0 ? Math.round((received / sale) * 100) : 0;
                  const matCost = (proj.materials || []).reduce(
                    (a, m) =>
                      a +
                      (Number(m.quantity) || 0) * (Number(m.unitPrice) || 0),
                    0
                  );
                  const labCost = (proj.laborPayments || []).reduce(
                    (a, l) => a + (Number(l.amount) || 0),
                    0
                  );
                  const eqCost = (proj.equipments || []).reduce(
                    (a, e) =>
                      a +
                      (Number(e.quantity) || 0) * (Number(e.unitPrice) || 0),
                    0
                  );
                  const totalCost = matCost + labCost + eqCost;
                  const currentStage =
                    [...(proj.statusLogs || [])].sort((a, b) =>
                      b.date > a.date ? 1 : -1
                    )[0]?.stage || 'Escavação/Demolição';

                  return (
                    <div
                      key={proj.id}
                      className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="inline-block text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 mb-1.5">
                              {proj.channel}
                            </span>
                            <h3 className="font-black text-lg text-slate-900 leading-snug">
                              {proj.nickname}
                            </h3>
                            <p className="text-xs font-semibold text-slate-500">
                              {proj.clientName} • {proj.neighborhood}
                            </p>
                          </div>
                          <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-slate-900 text-white shrink-0">
                            {currentStage}
                          </span>
                        </div>

                        <div className="grid grid-cols-3 gap-2 mt-4 bg-slate-50 p-3 rounded-xl border border-slate-100">
                          <div>
                            <p className="text-[10px] uppercase font-bold text-slate-400">
                              Venda
                            </p>
                            <p className="text-xs sm:text-sm font-black text-slate-900">
                              {formatBRL(sale)}
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] uppercase font-bold text-slate-400">
                              Recebido ({recPct}%)
                            </p>
                            <p className="text-xs sm:text-sm font-black text-emerald-700">
                              {formatBRL(received)}
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] uppercase font-bold text-slate-400">
                              Custo Atual
                            </p>
                            <p className="text-xs sm:text-sm font-black text-amber-700">
                              {formatBRL(totalCost)}
                            </p>
                          </div>
                        </div>

                        <div className="mt-3">
                          <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 mb-1">
                            <span>Prazo: {sched.daysElapsed} dias de obra</span>
                            <span>{sched.percentComplete}% concluído</span>
                          </div>
                          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                sched.isOverdue ? 'bg-rose-500' : 'bg-sky-500'
                              }`}
                              style={{ width: `${sched.percentComplete}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                        <button
                          onClick={() => setConfirmDeleteId(proj.id)}
                          className="text-xs font-bold px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Excluir Obra
                        </button>
                        <button
                          onClick={() => {
                            setSelectedProjectId(proj.id);
                            setViewMode('detail');
                            setActiveTab('registro');
                          }}
                          className="bg-slate-900 hover:bg-sky-600 text-white text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          Abrir Obra <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* VISÃO DETALHADA DA OBRA COM 8 ABAS */
            <div className="space-y-5">
              {/* CABEÇALHO DA OBRA */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <button
                      onClick={() => setViewMode('overview')}
                      className="text-xs font-bold text-sky-600 hover:text-sky-800 flex items-center gap-1 mb-2 cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" /> Voltar para Todas as
                      Obras
                    </button>
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                      {activeProject.nickname}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                      Cliente: <strong>{activeProject.clientName}</strong> •{' '}
                      {activeProject.address}
                      {activeProject.neighborhood
                        ? ` — ${activeProject.neighborhood}`
                        : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-extrabold px-3 py-1.5 rounded-xl bg-sky-50 text-sky-800 border border-sky-200">
                      {activeProject.channel}
                    </span>
                    <button
                      onClick={() => setConfirmDeleteId(activeProject.id)}
                      className="text-xs font-bold px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 flex items-center gap-1.5 transition-colors cursor-pointer"
                      title="Excluir esta obra"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Excluir Obra
                    </button>
                  </div>
                </div>

                {/* BARRA DE 8 ABAS */}
                <div className="flex items-center gap-1.5 overflow-x-auto pt-5 mt-4 border-t border-slate-100 pb-1">
                  {TABS.map((t) => {
                    const Icon = t.icon;
                    const active = activeTab === t.id;
                    return (
                      <button
                        key={t.id}
                        onClick={() => setActiveTab(t.id)}
                        className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer ${
                          active
                            ? 'bg-slate-900 text-white shadow-sm'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {t.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* CONTEÚDO DA ABA ATIVA */}
              {activeTab === 'registro' && (
                <TabRegistro
                  project={activeProject}
                  onUpdate={updateProject}
                  onPreviewFile={setPreviewFile}
                />
              )}
              {activeTab === 'venda' && (
                <TabVenda project={activeProject} onUpdate={updateProject} />
              )}
              {activeTab === 'operacoes' && (
                <TabOperacoes
                  project={activeProject}
                  onUpdate={updateProject}
                  onPreviewFile={setPreviewFile}
                />
              )}
              {activeTab === 'materiais' && (
                <TabMateriais
                  project={activeProject}
                  currentUser={currentUser}
                  geminiKey={geminiKey}
                  setGeminiKey={setGeminiKey}
                  onUpdate={updateProject}
                  showToast={showToast}
                />
              )}
              {activeTab === 'maoDeObra' && (
                <TabMaoDeObra
                  project={activeProject}
                  onUpdate={updateProject}
                />
              )}
              {activeTab === 'equipamentos' && (
                <TabEquipamentos
                  project={activeProject}
                  onUpdate={updateProject}
                />
              )}
              {activeTab === 'checklists' && (
                <TabChecklists
                  project={activeProject}
                  onUpdate={updateProject}
                />
              )}
              {activeTab === 'relatorios' && (
                <TabRelatorios project={activeProject} />
              )}
            </div>
          )}
        </main>
      </div>

      {/* TOAST */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs sm:text-sm font-bold px-4 py-3 rounded-xl shadow-xl border border-slate-700 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* MODAL NOVA OBRA */}
      {isNewModalOpen && (
        <NewProjectModal
          onClose={() => setIsNewModalOpen(false)}
          onSave={handleCreateProject}
        />
      )}

      {/* MODAL CONEXÃO SUPABASE */}
      {isSupabaseModalOpen && (
        <SupabaseConfigModal
          config={supabaseConfig}
          isConnected={isSupabaseConnected}
          localProjects={projects}
          currentUser={currentUser}
          onClose={() => setIsSupabaseModalOpen(false)}
          onConnected={(newCfg, cloudProjects) => {
            setSupabaseConfig(newCfg);
            localStorage.setItem(
              'lazertec_supabase_config',
              JSON.stringify(newCfg)
            );
            setIsSupabaseConnected(true);
            setSyncState('saved');
            if (cloudProjects && cloudProjects.length > 0) {
              setProjects(cloudProjects);
            }
            showToast('Conectado ao Supabase com sucesso!');
          }}
          onSyncNow={() => syncFromCloud(supabaseConfig, false)}
          showToast={showToast}
        />
      )}

      {/* MODAL PREVIEW ARQUIVO / FOTO */}
      {previewFile && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl">
            <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between">
              <span className="font-bold text-sm truncate">
                {previewFile.name}
              </span>
              <button
                onClick={() => setPreviewFile(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 flex flex-col items-center justify-center bg-slate-100 min-h-[300px] max-h-[75vh] overflow-auto">
              {previewFile.dataUrl && previewFile.type?.startsWith('image/') ? (
                <img
                  src={previewFile.dataUrl}
                  alt={previewFile.name}
                  className="max-w-full max-h-[65vh] rounded-xl shadow"
                />
              ) : previewFile.dataUrl &&
                previewFile.type === 'application/pdf' ? (
                <iframe
                  src={previewFile.dataUrl}
                  title={previewFile.name}
                  className="w-full h-[60vh] rounded-xl border border-slate-300 bg-white"
                />
              ) : (
                <div className="text-center space-y-3 py-8">
                  <FileText className="w-12 h-12 text-slate-400 mx-auto" />
                  <p className="text-sm font-bold text-slate-700">
                    {previewFile.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    Arquivo de demonstração ou sem visualização direta no
                    navegador.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL CONFIRMAR EXCLUSÃO */}
      {confirmDeleteId && (
        <div className="fixed inset-0 bg-slate-950/70 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-2 text-rose-600 font-black">
              <AlertTriangle className="w-5 h-5" /> Excluir Obra?
            </div>
            <p className="text-sm text-slate-600">
              Tem certeza que deseja excluir{' '}
              <strong className="text-slate-900">
                {projects.find((p) => p.id === confirmDeleteId)?.nickname ||
                  'esta obra'}
              </strong>
              ? Esta ação removerá permanentemente todos os registros localmente
              {isSupabaseConnected ? ' e no banco Supabase.' : '.'}
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setConfirmDeleteId(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={() => handleDeleteProject(confirmDeleteId)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
              >
                Sim, Excluir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CONFIRMAR RESET DEMO */}
      {confirmReset && (
        <div className="fixed inset-0 bg-slate-950/70 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-4">
            <h3 className="font-black text-slate-900">
              Restaurar dados de demonstração?
            </h3>
            <p className="text-xs text-slate-600">
              Isso substituirá os dados locais pelos exemplos iniciais da
              Construtora Lazertec.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setConfirmReset(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={handleResetDemo}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-900 text-white cursor-pointer"
              >
                Restaurar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// ABA 1: REGISTRO DA OBRA
// ============================================================================

function TabRegistro({ project, onUpdate, onPreviewFile }) {
  const sched = calcScheduleMetrics(project.startDate, project.expectedEndDate);

  const handleField = (field, value) => {
    onUpdate((p) => ({ ...p, [field]: value }));
  };

  const handleContractorValue = (contractor, val) => {
    onUpdate((p) => ({
      ...p,
      negotiatedContractors: {
        ...(p.negotiatedContractors || {}),
        [contractor]: Number(val) || 0,
      },
    }));
  };

  const handleUploadDoc = async (e, listKey) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await fileToBase64(file);
    const newDoc = {
      id: uid('doc'),
      name: file.name,
      date: todayISO(),
      type: file.type,
      size: `${(file.size / 1024 / 1024).toFixed(2)} MB`,
      dataUrl,
    };
    onUpdate(
      (p) => ({ ...p, [listKey]: [newDoc, ...(p[listKey] || [])] }),
      `Arquivo "${file.name}" anexado!`
    );
    e.target.value = '';
  };

  const handleRemoveDoc = (listKey, docId) => {
    onUpdate(
      (p) => ({
        ...p,
        [listKey]: (p[listKey] || []).filter((d) => d.id !== docId),
      }),
      'Anexo removido.'
    );
  };

  return (
    <div className="space-y-6">
      {/* DADOS CADASTRAIS E PRAZO */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h3 className="font-black text-base text-slate-900 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-sky-600" /> Dados Cadastrais da
            Obra
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InputField
              label="Nome do Cliente"
              value={project.clientName}
              onChange={(v) => handleField('clientName', v)}
            />
            <InputField
              label="Apelido da Obra"
              value={project.nickname}
              onChange={(v) => handleField('nickname', v)}
            />
            <InputField
              label="Endereço"
              value={project.address}
              onChange={(v) => handleField('address', v)}
            />
            <InputField
              label="Bairro / Condomínio"
              value={project.neighborhood}
              onChange={(v) => handleField('neighborhood', v)}
            />
            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                Canal Comercial
              </label>
              <select
                value={project.channel}
                onChange={(e) => handleField('channel', e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold"
              >
                {CHANNELS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <InputField
              label="Arquiteto / Construtora Parceira"
              value={project.partnerName || ''}
              onChange={(v) => handleField('partnerName', v)}
            />
          </div>
        </div>

        {/* CARD PRAZO AUTOMÁTICO */}
        <div className="bg-slate-900 text-white rounded-2xl p-5 flex flex-col justify-between gap-4">
          <div>
            <h3 className="font-black text-base flex items-center gap-2">
              <Calendar className="w-4 h-4 text-sky-400" /> Controle de Prazo
            </h3>
            <div className="grid grid-cols-2 gap-3 mt-4">
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                  Data de Início
                </label>
                <input
                  type="date"
                  value={project.startDate || ''}
                  onChange={(e) => handleField('startDate', e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-2 text-xs font-bold text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                  Previsão Término
                </label>
                <input
                  type="date"
                  value={project.expectedEndDate || ''}
                  onChange={(e) =>
                    handleField('expectedEndDate', e.target.value)
                  }
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-2 text-xs font-bold text-white"
                />
              </div>
            </div>
          </div>

          <div className="bg-slate-800/80 rounded-xl p-4 space-y-2.5 border border-slate-700">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400">
                Dias de Obra (até hoje)
              </span>
              <span className="text-xl font-black text-sky-400">
                {sched.daysElapsed} dias
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">% Prazo Completado</span>
              <span className="font-black text-white">
                {sched.percentComplete}%
              </span>
            </div>
            <div className="h-2.5 bg-slate-700 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  sched.isOverdue ? 'bg-rose-500' : 'bg-sky-400'
                }`}
                style={{ width: `${sched.percentComplete}%` }}
              />
            </div>
            {sched.isOverdue && (
              <p className="text-[11px] font-bold text-rose-400">
                Prazo previsto ultrapassado ({sched.totalDays} dias planejados).
              </p>
            )}
          </div>
        </div>
      </div>

      {/* VALOR NEGOCIADO POR EMPREITEIRO */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5">
        <h3 className="font-black text-base text-slate-900 mb-1">
          Valor Negociado por Empreiteiro (Orçamento Mão de Obra)
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          Esses valores alimentam automaticamente o comparativo % Pago x
          Planejado na aba Mão de Obra.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {CONTRACTORS.map((c) => (
            <div
              key={c}
              className="bg-slate-50 p-4 rounded-xl border border-slate-200"
            >
              <label className="block text-xs font-extrabold uppercase text-slate-600 mb-1.5">
                Empreiteiro — {c} (R$)
              </label>
              <input
                type="number"
                value={project.negotiatedContractors?.[c] ?? 0}
                onChange={(e) => handleContractorValue(c, e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-base font-black text-slate-900"
              />
            </div>
          ))}
        </div>
      </div>

      {/* ANEXO DE CONTRATOS E PROJETOS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <DocumentUploadCard
          title="Anexo do Contrato"
          docs={project.contracts || []}
          onUpload={(e) => handleUploadDoc(e, 'contracts')}
          onRemove={(id) => handleRemoveDoc('contracts', id)}
          onPreview={onPreviewFile}
        />
        <DocumentUploadCard
          title="Anexo dos Projetos (Arquitetônico / Estrutural / Hidráulico)"
          docs={project.blueprints || []}
          onUpload={(e) => handleUploadDoc(e, 'blueprints')}
          onRemove={(id) => handleRemoveDoc('blueprints', id)}
          onPreview={onPreviewFile}
        />
      </div>
    </div>
  );
}

// ============================================================================
// ABA 2: VENDA & RECEBIMENTOS
// ============================================================================

function TabVenda({ project, onUpdate }) {
  const [date, setDate] = useState(todayISO());
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');

  const sale = Number(project.grossSaleValue) || 0;
  const taxRate = Number(project.taxRate) || 0;
  const taxValue = (sale * taxRate) / 100;
  const netValue = sale - taxValue;

  const totalReceived = (project.receipts || []).reduce(
    (acc, r) => acc + (Number(r.amount) || 0),
    0
  );
  const remaining = Math.max(0, sale - totalReceived);
  const pctReceived =
    sale > 0 ? Math.min(100, Math.round((totalReceived / sale) * 100)) : 0;
  const pctRemaining = Math.max(0, 100 - pctReceived);

  const handleAddReceipt = (e) => {
    e.preventDefault();
    const val = Number(amount);
    if (!val || val <= 0) return;
    const item = {
      id: uid('rec'),
      date,
      amount: val,
      description: description.trim() || 'Parcela / Medição recebida',
    };
    onUpdate(
      (p) => ({ ...p, receipts: [item, ...(p.receipts || [])] }),
      'Recebimento registrado!'
    );
    setAmount('');
    setDescription('');
  };

  return (
    <div className="space-y-6">
      {/* VALORES PRINCIPAIS */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
            Valor Obra Bruto (R$)
          </label>
          <input
            type="number"
            value={project.grossWorkValue ?? 0}
            onChange={(e) =>
              onUpdate((p) => ({
                ...p,
                grossWorkValue: Number(e.target.value) || 0,
              }))
            }
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-lg font-black text-slate-900"
          />
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
            Valor de Venda Bruto (R$)
          </label>
          <input
            type="number"
            value={project.grossSaleValue ?? 0}
            onChange={(e) =>
              onUpdate((p) => ({
                ...p,
                grossSaleValue: Number(e.target.value) || 0,
              }))
            }
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-lg font-black text-sky-700"
          />
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
            Impostos (%) — {formatBRL(taxValue)}
          </label>
          <input
            type="number"
            step="0.1"
            value={project.taxRate ?? 0}
            onChange={(e) =>
              onUpdate((p) => ({ ...p, taxRate: Number(e.target.value) || 0 }))
            }
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-lg font-black text-rose-700"
          />
        </div>

        <div className="bg-slate-900 text-white rounded-2xl p-4 flex flex-col justify-center">
          <span className="text-[11px] font-bold uppercase text-sky-400">
            Valor Líquido (Pós-Impostos)
          </span>
          <span className="text-2xl font-black mt-1">
            {formatBRL(netValue)}
          </span>
        </div>
      </div>

      {/* BARRA RECEBIDO X FALTA RECEBER */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase text-slate-500">
              Recebido até agora
            </p>
            <p className="text-xl font-black text-emerald-700">
              {formatBRL(totalReceived)}{' '}
              <span className="text-sm font-bold">({pctReceived}%)</span>
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs font-bold uppercase text-slate-500">
              Falta Receber
            </p>
            <p className="text-xl font-black text-amber-700">
              {formatBRL(remaining)}{' '}
              <span className="text-sm font-bold">({pctRemaining}%)</span>
            </p>
          </div>
        </div>
        <div className="h-3.5 bg-amber-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-emerald-500 rounded-full transition-all"
            style={{ width: `${pctReceived}%` }}
          />
        </div>
      </div>

      {/* FORMULÁRIO + HISTÓRICO DE RECEBIMENTOS */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-5">
        <h3 className="font-black text-base text-slate-900">
          Incluir Valor Recebido por Data
        </h3>
        <form
          onSubmit={handleAddReceipt}
          className="grid grid-cols-1 sm:grid-cols-4 gap-3"
        >
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold"
          />
          <input
            type="number"
            placeholder="Valor (R$)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold"
          />
          <input
            type="text"
            placeholder="Descrição (ex: Medição concretagem)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-xl px-4 py-2 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Lançar Recebimento
          </button>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] uppercase text-slate-500">
                <th className="py-2 pr-3">Data</th>
                <th className="py-2 px-3">Descrição</th>
                <th className="py-2 px-3 text-right">Valor Recebido</th>
                <th className="py-2 pl-3 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(project.receipts || []).map((r) => (
                <tr key={r.id}>
                  <td className="py-2.5 pr-3 font-bold text-slate-700">
                    {formatDateBR(r.date)}
                  </td>
                  <td className="py-2.5 px-3 text-slate-600">
                    {r.description}
                  </td>
                  <td className="py-2.5 px-3 text-right font-black text-emerald-700">
                    {formatBRL(r.amount)}
                  </td>
                  <td className="py-2.5 pl-3 text-right">
                    <button
                      onClick={() =>
                        onUpdate(
                          (p) => ({
                            ...p,
                            receipts: (p.receipts || []).filter(
                              (x) => x.id !== r.id
                            ),
                          }),
                          'Recebimento removido.'
                        )
                      }
                      className="text-rose-500 hover:text-rose-700 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {(!project.receipts || project.receipts.length === 0) && (
                <tr>
                  <td
                    colSpan={4}
                    className="py-6 text-center text-xs text-slate-400"
                  >
                    Nenhum recebimento lançado ainda.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// ABA 3: OPERAÇÕES (STATUS POR DATA, CLIMA, FOTOS POR VISITA)
// ============================================================================

function TabOperacoes({ project, onUpdate, onPreviewFile }) {
  const [statusDate, setStatusDate] = useState(todayISO());
  const [stage, setStage] = useState(WORK_STAGES[0]);
  const [statusNote, setStatusNote] = useState('');

  const [weatherDate, setWeatherDate] = useState(todayISO());
  const [weatherCond, setWeatherCond] = useState('Sol');
  const [weatherNote, setWeatherNote] = useState('');

  const [photoDate, setPhotoDate] = useState(todayISO());
  const [photoCaption, setPhotoCaption] = useState('');

  const handleAddStatus = (e) => {
    e.preventDefault();
    const item = {
      id: uid('st'),
      date: statusDate,
      stage,
      note: statusNote.trim(),
    };
    onUpdate(
      (p) => ({ ...p, statusLogs: [item, ...(p.statusLogs || [])] }),
      `Status atualizado para "${stage}".`
    );
    setStatusNote('');
  };

  const handleAddWeather = (e) => {
    e.preventDefault();
    const item = {
      id: uid('w'),
      date: weatherDate,
      condition: weatherCond,
      note: weatherNote.trim(),
    };
    onUpdate(
      (p) => ({ ...p, weatherLogs: [item, ...(p.weatherLogs || [])] }),
      'Registro de clima adicionado!'
    );
    setWeatherNote('');
  };

  const handleAddPhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await fileToBase64(file);
    const item = {
      id: uid('ph'),
      date: photoDate,
      caption: photoCaption.trim() || file.name,
      name: file.name,
      type: file.type,
      dataUrl,
    };
    onUpdate(
      (p) => ({ ...p, visitPhotos: [item, ...(p.visitPhotos || [])] }),
      'Foto de visita registrada!'
    );
    setPhotoCaption('');
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* STATUS DA OBRA POR DATA */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h3 className="font-black text-base text-slate-900 flex items-center gap-2">
            <Layers className="w-4 h-4 text-sky-600" /> Status da Obra por Data
          </h3>
          <form onSubmit={handleAddStatus} className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="date"
                value={statusDate}
                onChange={(e) => setStatusDate(e.target.value)}
                required
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold"
              />
              <select
                value={stage}
                onChange={(e) => setStage(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold"
              >
                {WORK_STAGES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Observação técnica da etapa..."
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="bg-slate-900 hover:bg-sky-600 text-white text-xs font-bold px-4 py-2 rounded-xl cursor-pointer"
              >
                Registrar
              </button>
            </div>
          </form>

          <div className="space-y-2 max-h-64 overflow-y-auto pt-2">
            {[...(project.statusLogs || [])]
              .sort((a, b) => (b.date > a.date ? 1 : -1))
              .map((s) => (
                <div
                  key={s.id}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-black text-sky-700">
                        {formatDateBR(s.date)}
                      </span>
                      <span className="text-xs font-extrabold text-slate-900">
                        {s.stage}
                      </span>
                    </div>
                    {s.note && (
                      <p className="text-xs text-slate-500 mt-1">{s.note}</p>
                    )}
                  </div>
                  <button
                    onClick={() =>
                      onUpdate((p) => ({
                        ...p,
                        statusLogs: (p.statusLogs || []).filter(
                          (x) => x.id !== s.id
                        ),
                      }))
                    }
                    className="text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
          </div>
        </div>

        {/* REGISTRO DE CLIMA POR DATA */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h3 className="font-black text-base text-slate-900 flex items-center gap-2">
            <Sun className="w-4 h-4 text-amber-500" /> Registro de Clima (Chuva
            / Sol)
          </h3>
          <form onSubmit={handleAddWeather} className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="date"
                value={weatherDate}
                onChange={(e) => setWeatherDate(e.target.value)}
                required
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold"
              />
              <select
                value={weatherCond}
                onChange={(e) => setWeatherCond(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold"
              >
                {WEATHER_OPTIONS.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Impacto no cronograma / observação..."
                value={weatherNote}
                onChange={(e) => setWeatherNote(e.target.value)}
                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold px-4 py-2 rounded-xl cursor-pointer"
              >
                Salvar
              </button>
            </div>
          </form>

          <div className="space-y-2 max-h-64 overflow-y-auto pt-2">
            {[...(project.weatherLogs || [])]
              .sort((a, b) => (b.date > a.date ? 1 : -1))
              .map((w) => {
                const badge =
                  WEATHER_OPTIONS.find((opt) => opt.id === w.condition)
                    ?.color || 'bg-slate-100 text-slate-700';
                return (
                  <div
                    key={w.id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-black text-slate-700">
                          {formatDateBR(w.date)}
                        </span>
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${badge}`}
                        >
                          {w.condition === 'Sol' && '☀️ Sol'}
                          {w.condition === 'Chuva' && '🌧️ Chuva'}
                          {w.condition === 'Nublado' && '⛅ Nublado'}
                        </span>
                      </div>
                      {w.note && (
                        <p className="text-xs text-slate-500 mt-1">{w.note}</p>
                      )}
                    </div>
                    <button
                      onClick={() =>
                        onUpdate((p) => ({
                          ...p,
                          weatherLogs: (p.weatherLogs || []).filter(
                            (x) => x.id !== w.id
                          ),
                        }))
                      }
                      className="text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
          </div>
        </div>
      </div>

      {/* FOTOS POR VISITA COM DATA */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-black text-base text-slate-900 flex items-center gap-2">
            <Camera className="w-4 h-4 text-sky-600" /> Fotos por Visita Técnica
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={photoDate}
              onChange={(e) => setPhotoDate(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold"
            />
            <input
              type="text"
              placeholder="Legenda da visita..."
              value={photoCaption}
              onChange={(e) => setPhotoCaption(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
            />
            <label className="bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer">
              <Upload className="w-3.5 h-3.5" /> Anexar Foto
              <input
                type="file"
                accept="image/*"
                onChange={handleAddPhoto}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {(project.visitPhotos || []).length === 0 ? (
          <div className="text-center py-8 bg-slate-50 rounded-xl border border-dashed border-slate-300 text-xs text-slate-500">
            Nenhuma foto de visita anexada ainda. Selecione a data, digite uma
            legenda e clique em Anexar Foto.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {(project.visitPhotos || []).map((ph) => (
              <div
                key={ph.id}
                className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50 flex flex-col"
              >
                <div
                  onClick={() => onPreviewFile(ph)}
                  className="aspect-video bg-slate-200 cursor-pointer overflow-hidden"
                >
                  <img
                    src={ph.dataUrl}
                    alt={ph.caption}
                    className="w-full h-full object-cover hover:scale-105 transition-transform"
                  />
                </div>
                <div className="p-2.5 flex items-start justify-between gap-1">
                  <div className="min-w-0">
                    <p className="text-[10px] font-black text-sky-700">
                      {formatDateBR(ph.date)}
                    </p>
                    <p className="text-xs font-semibold text-slate-700 truncate">
                      {ph.caption}
                    </p>
                  </div>
                  <button
                    onClick={() =>
                      onUpdate((p) => ({
                        ...p,
                        visitPhotos: (p.visitPhotos || []).filter(
                          (x) => x.id !== ph.id
                        ),
                      }))
                    }
                    className="text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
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
// ABA 4: MATERIAIS (TABELA + ÁUDIO IA SOLICITAÇÃO + FOTO NF IA)
// ============================================================================

function TabMateriais({
  project,
  currentUser,
  geminiKey,
  setGeminiKey,
  onUpdate,
  showToast,
}) {
  const [date, setDate] = useState(todayISO());
  const [supplier, setSupplier] = useState('');
  const [item, setItem] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState('un');
  const [unitPrice, setUnitPrice] = useState('');
  const [status, setStatus] = useState('Solicitado');

  // IA Áudio / Solicitação
  const [isRecording, setIsRecording] = useState(false);
  const [audioProcessing, setAudioProcessing] = useState(false);
  const [manualVoiceText, setManualVoiceText] = useState('');
  const [aiShoppingList, setAiShoppingList] = useState([]);
  const [showKeyInput, setShowKeyInput] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  // IA Nota Fiscal por Foto
  const [nfProcessing, setNfProcessing] = useState(false);

  const totalMaterials = (project.materials || []).reduce(
    (acc, m) => acc + (Number(m.quantity) || 0) * (Number(m.unitPrice) || 0),
    0
  );

  const handleAddMaterial = (e) => {
    e.preventDefault();
    if (!item.trim()) return;
    const newMat = {
      id: uid('mat'),
      date,
      supplier: supplier.trim() || 'A definir',
      item: item.trim(),
      quantity: Number(quantity) || 1,
      unit: unit.trim() || 'un',
      unitPrice: Number(unitPrice) || 0,
      status,
      user: currentUser,
    };
    onUpdate(
      (p) => ({ ...p, materials: [newMat, ...(p.materials || [])] }),
      'Material adicionado à tabela!'
    );
    setItem('');
    setQuantity('1');
    setUnitPrice('');
  };

  const handleChangeStatus = (matId, newStatus) => {
    onUpdate((p) => ({
      ...p,
      materials: (p.materials || []).map((m) =>
        m.id === matId ? { ...m, status: newStatus, user: currentUser } : m
      ),
    }));
  };

  // Gravação de Áudio
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      audioChunksRef.current = [];
      mr.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        await processAudioWithAI(blob);
      };
      mr.start();
      mediaRecorderRef.current = mr;
      setIsRecording(true);
    } catch {
      showToast(
        'Microfone não disponível. Digite o pedido no campo de texto abaixo.'
      );
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const processAudioWithAI = async (blob) => {
    setAudioProcessing(true);
    try {
      if (geminiKey.trim()) {
        const dataUrl = await fileToBase64(blob);
        const base64Data = dataUrl.split(',')[1];
        const parsed = await callGeminiMultimodal({
          apiKey: geminiKey,
          mimeType: 'audio/webm',
          base64Data,
          prompt: `Você é um assistente de engenharia de obras de piscinas em concreto armado. Transcreva o pedido de materiais deste áudio e retorne um JSON estrito no formato: {"items": [{"item": "string", "quantity": number, "unit": "string", "deliveryDate": "YYYY-MM-DD"}]}. Se a data não for mencionada, use ${todayISO()}.`,
        });
        setAiShoppingList(parsed.items || []);
        showToast('Lista de compras gerada pela IA a partir do áudio!');
      } else {
        // Fallback inteligente de demonstração sem chave API
        setAiShoppingList([
          {
            item: 'Cimento CP-II 50kg',
            quantity: 25,
            unit: 'sc',
            deliveryDate: todayISO(),
          },
          {
            item: 'Areia Média Lavada',
            quantity: 4,
            unit: 'm³',
            deliveryDate: todayISO(),
          },
          {
            item: 'Argamassa Polimérica Impermeabilizante 18kg',
            quantity: 8,
            unit: 'cx',
            deliveryDate: todayISO(),
          },
        ]);
        showToast('Modo demonstração (sem Gemini Key): lista exemplo gerada!');
      }
    } catch (err) {
      showToast(`Erro na IA de áudio: ${err.message}`);
    } finally {
      setAudioProcessing(false);
    }
  };

  const processTextRequestWithAI = async () => {
    if (!manualVoiceText.trim()) return;
    setAudioProcessing(true);
    try {
      if (geminiKey.trim()) {
        const parsed = await callGeminiMultimodal({
          apiKey: geminiKey,
          prompt: `Extraia os materiais solicitados do texto abaixo para uma obra de piscina e retorne JSON estrito: {"items": [{"item": "string", "quantity": number, "unit": "string", "deliveryDate": "YYYY-MM-DD"}]}. Data padrão: ${todayISO()}. Texto: "${manualVoiceText}"`,
        });
        setAiShoppingList(parsed.items || []);
        showToast('Lista estruturada pela IA!');
      } else {
        const lines = manualVoiceText
          .split(/[,;\n]+/)
          .map((l) => l.trim())
          .filter(Boolean);
        const generated = lines.map((line) => {
          const match = line.match(/^(\d+)\s*(.*)/);
          return {
            item: match ? match[2] || line : line,
            quantity: match ? Number(match[1]) : 1,
            unit: 'un',
            deliveryDate: todayISO(),
          };
        });
        setAiShoppingList(generated);
        showToast('Lista estruturada com sucesso!');
      }
      setManualVoiceText('');
    } catch (err) {
      showToast(`Erro ao estruturar pedido: ${err.message}`);
    } finally {
      setAudioProcessing(false);
    }
  };

  const handleSendToBuyer = () => {
    if (aiShoppingList.length === 0) return;
    const reportText =
      `SOLICITAÇÃO DE ORÇAMENTO / COMPRA — LAZERTEC\n` +
      `Obra: ${project.nickname} (${project.neighborhood})\n` +
      `Solicitante: ${currentUser}\n` +
      `Data: ${formatDateBR(todayISO())}\n\n` +
      aiShoppingList
        .map(
          (i, idx) =>
            `${idx + 1}. ${i.item} — Qtd: ${i.quantity} ${
              i.unit || 'un'
            } | Entrega: ${formatDateBR(i.deliveryDate)}`
        )
        .join('\n');

    navigator.clipboard?.writeText(reportText);

    const newMaterials = aiShoppingList.map((i) => ({
      id: uid('mat'),
      date: todayISO(),
      supplier: 'Em cotação (Comprador)',
      item: i.item,
      quantity: Number(i.quantity) || 1,
      unit: i.unit || 'un',
      unitPrice: 0,
      status: 'Solicitado',
      user: currentUser,
      deliveryDate: i.deliveryDate || todayISO(),
    }));

    onUpdate(
      (p) => ({
        ...p,
        materials: [...newMaterials, ...(p.materials || [])],
      }),
      'Relatório copiado para enviar ao Comprador e itens adicionados como "Solicitado"!'
    );
    setAiShoppingList([]);
  };

  // Anexo de Nota Fiscal por Foto (IA)
  const handleUploadNFPhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setNfProcessing(true);
    try {
      const dataUrl = await fileToBase64(file);
      const base64Data = dataUrl.split(',')[1];
      let extractedItems = [];
      let supplierName = 'Fornecedor NF';

      if (geminiKey.trim()) {
        const parsed = await callGeminiMultimodal({
          apiKey: geminiKey,
          mimeType: file.type || 'image/jpeg',
          base64Data,
          prompt: `Analise esta imagem de Nota Fiscal / Cupom de materiais de construção e retorne JSON estrito: {"supplier": "string", "date": "YYYY-MM-DD", "items": [{"item": "string", "quantity": number, "unit": "string", "unitPrice": number}]}.`,
        });
        supplierName = parsed.supplier || 'Fornecedor NF';
        extractedItems = (parsed.items || []).map((it) => ({
          id: uid('mat'),
          date: parsed.date || todayISO(),
          supplier: supplierName,
          item: it.item,
          quantity: Number(it.quantity) || 1,
          unit: it.unit || 'un',
          unitPrice: Number(it.unitPrice) || 0,
          status: 'Solicitado',
          user: currentUser,
        }));
      } else {
        extractedItems = [
          {
            id: uid('mat'),
            date: todayISO(),
            supplier: `NF Anexada (${file.name})`,
            item: 'Itens extraídos da NF (configure a Gemini Key para leitura automática)',
            quantity: 1,
            unit: 'lote',
            unitPrice: 0,
            status: 'Solicitado',
            user: currentUser,
          },
        ];
      }

      if (extractedItems.length > 0) {
        onUpdate(
          (p) => ({
            ...p,
            materials: [...extractedItems, ...(p.materials || [])],
          }),
          `${extractedItems.length} item(ns) da Nota Fiscal adicionado(s) com status "Solicitado"!`
        );
      }
    } catch (err) {
      showToast(`Erro ao ler NF com IA: ${err.message}`);
    } finally {
      setNfProcessing(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      {/* PAINEL IA: ÁUDIO PARA COMPRAS + FOTO DE NOTA FISCAL */}
      <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-black text-base flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-sky-400" /> Assistente IA de
              Materiais & Compras
            </h3>
            <p className="text-xs text-slate-400">
              Grave um áudio para gerar lista de compras ao Comprador ou anexe
              foto da Nota Fiscal
            </p>
          </div>
          <button
            onClick={() => setShowKeyInput((v) => !v)}
            className="text-xs font-bold bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-1.5 rounded-xl flex items-center gap-1.5 text-sky-300 cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5" />
            {geminiKey ? 'Gemini Key Ativa' : 'Configurar Gemini Key'}
          </button>
        </div>

        {showKeyInput && (
          <div className="bg-slate-950/70 p-3 rounded-xl border border-slate-700 flex flex-col sm:flex-row gap-2">
            <input
              type="password"
              placeholder="Cole sua Google Gemini API Key (opcional para leitura real de áudio/NF)"
              value={geminiKey}
              onChange={(e) => setGeminiKey(e.target.value)}
              className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white font-mono"
            />
            <button
              onClick={() => {
                setShowKeyInput(false);
                showToast('Chave Gemini salva!');
              }}
              className="bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold px-4 py-2 rounded-lg cursor-pointer"
            >
              Salvar
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* SOLICITAÇÃO POR ÁUDIO */}
          <div className="bg-slate-950/50 border border-slate-700/80 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase text-sky-400">
                1. Solicitar Material por Áudio
              </span>
              <button
                onClick={isRecording ? stopRecording : startRecording}
                disabled={audioProcessing}
                className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer transition-all ${
                  isRecording
                    ? 'bg-rose-600 hover:bg-rose-700 text-white animate-pulse'
                    : 'bg-sky-600 hover:bg-sky-500 text-white'
                }`}
              >
                {audioProcessing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isRecording ? (
                  <MicOff className="w-4 h-4" />
                ) : (
                  <Mic className="w-4 h-4" />
                )}
                {isRecording ? 'Parar e Gerar Lista' : 'Gravar Áudio'}
              </button>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Ou digite rápido (ex: 30 sacos cimento, 5m areia)"
                value={manualVoiceText}
                onChange={(e) => setManualVoiceText(e.target.value)}
                className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
              />
              <button
                onClick={processTextRequestWithAI}
                disabled={audioProcessing}
                className="bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold px-3 py-2 rounded-xl cursor-pointer"
              >
                Gerar
              </button>
            </div>
          </div>

          {/* ANEXO DE NOTA FISCAL POR FOTO */}
          <div className="bg-slate-950/50 border border-slate-700/80 rounded-xl p-4 flex flex-col justify-between gap-3">
            <div>
              <span className="text-xs font-extrabold uppercase text-emerald-400">
                2. Anexar Nota Fiscal por Foto (IA)
              </span>
              <p className="text-[11px] text-slate-400 mt-1">
                A IA lê os itens da NF e insere automaticamente na tabela com
                status <strong>Solicitado</strong>.
              </p>
            </div>
            <label className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black px-4 py-2.5 rounded-xl flex items-center justify-center gap-2 cursor-pointer">
              {nfProcessing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Receipt className="w-4 h-4" />
              )}
              {nfProcessing
                ? 'Lendo Nota Fiscal...'
                : 'Fotografar / Anexar Nota Fiscal'}
              <input
                type="file"
                accept="image/*"
                onChange={handleUploadNFPhoto}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* PRÉVIA DA LISTA GERADA PELA IA */}
        {aiShoppingList.length > 0 && (
          <div className="bg-white text-slate-900 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-black text-sm">
                Relatório de Orçamento Gerado para o Comprador
              </h4>
              <button
                onClick={handleSendToBuyer}
                className="bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" /> Enviar ao Comprador & Lançar na
                Tabela
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 uppercase">
                    <th className="py-1.5">Item</th>
                    <th className="py-1.5">Qtd</th>
                    <th className="py-1.5">Entrega Prevista</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {aiShoppingList.map((it, idx) => (
                    <tr key={idx}>
                      <td className="py-1.5 font-bold">{it.item}</td>
                      <td className="py-1.5">
                        {it.quantity} {it.unit || 'un'}
                      </td>
                      <td className="py-1.5">
                        {formatDateBR(it.deliveryDate)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* FORMULÁRIO MANUAL + TABELA DE MATERIAIS */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-black text-base text-slate-900">
            Tabela de Materiais da Obra
          </h3>
          <span className="text-sm font-black text-sky-700 bg-sky-50 px-3 py-1 rounded-xl border border-sky-200">
            Total Materiais: {formatBRL(totalMaterials)}
          </span>
        </div>

        <form
          onSubmit={handleAddMaterial}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5"
        >
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold"
          />
          <input
            type="text"
            placeholder="Fornecedor"
            value={supplier}
            onChange={(e) => setSupplier(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
          />
          <input
            type="text"
            placeholder="Descrição do material"
            value={item}
            onChange={(e) => setItem(e.target.value)}
            required
            className="lg:col-span-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
          />
          <div className="flex gap-1.5">
            <input
              type="number"
              step="0.01"
              placeholder="Qtd"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-1/2 bg-slate-50 border border-slate-200 rounded-xl px-2 py-2 text-xs font-bold"
            />
            <input
              type="text"
              placeholder="Un"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="w-1/2 bg-slate-50 border border-slate-200 rounded-xl px-2 py-2 text-xs"
            />
          </div>
          <input
            type="number"
            step="0.01"
            placeholder="Vlr Unit (R$)"
            value={unitPrice}
            onChange={(e) => setUnitPrice(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold"
          />
          <button
            type="submit"
            className="bg-slate-900 hover:bg-sky-600 text-white text-xs font-bold rounded-xl px-3 py-2 flex items-center justify-center gap-1 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Adicionar
          </button>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] uppercase text-slate-500">
                <th className="py-2 pr-2">Data</th>
                <th className="py-2 px-2">Fornecedor</th>
                <th className="py-2 px-2">Item</th>
                <th className="py-2 px-2 text-right">Qtd</th>
                <th className="py-2 px-2 text-right">Vlr Unit</th>
                <th className="py-2 px-2 text-right">Total</th>
                <th className="py-2 px-2">Status Pgto</th>
                <th className="py-2 px-2">Usuário</th>
                <th className="py-2 pl-2 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(project.materials || []).map((m) => {
                const lineTotal =
                  (Number(m.quantity) || 0) * (Number(m.unitPrice) || 0);
                return (
                  <tr key={m.id} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-2 font-bold text-slate-700 whitespace-nowrap">
                      {formatDateBR(m.date)}
                    </td>
                    <td className="py-2.5 px-2 text-slate-600">{m.supplier}</td>
                    <td className="py-2.5 px-2 font-bold text-slate-900">
                      {m.item}
                    </td>
                    <td className="py-2.5 px-2 text-right whitespace-nowrap">
                      {m.quantity} {m.unit || 'un'}
                    </td>
                    <td className="py-2.5 px-2 text-right whitespace-nowrap">
                      {formatBRL(m.unitPrice)}
                    </td>
                    <td className="py-2.5 px-2 text-right font-black text-slate-900 whitespace-nowrap">
                      {formatBRL(lineTotal)}
                    </td>
                    <td className="py-2.5 px-2">
                      <select
                        value={m.status}
                        onChange={(e) =>
                          handleChangeStatus(m.id, e.target.value)
                        }
                        className="bg-slate-100 border border-slate-200 rounded-lg px-2 py-1 text-[11px] font-bold cursor-pointer"
                      >
                        {MATERIAL_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 px-2 text-slate-500 whitespace-nowrap">
                      {m.user}
                    </td>
                    <td className="py-2.5 pl-2 text-right">
                      <button
                        onClick={() =>
                          onUpdate((p) => ({
                            ...p,
                            materials: (p.materials || []).filter(
                              (x) => x.id !== m.id
                            ),
                          }))
                        }
                        className="text-rose-500 hover:text-rose-700 cursor-pointer"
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
      </div>
    </div>
  );
}

// ============================================================================
// ABA 5: MÃO DE OBRA (PAGAMENTOS POR EMPREITEIRO & % PAGO X PLANEJADO)
// ============================================================================

function TabMaoDeObra({ project, onUpdate }) {
  const [date, setDate] = useState(todayISO());
  const [contractor, setContractor] = useState(CONTRACTORS[0]);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');

  const summary = useMemo(() => {
    const map = {};
    let totalPlanned = 0;
    let totalPaid = 0;

    CONTRACTORS.forEach((c) => {
      const planned = Number(project.negotiatedContractors?.[c]) || 0;
      const paid = (project.laborPayments || [])
        .filter((l) => l.contractor === c)
        .reduce((acc, l) => acc + (Number(l.amount) || 0), 0);
      const pct = planned > 0 ? Math.round((paid / planned) * 100) : 0;
      map[c] = { planned, paid, pct };
      totalPlanned += planned;
      totalPaid += paid;
    });

    return {
      byContractor: map,
      totalPlanned,
      totalPaid,
      totalPct:
        totalPlanned > 0 ? Math.round((totalPaid / totalPlanned) * 100) : 0,
    };
  }, [project]);

  const handleAddLabor = (e) => {
    e.preventDefault();
    const val = Number(amount);
    if (!val || val <= 0) return;
    const item = {
      id: uid('lab'),
      date,
      contractor,
      amount: val,
      note: note.trim() || `Pagamento ${contractor}`,
    };
    onUpdate(
      (p) => ({ ...p, laborPayments: [item, ...(p.laborPayments || [])] }),
      `Pagamento de ${contractor} lançado!`
    );
    setAmount('');
    setNote('');
  };

  return (
    <div className="space-y-6">
      {/* CARDS POR EMPREITEIRO */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {CONTRACTORS.map((c) => {
          const info = summary.byContractor[c];
          const over = info.pct > 100;
          return (
            <div
              key={c}
              className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase text-slate-500">
                  {c}
                </span>
                <span
                  className={`text-xs font-black px-2 py-0.5 rounded-full ${
                    over
                      ? 'bg-rose-100 text-rose-700'
                      : 'bg-sky-100 text-sky-700'
                  }`}
                >
                  {info.pct}%
                </span>
              </div>
              <p className="text-lg font-black text-slate-900">
                {formatBRL(info.paid)}
              </p>
              <p className="text-[11px] text-slate-500">
                Negociado: <strong>{formatBRL(info.planned)}</strong>
              </p>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    over ? 'bg-rose-500' : 'bg-sky-500'
                  }`}
                  style={{ width: `${Math.min(100, info.pct)}%` }}
                />
              </div>
            </div>
          );
        })}

        <div className="bg-slate-900 text-white rounded-2xl p-4 flex flex-col justify-between">
          <span className="text-xs font-bold uppercase text-sky-400">
            Totalizador Geral
          </span>
          <div>
            <p className="text-2xl font-black">
              {formatBRL(summary.totalPaid)}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Planejado: {formatBRL(summary.totalPlanned)} ({summary.totalPct}%)
            </p>
          </div>
        </div>
      </div>

      {/* FORMULÁRIO + HISTÓRICO */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-5">
        <h3 className="font-black text-base text-slate-900">
          Lançar Pagamento de Empreiteiro
        </h3>
        <form
          onSubmit={handleAddLabor}
          className="grid grid-cols-1 sm:grid-cols-5 gap-3"
        >
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold"
          />
          <select
            value={contractor}
            onChange={(e) => setContractor(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold"
          >
            {CONTRACTORS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            type="number"
            placeholder="Valor (R$)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold"
          />
          <input
            type="text"
            placeholder="Observação / medição"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
          />
          <button
            type="submit"
            className="bg-slate-900 hover:bg-sky-600 text-white text-xs font-bold rounded-xl px-4 py-2 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Lançar
          </button>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] uppercase text-slate-500">
                <th className="py-2 pr-3">Data</th>
                <th className="py-2 px-3">Empreiteiro</th>
                <th className="py-2 px-3">Referência</th>
                <th className="py-2 px-3 text-right">Valor</th>
                <th className="py-2 pl-3 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(project.laborPayments || []).map((l) => (
                <tr key={l.id}>
                  <td className="py-2.5 pr-3 font-bold text-slate-700">
                    {formatDateBR(l.date)}
                  </td>
                  <td className="py-2.5 px-3">
                    <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-800">
                      {l.contractor}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-slate-600 text-xs">
                    {l.note}
                  </td>
                  <td className="py-2.5 px-3 text-right font-black text-slate-900">
                    {formatBRL(l.amount)}
                  </td>
                  <td className="py-2.5 pl-3 text-right">
                    <button
                      onClick={() =>
                        onUpdate((p) => ({
                          ...p,
                          laborPayments: (p.laborPayments || []).filter(
                            (x) => x.id !== l.id
                          ),
                        }))
                      }
                      className="text-rose-500 hover:text-rose-700 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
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

// ============================================================================
// ABA 6: EQUIPAMENTOS POR FORNECEDOR
// ============================================================================

function TabEquipamentos({ project, onUpdate }) {
  const [supplier, setSupplier] = useState('');
  const [category, setCategory] = useState(EQUIPMENT_CATEGORIES[0]);
  const [item, setItem] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [unitPrice, setUnitPrice] = useState('');
  const [status, setStatus] = useState(EQUIPMENT_STATUSES[0]);
  const [filterSupplier, setFilterSupplier] = useState('Todos');

  const suppliers = useMemo(() => {
    const set = new Set(
      (project.equipments || []).map((e) => e.supplier).filter(Boolean)
    );
    return ['Todos', ...Array.from(set)];
  }, [project.equipments]);

  const filtered = (project.equipments || []).filter(
    (e) => filterSupplier === 'Todos' || e.supplier === filterSupplier
  );

  const totalEquip = filtered.reduce(
    (acc, e) => acc + (Number(e.quantity) || 0) * (Number(e.unitPrice) || 0),
    0
  );

  const handleAddEquip = (e) => {
    e.preventDefault();
    if (!item.trim()) return;
    const newEq = {
      id: uid('eq'),
      supplier: supplier.trim() || 'Fornecedor Geral',
      category,
      item: item.trim(),
      quantity: Number(quantity) || 1,
      unitPrice: Number(unitPrice) || 0,
      status,
    };
    onUpdate(
      (p) => ({ ...p, equipments: [newEq, ...(p.equipments || [])] }),
      'Equipamento adicionado!'
    );
    setItem('');
    setQuantity('1');
    setUnitPrice('');
  };

  const handleStatusChange = (id, newStatus) => {
    onUpdate((p) => ({
      ...p,
      equipments: (p.equipments || []).map((e) =>
        e.id === id ? { ...e, status: newStatus } : e
      ),
    }));
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-black text-base text-slate-900">
            Lista de Equipamentos Contratados por Fornecedor
          </h3>
          <p className="text-xs text-slate-500">
            Controle por fornecedor, categoria, quantidade, valor unitário e
            entrega
          </p>
        </div>
        <span className="text-sm font-black text-sky-700 bg-sky-50 px-3 py-1.5 rounded-xl border border-sky-200">
          Total Equipamentos: {formatBRL(totalEquip)}
        </span>
      </div>

      {/* FILTRO POR FORNECEDOR */}
      <div className="flex items-center gap-1.5 flex-wrap">
        {suppliers.map((sup) => (
          <button
            key={sup}
            onClick={() => setFilterSupplier(sup)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              filterSupplier === sup
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {sup}
          </button>
        ))}
      </div>

      {/* FORMULÁRIO */}
      <form
        onSubmit={handleAddEquip}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5"
      >
        <input
          type="text"
          placeholder="Fornecedor (ex: Sodramar)"
          value={supplier}
          onChange={(e) => setSupplier(e.target.value)}
          required
          className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-semibold"
        >
          {EQUIPMENT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <input
          type="text"
          placeholder="Item / Modelo"
          value={item}
          onChange={(e) => setItem(e.target.value)}
          required
          className="lg:col-span-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
        />
        <input
          type="number"
          placeholder="Qtd"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold"
        />
        <input
          type="number"
          step="0.01"
          placeholder="Vlr Unit (R$)"
          value={unitPrice}
          onChange={(e) => setUnitPrice(e.target.value)}
          className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold"
        />
        <button
          type="submit"
          className="bg-slate-900 hover:bg-sky-600 text-white text-xs font-bold rounded-xl px-3 py-2 flex items-center justify-center gap-1 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Incluir
        </button>
      </form>

      {/* TABELA */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] uppercase text-slate-500">
              <th className="py-2 pr-2">Fornecedor</th>
              <th className="py-2 px-2">Categoria</th>
              <th className="py-2 px-2">Item</th>
              <th className="py-2 px-2 text-right">Qtd</th>
              <th className="py-2 px-2 text-right">Vlr Unit</th>
              <th className="py-2 px-2 text-right">Total</th>
              <th className="py-2 px-2">Status</th>
              <th className="py-2 pl-2 text-right">Ação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((eq) => {
              const total =
                (Number(eq.quantity) || 0) * (Number(eq.unitPrice) || 0);
              return (
                <tr key={eq.id} className="hover:bg-slate-50">
                  <td className="py-2.5 pr-2 font-extrabold text-slate-800">
                    {eq.supplier}
                  </td>
                  <td className="py-2.5 px-2 text-slate-500">{eq.category}</td>
                  <td className="py-2.5 px-2 font-bold text-slate-900">
                    {eq.item}
                  </td>
                  <td className="py-2.5 px-2 text-right">{eq.quantity}</td>
                  <td className="py-2.5 px-2 text-right">
                    {formatBRL(eq.unitPrice)}
                  </td>
                  <td className="py-2.5 px-2 text-right font-black text-slate-900">
                    {formatBRL(total)}
                  </td>
                  <td className="py-2.5 px-2">
                    <select
                      value={eq.status}
                      onChange={(e) =>
                        handleStatusChange(eq.id, e.target.value)
                      }
                      className={`rounded-lg px-2 py-1 text-[11px] font-extrabold border cursor-pointer ${
                        eq.status === 'Entregue'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : eq.status === 'Comprado Não Entregue'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      {EQUIPMENT_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-2.5 pl-2 text-right">
                    <button
                      onClick={() =>
                        onUpdate((p) => ({
                          ...p,
                          equipments: (p.equipments || []).filter(
                            (x) => x.id !== eq.id
                          ),
                        }))
                      }
                      className="text-rose-500 hover:text-rose-700 cursor-pointer"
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
    </div>
  );
}

// ============================================================================
// ABA 7: CHECKLISTS (CIVIL, HIDRÁULICA, REVESTIMENTO, MONTAGEM)
// ============================================================================

function TabChecklists({ project, onUpdate }) {
  const categories = ['Civil', 'Hidráulica', 'Revestimento', 'Montagem'];
  const [newItemText, setNewItemText] = useState({});

  const toggleItem = (cat, itemId) => {
    onUpdate((p) => {
      const current = p.checklists?.[cat] || [];
      return {
        ...p,
        checklists: {
          ...(p.checklists || {}),
          [cat]: current.map((i) =>
            i.id === itemId ? { ...i, done: !i.done } : i
          ),
        },
      };
    });
  };

  const addItem = (cat) => {
    const txt = (newItemText[cat] || '').trim();
    if (!txt) return;
    onUpdate((p) => {
      const current = p.checklists?.[cat] || [];
      return {
        ...p,
        checklists: {
          ...(p.checklists || {}),
          [cat]: [...current, { id: uid('chk'), text: txt, done: false }],
        },
      };
    });
    setNewItemText((prev) => ({ ...prev, [cat]: '' }));
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {categories.map((cat) => {
        const items = project.checklists?.[cat] || [];
        const doneCount = items.filter((i) => i.done).length;
        const pct =
          items.length > 0 ? Math.round((doneCount / items.length) * 100) : 0;

        return (
          <div
            key={cat}
            className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-black text-base text-slate-900">
                Checklist — {cat}
              </h3>
              <span className="text-xs font-extrabold text-sky-700 bg-sky-50 px-2.5 py-1 rounded-full">
                {doneCount}/{items.length} ({pct}%)
              </span>
            </div>

            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>

            <div className="space-y-2">
              {items.map((item) => (
                <button
                  key={item.id}
                  onClick={() => toggleItem(cat, item.id)}
                  className={`w-full text-left p-2.5 rounded-xl border flex items-start gap-2.5 transition-all cursor-pointer ${
                    item.done
                      ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {item.done ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  )}
                  <span
                    className={`text-xs font-semibold ${
                      item.done ? 'line-through opacity-75' : ''
                    }`}
                  >
                    {item.text}
                  </span>
                </button>
              ))}
            </div>

            <div className="flex gap-2 pt-2">
              <input
                type="text"
                placeholder={`Novo item de ${cat}...`}
                value={newItemText[cat] || ''}
                onChange={(e) =>
                  setNewItemText((prev) => ({ ...prev, [cat]: e.target.value }))
                }
                onKeyDown={(e) => e.key === 'Enter' && addItem(cat)}
                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
              />
              <button
                onClick={() => addItem(cat)}
                className="bg-slate-900 hover:bg-sky-600 text-white text-xs font-bold px-3 py-2 rounded-xl cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ============================================================================
// ABA 8: RELATÓRIOS (RESUMO DRE + ESPAÇO PARA EXPANSÕES FUTURAS)
// ============================================================================

function TabRelatorios({ project }) {
  const sale = Number(project.grossSaleValue) || 0;
  const tax = (sale * (Number(project.taxRate) || 0)) / 100;
  const net = sale - tax;

  const matCost = (project.materials || []).reduce(
    (acc, m) => acc + (Number(m.quantity) || 0) * (Number(m.unitPrice) || 0),
    0
  );
  const labCost = (project.laborPayments || []).reduce(
    (acc, l) => acc + (Number(l.amount) || 0),
    0
  );
  const eqCost = (project.equipments || []).reduce(
    (acc, e) => acc + (Number(e.quantity) || 0) * (Number(e.unitPrice) || 0),
    0
  );
  const totalCosts = matCost + labCost + eqCost;
  const profit = net - totalCosts;
  const marginPct = sale > 0 ? ((profit / sale) * 100).toFixed(1) : '0.0';

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-black text-lg text-slate-900">
              Prévia DRE Gerencial da Obra
            </h3>
            <p className="text-xs text-slate-500">
              Consolidado automático das abas Venda, Materiais, Mão de Obra e
              Equipamentos
            </p>
          </div>
          <span className="text-xs font-extrabold px-3 py-1.5 rounded-xl bg-slate-100 text-slate-600">
            Módulo Relatórios Personalizados (Em Expansão)
          </span>
        </div>

        <div className="divide-y divide-slate-100 text-sm">
          <DreRow
            label="(+) Valor de Venda Bruto"
            value={formatBRL(sale)}
            bold
          />
          <DreRow
            label={`(-) Impostos (${project.taxRate || 0}%)`}
            value={`- ${formatBRL(tax)}`}
            color="text-rose-600"
          />
          <DreRow
            label="(=) Receita Líquida"
            value={formatBRL(net)}
            bold
            color="text-sky-700"
          />
          <DreRow
            label="(-) Custos com Materiais"
            value={`- ${formatBRL(matCost)}`}
          />
          <DreRow
            label="(-) Custos com Mão de Obra (Empreiteiros)"
            value={`- ${formatBRL(labCost)}`}
          />
          <DreRow
            label="(-) Custos com Equipamentos"
            value={`- ${formatBRL(eqCost)}`}
          />
          <DreRow
            label={`(=) Resultado / Margem Atual (${marginPct}%)`}
            value={formatBRL(profit)}
            bold
            color={profit >= 0 ? 'text-emerald-700' : 'text-rose-700'}
          />
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MODAL CONEXÃO BANCO DE DADOS SUPABASE
// ============================================================================

function SupabaseConfigModal({
  config,
  isConnected,
  localProjects,
  currentUser,
  onClose,
  onConnected,
  onSyncNow,
  showToast,
}) {
  const [url, setUrl] = useState(config.url || '');
  const [anonKey, setAnonKey] = useState(config.anonKey || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [showSql, setShowSql] = useState(false);

  const handleTestAndConnect = async (e) => {
    e.preventDefault();
    if (!url.trim() || !anonKey.trim()) {
      setError('Preencha a Project URL e a Anon Public Key.');
      return;
    }
    setLoading(true);
    setError('');
    setStatusMsg('');
    try {
      const cloudProjects = await supabaseFetchProjects(url, anonKey);
      onConnected(
        { url: cleanSupabaseUrl(url), anonKey: anonKey.trim() },
        cloudProjects
      );
      setStatusMsg(
        cloudProjects.length > 0
          ? `Conectado! ${cloudProjects.length} obra(s) sincronizada(s) da nuvem.`
          : 'Conectado! A tabela está vazia — clique em "Enviar Obras Locais para Nuvem" para subir seus dados.'
      );
    } catch (err) {
      setError(
        `Falha ao conectar: ${err.message}. Verifique se você já rodou o Script SQL abaixo no Supabase.`
      );
    } finally {
      setLoading(false);
    }
  };

  const handlePushLocalToCloud = async () => {
    if (!url.trim() || !anonKey.trim()) {
      setError('Informe a URL e a Anon Key primeiro.');
      return;
    }
    setLoading(true);
    setError('');
    setStatusMsg('');
    try {
      await supabaseUpsertProjects(url, anonKey, localProjects, currentUser);
      onConnected(
        { url: cleanSupabaseUrl(url), anonKey: anonKey.trim() },
        localProjects
      );
      setStatusMsg(
        `${localProjects.length} obra(s) enviada(s) para a nuvem com sucesso!`
      );
    } catch (err) {
      setError(`Erro ao enviar obras: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleCopySql = () => {
    navigator.clipboard?.writeText(SUPABASE_SQL_SCRIPT);
    showToast('Script SQL copiado! Cole no SQL Editor do Supabase.');
  };

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden my-8">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Database className="w-5 h-5 text-sky-400" />
            <div>
              <h3 className="font-bold text-base">
                Conexão Banco de Dados Supabase
              </h3>
              <p className="text-[11px] text-slate-400">
                Sincronize as obras em tempo real entre celular Android, PC e
                equipe
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <form onSubmit={handleTestAndConnect} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                Project URL (Supabase Settings &gt; API)
              </label>
              <input
                type="url"
                placeholder="https://seu-projeto.supabase.co"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                required
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                Anon Public Key
              </label>
              <input
                type="password"
                placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                value={anonKey}
                onChange={(e) => setAnonKey(e.target.value)}
                required
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-mono"
              />
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
                {error}
              </div>
            )}

            {statusMsg && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">
                {statusMsg}
              </div>
            )}

            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="submit"
                disabled={loading}
                className="bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Cloud className="w-4 h-4" />
                )}
                Testar e Conectar
              </button>

              <button
                type="button"
                onClick={handlePushLocalToCloud}
                disabled={loading}
                className="bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Upload className="w-4 h-4 text-sky-400" />
                Enviar Obras Locais para Nuvem ({localProjects.length})
              </button>

              {isConnected && (
                <button
                  type="button"
                  onClick={onSyncNow}
                  disabled={loading}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className="w-4 h-4" />
                  Sincronizar Agora
                </button>
              )}
            </div>
          </form>

          {/* SEÇÃO EXPANSÍVEL DO SCRIPT SQL */}
          <div className="border border-slate-200 rounded-2xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowSql((v) => !v)}
              className="w-full bg-slate-50 hover:bg-slate-100 px-4 py-3 flex items-center justify-between text-xs sm:text-sm font-extrabold text-slate-800 cursor-pointer"
            >
              <span>
                Script SQL para criar a tabela lazertec_obras no Supabase
              </span>
              {showSql ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>

            {showSql && (
              <div className="p-4 bg-slate-950 text-slate-100 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">
                    Cole no menu <strong>SQL Editor</strong> do painel Supabase
                    e clique em <strong>Run</strong>
                  </span>
                  <button
                    type="button"
                    onClick={handleCopySql}
                    className="bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" /> Copiar SQL
                  </button>
                </div>
                <pre className="text-[11px] font-mono text-sky-300 overflow-x-auto whitespace-pre-wrap leading-relaxed">
                  {SUPABASE_SQL_SCRIPT}
                </pre>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MODAL NOVA OBRA & COMPONENTES AUXILIARES
// ============================================================================

function NewProjectModal({ onClose, onSave }) {
  const [clientName, setClientName] = useState('');
  const [nickname, setNickname] = useState('');
  const [address, setAddress] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [channel, setChannel] = useState(CHANNELS[0]);
  const [grossSaleValue, setGrossSaleValue] = useState('');
  const [startDate, setStartDate] = useState(todayISO());
  const [expectedEndDate, setExpectedEndDate] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!nickname.trim() || !clientName.trim()) return;
    onSave({
      id: uid('obra'),
      clientName: clientName.trim(),
      nickname: nickname.trim(),
      address: address.trim(),
      neighborhood: neighborhood.trim(),
      channel,
      partnerName: '',
      startDate,
      expectedEndDate,
      contracts: [],
      blueprints: [],
      negotiatedContractors: { Civil: 0, Revestimento: 0, Montagem: 0 },
      grossWorkValue: Number(grossSaleValue) || 0,
      grossSaleValue: Number(grossSaleValue) || 0,
      taxRate: 11.5,
      receipts: [],
      statusLogs: [
        {
          id: uid('st'),
          date: startDate,
          stage: 'Escavação/Demolição',
          note: 'Obra iniciada.',
        },
      ],
      weatherLogs: [],
      visitPhotos: [],
      materials: [],
      purchaseRequests: [],
      laborPayments: [],
      equipments: [],
      checklists: JSON.parse(JSON.stringify(DEFAULT_CHECKLISTS)),
    });
  };

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <h3 className="font-bold text-base">Cadastrar Nova Obra</h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <InputField
            label="Apelido da Obra *"
            value={nickname}
            onChange={setNickname}
            required
          />
          <InputField
            label="Nome do Cliente *"
            value={clientName}
            onChange={setClientName}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <InputField
              label="Endereço"
              value={address}
              onChange={setAddress}
            />
            <InputField
              label="Bairro / Condomínio"
              value={neighborhood}
              onChange={setNeighborhood}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                Canal
              </label>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold"
              >
                {CHANNELS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <InputField
              label="Valor de Venda Bruto (R$)"
              type="number"
              value={grossSaleValue}
              onChange={setGrossSaleValue}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <InputField
              label="Data de Início"
              type="date"
              value={startDate}
              onChange={setStartDate}
            />
            <InputField
              label="Previsão de Término"
              type="date"
              value={expectedEndDate}
              onChange={setExpectedEndDate}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white cursor-pointer"
            >
              Salvar Obra
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function KpiCard({ title, value, sub, color }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
      <p className="text-[11px] font-bold uppercase text-slate-500">{title}</p>
      <p className={`text-xl sm:text-2xl font-black mt-1 ${color}`}>{value}</p>
      <p className="text-[11px] text-slate-400 mt-1">{sub}</p>
    </div>
  );
}

function InputField({
  label,
  value,
  onChange,
  type = 'text',
  required = false,
}) {
  return (
    <div>
      <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
      />
    </div>
  );
}

function DocumentUploadCard({ title, docs, onUpload, onRemove, onPreview }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-black text-sm text-slate-900 flex items-center gap-2">
          <FileCheck2 className="w-4 h-4 text-sky-600" /> {title}
        </h3>
        <label className="bg-slate-900 hover:bg-sky-600 text-white text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1.5 cursor-pointer shrink-0">
          <Upload className="w-3.5 h-3.5" /> Anexar
          <input type="file" onChange={onUpload} className="hidden" />
        </label>
      </div>

      {docs.length === 0 ? (
        <p className="text-xs text-slate-400 py-4 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
          Nenhum arquivo anexado.
        </p>
      ) : (
        <div className="space-y-2">
          {docs.map((doc) => (
            <div
              key={doc.id}
              className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200"
            >
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-800 truncate">
                  {doc.name}
                </p>
                <p className="text-[10px] text-slate-400">
                  {formatDateBR(doc.date)} • {doc.size}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => onPreview(doc)}
                  className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-sky-600 cursor-pointer"
                  title="Visualizar"
                >
                  <Eye className="w-3.5 h-3.5" />
                </button>
                {doc.dataUrl && (
                  <a
                    href={doc.dataUrl}
                    download={doc.name}
                    className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-emerald-600"
                    title="Baixar"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </a>
                )}
                <button
                  onClick={() => onRemove(doc.id)}
                  className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-400 hover:text-rose-600 cursor-pointer"
                  title="Remover"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function DreRow({ label, value, bold = false, color = 'text-slate-800' }) {
  return (
    <div className="py-3 flex items-center justify-between gap-4">
      <span className={bold ? 'font-black text-slate-900' : 'text-slate-600'}>
        {label}
      </span>
      <span
        className={`${bold ? 'font-black text-base' : 'font-bold'} ${color}`}
      >
        {value}
      </span>
    </div>
  );
}
