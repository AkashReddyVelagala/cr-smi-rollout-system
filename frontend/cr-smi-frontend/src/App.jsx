import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Provider } from "react-redux";
import { store } from "./store/store";
import AppLayout from "./components/layout/AppLayout";
import LoadDataPage from "./features/LoadData/LoadDataPage";
import RolloutPlannerPage from "./features/planner/RolloutPlannerPage";
import CrListPage from "./features/crs/CrListPage";
import SrTrackingPage from "./features/sr/SrTrackingPage";
import DashboardPage from "./features/dashboard/DashboardPage";

export default function App() {
  return (
    <Provider store={store}>
      <BrowserRouter>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/crs" element={<CrListPage />} />
            <Route path="/planner" element={<RolloutPlannerPage />} />
            <Route path="/srs" element={<SrTrackingPage />} />
            <Route path="/import" element={<LoadDataPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </Provider>
  );
}
