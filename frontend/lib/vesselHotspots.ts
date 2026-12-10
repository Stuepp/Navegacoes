export interface VesselHotspot {
  id: string;
  /** Normalized scene-space position (ship max dimension ≈ 3.2, waterline y = 0). */
  position: [number, number, number];
  title: { pt: string; en: string };
  description: { pt: string; en: string };
}

export interface VesselScaleSpec {
  lengthMeters: number;
  beamMeters: number;
  crewCapacity: string;
  typeLabel: { pt: string; en: string };
  comparisonNote: { pt: string; en: string };
}

const NAU_HOTSPOTS: VesselHotspot[] = [
  {
    id: 'nau-forecastle',
    position: [1.05, 0.78, 0],
    title: { pt: 'Castelo de Proa', en: 'Forecastle' },
    description: {
      pt: 'Plataforma elevada na proa usada para vigia, manobra de âncoras e defesa em abordagens.',
      en: 'Raised forward deck used for lookout duty, anchor handling, and boarding defense.',
    },
  },
  {
    id: 'nau-mainmast',
    position: [0.05, 1.65, 0],
    title: { pt: 'Mastro Grande e Vela Redonda', en: 'Mainmast & Square Sail' },
    description: {
      pt: 'Velas quadradas de grande porte projetadas para aproveitar ventos alísios em travessias oceânicas.',
      en: 'Large square sails engineered to harness steady trade winds on long oceanic crossings.',
    },
  },
  {
    id: 'nau-quarterdeck',
    position: [-1.05, 0.88, 0],
    title: { pt: 'Castelo de Popa', en: 'Quarterdeck' },
    description: {
      pt: 'Convés superior reservado ao capitão, piloto, bússola e comando do leme.',
      en: 'Elevated stern deck housing the captain, navigator, compass, and helm command.',
    },
  },
  {
    id: 'nau-hull',
    position: [0.0, 0.28, 0.42],
    title: { pt: 'Casco e Porão de Carga', en: 'Hull & Cargo Hold' },
    description: {
      pt: 'Casco bojudo em carvalho capaz de armazenar mantimentos para meses e toneladas de especiarias.',
      en: 'Deep-bellied oak hull built to carry months of provisions, artillery, and spice cargo.',
    },
  },
];

const BERRIO_HOTSPOTS: VesselHotspot[] = [
  {
    id: 'berrio-lateen',
    position: [0.08, 1.48, 0],
    title: { pt: 'Vela Latina Triangular', en: 'Triangular Lateen Sail' },
    description: {
      pt: 'Permitia bolinar (navegar contra o vento), essencial na exploração da costa africana.',
      en: 'Enabled tacking close to the wind, vital for exploring unfamiliar coastlines.',
    },
  },
  {
    id: 'berrio-bow',
    position: [1.12, 0.45, 0],
    title: { pt: 'Proa Afilada', en: 'Sharp Bow' },
    description: {
      pt: 'Desenho hidrodinâmico leve que cortava as ondas do Atlântico com maior velocidade.',
      en: 'Sleek, lightweight bow profile designed to slice through Atlantic swells with agility.',
    },
  },
  {
    id: 'berrio-rudder',
    position: [-1.08, 0.48, 0],
    title: { pt: 'Leme de Cadaste', en: 'Sternpost Rudder' },
    description: {
      pt: 'Leme articulado na popa que garantia manobras rápidas em estuários e recifes.',
      en: 'Hinged stern rudder providing responsive steering through estuaries and coastal reefs.',
    },
  },
  {
    id: 'berrio-draft',
    position: [0.0, 0.24, 0.34],
    title: { pt: 'Calado Raso', en: 'Shallow Draft' },
    description: {
      pt: 'Fundo pouco profundo ideal para mapear rios, baías e águas rasas desconhecidas.',
      en: 'Low-draft hull ideal for charting rivers, bays, and shallow coastal waters.',
    },
  },
];

const NAU_SPEC: VesselScaleSpec = {
  lengthMeters: 28,
  beamMeters: 8.2,
  crewCapacity: '60–120',
  typeLabel: { pt: 'Nau Oceânica (Carraca)', en: 'Oceanic Nau (Carrack)' },
  comparisonNote: {
    pt: '≈ 2,3× o comprimento de um ônibus urbano (~12 m)',
    en: '≈ 2.3× the length of a city bus (~12 m)',
  },
};

const BERRIO_SPEC: VesselScaleSpec = {
  lengthMeters: 20,
  beamMeters: 6.0,
  crewCapacity: '20–30',
  typeLabel: { pt: 'Caravela Latina', en: 'Lateen Caravel' },
  comparisonNote: {
    pt: '≈ 1,7× o comprimento de um ônibus urbano (~12 m)',
    en: '≈ 1.7× the length of a city bus (~12 m)',
  },
};

export function getVesselHotspots(modelUrl?: string): {
  hotspots: VesselHotspot[];
  spec: VesselScaleSpec;
} {
  const normalized = (modelUrl ?? '').toLowerCase();
  if (normalized.includes('berrio') || normalized.includes('caravel')) {
    return { hotspots: BERRIO_HOTSPOTS, spec: BERRIO_SPEC };
  }
  return { hotspots: NAU_HOTSPOTS, spec: NAU_SPEC };
}
