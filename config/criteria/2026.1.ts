// Criteria set 2026.1 (draft), issue #7. Typed config, not hard-coded logic (ADR-02).
// Criteria, options and points are the ones the mockup screens showed.
// Weights and band thresholds are drafts awaiting stakeholder sign-off (ARCHITECTURE.md Q3).
// Source refs are "[ref]" placeholders until the licensing review (#28): never put a
// clause number here that hasn't been checked against the scheme.

import type { CriteriaSet, CriterionSource, SelectOption } from '@/lib/schema';

/** GBI and GreenRE side by side, both still to be referenced (#28). */
const toBeReferenced = (): CriterionSource[] => [
  { scheme: 'GBI', ref: '[ref]' },
  { scheme: 'GreenRE', ref: '[ref]' },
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
      sources: toBeReferenced(), maxPoints: 2,
      input: { kind: 'select', options: threeStep(['not-considered', 'partly', 'fully'], ['Not considered', 'Partly', 'Fully']) },
    },
    {
      id: 'PA-02', pillar: 'passive', title: 'Natural cross-ventilation',
      description: 'Units have openable windows on opposite sides.',
      sources: toBeReferenced(), maxPoints: 2,
      input: { kind: 'select', options: threeStep(['none', 'some-units', 'all-units'], ['None', 'Some units', 'All units']) },
    },
    {
      id: 'PA-03', pillar: 'passive', title: 'External shading',
      description: 'Overhangs, fins or balconies shade east and west windows.',
      sources: toBeReferenced(), maxPoints: 2,
      input: { kind: 'select', options: threeStep(['none', 'partial', 'full'], ['None', 'Partial', 'Full']) },
    },
    {
      id: 'PA-04', pillar: 'passive', title: 'Roof insulation',
      description: 'An insulated roof reduces heat gain to top-floor units.',
      sources: toBeReferenced(), maxPoints: 2,
      input: { kind: 'boolean' },
    },
    {
      id: 'PA-05', pillar: 'passive', title: 'Daylighting',
      description: 'Living rooms and bedrooms get usable daylight.',
      sources: toBeReferenced(), maxPoints: 2,
      input: { kind: 'select', options: threeStep(['limited', 'most-rooms', 'all-rooms'], ['Limited', 'Most rooms', 'All rooms']) },
    },

    // Energy efficiency
    {
      id: 'EE-01', pillar: 'energy', title: 'Efficient lighting',
      description: 'LED lighting in units and common areas.',
      sources: toBeReferenced(), maxPoints: 2,
      input: {
        kind: 'select',
        options: threeStep(['none', 'common-areas', 'units-and-common-areas'], ['None', 'Common areas only', 'Units and common areas']),
      },
    },
    {
      id: 'EE-02', pillar: 'energy', title: 'Efficient fans and air-conditioning',
      description: 'Energy-rated appliances supplied or specified.',
      sources: toBeReferenced(), maxPoints: 2,
      input: { kind: 'select', options: threeStep(['not-specified', '3-star', '4-to-5-star'], ['Not specified', '3-star', '4 to 5-star']) },
    },
    {
      id: 'EE-03', pillar: 'energy', title: 'Common-area lighting controls',
      description: 'Motion sensors or timers in corridors and car parks.',
      sources: toBeReferenced(), maxPoints: 2,
      input: { kind: 'boolean' },
    },
    {
      id: 'EE-04', pillar: 'energy', title: 'Solar PV',
      description: 'Rooftop PV installed, or roof designed to be PV-ready.',
      sources: toBeReferenced(), maxPoints: 2,
      input: { kind: 'select', options: threeStep(['none', 'pv-ready', 'installed'], ['None', 'PV-ready', 'Installed']) },
    },
    {
      id: 'EE-05', pillar: 'energy', title: 'Envelope heat gain (OTTV)',
      description: 'Overall thermal transfer value of the building envelope.',
      sources: toBeReferenced(), maxPoints: 2,
      input: {
        kind: 'select',
        options: threeStep(['not-calculated', 'meets-target', 'beats-target'], ['Not calculated', 'Meets target', 'Beats target']),
      },
    },

    // Water efficiency
    {
      id: 'WE-01', pillar: 'water', title: 'Water-efficient fittings',
      description: 'Low-flow taps and showers, dual-flush toilets.',
      sources: toBeReferenced(), maxPoints: 2,
      input: { kind: 'select', options: threeStep(['none', 'some', 'all'], ['None', 'Some', 'All']) },
    },
    {
      id: 'WE-02', pillar: 'water', title: 'Rainwater harvesting',
      description: 'Collected rainwater used for landscaping or washing.',
      sources: toBeReferenced(), maxPoints: 2,
      input: { kind: 'boolean' },
    },
    {
      id: 'WE-03', pillar: 'water', title: 'Water sub-metering',
      description: 'Separate meters for common-area water use.',
      sources: toBeReferenced(), maxPoints: 2,
      input: { kind: 'boolean' },
    },
    {
      id: 'WE-04', pillar: 'water', title: 'Efficient irrigation',
      description: 'Drip irrigation or drought-tolerant planting.',
      sources: toBeReferenced(), maxPoints: 2,
      input: { kind: 'select', options: threeStep(['no', 'partial', 'yes'], ['No', 'Partial', 'Yes']) },
    },

    // Sustainable materials
    {
      id: 'SM-01', pillar: 'materials', title: 'Industrialised Building System (IBS)',
      description: 'Share of the structure built with IBS components.',
      sources: toBeReferenced(), maxPoints: 2,
      input: { kind: 'select', options: threeStep(['below-50', '50-to-70', 'above-70'], ['Below 50%', '50 to 70%', 'Above 70%']) },
    },
    {
      id: 'SM-02', pillar: 'materials', title: 'Recycled or regional materials',
      description: 'Materials with recycled content or sourced locally.',
      sources: toBeReferenced(), maxPoints: 2,
      input: { kind: 'select', options: threeStep(['none', 'some', 'significant'], ['None', 'Some', 'Significant']) },
    },
    {
      id: 'SM-03', pillar: 'materials', title: 'Low-VOC paints and adhesives',
      description: 'Finishes with low volatile organic compounds.',
      sources: toBeReferenced(), maxPoints: 2,
      input: { kind: 'boolean' },
    },
    {
      id: 'SM-04', pillar: 'materials', title: 'Eco-labelled products',
      description: 'Certified green-labelled products used.',
      sources: toBeReferenced(), maxPoints: 2,
      input: { kind: 'select', options: threeStep(['none', 'some', 'several'], ['None', 'Some', 'Several']) },
    },
    {
      id: 'SM-05', pillar: 'materials', title: 'Construction waste management',
      description: 'A site waste plan with sorting and recycling.',
      sources: toBeReferenced(), maxPoints: 2,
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
