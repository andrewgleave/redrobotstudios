import { useEffect, useRef } from "react";

// images in a horizontal scroller that snaps to each one. an image with a preview shows that element in place of a file.
// the page index is owned by the caller so PageDots can sit beside the link or button the images are in:
// buttons cannot nest inside either.
export default function ImageView({ images, index = 0, onIndexChange }) {
  const scroller = useRef(null);
  const page = useRef(index);

  useEffect(() => {
    page.current = index;
  }, [index]);

  // the media changes width when a card opens and closes, and scrollLeft stays in pixels.
  // some browsers re-snap after that and some leave the scroller between two pages, so the page is put back here.
  useEffect(() => {
    const element = scroller.current;
    if (!element) return;
    const observer = new ResizeObserver(() =>
      element.scrollTo({ left: page.current * element.clientWidth, behavior: "instant" }),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // a dot press moves the scroll position. an index that already matches came from a scroll.
  useEffect(() => {
    const element = scroller.current;
    if (!element?.clientWidth) return;
    if (pageAt(element) === index) return;
    element.scrollTo({ left: index * element.clientWidth });
  }, [index]);

  if (images.length === 1) return images[0].preview ?? <Image image={images[0]} priority />;

  function onScroll() {
    const element = scroller.current;
    if (!element.clientWidth) return;
    const page = pageAt(element);
    if (page !== index) onIndexChange(page);
  }

  return (
    <div
      ref={scroller}
      onScroll={onScroll}
      className="flex h-full w-full self-stretch snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain motion-safe:scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {images.map((image, i) => (
        <div
          key={image.src ?? i}
          className="flex h-full w-full flex-none snap-center snap-always items-center justify-center"
        >
          {image.preview ?? <Image image={image} priority={i === 0} />}
        </div>
      ))}
    </div>
  );
}

function Image({ image, priority }) {
  return (
    <img
      src={image.src}
      width={image.width}
      height={image.height}
      alt={image.alt || ""}
      className={image.width ? "max-h-full" : "w-full"}
      loading={priority ? undefined : "lazy"}
      draggable={false}
    />
  );
}

function pageAt(element) {
  return Math.round(element.scrollLeft / element.clientWidth);
}

// absolutely placed, so its parent must be positioned and the same box as the images
export function PageDots({ count, index, onSelect }) {
  const buttons = useRef([]);
  if (count < 2) return null;

  function moveFocus(offset) {
    const next = (index + offset + count) % count;
    onSelect(next);
    buttons.current[next]?.focus();
  }

  // on touch the dots pass taps through to the card. swiping is the way to page there.
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-3 z-1 flex justify-center">
      <div className="flex rounded-full bg-black/25 p-1 backdrop-blur-md pointer-fine:pointer-events-auto">
        {Array.from({ length: count }, (_, i) => (
          <button
            key={i}
            ref={(button) => {
              buttons.current[i] = button;
            }}
            type="button"
            aria-label={`Show image ${i + 1} of ${count}`}
            aria-current={i === index}
            tabIndex={i === index ? 0 : -1}
            onClick={() => onSelect(i)}
            onKeyDown={(event) => {
              if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
              event.preventDefault();
              moveFocus(event.key === "ArrowLeft" ? -1 : 1);
            }}
            className="flex size-3.5 cursor-pointer items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-white"
          >
            <span
              className={`block size-1.5 rounded-full bg-white transition duration-200 motion-reduce:transition-none ${
                i === index ? "scale-115 opacity-100" : "opacity-55"
              }`}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
