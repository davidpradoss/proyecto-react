import './ListadoDeVideojuegos.css';
const ListadoDeVideojuegos = ({ videojuegos, seleccionarVideojuego }) => {
    return (
        <section className="contenedor-1">
            <h1>Listado de Videojuegos</h1>
            <div className="grid-2">
                {videojuegos.map((juego) => (
                    <article
                        key={juego.id}
                        className="article-3"
                        onClick={() => seleccionarVideojuego(juego)}
                    >
                        <h2>{juego.nombre}</h2>
                        <img src={juego.url_imagen} alt={juego.nombre} />
                        <h4>Disponible en: {juego.plataformas.join(", ")}</h4>
                        <h4>{juego.precio === 0 ? "¡Gratis!" :`${juego.precio} €`}</h4>
                        <h4>{juego.descripcion.substring(0, 100)}..</h4>
                    </article>
                ))}
            </div>
        </section>
    )
}

export default ListadoDeVideojuegos
