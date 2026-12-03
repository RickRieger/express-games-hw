// Starts the app. app.js only exports it (step 11 of the instructions),
// so tests can load it without starting a server.
const app = require("./app");

const port = process.env.PORT || 3000;
app.listen(port, function () {
  console.log(`Server is running on http://localhost:${port}`);
});
