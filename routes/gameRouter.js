// The CRUD routes under /api/game. The games live in this array (in
// memory), so changes last until the server restarts.
const express = require("express");
const router = express.Router();
const uuidv4 = require("uuid").v4;

// The dummy data from the instructions, unchanged
let games = [
  {
    id: "adowb1b3bb",
    game: "League of Legends",
    description: "League of Legends is a team-based game with over 140 champions to make epic plays with.",
  },
  {
    id: "kd7b9ks2nda",
    game: "PlayerUnknown's Battlegrounds",
    description: "PLAYERUNKNOWN'S BATTLEGROUNDS is a last-man-standing shooter being developed with community feedback.",
  },
];

// Blank means missing, not text, or only spaces
function isBlank(value) {
  return typeof value !== "string" || value.trim() === "";
}

const findById = (id) => games.find((game) => game.id === id);

router.get("/get-all-games", function (req, res) {
  res.json({ games });
});

router.get("/get-game-by-id/:id", function (req, res) {
  const foundGame = findById(req.params.id);
  if (!foundGame) {
    return res.status(404).json({ message: "The game with the id does not exist, please check id" });
  }
  res.json({ payload: foundGame });
});

// Extra credit. A name with spaces is sent encoded in the address
// (League%20of%20Legends), and Express decodes req.params, so it matches.
router.get("/get-game-by-name/:name", function (req, res) {
  const foundGame = games.find((game) => game.game === req.params.name);
  if (!foundGame) {
    return res.status(404).json({ message: "The game does not exist, please check name" });
  }
  res.json({ foundGame });
});

router.post("/create-new-game", function (req, res) {
  const { game, description } = req.body;
  if (isBlank(game) || isBlank(description)) {
    // return: stop here, so the blank game isn't added anyway
    return res.status(400).json({ message: "cannot leave text area blank" });
  }
  // some() stops at the first match, so only one response is ever sent
  if (games.some((item) => item.game === game)) {
    return res.json({ message: "Game already exists, cannot add game" });
  }
  games.push({ id: uuidv4(), game, description });
  res.json({ games });
});

// Change the game and/or description of the game with this id (never the id)
router.put("/update-game/:id", function (req, res) {
  const foundGame = findById(req.params.id);
  if (!foundGame) {
    // return: stop here, there's no game to change
    return res.status(404).json({ message: "game not found, cannot update" });
  }
  // Only non-blank values are used, so a field can't be emptied
  const newName = isBlank(req.body.game) ? undefined : req.body.game;
  const newDescription = isBlank(req.body.description) ? undefined : req.body.description;
  if (newName === undefined && newDescription === undefined) {
    return res.status(400).json({ message: "Send a game and/or a description to update" });
  }
  // Same rule as creating a game: no two games with the same name
  if (newName !== undefined && games.some((game) => game !== foundGame && game.game === newName)) {
    return res.json({ message: "Game already exists, cannot update" });
  }
  if (newName !== undefined) {
    foundGame.game = newName;
  }
  if (newDescription !== undefined) {
    foundGame.description = newDescription;
  }
  res.json({ games });
});

router.delete("/delete-game/:id", function (req, res) {
  const index = games.findIndex((game) => game.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ message: "game not found, cannot delete" });
  }
  games.splice(index, 1);
  res.json({ games });
});

module.exports = router;
