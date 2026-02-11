import { Routes, Route, Navigate } from "react-router-dom";
import { SelectionPage } from "./pages/SelectionPage";
import { ReviewPage } from "./pages/ReviewPage";
import { ResultsPage } from "./pages/ResultsPage";
import { SkillGapPage } from "./pages/SkillGapPage";
import { VacancyFinderPage } from "./pages/VacancyFinderPage";

function App() {
  return (
    <Routes>
      <Route path="/" element={<SelectionPage />} />
      <Route path="/review" element={<ReviewPage />} />
      <Route path="/results" element={<ResultsPage />} />
      <Route path="/skills" element={<SkillGapPage />} />
      <Route path="/vacancies" element={<VacancyFinderPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
