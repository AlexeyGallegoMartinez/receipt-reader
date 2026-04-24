import { useAppContext } from "../context/AppContext";

function SunIcon() {
  return (
    <svg aria-hidden="true" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2.2M12 19.8V22M4.9 4.9l1.5 1.5M17.6 17.6l1.5 1.5M2 12h2.2M19.8 12H22M4.9 19.1l1.5-1.5M17.6 6.4l1.5-1.5" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg aria-hidden="true" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M20 15.2A8.5 8.5 0 0 1 8.8 4a8.8 8.8 0 1 0 11.2 11.2Z" />
    </svg>
  );
}

export default function HeaderBar() {
  const { theme, toggleTheme, isBusy, message } = useAppContext();

  return (
    <header className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">ReceiptReader MVP Setup</h1>
        <p className="muted-text mt-1 text-sm">Collapsible analysis results and Receipt Reader Matcher workflow.</p>
        <p className={`status-banner mt-2 text-sm ${isBusy ? "status-busy" : "status-ready"}`}>
          Status: {isBusy ? "Working..." : message}
        </p>
      </div>

      <button className="btn btn-ghost inline-flex items-center gap-2" onClick={toggleTheme} type="button">
        {theme === "light" ? <MoonIcon /> : <SunIcon />}
        {theme === "light" ? "Dark Mode" : "Light Mode"}
      </button>
    </header>
  );
}
