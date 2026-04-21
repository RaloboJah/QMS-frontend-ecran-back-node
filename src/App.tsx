import "./App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { PublicDashboardPage } from "./pages/PublicDashboard";
import { ThemeProvider } from "./shared/context/ThemeContext";
import { ConfigurationGuide } from "./pages/ConfigurationGuide/ConfigurationGuide";

function App() {
  return (
    <ThemeProvider>
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/:slug/screen" element={<PublicDashboardPage />} />
          <Route path="*" element={<ConfigurationGuide type="screen" />} />
        </Routes>
      </BrowserRouter>
    </div>
    </ThemeProvider>
  );
}

export default App;
