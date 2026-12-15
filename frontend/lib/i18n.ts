export type Locale = "pt-BR" | "en" | "es";

export const LOCALE_STORAGE_KEY = "navegacoes_locale";

export interface TranslationDict {
  app: {
    title: string;
    subtitle: string;
    offlineBadge: string;
    loading: string;
  };
  topBar: {
    searchPlaceholder: string;
    toggleFilters: string;
    globeView: string;
    flatView: string;
    classroomMode: string;
    compare: string;
    admin: string;
    switchLanguage: string;
  };
  drawer: {
    title: string;
    expeditionsCount: string;
    filtersTitle: string;
    nationLabel: string;
    allNations: string;
    yearRangeLabel: string;
    fromYear: string;
    toYear: string;
    personLabel: string;
    allPeople: string;
    clearFilters: string;
    noResults: string;
    selectHint: string;
  };
  inspector: {
    close: string;
    tabs: {
      overview: string;
      itinerary: string;
      fleet: string;
      crew: string;
      sources: string;
    };
    metrics: {
      distance: string;
      duration: string;
      fleet: string;
      crew: string;
      departure: string;
      returnDate: string;
      patron: string;
      nation: string;
      daysUnit: string;
      vesselsUnit: string;
      stopsUnit: string;
    };
    emptyItinerary: string;
    emptyFleet: string;
    emptyCrew: string;
    emptySources: string;
    contextHeading: string;
    primarySourceHeading: string;
    bibliographyHeading: string;
    noDescription: string;
    viewOnMap: string;
  };
  common: {
    close: string;
    cancel: string;
    save: string;
    unknown: string;
  };
  timeline: {
    play: string;
    pause: string;
    reset: string;
    speed: string;
    periodFilter: string;
    voyagePlayback: string;
    allYears: string;
  };
  classroom: {
    badge: string;
    exit: string;
    previousStop: string;
    nextStop: string;
    stopOf: string;
    selectExpedition: string;
    keyboardHint: string;
  };
  studyNotes: {
    favoriteAdd: string;
    favoriteRemove: string;
    heading: string;
    placeholder: string;
    exportMarkdown: string;
    savedLocally: string;
  };
  crossLink: {
    character: string;
    port: string;
    patron: string;
    relatedCount: string;
    empty: string;
    clickToFilter: string;
  };
  compare: {
    title: string;
    expeditionA: string;
    expeditionB: string;
    selectPlaceholder: string;
    metric: string;
    dates: string;
    duration: string;
    distance: string;
    fleet: string;
    crew: string;
    stops: string;
  };
  mapLayers: {
    buttonLabel: string;
    panelTitle: string;
    activeYearLabel: string;
    officialBorders: string;
    officialBordersDesc: string;
    indigenousAndDecentralized: string;
    indigenousAndDecentralizedDesc: string;
    modernBordersOverlay: string;
    modernBordersOverlayDesc: string;
    tordesillas: string;
    tordesillasDesc: string;
    windsAndCurrents: string;
    windsAndCurrentsDesc: string;
    empires: string;
    empiresDesc: string;
    periodLabel: string;
    sourcesHeading: string;
    noDescription: string;
    territoryTypes: {
      official_border: string;
      indigenous_tribe: string;
      decentralized_nation: string;
    };
  };
}

