import { useState, useEffect } from "react";
import { Printer, Wifi, Droplet, FileText, CheckCircle2, RotateCw } from "lucide-react";

interface PrinterStatusProps {
  isPrinting: boolean;
  printImageSrc: string | null;
  onFinished: () => void;
}

export default function PrinterStatus({ isPrinting, printImageSrc, onFinished }: PrinterStatusProps) {
  const [progress, setProgress] = useState(0);
  const [inkC, setInkC] = useState(88);
  const [inkM, setInkM] = useState(74);
  const [inkY, setInkY] = useState(91);
  const [inkK, setInkK] = useState(62);
  const [logs, setLogs] = useState<string[]>([
    "Epson Picture Mate PM 520 initialized.",
    "Ready for high-quality caricature printing..."
  ]);

  // Simulate print cycle
  useEffect(() => {
    if (isPrinting && printImageSrc) {
      setProgress(0);
      setLogs((prev) => [
        ...prev,
        "Received print command.",
        "Connecting to Epson PM 520 at 192.168.1.105...",
        "Connection successful (ESC/P-R Protocol v3.1).",
        "Uploading caricature payload (6.8 MB)...",
        "Feeding Photo Paper (4 x 6 inch)...",
        "Print job started. Moving print head..."
      ]);

      const interval = setInterval(() => {
        setProgress((prev) => {
          const next = prev + 5;
          if (next >= 100) {
            clearInterval(interval);
            
            // Deduct some ink randomly
            setInkC((i) => Math.max(5, i - 2));
            setInkM((i) => Math.max(5, i - 3));
            setInkY((i) => Math.max(5, i - 2));
            setInkK((i) => Math.max(5, i - 4));

            setLogs((prevLogs) => [
              ...prevLogs,
              "Printed line 540/540.",
              "Ejecting paper slot...",
              "Print command executed successfully! Epson PM 520 returned STATUS_SUCCESS (0x00)."
            ]);

            setTimeout(() => {
              onFinished();
            }, 1800);

            return 100;
          }

          // Add periodic logs for professional "tech realism"
          if (next === 20) {
            setLogs((prevLogs) => [...prevLogs, "Sending ESC/P-R block: [ESC](r [0x01, 0x00, 0x02, 0x00]..."]);
          } else if (next === 40) {
            setLogs((prevLogs) => [...prevLogs, "Print Head Pass 12/48: Ink firing optimal."]);
          } else if (next === 60) {
            setLogs((prevLogs) => [...prevLogs, "Sending ESC/P-R block: [ESC](g [0x04, 0x00, 0xC4]..."]);
          } else if (next === 80) {
            setLogs((prevLogs) => [...prevLogs, "Print Head Pass 36/48: Completing gloss layer."]);
          }

          return next;
        });
      }, 250);

      return () => clearInterval(interval);
    }
  }, [isPrinting, printImageSrc]);

  return (
    <div id="printer_status_panel" className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-orange-600/10 p-2.5 text-orange-500">
            <Printer className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-sans text-base font-bold text-white">Epson Picture Mate PM 520</h3>
            <p className="font-mono text-xs text-zinc-500 uppercase">Default Setup — Wi-Fi Network</p>
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400">
          <Wifi className="h-3.5 w-3.5 animate-pulse" />
          <span>CONNECTED</span>
        </div>
      </div>

      {/* Ink levels */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono font-medium text-zinc-400 uppercase tracking-wider">Cartridge Levels</span>
          <span className="text-xs font-mono text-zinc-500">Model: T372 (Color/Black)</span>
        </div>
        <div className="grid grid-cols-4 gap-3">
          {/* Cyan */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-3 text-center">
            <div className="mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-full bg-cyan-500/10 text-cyan-400">
              <Droplet className="h-4 w-4 fill-cyan-400" />
            </div>
            <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
              <div className="h-full bg-cyan-500" style={{ width: `${inkC}%` }} />
            </div>
            <span className="mt-1.5 block font-mono text-xs font-bold text-white">{inkC}%</span>
            <span className="block font-mono text-[9px] text-zinc-500 uppercase">Cyan</span>
          </div>

          {/* Magenta */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-3 text-center">
            <div className="mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-full bg-pink-500/10 text-pink-400">
              <Droplet className="h-4 w-4 fill-pink-400" />
            </div>
            <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
              <div className="h-full bg-pink-500" style={{ width: `${inkM}%` }} />
            </div>
            <span className="mt-1.5 block font-mono text-xs font-bold text-white">{inkM}%</span>
            <span className="block font-mono text-[9px] text-zinc-500 uppercase">Magenta</span>
          </div>

          {/* Yellow */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-3 text-center">
            <div className="mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-full bg-yellow-500/10 text-yellow-400">
              <Droplet className="h-4 w-4 fill-yellow-400" />
            </div>
            <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
              <div className="h-full bg-yellow-500" style={{ width: `${inkY}%` }} />
            </div>
            <span className="mt-1.5 block font-mono text-xs font-bold text-white">{inkY}%</span>
            <span className="block font-mono text-[9px] text-zinc-500 uppercase">Yellow</span>
          </div>

          {/* Black */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-3 text-center">
            <div className="mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-full bg-zinc-400/10 text-zinc-300">
              <Droplet className="h-4 w-4 fill-zinc-300" />
            </div>
            <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
              <div className="h-full bg-zinc-400" style={{ width: `${inkK}%` }} />
            </div>
            <span className="mt-1.5 block font-mono text-xs font-bold text-white">{inkK}%</span>
            <span className="block font-mono text-[9px] text-zinc-500 uppercase">Black</span>
          </div>
        </div>
      </div>

      {/* Printing progress simulation overlay */}
      {isPrinting && printImageSrc && (
        <div className="rounded-xl border border-orange-500/30 bg-orange-500/5 p-4 space-y-4 animate-pulse">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-orange-400">
              <RotateCw className="h-4 w-4 animate-spin" />
              <span>Printing Caricature...</span>
            </div>
            <span className="font-mono text-xs font-bold text-orange-400">{progress}%</span>
          </div>

          <div className="h-2 w-full bg-zinc-800 rounded-full overflow-hidden">
            <div className="h-full bg-orange-500 transition-all duration-200" style={{ width: `${progress}%` }} />
          </div>

          {/* Interactive Caricature Paper sliding animation out of Epson printer! */}
          <div className="relative mx-auto h-44 w-32 overflow-hidden rounded-md border border-zinc-800 bg-zinc-900 shadow-lg">
            <div 
              className="absolute bottom-0 left-0 right-0 overflow-hidden bg-white transition-all duration-200"
              style={{ height: `${progress}%` }}
            >
              <img 
                src={printImageSrc} 
                alt="Printing caricature" 
                className="h-44 w-full object-cover filter brightness-105"
              />
              {/* Scanline representing printhead ink jet firing */}
              <div className="absolute top-0 left-0 right-0 h-1 bg-cyan-400 shadow-[0_0_8px_#22d3ee] animate-pulse" />
            </div>
            <div className="absolute inset-0 flex items-center justify-center bg-black/40 text-center text-[10px] font-mono text-zinc-400 pointer-events-none">
              {progress < 100 ? "FEEDING PHOTO..." : "EJECTING!"}
            </div>
          </div>
        </div>
      )}

      {/* Diagnostics Logs */}
      <div className="space-y-1.5">
        <span className="text-xs font-mono font-medium text-zinc-400 uppercase tracking-wider">Device Stream Log</span>
        <div className="h-32 overflow-y-auto rounded-xl border border-zinc-850 bg-zinc-950 p-3 font-mono text-[10px] text-zinc-500 space-y-1 scrollbar-thin">
          {logs.map((log, index) => (
            <div key={index} className="flex gap-2 leading-relaxed">
              <span className="text-zinc-600 select-none">[{index + 1}]</span>
              <span className={index === logs.length - 1 ? "text-orange-400" : ""}>{log}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
