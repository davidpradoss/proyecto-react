import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import apiClient from "../api/apiClient";
import Loader from "../components/Loader";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  FormGroup,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

const initialForm = {
  nombre: "",
  descripcion: "",
  fecha_lanzamiento: "",
  compania: "",
  precio: 0,
  url_imagen: "",
  url_video: "",
  plataformas: [],
  categorias: [],
};

const NuevoVideojuegoPage = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [plataformas, setPlataformas] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([apiClient.get("/plataformas"), apiClient.get("/categorias")])
      .then(([resPlataformas, resCategorias]) => {
        setPlataformas(resPlataformas.data);
        setCategorias(resCategorias.data);
      })
      .catch((err) => {
        setError(err.response?.data?.message ?? "No se pudieron cargar categorias/plataformas");
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const onFieldChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const onToggle = (field, value) => {
    setForm((prev) => {
      const actual = prev[field];
      if (actual.includes(value)) {
        return { ...prev, [field]: actual.filter((item) => item !== value) };
      }
      return { ...prev, [field]: [...actual, value] };
    });
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      const response = await apiClient.post("/videojuegos", {
        ...form,
        precio: Number(form.precio),
      });
      navigate(`/videojuegos/${response.data.id}`);
    } catch (err) {
      setError(err.response?.data?.message ?? "No se pudo crear el videojuego");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loader />;

  return (
    <Paper sx={{ p: 3, maxWidth: 900, mx: "auto" }}>
      <Typography variant="h4" sx={{ mb: 2 }}>
        Nuevo videojuego
      </Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <Box component="form" onSubmit={onSubmit} sx={{ display: "grid", gap: 1.5 }}>
        <TextField
          label="Nombre"
          value={form.nombre}
          onChange={(e) => onFieldChange("nombre", e.target.value)}
          required
          fullWidth
        />
        <TextField
          label="Descripcion"
          value={form.descripcion}
          onChange={(e) => onFieldChange("descripcion", e.target.value)}
          required
          fullWidth
          multiline
          minRows={4}
        />
        <TextField
          label="Fecha lanzamiento"
          type="date"
          value={form.fecha_lanzamiento}
          onChange={(e) => onFieldChange("fecha_lanzamiento", e.target.value)}
          InputLabelProps={{ shrink: true }}
        />
        <TextField
          label="Compania"
          value={form.compania}
          onChange={(e) => onFieldChange("compania", e.target.value)}
          required
          fullWidth
        />
        <TextField
          label="Precio"
          type="number"
          inputProps={{ step: "0.01" }}
          value={form.precio}
          onChange={(e) => onFieldChange("precio", e.target.value)}
        />
        <TextField
          label="URL imagen"
          type="url"
          value={form.url_imagen}
          onChange={(e) => onFieldChange("url_imagen", e.target.value)}
          fullWidth
        />
        <TextField
          label="URL video"
          type="url"
          value={form.url_video}
          onChange={(e) => onFieldChange("url_video", e.target.value)}
          fullWidth
        />

        <Box>
          <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>
            Plataformas
          </Typography>
          <FormGroup row>
            {plataformas.map((plataforma) => (
              <FormControlLabel
                key={plataforma.id}
                control={
                  <Checkbox
                    checked={form.plataformas.includes(plataforma.id)}
                    onChange={() => onToggle("plataformas", plataforma.id)}
                  />
                }
                label={plataforma.nombre}
              />
            ))}
          </FormGroup>
        </Box>

        <Box>
          <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>
            Categorias
          </Typography>
          <FormGroup row>
            {categorias.map((categoria) => (
              <FormControlLabel
                key={categoria.id}
                control={
                  <Checkbox
                    checked={form.categorias.includes(categoria.id)}
                    onChange={() => onToggle("categorias", categoria.id)}
                  />
                }
                label={categoria.nombre}
              />
            ))}
          </FormGroup>
        </Box>

        <Stack direction="row" justifyContent="flex-end">
          <Button variant="contained" type="submit" disabled={saving} sx={{ textTransform: "none" }}>
            {saving ? "Guardando..." : "Crear videojuego"}
          </Button>
        </Stack>
      </Box>
    </Paper>
  );
};

export default NuevoVideojuegoPage;
