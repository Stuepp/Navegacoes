# 🗺️ Planejamento de Rotas Históricas & Evolução do Projeto

> **Aviso de Marco Histórico & Vibe Coding:**  
> A partir do commit marcado com a tag `v1.0-manual-base` na branch `master`, o projeto entra oficialmente na fase de **Vibe Coding**.  
> Caso deseje retornar ao estado original onde todo o código foi escrito e estruturado manualmente passo a passo, basta realizar o checkout na tag `v1.0-manual-base` (`git checkout v1.0-manual-base`).

---

## 🎯 Objetivo Geral
Garantir que as rotas marítimas históricas (ex.: Viagens de Cabral, Colombo, Vasco da Gama, Magalhães) sejam representadas com fidelidade geográfica e náutica, evitando traçados artificiais em linha reta que cruzam massas terrestres ou ignoram a dinâmica de ventos e correntes marítimas da época.

---

## 📅 Fases de Implementação

### 🔹 Fase 1: Editor Interativo no Painel Administrativo (`/admin`) — *Foco Imediato*
Permitir que administradores e professores desenhem, ajustem e refinem o traçado exato das rotas diretamente sobre o mapa interativo.

1. **Interface do Editor:**
   - Adicionar uma aba ou modal no `/admin` dedicada à edição de geometria de rota para cada expedição.
   - Ferramenta de clique sobre o mapa para adicionar waypoints náuticos no oceano.
   - Suporte para arrastar vértices existentes (reposicionamento) e excluir pontos indesejados.
2. **Suavização e Pré-visualização:**
   - Renderização em tempo real do estilo náutico (linha tracejada dourada / efeito pergaminho).
   - Suporte a geração de curvas suaves (splines ou geodésicas) entre paradas principais e waypoints.
3. **Persistência:**
   - Salvar a coleção de coordenadas `[[longitude, latitude], ...]` diretamente no campo `route_geometry` da expedição via API FastAPI (`PUT /expeditions/{id}`).

---

### 🔹 Fase 2: Importação de Rotas Históricas
Oferecer flexibilidade para carregar dados geoespaciais já mapeados por historiadores, institutos ou ferramentas GIS.

1. **Formatos Suportados:**
   - **GeoJSON (`.geojson`, `.json`):** Extração de geometrias `LineString` e `MultiLineString`.
   - **KML / GPX:** Conversão automática de rotas náuticas exportadas de softwares de navegação ou Google Earth.
2. **Fluxo de Upload no `/admin`:**
   - Componente de *drag-and-drop* para arquivos de rota.
   - Validador de coordenadas (garantir projeção WGS84 - Lng/Lat válidos).
   - Pré-visualização imediata sobre o mapa antes de confirmar a gravação.

---

### 🔹 Fase 3: Exportação e Intercâmbio de Dados
Transformar o sistema em uma plataforma aberta para distribuição e colaboração de material didático de história.

1. **Exportação de Rotas:**
   - Download da rota em formato GeoJSON padronizado pronto para uso em QGIS, Mapbox ou Google Earth.
2. **Pacote Completo de Expedição (Export Bundle):**
   - Exportação em JSON/ZIP contendo:
     - Metadados da expedição (nome, ano, descrição, tamanho da tripulação).
     - Rota completa com geometria.
     - Paradas com coordenadas e fatos históricos.
     - Personagens e seus papéis na viagem.
     - Referências aos modelos 3D das embarcações.
   - Ideal para professores compartilharem conjuntos de aulas ou migrarem conteúdos entre instâncias.
