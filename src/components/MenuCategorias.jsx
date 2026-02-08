import './MenuCategorias.css'
const MenuCategorias = ({ categorias, categoriasSeleccionadas, cambiarEstadoCategoria }) => {
    return (
        <div className="categorias">
            <h1>Filtrar videojuegos por categoría</h1>
            {categorias.map(categoria => (
                <label key={categoria}>
                    <input type="checkbox"
                        checked={categoriasSeleccionadas.includes(categoria)}
                        onChange={() => cambiarEstadoCategoria(categoria)}
                    />
                    {categoria}
                </label>
            ))}
        </div>
    )
}

export default MenuCategorias