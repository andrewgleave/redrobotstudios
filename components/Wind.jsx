import { useEffect, useRef, useState } from "react";

// a recording of the iPhone app's fibre field. it starts paused when the reader asks for reduced motion.
export default function Wind() {
  const video = useRef(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const followPreference = () => setPlaying(!motion.matches);
    followPreference();
    motion.addEventListener("change", followPreference);
    return () => motion.removeEventListener("change", followPreference);
  }, []);

  useEffect(() => {
    if (playing) video.current.play().catch(() => setPlaying(false));
    else video.current.pause();
  }, [playing]);

  return (
    <div className="relative w-full h-full bg-black">
      <video
        ref={video}
        className="block w-full h-full object-cover"
        src="/images/weatherview-arrow.mp4"
        poster="/images/weatherview-arrow.jpg"
        width={704}
        height={576}
        muted
        loop
        playsInline
        aria-label="WeatherView on iPhone. Glowing strands bend in the wind at Rhosneigr, 33 mph from the south-south-east, then gather into an arrow pointing into the wind and scatter again."
      />
      <button
        className="absolute bottom-2 right-2 w-11 h-11 grid place-items-center rounded-full bg-black/60 text-white cursor-pointer hover:bg-black/80"
        onClick={() => setPlaying(!playing)}
        aria-label={playing ? "Pause wind" : "Play wind"}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <path d={playing ? "M3 2h3v12H3zm7 0h3v12h-3z" : "M3 1l12 7-12 7z"} />
        </svg>
      </button>
    </div>
  );
}
