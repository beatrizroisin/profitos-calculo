'use client';
import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { Card, Grid4, KPICard, Alert } from '@/components/ui';
import { BRL } from '@/lib/utils';
import { getTenure, getAnniversaryInMonth, parseYMD, MONTHS_PT } from '@/lib/tenure';

// ─── Types ────────────────────────────────────────────────────────────────────
interface Collaborator {
  id: string;
  name: string;
  position: string;
  type: string;
  salary: number;
  hoursPerMonth: number;
  isActive: boolean;
  notes: string | null;
  costPerHour: number;
  totalAllocatedCost: number;
  allocatedHours: number;
  occupancyPct: number;
  // extended fields
  birthDate?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  email?: string | null;
  phone?: string | null;
  document?: string | null;          // CPF
  pixKey?: string | null;
  bankName?: string | null;
  bankAgency?: string | null;
  bankAccount?: string | null;
  bankAccountType?: string | null;
  paymentMethod?: string | null;
  paymentDay?: number | null;
  address?: string | null;
  emergencyContact?: string | null;
  emergencyPhone?: string | null;
  allocations: { id:string; client:{name:string}; serviceType:string; allocatedCost:number }[];
}

const EMPTY_FORM = {
  name: '', 
  position: '', 
  type: 'PJ', 
  document: '', 
  rg: '', // Adicionado
  email: '', 
  phone: '',
  razaoSocial: '', // Adicionado
  cnpj: '', // Adicionado
  estadoCivil: '', // Adicionado
  instagram: '', // Adicionado
  nivelExperiencia: '', // Adicionado
  salary: '', 
  hoursPerMonth: '160', 
  startDate: '', 
  endDate: '',
  paymentMethod: 'PIX', 
  paymentDay: '5',
  pixKey: '', 
  bankName: '', 
  bankAgency: '', 
  bankAccount: '', 
  bankAccountType: 'CORRENTE',
  birthDate: '', 
  address: '', 
  emergencyContact: '', 
  emergencyPhone: '',
  notes: '',
};

