import { useEffect, useMemo, useState } from 'react';
import { Activity, Bot, Zap } from 'lucide-react';
import type { Analysis, FilterSettings, MatchInput, ParleyLeg, SavedParley, SportFilter } from '@/types';
import { loadMatches, isDemoMode } from '@/lib/sportsApi';
import { analyzeMatches } from '@/lib/sportsApi';
import { applyFilters } from '@/lib/analytics';
import { fetchParleys, deleteParley } from '@/lib/db';
import { todayKey } from '@/lib/dateUtils';
import { buildDemoMatches } from '@/lib/demoData';
import FilterBar from '@/components/FilterBar';
import DatePickerBar from '@/components/DatePickerBar';
import DiagnosticSources from '@/components/DiagnosticSources';
import QuickDiagnosticModal from '@/components/QuickDiagnosticModal';
import MatchCardList from '@/components/MatchCard';
import ParleyBuilder from '@/components/ParleyBuilder';

export default function App() {
  const [sport, setSport] = useState<SportFilter>('all');
  const [dateKey, setDateKey] = useState(todayKey());
  const [settings, setSettings] = useState<FilterSettings>({
    minOdds: 1,
    maxOdds: 100,
    minConfidence: 'bajo',
    ticketType: 'balanceado',
  });
  const [matches, setMatches] = useState<MatchInput[]>([]);
  const [source, setSource] = useState<'live' | 'demo'>('demo');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<ParleyLeg[]>([]);
  const [history, setHistory] = useState<SavedParley[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [dbError, setDbError] = useState(false);

  const analyses = useMemo(() => analyzeMatches(matches), [matches]);
  const filtered = useMemo(() => applyFilters(analyses, settings), [analyses, settings]);

  // Conteo de partidos por día para los contadores de las pestañas de fecha.
  const dayCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    const increment = (key: string, n: number) => {
      counts[key] = (counts[key] ?? 0) + n;
    };
    // En demo el dataset completo es estático; en live solo contamos lo cargado.
    const all = source === 'demo' ? buildDemoMatches() : matches;
    for (const m of all) increment(m.dateKey, 1);
    return counts;
  }, [matches, source]);

  const loadData = async (key: string) => {
    setLoading(true);
    const { matches: m, source: s } = await loadMatches(key);
    setMatches(m);
    setSource(s);
    setLoading(false);
  };

  const loadHistory = async () => {
    try {
      const h = await fetchParleys();
      setHistory(h);
      setDbError(false);
    } catch {
      setDbError(true);
    }
  };

  useEffect(() => {
    loadData(dateKey);
    loadHistory();
  }, [dateKey]);

  const toggleLeg = (a: Analysis) => {
    setSelected((prev) =>
      prev.some((l) => l.id === a.id) ? prev.filter((l) => l.id !== a.id) : [...prev, { ...a, addedAt: Date.now() }],
    );
  };

  const generateOptimal = (picks: Analysis[]) => {
    setSelected(picks.map((p) => ({ ...p, addedAt: Date.now() })));
  };

  const addManualMatches = (manual: MatchInput[]) => {
    setMatches((prev) => [...manual, ...prev]);
  };

  const handleDeleteHistory = async (id: string) => {
    try {
      await deleteParley(id);
      setHistory((prev) => prev.filter((h) => h.id !== id));
    } catch {
      setDbError(true);
    }
  };

  return (
    <div className="min-h-screen bg-field-950">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/4 h-96 w-96 rounded-full bg-turf/5 blur-3xl" />
        <div className="absolute top-1/3 -right-20 h-80 w-80 rounded-full bg-sky-edge/5 blur-3xl" />
      </div>

      <header className="sticky top-0 z-40 border-b border-line bg-field-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-turf shadow-glow">
              <Zap className="h-5 w-5 text-field-950" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold leading-tight text-white">ParleyEdge <span className="text-turf-bright">AI</span></h1>
              <p className="text-[11px] leading-tight text-slate-500">Detector de logros seguros y valor +EV para parleys</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="stat-chip hidden text-slate-400 sm:block">
              <Activity className="mr-1 inline h-3 w-3 text-turf" />
              {isDemoMode ? 'Modo Demo' : 'APIs conectadas'}
            </span>
            <span className="stat-chip text-slate-400">{filtered.length} logros válidos</span>
          </div>
        </div>
      </header>

      <main className="relative mx-auto max-w-7xl px-4 py-6">
        <div className="mb-4 space-y-3">
          <DatePickerBar
            selected={dateKey}
            onChange={setDateKey}
            counts={dayCounts}
          />
          <FilterBar
            sport={sport}
            onSport={setSport}
            settings={settings}
            onSettings={setSettings}
            isDemo={source === 'demo'}
            loading={loading}
            onReload={() => loadData(dateKey)}
          />
        </div>

        {dbError && (
          <p className="mb-4 rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-xs text-amber-300">
            No hay conexión con el historial guardado. Los parleys no se guardarán hasta recuperar la conexión.
          </p>
        )}

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
          <div className="lg:col-span-1 order-2 lg:order-1">
            <DiagnosticSources onOpenQuickEntry={() => setModalOpen(true)} />
          </div>
          <div className="lg:col-span-2 order-1 lg:order-2">
            {loading ? (
              <div className="panel flex h-64 flex-col items-center justify-center gap-3 overflow-hidden">
                <Bot className="h-8 w-8 text-turf" />
                <p className="font-mono text-xs text-slate-400">Cruzando estadísticas y cuotas…</p>
                <div className="relative h-1 w-48 overflow-hidden rounded-full bg-field-700">
                  <div className="animate-scan absolute h-full w-1/3 rounded-full bg-turf" />
                </div>
              </div>
            ) : (
              <MatchCardList
                analyses={filtered}
                filter={sport}
                selectedIds={selected.map((l) => l.id)}
                onToggle={toggleLeg}
              />
            )}
          </div>
          <div className="lg:col-span-1 order-3">
            <ParleyBuilder
              legs={selected}
              onAdd={() => undefined}
              onRemove={(id) => setSelected((prev) => prev.filter((l) => l.id !== id))}
              onGenerate={generateOptimal}
              available={filtered}
              ticketType={settings.ticketType}
              history={history}
              onDeleteHistory={handleDeleteHistory}
            />
          </div>
        </div>
      </main>

      <QuickDiagnosticModal open={modalOpen} onClose={() => setModalOpen(false)} onParsed={addManualMatches} />

      <footer className="border-t border-line py-6 text-center">
        <p className="text-[11px] text-slate-600">
          ParleyEdge AI · Análisis estadístico con fines informativos. Apuesta con responsabilidad (+18).
        </p>
      </footer>
    </div>
  );
}
