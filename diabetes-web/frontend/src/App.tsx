import { lazy, Suspense, useEffect, useState } from "react";
import {
  NavLink,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import {
  Activity,
  LayoutDashboard,
  ScanHeart,
  MessagesSquare,
  Network,
  ChartNoAxesCombined,
  FlaskConical,
  Workflow,
  Sun,
  Moon,
  Menu,
  ArrowUpRight,
  ShieldCheck,
  Globe,
} from "lucide-react";
import { LanguageContext } from "./hooks/useLanguage";
import { Loading } from "./components/shared";
import { Button } from "./components/ui/button";
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Prediction = lazy(() => import("./pages/Prediction"));
const Chat = lazy(() => import("./pages/Chat"));
const Knowledge = lazy(() => import("./pages/Knowledge"));
const Comparison = lazy(() => import("./pages/Comparison"));
const Lab = lazy(() => import("./pages/Lab"));
const Architecture = lazy(() => import("./pages/Architecture"));
export default function App() {
  const [language, setLanguage] = useState<"vi" | "en">("vi");
  const [dark, setDark] = useState(false);
  const [menu, setMenu] = useState(false);
  const location = useLocation();
  const t = (vi: string, en: string) => (language === "vi" ? vi : en);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.lang = language;
  }, [dark, language]);
  useEffect(() => setMenu(false), [location.pathname]);
  const links = [
    ["/", LayoutDashboard, t("Tổng quan", "Overview")],
    ["/prediction", ScanHeart, t("Phân tích mô hình", "Model prediction")],
    ["/chat", MessagesSquare, t("Trợ lý tri thức", "Knowledge assistant")],
    ["/knowledge", Network, t("Đồ thị tri thức", "Knowledge graph")],
    ["/models", ChartNoAxesCombined, t("So sánh mô hình", "Model comparison")],
    ["/lab", FlaskConical, "RL Lab"],
    ["/architecture", Workflow, t("Kiến trúc hệ thống", "System architecture")],
  ] as const;
  return (
    <LanguageContext.Provider value={language}>
      <div className="app">
        <aside className={menu ? "sidebar open" : "sidebar"}>
          <NavLink to="/" className="brand">
            <span className="brand-icon">
              <Activity />
            </span>
            <span>
              Gluco<span className="teal">Scope</span>
              <small>DIABETES RESEARCH</small>
            </span>
          </NavLink>
          <div className="nav-label">WORKSPACE</div>
          <nav>
            {links.map(([path, Icon, label]) => (
              <NavLink key={path} to={path} end={path === "/"}>
                <Icon size={19} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
          <div className="sidebar-bottom">
            <div className="sidebar-note">
              <ShieldCheck size={22} />
              <strong>
                {t("Riêng tư theo thiết kế", "Private by design")}
              </strong>
              <p>
                {t(
                  "Không tài khoản. Không lưu hồ sơ hoặc lịch sử phân tích.",
                  "No accounts. No stored profiles or prediction history.",
                )}
              </p>
            </div>
            <div className="version">
              <span className="dot" /> Research workspace <small>v1.0</small>
            </div>
          </div>
        </aside>
        {menu && (
          <button
            className="scrim"
            aria-label="Close navigation"
            onClick={() => setMenu(false)}
          />
        )}
        <div className="workspace">
          <header>
            <div className="breadcrumb">
              <button
                className="icon mobile"
                aria-label="Menu"
                onClick={() => setMenu(!menu)}
              >
                <Menu />
              </button>
              <span>Workspace</span>
              <span className="slash">/</span>
              <strong>
                {links.find((x) => x[0] === location.pathname)?.[2] ??
                  "GlucoScope"}
              </strong>
            </div>
            <div className="toolbar">
              <span className="badge research">
                {t("Chỉ dành cho nghiên cứu", "Research use only")}
              </span>
              <button
                className="icon lang"
                onClick={() => setLanguage(language === "vi" ? "en" : "vi")}
                aria-label="Switch language"
              >
                <Globe size={17} />
                {language.toUpperCase()}
              </button>
              <button
                className="icon"
                onClick={() => setDark(!dark)}
                aria-label={dark ? "Light mode" : "Dark mode"}
              >
                {dark ? <Sun size={19} /> : <Moon size={19} />}
              </button>
              <a
                className="avatar"
                href="/api/docs"
                target="_blank"
                rel="noreferrer"
                title="API documentation"
              >
                GS
              </a>
            </div>
          </header>
          <main>
            <Suspense fallback={<Loading />}>
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/prediction" element={<Prediction />} />
                <Route path="/chat" element={<Chat />} />
                <Route path="/knowledge" element={<Knowledge />} />
                <Route path="/models" element={<Comparison />} />
                <Route path="/lab" element={<Lab />} />
                <Route path="/architecture" element={<Architecture />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </main>
          <footer>
            <span>
              <ShieldCheck size={14} />
              {t(
                "Công cụ học tập · Không thay thế chẩn đoán y khoa",
                "Educational tool · Does not replace medical diagnosis",
              )}
            </span>
            <Button asChild variant="ghost">
              <a
                href="https://www.niddk.nih.gov/health-information/diabetes/overview/tests-diagnosis"
                target="_blank"
                rel="noreferrer"
              >
                NIDDK <ArrowUpRight size={14} />
              </a>
            </Button>
          </footer>
        </div>
      </div>
    </LanguageContext.Provider>
  );
}
