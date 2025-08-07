import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Index from "../components/Index";
import SnakeHologram from "../components/SnakeHologram";
import SnakeGame from "../components/SnakeGame";

const App = () => {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Index />} />
        <Route path="/holograma" element={<SnakeHologram />} />
        <Route path="/game" element={<SnakeGame />} />
      </Routes>
    </Router>
  );
};

export default App;
