import { Box, CircularProgress, Typography } from "@mui/material";

const Loader = () => {
  return (
    <Box sx={{ p: 3, display: "flex", justifyContent: "center", alignItems: "center", gap: 1.2 }}>
      <CircularProgress size={24} />
      <Typography>Cargando...</Typography>
    </Box>
  );
};

export default Loader;
