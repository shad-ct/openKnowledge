"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Loader2, ChevronDown } from "lucide-react";

export default function SurpriseMe() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState("Anything");
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const modes = [
    { name: "Anything", desc: "True random selection" },
    { name: "Physics", desc: "Scientific explorations of space and time" },
    { name: "Computer Science", desc: "Pioneering computing & AI papers" },
    { name: "Philosophy", desc: "Deep philosophical treatises & critiques" },
    { name: "Books", desc: "Classic books and public domain literature" },
    { name: "Papers", desc: "Peer-reviewed scientific publications" },
    { name: "Classics", desc: "Seminal papers with huge historical impact" },
    { name: "Hidden Gems", desc: "Fascinating modern works with fewer citations" },
  ];

  const triggerDiscovery = async () => {
    setLoading(true);
    setDropdownOpen(false);
    try {
      const response = await fetch(`/api/discover/random?mode=${encodeURIComponent(mode)}`);
      if (response.ok) {
        const work = await response.json();
        if (work && work.id) {
          router.push(`/works/${work.id}`);
        } else {
          alert("No matching works found. Try another mode!");
        }
      } else {
        alert("Failed to find a surprise. Please try again!");
      }
    } catch (e) {
      console.error(e);
      alert("An error occurred during discovery lookup.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="inline-flex rounded-full bg-slate-900 border border-slate-800 p-1 shadow-inner relative">
        {/* Surprise button */}
        <button
          onClick={triggerDiscovery}
          disabled={loading}
          className="flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-600 px-6 py-2.5 text-sm font-semibold text-white hover:from-indigo-500 hover:to-violet-500 transition-all hover:scale-102 hover:shadow-lg hover:shadow-indigo-500/25 active:scale-98 focus:outline-none"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-white" />
              Spinning Library...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4 text-amber-200 fill-amber-200 animate-pulse" />
              Surprise Me
            </>
          )}
        </button>

        {/* Dropdown toggle */}
        <button
          onClick={() => setDropdownOpen(!dropdownOpen)}
          className="flex h-10 w-10 items-center justify-center rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition-colors focus:outline-none"
          title="Select discovery mode"
        >
          <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${dropdownOpen ? "rotate-180" : ""}`} />
        </button>

        {/* Dropdown Options */}
        {dropdownOpen && (
          <div className="absolute top-full left-1/2 z-40 mt-2 w-72 -translate-x-1/2 overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 p-2 shadow-2xl shadow-indigo-950/50 animate-fade-in">
            <div className="px-3 py-1.5 border-b border-slate-900/60 mb-1">
              <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-500 font-mono">
                Discovery Channels
              </span>
            </div>
            <div className="space-y-0.5 max-h-64 overflow-y-auto">
              {modes.map((m) => (
                <button
                  key={m.name}
                  onClick={() => {
                    setMode(m.name);
                    setDropdownOpen(false);
                  }}
                  className={`flex flex-col w-full text-left rounded-lg px-3 py-2 transition-all ${
                    mode === m.name
                      ? "bg-indigo-650 text-white font-medium shadow-inner"
                      : "hover:bg-slate-900/80 text-slate-300 hover:text-white"
                  }`}
                >
                  <span className="text-xs font-semibold">{m.name}</span>
                  <span className="text-[9px] text-slate-400 mt-0.5 line-clamp-1">{m.desc}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      
      {/* Selected channel preview */}
      <span className="text-[11px] font-medium text-slate-500 font-mono">
        Active Channel: <span className="text-indigo-400 font-semibold">{mode}</span>
      </span>
    </div>
  );
}
