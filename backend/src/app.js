const express = require("express");
const cors = require("cors");
const path = require("path");
const cookieParser = require("cookie-parser");

const videoRoutes = require("./routes/videos.routes");
const searchRoutes = require("./routes/search.routes");
const authRoutes = require("./routes/auth.routes");
const friendsRoutes = require("./routes/friends.routes");
const usersRoutes = require("./routes/users.routes");
const notificationRoutes = require("./routes/notification.routes");
const calendarRoutes = require("./routes/calendar.routes");
const tagsRoutes = require("./routes/tags.routes");
const errorHandler = require("./middleware/error.middleware");

const app = express();

app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  })
);

app.use(express.json());
app.use(cookieParser());

app.use("/files", express.static(path.join(__dirname, "../../uploads")));

app.get("/api/health", (req, res) => {
  res.json({ ok: true });
});

app.use("/api/auth", authRoutes);
app.use("/api/friends", friendsRoutes);
app.use("/api/videos", videoRoutes);
app.use("/api/search", searchRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/calendar", calendarRoutes);
app.use("/api/tags", tagsRoutes);

app.use(errorHandler);

module.exports = app;
