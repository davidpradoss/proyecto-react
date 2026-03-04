import { useEffect, useState } from "react";
import apiClient from "../api/apiClient";
import Loader from "../components/Loader";
import TarjetaVideojuego from "../components/TarjetaVideojuego";
import Paginacion from "../components/Paginacion";
import {
  Alert,
  Box,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Typography,
} from "@mui/material";
import "./Videojuegos.css";

const pageSizeOptions = [3, 6, 9, 12];

const VideojuegosPage = () => {
  const [videojuegos, setVideojuegos] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(6);
  const [orderBy, setOrderBy] = useState("recientes");

  useEffect(() => {
    apiClient
      .get("/videojuegos", { params: { page, limit, orderBy } })
      .then((response) => {
        setError("");
        setVideojuegos(response.data.data);
        setMeta(response.data.meta);
      })
      .catch((err) => {
        setError(err.response?.data?.message ?? "No se pudieron cargar los videojuegos");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [page, limit, orderBy]);

  if (loading) return <Loader />;

  return (
    <section className="pagina-listado">
      <Box sx={{ mb: 2, display: "flex", gap: 1, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}>
        <Typography variant="h4" sx={{ fontWeight: 700 }}>
          Listado de todos los videojuegos
        </Typography>
        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
          <FormControl size="small" sx={{ minWidth: 170 }}>
            <InputLabel id="order-todos-label">Ordenar</InputLabel>
            <Select
              labelId="order-todos-label"
              value={orderBy}
              label="Ordenar"
              onChange={(event) => {
                setLoading(true);
                setPage(1);
                setOrderBy(event.target.value);
              }}
            >
              <MenuItem value="recientes">Mas recientes</MenuItem>
              <MenuItem value="popularidad">Popularidad</MenuItem>
            </Select>
          </FormControl>
          <FormControl size="small" sx={{ minWidth: 170 }}>
            <InputLabel id="limit-todos-label">Por pagina</InputLabel>
            <Select
              labelId="limit-todos-label"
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
      </Box>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {!error && videojuegos.length === 0 && (
        <Paper sx={{ p: 2 }}>
          <Typography>No hay videojuegos.</Typography>
        </Paper>
      )}
      <div className="grid-videojuegos">
        {videojuegos.map((videojuego) => (
          <TarjetaVideojuego key={videojuego.id} videojuego={videojuego} />
        ))}
      </div>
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

export default VideojuegosPage;
