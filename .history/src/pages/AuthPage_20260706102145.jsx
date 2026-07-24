import { useState } from "react";
import { authApi } from "../services/authApi";

function AuthPage({ theme, onLogin }) {
  const isDark = theme === "dark";
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ username: "", password: "" });
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const inputClass = `rounded-2xl border px-4 py-3 outline-none transition focus:ring-2 focus:ring-red-500 ${
    isDark
      ? "border-white/10 bg-black/25 text-white placeholder:text-gray-500"
      : "border-slate-200 bg-white text-slate-950 placeholder:text-slate-400"
  }`;

  const handleChange = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setMessage("");

    try {
      if (mode === "signup") {
        await authApi.signup(form);
        setMessage("Sign up berhasil. Silakan login dengan akun baru.");
        setMode("login");
        setForm({ username: form.username, password: "" });
      } else {
        const user = await authApi.login(form);
        onLogin(user);
      }
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
          "Gagal terhubung ke database. Jalankan API PHP terlebih dahulu.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <main
      className={`min-h-screen px-5 py-10 ${
        isDark ? "bg-[#050505] text-white" : "bg-[#f3f4f6] text-slate-950"
      }`}
    >
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-6xl items-center">
        <section className="grid w-full gap-8 md:grid-cols-[1.1fr_0.9fr] md:items-center">
          <div>
            <p className="mb-3 text-sm font-bold uppercase tracking-[0.25em] text-red-400">
              MovieVerse Access
            </p>
            <h1 className="max-w-3xl text-5xl font-black leading-none md:text-7xl">
              Login dulu untuk masuk website.
            </h1>
            <p
              className={`mt-6 max-w-2xl text-lg leading-relaxed ${
                isDark ? "text-gray-300" : "text-slate-600"
              }`}
            >
              Admin memakai username <span className="font-bold">admin</span>{" "}
              dan password <span className="font-bold">12345</span>. Pengguna
              baru bisa sign up dengan username dan password, lalu login.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className={`rounded-3xl border p-6 shadow-2xl md:p-8 ${
              isDark
                ? "border-white/10 bg-gray-900"
                : "border-slate-200 bg-white"
            }`}
          >
            <div className="mb-6 flex rounded-2xl bg-black/10 p-1">
              {["login", "signup"].map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setMode(item);
                    setMessage("");
                  }}
                  className={`flex-1 rounded-xl px-4 py-3 text-sm font-extrabold transition ${
                    mode === item
                      ? "bg-red-500 text-white shadow-lg shadow-red-500/25"
                      : isDark
                        ? "text-gray-300 hover:bg-white/10"
                        : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {item === "login" ? "Login" : "Sign Up"}
                </button>
              ))}
            </div>

            <h2 className="mb-2 text-3xl font-extrabold">
              {mode === "login" ? "Masuk Akun" : "Buat Akun User"}
            </h2>
            <p
              className={`mb-6 text-sm ${
                isDark ? "text-gray-400" : "text-slate-500"
              }`}
            >
              {mode === "login"
                ? "Pilih akun admin atau user yang sudah terdaftar."
                : "Akun baru otomatis menjadi user."}
            </p>

            <div className="grid gap-4">
              <label className="grid gap-2 text-sm font-bold">
                Username
                <input
                  value={form.username}
                  onChange={(event) =>
                    handleChange("username", event.target.value)
                  }
                  className={inputClass}
                  placeholder={mode === "login" ? "admin" : "username baru"}
                  autoComplete="username"
                  required
                />
              </label>

              <label className="grid gap-2 text-sm font-bold">
                Password
                <input
                  type="password"
                  value={form.password}
                  onChange={(event) =>
                    handleChange("password", event.target.value)
                  }
                  className={inputClass}
                  placeholder={mode === "login" ? "12345" : "minimal 5 karakter"}
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                  required
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="mt-6 w-full rounded-2xl bg-gradient-to-r from-red-500 via-orange-500 to-yellow-500 px-6 py-4 font-extrabold text-white shadow-xl transition hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy
                ? "Memproses..."
                : mode === "login"
                  ? "Login"
                  : "Sign Up"}
            </button>

            {message && (
              <p
                className={`mt-4 rounded-2xl border px-4 py-3 text-sm font-semibold ${
                  isDark
                    ? "border-white/10 bg-white/5 text-gray-300"
                    : "border-slate-200 bg-slate-50 text-slate-600"
                }`}
              >
                {message}
              </p>
            )}
          </form>
        </section>
      </div>
    </main>
  );
}

export default AuthPage;
