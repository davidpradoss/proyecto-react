import './MenuPlataformas.css'

const MenuPlataformas = ({ plataformas, plataformasSeleccionadas, cambiarEstadoPlataforma }) => {
    return (
        <div className="plataformas">
            <h1>Filtrar videojuegos por plataforma</h1>
            {plataformas.map(plataforma => (
                <label key={plataforma}>
                    <input type="checkbox"
                        checked={plataformasSeleccionadas.includes(plataforma)}
                        onChange={() => cambiarEstadoPlataforma(plataforma)}
                    />
                    {plataforma}
                </label>
            ))}
        </div>
    )
}

export default MenuPlataformas
