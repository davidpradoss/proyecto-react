import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import apiClient from "../api/apiClient";
import Loader from "../components/Loader";
import Paginacion from "../components/Paginacion";
import {
  Alert,
  Box,
  Button,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Typography,
} from "@mui/material";

const pageSizeOptions = [3, 6, 9, 12];

const ReportadosAdminPage = () => {
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(6);
  const [deletingId, setDeletingId] = useState(null);

  const cargar = async () => {
    const response = await apiClient.get("/admin/videojuegos-reportados", {
      params: { page, limit },
    });
    setRows(response.data.data);
    setMeta(response.data.meta);
  };

  useEffect(() => {
    apiClient
      .get("/admin/videojuegos-reportados", { params: { page, limit } })
      .then((response) => {
        setError("");
        setRows(response.data.data);
        setMeta(response.data.meta);
      })
      .catch((err) => {
        setError(err.response?.data?.message ?? "No se pudieron cargar los reportes");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [page, limit]);

  const eliminarVideojuego = async (videojuegoId) => {
    if (!window.confirm("Seguro que quieres eliminar este videojuego reportado?")) return;

    setDeletingId(videojuegoId);
    try {
      await apiClient.delete(`/videojuegos/${videojuegoId}`);
      await cargar();
      setError("");
    } catch (err) {
      setError(err.response?.data?.message ?? "No se pudo eliminar el videojuego");
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) return <Loader />;

  return (
    <section>
      <Box sx={{ mb: 2, display: "flex", gap: 1, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}>
        <Typography variant="h4" sx={{ fontWeight: 700 }}>
          Videojuegos reportados
        </Typography>
        <FormControl size="small" sx={{ minWidth: 170 }}>
          <InputLabel id="limit-reportados-label">Por pagina</InputLabel>
          <Select
            labelId="limit-reportados-label"
            value={String(limit)}
            label="Por pagina"
            onChange={(event) => {
              setLoading(true);
              setPage(1);
              setLimit(Number(event.target.value));
            }}
          >
            {pageSizeOptions.map((size) => (
              <MenuItem key={size} value={String(size)}>
                {size} videojuegos
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {!error && rows.length === 0 && (
        <Paper sx={{ p: 2 }}>
          <Typography>No hay videojuegos reportados.</Typography>
        </Paper>
      )}

      <Stack spacing={1.5}>
        {rows.map((videojuego) => (
          <Paper key={videojuego.id} sx={{ p: 2 }}>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              {videojuego.nombre}
            </Typography>
            <Typography color="text.secondary" sx={{ mb: 0.5 }}>
              Subido por: {videojuego.usuarioNombre}
            </Typography>
            <Typography sx={{ mb: 0.5 }}>
              Reportes: {videojuego.totalReportes}
            </Typography>
            <Typography sx={{ mb: 0.5 }}>
              Popularidad: {videojuego.popularidad}
            </Typography>
            <Typography sx={{ mb: 0.5 }}>
              Ultimo reporte: {new Date(videojuego.ultimoReporte).toLocaleString()}
            </Typography>
            <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", mt: 1 }}>
              <Button component={Link} to={`/videojuegos/${videojuego.id}`} variant="outlined">
                Ver detalle
              </Button>
              <Button
                color="error"
                variant="contained"
                onClick={() => eliminarVideojuego(videojuego.id)}
                disabled={deletingId === videojuego.id}
              >
                {deletingId === videojuego.id ? "Eliminando..." : "Eliminar videojuego"}
              </Button>
            </Stack>
          </Paper>
        ))}
      </Stack>

      {meta.totalPages > 1 && (
        <Paginacion
          page={meta.page}
          totalPages={meta.totalPages}
          onChange={(nextPage) => {
            setLoading(true);
            setPage(nextPage);
          }}
        />
      )}
    </section>
  );
};

export default ReportadosAdminPage;