export const translations: Record<Locale, TranslationDict> = {
  "pt-BR": {
    app: {
      title: "Navegações Históricas",
      subtitle: "Atlas Náutico Interativo",
      offlineBadge: "Modo Offline",
      loading: "Carregando atlas náutico...",
    },
    topBar: {
      searchPlaceholder: "Buscar expedição, navegador, porto...",
      toggleFilters: "Explorador & Filtros",
      globeView: "Globo 3D",
      flatView: "Mapa Plano",
      classroomMode: "Modo Aula",
      compare: "Comparar",
      admin: "Admin",
      switchLanguage: "EN",
    },
    drawer: {
      title: "Expedições",
      expeditionsCount: "expedições",
      filtersTitle: "Filtros",
      nationLabel: "Nação / Coroa",
      allNations: "Todas as nações",
      yearRangeLabel: "Período",
      fromYear: "De",
      toYear: "Até",
      personLabel: "Navegador / Mecenas",
      allPeople: "Todos os personagens",
      clearFilters: "Limpar filtros",
      noResults: "Nenhuma expedição encontrada com os filtros atuais.",
      selectHint: "Selecione uma expedição no painel ou clique em uma rota no mapa.",
    },
    inspector: {
      close: "Fechar inspetor",
      tabs: {
        overview: "Visão Geral",
        itinerary: "Itinerário",
        fleet: "Frota 3D",
        crew: "Tripulação",
        sources: "Fontes",
      },
      metrics: {
        distance: "Distância est.",
        duration: "Duração",
        fleet: "Frota",
        crew: "Tripulação",
        departure: "Partida",
        returnDate: "Retorno",
        patron: "Patrocínio",
        nation: "Nação",
        daysUnit: "dias",
        vesselsUnit: "embarcações",
        stopsUnit: "escalas",
      },
      emptyItinerary: "Nenhuma escala registrada para esta expedição.",
      emptyFleet: "Nenhuma embarcação vinculada a esta expedição.",
      emptyCrew: "Nenhum personagem histórico vinculado.",
      emptySources: "Fontes históricas e citações primárias serão exibidas aqui.",
      contextHeading: "Contexto Histórico",
      primarySourceHeading: "Fonte Primária",
      bibliographyHeading: "Bibliografia e Acervos",
      noDescription: "Sem descrição registrada.",
      viewOnMap: "Centralizar no mapa",
    },
    common: {
      close: "Fechar",
      cancel: "Cancelar",
      save: "Salvar",
      unknown: "Não informado",
    },
    timeline: {
      play: "Reproduzir",
      pause: "Pausar",
      reset: "Reiniciar",
      speed: "Velocidade",
      periodFilter: "Período histórico",
      voyagePlayback: "Animação da rota",
      allYears: "Todos os anos",
    },
    classroom: {
      badge: "Modo Aula",
      exit: "Sair do Modo Aula",
      previousStop: "Escala Anterior",
      nextStop: "Próxima Escala",
      stopOf: "de",
      selectExpedition: "Escolha uma expedição para apresentar em sala:",
      keyboardHint: "Use ← e → para navegar pelas escalas",
    },
    studyNotes: {
      favoriteAdd: "Favoritar expedição",
      favoriteRemove: "Remover dos favoritos",
      heading: "Notas de Estudo Pessoais",
      placeholder: "Escreva suas anotações, dúvidas ou conexões históricas...",
      exportMarkdown: "Exportar .md",
      savedLocally: "Salvo no navegador",
    },
    crossLink: {
      character: "Navegador / Personagem",
      port: "Porto / Escala",
      patron: "Coroa / Mecenas",
      relatedCount: "{count} expedição(ões) relacionada(s)",
      empty: "Nenhuma outra expedição relacionada encontrada.",
      clickToFilter: "Ver expedições relacionadas",
    },
    compare: {
      title: "Comparar Expedições",
      expeditionA: "Expedição A (Ouro)",
      expeditionB: "Expedição B (Ciano)",
      selectPlaceholder: "Selecione uma expedição...",
      metric: "Métrica",
      dates: "Datas",
      duration: "Duração",
      distance: "Distância",
      fleet: "Frota",
      crew: "Tripulação",
      stops: "Escalas",
    },
    mapLayers: {
      buttonLabel: "Camadas",
      panelTitle: "Camadas Históricas",
      activeYearLabel: "Ano ativo",
      officialBorders: "Fronteiras Históricas Oficiais",
      officialBordersDesc: "Coroas, impérios e reinos reconhecidos no período",
      indigenousAndDecentralized: "Tribos & Nações Descentralizadas",
      indigenousAndDecentralizedDesc: "Territórios indígenas, confederações e povos locais",
      modernBordersOverlay: "Fronteiras Atuais (Sobreposição)",
      modernBordersOverlayDesc: "Linhas políticas modernas para comparação",
      tordesillas: "Tratado de Tordesilhas (1494)",
      tordesillasDesc: "Meridiano 46°30'W & Saragoça (1529)",
      windsAndCurrents: "Ventos Alísios & Volta do Mar",
      windsAndCurrentsDesc: "Correntes e ventos do Atlântico",
      empires: "Zonas de Influência (séc. XV–XVI)",
      empiresDesc: "Camada estática de esferas de influência",
      periodLabel: "Período",
      sourcesHeading: "Referências & Fontes",
      noDescription: "Território histórico documentado no período selecionado.",
      territoryTypes: {
        official_border: "Fronteira Oficial",
        indigenous_tribe: "Território Indígena / Tribal",
        decentralized_nation: "Nação Descentralizada",
      },
    },
  },
  en: {
    app: {
      title: "Historical Voyages",
      subtitle: "Interactive Nautical Atlas",
      offlineBadge: "Offline Mode",
      loading: "Loading nautical atlas...",
    },
    topBar: {
      searchPlaceholder: "Search expedition, navigator, port...",
      toggleFilters: "Explorer & Filters",
      globeView: "3D Globe",
      flatView: "Flat Map",
      classroomMode: "Classroom Mode",
      compare: "Compare",
      admin: "Admin",
      switchLanguage: "ES",
    },
    drawer: {
      title: "Expeditions",
      expeditionsCount: "expeditions",
      filtersTitle: "Filters",
      nationLabel: "Nation / Crown",
      allNations: "All nations",
      yearRangeLabel: "Period",
      fromYear: "From",
      toYear: "To",
      personLabel: "Navigator / Patron",
      allPeople: "All characters",
      clearFilters: "Clear filters",
      noResults: "No expeditions match the current filters.",
      selectHint: "Select an expedition from the list or click a route on the map.",
    },
    inspector: {
      close: "Close inspector",
      tabs: {
        overview: "Overview",
        itinerary: "Itinerary",
        fleet: "3D Fleet",
        crew: "Crew",
        sources: "Sources",
      },
      metrics: {
        distance: "Est. Distance",
        duration: "Duration",
        fleet: "Fleet",
        crew: "Crew",
        departure: "Departure",
        returnDate: "Return",
        patron: "Patron",
        nation: "Nation",
        daysUnit: "days",
        vesselsUnit: "vessels",
        stopsUnit: "stops",
      },
      emptyItinerary: "No stops recorded for this expedition.",
      emptyFleet: "No vessels linked to this expedition.",
      emptyCrew: "No historical characters linked.",
      emptySources: "Historical sources and primary quotes will appear here.",
      contextHeading: "Historical Context",
      primarySourceHeading: "Primary Source",
      bibliographyHeading: "Bibliography & Archives",
      noDescription: "No description recorded.",
      viewOnMap: "Focus on map",
    },
    common: {
      close: "Close",
      cancel: "Cancel",
      save: "Save",
      unknown: "Unknown",
    },
    timeline: {
      play: "Play",
      pause: "Pause",
      reset: "Reset",
      speed: "Speed",
      periodFilter: "Historical period",
      voyagePlayback: "Route playback",
      allYears: "All years",
    },
    classroom: {
      badge: "Classroom Mode",
      exit: "Exit Classroom Mode",
      previousStop: "Previous Stop",
      nextStop: "Next Stop",
      stopOf: "of",
      selectExpedition: "Select an expedition to present:",
      keyboardHint: "Use ← and → arrow keys to step through stops",
    },
    studyNotes: {
      favoriteAdd: "Bookmark expedition",
      favoriteRemove: "Remove bookmark",
      heading: "Personal Study Notes",
      placeholder: "Write your study notes, questions, or historical links...",
      exportMarkdown: "Export .md",
      savedLocally: "Saved locally",
    },
    crossLink: {
      character: "Navigator / Figure",
      port: "Port / Stop",
      patron: "Patron / Crown",
      relatedCount: "{count} related expedition(s)",
      empty: "No related expeditions found.",
      clickToFilter: "View related expeditions",
    },
    compare: {
      title: "Compare Expeditions",
      expeditionA: "Expedition A (Gold)",
      expeditionB: "Expedition B (Cyan)",
      selectPlaceholder: "Select an expedition...",
      metric: "Metric",
      dates: "Dates",
      duration: "Duration",
      distance: "Distance",
      fleet: "Fleet",
      crew: "Crew",
      stops: "Stops",
    },
    mapLayers: {
      buttonLabel: "Layers",
      panelTitle: "Historical Layers",
      activeYearLabel: "Active year",
      officialBorders: "Official Historical Borders",
      officialBordersDesc: "Crowns, empires, and recognized kingdoms of the period",
      indigenousAndDecentralized: "Tribes & Decentralized Nations",
      indigenousAndDecentralizedDesc: "Indigenous territories, confederacies, and local peoples",
      modernBordersOverlay: "Modern Borders (Overlay)",
      modernBordersOverlayDesc: "Current political borders for comparison",
      tordesillas: "Treaty of Tordesillas (1494)",
      tordesillasDesc: "46°30'W Meridian & Zaragoza (1529)",
      windsAndCurrents: "Trade Winds & Volta do Mar",
      windsAndCurrentsDesc: "Atlantic ocean currents and wind belts",
      empires: "Spheres of Influence (15th–16th c.)",
      empiresDesc: "Static imperial spheres overlay",
      periodLabel: "Period",
      sourcesHeading: "References & Sources",
      noDescription: "Historical territory documented in the selected period.",
      territoryTypes: {
        official_border: "Official Border",
        indigenous_tribe: "Indigenous / Tribal Territory",
        decentralized_nation: "Decentralized Nation",
      },
    },
  },
  es: {
    app: {
      title: "Navegaciones Históricas",
      subtitle: "Atlas Náutico Interactivo",
      offlineBadge: "Modo Sin Conexión",
      loading: "Cargando atlas náutico...",
    },
    topBar: {
      searchPlaceholder: "Buscar expedición, navegante, puerto...",
      toggleFilters: "Explorador y Filtros",
      globeView: "Globo 3D",
      flatView: "Mapa Plano",
      classroomMode: "Modo Clase",
      compare: "Comparar",
      admin: "Admin",
      switchLanguage: "PT",
    },
    drawer: {
      title: "Expediciones",
      expeditionsCount: "expediciones",
      filtersTitle: "Filtros",
      nationLabel: "Nación / Corona",
      allNations: "Todas las naciones",
      yearRangeLabel: "Período",
      fromYear: "Desde",
      toYear: "Hasta",
      personLabel: "Navegante / Mecenas",
      allPeople: "Todos los personajes",
      clearFilters: "Limpiar filtros",
      noResults: "Ninguna expedición coincide con los filtros actuales.",
      selectHint: "Seleccione una expedición en la lista o haga clic en una ruta del mapa.",
    },
    inspector: {
      close: "Cerrar inspector",
      tabs: {
        overview: "Resumen",
        itinerary: "Itinerario",
        fleet: "Flota 3D",
        crew: "Tripulación",
        sources: "Fuentes",
      },
      metrics: {
        distance: "Distancia est.",
        duration: "Duración",
        fleet: "Flota",
        crew: "Tripulación",
        departure: "Salida",
        returnDate: "Regreso",
        patron: "Patrocinio",
        nation: "Nación",
        daysUnit: "días",
        vesselsUnit: "embarcaciones",
        stopsUnit: "escalas",
      },
      emptyItinerary: "No hay escalas registradas para esta expedición.",
      emptyFleet: "No hay embarcaciones vinculadas a esta expedición.",
      emptyCrew: "No hay personajes históricos vinculados.",
      emptySources: "Las fuentes históricas y citas primarias se mostrarán aquí.",
      contextHeading: "Contexto Histórico",
      primarySourceHeading: "Fuente Primaria",
      bibliographyHeading: "Bibliografía y Archivos",
      noDescription: "Sin descripción registrada.",
      viewOnMap: "Centrar en el mapa",
    },
    common: {
      close: "Cerrar",
      cancel: "Cancelar",
      save: "Guardar",
      unknown: "No informado",
    },
    timeline: {
      play: "Reproducir",
      pause: "Pausar",
      reset: "Reiniciar",
      speed: "Velocidad",
      periodFilter: "Período histórico",
      voyagePlayback: "Animación de la ruta",
      allYears: "Todos los años",
    },
    classroom: {
      badge: "Modo Clase",
      exit: "Salir del Modo Clase",
      previousStop: "Escala Anterior",
      nextStop: "Próxima Escala",
      stopOf: "de",
      selectExpedition: "Elija una expedición para presentar en clase:",
      keyboardHint: "Use ← y → para navegar por las escalas",
    },
    studyNotes: {
      favoriteAdd: "Marcar expedición",
      favoriteRemove: "Quitar de favoritos",
      heading: "Notas de Estudio Personales",
      placeholder: "Escriba sus apuntes, dudas o conexiones históricas...",
      exportMarkdown: "Exportar .md",
      savedLocally: "Guardado localmente",
    },
    crossLink: {
      character: "Navegante / Personaje",
      port: "Puerto / Escala",
      patron: "Corona / Mecenas",
      relatedCount: "{count} expedición(es) relacionada(s)",
      empty: "No se encontraron otras expediciones relacionadas.",
      clickToFilter: "Ver expediciones relacionadas",
    },
    compare: {
      title: "Comparar Expediciones",
      expeditionA: "Expedición A (Oro)",
      expeditionB: "Expedición B (Cian)",
      selectPlaceholder: "Seleccione una expedición...",
      metric: "Métrica",
      dates: "Fechas",
      duration: "Duración",
      distance: "Distancia",
      fleet: "Flota",
      crew: "Tripulación",
      stops: "Escalas",
    },
    mapLayers: {
      buttonLabel: "Capas",
      panelTitle: "Capas Históricas",
      activeYearLabel: "Año activo",
      officialBorders: "Fronteras Históricas Oficiales",
      officialBordersDesc: "Coronas, imperios y reinos reconocidos del período",
      indigenousAndDecentralized: "Tribus y Naciones Descentralizadas",
      indigenousAndDecentralizedDesc: "Territorios indígenas, confederaciones y pueblos locales",
      modernBordersOverlay: "Fronteras Actuales (Superposición)",
      modernBordersOverlayDesc: "Límites políticos modernos para comparación",
      tordesillas: "Tratado de Tordesillas (1494)",
      tordesillasDesc: "Meridiano 46°30'O y Zaragoza (1529)",
      windsAndCurrents: "Vientos Alisios y Volta do Mar",
      windsAndCurrentsDesc: "Corrientes y vientos del Atlántico",
      empires: "Zonas de Influencia (siglos XV–XVI)",
      empiresDesc: "Capa estática de esferas de influencia",
      periodLabel: "Período",
      sourcesHeading: "Referencias y Fuentes",
      noDescription: "Territorio histórico documentado en el período seleccionado.",
      territoryTypes: {
        official_border: "Frontera Oficial",
        indigenous_tribe: "Territorio Indígena / Tribal",
        decentralized_nation: "Nación Descentralizada",
      },
    },
  },
};

export function getTranslations(locale: Locale): TranslationDict {
  return translations[locale] ?? translations["pt-BR"];
}
