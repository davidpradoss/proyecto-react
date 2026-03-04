import { useEffect, useRef, useState } from "react";
import apiClient from "../api/apiClient";
import {
  Box,
  Button,
  CircularProgress,
  Fab,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

function mapToHistory(messages) {
  return messages
    .filter((item) => item.role === "user" || item.role === "assistant")
    .map((item) => ({
      role: item.role,
      content: item.content,
    }))
    .slice(-8);
}

const AsistenteIA = () => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: "welcome",
      role: "assistant",
      content: "Hola, soy tu asistente de videojuegos. Solo puedo responder usando los videojuegos de esta base de datos.",
    },
  ]);
  const listRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const node = listRef.current;
    if (!node) return;
    node.scrollTop = node.scrollHeight;
  }, [messages, open]);

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || loading) return;

    const userMessage = {
      id: `u_${Date.now()}`,
      role: "user",
      content: text,
    };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);

    try {
      const response = await apiClient.post("/asistente/chat", {
        message: text,
        history: mapToHistory(messages),
      });
      setMessages([
        ...nextMessages,
        {
          id: `a_${Date.now()}`,
          role: "assistant",
          content: String(response.data?.reply ?? "No pude responder ahora."),
        },
      ]);
    } catch (error) {
      setMessages([
        ...nextMessages,
        {
          id: `a_err_${Date.now()}`,
          role: "assistant",
          content: error.response?.data?.message ?? "No se pudo conectar con el asistente.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {open && (
        <Paper
          elevation={6}
          sx={{
            position: "fixed",
            right: 20,
            bottom: 90,
            width: { xs: "calc(100vw - 24px)", sm: 380 },
            maxWidth: "100vw",
            borderRadius: 2,
            zIndex: 1400,
            overflow: "hidden",
          }}
        >
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ px: 1.5, py: 1, borderBottom: "1px solid #eee" }}>
            <Typography variant="subtitle1" fontWeight={700}>
              Asistente IA
            </Typography>
            <Button size="small" onClick={() => setOpen(false)}>Cerrar</Button>
          </Stack>

          <Box
            ref={listRef}
            sx={{
              p: 1.5,
              height: 320,
              overflowY: "auto",
              display: "grid",
              gap: 1,
              bgcolor: "#fafafa",
            }}
          >
            {messages.map((message) => (
              <Box
                key={message.id}
                sx={{
                  justifySelf: message.role === "user" ? "end" : "start",
                  maxWidth: "85%",
                  bgcolor: message.role === "user" ? "#1976d2" : "#fff",
                  color: message.role === "user" ? "#fff" : "#222",
                  border: message.role === "user" ? "none" : "1px solid #ddd",
                  borderRadius: 1.5,
                  px: 1.2,
                  py: 0.9,
                  whiteSpace: "pre-wrap",
                  lineHeight: 1.35,
                  fontSize: "0.92rem",
                }}
              >
                {message.content}
              </Box>
            ))}
            {loading && (
              <Box sx={{ justifySelf: "start", bgcolor: "#fff", border: "1px solid #ddd", borderRadius: 1.5, px: 1.2, py: 0.9 }}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <CircularProgress size={14} />
                  <Typography variant="body2">Pensando...</Typography>
                </Stack>
              </Box>
            )}
          </Box>

          <Stack direction="row" spacing={1} sx={{ p: 1.2, borderTop: "1px solid #eee" }}>
            <TextField
              size="small"
              fullWidth
              placeholder="Pregunta sobre videojuegos..."
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  sendMessage();
                }
              }}
            />
            <Fab color="primary" size="small" onClick={sendMessage} disabled={loading}>
              Ir
            </Fab>
          </Stack>
        </Paper>
      )}
      <Fab
        color="primary"
        sx={{ position: "fixed", right: 20, bottom: 20, zIndex: 1350 }}
        onClick={() => setOpen((value) => !value)}
      >
        IA
      </Fab>
    </>
  );
};

export default AsistenteIA;
