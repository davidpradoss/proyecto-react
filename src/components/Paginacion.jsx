import { Box, Pagination } from "@mui/material";

const Paginacion = ({ page, totalPages, onChange }) => {
  return (
    <Box data-testid="pagination" sx={{ mt: 2, display: "flex", justifyContent: "center" }}>
      <Pagination
        page={page}
        count={totalPages}
        onChange={(_event, nextPage) => onChange(nextPage)}
        color="primary"
      />
    </Box>
  );
};

export default Paginacion;
