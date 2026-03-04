import { useEffect, useState } from "react";
import apiClient from "../api/apiClient";
import Loader from "../components/Loader";
import TarjetaVideojuego from "../components/TarjetaVideojuego";
import Paginacion from "../components/Paginacion";
import {
  Alert,
  Box,
  Checkbox,
  FormControlLabel,
  FormControl,
  FormGroup,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  TextField,
  Typography,
} from "@mui/material";
import "./Videojuegos.css";

const pageSizeOptions = [3, 6, 9, 12];

const VideojuegosPage = () => {
  const [videojuegos, setVideojuegos] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1 });
  const [categorias, setCategorias] = useState([]);
  const [plataformas, setPlataformas] = useState([]);
  const [categoriasSeleccionadas, setCategoriasSeleccionadas] = useState([]);
  const [plataformasSeleccionadas, setPlataformasSeleccionadas] = useState([]);
  const [terminoBusqueda, setTerminoBusqueda] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(6);
  const [orderBy, setOrderBy] = useState("recientes");

  useEffect(() => {
    Promise.all([apiClient.get("/categorias"), apiClient.get("/plataformas")])
      .then(([resCategorias, resPlataformas]) => {
        const categoriasData = resCategorias.data ?? [];
        const plataformasData = resPlataformas.data ?? [];
        setCategorias(categoriasData);
        setPlataformas(plataformasData);
        setCategoriasSeleccionadas(categoriasData.map((item) => item.id));
        setPlataformasSeleccionadas(plataformasData.map((item) => item.id));
      })
      .catch((err) => {
        setError(err.response?.data?.message ?? "No se pudieron cargar filtros");
      });
  }, []);

  useEffect(() => {
    const categoriasActivas =
      categoriasSeleccionadas.length === categorias.length
        ? undefined
        : (categoriasSeleccionadas.length > 0 ? categoriasSeleccionadas.join(",") : "__none__");
    const plataformasActivas =
      plataformasSeleccionadas.length === plataformas.length
        ? undefined
        : (plataformasSeleccionadas.length > 0 ? plataformasSeleccionadas.join(",") : "__none__");

    apiClient
      .get("/videojuegos", {
        params: {
          page,
          limit,
          orderBy,
          search: terminoBusqueda.trim() || undefined,
          categorias: categoriasActivas,
          plataformas: plataformasActivas,
        },
      })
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
  }, [page, limit, orderBy, terminoBusqueda, categorias, categoriasSeleccionadas, plataformas, plataformasSeleccionadas]);

  const cambiarCategoria = (categoriaId) => {
    setLoading(true);
    setPage(1);
    setCategoriasSeleccionadas((prev) =>
      prev.includes(categoriaId)
        ? prev.filter((item) => item !== categoriaId)
        : [...prev, categoriaId],
    );
  };

  const cambiarPlataforma = (plataformaId) => {
    setLoading(true);
    setPage(1);
    setPlataformasSeleccionadas((prev) =>
      prev.includes(plataformaId)
        ? prev.filter((item) => item !== plataformaId)
        : [...prev, plataformaId],
    );
  };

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
      <Paper sx={{ p: 2, mb: 2 }}>
        <Box sx={{ display: "grid", gap: 2 }}>
          <TextField
            label="Buscar"
            value={terminoBusqueda}
            onChange={(event) => {
              setLoading(true);
              setPage(1);
              setTerminoBusqueda(event.target.value);
            }}
            placeholder="Buscar por nombre o descripcion"
            inputProps={{ "data-testid": "search-input" }}
            fullWidth
          />
          <Box>
            <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>
              Categorias
            </Typography>
            <FormGroup row>
              {categorias.map((categoria) => (
                <FormControlLabel
                  key={categoria.id}
                  control={(
                    <Checkbox
                      checked={categoriasSeleccionadas.includes(categoria.id)}
                      onChange={() => cambiarCategoria(categoria.id)}
                      inputProps={{ "data-testid": `categoria-${categoria.id}` }}
                    />
                  )}
                  label={categoria.nombre}
                />
              ))}
            </FormGroup>
          </Box>
          <Box>
            <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>
              Plataformas
            </Typography>
            <FormGroup row>
              {plataformas.map((plataforma) => (
                <FormControlLabel
                  key={plataforma.id}
                  control={(
                    <Checkbox
                      checked={plataformasSeleccionadas.includes(plataforma.id)}
                      onChange={() => cambiarPlataforma(plataforma.id)}
                      inputProps={{ "data-testid": `plataforma-${plataforma.id}` }}
                    />
                  )}
                  label={plataforma.nombre}
                />
              ))}
            </FormGroup>
          </Box>
        </Box>
      </Paper>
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
