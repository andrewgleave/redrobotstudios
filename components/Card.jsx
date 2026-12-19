import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import styles from "./Card.module.css";

// holding shift slows the transition by this factor, as shift does for the Dock in macOS
const SLOW_MOTION = 10;
const REGULAR_WIDTH = 700;
// the modal's side padding around the media, its bezel
const BEZEL = 20;

// one element with two states: a cell in the grid and a modal over the page.
// the article itself moves between them. its padding grows into the modal's bezel, the media grows with it,
// and the text scrolls up: the summary under the image, the detail in from below.
// nothing is cloned, so the image never changes.
// css transitions do the animating. this component measures the two frames and swaps the state.
export default function Card({
  isExpanded,
  onExpandedChange,
  title,
  media,
  mediaStyle,
  mediaOverlay,
  detail,
  children,
}) {
  // grid → expanding → expanded → collapsing → grid
  const [phase, setPhase] = useState("grid");
  const titleId = useId();
  const cell = useRef(null);
  const card = useRef(null);
  const mediaButton = useRef(null);
  const summary = useRef(null);
  const body = useRef(null);
  const backdrop = useRef(null);
  const restore = useRef(null);

  // the css transitions of the card and its backdrop, as Animation objects the speed and finish can be read from
  const running = () =>
    [card.current, backdrop.current].flatMap((element) => element?.getAnimations({ subtree: true }) ?? []);

  const expand = () => onExpandedChange?.(true);
  const collapse = () => onExpandedChange?.(false);

  useLayoutEffect(() => {
    const element = card.current;
    if (isExpanded && (phase === "grid" || phase === "collapsing")) {
      const frame = expandedFrame();
      if (phase === "grid") {
        const from = element.getBoundingClientRect();
        cell.current.style.height = `${from.height}px`;
        // the summary keeps its grid width so its text does not reflow while the card widens
        summary.current.style.width = `${summary.current.offsetWidth}px`;
        // how far the text column scrolls: the summary's height takes it fully under the image
        element.style.setProperty("--shift", `${summary.current.offsetHeight}px`);
        element.style.setProperty("--bezel", `${BEZEL}px`);
        sizeMedia(element, mediaButton.current, frame);
        // lift out of the grid onto the same rect with transitions off, then commit that frame before moving
        element.dataset.phase = "lifting";
        place(element, from);
        restore.current = isolate(element);
        element.getBoundingClientRect();
      }
      element.dataset.phase = "expanding";
      setPhase("expanding");
      place(element, frame);
      return;
    }
    if (!isExpanded && (phase === "expanding" || phase === "expanded")) {
      element.dataset.phase = "collapsing";
      setPhase("collapsing");
      body.current.scrollTo({ top: 0, behavior: "smooth" });
      place(element, cell.current.getBoundingClientRect());
    }
  }, [isExpanded]);

  useEffect(() => {
    if (phase !== "expanding" && phase !== "collapsing") return;
    const element = card.current;
    if (phase === "expanding") element.focus({ preventScroll: true });
    const settle = () => {
      if (phase === "expanding") return setPhase("expanded");
      // back in the grid before the placeholder height goes, or the page shortens for a frame and its scroll is clamped
      element.dataset.phase = "grid";
      element.removeAttribute("style");
      cell.current.style.height = "";
      summary.current.style.width = "";
      restore.current?.();
      restore.current = null;
      setPhase("grid");
      mediaButton.current.focus({ preventScroll: true });
    };
    // the phase ends when every transition in it has, the text and header fades included.
    // a transition retargeted mid-flight, by a resize for example, rejects, so the wait starts again on the new set.
    let current = true;
    const wait = () => {
      const animations = running();
      for (const animation of animations) animation.updatePlaybackRate(playbackRate());
      Promise.all(animations.map((animation) => animation.finished)).then(
        () => current && settle(),
        () => current && wait(),
      );
    };
    wait();
    return () => {
      current = false;
    };
  }, [phase]);

  useEffect(() => {
    if (phase === "grid") return;
    const onKey = (event) => event.key === "Escape" && collapse();
    const onResize = () => {
      if (!isExpanded) return;
      const frame = expandedFrame();
      sizeMedia(card.current, mediaButton.current, frame);
      place(card.current, frame);
    };
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [phase, isExpanded]);

  // shift changes the speed of transitions already running, so it can be pressed halfway through
  useEffect(() => {
    const track = (held) => {
      if (held === slowMotion) return;
      slowMotion = held;
      for (const animation of running()) animation.updatePlaybackRate(playbackRate());
    };
    const onEvent = (event) => track(event.shiftKey);
    const release = () => track(false);
    const events = ["keydown", "keyup", "pointerdown"];
    for (const type of events) window.addEventListener(type, onEvent, true);
    window.addEventListener("blur", release);
    return () => {
      for (const type of events) window.removeEventListener(type, onEvent, true);
      window.removeEventListener("blur", release);
    };
  }, []);

  const open = phase !== "grid";

  return (
    <div ref={cell} className={styles.cell}>
      {open &&
        createPortal(
          <div ref={backdrop} className={styles.backdrop} data-phase={phase} onClick={collapse} />,
          document.body,
        )}
      <article
        ref={card}
        className={styles.card}
        data-phase={phase}
        role={open ? "dialog" : undefined}
        aria-modal={open || undefined}
        aria-labelledby={open ? titleId : undefined}
        tabIndex={open ? -1 : undefined}
      >
        <header className={styles.header}>
          <button className={styles.close} onClick={collapse} aria-label="Close" tabIndex={open ? 0 : -1}>
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
              <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
        </header>
        <div ref={body} className={styles.body}>
          <div className={styles.mediaFrame}>
            <button
              ref={mediaButton}
              className={styles.media}
              style={mediaStyle}
              onClick={open ? undefined : expand}
              aria-label={title}
              aria-haspopup="dialog"
              tabIndex={open ? -1 : 0}
            >
              <div className={styles.mediaContent}>{media}</div>
            </button>
            {mediaOverlay}
          </div>
          <div className={styles.text}>
            <div ref={summary} className={styles.summary}>
              {children}
            </div>
            {open && <div className={styles.detail}>{detail}</div>}
          </div>
        </div>
      </article>
    </div>
  );
}

let slowMotion = false;
const playbackRate = () => (slowMotion ? 1 / SLOW_MOTION : 1);

// the media's content is laid out once at its expanded width and scaled on the GPU from its grid width.
// resizing it instead would redraw it at a new fractional size every frame, and its thin lines would shimmer.
function sizeMedia(element, media, frame) {
  const width = frame.width - 2 * BEZEL;
  element.style.setProperty("--media-width", `${width}px`);
  if (!element.style.getPropertyValue("--media-from"))
    element.style.setProperty("--media-from", media.offsetWidth / width);
}

function place(element, { top, left, width, height }) {
  Object.assign(element.style, {
    top: `${top}px`,
    left: `${left}px`,
    width: `${width}px`,
    height: `${height}px`,
  });
}

function expandedFrame() {
  const viewportWidth = document.documentElement.clientWidth;
  const viewportHeight = window.innerHeight;
  const margin = viewportWidth < REGULAR_WIDTH ? 8 : 48;
  const width = Math.min(600, viewportWidth - 2 * margin);
  const height = Math.min(860, viewportHeight - 2 * margin);
  return {
    top: (viewportHeight - height) / 2,
    left: (viewportWidth - width) / 2,
    width,
    height,
  };
}

// the card stays inside the page, so instead of making the page inert, everything beside the card's ancestors is.
// the page's scroll locks so the grid cell the card returns to stays where it was measured.
function isolate(element) {
  const html = document.documentElement;
  const saved = { overflow: html.style.overflow, gutter: html.style.scrollbarGutter };
  const inerted = [];
  for (let node = element; node !== document.body; node = node.parentElement) {
    for (const sibling of node.parentElement.children) {
      if (sibling === node || sibling.inert || sibling.tagName === "SCRIPT") continue;
      sibling.inert = true;
      inerted.push(sibling);
    }
  }
  html.style.overflow = "hidden";
  html.style.scrollbarGutter = "stable";
  return () => {
    for (const node of inerted) node.inert = false;
    html.style.overflow = saved.overflow;
    html.style.scrollbarGutter = saved.gutter;
  };
}