const TYPE_COLOR: Record<string,string> = {
  PJ: 'bg-blue-50 text-blue-700',
  CLT: 'bg-purple-50 text-purple-700',
};
const AVC = ['#1A6B4A','#2563EB','#7C3AED','#DC3545','#E67E22','#0891B2','#DB2777','#65A30D'];
const ini = (n:string) => n.split(' ').slice(0,2).map(w=>w[0]).join('').toUpperCase();
const avc = (id:string) => AVC[parseInt(id.replace(/\D/g,'').slice(-2)||'0')%AVC.length];
const fmt = (d:string|null|undefined) => {
  if (!d) return '—';
  const date = new Date(d);
  if (isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
};
// ─── Section title ────────────────────────────────────────────────────────────
function SecTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="col-span-full mt-2 mb-0">
      <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest pb-1 border-b border-gray-100">
        {children}
      </p>
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function ColaboradoresPage() {
  const [colabs,    setColabs]    = useState<Collaborator[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [showForm,  setShowForm]  = useState(false);
  const [editId,    setEditId]    = useState<string|null>(null);
  const [viewId,    setViewId]    = useState<string|null>(null);
  const [form,      setForm]      = useState({...EMPTY_FORM});
  const [saving,    setSaving]    = useState(false);
  const [saved,     setSaved]     = useState(false);
  const [search,    setSearch]    = useState('');
  const [typeF,     setTypeF]     = useState('');
  const [activeF,   setActiveF]   = useState('active');
  const [error,     setError]     = useState('');
  // Tempo de casa — filtros
  const currentMonth = new Date().getMonth() + 1;
  const [monthF,    setMonthF]    = useState('');   // '' | '1'..'12' → mês de aniversário de empresa
  const [yearsF,    setYearsF]    = useState('');   // '' | '0' (<1 ano) | 'N' | 'N+'
  const [annivMonth, setAnnivMonth] = useState(currentMonth); // mês exibido no card de aniversários

  const { data: session } = useSession();
  const companyName = ((session?.user as any)?.companyName as string) || 'empresa';

  useEffect(() => { fetchColabs(); }, []);

  async function fetchColabs() {
    setLoading(true);
    try {
      const res = await fetch('/api/collaborators');
      if (res.ok) setColabs(await res.json());
    } finally { setLoading(false); }
  }

  const F = (k: string, v: any) => setForm(f => ({...f, [k]: v}));

  function openNew() {
    setEditId(null); setViewId(null);
    setForm({...EMPTY_FORM, startDate: new Date().toISOString().slice(0,10)});
    setError('');
    setShowForm(true);
    window.scrollTo({top:0,behavior:'smooth'});
  }

function openEdit(c: Collaborator) {
  setEditId(c.id); setViewId(null);
  const data = c as any; // Facilita o acesso a campos estendidos do banco
  
  setForm({
    name: c.name, 
    position: c.position, 
    type: c.type,
    document: data.document || '',
    rg: data.rg || '', // Agora o TS não vai reclamar do destino (form)
    email: c.email || '', 
    phone: c.phone || '',
    razaoSocial: data.razaoSocial || '',
    cnpj: data.cnpj || '',
    birthDate: data.birthDate?.slice(0,10) || '',
    estadoCivil: data.estadoCivil || '',
    instagram: data.instagram || '',
    nivelExperiencia: data.nivelExperiencia || '',
    salary: String(c.salary), 
    hoursPerMonth: String(c.hoursPerMonth),
    startDate: data.startDate?.slice(0,10) || '',
    endDate: data.endDate?.slice(0,10) || '',
    paymentMethod: data.paymentMethod || 'PIX',
    paymentDay: String(data.paymentDay || 5),
    pixKey: data.pixKey || '',
    bankName: data.bankName || '',
    bankAgency: data.bankAgency || '',
    bankAccount: data.bankAccount || '',
    bankAccountType: data.bankAccountType || 'CORRENTE',
    address: data.address || '',
    emergencyContact: data.emergencyContact || '',
    emergencyPhone: data.emergencyPhone || '',
    notes: c.notes || '',
  });
  setError('');
  setShowForm(true);
  window.scrollTo({top:0,behavior:'smooth'});
}

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault(); setSaving(true); setError('');
    const payload = {
      name: form.name, position: form.position, type: form.type,
      salary: parseFloat(form.salary)||0, hoursPerMonth: parseInt(form.hoursPerMonth)||160,
      document: form.document||null,
     rg: form.rg || null,
      email: form.email||null, phone: form.phone||null,
      razaoSocial: (form as any).razaoSocial||null,
      cnpj: (form as any).cnpj||null,
      birthDate: form.birthDate||null,
      estadoCivil: (form as any).estadoCivil||null,
      instagram: (form as any).instagram||null,
      nivelExperiencia: (form as any).nivelExperiencia||null,
      startDate: form.startDate||null, endDate: form.endDate||null,
      paymentMethod: form.paymentMethod||null, paymentDay: parseInt(form.paymentDay)||5,
      pixKey: form.pixKey||null, bankName: form.bankName||null,
      bankAgency: form.bankAgency||null, bankAccount: form.bankAccount||null,
      bankAccountType: form.bankAccountType||null,
      address: form.address||null,
      emergencyContact: form.emergencyContact||null, emergencyPhone: form.emergencyPhone||null,
      notes: form.notes||null,
    };
    try {
      const url    = editId ? `/api/collaborators/${editId}` : '/api/collaborators';
      const method = editId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method, headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload),
      });
      if (res.ok) {
        setSaved(true); setTimeout(()=>setSaved(false), 3000);
        setShowForm(false); setEditId(null); fetchColabs();
      } else {
        const d = await res.json(); setError(d.error||'Erro ao salvar.');
      }
    } catch { setError('Erro de conexão.'); }
    finally { setSaving(false); }
  }

  async function toggleActive(id: string, active: boolean) {
    await fetch(`/api/collaborators/${id}`, {
      method:'PUT', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({isActive: !active}),
    });
    fetchColabs();
  }

  async function deleteColab(id: string, name: string) {
    if (!confirm(`Remover ${name}? As alocações existentes serão desvinculadas.`)) return;
    await fetch(`/api/collaborators/${id}`, {method:'DELETE'});
    fetchColabs();
  }

  // Filters
  const filtered = colabs.filter(c => {
    const q = search.toLowerCase();
    const matchQ = !q || c.name.toLowerCase().includes(q) || c.position.toLowerCase().includes(q);
    const matchT = !typeF || c.type === typeF;
    const matchA = activeF === 'active' ? c.isActive : activeF === 'inactive' ? !c.isActive : true;
    const start  = parseYMD(c.startDate);
    const matchM = !monthF || (start?.m === parseInt(monthF));
    let matchY = true;
    if (yearsF) {
      const t = getTenure(c.startDate, c.endDate);
      if (!t) matchY = false;
      else if (yearsF.endsWith('+')) matchY = t.years >= parseInt(yearsF);
      else matchY = t.years === parseInt(yearsF);
    }
    return matchQ && matchT && matchA && matchM && matchY;
  });

  // Aniversários de empresa no mês escolhido (só ativos, >= 1 ano completando)
  const anniversaries = colabs
    .filter(c => c.isActive)
    .map(c => ({ c, a: getAnniversaryInMonth(c.startDate, annivMonth) }))
    .filter((x): x is { c: Collaborator; a: NonNullable<typeof x.a> } => !!x.a)
    .sort((x, y) => x.a.day - y.a.day);

  // Opções do filtro de anos: até o maior tempo de casa existente
  const maxYears = colabs.reduce((m, c) => Math.max(m, getTenure(c.startDate, c.endDate)?.years ?? 0), 0);
  const yearOptions: [string, string][] = [['', 'Qualquer tempo'], ['0', 'Menos de 1 ano']];
  for (let i = 1; i <= Math.min(maxYears, 9); i++) yearOptions.push([String(i), `${i} ano${i > 1 ? 's' : ''}`]);
  if (maxYears >= 10) yearOptions.push(['10+', '10+ anos']);

  const avgTenureMonths = (() => {
    const ts = colabs.filter(c => c.isActive).map(c =>getTenure(c.startDate, c.endDate)).filter(Boolean) as NonNullable<ReturnType<typeof getTenure>>[];
    return ts.length ? ts.reduce((s, t) => s + t.totalMonths, 0) / ts.length : 0;
  })();

  const active   = colabs.filter(c=>c.isActive);
  const folha    = active.reduce((s,c)=>s+c.salary, 0);
  const custAloc = active.reduce((s,c)=>s+c.totalAllocatedCost, 0);
  const avgOcup  = active.length>0 ? active.reduce((s,c)=>s+c.occupancyPct,0)/active.length : 0;

  const inp = "w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#1A6B4A]/20 focus:border-[#1A6B4A] transition-colors bg-white";
  const lbl = "block text-[10px] font-semibold text-gray-500 uppercase tracking-wider mb-1.5";

  // ── Detail view ─────────────────────────────────────────────────────────────
