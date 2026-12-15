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
    showAllRoutes: string;
    hideAllRoutes: string;
    visibleOnMap: string;
    toggleRouteVisibility: string;
    stopPlaceholder: string;
    vesselPlaceholder: string;
    roles: {
      Navigator: string;
      Explorer: string;
      Admiral: string;
      Monarch: string;
      Cartographer: string;
    };
  };
  inspector: {
    close: string;
    crewOverviewHeading: string;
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
    tordesillas: string;
    tordesillasDesc: string;
    windsAndCurrents: string;
    windsAndCurrentsDesc: string;
    empires: string;
    empiresDesc: string;
    periodLabel: string;
    sourcesHeading: string;
    noDescription: string;
    sphereBadge: string;
    sphereHint: string;
    spheres: Record<string, { name: string; description: string }>;
    legend: {
      title: string;
      activeRoutes: string;
      departure: string;
      waypoint: string;
      arrival: string;
      officialBorderLine: string;
      indigenousLine: string;
      decentralizedLine: string;
      tordesillasLine: string;
      zaragozaLine: string;
      tradeWindsLine: string;
      oceanCurrentsLine: string;
      portugueseSphere: string;
      spanishSphere: string;
      ottomanSphere: string;
      mingSphere: string;
      clickOrHoverHint: string;
    };
    territoryTypes: {
      official_border: string;
      indigenous_tribe: string;
      decentralized_nation: string;
    };
    centerView: string;
    voyagePrefix: string;
    defaultWaypointDesc: string;
    closePopup: string;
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
      showAllRoutes: "Todas no mapa",
      hideAllRoutes: "Ocultar todas",
      visibleOnMap: "no mapa",
      toggleRouteVisibility: "Alternar visibilidade da rota no mapa",
      stopPlaceholder: "Porto / Escala",
      vesselPlaceholder: "Navio / Frota",
      roles: {
        Navigator: "Navegador",
        Explorer: "Explorador",
        Admiral: "Almirante",
        Monarch: "Monarca",
        Cartographer: "Cartógrafo",
      },
    },
    inspector: {
      close: "Fechar inspetor",
      crewOverviewHeading: "Personagens da Expedição",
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
      tordesillas: "Tratado de Tordesilhas (1494)",
      tordesillasDesc: "Meridiano 46°30'W & Saragoça (1529)",
      windsAndCurrents: "Ventos Alísios & Volta do Mar",
      windsAndCurrentsDesc: "Correntes e ventos do Atlântico",
      empires: "Esferas de Influência (séc. XV–XVI)",
      empiresDesc: "Áreas de influência marítima e territorial",
      periodLabel: "Período",
      sourcesHeading: "Referências & Fontes",
      noDescription: "Território histórico documentado no período selecionado.",
      sphereBadge: "Esfera de Influência",
      sphereHint: "Passe o mouse ou clique para ver detalhes",
      spheres: {
        "portuguese-empire": {
          name: "Império Português (c. 1500–1550)",
          description: "Rede de feitorias, portos atlânticos, costa do Brasil, África Oriental e Índia sob domínio ou influência comercial da Coroa Portuguesa.",
        },
        "spanish-empire": {
          name: "Império Espanhol (c. 1500–1550)",
          description: "Esfera de expansão castelhana na Península Ibérica, Caribe, Mesoamérica e costa andina após as viagens colombianas.",
        },
        "ottoman-empire": {
          name: "Império Otomano (séc. XVI)",
          description: "Potência imperial no Mediterrâneo Oriental, Anatólia e Levante que controlava rotas terrestres rumo ao Oriente.",
        },
        "ming-dynasty": {
          name: "Dinastia Ming (séc. XV–XVI)",
          description: "Império chinês com forte presença marítima e comercial no Mar da China e no Oceano Índico.",
        },
      },
      legend: {
        title: "Legenda do Mapa",
        activeRoutes: "Rotas Ativas",
        departure: "Partida",
        waypoint: "Escala",
        arrival: "Chegada",
        officialBorderLine: "Fronteiras Oficiais (linha contínua)",
        indigenousLine: "Tribos Indígenas (tracejado)",
        decentralizedLine: "Nações Descentralizadas (pontilhado)",
        tordesillasLine: "Tratado de Tordesilhas (1494 · 46°30'W)",
        zaragozaLine: "Tratado de Saragoça (1529 · 144°36'E)",
        tradeWindsLine: "Ventos Alísios / Oeste",
        oceanCurrentsLine: "Correntes / Volta do Mar",
        portugueseSphere: "Império Português",
        spanishSphere: "Império Espanhol",
        ottomanSphere: "Império Otomano",
        mingSphere: "Dinastia Ming",
        clickOrHoverHint: "Clique ou passe o mouse nas áreas para detalhes",
      },
      territoryTypes: {
        official_border: "Fronteira Oficial",
        indigenous_tribe: "Território Indígena / Tribal",
        decentralized_nation: "Nação Descentralizada",
      },
      centerView: "Centralizar",
      voyagePrefix: "Viagem:",
      defaultWaypointDesc: "Escala histórica ao longo da rota de navegação.",
      closePopup: "Fechar",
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
      showAllRoutes: "All on map",
      hideAllRoutes: "Hide all",
      visibleOnMap: "on map",
      toggleRouteVisibility: "Toggle route visibility on map",
      stopPlaceholder: "Port / Waypoint",
      vesselPlaceholder: "Vessel / Fleet",
      roles: {
        Navigator: "Navigator",
        Explorer: "Explorer",
        Admiral: "Admiral",
        Monarch: "Monarch",
        Cartographer: "Cartographer",
      },
    },
    inspector: {
      close: "Close inspector",
      crewOverviewHeading: "Expedition Characters",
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
      tordesillas: "Treaty of Tordesillas (1494)",
      tordesillasDesc: "46°30'W Meridian & Zaragoza (1529)",
      windsAndCurrents: "Trade Winds & Volta do Mar",
      windsAndCurrentsDesc: "Atlantic ocean currents and wind belts",
      empires: "Spheres of Influence (15th–16th c.)",
      empiresDesc: "Maritime and territorial spheres of influence",
      periodLabel: "Period",
      sourcesHeading: "References & Sources",
      noDescription: "Historical territory documented in the selected period.",
      sphereBadge: "Sphere of Influence",
      sphereHint: "Hover or click for details",
      spheres: {
        "portuguese-empire": {
          name: "Portuguese Empire (c. 1500–1550)",
          description: "Network of trading posts, Atlantic ports, coastal Brazil, East Africa, and India under Portuguese Crown control or commercial influence.",
        },
        "spanish-empire": {
          name: "Spanish Empire (c. 1500–1550)",
          description: "Castilian sphere of expansion across Iberia, the Caribbean, Mesoamerica, and the Andean coast following Columbus's voyages.",
        },
        "ottoman-empire": {
          name: "Ottoman Empire (16th c.)",
          description: "Eastern Mediterranean, Anatolian, and Levantine imperial power controlling overland trade routes to Asia.",
        },
        "ming-dynasty": {
          name: "Ming Dynasty (15th–16th c.)",
          description: "Chinese empire with major maritime and commercial reach across the South China Sea and Indian Ocean.",
        },
      },
      legend: {
        title: "Map Legend",
        activeRoutes: "Active Routes",
        departure: "Departure",
        waypoint: "Waypoint",
        arrival: "Arrival",
        officialBorderLine: "Official Borders (solid line)",
        indigenousLine: "Indigenous Tribes (dashed)",
        decentralizedLine: "Decentralized Nations (dotted)",
        tordesillasLine: "Treaty of Tordesillas (1494 · 46°30'W)",
        zaragozaLine: "Treaty of Zaragoza (1529 · 144°36'E)",
        tradeWindsLine: "Trade Winds / Westerlies",
        oceanCurrentsLine: "Ocean Currents / Volta do Mar",
        portugueseSphere: "Portuguese Empire",
        spanishSphere: "Spanish Empire",
        ottomanSphere: "Ottoman Empire",
        mingSphere: "Ming Dynasty",
        clickOrHoverHint: "Click or hover areas for details",
      },
      territoryTypes: {
        official_border: "Official Border",
        indigenous_tribe: "Indigenous / Tribal Territory",
        decentralized_nation: "Decentralized Nation",
      },
      centerView: "Center",
      voyagePrefix: "Voyage:",
      defaultWaypointDesc: "Historical waypoint along the navigation route.",
      closePopup: "Close",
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
      showAllRoutes: "Todas en el mapa",
      hideAllRoutes: "Ocultar todas",
      visibleOnMap: "en el mapa",
      toggleRouteVisibility: "Alternar visibilidad de ruta en el mapa",
      stopPlaceholder: "Puerto / Escala",
      vesselPlaceholder: "Barco / Flota",
      roles: {
        Navigator: "Navegante",
        Explorer: "Explorador",
        Admiral: "Almirante",
        Monarch: "Monarca",
        Cartographer: "Cartógrafo",
      },
    },
    inspector: {
      close: "Cerrar inspector",
      crewOverviewHeading: "Personajes de la Expedición",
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
      tordesillas: "Tratado de Tordesillas (1494)",
      tordesillasDesc: "Meridiano 46°30'O y Zaragoza (1529)",
      windsAndCurrents: "Vientos Alisios y Volta do Mar",
      windsAndCurrentsDesc: "Corrientes y vientos del Atlántico",
      empires: "Esferas de Influencia (siglos XV–XVI)",
      empiresDesc: "Áreas de influencia marítima y territorial",
      periodLabel: "Período",
      sourcesHeading: "Referencias y Fuentes",
      noDescription: "Territorio histórico documentado en el período seleccionado.",
      sphereBadge: "Esfera de Influencia",
      sphereHint: "Pase el cursor o haga clic para ver detalles",
      spheres: {
        "portuguese-empire": {
          name: "Imperio Portugués (c. 1500–1550)",
          description: "Red de factorías, puertos atlánticos, costa de Brasil, África Oriental e India bajo dominio o influencia comercial de la Corona Portuguesa.",
        },
        "spanish-empire": {
          name: "Imperio Español (c. 1500–1550)",
          description: "Esfera de expansión castellana en la Península Ibérica, Caribe, Mesoamérica y costa andina tras los viajes colombinos.",
        },
        "ottoman-empire": {
          name: "Imperio Otomano (siglo XVI)",
          description: "Potencia imperial en el Mediterráneo Oriental, Anatolia y Levante que controlaba rutas terrestres hacia Oriente.",
        },
        "ming-dynasty": {
          name: "Dinastía Ming (siglos XV–XVI)",
          description: "Imperio chino con fuerte presencia marítima y comercial en el Mar de China Meridional y el Océano Índico.",
        },
      },
      legend: {
        title: "Leyenda del Mapa",
        activeRoutes: "Rutas Activas",
        departure: "Salida",
        waypoint: "Escala",
        arrival: "Llegada",
        officialBorderLine: "Fronteras Oficiales (línea continua)",
        indigenousLine: "Tribus Indígenas (discontinua)",
        decentralizedLine: "Naciones Descentralizadas (punteada)",
        tordesillasLine: "Tratado de Tordesillas (1494 · 46°30'O)",
        zaragozaLine: "Tratado de Zaragoza (1529 · 144°36'E)",
        tradeWindsLine: "Vientos Alisios / Oeste",
        oceanCurrentsLine: "Corrientes / Volta do Mar",
        portugueseSphere: "Imperio Portugués",
        spanishSphere: "Imperio Español",
        ottomanSphere: "Imperio Otomano",
        mingSphere: "Dinastía Ming",
        clickOrHoverHint: "Haga clic o pase el cursor sobre las áreas",
      },
      territoryTypes: {
        official_border: "Frontera Oficial",
        indigenous_tribe: "Territorio Indígena / Tribal",
        decentralized_nation: "Nación Descentralizada",
      },
      centerView: "Centrar",
      voyagePrefix: "Viaje:",
      defaultWaypointDesc: "Escala histórica a lo largo de la ruta de navegación.",
      closePopup: "Cerrar",
    },
  },
};

export function getTranslations(locale: Locale): TranslationDict {
  return translations[locale] ?? translations["pt-BR"];
}
