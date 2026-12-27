import { Navigate, Route, Routes } from "react-router";
import { PageShell, RouteEffects } from "@/components/Layout";
import { AnalyticsTracker } from "@/components/Analytics";
import About from "@/pages/About";
import Home from "@/pages/Home";
import IssueDetail from "@/pages/IssueDetail";
import Issues from "@/pages/Issues";
import NotFound from "@/pages/NotFound";
import Preview from "@/pages/Preview";
import Updates from "@/pages/Updates";

export default function App() {
  return (
    <PageShell>
      <RouteEffects />
      <AnalyticsTracker />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/issues" element={<Issues />} />
        <Route path="/issues/:slug" element={<IssueDetail />} />
        <Route path="/preview" element={<Preview />} />
        <Route path="/updates" element={<Updates />} />
        <Route path="/about" element={<About />} />
        <Route path="/subscribe" element={<Navigate to="/updates" replace />} />
        <Route path="/reader" element={<Navigate to="/updates" replace />} />
        <Route path="/login" element={<Navigate to="/updates" replace />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </PageShell>
  );
}
