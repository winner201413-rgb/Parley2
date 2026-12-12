export type Sport = 'soccer' | 'basketball' | 'hockey' | 'baseball';
export type SportFilter = 'all' | Sport;
export type ConfidenceLevel = 'alto' | 'medio' | 'bajo';
export type TicketType = 'conservador' | 'balanceado' | 'valor';

export interface DiagnosticSource {
  id: string;
  name: string;
  url: string;
  status: 'activo' | 'manual' | 'esperando_clave';
  description: string;
}

export interface MatchInput {
  id: string;
  sport: Sport;
  league: string;
  homeTeam: string;
  awayTeam: string;
  kickoffIso: string;
  dateKey: string;
  odds: { home: number; draw?: number; away: number };
  headlineOdds: { label: string; odds: number }[];
  stats: {
    homeForm: string;
    awayForm: string;
    homeGoalsFor?: number;
    homeGoalsAgainst?: number;
    awayGoalsFor?: number;
    awayGoalsAgainst?: number;
    xgHome?: number;
    xgAway?: number;
    note?: string;
  };
}

export interface Analysis {
  id: string;
  sport: Sport;
  league: string;
  homeTeam: string;
  awayTeam: string;
  kickoffIso: string;
  dateKey: string;
  market: string;
  odds: number;
  houseProbability: number;
  estimatedProbability: number;
  ev: number;
  confidence: ConfidenceLevel;
  reasons: string[];
  sourceTags: string[];
}

export interface ParleyLeg extends Analysis {
  addedAt: number;
}

export interface SavedParley {
  id: string;
  title: string;
  ticket_type: string;
  legs: ParleyLeg[];
  total_odds: number;
  combined_probability: number;
  combined_ev: number;
  stake_percent: number;
  risk_level: string;
  created_at: string;
}

export interface FilterSettings {
  minOdds: number;
  maxOdds: number;
  minConfidence: ConfidenceLevel;
  ticketType: TicketType;
}
