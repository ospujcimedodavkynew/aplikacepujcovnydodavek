
import React, { useEffect, useRef } from 'react';

declare var QRCode: any;

interface QRCodeDisplayProps {
  text: string;
}

const QRCodeDisplay: React.FC<QRCodeDisplayProps> = ({ text }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (canvasRef.current && text && typeof QRCode !== 'undefined') {
      QRCode.toCanvas(canvasRef.current, text, { width: 256, margin: 1 }, (error: any) => {
        if (error) console.error("QRCode generation error:", error);
      });
    }
  }, [text]);

  return <canvas ref={canvasRef} className="mx-auto border-4 border-white rounded-lg shadow-lg"></canvas>;
};

export default QRCodeDisplay;