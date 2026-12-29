import React, { useRef, useState, useEffect, useLayoutEffect } from "react";
import './index.css';

// Import sample images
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

export default function DrawingToolMobile({ initialClass = null }) {
  const canvasRef = useRef(null);
  const sampleImgRef = useRef(null); // sample currently on the canvas
  const pendingSampleRef = useRef(null); // sample still loading
  const [tool, setTool] = useState("pencil");
  // Strokes in the order they were made: { tool: "pencil" | "eraser", points: [{ x, y }] }
  const [paths, setPaths] = useState([]);
  const [currentPath, setCurrentPath] = useState(null);
  const [prediction, setPrediction] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [sampleImage, setSampleImage] = useState(false);

  // Make canvas size responsive to the device width
  const canvas_size = Math.min(window.innerWidth * 0.9, window.innerHeight * 0.4);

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
  const exampleEmojis = ["✈️", "📚", "☕", "🍴", "🔑"];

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

  const getPoint = (e) => {
    const { clientX, clientY } = e.touches[0];
    const rect = canvasRef.current.getBoundingClientRect();
    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  const startStroke = (e) => {
    e.preventDefault();
    // Nothing to erase on a blank canvas
    if (tool === "eraser" && !sampleImage && paths.length === 0) return;
    const newPath = { tool, points: [getPoint(e)] };
    setCurrentPath(newPath);
    redraw([...paths, newPath]);
  };

  const continueStroke = (e) => {
    if (!currentPath) return;
    e.preventDefault();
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
      ctx.lineWidth = isEraser ? 30 : 4;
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

  // Resizing a canvas wipes it, so repaint whenever its size changes (e.g. the
  // phone's address bar sliding away), as well as on first render
  useLayoutEffect(() => {
    redraw(currentPath ? [...paths, currentPath] : paths);
  }, [canvas_size]);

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
    <div className="drawing-app-container-mobile">
      <div className="canvas-container-mobile">
        <div className="canvas-wrapper-mobile">
          <canvas
            ref={canvasRef}
            width={canvas_size}
            height={canvas_size}
            className="drawing-canvas-mobile"
            onTouchStart={startStroke}
            onTouchMove={continueStroke}
            onTouchEnd={endStroke}
            onTouchCancel={endStroke}
          />
        </div>
        <div className="drawing-instructions-mobile">
          Draw any simple object or shape
        </div>
      </div>

      <div className="tool-panel-mobile">
        <div className="drawing-tools-mobile">
          <button 
            className={`tool-button-mobile ${tool === "pencil" ? "active" : ""}`}
            onClick={() => setTool("pencil")}
          >
            <span className="tool-icon">✏️</span>
          </button>
          <button 
            className={`tool-button-mobile ${tool === "eraser" ? "active" : ""}`}
            onClick={() => setTool("eraser")}
          >
            <span className="tool-icon">🧽</span>
          </button>
        </div>
        <div className="action-tools-mobile">
          <button 
            className="action-button-mobile clear-button"
            onClick={clearImage}
          >
            <span className="button-icon">🗑️</span>
          </button>
          <button 
            className="action-button-mobile predict-button"
            onClick={predictImage}
            disabled={isLoading || (paths.length === 0 && !sampleImage)}
          >
            <span className="button-icon">{isLoading ? "⏳" : "🔍"}</span>
          </button>
          <button 
            className="action-button-mobile save-button"
            onClick={saveImage}
            disabled={paths.length === 0 && !sampleImage}
          >
            <span className="button-icon">💾</span>
          </button>
        </div>
      </div>

      <div className="prediction-container-mobile">
        <h2 className="prediction-title-mobile">Result</h2>
        <div className="prediction-content-mobile">
          {isLoading ? (
            <div className="loading-indicator-mobile">
              <div className="spinner-mobile"></div>
              <p>Analyzing...</p>
            </div>
          ) : prediction ? (
            <div className="prediction-result-mobile">
              <div className="prediction-badge-mobile">
                <h3 className="prediction-text-mobile">
                  <span 
                    className="clickable-emoji-mobile" 
                    onClick={() => handleEmojiClick(getPredictionEmoji())}
                  >
                    {getPredictionEmoji()}
                  </span> {prediction}
                </h3>
              </div>
            </div>
          ) : (
            <div className="empty-prediction-mobile">
              <p className="prompt-message-mobile">Draw and tap 🔍</p>
              <div className="example-icons-mobile">
                {exampleEmojis.map((emoji, index) => (
                  <span 
                    key={index}
                    className="clickable-emoji-mobile"
                    onClick={() => handleEmojiClick(emoji)}
                  >
                    {emoji}
                  </span>
                ))}
              </div>
              <p className="sample-hint-mobile">Tap emoji to see sample</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}