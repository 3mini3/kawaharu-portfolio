(() => {
  const root = document.documentElement;
  const key = "kawaharu.manualScene";
  const override = () => new URLSearchParams(location.search).get("scene");
  function initialScene() {
    const preview = override();
    if (preview === "day" || preview === "night") return preview;
    try { return sessionStorage.getItem(key) === "day" ? "day" : "night"; }
    catch { return "night"; }
  }
  root.dataset.scene = initialScene();
  document.addEventListener("DOMContentLoaded", () => {
    const button = document.createElement("button");
    button.id = "scene-mode";
    button.type = "button";
    // Pixelarticons 2.4.2, MIT. See pixelarticons-LICENSE.txt.
    button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path class="sun" d="M13 22h-2v-3h2v3Zm-6-3H5v-2h2v2Zm12 0h-2v-2h2v2Zm-4-2H9v-2h6v2Zm-6-2H7V9h2v6Zm8 0h-2V9h2v6ZM5 13H2v-2h3v2Zm17 0h-3v-2h3v2Zm-7-4H9V7h6v2ZM7 7H5V5h2v2Zm12 0h-2V5h2v2Zm-6-2h-2V2h2v3Z"/><path class="moon" d="M18 22H8v-2h10v2ZM8 20H6v-2h2v2Zm12 0h-2v-2h2v2ZM6 18H4v-2h2v2Zm16 0h-2v-4h-2v-2h2v-2h2v8ZM4 16H2V6h2v10Zm14 0h-6v-2h6v2Zm-6-2h-2v-2h2v2Zm-2-2H8V6h2v6ZM6 6H4V4h2v2Zm8-2h-2v2h-2V4H6V2h8v2Z"/></svg>';
    function show(mode) {
      root.dataset.scene = mode;
      button.title = mode === "night" ? "昼に切り替える" : "夜に切り替える";
      button.setAttribute("aria-label",button.title);
    }
    button.addEventListener("click", () => {
      const next = root.dataset.scene === "night" ? "day" : "night";
      show(next);
      try { sessionStorage.setItem(key,next); } catch {}
      if (override()) {
        const url = new URL(location.href);
        url.searchParams.delete("scene");
        try { history.replaceState(history.state,"",url); } catch {}
      }
    });
    const nav = document.querySelector("body.b nav");
    if (nav) nav.insertBefore(button,nav.lastElementChild);
    else document.body.append(button);
    show(root.dataset.scene);
    window.addEventListener("pageshow",e=>{if(e.persisted)show(initialScene())});
  });
})();

