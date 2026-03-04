import './DetalleVideojuego.css'

const DetalleVideojuego = ({ videojuego, ocultarDetalle, eliminarVideojuego }) => {
    return (
        <div className="modal-detalle-overlay" onClick={ocultarDetalle}>
            <section className="detalle-videojuego" onClick={(e) => e.stopPropagation()}>
                <button className="cerrar-modal" onClick={ocultarDetalle}>X</button>
                <h1>Detalle del videojuego</h1>
                <div className="detalle-contenido">
                    <img src={videojuego.url_imagen} alt={videojuego.nombre} />
                    <div className="detalle-info">
                        <h2>{videojuego.nombre}</h2>
                        <p><strong>ID:</strong> {videojuego.id}</p>
                        <p><strong>Descripcion:</strong> {videojuego.descripcion}</p>
                        <p><strong>Fecha de lanzamiento:</strong> {videojuego.fecha_lanzamiento}</p>
                        <p><strong>Compania:</strong> {videojuego.compania}</p>
                        <p><strong>Plataformas:</strong> {videojuego.plataformas.join(", ")}</p>
                        <p><strong>Categorias:</strong> {videojuego.categorias.join(", ")}</p>
                        <p><strong>Precio:</strong> {videojuego.precio === 0 ? "Gratis" : `${videojuego.precio} EUR`}</p>
                        <p><strong>URL imagen:</strong> <a href={videojuego.url_imagen} target="_blank" rel="noreferrer">{videojuego.url_imagen}</a></p>
                        <p><strong>URL video:</strong> <a href={videojuego.url_video} target="_blank" rel="noreferrer">{videojuego.url_video}</a></p>
                        <div className="acciones-detalle">
                            <button className="btn-ocultar" onClick={ocultarDetalle}>Ocultar detalle</button>
                            <button className="btn-eliminar" onClick={() => eliminarVideojuego(videojuego.id)}>Eliminar videojuego</button>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    )
}

export default DetalleVideojuego
