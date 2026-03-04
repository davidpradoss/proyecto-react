import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  Alert,
  Box,
  Button,
  Container,
  Paper,
  TextField,
  Typography,
} from "@mui/material";

const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await register({ username, email, password });
      navigate("/videojuegos");
    } catch (err) {
      setError(err.response?.data?.message ?? "No se pudo registrar el usuario");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="sm" sx={{ minHeight: "100vh", display: "grid", placeItems: "center", py: 2 }}>
      <Paper elevation={2} sx={{ width: "100%", p: 3, borderRadius: 2 }}>
        <Typography variant="h4" sx={{ mb: 2 }}>
          Registro
        </Typography>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Box component="form" onSubmit={onSubmit} sx={{ display: "grid", gap: 1.5 }}>
          <TextField
            label="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            fullWidth
          />
          <TextField
            type="email"
            label="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            fullWidth
          />
          <TextField
            type="password"
            label="Password (min 4)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            inputProps={{ minLength: 4 }}
            required
            fullWidth
          />
          <Button variant="contained" type="submit" disabled={loading} sx={{ textTransform: "none", py: 1.2 }}>
            {loading ? "Registrando..." : "Crear cuenta"}
          </Button>
        </Box>
        <Typography sx={{ mt: 2 }}>
          Ya tienes cuenta?{" "}
          <Button component={Link} to="/login" sx={{ textTransform: "none", p: 0, minWidth: 0 }}>
            Inicia sesion
          </Button>
        </Typography>
      </Paper>
    </Container>
  );
};

export default RegisterPage;
