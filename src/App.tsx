import { useEffect, useMemo, useRef, useState } from "react";
import {
  CATEGORY_LABEL_KEY,
  EFFORT_SOURCE_KEY,
  EQUIPMENT_GUIDES,
  EXERCISES,
  filterExercises,
  GOALS,
  HOT_QUERIES,
  UI_DICT,
} from "./data/exercises";
import { RigStage } from "./three/RigStage";
import type {
  AnatomyCalloutPin,
  AnatomyDisplayMode,
  CameraPresetId,
  EquipmentId,
  GoalId,
  HeatViewMode,
  LangCode,
  LiveMuscleMetric,
  MuscleRole,
  PickedStructureInfo,
  RigQualityMode,
  TrackedMuscleDetail,
} from "./types/exercise";

const LANG_STORAGE_KEY = "moveright.lang";

function getInitialLang(): LangCode {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === "zh-CN" || saved === "zh-TW" || saved === "en") return saved;
  } catch {
    // Ignore storage access errors
  }
  return "zh-CN";
}

export function App() {
  const [lang, setLang] = useState<LangCode>(getInitialLang);
  const [query, setQuery] = useState("");
  const [selectedGoals, setSelectedGoals] = useState<Set<GoalId>>(() => new Set());
  const [selectedEquips, setSelectedEquips] = useState<Set<EquipmentId>>(() => new Set());
  const [focusedEquipInfo, setFocusedEquipInfo] = useState<EquipmentId | null>(null);
  const [selectedId, setSelectedId] = useState<string>(EXERCISES[0].id);

  const [isMistake, setIsMistake] = useState(false);
  const [activeMistakeIdx, setActiveMistakeIdx] = useState(0);
  const [heatViewMode, setHeatViewMode] = useState<HeatViewMode>("effort");
  const [anatomyMode, setAnatomyMode] = useState<AnatomyDisplayMode>("muscles");
  const [qualityMode, setQualityMode] = useState<RigQualityMode>("lite");
  const [qualityLoading, setQualityLoading] = useState(false);
  const [showArrows, setShowArrows] = useState(true);
  const [steamEnabled, setSteamEnabled] = useState(true);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false
  );
  const [showLatin, setShowLatin] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1.0);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [scrubProgress, setScrubProgress] = useState(0);
  const [activeCam, setActiveCam] = useState<CameraPresetId>("hero45");

  const [expandAllMuscles, setExpandAllMuscles] = useState(false);
  const [focusedKey, setFocusedKey] = useState<string | null>(null);
  const [trackedMuscles, setTrackedMuscles] = useState<TrackedMuscleDetail[]>([]);
  const [calloutPins, setCalloutPins] = useState<AnatomyCalloutPin[]>([]);

  const [showWorkoutModal, setShowWorkoutModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pullupBarError, setPullupBarError] = useState<string | null>(null);
  const [retryingProp, setRetryingProp] = useState(false);
  const [clipError, setClipError] = useState<string | null>(null);
  const [retryingClip, setRetryingClip] = useState(false);
  const [curvesError, setCurvesError] = useState<string | null>(null);
  const [retryingCurves, setRetryingCurves] = useState(false);
  const [qualityError, setQualityError] = useState<string | null>(null);
  const [hoveredPart, setHoveredPart] = useState<PickedStructureInfo | null>(null);
  const [liveMetrics, setLiveMetrics] = useState<Record<string, LiveMuscleMetric>>({});

  const stageMountRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<RigStage | null>(null);

  const ui = UI_DICT[lang];

  const matchedExercises = useMemo(
    () => filterExercises(EXERCISES, query, selectedGoals, selectedEquips),
    [query, selectedGoals, selectedEquips]
  );

  const currentExercise = useMemo(() => {
    const found = matchedExercises.find((e) => e.id === selectedId);
    return found ?? matchedExercises[0] ?? EXERCISES[0];
  }, [matchedExercises, selectedId]);

  const hasActiveFilters =
    query.trim().length > 0 || selectedGoals.size > 0 || selectedEquips.size > 0;

  const activeMistake =
    currentExercise.motion.mistakes[activeMistakeIdx] ?? currentExercise.motion.mistakes[0] ?? null;

  useEffect(() => {
    document.title = `MoveRight — ${UI_DICT[lang].subtitle}`;
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage access errors
    }
  }, [lang]);

  // Mount real Three.js human-muscle-rig stage once
  useEffect(() => {
    const el = stageMountRef.current;
    if (!el) return;
    let cancelled = false;
    const stage = new RigStage(el, {
      onLoaded: () => {
        if (cancelled) return;
        setLoading(false);
        setLoadError(null);
      },
      onError: (msg) => {
        if (cancelled) return;
        setLoading(false);
        setLoadError(msg);
      },
      onPhaseChange: (idx, prog) => {
        if (!cancelled) {
          setPhaseIdx(idx);
          setScrubProgress(prog);
        }
      },
      onProgressUpdate: (prog) => {
        if (!cancelled) setScrubProgress(prog);
      },
      onPlayStateChange: (playing) => {
        if (!cancelled) setIsPlaying(playing);
      },
      onStructureHover: (info) => {
        if (!cancelled) setHoveredPart(info);
      },
      onMetricsUpdate: (metrics) => {
        if (!cancelled) setLiveMetrics(metrics);
      },
      onTrackedMusclesUpdate: (list) => {
        if (!cancelled) setTrackedMuscles(list);
      },
      onCalloutPinsUpdate: (pins) => {
        if (!cancelled) setCalloutPins(pins);
      },
      onPropStatusChange: (prop, status, message) => {
        if (cancelled || prop !== "pullup_bar") return;
        setPullupBarError(status === "error" ? (message ?? "Load failed") : null);
      },
      onClipStatusChange: (_clipUrl, status, message) => {
        if (cancelled) return;
        if (status === "error") setClipError(message ?? "Clip load failed");
        else setClipError(null);
      },
      onCurvesStatusChange: (status, message) => {
        if (cancelled) return;
        if (status === "error") setCurvesError(message ?? "Curves load failed");
        else setCurvesError(null);
      },
      onQualityChange: (mode, isLoading) => {
        if (cancelled) return;
        setQualityMode(mode);
        setQualityLoading(isLoading);
      },
      onQualityError: (message) => {
        if (cancelled) return;
        setQualityError(message);
      },
      onAnatomyModeChange: (mode) => {
        if (cancelled) return;
        setAnatomyMode(mode);
      },
    });
    stageRef.current = stage;
    stage.setReducedMotion(reducedMotion);
    stage.setSteamEnabled(steamEnabled);
    stage.init().then(() => {
      if (!cancelled) {
        stage.setExercise(EXERCISES[0], true);
      }
    });
    return () => {
      cancelled = true;
      stage.dispose();
      stageRef.current = null;
    };
  }, []);

  // Track prefers-reduced-motion dynamically (one of the 4 automatic steam dismissal gates)
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    setReducedMotion(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Sync selected exercise to 3D rig
  useEffect(() => {
    if (!stageRef.current || loading) return;
    const nextHeatMode: HeatViewMode =
      currentExercise.effortSource === "unavailable" ? "stretch" : "effort";
    setHeatViewMode(nextHeatMode);
    setActiveCam(currentExercise.defaultCamera);
    setIsMistake(false);
    setActiveMistakeIdx(0);
    setExpandAllMuscles(false);
    setFocusedKey(null);
    setClipError(null);

    stageRef.current.setHeatViewMode(nextHeatMode);
    stageRef.current.setMistakeMode(false, 0);
    stageRef.current.setFocusedMuscles(null);
    stageRef.current.setExercise(currentExercise, true);
  }, [currentExercise, loading]);

  useEffect(() => {
    stageRef.current?.setMistakeMode(isMistake, activeMistakeIdx);
  }, [isMistake, activeMistakeIdx]);

  useEffect(() => {
    stageRef.current?.setHeatViewMode(heatViewMode);
  }, [heatViewMode]);

  useEffect(() => {
    stageRef.current?.setAnatomyMode(anatomyMode);
  }, [anatomyMode]);

  const handleToggleQuality = () => {
    if (!stageRef.current || qualityLoading) return;
    const next: RigQualityMode = qualityMode === "lite" ? "hd" : "lite";
    if (next === "lite" && anatomyMode !== "muscles") {
      setAnatomyMode("muscles");
    }
    void stageRef.current.setQualityMode(next);
  };

  useEffect(() => {
    stageRef.current?.setShowArrows(showArrows);
  }, [showArrows]);

  useEffect(() => {
    stageRef.current?.setShowAnatomyPins(showLatin);
  }, [showLatin]);

  useEffect(() => {
    stageRef.current?.setSteamEnabled(steamEnabled);
  }, [steamEnabled]);

  useEffect(() => {
    stageRef.current?.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  const isPropDegraded = currentExercise.prop === "pullup_bar" && Boolean(pullupBarError);
  const isClipDegraded = currentExercise.motion.kind === "baked_clip" && Boolean(clipError);

  useEffect(() => {
    stageRef.current?.setPlaying(isPlaying && !isPropDegraded && !isClipDegraded);
  }, [isPlaying, isPropDegraded, isClipDegraded]);

  useEffect(() => {
    stageRef.current?.setSpeed(speed);
  }, [speed]);

  const handleRetryPullupBar = async () => {
    if (!stageRef.current || retryingProp) return;
    setRetryingProp(true);
    try {
      await stageRef.current.retryPullupBar();
    } finally {
      setRetryingProp(false);
    }
  };

  const handleRetryBakedClip = async () => {
    if (!stageRef.current || retryingClip) return;
    setRetryingClip(true);
    try {
      await stageRef.current.retryBakedClip();
    } finally {
      setRetryingClip(false);
    }
  };

  const handleRetryCurves = async () => {
    if (!stageRef.current || retryingCurves) return;
    setRetryingCurves(true);
    try {
      await stageRef.current.retryCurves();
    } finally {
      setRetryingCurves(false);
    }
  };

  const handleRetryQualityHd = async () => {
    if (!stageRef.current || qualityLoading) return;
    setQualityError(null);
    await stageRef.current.setQualityMode("hd");
  };

  const toggleFocusMuscles = (key: string, ids: string[]) => {
    if (focusedKey === key) {
      setFocusedKey(null);
      stageRef.current?.setFocusedMuscles(null);
    } else {
      setFocusedKey(key);
      stageRef.current?.setFocusedMuscles(ids);
    }
  };

  const clearFocusMuscles = () => {
    setFocusedKey(null);
    stageRef.current?.setFocusedMuscles(null);
  };

  const toggleGoal = (g: GoalId) => {
    setSelectedGoals((prev) => {
      const next = new Set(prev);
      if (next.has(g)) next.delete(g);
      else next.add(g);
      return next;
    });
  };

  const toggleEquip = (eq: EquipmentId) => {
    setFocusedEquipInfo((prev) => (prev === eq ? null : eq));
    if (EQUIPMENT_GUIDES[eq].comingSoon) return;
    setSelectedEquips((prev) => {
      const next = new Set(prev);
      if (next.has(eq)) next.delete(eq);
      else next.add(eq);
      return next;
    });
  };

  const resetAll = () => {
    setQuery("");
    setSelectedGoals(new Set());
    setSelectedEquips(new Set());
    setFocusedEquipInfo(null);
  };

  const equipCardInfo = focusedEquipInfo ? EQUIPMENT_GUIDES[focusedEquipInfo] : null;
  const roleLabelMap: Record<MuscleRole, string> = {
    drive: ui.roleDrive,
    assist: ui.roleAssist,
    hold: ui.roleHold,
    minor: ui.roleMinor,
    stretch: ui.roleStretch,
  };

  const isStaticPose =
    currentExercise.motion.kind === "static_pose" ||
    (currentExercise.motion.kind === "baked_clip" &&
      Boolean(currentExercise.motion.isStaticHold));

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <svg
            className="brand-mark"
            viewBox="0 0 24 24"
            width="22"
            height="22"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M4 17L9 7l5 10 3-6 3 6" />
          </svg>
          <span className="brand-name">MoveRight</span>
          <span className="brand-sub">{ui.subtitle}</span>
        </div>

        <nav className="mode-switch" aria-label="Mode">
          <button className="mode-btn active" type="button">
            {ui.modeAnalyze}
          </button>
          <button
            className="mode-btn"
            type="button"
            onClick={() => setShowWorkoutModal(true)}
          >
            <span>{ui.modeWorkout}</span>
            <span className="soon-tag">{ui.soon}</span>
          </button>
        </nav>

        <div className="search-wrap">
          <svg
            className="search-icon"
            viewBox="0 0 20 20"
            width="14"
            height="14"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <circle cx="9" cy="9" r="6" />
            <path d="M13.5 13.5L17 17" strokeLinecap="round" />
          </svg>
          <input
            className="search-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={ui.searchPlaceholder}
            aria-label={ui.searchPlaceholder}
          />
          {query && (
            <button
              className="search-clear"
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
            >
              ×
            </button>
          )}
        </div>

        <div className="topbar-right">
          <select
            className="lang-select"
            value={lang}
            onChange={(e) => setLang(e.target.value as LangCode)}
            aria-label="Language"
          >
            <option value="zh-CN">简体中文</option>
            <option value="zh-TW">繁體中文</option>
            <option value="en">English</option>
          </select>
        </div>
      </header>

      <main className="workspace">
        {/* Left Sidebar: Search Presets, Filters & Verified Exercise Catalog */}
        <aside className="left-panel">
          <div className="filter-section">
            <div className="section-label">
              <span>{ui.hotTitle}</span>
              {hasActiveFilters && (
                <button className="reset-link" type="button" onClick={resetAll}>
                  {ui.resetAll}
                </button>
              )}
            </div>
            <div className="chip-row">
              {HOT_QUERIES.map((hq) => (
                <button
                  key={hq.query}
                  type="button"
                  className={`chip ${query === hq.query ? "active" : ""}`}
                  onClick={() => setQuery((prev) => (prev === hq.query ? "" : hq.query))}
                >
                  {hq.label[lang]}
                </button>
              ))}
            </div>

            <div className="section-label">{ui.goalTitle}</div>
            <div className="chip-row">
              {GOALS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  className={`chip ${selectedGoals.has(g.id) ? "active" : ""}`}
                  onClick={() => toggleGoal(g.id)}
                >
                  {g.label[lang]}
                </button>
              ))}
            </div>

            <div className="section-label">{ui.equipTitle}</div>
            <div className="chip-row">
              {(Object.keys(EQUIPMENT_GUIDES) as EquipmentId[]).map((eqId) => {
                const eq = EQUIPMENT_GUIDES[eqId];
                return (
                  <button
                    key={eqId}
                    type="button"
                    className={`chip ${selectedEquips.has(eqId) ? "active" : ""} ${
                      eq.comingSoon ? "chip-muted" : ""
                    }`}
                    onClick={() => toggleEquip(eqId)}
                  >
                    {eq.name[lang]}
                    {eq.comingSoon ? ` · ${ui.comingSoonTag}` : ""}
                  </button>
                );
              })}
            </div>
          </div>

          {equipCardInfo && (
            <div className="equip-note">
              <div className="equip-note-head">
                <strong>{equipCardInfo.name[lang]}</strong>
                <button
                  type="button"
                  className="equip-note-close"
                  onClick={() => setFocusedEquipInfo(null)}
                  aria-label="Close equipment note"
                >
                  ×
                </button>
              </div>
              <p>{equipCardInfo.summary[lang]}</p>
            </div>
          )}

          <div className="catalog-head">
            <span>{ui.verifiedCount}</span>
            <span className="catalog-count">
              {matchedExercises.length} / {EXERCISES.length}
            </span>
          </div>

          <div className="exercise-list">
            {matchedExercises.length === 0 ? (
              <div className="empty-state">
                <div className="empty-title">{ui.emptyTitle}</div>
                <div className="empty-sub">{ui.emptySub}</div>
                <button className="empty-btn" type="button" onClick={resetAll}>
                  {ui.emptyReset}
                </button>
              </div>
            ) : (
              matchedExercises.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  className={`exercise-card ${ex.id === currentExercise.id ? "selected" : ""}`}
                  onClick={() => setSelectedId(ex.id)}
                >
                  <div className="ex-head">
                    <span className="ex-title">{ex.name[lang]}</span>
                    <span className="ex-badges">
                      <span className={`cat-badge cat-${ex.category}`}>
                        {ui[CATEGORY_LABEL_KEY[ex.category]]}
                      </span>
                      <span className="ex-equip">
                        {EQUIPMENT_GUIDES[ex.equipment].name[lang]}
                      </span>
                    </span>
                  </div>
                  <div className="ex-meta">
                    {ex.level[lang]} · {ex.effects.slice(0, 2).map((e) => e[lang]).join(" / ")}
                  </div>
                </button>
              ))
            )}
          </div>
        </aside>

        {/* Center: Real Three.js 3D Anatomical Muscle Rig Stage */}
        <section className="stage-wrap">
          <div className="viewport-host">
            <div className="three-canvas-mount" ref={stageMountRef} />

            {/* True 3D Anatomy Callout Pins Layer (visible when "解剖术语" is active) */}
            {showLatin && calloutPins.length > 0 && (() => {
              const pinW = (stageMountRef.current?.clientWidth ?? 600) <= 480 ? 116 : 146;
              return (
              <div className="callout-overlay" aria-label="3D Anatomy Labels">
                <svg className="callout-svg" aria-hidden="true">
                  {calloutPins.map((pin) => {
                    const isPinFocused = focusedKey === `group:${pin.key}`;
                    const lineEndX = pin.side === "left" ? pin.labelX + pinW : pin.labelX - pinW;
                    return (
                      <g key={pin.key} className={`callout-group role-${pin.role}`}>
                        <line
                          x1={pin.anchorX}
                          y1={pin.anchorY}
                          x2={lineEndX}
                          y2={pin.labelY}
                          className={`callout-line ${isPinFocused ? "focused" : ""}`}
                        />
                        <circle
                          cx={pin.anchorX}
                          cy={pin.anchorY}
                          r={isPinFocused ? 4.5 : 3.5}
                          className={`callout-dot role-${pin.role}`}
                        />
                      </g>
                    );
                  })}
                </svg>

                {calloutPins.map((pin) => {
                  const isPinFocused = focusedKey === `group:${pin.key}`;
                  const metricText =
                    heatViewMode === "stretch"
                      ? pin.stretchRatio !== null
                        ? `${pin.stretchRatio.toFixed(2)}×`
                        : ui.noStretchData
                      : pin.effort !== null
                        ? `${pin.effort}%`
                        : pin.stretchRatio !== null
                          ? `${pin.stretchRatio.toFixed(2)}×`
                          : "";
                  return (
                    <button
                      key={pin.key}
                      type="button"
                      className={`callout-pin side-${pin.side} role-${pin.role} ${
                        isPinFocused ? "focused" : ""
                      }`}
                      style={{
                        width: `${pinW}px`,
                        top: `${pin.labelY}px`,
                        left: pin.side === "left" ? `${pin.labelX}px` : "auto",
                        right: pin.side === "right" ? "12px" : "auto",
                      }}
                      onClick={() => toggleFocusMuscles(`group:${pin.key}`, pin.muscleIds)}
                    >
                      <span className="callout-anatomy">{pin.anatomy}</span>
                      <span className="callout-sub">
                        <span>{pin.plain[lang].split("（")[0]}</span>
                        {metricText && <strong className="callout-val">{metricText}</strong>}
                      </span>
                    </button>
                  );
                })}
              </div>
              );
            })()}

            {loading && <div className="loading-overlay">{ui.loadingModel}</div>}
            {loadError && (
              <div className="loading-overlay loading-error">
                3D 模型加载失败：{loadError}
              </div>
            )}

            <div className="stage-top-stack">
              <div className="stage-top-bar">
                <div className="stage-left-controls">
                  <div className="segmented">
                    <button
                      type="button"
                      className={`seg-btn correct ${!isMistake ? "active" : ""}`}
                      onClick={() => setIsMistake(false)}
                    >
                      {ui.correctBtn}
                    </button>
                    <button
                      type="button"
                      className={`seg-btn mistake ${isMistake ? "active" : ""}`}
                      disabled={currentExercise.motion.mistakes.length === 0}
                      onClick={() => setIsMistake(true)}
                    >
                      {ui.mistakeBtn}
                    </button>
                  </div>

                  <div className="segmented view-mode-seg">
                    <button
                      type="button"
                      className={`seg-btn effort ${heatViewMode === "effort" ? "active" : ""}`}
                      disabled={currentExercise.effortSource === "unavailable"}
                      onClick={() => setHeatViewMode("effort")}
                    >
                      {ui.viewEffortBtn}
                    </button>
                    <button
                      type="button"
                      className={`seg-btn stretch ${heatViewMode === "stretch" ? "active" : ""}`}
                      onClick={() => setHeatViewMode("stretch")}
                    >
                      {ui.viewStretchBtn}
                    </button>
                  </div>
                </div>

                <div className="stage-tools">
                  {currentExercise.category !== "stretch" && (
                    <button
                      type="button"
                      className={`tool-btn ${showArrows ? "active" : ""}`}
                      onClick={() => setShowArrows((v) => !v)}
                    >
                      {ui.arrowsBtn}
                    </button>
                  )}
                  {currentExercise.steamPilot && (
                    <button
                      type="button"
                      data-testid="steam-toggle-btn"
                      aria-pressed={steamEnabled}
                      className={`tool-btn steam-btn ${steamEnabled ? "active" : ""}`}
                      onClick={() => setSteamEnabled((v) => !v)}
                    >
                      {ui.steamBtn}
                    </button>
                  )}
                  <div className="segmented anatomy-mode-seg" role="group" aria-label={ui.xrayBtn}>
                    <button
                      type="button"
                      data-testid="layer-muscles-btn"
                      aria-pressed={anatomyMode === "muscles"}
                      className={`seg-btn ${anatomyMode === "muscles" ? "active" : ""}`}
                      onClick={() => setAnatomyMode("muscles")}
                    >
                      {ui.layerMuscles}
                    </button>
                    <button
                      type="button"
                      data-testid="layer-xray-btn"
                      aria-pressed={anatomyMode === "xray"}
                      className={`seg-btn ${anatomyMode === "xray" ? "active" : ""}`}
                      onClick={() => setAnatomyMode("xray")}
                    >
                      {ui.layerXray}
                    </button>
                    <button
                      type="button"
                      data-testid="layer-bones-btn"
                      aria-pressed={anatomyMode === "bones_only"}
                      className={`seg-btn ${anatomyMode === "bones_only" ? "active" : ""}`}
                      onClick={() => setAnatomyMode("bones_only")}
                    >
                      {ui.layerBones}
                    </button>
                  </div>
                  <button
                    type="button"
                    data-testid="quality-toggle-btn"
                    className={`tool-btn ${qualityMode === "hd" ? "active" : ""}`}
                    disabled={qualityLoading}
                    onClick={handleToggleQuality}
                    title={qualityMode === "lite" ? "39k tris → 207k tris" : "207k tris → 39k tris"}
                  >
                    {qualityLoading
                      ? ui.qualityLoading
                      : qualityMode === "hd"
                        ? ui.qualityHd
                        : ui.qualityLite}
                  </button>
                  <button
                    type="button"
                    className={`tool-btn ${showLatin ? "active" : ""}`}
                    onClick={() => setShowLatin((v) => !v)}
                  >
                    {ui.latinBtn}
                  </button>
                  <button
                    type="button"
                    className="tool-btn"
                    onClick={() => stageRef.current?.resetView()}
                  >
                    {ui.resetViewBtn}
                  </button>
                </div>
              </div>

              {isMistake && activeMistake && (
                <div className="mistake-panel">
                  <div className="mistake-chips" role="tablist" aria-label={ui.mistakeBtn}>
                    {currentExercise.motion.mistakes.map((mv, idx) => (
                      <button
                        key={mv.id}
                        type="button"
                        role="tab"
                        aria-selected={activeMistakeIdx === idx}
                        className={`mistake-chip ${activeMistakeIdx === idx ? "active" : ""}`}
                        onClick={() => setActiveMistakeIdx(idx)}
                      >
                        {idx + 1}. {mv.label[lang]}
                      </button>
                    ))}
                  </div>
                  <div className="mistake-banner">
                    <div className="mistake-summary-line">{activeMistake.summary[lang]}</div>
                    <div className="mistake-cue-line">
                      <strong>{ui.mistakeCuePrefix}</strong>
                      {activeMistake.cue[lang]}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {isPropDegraded && (
              <div className="prop-degraded-overlay" role="alert">
                <div className="prop-degraded-box">
                  <div className="prop-degraded-title">{ui.propErrorTitle}</div>
                  <p className="prop-degraded-body">{ui.propErrorBody}</p>
                  <div className="prop-degraded-err">{pullupBarError}</div>
                  <button
                    type="button"
                    className="modal-btn"
                    disabled={retryingProp}
                    onClick={handleRetryPullupBar}
                  >
                    {retryingProp ? ui.propRetrying : ui.propRetryBtn}
                  </button>
                </div>
              </div>
            )}

            {isClipDegraded && (
              <div className="prop-degraded-overlay" role="alert">
                <div className="prop-degraded-box">
                  <div className="prop-degraded-title">{ui.clipErrorTitle}</div>
                  <p className="prop-degraded-body">{ui.clipErrorBody}</p>
                  <div className="prop-degraded-err">{clipError}</div>
                  <button
                    type="button"
                    className="modal-btn"
                    disabled={retryingClip}
                    onClick={handleRetryBakedClip}
                  >
                    {retryingClip ? ui.propRetrying : ui.clipRetryBtn}
                  </button>
                </div>
              </div>
            )}

            {curvesError && (
              <div className="stage-alert-banner" role="alert" data-testid="curves-error-banner">
                <span>
                  <strong>{ui.curvesErrorTitle}</strong> · {ui.curvesErrorBody} ({curvesError})
                </span>
                <button
                  type="button"
                  className="tool-btn"
                  disabled={retryingCurves}
                  onClick={handleRetryCurves}
                >
                  {retryingCurves ? ui.propRetrying : ui.curvesRetryBtn}
                </button>
              </div>
            )}

            {qualityError && (
              <div className="stage-alert-banner" role="alert" data-testid="quality-error-banner">
                <span>
                  <strong>{ui.qualityErrorTitle}</strong> ({qualityError})
                </span>
                <button
                  type="button"
                  className="tool-btn"
                  disabled={qualityLoading}
                  onClick={handleRetryQualityHd}
                >
                  {qualityLoading ? ui.propRetrying : ui.qualityRetryBtn}
                </button>
              </div>
            )}

            {hoveredPart && (
              <div className="hover-readout">
                <div className="hover-name">
                  <strong>{hoveredPart.enName}</strong>
                  {hoveredPart.role && (
                    <span className={`role-tag role-${hoveredPart.role}`}>
                      {roleLabelMap[hoveredPart.role]}
                    </span>
                  )}
                </div>
                {hoveredPart.latinName && (
                  <div className="hover-latin">{hoveredPart.latinName}</div>
                )}
                <div className="hover-stats">
                  <span>
                    {ui.effortLabel}:{" "}
                    {hoveredPart.effort !== null ? `${hoveredPart.effort}%` : ui.noData}
                  </span>
                  <span>
                    {ui.stretchLabel}:{" "}
                    {hoveredPart.stretchRatio !== null
                      ? `${hoveredPart.stretchRatio.toFixed(2)}×`
                      : ui.noStretchData}
                  </span>
                </div>
                <div className="hover-note">{ui.hoverEstimateNote}</div>
              </div>
            )}

            <div className="stage-bottom-bar">
              <div className="legend-group">
                <div className="heat-legend">
                  {heatViewMode === "stretch" ? (
                    <span>
                      <i className="dot" style={{ background: "var(--muscle-stretch)" }} />
                      {ui.legStretch}
                    </span>
                  ) : (
                    <>
                      <span>
                        <i className="dot" style={{ background: "var(--muscle-drive)" }} />
                        {ui.legDrive}
                      </span>
                      <span>
                        <i className="dot" style={{ background: "var(--muscle-assist)" }} />
                        {ui.legAssistHold}
                      </span>
                      <span>
                        <i className="dot" style={{ background: "var(--muscle-minor)" }} />
                        {ui.legMinor}
                      </span>
                    </>
                  )}
                </div>
                <span className="gesture-hint">{ui.gestureHint}</span>
              </div>

              <div className="camera-presets">
                {(
                  [
                    ["front", ui.camFront],
                    ["hero45", ui.camHero45],
                    ["side", ui.camSide],
                    ["back", ui.camBack],
                  ] as [CameraPresetId, string][]
                ).map(([cid, label]) => (
                  <button
                    key={cid}
                    type="button"
                    className={`cam-btn ${activeCam === cid ? "active" : ""}`}
                    onClick={() => {
                      setActiveCam(cid);
                      stageRef.current?.setCameraPreset(cid);
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="player-bar">
            {isStaticPose ? (
              <div className="static-player-row">
                <span className="static-badge">
                  {currentExercise.category === "stretch" ? ui.stretchPoseNote : ui.staticHoldNote}
                </span>
                <div className="static-steps">
                  {currentExercise.breathPhases.map((bp) => (
                    <span key={bp.en} className="static-step-pill">
                      {bp[lang]}
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  className="play-btn"
                  onClick={() => setIsPlaying((p) => !p)}
                  aria-label={isPlaying ? "Pause" : "Play"}
                >
                  {isPlaying ? (
                    <svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor">
                      <rect x="3" y="2.5" width="3.5" height="11" rx="1" />
                      <rect x="9.5" y="2.5" width="3.5" height="11" rx="1" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor">
                      <path d="M4 2.5l9.5 5.5L4 13.5V2.5z" />
                    </svg>
                  )}
                </button>

                <div className="phases">
                  {currentExercise.breathPhases.map((bp, idx) => (
                    <button
                      key={bp.en}
                      type="button"
                      className={`phase-btn ${phaseIdx === idx ? "active" : ""}`}
                      onClick={() => stageRef.current?.seekToPhase(idx)}
                    >
                      {bp[lang]}
                    </button>
                  ))}
                </div>

                <input
                  type="range"
                  min={0}
                  max={1000}
                  step={1}
                  value={Math.round(scrubProgress * 1000)}
                  className="timeline-scrubber"
                  data-testid="timeline-scrubber"
                  aria-label="Timeline Scrubber"
                  onPointerDown={() => stageRef.current?.setScrubbing(true)}
                  onPointerUp={() => stageRef.current?.setScrubbing(false)}
                  onPointerCancel={() => stageRef.current?.setScrubbing(false)}
                  onBlur={() => stageRef.current?.setScrubbing(false)}
                  onChange={(e) => {
                    const p = Number(e.target.value) / 1000;
                    setScrubProgress(p);
                    stageRef.current?.seekProgress(p);
                  }}
                />

                <div className="speed-group">
                  {[0.5, 1.0, 1.5].map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      className={`speed-btn ${speed === sp ? "active" : ""}`}
                      onClick={() => setSpeed(sp)}
                    >
                      {sp}x
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </section>

        {/* Right Coaching Panel */}
        <aside className="right-panel">
          <div className="panel-block">
            <h2 className="detail-title">{currentExercise.name[lang]}</h2>
            <div className="detail-sub">
              {currentExercise.name.en} · {EQUIPMENT_GUIDES[currentExercise.equipment].name[lang]}
            </div>
            <div className="detail-rx">{currentExercise.rx[lang]}</div>
            <div className="source-line">
              {ui[EFFORT_SOURCE_KEY[currentExercise.effortSource]]}
            </div>
          </div>

          <div className="panel-block">
            <div className="block-title">{ui.soreTitle}</div>
            <div className="sore-grid">
              <div className="sore-box good">
                <div className="sore-label">{ui.soreGoodLabel}</div>
                <div>{currentExercise.soreGood[lang]}</div>
              </div>
              <div className="sore-box bad">
                <button
                  type="button"
                  className="sore-bad-main"
                  onClick={() => {
                    setActiveMistakeIdx(0);
                    setIsMistake(true);
                  }}
                >
                  <div className="sore-label">{ui.soreBadLabel}</div>
                  <div>{currentExercise.soreBad[lang]}</div>
                </button>
                {currentExercise.motion.mistakes.length > 0 && (
                  <div className="sore-mistake-links">
                    {currentExercise.motion.mistakes.map((mv, idx) => (
                      <button
                        key={mv.id}
                        type="button"
                        className={`sore-mistake-chip ${
                          isMistake && activeMistakeIdx === idx ? "active" : ""
                        }`}
                        onClick={() => {
                          setActiveMistakeIdx(idx);
                          setIsMistake(true);
                        }}
                      >
                        {mv.label[lang]}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="panel-block">
            <div className="block-title-row">
              <span className="block-title">{ui.muscleTitle}</span>
              {focusedKey && (
                <button type="button" className="reset-link" onClick={clearFocusMuscles}>
                  {ui.clearFocusBtn}
                </button>
              )}
            </div>

            <div className="muscle-list">
              {currentExercise.muscles.map((m) => {
                const metric = liveMetrics[m.anatomy];
                const eff = metric?.effort ?? null;
                const ratio = metric?.stretchRatio ?? null;
                const itemKey = `group:${m.anatomy}`;
                const isFocused = focusedKey === itemKey;
                const barWidth =
                  eff !== null
                    ? eff
                    : ratio !== null && ratio > 1.0
                      ? Math.min(100, Math.round(((ratio - 1.0) / 0.35) * 100))
                      : 0;
                return (
                  <button
                    key={m.anatomy}
                    type="button"
                    className={`muscle-item interactive ${isFocused ? "focused" : ""}`}
                    onClick={() => toggleFocusMuscles(itemKey, m.ids)}
                  >
                    <div className="muscle-row">
                      <div className="muscle-info">
                        <div className="muscle-plain">{m.plain[lang]}</div>
                        {showLatin && <div className="muscle-latin">{m.anatomy}</div>}
                      </div>
                      <span className={`role-tag role-${m.role}`}>
                        {roleLabelMap[m.role]}
                      </span>
                    </div>
                    <div className="metric-row">
                      <div className="metric-bar-track">
                        <div
                          className={`metric-bar-fill role-${m.role}`}
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>
                      <span className="metric-val">
                        <span>{eff !== null ? `${eff}%` : ui.noData}</span>
                        <span className={metric?.isStretched ? "stretch-active" : "stretch-muted"}>
                          {" · "}
                          {ratio !== null ? `${ratio.toFixed(2)}×` : ui.noStretchData}
                        </span>
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {trackedMuscles.length > 0 && (
              <div className="expand-muscles-wrap">
                <button
                  type="button"
                  className="expand-muscles-btn"
                  onClick={() => setExpandAllMuscles((v) => !v)}
                >
                  <span>
                    {expandAllMuscles
                      ? ui.collapseAllBtn
                      : `${ui.expandAllBtn}（${trackedMuscles.length} ${ui.muscleUnit}）`}
                  </span>
                  <span className="expand-caret">{expandAllMuscles ? "▲" : "▼"}</span>
                </button>

                {expandAllMuscles && (
                  <div className="expanded-muscle-list">
                    {trackedMuscles.map((tm) => {
                      const rowKey = `single:${tm.id}`;
                      const isFocused = focusedKey === rowKey;
                      const sideBadge =
                        tm.side === "l" ? ui.sideL : tm.side === "r" ? ui.sideR : null;
                      return (
                        <button
                          key={tm.id}
                          type="button"
                          className={`expanded-muscle-row ${isFocused ? "focused" : ""}`}
                          onClick={() => toggleFocusMuscles(rowKey, [tm.id])}
                        >
                          <div className="expanded-head">
                            <span className="expanded-name">
                              {sideBadge && <span className="side-badge">{sideBadge}</span>}
                              <span>{tm.enName}</span>
                            </span>
                            <span className={`role-tag role-${tm.role}`}>
                              {roleLabelMap[tm.role]}
                            </span>
                          </div>
                          {showLatin && tm.latinName && (
                            <div className="expanded-latin">{tm.latinName}</div>
                          )}
                          <div className="expanded-metrics">
                            <span>
                              {ui.effortLabel}: {tm.effort !== null ? `${tm.effort}%` : ui.noData}
                            </span>
                            <span className={tm.isStretched ? "stretch-active" : "stretch-muted"}>
                              {ui.stretchLabel}:{" "}
                              {tm.stretchRatio !== null
                                ? `${tm.stretchRatio.toFixed(2)}×`
                                : ui.noStretchData}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="estimate-note">{ui.locateHint}</div>
            <div className="estimate-note">{ui.modelEstimateNote}</div>
          </div>

          <div className="panel-block">
            <div className="block-title">{ui.sportTitle}</div>
            <div className="note-item">
              <div className="note-label">{ui.regressionLabel}</div>
              <p>{currentExercise.regressionTip[lang]}</p>
            </div>
            <div className="note-item">
              <div className="note-label">{ui.safetyLabel}</div>
              <p>{currentExercise.safetyTip[lang]}</p>
            </div>
            <div className="note-meta">
              {ui.sportsLabel}
              {ui.colon}
              {currentExercise.sports.map((s) => s[lang]).join(" / ")}
            </div>
          </div>

          <div className="attribution">
            {ui.refPrefix}
            {currentExercise.authorityRef}
            <br />
            {ui.modelPrefix}human-muscle-rig © 2026 Robin Neubauer (
            <a
              href="https://creativecommons.org/licenses/by/4.0/"
              target="_blank"
              rel="noreferrer"
            >
              CC BY 4.0
            </a>
            ), Adapted from BodyParts3D (© DBCLS, CC BY 4.0).
          </div>
        </aside>
      </main>

      {showWorkoutModal && (
        <div className="modal-mask" onClick={() => setShowWorkoutModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h3>{ui.workoutModalTitle}</h3>
            <p>{ui.workoutModalBody}</p>
            <button
              type="button"
              className="modal-btn"
              onClick={() => setShowWorkoutModal(false)}
            >
              {ui.workoutModalBtn}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
