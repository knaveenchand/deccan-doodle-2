import { useState, FormEvent } from "react";
import { Settings, Save, Shield, Smartphone, Sliders, RefreshCw, LogOut } from "lucide-react";

interface SettingsPanelProps {
  settings: {
    deviceId: string;
    aiProviderId: string;
    expiresHours: number;
    timerSeconds: number;
    serverUrl: string;
    mirrorCamera?: boolean;
    subject: string;
    prompt_id: string;
    wifiSsid?: string;
    useDummyWorkflow?: boolean;
    maxLowResKb?: number;
  };
  onSave: (settings: any) => void;
  onClose: () => void;
  onLogout?: () => void;
  onFetchSubjects: () => Promise<boolean>;
  subjects: string[];
}

export default function SettingsPanel({ 
  settings, 
  onSave, 
  onClose, 
  onLogout,
  onFetchSubjects,
  subjects 
}: SettingsPanelProps) {
  const [deviceId, setDeviceId] = useState(settings.deviceId);
  const [aiProviderId, setAiProviderId] = useState(settings.aiProviderId);
  const [expiresHours, setExpiresHours] = useState(settings.expiresHours);
  const [timerSeconds, setTimerSeconds] = useState(settings.timerSeconds);
  const [serverUrl, setServerUrl] = useState(settings.serverUrl);
  const [mirrorCamera, setMirrorCamera] = useState(settings.mirrorCamera ?? false);
  const [subject, setSubject] = useState(settings.subject || "Physics");
  const [promptId, setPromptId] = useState(settings.prompt_id || "2");
  const [wifiSsid, setWifiSsid] = useState(settings.wifiSsid || "DeccanDoodle_Kiosk_5G");
  const [useDummyWorkflow, setUseDummyWorkflow] = useState(settings.useDummyWorkflow ?? false);
  const [maxLowResKb, setMaxLowResKb] = useState(settings.maxLowResKb ?? 50);
  const [success, setSuccess] = useState(false);

  const [fetchingSubjects, setFetchingSubjects] = useState(false);
  const [fetchResult, setFetchResult] = useState<{ success: boolean; message: string } | null>(null);

  const handleFetchSubjectsClick = async () => {
    setFetchingSubjects(true);
    setFetchResult(null);
    try {
      const ok = await onFetchSubjects();
      if (ok) {
        setFetchResult({ success: true, message: "Successfully synced subjects with database." });
      } else {
        setFetchResult({ success: false, message: "Failed to fetch subjects. Check backend connection." });
      }
    } catch (e) {
      setFetchResult({ success: false, message: "Error contacting backend." });
    } finally {
      setFetchingSubjects(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSave({
      deviceId,
      aiProviderId,
      expiresHours,
      timerSeconds,
      serverUrl,
      mirrorCamera,
      subject,
      prompt_id: promptId,
      wifiSsid,
      useDummyWorkflow,
      maxLowResKb,
    });
    setSuccess(true);
    setTimeout(() => {
      setSuccess(false);
      onClose();
    }, 1200);
  };

  return (
    <div id="settings_panel_overlay" className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 md:p-6 overflow-y-auto">
      <div id="settings_dialog_card" className="w-full max-w-2xl max-h-[92vh] md:max-h-[88vh] flex flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 shadow-2xl my-auto">
        {/* Header - Fixed at top */}
        <div className="flex items-center justify-between bg-zinc-950 px-5 py-3.5 md:px-6 md:py-4 border-b border-zinc-800 shrink-0">
          <div className="flex items-center gap-2.5 text-white font-sans text-sm md:text-base font-bold uppercase tracking-tight">
            <Settings className="h-5 w-5 text-orange-500 animate-spin-slow shrink-0" />
            <span>Kiosk App Configuration & Printer Setup</span>
          </div>
          <button 
            type="button"
            onClick={onClose}
            className="rounded-lg bg-zinc-900 p-1.5 text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0 overflow-hidden">
          {/* Scrollable Form Body */}
          <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 scrollbar-thin">
            {success && (
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3.5 text-sm text-emerald-400 font-medium">
                ✓ App Configuration persisted locally to Samsung Galaxy Tab A storage.
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Device & Server Details */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 border-b border-zinc-800 pb-2 text-zinc-300 font-bold text-sm uppercase font-sans">
                  <Smartphone className="h-4 w-4 text-orange-400 shrink-0" />
                  <span>Android Tablet Registry</span>
                </div>

                {/* Device ID */}
                <div className="space-y-1.5">
                  <label className="text-xs font-mono font-medium text-zinc-400 uppercase tracking-wider">
                    Registered 15-Digit Device ID
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={15}
                    value={deviceId}
                    onChange={(e) => setDeviceId(e.target.value.replace(/\D/g, ""))}
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 font-mono text-sm text-white placeholder-zinc-600 outline-none focus:border-orange-500"
                  />
                </div>

                {/* AI Provider ID */}
                <div className="space-y-1.5">
                  <label className="text-xs font-mono font-medium text-zinc-400 uppercase tracking-wider">
                    AI Provider ID (from admin table)
                  </label>
                  <input
                    type="text"
                    required
                    value={aiProviderId}
                    onChange={(e) => setAiProviderId(e.target.value)}
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 font-mono text-sm text-white outline-none focus:border-orange-500"
                  />
                </div>

                {/* Server Base URL */}
                <div className="space-y-1.5">
                  <label className="text-xs font-mono font-medium text-zinc-400 uppercase tracking-wider">
                    PHP Backend Base URL
                  </label>
                  <input
                    type="url"
                    required
                    value={serverUrl}
                    onChange={(e) => setServerUrl(e.target.value)}
                    placeholder="https://ai.parishkaar.com/deccandoodle"
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 font-mono text-sm text-white outline-none focus:border-orange-500"
                  />
                </div>

                {/* Expiry hours */}
                <div className="space-y-1.5">
                  <label className="text-xs font-mono font-medium text-zinc-400 uppercase tracking-wider">
                    Authentication Token Life (Hours)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={720}
                    value={expiresHours}
                    onChange={(e) => setExpiresHours(parseInt(e.target.value) || 24)}
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 font-mono text-sm text-white outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              {/* Custom parameters */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 border-b border-zinc-800 pb-2 text-zinc-300 font-bold text-sm uppercase font-sans">
                  <Sliders className="h-4 w-4 text-orange-400 shrink-0" />
                  <span>Doodle Parameters & Timer</span>
                </div>

                {/* Photo Countdown */}
                <div className="space-y-1.5">
                  <label className="text-xs font-mono font-medium text-zinc-400 uppercase tracking-wider">
                    Camera Timer Countdown (Seconds)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={timerSeconds}
                    onChange={(e) => setTimerSeconds(parseInt(e.target.value) || 6)}
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 font-mono text-sm text-white outline-none focus:border-orange-500"
                  />
                </div>

                {/* Default Subject and Sync */}
                <div className="space-y-1.5">
                  <label className="text-xs font-mono font-medium text-zinc-400 uppercase tracking-wider block">
                    Default Subject
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="flex-1 rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 font-mono text-sm text-white outline-none focus:border-orange-500"
                    >
                      {subjects.map((sub) => (
                        <option key={sub} value={sub}>{sub}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleFetchSubjectsClick}
                      disabled={fetchingSubjects}
                      className="px-4 rounded-xl border border-orange-500/50 bg-orange-950/20 text-orange-400 hover:bg-orange-600 hover:text-white transition-all text-xs font-bold font-mono shrink-0 flex items-center justify-center gap-2 disabled:opacity-55 cursor-pointer"
                    >
                      <RefreshCw className={`h-4 w-4 ${fetchingSubjects ? "animate-spin" : ""}`} />
                      <span>{fetchingSubjects ? "Syncing..." : "Sync List"}</span>
                    </button>
                  </div>
                  {fetchResult && (
                    <p className={`text-[10px] font-mono mt-1 ${fetchResult.success ? "text-emerald-400" : "text-red-400"}`}>
                      {fetchResult.message}
                    </p>
                  )}
                </div>

                {/* Prompt ID */}
                <div className="space-y-1.5">
                  <label className="text-xs font-mono font-medium text-zinc-400 uppercase tracking-wider">
                    Prompt ID (Default: 2)
                  </label>
                  <input
                    type="text"
                    required
                    value={promptId}
                    onChange={(e) => setPromptId(e.target.value)}
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 font-mono text-sm text-white outline-none focus:border-orange-500"
                    placeholder="2"
                  />
                </div>

                {/* Camera Mirroring Option */}
                <div className="space-y-1.5 pt-1">
                  <label className="text-xs font-mono font-medium text-zinc-400 uppercase tracking-wider block">
                    Camera Mirror Mode
                  </label>
                  <div className="flex items-center gap-3.5 rounded-xl border border-zinc-800 bg-zinc-950/60 p-3">
                    <input
                      type="checkbox"
                      id="mirrorCamera"
                      checked={mirrorCamera}
                      onChange={(e) => setMirrorCamera(e.target.checked)}
                      className="h-4 w-4 rounded border-zinc-700 bg-zinc-900 text-orange-500 accent-orange-500 focus:ring-0 cursor-pointer"
                    />
                    <label htmlFor="mirrorCamera" className="text-xs text-zinc-300 leading-normal cursor-pointer select-none">
                      **Mirror Camera** (Captures portrait exactly as previewed on screen; recommended for front camera)
                    </label>
                  </div>
                </div>

                {/* Dummy Testing Workflow (Bypass AI) Option */}
                <div className="space-y-1.5 pt-1">
                  <label className="text-xs font-mono font-medium text-zinc-400 uppercase tracking-wider block">
                    Testing Mode
                  </label>
                  <div className="flex items-center gap-3.5 rounded-xl border border-zinc-800 bg-zinc-950/60 p-3">
                    <input
                      type="checkbox"
                      id="useDummyWorkflow"
                      checked={useDummyWorkflow}
                      onChange={(e) => setUseDummyWorkflow(e.target.checked)}
                      className="h-4 w-4 rounded border-zinc-700 bg-zinc-900 text-orange-500 accent-orange-500 focus:ring-0 cursor-pointer"
                    />
                    <label htmlFor="useDummyWorkflow" className="text-xs text-zinc-300 leading-normal cursor-pointer select-none font-bold text-orange-400">
                      **Bypass AI (Dummy Testing)** — Directly display the captured photo without sending to transform.php
                    </label>
                  </div>
                </div>

                {/* Low Res Target Size Field */}
                <div className="space-y-1.5">
                  <label className="text-xs font-mono font-medium text-zinc-400 uppercase tracking-wider block">
                    Max Low-Res Size (KB)
                  </label>
                  <input
                    type="number"
                    min="10"
                    max="500"
                    required
                    value={maxLowResKb}
                    onChange={(e) => setMaxLowResKb(Number(e.target.value))}
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 font-mono text-sm text-white outline-none focus:border-orange-500"
                    placeholder="50"
                  />
                  <span className="text-[11px] text-zinc-500 font-sans block">
                    Target image size limit in KB when tapping "Confirm (Low Res)" (Default: 50 KB).
                  </span>
                </div>

                {/* Wi-Fi SSID Field */}
                <div className="space-y-1.5">
                  <label className="text-xs font-mono font-medium text-zinc-400 uppercase tracking-wider block">
                    Wi-Fi SSID Display
                  </label>
                  <input
                    type="text"
                    required
                    value={wifiSsid}
                    onChange={(e) => setWifiSsid(e.target.value)}
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 font-mono text-sm text-white outline-none focus:border-orange-500"
                    placeholder="e.g. DeccanDoodle_Kiosk_5G"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Action buttons footer pinned at bottom */}
          <div className="shrink-0 bg-zinc-950 px-4 md:px-6 py-3.5 border-t border-zinc-800 flex gap-3">
            {onLogout && (
              <button
                type="button"
                onClick={() => {
                  onLogout();
                  onClose();
                }}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-red-800/80 bg-red-950/40 py-3 text-sm font-semibold text-red-400 hover:bg-red-900 hover:text-white transition-colors cursor-pointer"
                title="Log Out Session"
              >
                <LogOut className="h-4 w-4 shrink-0" />
                <span>Log Out</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-zinc-700 bg-transparent py-3 text-sm font-semibold text-zinc-300 transition-colors hover:bg-zinc-800 cursor-pointer"
            >
              Close
            </button>
            <button
              type="submit"
              className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-orange-600 py-3 text-sm font-semibold text-white transition-colors hover:bg-orange-500 cursor-pointer"
            >
              <Save className="h-4 w-4 shrink-0" />
              <span>Save Configuration</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
