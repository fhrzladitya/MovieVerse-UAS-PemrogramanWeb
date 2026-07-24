import { useState } from "react";

import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import AuthPage from "./pages/AuthPage";

function App() {
  const [theme, setTheme] = useState("dark");
  const [language, setLanguage] = useState("id");
  const [activePage, setActivePage] = useState("home");
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem("movieverse-user");
    return saved ? JSON.parse(saved) : null;
  });

  const toggleTheme = () => {
    setTheme((currentTheme) => (currentTheme === "dark" ? "light" : "dark"));
  };

  const toggleLanguage = () => {
    setLanguage((currentLanguage) => (currentLanguage === "id" ? "en" : "id"));
  };

  const handleLogin = (user) => {
    setCurrentUser(user);
    localStorage.setItem("movieverse-user", JSON.stringify(user));
    setActivePage(user.role === "admin" ? "admin" : "home");
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem("movieverse-user");
    setActivePage("home");
  };

  if (!currentUser) {
    return <AuthPage theme={theme} onLogin={handleLogin} />;
  }

  return (
    <>
      <Navbar
        theme={theme}
        language={language}
        activePage={activePage}
        currentUser={currentUser}
        onNavigate={setActivePage}
        onLogout={handleLogout}
        onToggleTheme={toggleTheme}
        onToggleLanguage={toggleLanguage}
      />
      <Home
        theme={theme}
        language={language}
        activePage={activePage}
        currentUser={currentUser}
        onNavigate={setActivePage}
      />
    </>
  );
}

export default App;
