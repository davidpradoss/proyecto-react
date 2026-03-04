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
  TextField,
  Typography,
} from "@mui/material";

const DetalleVideojuegoPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [videojuego, setVideojuego] = useState(null);
  const [comentarios, setComentarios] = useState([]);
  const [nuevoComentario, setNuevoComentario] = useState("");
  const [replyToId, setReplyToId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [voting, setVoting] = useState(false);
  const [commentSaving, setCommentSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      apiClient.get(`/videojuegos/${id}`),
      apiClient.get(`/videojuegos/${id}/comentarios`),
    ])
      .then(([detalle, comments]) => {
        setError("");
        setVideojuego(detalle.data);
        setComentarios(comments.data);
      })
      .catch((err) => {
        setError(err.response?.data?.message ?? "No se pudo cargar el detalle");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [id]);

  const cargarComentarios = async () => {
    const response = await apiClient.get(`/videojuegos/${id}/comentarios`);
    setComentarios(response.data);
  };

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

  const guardarComentario = async (event) => {
    event.preventDefault();
    if (!nuevoComentario.trim()) return;

    setCommentSaving(true);
    try {
      await apiClient.post(`/videojuegos/${id}/comentarios`, {
        texto: nuevoComentario.trim(),
        parentId: replyToId,
      });
      setNuevoComentario("");
      setReplyToId(null);
      await cargarComentarios();
      setError("");
    } catch (err) {
      setError(err.response?.data?.message ?? "No se pudo guardar el comentario");
    } finally {
      setCommentSaving(false);
    }
  };

  const eliminarComentario = async (commentId) => {
    if (!window.confirm("Seguro que quieres eliminar este comentario?")) return;

    try {
      await apiClient.delete(`/comentarios/${commentId}`);
      await cargarComentarios();
      setError("");
    } catch (err) {
      setError(err.response?.data?.message ?? "No se pudo eliminar el comentario");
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

      <Box sx={{ mt: 3, borderTop: "1px solid #eee", pt: 2 }}>
        <Typography variant="h6" sx={{ mb: 1.5 }}>
          Comentarios
        </Typography>

        {comentarios.length === 0 && (
          <Typography color="text.secondary" sx={{ mb: 1 }}>
            Todavia no hay comentarios.
          </Typography>
        )}

        <Box sx={{ display: "grid", gap: 1 }}>
          {comentarios.map((comment) => (
            <Paper
              key={comment.id}
              variant="outlined"
              sx={{
                p: 1.5,
                ml: `${Math.min(comment.nivel, 4) * 20}px`,
                bgcolor: comment.nivel > 0 ? "#fafafa" : "#fff",
              }}
            >
              <Typography variant="body2" sx={{ fontWeight: 700 }}>
                {comment.usuarioNombre}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                {new Date(comment.createdAt).toLocaleString()}
              </Typography>
              <Typography sx={{ mb: 1 }}>{comment.texto}</Typography>
              <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }}>
                <Button
                  size="small"
                  variant="outlined"
                  onClick={() => {
                    setReplyToId(comment.id);
                  }}
                >
                  Responder
                </Button>
                {comment.puedeEliminar && (
                  <Button
                    size="small"
                    color="error"
                    variant="outlined"
                    onClick={() => eliminarComentario(comment.id)}
                  >
                    Eliminar
                  </Button>
                )}
              </Stack>
            </Paper>
          ))}
        </Box>

        <Box component="form" onSubmit={guardarComentario} sx={{ mt: 2, display: "grid", gap: 1 }}>
          {replyToId && (
            <Alert
              severity="info"
              action={(
                <Button color="inherit" size="small" onClick={() => setReplyToId(null)}>
                  Cancelar
                </Button>
              )}
            >
              Respondiendo a un comentario
            </Alert>
          )}
          <TextField
            label="Escribe un comentario"
            multiline
            minRows={3}
            value={nuevoComentario}
            onChange={(event) => setNuevoComentario(event.target.value)}
            fullWidth
          />
          <Stack direction="row" justifyContent="flex-end">
            <Button type="submit" variant="contained" disabled={commentSaving}>
              {commentSaving ? "Guardando..." : "Publicar comentario"}
            </Button>
          </Stack>
        </Box>
      </Box>
    </Paper>
  );
};

export default DetalleVideojuegoPage;