// ── Detail view ─────────────────────────────────────────────────────────────
  const viewColab = viewId ? colabs.find(c=>c.id===viewId) : null;
  if (viewColab) {
    const oc = viewColab.occupancyPct>95?'text-red-600':viewColab.occupancyPct>75?'text-amber-600':'text-green-700';
    const bc = viewColab.occupancyPct>95?'bg-red-500':viewColab.occupancyPct>75?'bg-amber-500':'bg-[#1A6B4A]';
    const d = viewColab as any;
    return (
      <div className="space-y-5">
        <div className="flex items-center gap-3">
          <button onClick={()=>setViewId(null)} className="text-gray-400 hover:text-gray-600 transition-colors">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
          </button>
          <h1 className="text-lg font-semibold text-gray-900">Ficha do colaborador</h1>
          <div className="ml-auto flex gap-2">
            <button onClick={()=>openEdit(viewColab)}
              className="px-4 py-1.5 text-sm font-medium text-[#1A6B4A] border border-[#1A6B4A] rounded-lg hover:bg-[#E8F5EF] transition-colors">
              Editar
            </button>
          </div>
        </div>

        {/* Header card */}
        <div className="bg-white border border-gray-100 rounded-2xl p-5">
          <div className="flex items-center gap-4 mb-5">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-xl font-semibold text-white flex-shrink-0"
              style={{background:avc(viewColab.id)}}>
              {ini(viewColab.name)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-semibold text-gray-900">{viewColab.name}</h2>
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${TYPE_COLOR[viewColab.type]||'bg-gray-100 text-gray-600'}`}>{viewColab.type}</span>
                {!viewColab.isActive && <span className="text-xs bg-red-50 text-red-600 px-2 py-0.5 rounded-full">Inativo</span>}
              </div>
              <p className="text-sm text-gray-500 mt-0.5">{viewColab.position}</p>
              {d.email && <p className="text-xs text-gray-400 mt-0.5">{d.email}</p>}
              {(() => {
                const a = viewColab.isActive ? getAnniversaryInMonth(d.startDate, currentMonth) : null;
                if (!a) return null;
                return (
                  <p className="inline-flex items-center gap-1.5 mt-2 text-xs font-medium text-amber-700 bg-amber-50 border border-amber-100 px-2.5 py-1 rounded-full">
                    🎉 {a.isToday ? 'Hoje' : `Dia ${a.day} deste mês`} {a.passed && !a.isToday ? 'completou' : 'completa'} {a.yearsCompleting} ano{a.yearsCompleting>1?'s':''} na {companyName}
                  </p>
                );
              })()}
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              {l:'Salário/honorário', v:BRL(viewColab.salary), c:'#2563EB'},
              {l:'Custo/hora',        v:BRL(viewColab.costPerHour)+'/h', c:'#374151'},
              {l:'Custo alocado',     v:BRL(viewColab.totalAllocatedCost), c:'#DC3545'},
              {l:'Ocupação',          v:viewColab.occupancyPct.toFixed(0)+'%', c:viewColab.occupancyPct>95?'#DC3545':'#1A6B4A'},
            ].map(k=>(
              <div key={k.l} className="bg-gray-50 rounded-xl p-3">
                <p className="text-[9.5px] text-gray-400 uppercase tracking-wider">{k.l}</p>
                <p className="text-base font-semibold mt-1 tabular-nums" style={{color:k.c}}>{k.v}</p>
              </div>
            ))}
          </div>
          <div className="mt-4">
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-gray-500">Capacidade utilizada</span>
              <span className={`font-medium ${oc}`}>{viewColab.allocatedHours.toFixed(0)}h / {viewColab.hoursPerMonth}h</span>
            </div>
            <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
              <div className={`h-full rounded-full transition-all ${bc}`}
                style={{width:`${Math.min(100,viewColab.occupancyPct).toFixed(0)}%`}}/>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

          {/* Identificação */}
          <div className="bg-white border border-gray-100 rounded-2xl p-5">
            <h3 className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-4">Identificação</h3>
            <dl className="space-y-2.5">
              {[
                ['Nome completo',    viewColab.name],
                ['Cargo / função',   viewColab.position],
                ['CPF',              d.document || '—'],
                ['RG',               d.rg || '—'],
                ['E-mail',           d.email || '—'],
                ['Telefone',         d.phone || '—'],
                ['Razão Social (PJ)', d.razaoSocial || '—'],
                ['CNPJ (PJ)',        d.cnpj || '—'],
              ].map(([l,v])=>(
                <div key={l} className="flex justify-between text-sm">
                  <dt className="text-gray-500">{l}</dt>
                  <dd className="font-medium text-gray-800 text-right max-w-[60%]">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Contrato e remuneração */}
          <div className="bg-white border border-gray-100 rounded-2xl p-5">
            <h3 className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-4">Contrato e remuneração</h3>
            <dl className="space-y-2.5">
              {[
                ['Tipo de vínculo',       viewColab.type === 'PJ' ? 'Pessoa Jurídica (PJ)' : 'CLT'],
                ['Honorário / salário',   BRL(viewColab.salary) + '/mês'],
                ['Custo/hora',            BRL(viewColab.costPerHour) + '/h'],
                ['Horas disponíveis',     viewColab.hoursPerMonth + 'h/mês'],
                ['Data de entrada',       fmt(d.startDate)],
                ['Tempo de casa',         getTenure(d.startDate, d.endDate)?.label ?? '—'],
                ['Data de saída',         fmt(d.endDate)],
              ].map(([l,v])=>(
                <div key={l} className="flex justify-between text-sm">
                  <dt className="text-gray-500">{l}</dt>
                  <dd className="font-medium text-gray-800 text-right">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Dados de pagamento */}
          <div className="bg-white border border-gray-100 rounded-2xl p-5">
            <h3 className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-4">Dados de pagamento</h3>
            <dl className="space-y-2.5">
              {[
                ['Método',          d.paymentMethod || '—'],
                ['Dia de pagamento', d.paymentDay ? `Dia ${d.paymentDay}` : '—'],
                ['Chave PIX',       d.pixKey || '—'],
                ['Banco',           d.bankName || '—'],
                ['Agência',         d.bankAgency || '—'],
                ['Conta',           d.bankAccount ? `${d.bankAccount} (${d.bankAccountType || '—'})` : '—'],
              ].map(([l,v])=>(
                <div key={l} className="flex justify-between text-sm">
                  <dt className="text-gray-500">{l}</dt>
                  <dd className="font-medium text-gray-800 text-right">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Informações pessoais */}
          <div className="bg-white border border-gray-100 rounded-2xl p-5">
            <h3 className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-4">Informações pessoais</h3>
            <dl className="space-y-2.5">
              {[
                ['Data de nascimento',    fmt(d.birthDate)],
                ['Estado civil',          d.estadoCivil || '—'],
                ['Instagram',             d.instagram || '—'],
                ['Nível de experiência',  d.nivelExperiencia || '—'],
                ['Endereço',              d.address || '—'],
                ['Contato de emergência', d.emergencyContact || '—'],
                ['Tel. emergência',       d.emergencyPhone || '—'],
              ].map(([l,v])=>(
                <div key={l} className="flex justify-between text-sm">
                  <dt className="text-gray-500">{l}</dt>
                  <dd className="font-medium text-gray-800 text-right max-w-[60%]">{v}</dd>
                </div>
              ))}
              {viewColab.notes && (
                <div className="pt-2 border-t border-gray-50">
                  <p className="text-xs text-gray-500 mb-1">Observações</p>
                  <p className="text-sm text-gray-700">{viewColab.notes}</p>
                </div>
              )}
            </dl>
          </div>

          {/* Projetos alocados */}
          <div className="bg-white border border-gray-100 rounded-2xl p-5 md:col-span-2">
            <h3 className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-4">
              Projetos alocados ({viewColab.allocations.length})
            </h3>
            {viewColab.allocations.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-4">Sem alocações — acesse Time / Alocações para atribuir projetos</p>
            ) : (
              <div className="space-y-2">
                {viewColab.allocations.map(a=>(
                  <div key={a.id} className="flex justify-between items-center text-sm py-1.5 border-b border-gray-50 last:border-0">
                    <div>
                      <p className="font-medium text-gray-800">{a.client.name.slice(0,24)}</p>
                      <p className="text-[10.5px] text-gray-400">{a.serviceType}</p>
                    </div>
                    <span className="font-semibold text-red-600 tabular-nums">{BRL(a.allocatedCost)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      </div>
    );
  }

  // ── List + Form view ─────────────────────────────────────────────────────────
  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-lg font-semibold text-gray-900">Colaboradores</h1>
          <p className="text-xs text-gray-400 mt-0.5">{active.length} ativos · {colabs.length} cadastrados</p>
        </div>
        {!showForm && (
          <div className="flex items-center gap-2">
            <a href="/api/export?type=collaborators" download>
              <button className="flex items-center gap-2 px-3 py-2 border border-gray-200 text-gray-600 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                Exportar CSV
              </button>
            </a>
            <button onClick={openNew}
              className="flex items-center gap-2 px-4 py-2 bg-[#1A6B4A] text-white text-sm font-medium rounded-lg hover:bg-green-800 transition-colors">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              Novo colaborador
            </button>
          </div>
        )}
      </div>

      {/* KPIs */}
      <Grid4>
        <KPICard label="Ativos"         value={String(active.length)}     sub={`de ${colabs.length} cadastrados`} color="blue"/>
        <KPICard label="Folha total"    value={BRL(folha)}                sub="/mês" color="red"   accentColor="#DC3545"/>
        <KPICard label="Custo alocado" value={BRL(custAloc)}             sub={`${folha>0?(custAloc/folha*100).toFixed(0):0}% da folha`} color="amber" accentColor="#E67E22"/>
        <KPICard label="Ocupação média" value={`${avgOcup.toFixed(0)}%`} sub="do time" color={avgOcup>90?'red':avgOcup>70?'amber':'green'}/>
      </Grid4>

      {/* Aniversários de empresa */}
      {!loading && (
        <div className="bg-white border border-amber-100 rounded-2xl overflow-hidden">
          <div className="flex items-center gap-3 px-5 py-3 border-b border-amber-50 bg-amber-50/40 flex-wrap">
            <span className="text-lg">🎉</span>
            <div>
              <h2 className="text-sm font-semibold text-gray-900">Aniversários de empresa</h2>
              <p className="text-[11px] text-gray-500">
                Tempo médio de casa do time: {avgTenureMonths >= 12
                  ? `${(avgTenureMonths/12).toFixed(1).replace('.', ',')} anos`
                  : `${Math.round(avgTenureMonths)} meses`}
              </p>
            </div>
            <div className="ml-auto flex items-center gap-1">
              <button onClick={()=>setAnnivMonth(m => m === 1 ? 12 : m - 1)}
                className="w-7 h-7 rounded-lg text-gray-500 hover:bg-white border border-transparent hover:border-gray-200" aria-label="Mês anterior">‹</button>
              <select value={annivMonth} onChange={e=>setAnnivMonth(parseInt(e.target.value))}
                className="px-2 py-1 border border-gray-200 rounded-lg text-xs text-gray-700 bg-white focus:outline-none focus:border-[#1A6B4A]">
                {MONTHS_PT.map((m,i)=>(
                  <option key={m} value={i+1}>{m}{i+1===currentMonth?' (este mês)':''}</option>
                ))}
              </select>
              <button onClick={()=>setAnnivMonth(m => m === 12 ? 1 : m + 1)}
                className="w-7 h-7 rounded-lg text-gray-500 hover:bg-white border border-transparent hover:border-gray-200" aria-label="Próximo mês">›</button>
            </div>
          </div>
          {anniversaries.length === 0 ? (
            <p className="px-5 py-4 text-sm text-gray-400">
              Ninguém completa ano de casa em {MONTHS_PT[annivMonth-1].toLowerCase()}.
            </p>
          ) : (
            <ul className="divide-y divide-gray-50">
              {anniversaries.map(({c,a})=>{
                const isCurrent = annivMonth === currentMonth;
                const verb = isCurrent && a.passed ? 'completou' : 'faz';
                const when = isCurrent ? (a.isToday ? 'Hoje' : 'Esse mês') : `Em ${MONTHS_PT[annivMonth-1].toLowerCase()}`;
                return (
                  <li key={c.id} className="flex items-center gap-3 px-5 py-2.5 hover:bg-gray-50/60 cursor-pointer"
                    onClick={()=>setViewId(c.id)}>
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-semibold text-white flex-shrink-0"
                      style={{background:avc(c.id)}}>{ini(c.name)}</div>
                    <p className="text-sm text-gray-700 flex-1 min-w-0">
                      {when} <span className="font-semibold text-gray-900">{c.name}</span> {verb}{' '}
                      <span className="font-semibold text-amber-700">{a.yearsCompleting} ano{a.yearsCompleting>1?'s':''}</span> na {companyName}
                    </p>
                    <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full tabular-nums ${a.isToday && isCurrent ? 'bg-amber-500 text-white' : 'bg-gray-100 text-gray-600'}`}>
                      {String(a.day).padStart(2,'0')}/{String(a.month).padStart(2,'0')}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {saved && <Alert variant="ok">Colaborador salvo com sucesso!</Alert>}

      {/* Form */}
      {showForm && (
        <Card title={editId?'Editar colaborador':'Novo colaborador'} subtitle="Preencha os campos — os marcados com * são obrigatórios">
          <form onSubmit={handleSubmit} className="space-y-0">
            {error && <Alert variant="danger">{error}</Alert>}

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-3">

              {/* ── IDENTIFICAÇÃO ── */}
              <SecTitle>Identificação</SecTitle>

              <div className="sm:col-span-2">
                <label className={lbl}>Nome completo *</label>
                <input required className={inp} value={form.name}
                  onChange={e=>F('name',e.target.value)} placeholder="Ex: Beatriz Roisin Rodrigues"/>
              </div>
              <div>
                <label className={lbl}>Cargo / função *</label>
                <input required className={inp} value={form.position}
                  onChange={e=>F('position',e.target.value)} placeholder="Ex: Performance Manager"/>
              </div>
              <div>
                <label className={lbl}>CPF</label>
                <input className={inp} value={form.document}
                  onChange={e=>F('document',e.target.value)} placeholder="000.000.000-00"/>
              </div>
              <div>
                <label className={lbl}>RG</label>
                <input className={inp} value={(form as any).rg || ''}
                  onChange={e=>F('rg',e.target.value)} placeholder="00.000.000-0"/>
              </div>
              <div>
                <label className={lbl}>E-mail</label>
                <input type="email" className={inp} value={form.email}
                  onChange={e=>F('email',e.target.value)} placeholder="nome@empresa.com"/>
              </div>
              <div>
                <label className={lbl}>Telefone / WhatsApp</label>
                <input className={inp} value={form.phone}
                  onChange={e=>F('phone',e.target.value)} placeholder="(11) 99999-9999"/>
              </div>
              <div>
                <label className={lbl}>Razão Social (PJ)</label>
                <input className={inp} value={(form as any).razaoSocial || ''}
                  onChange={e=>F('razaoSocial',e.target.value)} placeholder="Nome da empresa PJ"/>
              </div>
              <div>
                <label className={lbl}>CNPJ (PJ)</label>
                <input className={inp} value={(form as any).cnpj || ''}
                  onChange={e=>F('cnpj',e.target.value)} placeholder="00.000.000/0001-00"/>
              </div>

              {/* ── CONTRATO ── */}
              <SecTitle>Contrato e remuneração</SecTitle>

              <div>
                <label className={lbl}>Tipo de vínculo *</label>
                <select className={inp} value={form.type} onChange={e=>F('type',e.target.value)}>
                  <option value="PJ">PJ — Pessoa Jurídica</option>
                  <option value="CLT">CLT — incluir todos os encargos</option>
                </select>
              </div>
              <div>
                <label className={lbl}>
                  {form.type==='CLT' ? 'Salário + encargos totais (R$) *' : 'Honorário mensal (R$) *'}
                </label>
                <input required type="number" min="0" step="100" className={inp}
                  value={form.salary} onChange={e=>F('salary',e.target.value)} placeholder="6000"/>
                {form.salary && form.hoursPerMonth && (
                  <p className="text-[10px] text-gray-400 mt-1">
                    Custo/hora: {BRL(parseFloat(form.salary)/parseInt(form.hoursPerMonth))}
                  </p>
                )}
              </div>
              <div>
                <label className={lbl}>Horas disponíveis/mês</label>
                <input type="number" min="1" max="300" className={inp}
                  value={form.hoursPerMonth} onChange={e=>F('hoursPerMonth',e.target.value)}/>
                <p className="text-[10px] text-gray-400 mt-1">Padrão: 160h</p>
              </div>
              <div>
                <label className={lbl}>Data de entrada</label>
                <input type="date" className={inp} value={form.startDate}
                  onChange={e=>F('startDate',e.target.value)}/>
              </div>
              <div>
                <label className={lbl}>Data de saída (se encerrado)</label>
                <input type="date" className={inp} value={form.endDate}
                  onChange={e=>F('endDate',e.target.value)}/>
                <p className="text-[10px] text-gray-400 mt-1">Deixe em branco se ainda ativo</p>
              </div>

              {/* ── PAGAMENTO ── */}
              <SecTitle>Dados de pagamento</SecTitle>

              <div>
                <label className={lbl}>Método de pagamento</label>
                <select className={inp} value={form.paymentMethod} onChange={e=>F('paymentMethod',e.target.value)}>
                  <option value="PIX">PIX</option>
                  <option value="TED">TED</option>
                  <option value="BOLETO">Boleto</option>
                  <option value="DINHEIRO">Dinheiro</option>
                </select>
              </div>
              <div>
                <label className={lbl}>Dia de pagamento</label>
                <input type="number" min="1" max="31" className={inp}
                  value={form.paymentDay} onChange={e=>F('paymentDay',e.target.value)}
                  placeholder="5"/>
                <p className="text-[10px] text-gray-400 mt-1">Dia do mês para efetuar o pagamento</p>
              </div>
              {(form.paymentMethod==='PIX'||form.paymentMethod==='') && (
                <div>
                  <label className={lbl}>Chave PIX</label>
                  <input className={inp} value={form.pixKey}
                    onChange={e=>F('pixKey',e.target.value)} placeholder="CPF, e-mail, telefone ou aleatória"/>
                </div>
              )}
              {(form.paymentMethod==='TED'||form.paymentMethod==='BOLETO') && (
                <>
                  <div>
                    <label className={lbl}>Banco</label>
                    <input className={inp} value={form.bankName}
                      onChange={e=>F('bankName',e.target.value)} placeholder="Ex: Itaú, Bradesco, Nubank"/>
                  </div>
                  <div>
                    <label className={lbl}>Agência</label>
                    <input className={inp} value={form.bankAgency}
                      onChange={e=>F('bankAgency',e.target.value)} placeholder="0000"/>
                  </div>
                  <div>
                    <label className={lbl}>Número da conta</label>
                    <input className={inp} value={form.bankAccount}
                      onChange={e=>F('bankAccount',e.target.value)} placeholder="00000-0"/>
                  </div>
                  <div>
                    <label className={lbl}>Tipo de conta</label>
                    <select className={inp} value={form.bankAccountType} onChange={e=>F('bankAccountType',e.target.value)}>
                      <option value="CORRENTE">Conta Corrente</option>
                      <option value="POUPANCA">Conta Poupança</option>
                      <option value="PAGAMENTO">Conta de Pagamento</option>
                    </select>
                  </div>
                </>
              )}

              {/* ── PESSOAL ── */}
              <SecTitle>Informações pessoais</SecTitle>

              <div>
                <label className={lbl}>Data de nascimento</label>
                <input type="date" className={inp} value={form.birthDate}
                  onChange={e=>F('birthDate',e.target.value)}/>
              </div>
              <div>
                <label className={lbl}>Estado civil</label>
                <select className={inp} value={(form as any).estadoCivil || ''}
                  onChange={e=>F('estadoCivil',e.target.value)}>
                  <option value="">Selecione...</option>
                  <option>Solteiro(a)</option>
                  <option>Casado(a)</option>
                  <option>Divorciado(a)</option>
                  <option>Viúvo(a)</option>
                  <option>União estável</option>
                </select>
              </div>
              <div>
                <label className={lbl}>Instagram</label>
                <input className={inp} value={(form as any).instagram || ''}
                  onChange={e=>F('instagram',e.target.value)} placeholder="@seuinstagram"/>
              </div>
              <div>
                <label className={lbl}>Nível de experiência</label>
                <select className={inp} value={(form as any).nivelExperiencia || ''}
                  onChange={e=>F('nivelExperiencia',e.target.value)}>
                  <option value="">Selecione...</option>
                  <option>Júnior</option>
                  <option>Pleno</option>
                  <option>Sênior</option>
                  <option>Especialista</option>
                  <option>Gestor</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className={lbl}>Endereço completo</label>
                <input className={inp} value={form.address}
                  onChange={e=>F('address',e.target.value)}
                  placeholder="Rua, número, complemento, bairro, cidade, UF"/>
              </div>
              <div>
                <label className={lbl}>Contato de emergência</label>
                <input className={inp} value={form.emergencyContact}
                  onChange={e=>F('emergencyContact',e.target.value)} placeholder="Nome do contato"/>
              </div>
              <div>
                <label className={lbl}>Telefone de emergência</label>
                <input className={inp} value={form.emergencyPhone}
                  onChange={e=>F('emergencyPhone',e.target.value)} placeholder="(11) 99999-9999"/>
              </div>

              {/* ── OBSERVAÇÕES ── */}
              <SecTitle>Observações internas</SecTitle>

              <div className="sm:col-span-3">
                <textarea className={`${inp} resize-none`} rows={2}
                  value={form.notes} onChange={e=>F('notes',e.target.value)}
                  placeholder="Especialidades, ferramentas, contexto, observações gerais..."/>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-5 border-t border-gray-100 mt-5">
              <button type="submit" disabled={saving}
                className="px-5 py-2.5 bg-[#1A6B4A] text-white text-sm font-medium rounded-lg hover:bg-green-800 disabled:opacity-60 transition-colors">
                {saving ? 'Salvando...' : editId ? 'Atualizar colaborador' : 'Cadastrar colaborador'}
              </button>
              <button type="button"
                onClick={()=>{setShowForm(false);setEditId(null);setError('');}}
                className="px-5 py-2.5 text-gray-600 border border-gray-200 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors">
                Cancelar
              </button>
            </div>
          </form>
        </Card>
      )}

      {/* Filters */}
      <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden">
        <div className="flex items-center gap-3 px-5 py-3 border-b border-gray-100 flex-wrap">
          <input
            className="px-3 py-1.5 border border-gray-200 rounded-lg text-xs text-gray-700 focus:outline-none focus:border-[#1A6B4A] w-52"
            placeholder="Buscar por nome ou cargo..."
            value={search} onChange={e=>setSearch(e.target.value)}/>
          <div className="flex gap-1 bg-gray-50 rounded-lg p-1 border border-gray-100">
            {[['','Todos'],['PJ','PJ'],['CLT','CLT']].map(([v,l])=>(
              <button key={v} onClick={()=>setTypeF(v)}
                className={`px-3 py-1 rounded-md text-[11px] transition-all ${typeF===v?'bg-white text-gray-800 font-medium shadow-sm':'text-gray-500'}`}>
                {l}
              </button>
            ))}
          </div>
          <div className="flex gap-1 bg-gray-50 rounded-lg p-1 border border-gray-100">
            {[['active','Ativos'],['inactive','Inativos'],['','Todos']].map(([v,l])=>(
              <button key={v} onClick={()=>setActiveF(v)}
                className={`px-3 py-1 rounded-md text-[11px] transition-all ${activeF===v?'bg-white text-gray-800 font-medium shadow-sm':'text-gray-500'}`}>
                {l}
              </button>
            ))}
          </div>
          <select value={monthF} onChange={e=>setMonthF(e.target.value)}
            className={`px-2.5 py-1.5 border rounded-lg text-xs focus:outline-none focus:border-[#1A6B4A] bg-white ${monthF?'border-[#1A6B4A] text-[#1A6B4A] font-medium':'border-gray-200 text-gray-600'}`}
            title="Mês de entrada (aniversário de empresa)">
            <option value="">Mês de entrada: todos</option>
            {MONTHS_PT.map((m,i)=><option key={m} value={i+1}>Entrou em {m}</option>)}
          </select>
          <select value={yearsF} onChange={e=>setYearsF(e.target.value)}
            className={`px-2.5 py-1.5 border rounded-lg text-xs focus:outline-none focus:border-[#1A6B4A] bg-white ${yearsF?'border-[#1A6B4A] text-[#1A6B4A] font-medium':'border-gray-200 text-gray-600'}`}
            title="Tempo de casa (anos completos)">
            {yearOptions.map(([v,l])=><option key={v} value={v}>{v===''?'Tempo de casa: qualquer':l}</option>)}
          </select>
          {(monthF||yearsF) && (
            <button onClick={()=>{setMonthF('');setYearsF('');}} className="text-[11px] text-gray-400 hover:text-gray-600 underline">
              limpar
            </button>
          )}
          <span className="ml-auto text-xs text-gray-400">{filtered.length} resultado{filtered.length!==1?'s':''}</span>
        </div>

        {loading ? (
          <div className="py-10 text-center text-sm text-gray-400">Carregando...</div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center">
            <div className="text-3xl mb-3">👥</div>
            <p className="text-sm font-medium text-gray-600">
              {colabs.length===0 ? 'Nenhum colaborador cadastrado' : 'Nenhum resultado para o filtro aplicado'}
            </p>
            {colabs.length===0 && (
              <p className="text-xs text-gray-400 mt-1 mb-4">Cadastre a equipe para calcular alocações e custos reais por projeto</p>
            )}
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {filtered.map(c=>{
              const occColor = c.occupancyPct>95?'text-red-600':c.occupancyPct>75?'text-amber-600':'text-green-700';
              const barColor = c.occupancyPct>95?'bg-red-500':c.occupancyPct>75?'bg-amber-500':'bg-[#1A6B4A]';
              return (
                <div key={c.id}
                  className={`flex items-start gap-4 px-5 py-4 hover:bg-gray-50/60 transition-colors cursor-pointer ${!c.isActive?'opacity-55':''}`}
                  onClick={()=>setViewId(c.id)}>
                  {/* Avatar */}
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-semibold text-white flex-shrink-0"
                    style={{background:avc(c.id)}}>
                    {ini(c.name)}
                  </div>
                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-gray-900">{c.name}</span>
                      <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${TYPE_COLOR[c.type]||'bg-gray-100 text-gray-600'}`}>{c.type}</span>
                      {!c.isActive && <span className="text-[10px] bg-red-50 text-red-500 px-1.5 py-0.5 rounded">Inativo</span>}
                      {(() => {
                        const t = getTenure(c.startDate, c.endDate);
                        if (!t) return null;
                        const anniv = c.isActive && getAnniversaryInMonth(c.startDate, currentMonth);
                        return (
                          <span title={`Tempo de casa: ${t.label}`}
                            className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${anniv?'bg-amber-50 text-amber-700':'bg-emerald-50 text-emerald-700'}`}>
                            {anniv ? `🎉 ${anniv.yearsCompleting} ano${anniv.yearsCompleting>1?'s':''} este mês` : `⏱ ${t.label}`}
                          </span>
                        );
                      })()}
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">{c.position}</p>
                    {(c as any).email && <p className="text-[10.5px] text-gray-400 mt-0.5">{(c as any).email}</p>}
                    {c.allocations.length>0 && (
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {c.allocations.slice(0,3).map(a=>(
                          <span key={a.id} className="text-[10px] bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded-full">
                            {a.client.name.slice(0,14)}
                          </span>
                        ))}
                        {c.allocations.length>3&&<span className="text-[10px] text-gray-400">+{c.allocations.length-3}</span>}
                      </div>
                    )}
                  </div>
                  {/* Numbers */}
                  <div className="hidden sm:flex items-center gap-5 flex-shrink-0">
                    <div className="text-right">
                      <div className="text-[10px] text-gray-400 uppercase tracking-wide">Salário</div>
                      <div className="text-sm font-semibold text-gray-800 tabular-nums">{BRL(c.salary)}</div>
                      <div className="text-[10px] text-gray-400">{BRL(c.costPerHour)}/h</div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] text-gray-400 uppercase tracking-wide">Custo aloc.</div>
                      <div className="text-sm font-semibold text-red-600 tabular-nums">{BRL(c.totalAllocatedCost)}</div>
                      <div className="text-[10px] text-gray-400">{c.allocatedHours.toFixed(0)}h/{c.hoursPerMonth}h</div>
                    </div>
                    <div className="w-28">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] text-gray-400 uppercase tracking-wide">Ocupação</span>
                        <span className={`text-[11px] font-semibold tabular-nums ${occColor}`}>{c.occupancyPct.toFixed(0)}%</span>
                      </div>
                      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full transition-all ${barColor}`}
                          style={{width:`${Math.min(100,c.occupancyPct).toFixed(0)}%`}}/>
                      </div>
                    </div>
                  </div>
                  {/* Actions — stop propagation so row click doesn't interfere */}
                  <div className="flex flex-col gap-1.5 flex-shrink-0" onClick={e=>e.stopPropagation()}>
                    <button onClick={()=>openEdit(c)}
                      className="px-3 py-1 text-[11px] font-medium text-[#1A6B4A] border border-[#1A6B4A] rounded-lg hover:bg-[#E8F5EF] transition-colors">
                      Editar
                    </button>
                    <button onClick={()=>toggleActive(c.id,c.isActive)}
                      className={`px-3 py-1 text-[11px] font-medium border rounded-lg transition-colors ${c.isActive?'text-amber-600 border-amber-200 hover:bg-amber-50':'text-green-600 border-green-200 hover:bg-green-50'}`}>
                      {c.isActive ? 'Desativar' : 'Ativar'}
                    </button>
                    <button onClick={()=>deleteColab(c.id,c.name)}
                      className="px-3 py-1 text-[11px] font-medium text-red-500 border border-red-100 rounded-lg hover:bg-red-50 transition-colors">
                      Remover
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
