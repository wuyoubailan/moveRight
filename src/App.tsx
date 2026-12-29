import { useEffect, useMemo, useRef, useState } from "react";
import {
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
  PickedStructureInfo,
} from "./types/exercise";

const LANG_STORAGE_KEY = "moveright.lang";

function getInitialLang(): LangCode {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === "zh-CN" || saved === "zh-TW" || saved === "en") return saved;
  } catch {
    // Ignore storage errors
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

  const [showGuide, setShowGuide] = useState(true);
  const [showWorkoutModal, setShowWorkoutModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [hoveredPart, setHoveredPart] = useState<PickedStructureInfo | null>(null);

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

  useEffect(() => {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors
    }
  }, [lang]);

  // Mount real Three.js human-muscle-rig stage once
  useEffect(() => {
    const el = stageMountRef.current;
    if (!el) return;
    const stage = new RigStage(el, {
      onLoaded: () => {
        setLoading(false);
        setLoadError(null);
      },
      onError: (msg) => {
        setLoading(false);
        setLoadError(msg);
      },
      onPhaseChange: (idx) => setPhaseIdx(idx),
      onStructureHover: (info) => setHoveredPart(info),
    });
    stageRef.current = stage;
    stage.init().then(() => {
      stage.setExercise(EXERCISES[0], true);
    });
    return () => {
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

  useEffect(() => {
    stageRef.current?.setPlaying(isPlaying);
  }, [isPlaying]);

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
    setFocusedEquipInfo(eq);
    if (eq === "gym") return;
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
          <div className="brand-icon">💪</div>
          <span>MoveRight</span>
          <span className="brand-badge">{ui.badge}</span>
        </div>

        <div className="mode-switch">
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
        </div>

        <div className="search-wrap">
          <span className="search-icon">🔍</span>
          <input
            className="search-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={ui.searchPlaceholder}
          />
          {query && (
            <button
              className="search-clear"
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear"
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

      {showGuide && (
        <div className="guide-banner">
          <span>{ui.guideText}</span>
          <button
            className="guide-close"
            type="button"
            onClick={() => setShowGuide(false)}
          >
            {ui.gotIt}
          </button>
        </div>
      )}

      <main className="workspace">
        {/* Left Sidebar: Presets, Equipment & Exercise Catalog */}
        <aside className="left-panel">
          <div className="filter-section">
            <div className="section-label">
              <span>{ui.hotTitle}</span>
              <button className="reset-link" type="button" onClick={resetAll}>
                {ui.resetAll}
              </button>
            </div>
            <div className="chip-row">
              {HOT_QUERIES.map((hq) => (
                <button
                  key={hq.query}
                  type="button"
                  className="chip hot"
                  onClick={() => setQuery(hq.query)}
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
                  {g.icon} {g.label[lang]}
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
                      eq.comingSoon ? "gym-soon" : ""
                    }`}
                    onClick={() => toggleEquip(eqId)}
                  >
                    {eq.name[lang]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="equip-card">
            <strong>
              {equipCardInfo ? `📌 ${equipCardInfo.name[lang]}` : ui.equipHintTitle}
            </strong>
            <p>{equipCardInfo ? equipCardInfo.summary[lang] : ui.equipHintDesc}</p>
          </div>

          <div className="exercise-list">
            {matchedExercises.length === 0 ? (
              <div className="empty-state">
                <div style={{ fontSize: 22, marginBottom: 6 }}>🤔</div>
                <div>{ui.emptyTitle}</div>
                <div style={{ marginTop: 6, fontSize: 11.5, color: "var(--text-muted)" }}>
                  {ui.emptySub}
                </div>
                <button
                  className="reset-link"
                  type="button"
                  style={{ marginTop: 10, fontWeight: 600 }}
                  onClick={resetAll}
                >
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
                  <div className="ex-tags">
                    <span className="mini-tag motion">
                      {ex.motion.kind === "clip" ? ui.upstreamBadge : ui.proceduralBadge}
                    </span>
                    {ex.sports.slice(0, 2).map((s) => (
                      <span key={s.en} className="mini-tag sport">
                        🏅 {s[lang]}
                      </span>
                    ))}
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
              <div className="loading-overlay" style={{ color: "#fda4af" }}>
                3D 模型加载失败：{loadError}
              </div>
            )}

            <div className="stage-top-bar">
              <div className="posture-toggle">
                <button
                  type="button"
                  className={`posture-btn correct ${!isMistake ? "active" : ""}`}
                  onClick={() => setIsMistake(false)}
                >
                  {ui.correctBtn}
                </button>
                <button
                  type="button"
                  className={`posture-btn mistake ${isMistake ? "active" : ""}`}
                  onClick={() => setIsMistake(true)}
                >
                  {ui.mistakeBtn}
                </button>
              </div>

              <div className="stage-tools">
                <button
                  type="button"
                  className={`tool-pill ${showArrows ? "active" : ""}`}
                  onClick={() => setShowArrows((v) => !v)}
                >
                  {ui.arrowsBtn}
                </button>
                <button
                  type="button"
                  className={`tool-pill ${isXray ? "active" : ""}`}
                  onClick={() => setIsXray((v) => !v)}
                >
                  {ui.xrayBtn}
                </button>
                <button
                  type="button"
                  className={`tool-pill ${showLatin ? "active" : ""}`}
                  onClick={() => setShowLatin((v) => !v)}
                >
                  {ui.latinBtn}
                </button>
              </div>
            </div>

            {isMistake && (
              <div className="mistake-banner">
                ⚠️ {currentExercise.mistakeSummary[lang]}
              </div>
            )}

            {hoveredPart && (
              <div className="hover-pill">
                <strong>{hoveredPart.enName}</strong>
                {hoveredPart.latinName ? ` · ${hoveredPart.latinName}` : ""}
                {hoveredPart.role ? ` (${roleLabelMap[hoveredPart.role]})` : ""}
              </div>
            )}

            <div className="gesture-hint">{ui.gestureHint}</div>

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

          <div className="player-bar">
            <button
              type="button"
              className="play-btn"
              onClick={() => setIsPlaying((p) => !p)}
              aria-label="Play or pause"
            >
              {isPlaying ? "❚❚" : "▶"}
            </button>

            <div className="breath-pill">
              <span className="breath-dot" />
              <span>{currentExercise.breathPhases[phaseIdx][lang]}</span>
            </div>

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
          <div className="card detail-heading">
            <h2>{currentExercise.name[lang]}</h2>
            <div className="detail-sub">
              {currentExercise.name.en} · {EQUIPMENT_GUIDES[currentExercise.equipment].name[lang]} ·{" "}
              {currentExercise.rx[lang]}
            </div>
            <div className="pill-group">
              {currentExercise.effects.map((e) => (
                <span key={e.en} className="mini-tag">
                  ✨ {e[lang]}
                </span>
              ))}
              {currentExercise.sports.map((s) => (
                <span key={s.en} className="mini-tag sport">
                  🏅 {s[lang]}
                </span>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-title">{ui.soreTitle}</div>
            <div className="sore-grid">
              <div className="sore-box good">{currentExercise.soreGood[lang]}</div>
              <button
                type="button"
                className="sore-box bad"
                onClick={() => setIsMistake(true)}
              >
                {currentExercise.soreBad[lang]}
              </button>
            </div>
          </div>

          <div className="card">
            <div className="card-title">{ui.muscleTitle}</div>
            {currentExercise.muscles.map((m) => (
              <div key={m.anatomy} className="muscle-item">
                <div>
                  <div className="muscle-plain">{m.plain[lang]}</div>
                  {showLatin && <div className="muscle-latin">{m.anatomy}</div>}
                </div>
                <span className={`role-badge role-${m.role}`}>
                  {roleLabelMap[m.role]}
                </span>
              </div>
            ))}
          </div>

          <div className="card">
            <div className="card-title">{ui.sportTitle}</div>
            <div className="regression-box">{currentExercise.regressionTip[lang]}</div>
            <div className="safety-box">{currentExercise.safetyTip[lang]}</div>
          </div>

          <div className="attribution">
            循证参考：{currentExercise.authorityRef}
            <br />
            3D 解剖底座：human-muscle-rig © 2026 Robin Neubauer (
            <a
              href="https://creativecommons.org/licenses/by/4.0/"
              target="_blank"
              rel="noreferrer"
            >
              CC BY 4.0
            </a>
            )，Adapted from BodyParts3D (© DBCLS, CC BY 4.0)。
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
