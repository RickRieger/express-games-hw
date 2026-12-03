const express = require("express");
const router = express.Router();
const uuidv4 = require("uuid").v4;

let games = [
  {
    id: "adowb1b3bb",
    game: "League of Legends",
    description: "League of Legends is a team-based game with over 140 champions to make epic plays with."
  },
  {
    id: "kd7b9ks2nda",
    game: "PlayerUnknown's Battlegrounds",
    description: "PLAYERUNKNOWN'S BATTLEGROUNDS is a last-man-standing shooter being developed with community feedback."
  }
];

router.get("/get-all-games", function (req, res) {
  res.json({games});
});

router.get("/get-game-by-id/:id", function (req, res) {
  const id = req.params.id;
  let foundGame;
  games.forEach(function (game) {
    if (game.id === id) {
      foundGame = game;
    }
  });
  if (!foundGame) {
    res.status(404).json({ message: "The game with the id does not exist, please check id" });
  } else {
    res.json({ payload: foundGame });
  }
});

router.get("/get-todos-by-done/:boolean", function (req, res) {
  const boolean = req.params.boolean;
  let newDoneArray = [];
  todos.forEach(function (element) {
    if (element.done === boolean) {
      newDoneArray.push(element);
    }
  });
  res.json(newDoneArray);
});

// extra credit!!!!
router.get("/get-game-by-name/:name", function (req, res) {
  console.log(req.params.name)
  let foundGame;
  let name = req.params.name;
  games.forEach(function (item) {
    if (item.game === name) {
      foundGame = item;
      console.log('working')
    }
  });
  if (!foundGame) {
    res.json({ message: "The game does not exist, please check name" });
  } else {
    res.json({ foundGame });
  }
});

// Blank means missing, not text, or only spaces
function isBlank(value) {
  return typeof value !== "string" || value.trim() === "";
}

router.post("/create-new-game", function (req, res) {
  if (isBlank(req.body.game) || isBlank(req.body.description)) {
    // return: stop here, so the blank game isn't added anyway
    return res.status(400).json({ message: "cannot leave text area blank" });
  }
  // some() stops at the first match, so only one response is ever sent
  if (games.some((game) => game.game === req.body.game)) {
    return res.json({ message: "Game already exists, cannot add game" });
  }
  let newGame = {
    id: uuidv4(),
    game: req.body.game,
    description: req.body.description,
  };
  games.push(newGame);
  res.json({ games });
});

router.put("/update-game/:id", function (req, res) {
  let canUpdate = false;
  let foundGame;

  games.forEach(function (game) {
    if (game.id === req.params.id) {
      canUpdate = true;
      foundGame = game;
    }
  });

  if (!canUpdate) {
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
  let isFound = games.findIndex((game) => game.id === req.params.id);
  if (isFound === -1) {
    res.json({ message: "game not found, cannot delete" });
  } else {
    games.splice(isFound, 1);
    res.json({ games });
  }
});

module.exports = router;
