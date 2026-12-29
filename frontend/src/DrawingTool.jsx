import React, { useRef, useState, useEffect } from "react";
import './index.css';


// Import sample images (add at top of file)
import AirplaneImg from './assets/Airplane.png';
import BookImg from './assets/Book.png';
import CupImg from './assets/Cup.png';
import EnvelopeImg from './assets/Envelope.png';
import FanImg from './assets/Fan.png';
import ForkImg from './assets/Fork.png';
import HatImg from './assets/Hat.png';
import KeyImg from './assets/Key.png';
import LaptopImg from './assets/Laptop.png';
import LeafImg from './assets/Leaf.png';
import MoonImg from './assets/Moon.png';
import PizzaImg from './assets/Pizza.png';
import TshirtImg from './assets/T-Shirt.png';
import TrafficLightImg from './assets/Traffic Light.png';
import WineGlassImg from './assets/Wine Glass.png';

export default function DrawingTool({ initialClass = null }) {
  const canvasRef = useRef(null);
  const sampleImgRef = useRef(null); // sample currently on the canvas
  const pendingSampleRef = useRef(null); // sample still loading
  const [tool, setTool] = useState("pencil");
  // Strokes in the order they were made: { tool: "pencil" | "eraser", points: [{ x, y }] }
  const [paths, setPaths] = useState([]);
  const [currentPath, setCurrentPath] = useState(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [prediction, setPrediction] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [sampleImage, setSampleImage] = useState(false);

  const canvas_size = 400;
  const erasing = currentPath?.tool === "eraser";

   // Sample images mapping
   const sampleImages = {
    "Airplane": AirplaneImg,
    "Book": BookImg,
    "Cup": CupImg,
    "Envelope": EnvelopeImg,
    "Fan": FanImg,
    "Fork": ForkImg,
    "Hat": HatImg,
    "Key": KeyImg,
    "Laptop": LaptopImg,
    "Leaf": LeafImg,
    "Moon": MoonImg,
    "Pizza": PizzaImg,
    "T-shirt": TshirtImg,
    "Traffic Light": TrafficLightImg,
    "Wine Glass": WineGlassImg
  };

  // Map of class labels to their corresponding emoji
  const labelToEmoji = {
    "Airplane": "✈️",
    "Book": "📚",
    "Cup": "☕",
    "Envelope": "✉️",
    "Fan": "🌀",
    "Fork": "🍴",
    "Hat": "👒",
    "Key": "🔑",
    "Laptop": "💻",
    "Leaf": "🍃",
    "Moon": "🌙",
    "Pizza": "🍕",
    "T-shirt": "👕",
    "Traffic Light": "🚦",
    "Wine Glass": "🍷"
  };

  // Sample emojis for the empty prediction state
  const exampleEmojis = ["✈️", "📚", "☕", "✉️", "🌀", "🍴", "👒", "🔑"];

  const emojiToLabel = Object.entries(labelToEmoji).reduce((acc, [label, emoji]) => {
    acc[emoji] = label;
    return acc;
  }, {});

  
  // Updated function to load sample image without setting prediction
  const loadSampleImage = (className) => {
    if (!sampleImages[className]) return;
    
    const img = new Image();
    pendingSampleRef.current = img;
    img.onload = () => {
      // Ignore this image if another sample was picked, or Clear was pressed, meanwhile
      if (pendingSampleRef.current !== img) return;
      pendingSampleRef.current = null;
      sampleImgRef.current = img;

      setPaths([]);
      setCurrentPath(null);
      setSampleImage(true);

      // Reset prediction when loading a new sample
      setPrediction(null);
      redraw([]);
    };
    
    img.src = sampleImages[className];
  };

  const handleEmojiClick = (emoji) => {
    const className = emojiToLabel[emoji];
    if (className) {
      loadSampleImage(className);
    }
  };

  // Handle class name click in the about section
  const handleClassNameClick = (className) => {
    loadSampleImage(className);
  };

  const getPoint = (e) => {
    const { clientX, clientY } = e;
    const rect = canvasRef.current.getBoundingClientRect();
    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  const startStroke = (e) => {
    // Nothing to erase on a blank canvas
    if (tool === "eraser" && !sampleImage && paths.length === 0) return;
    const newPath = { tool, points: [getPoint(e)] };
    setCurrentPath(newPath);
    redraw([...paths, newPath]);
  };

  const continueStroke = (e) => {
    if (!currentPath) return;
    const newPath = { ...currentPath, points: [...currentPath.points, getPoint(e)] };
    setCurrentPath(newPath);
    redraw([...paths, newPath]);
  };

  const endStroke = () => {
    if (!currentPath) return;
    setPaths([...paths, currentPath]);
    setCurrentPath(null);
  };

  // Repaint everything: white background, then the sample image, then the strokes
  const redraw = (allPaths) => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const img = sampleImgRef.current;
    if (img) {
      // Center the image on the canvas
      const scale = Math.min(
        (canvas.width * 0.8) / img.width,
        (canvas.height * 0.8) / img.height
      );
      const width = img.width * scale;
      const height = img.height * scale;
      ctx.drawImage(img, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
    }

    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const { tool: strokeTool, points } of allPaths) {
      // The eraser paints the background colour, so it covers the sample and pencil alike
      const isEraser = strokeTool === "eraser";
      ctx.strokeStyle = isEraser ? "white" : "black";
      ctx.lineWidth = isEraser ? 24 : 3;
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      // Starting with a line to the same point makes a single click leave a dot
      for (const { x, y } of points) ctx.lineTo(x, y);
      ctx.stroke();
    }
  };

  const predictImage = async () => {
    if (paths.length === 0 && !sampleImage) {
      alert("Please draw something first!");
      return;
    }
  
    setIsLoading(true);
    
    // Make sure the canvas is up to date, then send exactly what is on it
    redraw(paths);
    sendPredictionRequest(canvasRef.current.toDataURL("image/png"));
    
    function sendPredictionRequest(imageBase64) {
      fetch(`${import.meta.env.VITE_API_URL || "http://127.0.0.1:7001"}/predict`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ image: imageBase64 }),
      })
      .then(response => response.json())
      .then(data => {
        console.log("Prediction result:", data);
        setPrediction(data.prediction);
        setIsLoading(false);
      })
      .catch(error => {
        console.error("Prediction error:", error);
        setPrediction("Error: Could not analyze sketch");
        setIsLoading(false);
      });
    }
  };
  
  const saveImage = () => {
    // Allow saving sample image
    if (paths.length === 0 && !sampleImage) {
      alert("Please draw something first!");
      return;
    }

    const canvas = canvasRef.current;
    const link = document.createElement("a");
    link.download = "skribix-drawing.png";
    link.href = canvas.toDataURL();
    link.click();
  };

  const clearImage = () => {
    pendingSampleRef.current = null;
    sampleImgRef.current = null;
    setSampleImage(false);
    setPaths([]);
    setCurrentPath(null);
    setPrediction(null);
    redraw([]);
  };

  const handleMouseMove = (e) => {
    setMousePos(getPoint(e));
    continueStroke(e);
  };

  useEffect(() => {
    redraw(paths);
  }, []);

  useEffect(() => {
    if (initialClass && sampleImages[initialClass]) {
      loadSampleImage(initialClass);
    }
  }, [initialClass]);

  // Get emoji for predicted label if available
  const getPredictionEmoji = () => {
    if (!prediction || prediction.startsWith("Error")) return "";
    return labelToEmoji[prediction] || "";
  };

  return (
    <div className="drawing-app-container">
      <div className="tool-panel">
        <div className="drawing-tools">
          <button 
            className={`tool-button ${tool === "pencil" ? "active" : ""}`}
            onClick={() => setTool("pencil")}
          >
            <span className="tool-icon">✏️</span>
            <span className="tool-label">Pencil</span>
          </button>
          <button 
            className={`tool-button ${tool === "eraser" ? "active" : ""}`}
            onClick={() => setTool("eraser")}
          >
            <span className="tool-icon">🧽</span>
            <span className="tool-label">Eraser</span>  
          </button>
        </div>
        <div className="action-tools">
          <button 
            className="action-button save-button"
            onClick={saveImage}
            disabled={paths.length === 0 && !sampleImage}
          >
            <span className="button-icon">💾</span>
            <span className="button-label">Save</span>
          </button>
          <button 
            className="action-button predict-button"
            onClick={predictImage}
            disabled={isLoading || (paths.length === 0 && !sampleImage)}
          >
            <span className="button-icon">🔍</span>
            <span className="button-label">{isLoading ? "Analyzing..." : "Predict"}</span>
          </button>
          <button 
            className="action-button clear-button"
            onClick={clearImage}
          >
            <span className="button-icon">🗑️</span>
            <span className="button-label">Clear</span>
          </button>
        </div>
      </div>

      <div className="main-content">
        <div className="canvas-container">
          <div className="canvas-wrapper">
            <canvas
              ref={canvasRef}
              width={canvas_size}
              height={canvas_size}
              className="drawing-canvas"
              onMouseDown={startStroke}
              onMouseMove={handleMouseMove}
              onMouseUp={endStroke}
              onMouseLeave={endStroke}
            />

            {/* Custom Cursor */}
            <div
              className="custom-cursor"
              style={{
                left: mousePos.x,
                top: mousePos.y,
                display: mousePos.x === 0 && mousePos.y === 0 ? 'none' : 'block'
              }}
            >
              {tool === "pencil" && <span className="pencil-cursor">⊹</span>}
              {tool === "eraser" && !erasing && (
                <div className="eraser-cursor-idle" />
              )}
              {tool === "eraser" && erasing && (
                <div className="eraser-cursor-active" />
              )}
            </div>
          </div>
          <div className="drawing-instructions">
            Draw any simple object or shape for recognition
          </div>
        </div>

        <div className="prediction-container">
          <h2 className="prediction-title">Model Prediction</h2>
          <div className="prediction-content">
            {isLoading ? (
              <div className="loading-indicator">
                <div className="spinner"></div>
                <p>Analyzing your sketch...</p>
              </div>
            ) : prediction ? (
              <div className="prediction-result">
                <div className="prediction-badge">
                  <span className="prediction-label">I see a:</span>
                  <h3 className="prediction-text">
                    <span 
                      className="clickable-emoji" 
                      onClick={() => handleEmojiClick(getPredictionEmoji())}
                      title="Click to see a sample"
                    >
                      {getPredictionEmoji()}
                    </span> {prediction}
                  </h3>
                </div>
                <p className="prediction-hint">Draw something else or clear the canvas to try again!</p>
              </div>
            ) : (
              <div className="empty-prediction">
                <p className="prompt-message">Draw something and click "Predict" to see what the model recognizes!</p>
                <div className="example-icons">
                  {exampleEmojis.map((emoji, index) => (
                    <span 
                      key={index} 
                      className="clickable-emoji"
                      onClick={() => handleEmojiClick(emoji)}
                      title="Click to see a sample"
                    >
                      {emoji}
                    </span>
                  ))}
                </div>
                <p className="sample-hint">Click any emoji to see a sample drawing</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}