import React from "react";
import { useNavigate } from "react-router-dom";

const Index = () => {
  const navigate = useNavigate();

  return (
    <div style={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      height: "100vh",
      background: "black",
      color: "#00ffff",
      fontFamily: "monospace",
      textAlign: "center"
    }}>
      <h1 style={{ fontSize: "4rem", marginBottom: "-1rem" }}>-- Snake --</h1>
      <h3>@marcosoliveirazyx</h3>
      <button
        onClick={() => navigate("/holograma")}
        style={{
          padding: "1rem 2rem",
          fontSize: "1.2rem",
          margin: "1rem",
          background: "none",
          border: "2px solid #00ffff",
          color: "#00ffff",
          cursor: "pointer"
        }}
      >
        Holograma
      </button>
      <button
        onClick={() => navigate("/game")}
        style={{
          padding: "1rem 2rem",
          fontSize: "1.2rem",
          margin: "1rem",
          background: "none",
          border: "2px solid #00ffff",
          color: "#00ffff",
          cursor: "pointer"
        }}
      >
        Game
      </button>
    </div>
  );
};

export default Index;
