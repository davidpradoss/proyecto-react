import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import apiClient from "../api/apiClient";
import Loader from "../components/Loader";
import {
  Alert,
  Box,
  Button,
  ButtonGroup,
  Paper,
  Stack,
  Typography,
} from "@mui/material";

const DetalleVideojuegoPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [videojuego, setVideojuego] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [voting, setVoting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    apiClient
      .get(`/videojuegos/${id}`)
      .then((response) => {
        setError("");
        setVideojuego(response.data);
      })
      .catch((err) => {
        setError(err.response?.data?.message ?? "No se pudo cargar el detalle");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [id]);

  const eliminar = async () => {
    if (!window.confirm("Seguro que quieres eliminar este videojuego?")) return;
    setDeleting(true);
    try {
      await apiClient.delete(`/videojuegos/${id}`);
      navigate("/videojuegos");
    } catch (err) {
      setError(err.response?.data?.message ?? "No se pudo eliminar");
      setDeleting(false);
    }
  };

  const votar = async (tipo) => {
    setVoting(true);
    try {
      const response = await apiClient.post(`/videojuegos/${id}/voto`, { tipo });
      setVideojuego((prev) => ({
        ...prev,
        likes: response.data.likes,
        dislikes: response.data.dislikes,
        popularidad: response.data.popularidad,
        miVoto: response.data.miVoto,
      }));
      setError("");
    } catch (err) {
      setError(err.response?.data?.message ?? "No se pudo guardar el voto");
    } finally {
      setVoting(false);
    }
  };

  if (loading) return <Loader />;

  if (error) {
    return (
      <Paper sx={{ p: 3 }}>
        <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>
        <Button component={Link} to="/videojuegos" variant="outlined" sx={{ textTransform: "none" }}>
          Volver
        </Button>
      </Paper>
    );
  }

  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h4" sx={{ mb: 2 }}>
        Detalle del videojuego
      </Typography>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "minmax(280px, 380px) 1fr" },
          gap: 2,
        }}
      >
        <Box
          component="img"
          src={videojuego.url_imagen}
          alt={videojuego.nombre}
          sx={{ width: "100%", borderRadius: 2, objectFit: "cover" }}
        />
        <Box>
          <Typography variant="h5" sx={{ mb: 1, fontWeight: 700 }}>{videojuego.nombre}</Typography>
          <Typography sx={{ mb: 0.5 }}><strong>ID:</strong> {videojuego.id}</Typography>
          <Typography sx={{ mb: 0.5 }}><strong>Subido por:</strong> {videojuego.usuarioNombre}</Typography>
          <Typography sx={{ mb: 0.5 }}><strong>Descripcion:</strong> {videojuego.descripcion}</Typography>
          <Typography sx={{ mb: 0.5 }}><strong>Fecha lanzamiento:</strong> {videojuego.fecha_lanzamiento}</Typography>
          <Typography sx={{ mb: 0.5 }}><strong>Compania:</strong> {videojuego.compania}</Typography>
          <Typography sx={{ mb: 0.5 }}><strong>Plataformas:</strong> {videojuego.plataformas.join(", ")}</Typography>
          <Typography sx={{ mb: 0.5 }}><strong>Categorias:</strong> {videojuego.categorias.join(", ")}</Typography>
          <Typography sx={{ mb: 0.5 }}>
            <strong>Votos:</strong> {videojuego.likes ?? 0} likes / {videojuego.dislikes ?? 0} dislikes
          </Typography>
          <Typography sx={{ mb: 0.5 }}>
            <strong>Popularidad:</strong> {videojuego.popularidad ?? ((videojuego.likes ?? 0) - (videojuego.dislikes ?? 0))}
          </Typography>
          <Typography sx={{ mb: 0.5 }}><strong>Precio:</strong> {videojuego.precio === 0 ? "Gratis" : `${videojuego.precio} EUR`}</Typography>
          <Typography sx={{ mb: 0.5 }}>
            <strong>URL imagen:</strong>{" "}
            <a href={videojuego.url_imagen} target="_blank" rel="noreferrer">{videojuego.url_imagen}</a>
          </Typography>
          <Typography sx={{ mb: 0.5 }}>
            <strong>URL video:</strong>{" "}
            <a href={videojuego.url_video} target="_blank" rel="noreferrer">{videojuego.url_video}</a>
          </Typography>

          <Stack direction="row" spacing={1} sx={{ mt: 2, flexWrap: "wrap" }}>
            <ButtonGroup variant="outlined" size="small">
              <Button
                variant={videojuego.miVoto === "like" ? "contained" : "outlined"}
                onClick={() => votar("like")}
                disabled={voting}
              >
                {voting && videojuego.miVoto !== "like" ? "..." : "Like"}
              </Button>
              <Button
                color="error"
                variant={videojuego.miVoto === "dislike" ? "contained" : "outlined"}
                onClick={() => votar("dislike")}
                disabled={voting}
              >
                {voting && videojuego.miVoto !== "dislike" ? "..." : "Dislike"}
              </Button>
            </ButtonGroup>
            <Button component={Link} to="/videojuegos" variant="outlined" sx={{ textTransform: "none" }}>
              Volver al listado
            </Button>
            {videojuego.puedeEliminar && (
              <Button color="error" variant="contained" onClick={eliminar} disabled={deleting} sx={{ textTransform: "none" }}>
                {deleting ? "Eliminando..." : "Eliminar videojuego"}
              </Button>
            )}
          </Stack>
        </Box>
      </Box>
    </Paper>
  );
};

export default DetalleVideojuegoPage;
