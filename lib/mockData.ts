// Sample data for the clickable mockup. Nothing here is real or sourced.
// The real criteria, factors and calculations come later (see ARCHITECTURE.md).

export type PillarKey = 'passive' | 'energy' | 'water' | 'materials';

export interface MockCriterion {
  id: string;
  title: string;
  description: string;
  options: [label: string, points: number][];
  /** Index of the sample answer, or null for "not answered". */
  sample: number | null;
}

export interface MockPillar {
  key: PillarKey;
  step: number;
  name: string;
  short: string;
  intro: string;
  criteria: MockCriterion[];
}

const yesNo: [string, number][] = [['No', 0], ['Yes', 2]];

export const pillarOrder: PillarKey[] = ['passive', 'energy', 'water', 'materials'];

export const pillars: Record<PillarKey, MockPillar> = {
  passive: {
    key: 'passive', step: 2, name: 'Passive architecture', short: 'Passive',
    intro: 'Design choices that keep homes cool and bright without using energy.',
    criteria: [
      { id: 'PA-01', title: 'Building orientation', description: 'Main facades face north and south to cut solar heat gain.', options: [['Not considered', 0], ['Partly', 1], ['Fully', 2]], sample: 2 },
      { id: 'PA-02', title: 'Natural cross-ventilation', description: 'Units have openable windows on opposite sides.', options: [['None', 0], ['Some units', 1], ['All units', 2]], sample: 2 },
      { id: 'PA-03', title: 'External shading', description: 'Overhangs, fins or balconies shade east and west windows.', options: [['None', 0], ['Partial', 1], ['Full', 2]], sample: 1 },
      { id: 'PA-04', title: 'Roof insulation', description: 'An insulated roof reduces heat gain to top-floor units.', options: yesNo, sample: null },
      { id: 'PA-05', title: 'Daylighting', description: 'Living rooms and bedrooms get usable daylight.', options: [['Limited', 0], ['Most rooms', 1], ['All rooms', 2]], sample: 2 },
    ],
  },
  energy: {
    key: 'energy', step: 3, name: 'Energy efficiency', short: 'Energy',
    intro: 'Equipment and systems that lower household and common-area electricity use.',
    criteria: [
      { id: 'EE-01', title: 'Efficient lighting', description: 'LED lighting in units and common areas.', options: [['None', 0], ['Common areas only', 1], ['Units and common areas', 2]], sample: 2 },
      { id: 'EE-02', title: 'Efficient fans and air-conditioning', description: 'Energy-rated appliances supplied or specified.', options: [['Not specified', 0], ['3-star', 1], ['4 to 5-star', 2]], sample: 1 },
      { id: 'EE-03', title: 'Common-area lighting controls', description: 'Motion sensors or timers in corridors and car parks.', options: yesNo, sample: 1 },
      { id: 'EE-04', title: 'Solar PV', description: 'Rooftop PV installed, or roof designed to be PV-ready.', options: [['None', 0], ['PV-ready', 1], ['Installed', 2]], sample: 1 },
      { id: 'EE-05', title: 'Envelope heat gain (OTTV)', description: 'Overall thermal transfer value of the building envelope.', options: [['Not calculated', 0], ['Meets target', 1], ['Beats target', 2]], sample: null },
    ],
  },
  water: {
    key: 'water', step: 4, name: 'Water efficiency', short: 'Water',
    intro: 'Fittings and systems that cut household water use and bills.',
    criteria: [
      { id: 'WE-01', title: 'Water-efficient fittings', description: 'Low-flow taps and showers, dual-flush toilets.', options: [['None', 0], ['Some', 1], ['All', 2]], sample: 1 },
      { id: 'WE-02', title: 'Rainwater harvesting', description: 'Collected rainwater used for landscaping or washing.', options: yesNo, sample: null },
      { id: 'WE-03', title: 'Water sub-metering', description: 'Separate meters for common-area water use.', options: yesNo, sample: 1 },
      { id: 'WE-04', title: 'Efficient irrigation', description: 'Drip irrigation or drought-tolerant planting.', options: [['No', 0], ['Partial', 1], ['Yes', 2]], sample: 0 },
    ],
  },
  materials: {
    key: 'materials', step: 5, name: 'Sustainable materials', short: 'Materials',
    intro: 'Lower-impact materials and construction methods.',
    criteria: [
      { id: 'SM-01', title: 'Industrialised Building System (IBS)', description: 'Share of the structure built with IBS components.', options: [['Below 50%', 0], ['50 to 70%', 1], ['Above 70%', 2]], sample: 1 },
      { id: 'SM-02', title: 'Recycled or regional materials', description: 'Materials with recycled content or sourced locally.', options: [['None', 0], ['Some', 1], ['Significant', 2]], sample: null },
      { id: 'SM-03', title: 'Low-VOC paints and adhesives', description: 'Finishes with low volatile organic compounds.', options: yesNo, sample: 1 },
      { id: 'SM-04', title: 'Eco-labelled products', description: 'Certified green-labelled products used.', options: [['None', 0], ['Some', 1], ['Several', 2]], sample: 1 },
      { id: 'SM-05', title: 'Construction waste management', description: 'A site waste plan with sorting and recycling.', options: yesNo, sample: 1 },
    ],
  },
};

