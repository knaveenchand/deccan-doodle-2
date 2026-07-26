import { useState, useEffect, useRef } from "react";
import { 
  LogIn, 
  LogOut, 
  Camera, 
  Settings as SettingsIcon, 
  Check, 
  X, 
  Printer, 
  AlertCircle, 
  RefreshCw, 
  HelpCircle,
  Sparkles,
  Layers,
  CheckCircle2,
  Wifi,
  WifiOff,
  Zap
} from "lucide-react";

import LoginModal from "./components/LoginModal";
import CameraPreview from "./components/CameraPreview";
import SettingsPanel from "./components/SettingsPanel";

// App States
type AppState = 
  | "Logged-Out"
  | "Login-Form"
  | "Idle-Home"
  | "Taking-Picture"
  | "Showing-Preview"
  | "Selecting-Subject"
  | "Requesting-Server"
  | "Received-Response";

const blobToBase64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      resolve(reader.result as string);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

export default function App() {
  // Helper to validate and retrieve stored initial token
  const getInitialToken = () => {
    if (typeof window === "undefined") return null;
    const savedToken = localStorage.getItem("deccan_doodle_token");
    const expiresAt = localStorage.getItem("deccan_doodle_token_expires_at");
    if (savedToken && expiresAt) {
      const expireTime = new Date(expiresAt).getTime();
      if (!isNaN(expireTime) && Date.now() > expireTime) {
        console.warn("[Auth] Stored token has expired. Clearing local session.");
        localStorage.removeItem("deccan_doodle_token");
        localStorage.removeItem("deccan_doodle_user_id");
        localStorage.removeItem("deccan_doodle_token_expires_at");
        return null;
      }
    }
    return savedToken;
  };

  // App state machine
  const [appState, setAppState] = useState<AppState>(() => {
    const savedToken = getInitialToken();
    return savedToken ? "Idle-Home" : "Logged-Out";
  });

  // Authentication states
  const [token, setToken] = useState<string | null>(getInitialToken);
  const [userId, setUserId] = useState<number | null>(() => {
    const savedId = localStorage.getItem("deccan_doodle_user_id");
    return savedId ? parseInt(savedId) : null;
  });

  // Subjects state
  const [subjects, setSubjects] = useState<string[]>(() => {
    const saved = localStorage.getItem("deccan_doodle_subjects");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        // Fallback
      }
    }
    return [
      "Biology",
      "Chemistry",
      "Computer Science",
      "Economics",
      "English",
      "Geography",
      "History",
      "Mathematics",
      "Music",
      "Physics"
    ];
  });
  
  // Custom Settings with persistent loading
  const [settings, setSettings] = useState(() => {
    const saved = localStorage.getItem("deccan_doodle_settings");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (!parsed.serverUrl) {
          parsed.serverUrl = "https://ai.parishkaar.com/deccandoodle";
        }
        if (parsed.mirrorCamera === undefined) {
          parsed.mirrorCamera = false;
        }
        if (parsed.subject === undefined) {
          parsed.subject = "Physics";
        }
        if (parsed.prompt_id === undefined) {
          parsed.prompt_id = "2";
        }
        if (parsed.wifiSsid === undefined) {
          parsed.wifiSsid = "DeccanDoodle_Kiosk_5G";
        }
        if (parsed.useDummyWorkflow === undefined) {
          parsed.useDummyWorkflow = false;
        }
        if (parsed.maxLowResKb === undefined || isNaN(Number(parsed.maxLowResKb))) {
          parsed.maxLowResKb = 50;
        }
        // Remove unused settings from older versions
        delete parsed.customPrompt;
        delete parsed.useLocalSim;
        delete parsed.defaultStyle;
        return parsed;
      } catch (e) {
        // Fallback to default below
      }
    }
    return {
      deviceId: "123456789012345",
      aiProviderId: "1",
      expiresHours: 24,
      timerSeconds: 6,
      serverUrl: "https://ai.parishkaar.com/deccandoodle",
      mirrorCamera: false,
      subject: "Physics",
      prompt_id: "2",
      wifiSsid: "DeccanDoodle_Kiosk_5G",
      useDummyWorkflow: false,
      maxLowResKb: 50,
    };
  });

  // Save settings helper
  const handleSaveSettings = (updatedSettings: typeof settings) => {
    setSettings(updatedSettings);
    localStorage.setItem("deccan_doodle_settings", JSON.stringify(updatedSettings));
  };

  // Helper to cleanly resolve API endpoint URLs with/without trailing slashes and wrap in proxy if needed
  const getEndpointUrl = (endpoint: string) => {
    const isExternal = settings.serverUrl.startsWith("http://") || settings.serverUrl.startsWith("https://");
    if (isExternal) {
      const path = endpoint.startsWith("/") ? endpoint : "/" + endpoint;
      return `/api/proxy${path}`;
    } else {
      const base = settings.serverUrl.endsWith("/") ? settings.serverUrl.slice(0, -1) : settings.serverUrl;
      const path = endpoint.startsWith("/") ? endpoint : "/" + endpoint;
      return base === "" ? path : base + path;
    }
  };

  const getProxyHeaders = (additionalHeaders: Record<string, string> = {}, activeTokenOverride?: string | null) => {
    const isExternal = settings.serverUrl.startsWith("http://") || settings.serverUrl.startsWith("https://");
    const headers: Record<string, string> = { ...additionalHeaders };
    if (isExternal) {
      headers["x-server-url"] = settings.serverUrl;
    }
    const activeToken = activeTokenOverride !== undefined ? activeTokenOverride : (token || (typeof window !== "undefined" ? localStorage.getItem("deccan_doodle_token") : null));
    if (activeToken && !headers["Authorization"] && !headers["authorization"]) {
      headers["Authorization"] = `Bearer ${activeToken}`;
    }
    return headers;
  };

  // Fetch subjects list helper
  const fetchSubjects = async (authToken?: string | null): Promise<boolean> => {
    const currentToken = authToken || token;
    try {
      const headers = getProxyHeaders({
        ...(currentToken ? { "Authorization": `Bearer ${currentToken}` } : {})
      });
      const response = await fetch(getEndpointUrl("/api/list_subjects.php"), {
        method: "GET",
        headers,
      });
      if (response.ok) {
        const data = await response.json();
        if (data && Array.isArray(data.subjects)) {
          setSubjects(data.subjects);
          localStorage.setItem("deccan_doodle_subjects", JSON.stringify(data.subjects));
          return true;
        }
      }
    } catch (err) {
      console.error("Error fetching subjects:", err);
    }
    return false;
  };

  // Keep list up-to-date on mount and token refresh
  useEffect(() => {
    if (token) {
      fetchSubjects(token);
    }
  }, [token]);

  // Image assets
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [payloadImage, setPayloadImage] = useState<string | null>(null);
  const [transformedImage, setTransformedImage] = useState<string | null>(null);
  const [isCompressingLowRes, setIsCompressingLowRes] = useState<boolean>(false);

  // Compression helper to scale down and compress image under target maxKb
  const compressImageToKb = (dataUrl: string, maxKb: number): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;

        const estimateKb = (str: string) => Math.round((str.length * 0.75) / 1024);

        if (estimateKb(dataUrl) <= maxKb) {
          resolve(dataUrl);
          return;
        }

        // Downscale max dimension for low-res payload
        const maxDimension = 600;
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(dataUrl);
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);

        let quality = 0.7;
        let currentDataUrl = canvas.toDataURL("image/jpeg", quality);

        let attempts = 0;
        let scale = 1.0;

        while (estimateKb(currentDataUrl) > maxKb && attempts < 12) {
          attempts++;
          if (quality > 0.2) {
            quality -= 0.1;
          } else {
            scale *= 0.8;
            const newW = Math.max(80, Math.round(width * scale));
            const newH = Math.max(80, Math.round(height * scale));
            canvas.width = newW;
            canvas.height = newH;
            ctx.clearRect(0, 0, newW, newH);
            ctx.drawImage(img, 0, 0, newW, newH);
          }
          currentDataUrl = canvas.toDataURL("image/jpeg", quality);
        }

        console.log(`[LowRes Compression] Target: <=${maxKb}KB, Result: ${estimateKb(currentDataUrl)}KB (${canvas.width}x${canvas.height})`);
        resolve(currentDataUrl);
      };

      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  };

  // Internet connectivity status
  const [isOnline, setIsOnline] = useState(typeof navigator !== "undefined" ? navigator.onLine : true);
  // Dynamic SSID detection (actual Wi-Fi name)
  const [detectedSsid, setDetectedSsid] = useState<string | null>(null);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // SSID lookup routine
    const detectSsid = () => {
      if (typeof window === "undefined") return;

      // 1. Try URL parameters first (extremely standard for kiosk custom setups)
      const urlParams = new URLSearchParams(window.location.search);
      const urlSsid = urlParams.get("ssid") || urlParams.get("wifi") || urlParams.get("wifi_ssid") || urlParams.get("wifiSsid");
      if (urlSsid) {
        setDetectedSsid(urlSsid);
        return;
      }

      // 2. Try common Android/Kiosk WebView JavaScript interface injections
      const anyWindow = window as any;
      const anyNavigator = navigator as any;

      const potentialSsid = 
        anyWindow.Android?.getWifiSSID?.() || 
        anyWindow.Android?.getSSID?.() || 
        anyWindow.Android?.getWifiSsid?.() || 
        anyWindow.Android?.wifiSsid || 
        anyWindow.kiosk?.getWifiSSID?.() || 
        anyWindow.kiosk?.getSSID?.() || 
        anyWindow.kiosk?.wifiSsid || 
        anyWindow.wifiSsid || 
        anyWindow.wifi_ssid || 
        anyWindow.SSID || 
        anyNavigator.connection?.ssid || 
        anyNavigator.connection?.wifiSsid;

      if (potentialSsid && typeof potentialSsid === "string") {
        // Strip surrounding quotes if returned as a double-quoted string (e.g. "MySSID")
        const cleanSsid = potentialSsid.replace(/^"|"$/g, "");
        if (cleanSsid) {
          setDetectedSsid(cleanSsid);
          return;
        }
      }
    };

    detectSsid();
    
    // Check periodically in case native bridge injects after mounting
    const interval = setInterval(detectSsid, 3000);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      clearInterval(interval);
    };
  }, []);

  // Selected subject for confirmation step
  const [selectedSubject, setSelectedSubject] = useState<string>(settings.subject || "Physics");

  // Printing 15-second cooldown state & listener
  const [printTimer, setPrintTimer] = useState<number>(0);

  useEffect(() => {
    let interval: any = null;
    if (printTimer > 0) {
      interval = setInterval(() => {
        setPrintTimer((prev) => (prev <= 1 ? 0 : prev - 1));
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [printTimer]);

  const triggerPrintingCooldown = () => {
    setPrintTimer(15);
  };

  useEffect(() => {
    const handleAfterPrint = () => {
      triggerPrintingCooldown();
    };

    window.addEventListener("afterprint", handleAfterPrint);
    return () => {
      window.removeEventListener("afterprint", handleAfterPrint);
    };
  }, []);

  // Layout & Overlays
  const [showSettings, setShowSettings] = useState(false);
  const [statusMessage, setStatusMessage] = useState("Please wait...");

  // Abort controller for cancelling ongoing server AI request
  const abortControllerRef = useRef<AbortController | null>(null);
  const [showCancelConfirmModal, setShowCancelConfirmModal] = useState(false);

  const confirmCancelRequest = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setShowCancelConfirmModal(false);
    setAppState("Showing-Preview");
  };

  // Synchronize authentication token
  const handleLoginSuccess = (userToken: string, uid: number, expiresAt: string) => {
    setToken(userToken);
    setUserId(uid);
    localStorage.setItem("deccan_doodle_token", userToken);
    localStorage.setItem("deccan_doodle_user_id", uid.toString());
    if (expiresAt) {
      localStorage.setItem("deccan_doodle_token_expires_at", expiresAt);
    }
    setAppState("Idle-Home");
    fetchSubjects(userToken);
  };

  const handleLogout = async () => {
    try {
      // Invalidate on server
      if (token) {
        await fetch(getEndpointUrl("/api/logout.php"), {
          method: "POST",
          headers: getProxyHeaders({ 
            "Content-Type": "application/x-www-form-urlencoded",
            "Authorization": `Bearer ${token}`
          }),
          body: new URLSearchParams({ token }).toString()
        });
      }
    } catch (err) {
      console.warn("Logout request skipped or server offline:", err);
    } finally {
      setToken(null);
      setUserId(null);
      localStorage.removeItem("deccan_doodle_token");
      localStorage.removeItem("deccan_doodle_user_id");
      localStorage.removeItem("deccan_doodle_token_expires_at");
      setAppState("Logged-Out");
    }
  };

  // Trigger subject selection view when photo confirmed
  const handleConfirmPhoto = async (isLowRes: boolean = false) => {
    if (!capturedImage) return;

    if (isLowRes) {
      setIsCompressingLowRes(true);
      try {
        const targetKb = settings.maxLowResKb || 50;
        const compressed = await compressImageToKb(capturedImage, targetKb);
        setPayloadImage(compressed);
      } catch (err) {
        console.warn("Low res compression failed, using original:", err);
        setPayloadImage(capturedImage);
      } finally {
        setIsCompressingLowRes(false);
      }
    } else {
      setPayloadImage(capturedImage);
    }

    setSelectedSubject(settings.subject || subjects[0] || "Physics");
    setAppState("Selecting-Subject");
  };

  // Tap subject card to highlight/select without firing server request immediately
  const handleSelectSubject = (subjectName: string) => {
    setSelectedSubject(subjectName);
  };

  // Explicit confirmation action to fire AI transform
  const handleConfirmSubject = (subToConfirm?: string) => {
    const finalSubject = subToConfirm || selectedSubject || settings.subject || "Physics";
    handleSaveSettings({
      ...settings,
      subject: finalSubject,
    });
    handleTriggerTransform(finalSubject);
  };

  // Run server-side transformation request
  const handleTriggerTransform = async (selectedSubject: string) => {
    const imageToSend = payloadImage || capturedImage;
    if (!imageToSend) return;

    // Create a new AbortController for this request
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setAppState("Requesting-Server");
    
    if (settings.useDummyWorkflow) {
      setStatusMessage("Testing Mode (Bypass AI) — Directly presenting captured photo...");
      try {
        await new Promise((resolve, reject) => {
          const timeout = setTimeout(resolve, 1200);
          controller.signal.addEventListener("abort", () => {
            clearTimeout(timeout);
            reject(new DOMException("Aborted", "AbortError"));
          });
        });
        setTransformedImage(capturedImage);
        setAppState("Received-Response");
      } catch (err: any) {
        if (err.name === "AbortError") {
          console.log("Dummy workflow request cancelled by user.");
        }
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
      }
      return;
    }

    setStatusMessage("Connecting to transformation server...");

    try {
      setStatusMessage("Sending portrait frame to Deccan Doodle PHP server...");
      
      const activeToken = token || (typeof window !== "undefined" ? localStorage.getItem("deccan_doodle_token") : null) || "test_token_12345";

      // Convert captured/compressed base64 dataurl to raw binary Blob
      const blob = await (await fetch(imageToSend)).blob();
      const formData = new FormData();
      formData.append("image", blob, "portrait.jpg");
      formData.append("token", activeToken);
      formData.append("device_id", settings.deviceId);
      formData.append("ai_provider_id", settings.aiProviderId);
      formData.append("subject", selectedSubject);
      formData.append("prompt_id", settings.prompt_id);

      const response = await fetch(getEndpointUrl("/api/transform.php"), {
        method: "POST",
        headers: getProxyHeaders({}, activeToken),
        body: formData,
        signal: controller.signal,
      });

      if (response.ok) {
        const contentType = response.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
          // Failed JSON response
          const errData = await response.json();
          const errMsg = errData.error || errData.message || "Server-side processing failed";
          
          if (errMsg.toLowerCase().includes("token") || errMsg.toLowerCase().includes("expired") || errMsg.toLowerCase().includes("unauthorized")) {
            console.warn("[Auth] Server reported token error:", errMsg);
            alert(`Authentication Error: ${errMsg}. Please log in again.`);
            handleLogout();
            return;
          }

          throw new Error(errMsg);
        } else {
          // Success PNG image binary
          const resBlob = await response.blob();
          setStatusMessage("Converting photo...");
          const base64Data = await blobToBase64(resBlob);
          setTransformedImage(base64Data);
          setAppState("Received-Response");
        }
      } else {
        const errData = await response.json().catch(() => ({}));
        const errMsg = errData.error || errData.message || `Server returned status ${response.status}`;

        if (response.status === 401 || errMsg.toLowerCase().includes("token") || errMsg.toLowerCase().includes("expired")) {
          console.warn("[Auth] Server returned 401 / token error:", errMsg);
          alert(`Session Expired: ${errMsg}. Please log in again.`);
          handleLogout();
          return;
        }

        throw new Error(errMsg);
      }
    } catch (err: any) {
      if (err.name === "AbortError") {
        console.log("AI transformation request cancelled by user.");
        return;
      }
      console.error("Transformation failed:", err);
      alert(`AI Caricature failed: ${err.message || "Is the server offline?"}`);
      setAppState("Idle-Home");
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
    }
  };

  const handlePrint = () => {
    if (transformedImage && printTimer === 0) {
      // Trigger native browser print dialog.
      // The browser dispatches 'afterprint' when the print dialog is closed by the user,
      // which triggers triggerPrintingCooldown() via the window listener.
      window.print();
      // Backup trigger after print call finishes (in case afterprint isn't supported)
      setTimeout(() => {
        triggerPrintingCooldown();
      }, 500);
    }
  };

  return (
    <div 
      id="kiosk_main_container" 
      className="relative flex h-screen w-screen overflow-hidden bg-zinc-950 text-white font-sans select-none"
    >
      {/* Connected Wi-Fi or No Internet status overlay */}
      <div 
        id="wifi_status_pill" 
        className="absolute top-6 right-36 z-30 flex items-center gap-2 bg-zinc-900/85 border border-zinc-800/80 rounded-full px-3.5 py-1.5 shadow-lg backdrop-blur-sm"
      >
        {isOnline ? (
          <>
            <Wifi className="h-3.5 w-3.5 text-emerald-400 animate-pulse" />
            <span className="font-mono text-[11px] text-zinc-300 font-medium tracking-tight">
              {detectedSsid || settings.wifiSsid || "DeccanDoodle_Kiosk_5G"}
            </span>
          </>
        ) : (
          <>
            <WifiOff className="h-3.5 w-3.5 text-red-500 animate-bounce" />
            <span className="font-mono text-[11px] text-red-500 font-bold tracking-wider">
              NO WI-FI
            </span>
          </>
        )}
      </div>

      {/* 1. Background Video Animation (Managed by App state) */}
      {(appState === "Logged-Out" || appState === "Idle-Home") && (
        <div id="video_background_frame" className="absolute inset-y-0 left-0 right-32 flex items-center justify-center bg-zinc-950 pointer-events-none">
          <div className="w-full h-full opacity-100">
            <video 
              src="/emu-bot-eyes.mp4"
              autoPlay
              loop
              muted
              playsInline
              className="w-full h-full object-contain"
            />
          </div>
        </div>
      )}

      {/* 2. Main Interface Canvas Area */}
      <div id="kiosk_display_stage" className="flex-1 flex flex-col justify-center p-8 z-10">
        {/* Dynamic Center Workstage depending on App state */}
        <div className="flex-1 flex items-center justify-center my-6">
          {/* A. Camera Live Stream View */}
          {appState === "Taking-Picture" && (
            <div className="h-full w-full max-w-4xl rounded-2xl overflow-hidden border-2 border-orange-500/40 shadow-2xl shadow-orange-500/10">
              <CameraPreview 
                timerDuration={settings.timerSeconds} 
                mirrorCamera={settings.mirrorCamera}
                onCapture={(src) => {
                  setCapturedImage(src);
                  setPayloadImage(null);
                  setAppState("Showing-Preview");
                }}
              />
            </div>
          )}

          {/* B. Showing Captured Photo Preview (Full-width, textless) */}
          {appState === "Showing-Preview" && capturedImage && (
            <div className="flex flex-col items-center gap-6 w-full max-w-5xl animate-fade-in">
              <div className="relative w-full aspect-[4/3] md:aspect-[16/10] max-h-[62vh] overflow-hidden rounded-2xl border-4 border-orange-500/60 bg-zinc-950 shadow-2xl flex items-center justify-center">
                <img 
                  src={capturedImage} 
                  alt="Captured Portrait" 
                  className="w-full h-full object-contain" 
                />
              </div>
            </div>
          )}

          {/* B2. Selecting Subject View */}
          {appState === "Selecting-Subject" && (
            <div className="flex flex-col items-center gap-5 w-full max-w-4xl animate-fade-in">
              <div className="text-center space-y-1">
                <h2 className="font-sans text-2xl font-black tracking-tight text-white uppercase flex items-center justify-center gap-2">
                  <Sparkles className="h-6 w-6 text-orange-500 animate-pulse" />
                  Select Subject of Drawing
                </h2>
                <p className="text-xs text-zinc-400 font-sans">
                  Tap a subject to select it, then tap <span className="text-orange-400 font-bold uppercase">Generate Doodle</span> to confirm.
                </p>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-3.5 w-full p-2 max-h-[46vh] overflow-y-auto">
                {subjects.map((sub) => {
                  const isSelected = selectedSubject === sub;
                  let emoji = "📓";
                  if (sub.toLowerCase().includes("biol")) emoji = "🧬";
                  else if (sub.toLowerCase().includes("chem")) emoji = "🧪";
                  else if (sub.toLowerCase().includes("comput") || sub.toLowerCase().includes("science")) emoji = "💻";
                  else if (sub.toLowerCase().includes("econ")) emoji = "📈";
                  else if (sub.toLowerCase().includes("engl")) emoji = "📚";
                  else if (sub.toLowerCase().includes("geog")) emoji = "🗺️";
                  else if (sub.toLowerCase().includes("hist")) emoji = "🏛️";
                  else if (sub.toLowerCase().includes("math")) emoji = "📐";
                  else if (sub.toLowerCase().includes("musi")) emoji = "🎵";
                  else if (sub.toLowerCase().includes("phys")) emoji = "⚛️";

                  return (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => handleSelectSubject(sub)}
                      className={`flex items-center gap-3.5 p-4 rounded-2xl text-left transition-all cursor-pointer relative ${
                        isSelected
                          ? "bg-orange-950/40 border-2 border-orange-500 shadow-lg shadow-orange-500/20 ring-1 ring-orange-500/50"
                          : "bg-zinc-900 border border-zinc-800 hover:border-zinc-700 hover:bg-zinc-800/80"
                      }`}
                    >
                      <span className="text-3xl select-none">{emoji}</span>
                      <div className="flex-1 min-w-0">
                        <span className={`block font-sans font-bold text-base truncate ${
                          isSelected ? "text-orange-300 font-black" : "text-zinc-200"
                        }`}>
                          {sub}
                        </span>
                        <span className={`block font-mono text-[10px] uppercase ${
                          isSelected ? "text-orange-400 font-bold" : "text-zinc-500"
                        }`}>
                          {isSelected ? "✓ SELECTED" : "TAP TO SELECT"}
                        </span>
                      </div>
                      {isSelected && (
                        <div className="absolute top-3 right-3 h-5 w-5 rounded-full bg-orange-500 text-white flex items-center justify-center shadow-md">
                          <Check className="h-3.5 w-3.5 stroke-[3]" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-center gap-4 w-full max-w-md pt-1">
                <button 
                  type="button"
                  onClick={() => setAppState("Showing-Preview")}
                  className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-zinc-800 hover:bg-zinc-750 py-3.5 px-5 text-zinc-300 font-bold text-sm transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                  <span>Back</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleConfirmSubject(selectedSubject)}
                  className="flex-[1.5] flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-500 hover:to-amber-400 py-3.5 px-6 text-white font-black text-sm uppercase tracking-wide shadow-xl shadow-orange-600/25 transition-all cursor-pointer active:scale-95"
                >
                  <Sparkles className="h-4 w-4 animate-pulse text-amber-200" />
                  <span>Generate Doodle</span>
                </button>
              </div>
            </div>
          )}

          {/* C. Server Response Received (Caricature ready!) shown in Landscape mode (full width) */}
          {appState === "Received-Response" && transformedImage && (
            <div className="flex flex-col items-center gap-6 w-full max-w-5xl animate-fade-in">
              <div className="relative w-full aspect-[4/3] md:aspect-[16/10] max-h-[62vh] overflow-hidden rounded-2xl border-4 border-orange-500/60 bg-zinc-950 shadow-2xl flex items-center justify-center">
                <img 
                  src={transformedImage} 
                  alt="Transformed Caricature" 
                  className="w-full h-full object-contain" 
                />
              </div>
              <div className="flex gap-4 w-full max-w-md font-bold text-sm">
                <button 
                  onClick={() => setAppState("Idle-Home")}
                  className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-zinc-800 hover:bg-zinc-750 py-3.5 px-6 text-zinc-200 transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                  <span>Start Again</span>
                </button>
                <button 
                  onClick={handlePrint}
                  disabled={printTimer > 0}
                  className={`flex-1 flex items-center justify-center gap-2 rounded-xl py-3.5 px-6 text-white font-bold transition-all ${
                    printTimer > 0
                      ? "bg-zinc-800 text-zinc-400 border border-zinc-700 cursor-not-allowed opacity-75"
                      : "bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-500 hover:to-amber-400 shadow-xl shadow-orange-600/20 active:scale-95 cursor-pointer"
                  }`}
                >
                  <Printer className={`h-4 w-4 ${printTimer > 0 ? "" : "animate-pulse"}`} />
                  <span>{printTimer > 0 ? `Printing... (${printTimer}s)` : "Print Photo"}</span>
                </button>
              </div>
            </div>
          )}

          {/* F. Requesting-Server state: show drawing-in-progress video in center */}
          {appState === "Requesting-Server" && (
            <div className="flex flex-col items-center gap-6 w-full max-w-5xl animate-fade-in">
              <div className="relative w-full aspect-[4/3] md:aspect-[16/10] max-h-[62vh] overflow-hidden rounded-2xl border-4 border-orange-500/60 bg-zinc-950 shadow-2xl flex items-center justify-center">
                <video
                  src="/drawing-in-progress-by-daksh.mp4"
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="w-full h-full object-contain"
                />
              </div>
            </div>
          )}

          {/* D. Idle Home / Welcome message - Completely textless as Lottie handles visual layout */}
          {appState === "Idle-Home" && (
            <div className="w-full h-full flex items-center justify-center pointer-events-none" />
          )}

          {/* E. Logged-Out welcome frame - Completely textless as Lottie handles visual layout */}
          {appState === "Logged-Out" && (
            <div className="w-full h-full flex items-center justify-center pointer-events-none" />
          )}
        </div>
      </div>

      {/* 3. Right Side Buttons Deck Overlay (Visibility managed by State of the App) */}
      <div 
        id="kiosk_control_deck" 
        className="w-32 bg-zinc-950/95 border-l border-zinc-900 flex flex-col justify-end p-5 space-y-4 z-20"
      >
        {/* A. Logged-Out State: Only Login Button */}
        {appState === "Logged-Out" && (
          <button
            onClick={() => setAppState("Login-Form")}
            className="w-full aspect-square flex items-center justify-center rounded-2xl bg-orange-600 hover:bg-orange-500 text-white shadow-lg shadow-orange-600/20 transition-all border border-orange-500"
            title="Log In"
          >
            <LogIn className="h-8 w-8" />
          </button>
        )}

        {/* B. Logged-In & Idle-Home States: Take Picture, Settings */}
        {appState === "Idle-Home" && (
          <>
            {/* Take Picture button */}
            <button
              onClick={() => setAppState("Taking-Picture")}
              className="w-full aspect-square flex items-center justify-center rounded-2xl bg-orange-600 hover:bg-orange-500 text-white shadow-lg shadow-orange-600/20 transition-all border border-orange-500"
              title="Capture Portrait"
            >
              <Camera className="h-8 w-8" />
            </button>

            {/* Settings button */}
            <button
              onClick={() => setShowSettings(true)}
              className="w-full aspect-square flex items-center justify-center rounded-2xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white transition-all border border-zinc-800"
              title="Kiosk Configuration"
            >
              <SettingsIcon className="h-8 w-8" />
            </button>
          </>
        )}

        {/* C. Showing Preview State: Confirm (Low Res), Confirm, Cancel */}
        {appState === "Showing-Preview" && (
          <>
            <button
              onClick={() => handleConfirmPhoto(true)}
              disabled={isCompressingLowRes}
              className="w-full py-3 px-1.5 flex flex-col items-center justify-center gap-1 rounded-2xl bg-gradient-to-br from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white font-bold text-[11px] uppercase tracking-tight shadow-lg shadow-amber-600/20 transition-all border border-amber-500/80 cursor-pointer active:scale-95 disabled:opacity-50"
              title={`Compress photo to <= ${settings.maxLowResKb || 50}KB for low bandwidth`}
            >
              <Zap className="h-5 w-5 text-amber-200 animate-pulse" />
              <span className="text-center leading-tight">Confirm<br/>(Low Res)</span>
            </button>

            <button
              onClick={() => handleConfirmPhoto(false)}
              disabled={isCompressingLowRes}
              className="w-full py-3 px-1.5 flex flex-col items-center justify-center gap-1 rounded-2xl bg-orange-600 hover:bg-orange-500 text-white font-bold text-[11px] uppercase tracking-tight shadow-lg shadow-orange-600/20 transition-all border border-orange-500 cursor-pointer active:scale-95 disabled:opacity-50"
              title="Submit Portrait in Full Resolution"
            >
              <Check className="h-5 w-5" />
              <span className="text-center leading-tight">Confirm</span>
            </button>

            <button
              onClick={() => setAppState("Idle-Home")}
              disabled={isCompressingLowRes}
              className="w-full py-3 px-1.5 flex flex-col items-center justify-center gap-1 rounded-2xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white font-bold text-[11px] uppercase tracking-tight transition-all border border-zinc-800 cursor-pointer disabled:opacity-50"
              title="Cancel Frame"
            >
              <X className="h-5 w-5" />
              <span>Cancel</span>
            </button>
          </>
        )}

        {/* Selecting-Subject State: Confirm & Back Buttons */}
        {appState === "Selecting-Subject" && (
          <>
            <button
              onClick={() => handleConfirmSubject(selectedSubject)}
              className="w-full aspect-square flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs uppercase tracking-tight shadow-lg shadow-orange-600/20 transition-all border border-orange-500 cursor-pointer"
              title="Generate Drawing"
            >
              <Check className="h-6 w-6" />
              <span>Confirm</span>
            </button>
            <button
              onClick={() => setAppState("Showing-Preview")}
              className="w-full aspect-square flex flex-col items-center justify-center gap-2 rounded-2xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white font-bold text-xs uppercase tracking-tight transition-all border border-zinc-800 cursor-pointer"
              title="Back to Preview"
            >
              <X className="h-6 w-6" />
              <span>Cancel</span>
            </button>
          </>
        )}

        {/* D. Received Response State: Print, Start Again */}
        {appState === "Received-Response" && (
          <>
            <button
              onClick={handlePrint}
              disabled={printTimer > 0}
              className={`w-full aspect-square flex flex-col items-center justify-center gap-2 rounded-2xl font-bold text-xs uppercase tracking-tight transition-all border ${
                printTimer > 0
                  ? "bg-zinc-800 text-zinc-500 border-zinc-700 cursor-not-allowed opacity-75"
                  : "bg-gradient-to-br from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white shadow-lg shadow-orange-600/25 border-orange-500 cursor-pointer"
              }`}
              title="Print Photo"
            >
              <Printer className={`h-6 w-6 ${printTimer > 0 ? "" : "animate-pulse"}`} />
              <span>{printTimer > 0 ? `${printTimer}s` : "Print"}</span>
            </button>

            <button
              onClick={() => setAppState("Idle-Home")}
              className="w-full aspect-square flex flex-col items-center justify-center gap-2 rounded-2xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white font-bold text-xs uppercase tracking-tight transition-all border border-zinc-800 cursor-pointer"
              title="Done"
            >
              <X className="h-6 w-6" />
              <span>Done</span>
            </button>
          </>
        )}

        {/* Status display for intermediate states */}
        {appState === "Taking-Picture" && (
          <div className="flex flex-col items-center justify-center h-20 w-full rounded-2xl border border-orange-500/30 bg-orange-500/5 text-center text-[10px] font-mono font-bold text-orange-400 tracking-wider animate-pulse uppercase">
            <span>TIMER</span>
            <span>ACTIVE</span>
          </div>
        )}

        {appState === "Requesting-Server" && (
          <button
            type="button"
            onClick={() => setShowCancelConfirmModal(true)}
            className="w-full aspect-square flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 text-red-400 hover:text-red-300 font-bold text-xs uppercase tracking-tight border border-zinc-800 cursor-pointer active:scale-95 transition-all shadow-lg"
            title="Cancel AI Processing"
          >
            <X className="h-6 w-6 text-red-500" />
            <span>Cancel</span>
          </button>
        )}
      </div>

      {/* 4. Overlays & Dialogs */}
      
      {/* Login Modal */}
      {appState === "Login-Form" && (
        <LoginModal 
          serverUrl={settings.serverUrl}
          onSuccess={handleLoginSuccess}
          onCancel={() => setAppState("Logged-Out")}
        />
      )}

      {/* Settings Modal */}
      {showSettings && (
        <SettingsPanel 
          settings={settings}
          onSave={handleSaveSettings}
          onClose={() => setShowSettings(false)}
          onLogout={handleLogout}
          onFetchSubjects={fetchSubjects}
          subjects={subjects}
        />
      )}

      {/* Toast Popup: Printing now notification with 15s countdown timer */}
      {printTimer > 0 && (
        <div 
          id="printing_cooldown_toast"
          className="fixed top-8 left-1/2 -translate-x-1/2 z-50 flex items-center gap-4 bg-zinc-900/95 border-2 border-orange-500 text-white py-4 px-6 rounded-2xl shadow-2xl shadow-orange-500/20 backdrop-blur-md animate-fade-in pointer-events-auto max-w-lg w-[90%] md:w-auto"
        >
          <div className="relative flex items-center justify-center h-12 w-12 rounded-xl bg-orange-500/20 border border-orange-500/40 text-orange-400 shrink-0">
            <Printer className="h-6 w-6 animate-pulse" />
            <span className="absolute -top-1 -right-1 h-3.5 w-3.5 rounded-full bg-emerald-500 animate-ping" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <h4 className="font-sans font-black text-base text-white tracking-wide uppercase">
                Printing now...
              </h4>
              <span className="bg-orange-500/20 text-orange-400 text-xs font-mono font-bold px-2 py-0.5 rounded-md border border-orange-500/30">
                {printTimer}s
              </span>
            </div>
            <p className="text-xs text-zinc-300 font-sans font-medium mt-0.5">
              Sending photo to printer. Please wait before attempting to print again.
            </p>
          </div>
        </div>
      )}

      {/* Toast notification during Low Res Image Compression */}
      {isCompressingLowRes && (
        <div 
          id="low_res_compression_toast" 
          className="fixed bottom-12 left-1/2 -translate-x-1/2 z-50 flex items-center gap-4 bg-zinc-900/95 border border-amber-500/60 px-6 py-4.5 rounded-2xl shadow-2xl shadow-amber-500/20 max-w-xl w-[90%] md:w-auto text-white backdrop-blur-md"
        >
          <Zap className="h-5 w-5 animate-bounce text-amber-400 shrink-0" />
          <p className="font-sans text-sm font-medium tracking-tight text-amber-200">
            Optimizing photo under {settings.maxLowResKb || 50} KB for low bandwidth...
          </p>
        </div>
      )}

      {/* Toast notification during Server API Processing */}
      {appState === "Requesting-Server" && (
        <div 
          id="request_waiting_toast" 
          className="fixed bottom-10 left-1/2 -translate-x-1/2 z-50 flex items-center gap-4 bg-zinc-900/95 border border-orange-500/60 px-5 py-3.5 rounded-2xl shadow-2xl shadow-orange-500/20 max-w-xl w-[92%] md:w-auto text-white backdrop-blur-md"
        >
          <RefreshCw className="h-5 w-5 animate-spin text-orange-500 shrink-0" />
          <p className="font-sans text-xs md:text-sm font-medium tracking-tight text-zinc-100 flex-1">
            Deccan Doodle AI is at Work. We are sketching your face so you can have a great laugh at it
          </p>
          <button
            type="button"
            onClick={() => setShowCancelConfirmModal(true)}
            className="shrink-0 flex items-center gap-1.5 bg-red-950/80 hover:bg-red-900 border border-red-600/60 text-red-300 hover:text-white px-3 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wide cursor-pointer transition-colors active:scale-95"
          >
            <X className="h-4 w-4 text-red-400" />
            <span>Cancel</span>
          </button>
        </div>
      )}

      {/* Cancel AI Processing Confirmation Modal */}
      {showCancelConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl text-center">
            <div className="h-12 w-12 rounded-full bg-red-500/10 border border-red-500/30 text-red-500 flex items-center justify-center mx-auto">
              <X className="h-6 w-6" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-white uppercase tracking-tight font-sans">
                Stop AI Processing?
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                Are you sure you want to stop generating the caricature? You will return to your photo preview so you can retry or adjust settings.
              </p>
            </div>
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowCancelConfirmModal(false)}
                className="flex-1 py-3 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
              >
                Keep Waiting
              </button>
              <button
                type="button"
                onClick={confirmCancelRequest}
                className="flex-1 py-3 px-4 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-red-600/20 transition-all cursor-pointer active:scale-95"
              >
                Yes, Stop
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hidden print-only wrapper specifically formatted for paper printouts */}
      <div id="print-only-photo-wrapper" className="hidden">
        {transformedImage && (
          <img src={transformedImage} alt="Deccan Doodle Caricature" />
        )}
      </div>
    </div>
  );
}
