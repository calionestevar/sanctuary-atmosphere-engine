import React from "react";
import ReactDOM from "react-dom/client";

function App() {
  return (
    <main style={{ fontFamily: "system-ui", padding: "2rem", color: "#e7eee8", background: "#17251e", minHeight: "100vh" }}>
      <p style={{ letterSpacing: ".16em", textTransform: "uppercase", opacity: .7 }}>The Sanctuary</p>
      <h1>Atmosphere Engine</h1>
      <p>Presentation client scaffold — awaiting its assigned environmental instance.</p>
    </main>
  );
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode><App /></React.StrictMode>,
);
