import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AsistenteIA from "./AsistenteIA";
import {
  AppBar,
  Box,
  Button,
  Container,
  Stack,
  Toolbar,
  Typography,
} from "@mui/material";

const LayoutPrivado = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const cerrarSesion = () => {
    logout();
    navigate("/login");
  };

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "#f5f5f5" }}>
      <AppBar position="static" color="inherit" elevation={0} sx={{ borderBottom: "1px solid #ddd" }}>
        <Toolbar sx={{ gap: 1.5, flexWrap: "wrap", py: 0.5 }}>
          <Typography variant="h6" fontWeight={700}>
            Videojuegos
          </Typography>

          <Stack direction="row" spacing={1}>
            <Button
              component={NavLink}
              to="/videojuegos"
              sx={{
                textTransform: "none",
                color: "#333",
                fontSize: "0.95rem",
                px: 1.2,
                "&.active": { bgcolor: "#e9ecef", fontWeight: 700 },
              }}
            >
              Todos
            </Button>
            <Button
              component={NavLink}
              to="/mis-videojuegos"
              sx={{
                textTransform: "none",
                color: "#333",
                fontSize: "0.95rem",
                px: 1.2,
                "&.active": { bgcolor: "#e9ecef", fontWeight: 700 },
              }}
            >
              Mis videojuegos
            </Button>
            <Button
              component={NavLink}
              to="/videojuegos/nuevo"
              sx={{
                textTransform: "none",
                color: "#333",
                fontSize: "0.95rem",
                px: 1.2,
                "&.active": { bgcolor: "#e9ecef", fontWeight: 700 },
              }}
            >
              Nuevo
            </Button>
            {user?.role === "admin" && (
              <Button
                component={NavLink}
                to="/admin/reportados"
                sx={{
                  textTransform: "none",
                  color: "#333",
                  fontSize: "0.95rem",
                  px: 1.2,
                  "&.active": { bgcolor: "#e9ecef", fontWeight: 700 },
                }}
              >
                Reportados
              </Button>
            )}
          </Stack>

          <Box sx={{ ml: "auto", display: "flex", gap: 1, alignItems: "center" }}>
            <Typography sx={{ fontSize: "0.95rem" }}>
              {user?.username} ({user?.role})
            </Typography>
            <Button variant="contained" color="error" size="small" onClick={cerrarSesion} sx={{ textTransform: "none" }}>
              Salir
            </Button>
          </Box>
        </Toolbar>
      </AppBar>

      <Container maxWidth="xl" sx={{ py: 2 }}>
        <Outlet />
      </Container>
      <AsistenteIA />
    </Box>
  );
};

export default LayoutPrivado;
