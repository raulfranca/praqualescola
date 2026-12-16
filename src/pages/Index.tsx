import { useState, useMemo, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { SearchBar } from "@/components/SearchBar";
import { ActionChips } from "@/components/ActionChips";
import { MapView } from "@/components/MapView";
import { HomeLocationInput } from "@/components/HomeLocationInput";
import { SchoolDetailModal } from "@/components/SchoolDetailModal";
import { CampaignBanner } from "@/components/CampaignBanner";
import { FilterDrawer, SchoolLevel, ManagementType, FilterMetric } from "@/components/FilterDrawer";
import { IOSInstallBanner } from "@/components/IOSInstallBanner";
import { FilterToast } from "@/components/FilterToast";
import { Tour } from "@/components/Tour";
import { useSchoolsData } from "@/hooks/useSchoolsData";
import { useFavorites } from "@/hooks/useFavorites";
import { useHomeLocation } from "@/hooks/useHomeLocation";
import { useSchoolDistances } from "@/hooks/useSchoolDistances";
import { useFilters } from "@/contexts/FilterContext";
import { useCampaign } from "@/contexts/CampaignContext";
import { filtroVagasAtivo, temVaga } from "@/lib/campanha";
import { usePWAInstallPrompt } from "@/hooks/usePWAInstallPrompt";
import { School } from "@/types/school";

/** Mesmo `<title>` de index.html */
const TITULO_PADRAO = "Pra Qual Escola - Organize suas Prioridades";

const Index = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSchool, setSelectedSchool] = useState<School | null>(null);
  // Muda a cada busca nova (caixa vazia → começa a digitar) ou mudança de filtro:
  // o mapa volta a se enquadrar sozinho mesmo que o usuário o tenha mexido antes
  const [retomarEnquadramento, setRetomarEnquadramento] = useState(0);
  const [showHomeInput, setShowHomeInput] = useState(false);
  const [showFilterDrawer, setShowFilterDrawer] = useState(false);
  const [avisoAberto, setAvisoAberto] = useState(false);

  // Use shared filter context
  const {
    selectedLevels,
    setSelectedLevels,
    selectedManagement,
    setSelectedManagement,
    maxDistanceFilter,
    setMaxDistanceFilter,
    maxDurationFilter,
    setMaxDurationFilter,
    filterMetric,
    setFilterMetric,
    showOnlyVacancies,
    setShowOnlyVacancies,
  } = useFilters();
  
  const { schools, loading } = useSchoolsData();
  // Escola em foco ("Ver no mapa" ou link `/?escola=<código>`): o endereço é a fonte da verdade
  const [searchParams, setSearchParams] = useSearchParams();
  const codigoEmFoco = searchParams.get("escola");
  const escolaEmFoco = useMemo(
    () => (codigoEmFoco ? schools.find((s) => s.id === codigoEmFoco && !!s.lat && !!s.lng) ?? null : null),
    [codigoEmFoco, schools],
  );

  // Código desconhecido (ou escola sem coordenada): abre o mapa normal e tira o parâmetro (só depois que as escolas chegaram)
  useEffect(() => {
    if (codigoEmFoco && schools.length > 0 && !escolaEmFoco) {
      setSearchParams((p) => { p.delete("escola"); return p; }, { replace: true });
    }
  }, [codigoEmFoco, schools.length, escolaEmFoco, setSearchParams]);
  // Link aberto de fora chega com o nome da escola no título da aba (prévia, api/_lib/previa.ts).
  // Sem foco, e ao sair do mapa, o título volta ao padrão de index.html
  useEffect(() => {
    if (!codigoEmFoco) document.title = TITULO_PADRAO;
    return () => { document.title = TITULO_PADRAO; };
  }, [codigoEmFoco]);
  const { isActive: hasCampaign } = useCampaign();
  const { favorites, toggleFavorite } = useFavorites();
  const { homeLocation, setHome, clearHome, hasHome } = useHomeLocation();
  const { isIOS, showIOSBanner, dismissIOSBanner } = usePWAInstallPrompt();
  
  // Calculate distances from home location to all schools (manual calculation)
  const { 
    schoolsWithDistances, 
    sortedSchools, 
    hasDistances,
    distanciasAproximadas,
    isCalculating,
    calculateAndCacheDistances,
    hasCachedDistances,
    clearDistances,
  } = useSchoolDistances(schools, homeLocation);

  const hasLevel = (school: School, level: SchoolLevel): boolean => {
    switch (level) {
      case "creche":
        return !!(school.bercario || school.infantil1 || school.infantil2);
      case "pre":
        return !!(school.pre1 || school.pre2);
      case "fundamental":
        return !!(school.ano1 || school.ano2 || school.ano3 || school.ano4 || school.ano5);
      default:
        return false;
    }
  };

  const hasAnyLevel = (school: School): boolean => {
    return !!(
      school.bercario || school.infantil1 || school.infantil2 ||
      school.pre1 || school.pre2 ||
      school.ano1 || school.ano2 || school.ano3 || school.ano4 || school.ano5
    );
  };

  // Calculate distance range for slider
  const distanceRange = useMemo(() => {
    if (!hasDistances || schoolsWithDistances.length === 0) {
      return { min: 0, max: 10 };
    }
    
    const distances = schoolsWithDistances
      .map(s => s.distanceInKm)
      .filter((d): d is number => d !== undefined);
    
    if (distances.length === 0) {
      return { min: 0, max: 10 };
    }
    
    const min = Math.min(...distances);
    const max = Math.max(...distances);
    
    return { 
      min: Math.floor(min * 10) / 10, // Round down to 1 decimal
      max: Math.ceil(max * 10) / 10   // Round up to 1 decimal
    };
  }, [schoolsWithDistances, hasDistances]);

  // Calculate duration range for slider
  const durationRange = useMemo(() => {
    if (!hasDistances || schoolsWithDistances.length === 0) {
      return { min: 0, max: 30 };
    }
    
    const durations = schoolsWithDistances
      .map(s => s.durationInMinutes)
      .filter((d): d is number => d !== undefined);
    
    if (durations.length === 0) {
      return { min: 0, max: 30 };
    }
    
    const min = Math.min(...durations);
    const max = Math.max(...durations);
    
    return { 
      min: Math.floor(min),
      max: Math.ceil(max)
    };
  }, [schoolsWithDistances, hasDistances]);

  // Calculate global histogram max for absolute scaling (using ALL schools, not filtered)
  const globalHistogramMax = useMemo(() => {
    if (!hasDistances || schoolsWithDistances.length === 0) {
      return 1;
    }

    const bucketCount = 25;
    const range = filterMetric === "distance" ? distanceRange : durationRange;
    const bucketSize = (range.max - range.min) / bucketCount;
    const bucketArray = new Array(bucketCount).fill(0);

    schoolsWithDistances.forEach((school) => {
      const value = filterMetric === "distance" ? school.distanceInKm : school.durationInMinutes;
      if (value !== undefined) {
        const bucketIndex = Math.min(
          Math.floor((value - range.min) / bucketSize),
          bucketCount - 1
        );
        if (bucketIndex >= 0) {
          bucketArray[bucketIndex]++;
        }
      }
    });

    return Math.max(...bucketArray, 1);
  }, [schoolsWithDistances, distanceRange, durationRange, filterMetric, hasDistances]);

  const { initializeDistanceFilters } = useFilters();

  useEffect(() => {
    initializeDistanceFilters(hasDistances);
  }, [hasDistances, initializeDistanceFilters]);

  // Master filtered list: applies Level, Management, and Campaign filters (NOT distance)
  // This represents "all eligible schools regardless of distance" for histogram and future UI counters
  const schoolsMatchingCriteria = useMemo(() => {
    let filtered = schoolsWithDistances;

    // Apply filters with exception rule
    filtered = filtered.filter((school) => {
      // Exception: Schools with NO levels are ALWAYS visible
      if (!hasAnyLevel(school)) {
        return true;
      }

      // For schools with levels, apply both filters
      const matchesLevel = selectedLevels.some((level) => hasLevel(school, level));
      
      const matchesManagement = selectedManagement.some((type) => {
        if (type === "prefeitura") {
          return !school.outsourced || school.outsourced.trim() === "";
        } else {
          return school.outsourced && school.outsourced.trim() !== "";
        }
      });

      return matchesLevel && matchesManagement;
    });

    // Apply campaign vacancy filter
    if (filtroVagasAtivo(showOnlyVacancies, hasCampaign)) {
      filtered = filtered.filter(temVaga);
    }

    return filtered;
  }, [schoolsWithDistances, selectedLevels, selectedManagement, showOnlyVacancies, hasCampaign]);

  const filteredSchools = useMemo(() => {
    let filtered = schoolsMatchingCriteria;

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (school) =>
          school.name.toLowerCase().includes(query) ||
          school.address.toLowerCase().includes(query) ||
          school.neighborhood.toLowerCase().includes(query)
      );
    }

    // Apply distance/duration filter (only when home location is set)
    if (hasDistances) {
      if (filterMetric === "distance" && maxDistanceFilter !== null) {
        filtered = filtered.filter((school) => {
          if (school.distanceInKm === undefined) return false;
          return school.distanceInKm <= maxDistanceFilter;
        });
      } else if (filterMetric === "time" && maxDurationFilter !== null) {
        filtered = filtered.filter((school) => {
          if (school.durationInMinutes === undefined) return false;
          return school.durationInMinutes <= maxDurationFilter;
        });
      }
    }

    return filtered;
  }, [searchQuery, schoolsMatchingCriteria, hasDistances, maxDistanceFilter, maxDurationFilter, filterMetric]);

  // Escola em foco escondida pelos filtros: entra no mapa mesmo assim, com pino igual aos demais
  const focoAcrescentado = !!escolaEmFoco && !filteredSchools.some((s) => s.id === escolaEmFoco.id);
  const escolasNoMapa = useMemo(() => {
    if (!focoAcrescentado || !escolaEmFoco) return filteredSchools;
    const comDistancia = schoolsWithDistances.find((s) => s.id === escolaEmFoco.id) ?? escolaEmFoco;
    return [...filteredSchools, comDistancia];
  }, [focoAcrescentado, escolaEmFoco, filteredSchools, schoolsWithDistances]);

  const encerrarFoco = () => {
    if (codigoEmFoco) setSearchParams((p) => { p.delete("escola"); return p; }, { replace: true });
  };

  const handleSearchChange = (value: string) => {
    if (!searchQuery.trim() && value.trim()) {
      setRetomarEnquadramento((n) => n + 1);
    }
    if (value !== searchQuery) encerrarFoco();
    setSearchQuery(value);
  };

  useEffect(() => {
    setRetomarEnquadramento((n) => n + 1);
  }, [selectedLevels, selectedManagement, showOnlyVacancies, maxDistanceFilter, maxDurationFilter, filterMetric]);

  // Mudar qualquer filtro encerra o foco. Comparação por assinatura (o efeito acima também roda na montagem)
  const assinaturaFiltros = JSON.stringify([
    selectedLevels, selectedManagement, showOnlyVacancies, maxDistanceFilter, maxDurationFilter, filterMetric,
  ]);
  const assinaturaNoFocoRef = useRef<string | null>(null);
  useEffect(() => {
    if (!codigoEmFoco) {
      assinaturaNoFocoRef.current = null;
    } else if (assinaturaNoFocoRef.current === null) {
      assinaturaNoFocoRef.current = assinaturaFiltros;
    } else if (assinaturaNoFocoRef.current !== assinaturaFiltros) {
      setSearchParams((p) => { p.delete("escola"); return p; }, { replace: true });
    }
  }, [codigoEmFoco, assinaturaFiltros, setSearchParams]);

  // Abrir os detalhes (busca, marcador ou escola próxima) enquadra a escola no mapa.
  // Abrir outra escola encerra o foco; abrir a própria escola em foco, não
  const handleSelectSchool = (school: School) => {
    if (school.id !== codigoEmFoco) encerrarFoco();
    setSelectedSchool(school);
  };

  // "Ver no mapa" no detalhe aberto pelo próprio mapa: fecha o detalhe e põe a escola em foco
  const handleVerNoMapa = (school: School) => {
    setSelectedSchool(null);
    setSearchParams((p) => { p.set("escola", school.id); return p; }, { replace: true });
  };

  const handleFilterClick = () => {
    setShowFilterDrawer(true);
  };

  const handleShowVacanciesFromBanner = () => {
    setShowOnlyVacancies(true);
    setShowFilterDrawer(true);
  };

  return (
    <div className="flex flex-col h-screen bg-background overflow-hidden md:ml-16">
      {loading && (
        <div className="flex items-center justify-center flex-1">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Carregando escolas...</p>
          </div>
        </div>
      )}

      {!loading && (
        <>
          {/* Aviso de vagas abertas: abre sozinho uma vez */}
          <CampaignBanner
            aberto={avisoAberto}
            onFechar={() => setAvisoAberto(false)}
            onShowVacancies={handleShowVacanciesFromBanner}
          />

          {/* Floating Search Bar and Action Chips */}
          <div className="absolute top-4 left-4 right-4 md:left-20 z-50 flex flex-col md:flex-row gap-3 md:items-start">
            <SearchBar
              value={searchQuery} 
              onChange={handleSearchChange}
              schools={schools}
              onSelectSchool={handleSelectSchool}
            />
            <ActionChips
              hasHome={hasHome}
              homeAddress={homeLocation?.address}
              onHomeClick={() => setShowHomeInput(true)}
              onFilterClick={handleFilterClick}
              hasActiveFilters={
                selectedLevels.length < 3 || 
                selectedManagement.length < 2 ||
                (hasDistances && filterMetric === "distance" && maxDistanceFilter !== null && maxDistanceFilter < distanceRange.max) ||
                (hasDistances && filterMetric === "time" && maxDurationFilter !== null && maxDurationFilter < durationRange.max) ||
                showOnlyVacancies
              }
            />
          </div>

          {/* Map View - Full Screen */}
          <div className="relative flex-1 w-full h-full" data-tour="area-mapa">
            <MapView
              schools={escolasNoMapa}
              favorites={favorites}
              onToggleFavorite={toggleFavorite}
              selectedSchool={selectedSchool}
              onSchoolClick={handleSelectSchool}
              retomarEnquadramento={retomarEnquadramento}
              homeLocation={homeLocation}
              isActive={true}
              escolaEmFoco={escolaEmFoco}
              onFocoForaDoEnquadramento={encerrarFoco}
            />
          </div>

          <Tour />
        </>
      )}

      {/* Home Location Input - Always mounted, controlled by showHomeInput state */}
      {showHomeInput && (
        <HomeLocationInput
          onLocationSelected={(location) => {
            setHome(location);
          }}
          onClose={() => setShowHomeInput(false)}
          homeLocation={homeLocation}
          onClearLocation={() => {
            clearHome();
            clearDistances();
            setShowHomeInput(false);
          }}
          onCalculateDistances={calculateAndCacheDistances}
          isCalculating={isCalculating}
          hasCachedDistances={hasCachedDistances}
          distanciasAproximadas={distanciasAproximadas}
        />
      )}

      {/* School Detail Modal - Always mounted, controlled by open prop */}
      <SchoolDetailModal
        school={selectedSchool}
        isFavorite={selectedSchool ? favorites.includes(selectedSchool.id) : false}
        onToggleFavorite={() => selectedSchool && toggleFavorite(selectedSchool.id)}
        onClose={() => setSelectedSchool(null)}
        homeLocation={homeLocation}
        schools={schools}
        onSelectSchool={handleSelectSchool}
        onVerNoMapa={handleVerNoMapa}
      />

      {/* Filter Drawer */}
      <FilterDrawer
        open={showFilterDrawer}
        onOpenChange={setShowFilterDrawer}
        selectedLevels={selectedLevels}
        onLevelsChange={setSelectedLevels}
        selectedManagement={selectedManagement}
        onManagementChange={setSelectedManagement}
        schoolCount={filteredSchools.length}
        hasHomeLocation={hasHome}
        minDistance={distanceRange.min}
        maxDistance={distanceRange.max}
        selectedDistance={maxDistanceFilter ?? distanceRange.max}
        onDistanceChange={setMaxDistanceFilter}
        schoolDistances={schoolsMatchingCriteria
          .map(s => s.distanceInKm)
          .filter((d): d is number => d !== undefined)}
        minDuration={durationRange.min}
        maxDuration={durationRange.max}
        selectedDuration={maxDurationFilter ?? durationRange.max}
        onDurationChange={setMaxDurationFilter}
        schoolDurations={schoolsMatchingCriteria
          .map(s => s.durationInMinutes)
          .filter((d): d is number => d !== undefined)}
        globalHistogramMax={globalHistogramMax}
        filterMetric={filterMetric}
        onMetricChange={setFilterMetric}
        showOnlyVacancies={showOnlyVacancies}
        onVacanciesChange={setShowOnlyVacancies}
      />

      {/* Filter Toast - Shows active filter count */}
      <FilterToast
        schoolCount={filteredSchools.length}
        acrescentadas={focoAcrescentado ? 1 : 0}
        hasActiveFilters={
          selectedLevels.length < 3 ||
          selectedManagement.length < 2 ||
          (hasDistances && filterMetric === "distance" && maxDistanceFilter !== null && maxDistanceFilter < distanceRange.max) ||
          (hasDistances && filterMetric === "time" && maxDurationFilter !== null && maxDurationFilter < durationRange.max) ||
          showOnlyVacancies
        }
      />

      {/* iOS Install Banner */}
      {isIOS && showIOSBanner && (
        <IOSInstallBanner onDismiss={dismissIOSBanner} />
      )}
    </div>
  );
};

export default Index;
