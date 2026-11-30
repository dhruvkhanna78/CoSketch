
import { BrowserRouter, Routes, Route } from "react-router-dom";

import DashboardPage from "./features/workspace/pages/DashboardPage";
import BoardPage from "./features/workspace/pages/BoardPage";
import DocumentPage from "./features/workspace/pages/DocumentPage";
import AllProjectsPage from "./features/workspace/pages/AllProjectsPage";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/board/:boardId" element={<BoardPage />} />
        <Route path="/projects" element={<AllProjectsPage />} />
        <Route path="/document/:documentId" element={<DocumentPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
