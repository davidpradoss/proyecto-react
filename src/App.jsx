import "./App.css";
import { useState, useEffect } from 'react';
import ListadoDeVideojuegos from "./components/ListadoDeVideoJuegos";

export default function App() {

  const [videojuegos, setVideojuegos] = useState([])

  useEffect(() => {
    fetch("http://localhost:3000/videojuegos")
      .then(res => res.json())
      .then(data => setVideojuegos(data))
  }, [])



  return (
    <div className="app">
      <ListadoDeVideojuegos videojuegos={videojuegos} />
    </div>
  );
}
