// Criteria set 2026.1 (draft), issue #7. Typed config, not hard-coded logic (ADR-02).
// Criteria, options and points are the ones the mockup screens showed.
// Weights and band thresholds are drafts awaiting stakeholder sign-off (ARCHITECTURE.md Q3).
// Source refs (#28, ADR-07) are the item code and title in GBI Assessment Criteria for RNC
// v3.0 (July 2013; same codes in the RNC Reference Guide v3.1, Aug 2014) and GreenRE
// Residential Building & Landed Home v4.0 (Jan 2026). Titles and descriptions are our own
// wording: never copy the schemes' criteria text here. null = no equivalent clause.

import type { CriteriaSet, CriterionSource, SelectOption } from '@/lib/schema';

/** GBI and GreenRE side by side; null where the scheme has no equivalent clause. */
const refs = (gbi: string | null, greenRE: string | null): CriterionSource[] => [
  { scheme: 'GBI', ref: gbi },
  { scheme: 'GreenRE', ref: greenRE },
];

/** Three-step select scored 0, 1 and 2 points. */
const threeStep = (values: [string, string, string], labels: [string, string, string]): SelectOption[] =>
  values.map((value, i) => ({ value, label: labels[i], points: i }));

export const criteriaSet2026_1: CriteriaSet = {
  version: '2026.1',
  status: 'draft',
  pillars: [
    {
      id: 'passive', name: 'Passive architecture', shortName: 'Passive', weight: 0.25,
      intro: 'Design choices that keep homes cool and bright without using energy.',
    },
    {
      id: 'energy', name: 'Energy efficiency', shortName: 'Energy', weight: 0.25,
      intro: 'Equipment and systems that lower household and common-area electricity use.',
    },
    {
      id: 'water', name: 'Water efficiency', shortName: 'Water', weight: 0.25,
      intro: 'Fittings and systems that cut household water use and bills.',
    },
    {
      id: 'materials', name: 'Sustainable materials', shortName: 'Materials', weight: 0.25,
      intro: 'Lower-impact materials and construction methods.',
    },
  ],
  criteria: [
    // Passive architecture
    {
      id: 'PA-01', pillar: 'passive', title: 'Building orientation',
      description: 'Main facades face north and south to cut solar heat gain.',
      sources: refs(null, 'RES 1-2(a) Naturally Ventilated Design (building layout)'), maxPoints: 2,
      input: { kind: 'select', options: threeStep(['not-considered', 'partly', 'fully'], ['Not considered', 'Partly', 'Fully']) },
    },
    {
      id: 'PA-02', pillar: 'passive', title: 'Natural cross-ventilation',
      description: 'Units have openable windows on opposite sides.',
      sources: refs('EQ1 Minimum Indoor Air Quality Performance', 'RES 1-2 Naturally Ventilated Design and Energy Efficient Cooling System'), maxPoints: 2,
      input: { kind: 'select', options: threeStep(['none', 'some-units', 'all-units'], ['None', 'Some units', 'All units']) },
    },
    {
      id: 'PA-03', pillar: 'passive', title: 'External shading',
      description: 'Overhangs, fins or balconies shade east and west windows.',
      sources: refs('EE2 Advanced EE Performance (OTTV)', 'RES 1-1 Thermal Performance of Building Envelope (RETV)'), maxPoints: 2,
      input: { kind: 'select', options: threeStep(['none', 'partial', 'full'], ['None', 'Partial', 'Full']) },
    },
    {
      id: 'PA-04', pillar: 'passive', title: 'Roof insulation',
      description: 'An insulated roof reduces heat gain to top-floor units.',
      sources: refs('EE1 Minimum EE Performance; EE2 Advanced EE Performance (roof U-value)', 'RES 1-1 Thermal Performance of Building Envelope (roof U-value)'), maxPoints: 2,
      input: { kind: 'boolean' },
    },
    {
      id: 'PA-05', pillar: 'passive', title: 'Daylighting',
      description: 'Living rooms and bedrooms get usable daylight.',
      sources: refs('EQ4 Daylighting', 'RES 1-3 Daylighting'), maxPoints: 2,
      input: { kind: 'select', options: threeStep(['limited', 'most-rooms', 'all-rooms'], ['Limited', 'Most rooms', 'All rooms']) },
    },

    // Energy efficiency
    {
      id: 'EE-01', pillar: 'energy', title: 'Efficient lighting',
      description: 'LED lighting in units and common areas.',
      sources: refs('EE4 External Lighting and Control', 'RES 1-4 Artificial Lighting'), maxPoints: 2,
      input: {
        kind: 'select',
        options: threeStep(['none', 'common-areas', 'units-and-common-areas'], ['None', 'Common areas only', 'Units and common areas']),
      },
    },
    {
      id: 'EE-02', pillar: 'energy', title: 'Efficient fans and air-conditioning',
      description: 'Energy-rated appliances supplied or specified.',
      sources: refs(null, 'RES 1-2(a) Energy Efficient Cooling System'), maxPoints: 2,
      input: { kind: 'select', options: threeStep(['not-specified', '3-star', '4-to-5-star'], ['Not specified', '3-star', '4 to 5-star']) },
    },
    {
      id: 'EE-03', pillar: 'energy', title: 'Common-area lighting controls',
      description: 'Motion sensors or timers in corridors and car parks.',
      sources: refs('EE4 External Lighting and Control', null), maxPoints: 2,
      input: { kind: 'boolean' },
    },
    {
      id: 'EE-04', pillar: 'energy', title: 'Solar PV',
      description: 'Rooftop PV installed, or roof designed to be PV-ready.',
      sources: refs('EE3 Renewable Energy', 'RES 1-10 Renewable Energy'), maxPoints: 2,
      input: { kind: 'select', options: threeStep(['none', 'pv-ready', 'installed'], ['None', 'PV-ready', 'Installed']) },
    },
    {
      id: 'EE-05', pillar: 'energy', title: 'Envelope heat gain (OTTV)',
      description: 'Overall thermal transfer value of the building envelope.',
      sources: refs('EE1 Minimum EE Performance; EE2 Advanced EE Performance (OTTV)', 'RES 1-1 Thermal Performance of Building Envelope (RETV)'), maxPoints: 2,
      input: {
        kind: 'select',
        options: threeStep(['not-calculated', 'meets-target', 'beats-target'], ['Not calculated', 'Meets target', 'Beats target']),
      },
    },

    // Water efficiency
    {
      id: 'WE-01', pillar: 'water', title: 'Water-efficient fittings',
      description: 'Low-flow taps and showers, dual-flush toilets.',
      sources: refs('WE4 Water Efficient Fittings', 'RES 2-1 Water Efficient Fittings'), maxPoints: 2,
      input: { kind: 'select', options: threeStep(['none', 'some', 'all'], ['None', 'Some', 'All']) },
    },
    {
      id: 'WE-02', pillar: 'water', title: 'Rainwater harvesting',
      description: 'Collected rainwater used for landscaping or washing.',
      sources: refs('WE1 Rainwater Harvesting', 'RES 2-3(a) Irrigation System and Landscaping (rainwater harvesting)'), maxPoints: 2,
      input: { kind: 'boolean' },
    },
    {
      id: 'WE-03', pillar: 'water', title: 'Water sub-metering',
      description: 'Separate meters for common-area water use.',
      sources: refs(null, 'RES 2-2 Water Usage Monitoring'), maxPoints: 2,
      input: { kind: 'boolean' },
    },
    {
      id: 'WE-04', pillar: 'water', title: 'Efficient irrigation',
      description: 'Drip irrigation or drought-tolerant planting.',
      sources: refs('WE3 Water Efficient Irrigation and Landscaping', 'RES 2-3 Irrigation System and Landscaping'), maxPoints: 2,
      input: { kind: 'select', options: threeStep(['no', 'partial', 'yes'], ['No', 'Partial', 'Yes']) },
    },

    // Sustainable materials
    {
      id: 'SM-01', pillar: 'materials', title: 'Industrialised Building System (IBS)',
      description: 'Share of the structure built with IBS components.',
      sources: refs('SM7 IBS – Industrialised Building System', 'RES 3-4(d) Environmental Management Practice (IBS score)'), maxPoints: 2,
      input: { kind: 'select', options: threeStep(['below-50', '50-to-70', 'above-70'], ['Below 50%', '50 to 70%', 'Above 70%']) },
    },
    {
      id: 'SM-02', pillar: 'materials', title: 'Recycled or regional materials',
      description: 'Materials with recycled content or sourced locally.',
      sources: refs('MR2 Recycled Content Materials; MR3 Regional Materials', 'RES 3-2(c) Sustainable Products (recycled content)'), maxPoints: 2,
      input: { kind: 'select', options: threeStep(['none', 'some', 'significant'], ['None', 'Some', 'Significant']) },
    },
    {
      id: 'SM-03', pillar: 'materials', title: 'Low-VOC paints and adhesives',
      description: 'Finishes with low volatile organic compounds.',
      sources: refs('EQ2 Volatile Organic Compounds Minimisation', 'RES 4-2 Indoor Air Pollutants'), maxPoints: 2,
      input: { kind: 'boolean' },
    },
    {
      id: 'SM-04', pillar: 'materials', title: 'Eco-labelled products',
      description: 'Certified green-labelled products used.',
      sources: refs(null, 'RES 3-2(a) Sustainable Products'), maxPoints: 2,
      input: { kind: 'select', options: threeStep(['none', 'some', 'several'], ['None', 'Some', 'Several']) },
    },
    {
      id: 'SM-05', pillar: 'materials', title: 'Construction waste management',
      description: 'A site waste plan with sorting and recycling.',
      sources: refs('MR6 Construction Waste Management', 'RES 3-4(a) Environmental Management Practice'), maxPoints: 2,
      input: { kind: 'boolean' },
    },
  ],
  bands: [
    { id: 'not-ready', label: 'Not ready', minPct: 0 },
    { id: 'emerging', label: 'Emerging', minPct: 40 },
    { id: 'good', label: 'Good', minPct: 60 },
    { id: 'strong', label: 'Strong', minPct: 80 },
  ],
};
