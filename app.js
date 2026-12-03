const express = require("express");
const logger = require("morgan");

const gameRouter = require("./routes/gameRouter");
const indexRouter = require("./routes/indexRouter");
const app = express();

//middleware
app.use(logger("dev"));
app.use(express.json());

// if anyone goes here, take them to indexRouter
app.use("/", indexRouter);
// if anyone goes here, take them to gameRouter
app.use("/api/game", gameRouter);

// Anything the routers didn't answer
app.use(function (req, res) {
  res.status(404).json({ message: `Nothing at ${req.method} ${req.originalUrl}` });
});

// Errors, such as a request body that isn't valid JSON. Without this,
// Express sends an HTML page with the stack trace.
app.use(function (error, req, res, next) {
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ message: "The request body isn't valid JSON" });
  }
  console.error(error);
  res.status(500).json({ message: "Something went wrong on the server" });
});

// app.listen is commented out, as step 11 asks, so tests can load the
// app without starting a server. server.js starts it: npm start
// app.listen(3000, function () {
//   console.log(`Server is running on PORT: ${3000}`);
// });

module.exports = app;
