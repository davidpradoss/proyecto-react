import "./App.css";
import { useState, useEffect } from 'react';
import ListadoDeVideojuegos from "./components/ListadoDeVideoJuegos";
import MenuCategorias from "./components/MenuCategorias";

export default function App() {
  const [videojuegos, setVideojuegos] = useState([])
  const [categoriasSeleccionadas, setCategoriasSeleccionadas] = useState([])

  useEffect(() => {
    fetch("http://localhost:3000/videojuegos")
      .then(res => res.json())
      .then(data => {
        setVideojuegos(data)
        const categoriasIniciales = [...new Set(data.map(videojuego => videojuego.categorias).flat())]
        setCategoriasSeleccionadas(categoriasIniciales)
      })
  }, [])

  const categorias = [...new Set(videojuegos.map(videojuego => videojuego.categorias).flat())]

  const videojuegosFiltrados = videojuegos.filter(
    videojuego => videojuego.categorias.some(
      categoria => categoriasSeleccionadas.includes(categoria)))


  const cambiarEstadoCategoria = (categoria) => {
    if (categoriasSeleccionadas.includes(categoria)) {
      setCategoriasSeleccionadas(categoriasSeleccionadas.filter(cat => cat !== categoria))
    } else {
      setCategoriasSeleccionadas([...categoriasSeleccionadas, categoria])
    }
  }


  return (
    <div className="app">
      <MenuCategorias
        categorias={categorias}
        categoriasSeleccionadas={categoriasSeleccionadas}
        cambiarEstadoCategoria={cambiarEstadoCategoria}
      />

      <ListadoDeVideojuegos videojuegos={videojuegosFiltrados} />
    </div>
  );
}