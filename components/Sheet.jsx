import {
  createContext,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import styles from "./Sheet.module.css";

// heights a compact sheet rests at, named as SwiftUI's PresentationDetent
export const Detent = {
  medium: "medium",
  large: "large",
  fraction: (value) => `fraction(${value})`,
  height: (value) => `height(${value})`,
};

// below this the sheet rises from the bottom edge with detents. above it, a centred form sheet as on iPad.
const REGULAR_WIDTH = "(min-width: 700px) and (min-height: 500px)";
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
const LARGE_TOP_GAP = 20;
const FLOAT_INSET = 8; // side gap at partial heights. the bottom edge stays on the viewport's.
const DRAG_SLOP = 6;
const FADE_MS = 200;
// holding shift slows every sheet animation by this factor, as shift does for the Dock in macOS
const SLOW_MOTION = 10;
let slowMotion = false;

// SwiftUI's NavigationTransition. zoom grows the sheet out of the view marked with the same id by matchedTransitionSource.
export const NavigationTransition = {
  automatic: { type: "automatic" },
  zoom: (sourceID) => ({ type: "zoom", sourceID }),
};

// spread onto the element a zoom transition starts from and returns to
export const matchedTransitionSource = (id) => ({ "data-transition-source": id });

const SheetContext = createContext(null);

// the sheet's counterpart to SwiftUI's @Environment(\.dismiss). ignores interactiveDismissDisabled, as SwiftUI does.
export function useDismiss() {
  return useContext(SheetContext)?.dismiss;
}

export default function Sheet({
  isPresented,
  onIsPresentedChange,
  item,
  onItemChange,
  onDismiss,
  detents = [Detent.large],
  selection,
  onSelectionChange,
  dragIndicator = "automatic",
  backgroundInteraction = "automatic",
  contentInteraction = "automatic",
  interactiveDismissDisabled = false,
  sizing = "form",
  navigationTransition = NavigationTransition.automatic,
  cornerRadius,
  children,
  ...rest
}) {
  const itemMode = item !== undefined;
  const presented = itemMode ? item != null : Boolean(isPresented);
  const lastItem = useRef(item);
  if (item != null) lastItem.current = item;

  const [mounted, setMounted] = useState(false);
  const [regular, setRegular] = useState(false);
  const [ownDetent, setOwnDetent] = useState(null);
  const titleId = useId();

  const host = useRef(null);
  const sheet = useRef(null);
  const backdrop = useRef(null);
  const scroller = useRef(null);
  const motion = useRef(null);
  const options = useRef(null);
  const opener = useRef(null);
  const morph = useRef(null);

  const ordered = mounted ? orderByHeight(detents) : detents;
  const current = selection ?? ownDetent ?? ordered[0];

  const requestDismiss = () =>
    itemMode ? onItemChange?.(null) : onIsPresentedChange?.(false);

  const select = (id) => {
    if (selection === undefined) setOwnDetent(id);
    onSelectionChange?.(id);
  };

  const cycle = () => {
    const next = ordered[(ordered.indexOf(current) + 1) % ordered.length];
    select(next);
  };

  // a function form takes the item, as `.navigationTransition(.zoom(sourceID: item.id, in:))` does inside sheet(item:)
  const transition =
    typeof navigationTransition !== "function"
      ? navigationTransition
      : lastItem.current != null
        ? navigationTransition(lastItem.current)
        : null;

  options.current = {
    zoomSourceID: transition?.type === "zoom" ? transition.sourceID : null,
    detents,
    detent: current,
    backgroundInteraction,
    contentInteraction,
    dismissable: !interactiveDismissDisabled,
    select,
    requestDismiss,
  };

  useEffect(() => {
    const track = (event) => (slowMotion = event.shiftKey);
    const release = () => (slowMotion = false);
    const events = ["keydown", "keyup", "pointerdown"];
    for (const type of events) window.addEventListener(type, track, true);
    window.addEventListener("blur", release);
    return () => {
      for (const type of events) window.removeEventListener(type, track, true);
      window.removeEventListener("blur", release);
    };
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const query = window.matchMedia(REGULAR_WIDTH);
    const update = () => setRegular(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, [mounted]);

  useLayoutEffect(() => {
    if (!mounted) return;
    motion.current = createMotion({
      host: host.current,
      sheet: sheet.current,
      backdrop: backdrop.current,
      scroller: scroller.current,
      morphLayer: morph.current,
      options,
    });
    motion.current.present();
    return () => {
      motion.current.destroy();
      motion.current = null;
    };
  }, [mounted]);

  useEffect(() => {
    if (!presented) {
      motion.current?.dismiss(() => {
        setMounted(false);
        setOwnDetent(null);
        opener.current?.focus?.({ preventScroll: true });
        onDismiss?.();
      });
      return;
    }
    if (motion.current) return motion.current.present();
    opener.current = document.activeElement;
    // set before the first render so the entrance starts in the right mode
    setRegular(window.matchMedia(REGULAR_WIDTH).matches);
    setMounted(true);
  }, [presented]);

  useLayoutEffect(() => {
    motion.current?.relayout();
  }, [regular, detents.join()]);

  useEffect(() => {
    motion.current?.snap();
  }, [current]);

  if (!mounted) return null;

  const showGrabber =
    dragIndicator === "visible" ||
    (dragIndicator === "automatic" && detents.length > 1);
  const expands = ordered.indexOf(current) < ordered.length - 1;
  const content =
    typeof children === "function" ? children(lastItem.current) : children;

  return createPortal(
    <SheetContext.Provider value={{ dismiss: requestDismiss, titleId }}>
      <div ref={host}>
        <div
          ref={backdrop}
          className={styles.backdrop}
          onClick={() => !interactiveDismissDisabled && requestDismiss()}
        />
        <div
          ref={sheet}
          role="dialog"
          aria-labelledby={titleId}
          tabIndex={-1}
          className={styles.sheet}
          data-mode={regular ? "regular" : "compact"}
          data-sizing={sizing}
          style={cornerRadius ? { "--radius": `${cornerRadius}px` } : undefined}
          {...rest}
        >
          {showGrabber && (
            <button
              className={styles.grabber}
              data-sheet-drag
              aria-label={expands ? "Expand sheet" : "Collapse sheet"}
              onClick={cycle}
            />
          )}
          <div ref={scroller} className={styles.content}>
            {content}
          </div>
          <div ref={morph} className={styles.morph} aria-hidden="true" />
        </div>
      </div>
    </SheetContext.Provider>,
    document.body,
  );
}

// a title between leading and trailing items, as a NavigationStack's inline toolbar shows inside a sheet.
// the bar also works as a drag handle.
export function SheetToolbar({ title, leading = <CloseButton />, trailing }) {
  const { titleId } = useContext(SheetContext);

  return (
    <div className={styles.toolbar} data-sheet-drag>
      <div className={styles.leading}>{leading}</div>
      {title && (
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
      )}
      <div className={styles.trailing}>{trailing}</div>
    </div>
  );
}

// Button(role: .close): an xmark in a circle
export function CloseButton({ label = "Close" }) {
  const dismiss = useDismiss();

  return (
    <button className={styles.circleButton} onClick={dismiss} aria-label={label}>
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
        <path
          d="M2 2l10 10M12 2L2 12"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
}

function detentHeight(detent, large) {
  if (detent === Detent.large) return large;
  if (detent === Detent.medium) return Math.round(large / 2);
  const [, kind, value] = detent.match(/^(fraction|height)\((.+)\)$/);
  const height = kind === "fraction" ? large * Number(value) : Number(value);
  return Math.round(Math.min(height, large));
}

function orderByHeight(detents) {
  const large = window.innerHeight - LARGE_TOP_GAP;
  return [...detents].sort(
    (a, b) => detentHeight(a, large) - detentHeight(b, large),
  );
}

// SwiftUI's Spring(duration:bounce:) with unit mass
function springConstants(duration, bounce) {
  return {
    stiffness: ((2 * Math.PI) / duration) ** 2,
    damping: (4 * Math.PI * (1 - bounce)) / duration,
  };
}

const SMOOTH = springConstants(0.5, 0);

// UIScrollView's resistance past an edge: approaches `limit` and never reaches it
const rubberBand = (overshoot, limit) =>
  (1 - 1 / ((overshoot * 0.55) / limit + 1)) * limit;

// where a flick comes to rest under UIScrollView's normal deceleration rate (0.998 per ms)
const project = (position, velocity) =>
  position + ((velocity / 1000) * 0.998) / (1 - 0.998);

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const lerp = (from, to, t) => from + (to - from) * t;

// drives one presented sheet. `position` is in pixels, measured up from fully hidden:
// the visible height of a compact sheet, or the distance a regular sheet has travelled from below the screen.
// every frame writes styles straight to the DOM so dragging never re-renders React.
function createMotion({ host, sheet, backdrop, scroller, morphLayer, options }) {
  const html = document.documentElement;
  const page = document.getElementById("__next") ?? document.body.firstElementChild;
  const reduced = window.matchMedia(REDUCED_MOTION).matches;

  let zoom = null;
  let geometry = measure();
  let position = 0;
  let velocity = 0;
  let target = 0;
  let frame = 0;
  let last = 0;
  let onRest = null;
  let closing = false;
  let gesture = null;
  let modal = null;
  let saved = null;

  function measure() {
    const height = window.innerHeight;
    if (sheet.dataset.mode === "regular") {
      const travel = (height + (zoom?.restHeight ?? sheet.offsetHeight)) / 2 + 16;
      return { regular: true, height, stops: [{ id: null, height: travel }] };
    }
    const large = height - LARGE_TOP_GAP;
    const stops = options.current.detents
      .map((id) => ({ id, height: detentHeight(id, large) }))
      .sort((a, b) => a.height - b.height);
    return { regular: false, height, large, stops };
  }

  function rest() {
    const { stops } = geometry;
    return stops.find((stop) => stop.id === options.current.detent) ?? stops[0];
  }

  // how far the sheet is between the stop below large and large itself.
  // drives the side inset, the surface opacity and the scaled-back page.
  function expansion() {
    const { stops, large } = geometry;
    if (stops.at(-1).height < large) return 0;
    if (stops.length === 1) return 1;
    const below = stops.at(-2).height;
    return clamp((position - below) / (large - below));
  }

  // 0 while the background takes input at this height, 1 once the sheet is modal.
  function modality(at) {
    const interaction = options.current.backgroundInteraction;
    if (interaction === "enabled") return 0;
    if (!interaction?.upThrough || geometry.regular) return 1;
    const { stops } = geometry;
    const index = stops.findIndex((stop) => stop.id === interaction.upThrough);
    const next = stops[index + 1];
    if (!next) return 0;
    return clamp((at - stops[index].height) / (next.height - stops[index].height));
  }

  function render() {
    const { stops, regular } = geometry;
    const lowest = stops[0].height;
    const presence = clamp(position / lowest);
    const dim = modality(position);

    if (regular) {
      // clear what compact mode wrote, in case the window crossed the breakpoint while presented
      sheet.style.height = "";
      sheet.style.setProperty("--inset", "0px");
      sheet.style.setProperty("--expansion", 1);
      stagePage(0);
      backdrop.style.opacity = presence * dim;
      backdrop.style.setProperty("--dim", 0.2);
      if (zoom) return zoomFrom(presence, regularFrame());
      sheet.style.transform = `translateY(${lowest - position}px)`;
      return;
    }

    const expanded = expansion();
    const inset = FLOAT_INSET * (1 - expanded);
    sheet.style.setProperty("--inset", `${inset}px`);
    sheet.style.setProperty("--expansion", expanded);
    sheet.style.height = `${Math.max(position, lowest)}px`;
    backdrop.style.opacity = presence * dim;
    backdrop.style.setProperty("--dim", lerp(0.18, 0.4, expanded));
    stagePage(reduced ? 0 : expanded * presence * dim);
    if (zoom) return zoomFrom(presence, compactFrame(inset, lowest));
    sheet.style.transform = `translateY(${Math.max(0, lowest - position)}px)`;
  }

  // where the sheet sits at rest, in viewport coordinates
  function compactFrame(inset, height) {
    const width = html.clientWidth - 2 * inset;
    return { x: inset, y: window.innerHeight - height, width, height };
  }

  function regularFrame() {
    const width = sheet.offsetWidth;
    const height = zoom.restHeight;
    return { x: (html.clientWidth - width) / 2, y: (window.innerHeight - height) / 2, width, height };
  }

  // matchedGeometryEffect between the card and the sheet. the card leaves the page for the whole presentation.
  // the sheet starts on the card's rect wearing a picture of it, grows into its own frame and lets the picture fade.
  // the sheet keeps its own width and is scaled uniformly. its height is set so the scaled box matches the
  // interpolated frame, so the shadow and corners stay real.
  // below the lowest stop a drag runs the same interpolation backwards, so the sheet shrinks back into the card's place.
  function zoomFrom(presence, frame) {
    const { source, copy } = zoom;
    if (presence >= 1) {
      sheet.style.transform = sheet.style.borderRadius = "";
      if (geometry.regular) {
        sheet.style.height = "";
        zoom.restHeight = sheet.offsetHeight;
      }
      sheet.style.removeProperty("--content-opacity");
      copy.style.opacity = 0;
      return;
    }

    const from = source.getBoundingClientRect();
    const t = presence;
    const width = lerp(from.width, frame.width, t);
    const height = lerp(from.height, frame.height, t);
    const left = lerp(from.left, frame.x, t);
    const top = lerp(from.top, frame.y, t);

    const scale = width / frame.width;
    const boxHeight = height / scale;
    const boxTop = geometry.regular
      ? (window.innerHeight - boxHeight) / 2
      : window.innerHeight - boxHeight;
    const topRadius = lerp(zoom.radius, zoom.sheetRadius, t) / scale;
    const bottomRadius = lerp(zoom.radius, geometry.regular ? zoom.sheetRadius : 0, t) / scale;

    sheet.style.height = `${boxHeight}px`;
    sheet.style.transform = `translate(${left - frame.x}px, ${top - boxTop}px) scale(${scale})`;
    sheet.style.borderRadius = `${topRadius}px ${topRadius}px ${bottomRadius}px ${bottomRadius}px`;
    copy.style.transform = `scale(${frame.width / from.width})`;
    // the copy leaves before the content arrives, so the two never show through each other at half strength
    copy.style.opacity = 1 - clamp((t - 0.1) / 0.4);
    sheet.style.setProperty("--content-opacity", clamp((t - 0.4) / 0.45));
  }

  function morphing() {
    return zoom && position < geometry.stops[0].height;
  }

  // the picture is a copy of the card's DOM: the card itself belongs to React and cannot be moved
  function prepareZoom() {
    const id = options.current.zoomSourceID;
    if (zoom || reduced || id == null) return;
    const source = document.querySelector(`[data-transition-source="${CSS.escape(id)}"]`);
    if (!source) return;

    const { width, height } = source.getBoundingClientRect();
    const copy = source.cloneNode(true);
    copy.removeAttribute("data-transition-source");
    for (const node of [copy, ...copy.querySelectorAll("[id]")]) node.removeAttribute("id");
    copy.inert = true;
    Object.assign(copy.style, { width: `${width}px`, height: `${height}px`, margin: 0, opacity: 1 });
    morphLayer.append(copy);
    // its rect is still read every frame, so it keeps its layout and only stops painting
    source.style.visibility = "hidden";

    zoom = {
      source,
      copy,
      restHeight: sheet.offsetHeight,
      radius: parseFloat(getComputedStyle(source).borderTopLeftRadius) || 0,
      sheetRadius: parseFloat(getComputedStyle(sheet).getPropertyValue("--radius")),
    };
  }

  // the presenting page shrinks back behind a large sheet, as on iPhone.
  // its own `position: fixed` elements lose their viewport anchoring while scaled. sticky ones keep it.
  function stagePage(amount) {
    if (!page) return;
    if (amount <= 0) {
      page.style.transform = page.style.transformOrigin = page.style.clipPath = "";
      html.style.backgroundColor = "";
      return;
    }
    const top = window.scrollY;
    const shrink = Math.min(0.1, 32 / window.innerWidth) * amount;
    html.style.backgroundColor = "#000";
    page.style.transformOrigin = `50% ${top}px`;
    page.style.transform = `translateY(${8 * amount}px) scale(${1 - shrink})`;
    page.style.clipPath = `inset(${top}px 0 calc(100% - ${top + window.innerHeight}px) 0 round ${12 * amount}px)`;
  }

  // inert background, locked scroll and aria-modal follow the stop the sheet rests at
  function applyModality(on) {
    if (on === modal) return;
    modal = on;
    sheet.setAttribute("aria-modal", on);
    backdrop.style.pointerEvents = on ? "" : "none";
    if (on) {
      saved = { overflow: html.style.overflow, gutter: html.style.scrollbarGutter };
      html.style.overflow = "hidden";
      html.style.scrollbarGutter = "stable";
    } else if (saved) {
      html.style.overflow = saved.overflow;
      html.style.scrollbarGutter = saved.gutter;
    }
    for (const child of document.body.children) {
      if (child !== host && child.tagName !== "SCRIPT") child.inert = on;
    }
  }

  function step(now) {
    const dt = Math.min((now - last) / 1000, 1 / 30) / (slowMotion ? SLOW_MOTION : 1);
    last = now;
    // small fixed substeps keep a stiff spring stable at any frame rate
    const count = Math.ceil(dt / 0.002);
    for (let i = 0; i < count; i++) {
      const force = -SMOOTH.stiffness * (position - target) - SMOOTH.damping * velocity;
      velocity += (force * dt) / count;
      position += (velocity * dt) / count;
    }
    if (Math.abs(position - target) < 0.5 && Math.abs(velocity) < 10) {
      position = target;
      velocity = 0;
      frame = 0;
      render();
      const done = onRest;
      onRest = null;
      done?.();
      return;
    }
    render();
    frame = requestAnimationFrame(step);
  }

  function animate(to, done = null) {
    target = to;
    onRest = done;
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(step);
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    onRest = null;
  }

  // reduce motion swaps the slide for a crossfade
  function fade(visible, done) {
    sheet.dataset.fade = backdrop.dataset.fade = "";
    sheet.style.opacity = visible ? 1 : 0;
    if (visible) render();
    else backdrop.style.opacity = 0;
    setTimeout(() => {
      delete sheet.dataset.fade;
      delete backdrop.dataset.fade;
      done?.();
    }, FADE_MS);
  }

  function present() {
    closing = false;
    geometry = measure();
    prepareZoom();
    render();
    applyModality(modality(rest().height) > 0);
    sheet.focus({ preventScroll: true });
    if (!reduced) return animate(rest().height);
    stop();
    position = rest().height;
    render();
    sheet.style.opacity = backdrop.style.opacity = 0;
    sheet.getBoundingClientRect();
    fade(true);
  }

  function dismiss(done) {
    closing = true;
    gesture = null;
    applyModality(false);
    const finish = () => {
      stagePage(0);
      // the sheet has landed on the card's rect, so the card can take over. focus returns to it next.
      if (zoom) zoom.source.style.visibility = "";
      done();
    };
    if (reduced) {
      stop();
      fade(false, finish);
      return;
    }
    animate(0, finish);
  }

  function snap() {
    if (closing || gesture) return;
    applyModality(modality(rest().height) > 0);
    animate(rest().height);
  }

  function relayout() {
    geometry = measure();
    if (closing || gesture) return;
    if (frame) target = rest().height;
    else {
      position = rest().height;
      render();
    }
  }

  function beginDrag(y) {
    stop();
    gesture = { startY: y, startPosition: position, samples: [] };
    sheet.dataset.dragging = "";
  }

  function moveDrag(y) {
    const raw = gesture.startPosition + gesture.startY - y;
    const { stops, height } = geometry;
    const lowest = stops[0].height;
    const highest = stops.at(-1).height;
    if (raw > highest) position = highest + rubberBand(raw - highest, height);
    else if (raw < lowest && !options.current.dismissable)
      position = lowest - rubberBand(lowest - raw, height);
    else position = Math.max(0, raw);

    const now = performance.now();
    gesture.samples = [...gesture.samples.filter(([t]) => now - t < 100), [now, position]];
    render();
  }

  function endDrag() {
    const now = performance.now();
    const samples = gesture.samples.filter(([t]) => now - t < 100);
    gesture = null;
    delete sheet.dataset.dragging;

    const [first, latest] = [samples[0], samples.at(-1)];
    const elapsed = first && latest ? latest[0] - first[0] : 0;
    velocity = elapsed > 0 ? ((latest[1] - first[1]) / elapsed) * 1000 : 0;

    const projected = project(position, velocity);
    const stops = options.current.dismissable
      ? [{ id: undefined, height: 0 }, ...geometry.stops]
      : geometry.stops;
    const nearest = stops.reduce((best, stop) =>
      Math.abs(stop.height - projected) < Math.abs(best.height - projected) ? stop : best,
    );

    if (nearest.height === 0) return options.current.requestDismiss();
    if (nearest.id && nearest.id !== options.current.detent) {
      options.current.select(nearest.id);
      applyModality(modality(nearest.height) > 0);
    }
    animate(nearest.height);
  }

  // content takes the touch when it can scroll in that direction.
  // otherwise the sheet moves: it grows until the top stop, and pulls down from a content offset of zero.
  function sheetTakesTouch(dx, dy) {
    if (Math.abs(dx) > Math.abs(dy)) return false;
    const atTop = scroller.scrollTop <= 0;
    if (geometry.regular) return atTop && dy > 0;
    const topStop = position >= geometry.stops.at(-1).height - 1;
    if (topStop || options.current.contentInteraction === "scrolls") return atTop && dy > 0;
    return true;
  }

  // grabber and toolbar: pointer events for every input type
  let pointer = null;
  let suppressClick = false;

  function onPointerDown(event) {
    if (closing || event.button !== 0) return;
    if (!event.target.closest("[data-sheet-drag]")) return;
    pointer = { id: event.pointerId, y: event.clientY, dragging: false };
  }

  function onPointerMove(event) {
    if (!pointer || event.pointerId !== pointer.id) return;
    if (!pointer.dragging) {
      if (Math.abs(event.clientY - pointer.y) < DRAG_SLOP) return;
      pointer.dragging = true;
      sheet.setPointerCapture(pointer.id);
      beginDrag(pointer.y);
    }
    moveDrag(event.clientY);
  }

  function onPointerUp(event) {
    if (!pointer || event.pointerId !== pointer.id) return;
    if (pointer.dragging) {
      endDrag();
      // the click that follows a drag would otherwise press the grabber or a toolbar button
      suppressClick = true;
      setTimeout(() => (suppressClick = false));
    }
    pointer = null;
  }

  function onClick(event) {
    if (!suppressClick) return;
    event.stopPropagation();
    event.preventDefault();
  }

  // content: touch events, because only a non-passive touchmove can stop a scroll that has not started
  let touch = null;

  function onTouchStart(event) {
    if (closing || event.touches.length > 1) return;
    if (event.target.closest("[data-sheet-drag]")) return;
    const { clientX, clientY } = event.touches[0];
    touch = { x: clientX, y: clientY, decided: false, dragging: false };
  }

  function onTouchMove(event) {
    if (!touch) return;
    const { clientX, clientY } = event.touches[0];
    if (!touch.decided) {
      const dx = clientX - touch.x;
      const dy = clientY - touch.y;
      if (!dx && !dy) return;
      touch.decided = true;
      touch.dragging = sheetTakesTouch(dx, dy);
      if (touch.dragging) beginDrag(touch.y);
    }
    if (!touch.dragging) return;
    event.preventDefault();
    moveDrag(clientY);
  }

  function onTouchEnd() {
    if (touch?.dragging && gesture) endDrag();
    touch = null;
  }

  function onScroll() {
    sheet.toggleAttribute("data-scrolled", scroller.scrollTop > 0);
  }

  function onKeyDown(event) {
    if (event.key !== "Escape" || closing || !options.current.dismissable) return;
    event.preventDefault();
    options.current.requestDismiss();
  }

  // zooming writes the sheet's height every frame, which is not a layout change to follow
  const resize = new ResizeObserver(() => geometry.regular && !morphing() && relayout());
  resize.observe(sheet);

  const listeners = [
    [sheet, "pointerdown", onPointerDown],
    [sheet, "pointermove", onPointerMove],
    [sheet, "pointerup", onPointerUp],
    [sheet, "pointercancel", onPointerUp],
    [sheet, "click", onClick, true],
    [scroller, "touchstart", onTouchStart, { passive: true }],
    [scroller, "touchmove", onTouchMove, { passive: false }],
    [scroller, "touchend", onTouchEnd],
    [scroller, "touchcancel", onTouchEnd],
    [scroller, "scroll", onScroll, { passive: true }],
    [document, "keydown", onKeyDown],
    [window, "resize", relayout],
  ];
  for (const [target, type, listener, flags] of listeners)
    target.addEventListener(type, listener, flags);

  function destroy() {
    stop();
    resize.disconnect();
    for (const [target, type, listener, flags] of listeners)
      target.removeEventListener(type, listener, flags);
    applyModality(false);
    stagePage(0);
    if (zoom) zoom.source.style.visibility = "";
    zoom?.copy.remove();
  }

  return { present, dismiss, snap, relayout, destroy };
}
