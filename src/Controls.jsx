import { useEffect, useRef, useState } from "react";
import { createSky } from "./sky";

export function Sky() {
  const canvas = useRef(null);
  const sky = useRef(null);
  const [clear, setClear] = useState(false);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const engine = createSky(
      canvas.current,
      document.querySelector(".profile"),
    );
    sky.current = engine;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    setPlaying(!reduced.matches);
    const onReducedChange = () => setPlaying(!reduced.matches);
    reduced.addEventListener("change", onReducedChange);
    const escape = (e) => {
      if (e.key === "Escape") setClear(false);
    };
    window.addEventListener("keydown", escape);
    return () => {
      engine.destroy();
      sky.current = null;
      reduced.removeEventListener("change", onReducedChange);
      window.removeEventListener("keydown", escape);
    };
  }, []);
  useEffect(() => sky.current?.play(playing), [playing]);
  useEffect(() => {
    document.body.classList.toggle("clear", clear);
    const main = document.querySelector("main");
    if (main) main.inert = clear;
    return () => {
      document.body.classList.remove("clear");
      const currentMain = document.querySelector("main");
      if (currentMain) currentMain.inert = false;
    };
  }, [clear]);
  const view = clear ? "情報を表示" : "景色だけを見る";
  const motion = playing ? "アニメーションを停止" : "アニメーションを再生";
  return (
    <>
      <div aria-hidden="true" className="scene">
        <img src="/sky.png" alt="" />
        <canvas ref={canvas} />
        <img src="/land.png" alt="" />
        <canvas className="daylight" />
      </div>
      <div className="controls">
        <button
          className="view"
          title={view}
          aria-label={view}
          aria-pressed={clear}
          onClick={() => setClear(!clear)}
        >
          {/* Pixelarticons 2.4.2 · MIT · public/pixelarticons-LICENSE.txt */}
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={clear ? "M0 10h2v4H0zm24 0h-2v4h2zm-8 0h-2v2h2zm-6 0H8v4h2zM2 8h2v2H2zm0 8h2v-2H2zm20-8h-2v2h2zm0 8h-2v-2h2zM4 6h4v2H4zm0 12h4v-2H4zM20 6h-4v2h4zM10 4h6v2h-6zM8 20h8v-2H8zm4-12h2v2h-2zm-2 6h4v2h-4zM8 8h2v2H8zm2 2h2v4h-2zm2 2h2v2h-2z" : "M16 20H8v-2h8v2Zm-8-2H4v-2h4v2Zm12 0h-4v-2h4v2ZM4 16H2v-2h2v2Zm10-6h-2v2h2v-2h2v4h-2v2h-4v-2H8v-4h2V8h4v2Zm8 6h-2v-2h2v2ZM2 14H0v-4h2v4Zm22 0h-2v-4h2v4ZM4 10H2V8h2v2Zm18 0h-2V8h2v2ZM8 8H4V6h4v2Zm12 0h-4V6h4v2Zm-4-2H8V4h8v2Z"} />
            {clear && <path d="M6 6h2v2H6zM4 4h2v2H4zM2 2h2v2H2zm12 12h2v2h-2zm2 2h2v2h-2zm2 2h2v2h-2zm2 2h2v2h-2z" />}
          </svg>
        </button>
        <button
          className="motion"
          title={motion}
          aria-label={motion}
          onClick={() => setPlaying(!playing)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d={playing ? "M10 20H4V4h6v16Zm8-16v16h-6V4h6Zm-4 2v12h2V6h-2ZM6 18h2V6H6v12Z" : "M15 11h-2V9h2zm0 4h-2v-2h2zm-2 2h-2v-2h2zm0-8h-2V7h2zm-2-2H9V5h2zM9 21H7V3h2zm6-8h2v-2h-2zm-6 4h2v2H9z"}
            />
          </svg>
        </button>
      </div>
    </>
  );
}
const images = [
  { id: "photo", name: "プロフィール写真" },
  { id: "paw", name: "肉球アイコン" },
];
export function Portraits() {
  const dialog = useRef(null);
  const trigger = useRef(null);
  const [active, setActive] = useState(null);
  useEffect(() => {
    if (active) dialog.current.showModal();
  }, [active]);
  return (
    <>
      <div className="icons">
        {images.map((image) => (
          <button
            key={image.id}
            className={image.id}
            aria-label={image.name + "を拡大"}
            aria-haspopup="dialog"
            aria-controls="portrait"
            onClick={(event) => {
              trigger.current = event.currentTarget;
              setActive(image);
            }}
          >
            <img
              src={"/" + image.id + ".png"}
              alt={"かわはるの" + image.name}
              draggable={false}
            />
          </button>
        ))}
      </div>
      <dialog
        id="portrait"
        ref={dialog}
        aria-label={active?.name}
        onClose={() => {
          setActive(null);
          trigger.current?.focus({ preventScroll: true });
        }}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        {active && (
          <img
            src={"/" + active.id + ".png"}
            alt={"かわはるの" + active.name}
          />
        )}
        <button
          aria-label="画像を閉じる"
          onClick={() => dialog.current.close()}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path
              d="M3 3l10 10M3 13L13 3"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            />
          </svg>
        </button>
      </dialog>
    </>
  );
}


