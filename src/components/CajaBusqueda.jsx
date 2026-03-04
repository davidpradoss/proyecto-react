import './CajaBusqueda.css'

const CajaBusqueda = ({ terminoBusqueda, setTerminoBusqueda }) => {
    return (
        <div className="busqueda">
            <h1>Buscar videojuegos</h1>
            <input
                type="text"
                placeholder="Buscar por nombre o descripción..."
                value={terminoBusqueda}
                onChange={(e) => setTerminoBusqueda(e.target.value)}
            />
        </div>
    )
}

export default CajaBusqueda
