import mongoose from "mongoose";

export function getHealth(req, res) {
  const connectionState = mongoose.connection.readyState;
  const databaseConnected = connectionState === 1;
  const databaseStatus =
    connectionState === 2 ? "connecting" : databaseConnected ? "connected" : "disconnected";

  res.status(databaseConnected ? 200 : 503).json({
    status: databaseConnected ? "ok" : "degraded",
    server: "running",
    database: databaseStatus,
  });
}
