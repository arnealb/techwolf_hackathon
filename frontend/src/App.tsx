import { Routes, Route, Navigate } from "react-router-dom";
import { SelectionPage } from "./pages/SelectionPage";
import { ReviewPage } from "./pages/ReviewPage";

function App() {
  return (
    <Routes>
      <Route path="/" element={<SelectionPage />} />
      <Route path="/review" element={<ReviewPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