export const sampleProject = {
  name: 'Sample: Residensi Block A',
  agency: 'PR1MA',
  state: 'Selangor',
  units: 480,
  unitType: 'Apartment / flat, 85 m²',
  stage: 'Design',
};

export const drafts = [
  { name: 'Sample: Residensi Block A', agency: 'PR1MA', units: 480, pct: 50, progress: '2 of 4 pillars', edited: '1 Dec 2026', action: 'Continue', href: '/assess/water' },
  { name: 'Sample: Taman Harmoni Phase 2', agency: 'SPNB', units: 220, pct: 100, progress: 'Complete', edited: '28 Nov 2026', action: 'View results', href: '/results' },
  { name: 'Sample: Pangsapuri Seri Mutiara', agency: 'KPKT GLC', units: 640, pct: 0, progress: 'Not started', edited: '25 Nov 2026', action: 'Continue', href: '/assess/project' },
];

export const pillarResults = [
  { key: 'passive', name: 'Passive architecture', answered: '4 of 5 answered', points: '7 of 10 pts', pct: 70 },
  { key: 'energy', name: 'Energy efficiency', answered: '4 of 5 answered', points: '6 of 10 pts', pct: 60 },
  { key: 'water', name: 'Water efficiency', answered: '3 of 4 answered', points: '3 of 8 pts', pct: 38 },
  { key: 'materials', name: 'Sustainable materials', answered: '4 of 5 answered', points: '6 of 10 pts', pct: 60 },
];

export const gains = [
  { id: 'WE-02', title: 'Rainwater harvesting', pillar: 'Water', now: 'Not answered', gain: '+6.3 pts' },
  { id: 'WE-04', title: 'Efficient irrigation', pillar: 'Water', now: '0 of 2', gain: '+6.3 pts' },
  { id: 'PA-04', title: 'Roof insulation', pillar: 'Passive', now: 'Not answered', gain: '+5.0 pts' },
  { id: 'EE-05', title: 'Envelope heat gain (OTTV)', pillar: 'Energy', now: 'Not answered', gain: '+5.0 pts' },
  { id: 'SM-02', title: 'Recycled or regional materials', pillar: 'Materials', now: 'Not answered', gain: '+5.0 pts' },
  { id: 'EE-02', title: 'Efficient fans and air-conditioning', pillar: 'Energy', now: '1 of 2', gain: '+2.5 pts' },
];

export const impactHousehold = [
  { label: 'Electricity saved', central: '500', unit: 'kWh per year', range: '380 to 620 kWh' },
  { label: 'Bill savings', central: 'RM 115', unit: 'per year', range: 'RM 85 to RM 150' },
  { label: 'Utility cost reduction', central: '12%', unit: 'of a typical yearly bill', range: '9% to 15%' },
  { label: 'Carbon avoided', central: '0.39 t', unit: 'CO₂e per year', range: '0.29 to 0.48 t' },
  { label: 'Water saved', central: '24 m³', unit: 'per year', range: '18 to 30 m³' },
];

