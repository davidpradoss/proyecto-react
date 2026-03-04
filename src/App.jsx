import { Navigate, Route, Routes } from "react-router-dom";
import "./App.css";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminRoute from "./components/AdminRoute";
import LayoutPrivado from "./components/LayoutPrivado";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import VideojuegosPage from "./pages/VideojuegosPage";
import MisVideojuegosPage from "./pages/MisVideojuegosPage";
import NuevoVideojuegoPage from "./pages/NuevoVideojuegoPage";
import DetalleVideojuegoPage from "./pages/DetalleVideojuegoPage";
import ReportadosAdminPage from "./pages/ReportadosAdminPage";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<LayoutPrivado />}>
          <Route path="/" element={<Navigate to="/videojuegos" replace />} />
          <Route path="/videojuegos" element={<VideojuegosPage />} />
          <Route path="/mis-videojuegos" element={<MisVideojuegosPage />} />
          <Route path="/videojuegos/nuevo" element={<NuevoVideojuegoPage />} />
          <Route path="/videojuegos/:id" element={<DetalleVideojuegoPage />} />
          <Route element={<AdminRoute />}>
            <Route path="/admin/reportados" element={<ReportadosAdminPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/videojuegos" replace />} />
    </Routes>
  );
}
