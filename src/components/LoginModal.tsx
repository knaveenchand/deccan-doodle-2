import { useState, FormEvent } from "react";
import { User, Lock, X, AlertCircle } from "lucide-react";

interface LoginModalProps {
  onSuccess: (token: string, userId: number, expiresAt: string) => void;
  onCancel: () => void;
  serverUrl: string;
}

export default function LoginModal({ onSuccess, onCancel, serverUrl }: LoginModalProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    try {
      // Build form data
      const isExternal = serverUrl.startsWith("http://") || serverUrl.startsWith("https://");
      const base = serverUrl.endsWith("/") ? serverUrl.slice(0, -1) : serverUrl;
      const targetUrl = isExternal ? "/api/proxy/login.php" : `${base}/login.php`;

      const headers: Record<string, string> = {
        "Content-Type": "application/x-www-form-urlencoded",
      };
      if (isExternal) {
        headers["x-server-url"] = serverUrl;
      }

      const response = await fetch(targetUrl, {
        method: "POST",
        headers,
        body: new URLSearchParams({
          username,
          password,
          device_id: "123456789012345",
          expires_hours: "24",
        }).toString(),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        onSuccess(data.token, data.user_id, data.expires_at);
      } else {
        setErrorMsg(data.error || "Invalid username or credentials");
      }
    } catch (err: any) {
      console.error("Login request error:", err);
      setErrorMsg("Failed to connect to authentication server. Is it running?");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="login_modal_container" className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md transition-opacity p-3 md:p-6 overflow-y-auto">
      <div 
        id="login_dialog_card" 
        className="w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden rounded-2xl border border-zinc-700/80 bg-zinc-900 shadow-2xl shadow-black/90 md:max-w-md my-auto"
      >
        {/* Android Styled Title Header */}
        <div className="flex items-center justify-between bg-zinc-950 px-6 py-4 border-b border-zinc-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="h-2 w-2 rounded-full bg-orange-500 animate-pulse" />
            <h2 className="font-sans text-lg font-bold tracking-tight text-white uppercase">
              Deccan Doodle — Login
            </h2>
          </div>
          <button 
            type="button"
            onClick={onCancel}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white transition-colors cursor-pointer"
            title="Cancel Login"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0 overflow-y-auto p-6 space-y-5">
          {errorMsg && (
            <div className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 text-sm text-red-400 animate-shake">
              <AlertCircle className="h-5 w-5 shrink-0 text-red-500 mt-0.5" />
              <div className="flex-1">
                <p className="font-semibold text-red-300">Login Failure</p>
                <p className="text-xs text-red-400/90 leading-relaxed">{errorMsg}</p>
              </div>
            </div>
          )}

          <div className="space-y-4">
            {/* Username Input */}
            <div className="space-y-1.5">
              <label className="text-xs font-mono font-medium tracking-wider text-zinc-400 uppercase">
                Username / Device ID
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-zinc-500">
                  <User className="h-4 w-4" />
                </span>
                <input
                  type="text"
                  required
                  placeholder="Enter username (e.g., admin)"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 py-3 pl-10 pr-4 text-sm text-white placeholder-zinc-500 outline-none transition-all focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
                />
              </div>
            </div>

            {/* Password Input */}
            <div className="space-y-1.5">
              <label className="text-xs font-mono font-medium tracking-wider text-zinc-400 uppercase">
                Password
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-zinc-500">
                  <Lock className="h-4 w-4" />
                </span>
                <input
                  type="password"
                  required
                  placeholder="Enter password (e.g., admin123)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 py-3 pl-10 pr-4 text-sm text-white placeholder-zinc-500 outline-none transition-all focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
                />
              </div>
            </div>
          </div>

          {/* Android-style square buttons as required */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 rounded-xl border border-zinc-700 bg-transparent py-3 text-sm font-semibold text-zinc-300 transition-colors hover:bg-zinc-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-xl bg-orange-600 py-3 text-sm font-semibold text-white transition-colors hover:bg-orange-500 disabled:opacity-50"
            >
              {loading ? "Authenticating..." : "Login"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
