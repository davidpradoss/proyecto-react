import { Link } from "react-router-dom";
import { Button, Card, CardActions, CardContent, CardMedia, Stack, Typography } from "@mui/material";

const TarjetaVideojuego = ({ videojuego }) => {
  return (
    <Card data-testid="game-card" sx={{ borderRadius: 2, height: "100%", display: "flex", flexDirection: "column" }}>
      <CardMedia component="img" height="160" image={videojuego.url_imagen} alt={videojuego.nombre} />
      <CardContent sx={{ display: "grid", gap: 0.75, flexGrow: 1 }}>
        <Typography data-testid="game-name" variant="h6" sx={{ fontSize: "1.05rem", fontWeight: 700 }}>
          {videojuego.nombre}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Subido por: {videojuego.usuarioNombre}
        </Typography>
        <Typography variant="body2" sx={{ lineHeight: 1.35 }}>
          {videojuego.descripcion.slice(0, 120)}...
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Plataformas: {videojuego.plataformas.join(", ")}
        </Typography>
        <Stack direction="row" spacing={1}>
          <Typography variant="body2" color="text.secondary">
            Likes: {videojuego.likes ?? 0}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Dislikes: {videojuego.dislikes ?? 0}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Popularidad: {(videojuego.likes ?? 0) - (videojuego.dislikes ?? 0)}
          </Typography>
        </Stack>
        <Typography data-testid="game-price" variant="h6" sx={{ fontSize: "1.1rem", fontWeight: 700, mt: 0.5 }}>
          {videojuego.precio === 0 ? "Gratis" : `${videojuego.precio} EUR`}
        </Typography>
      </CardContent>
      <CardActions sx={{ px: 2, pb: 2, pt: 0 }}>
        <Button
          variant="contained"
          component={Link}
          to={`/videojuegos/${videojuego.id}`}
          fullWidth
          size="small"
          sx={{ textTransform: "none" }}
        >
          Ver detalle
        </Button>
      </CardActions>
    </Card>
  );
};

export default TarjetaVideojuego;
