import { useEffect, useMemo, useRef, useState } from "react";
import {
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
  CameraPresetId,
  EquipmentId,
  GoalId,
  LangCode,
  LiveMuscleMetric,
  PickedStructureInfo,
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
  const [isXray, setIsXray] = useState(false);
  const [showArrows, setShowArrows] = useState(true);
  const [showLatin, setShowLatin] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1.0);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [activeCam, setActiveCam] = useState<CameraPresetId>("hero45");

  const [showWorkoutModal, setShowWorkoutModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pullupBarError, setPullupBarError] = useState<string | null>(null);
  const [retryingProp, setRetryingProp] = useState(false);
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
      onPhaseChange: (idx) => {
        if (!cancelled) setPhaseIdx(idx);
      },
      onStructureHover: (info) => {
        if (!cancelled) setHoveredPart(info);
      },
      onMetricsUpdate: (metrics) => {
        if (!cancelled) setLiveMetrics(metrics);
      },
      onPropStatusChange: (prop, status, message) => {
        if (cancelled || prop !== "pullup_bar") return;
        setPullupBarError(status === "error" ? (message ?? "Load failed") : null);
      },
    });
    stageRef.current = stage;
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

  // Sync selected exercise to 3D rig
  useEffect(() => {
    if (!stageRef.current || loading) return;
    stageRef.current.setExercise(currentExercise, true);
    setActiveCam(currentExercise.defaultCamera);
    setIsMistake(false);
    stageRef.current.setMistakeMode(false);
  }, [currentExercise, loading]);

  useEffect(() => {
    stageRef.current?.setMistakeMode(isMistake);
  }, [isMistake]);

  useEffect(() => {
    stageRef.current?.setXrayMode(isXray);
  }, [isXray]);

  useEffect(() => {
    stageRef.current?.setShowArrows(showArrows);
  }, [showArrows]);

  const isPropDegraded = currentExercise.prop === "pullup_bar" && Boolean(pullupBarError);

  useEffect(() => {
    stageRef.current?.setPlaying(isPlaying && !isPropDegraded);
  }, [isPlaying, isPropDegraded]);

  const handleRetryPullupBar = async () => {
    if (!stageRef.current || retryingProp) return;
    setRetryingProp(true);
    try {
      await stageRef.current.retryPullupBar();
    } finally {
      setRetryingProp(false);
    }
  };

  useEffect(() => {
    stageRef.current?.setSpeed(speed);
  }, [speed]);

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
  const roleLabelMap = {
    drive: ui.roleDrive,
    assist: ui.roleAssist,
    hold: ui.roleHold,
    stretch: ui.roleStretch,
  };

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
                    <span className="ex-equip">
                      {EQUIPMENT_GUIDES[ex.equipment].name[lang]}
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

            {loading && <div className="loading-overlay">{ui.loadingModel}</div>}
            {loadError && (
              <div className="loading-overlay loading-error">
                3D 模型加载失败：{loadError}
              </div>
            )}

            <div className="stage-top-stack">
              <div className="stage-top-bar">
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
                    onClick={() => setIsMistake(true)}
                  >
                    {ui.mistakeBtn}
                  </button>
                </div>

                <div className="stage-tools">
                  <button
                    type="button"
                    className={`tool-btn ${showArrows ? "active" : ""}`}
                    onClick={() => setShowArrows((v) => !v)}
                  >
                    {ui.arrowsBtn}
                  </button>
                  <button
                    type="button"
                    className={`tool-btn ${isXray ? "active" : ""}`}
                    onClick={() => setIsXray((v) => !v)}
                  >
                    {ui.xrayBtn}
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

              {isMistake && (
                <div className="mistake-banner">{currentExercise.mistakeSummary[lang]}</div>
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
                  <span>
                    <i className="dot" style={{ background: "var(--muscle-drive)" }} />
                    {ui.legDrive}
                  </span>
                  <span>
                    <i className="dot" style={{ background: "var(--muscle-assist)" }} />
                    {ui.legAssist}
                  </span>
                  <span>
                    <i className="dot" style={{ background: "var(--muscle-hold)" }} />
                    {ui.legHold}
                  </span>
                  <span>
                    <i className="dot" style={{ background: "var(--muscle-stretch)" }} />
                    {ui.legStretch}
                  </span>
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
              <button
                type="button"
                className="sore-box bad"
                onClick={() => setIsMistake(true)}
              >
                <div className="sore-label">{ui.soreBadLabel}</div>
                <div>{currentExercise.soreBad[lang]}</div>
              </button>
            </div>
          </div>

          <div className="panel-block">
            <div className="block-title">{ui.muscleTitle}</div>
            <div className="muscle-list">
              {currentExercise.muscles.map((m) => {
                const metric = liveMetrics[m.anatomy];
                const eff = metric?.effort ?? null;
                const ratio = metric?.stretchRatio ?? null;
                return (
                  <div key={m.anatomy} className="muscle-item">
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
                          style={{ width: `${eff !== null ? eff : 0}%` }}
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
                  </div>
                );
              })}
            </div>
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