export const impactProject = [
  { label: 'Electricity saved', central: '240 MWh', unit: 'per year, 480 units', range: '182 to 298 MWh' },
  { label: 'Bill savings', central: 'RM 55,200', unit: 'per year, all households', range: 'RM 40,800 to RM 72,000' },
  { label: 'Utility cost reduction', central: '12%', unit: 'of a typical yearly bill', range: '9% to 15%' },
  { label: 'Carbon avoided', central: '187 t', unit: 'CO₂e per year', range: '140 to 229 t' },
  { label: 'Water saved', central: '11,520 m³', unit: 'per year', range: '8,640 to 14,400 m³' },
];

export const impactFactors = [
  { name: 'Baseline electricity use', value: '[kWh per year, apartment] – to source', source: '[Survey or utility data]' },
  { name: 'Electricity tariff', value: 'TNB domestic block tariff', source: '[Tariff schedule, effective date TBC]' },
  { name: 'Grid emission factor', value: '[kgCO₂e per kWh, Peninsular] – to source', source: '[Energy Commission (ST)]' },
  { name: 'Water tariff', value: '[RM per m³, Selangor] – to source', source: '[State water operator]' },
  { name: 'Saving per measure', value: 'Factor table v2026.1 (draft)', source: 'GACC factor register' },
];

export const factorRegister = [
  { name: 'Baseline electricity use', value: '[kWh per year, by unit type]', source: '[Survey or utility data]', status: 'To source' },
  { name: 'Electricity tariff', value: 'TNB domestic block tariff', source: '[Tariff schedule]', status: 'To confirm' },
  { name: 'Grid emission factor', value: '[kgCO₂e per kWh, by grid]', source: '[Energy Commission (ST)]', status: 'To source' },
  { name: 'Baseline water use', value: '[m³ per year, by household size]', source: '[Water operator data]', status: 'To source' },
  { name: 'Water tariff', value: '[RM per m³, by state]', source: '[State water operators]', status: 'To source' },
  { name: 'Saving % per measure', value: 'Factor table', source: '[GBI / GreenRE guidance, studies]', status: 'Draft' },
];

export interface PipelineProject {
  name: string;
  agency: 'KPKT GLC' | 'PR1MA' | 'SPNB';
  state: string;
  units: number;
  score: number;
  stage: 'Planning' | 'Design' | 'Tender' | 'Construction';
}

export const pipelineProjects: PipelineProject[] = [
  { name: 'Residensi Mock A', agency: 'PR1MA', state: 'Selangor', units: 480, score: 57, stage: 'Design' },
  { name: 'Taman Mock B Phase 2', agency: 'SPNB', state: 'Perak', units: 220, score: 72, stage: 'Tender' },
  { name: 'Pangsapuri Mock C', agency: 'KPKT GLC', state: 'Johor', units: 640, score: 34, stage: 'Planning' },
  { name: 'Residensi Mock D', agency: 'PR1MA', state: 'Pulau Pinang', units: 350, score: 81, stage: 'Construction' },
  { name: 'Taman Mock E', agency: 'SPNB', state: 'Kedah', units: 160, score: 63, stage: 'Design' },
  { name: 'Pangsapuri Mock F', agency: 'KPKT GLC', state: 'Sabah', units: 520, score: 45, stage: 'Planning' },
  { name: 'Residensi Mock G', agency: 'PR1MA', state: 'W.P. Kuala Lumpur', units: 900, score: 68, stage: 'Tender' },
  { name: 'Taman Mock H', agency: 'SPNB', state: 'Pahang', units: 140, score: 52, stage: 'Design' },
];

export function bandFor(score: number): { label: string; className: string } {
  if (score >= 80) return { label: 'Strong', className: 'pill pill-strong' };
  if (score >= 60) return { label: 'Good', className: 'pill pill-green' };
  if (score >= 40) return { label: 'Emerging', className: 'pill pill-amber' };
  return { label: 'Not ready', className: 'pill pill-red' };
}

export const malaysianStates = [
  'Johor', 'Kedah', 'Kelantan', 'Melaka', 'Negeri Sembilan', 'Pahang', 'Perak', 'Perlis', 'Pulau Pinang',
  'Sabah', 'Sarawak', 'Selangor', 'Terengganu', 'W.P. Kuala Lumpur', 'W.P. Labuan', 'W.P. Putrajaya',
];
