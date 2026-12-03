# Express Games API (full CRUD)

[![Tests](https://github.com/RickRieger/express-games-hw/actions/workflows/tests.yml/badge.svg)](https://github.com/RickRieger/express-games-hw/actions/workflows/tests.yml)

**No live site.** This is a JSON API that you run on your own computer; GitHub Pages can only host static files. The badge above shows the latest test run on GitHub Actions, and the examples below show what each route answers.

A homework assignment from the **Code Immersives** bootcamp in New York City (**May 2021**): an **Express** API with all four **CRUD** operations (create, read, update, delete) for a list of games, including the extra-credit route that looks a game up by name. The original instructions are kept under [Original assignment](#original-assignment-from-the-instructor) below.

## The routes

| CRUD | Route | Send | Answers |
| --- | --- | --- | --- |
| Read | `GET /api/game/get-all-games` | | `{ "games": [...] }` |
| Read | `GET /api/game/get-game-by-id/:id` | | `{ "payload": {...} }`, or a 404 |
| Read | `GET /api/game/get-game-by-name/:name` | | `{ "foundGame": {...} }`, or a 404 (extra credit) |
| Create | `POST /api/game/create-new-game` | `{ "game": "...", "description": "..." }` | `{ "games": [...] }` with the new game and its id |
| Update | `PUT /api/game/update-game/:id` | `game` and/or `description` | `{ "games": [...] }` with the change, or a 404 |
| Delete | `DELETE /api/game/delete-game/:id` | | `{ "games": [...] }` without it, or a 404 |

The rules from the instructions:

- Both fields are required to create a game; a blank one answers "cannot leave text area blank".
- Game names are unique: "Game already exists, cannot add game". The same rule applies when renaming.
- An update only changes the fields that are sent and not blank, and never the id.

The games are kept in an array in memory, so changes last until the server restarts.

## Try it

```bash
npm ci
npm start        # http://localhost:3000   (npm run dev restarts it when you save)
```

In a second terminal (on Windows PowerShell, type `curl.exe` instead of `curl`):

```bash
curl http://localhost:3000/api/game/get-all-games
curl "http://localhost:3000/api/game/get-game-by-name/League%20of%20Legends"
curl -X POST http://localhost:3000/api/game/create-new-game \
     -H "Content-Type: application/json" -d '{"game": "Tetris", "description": "Falling blocks."}'
curl -X PUT http://localhost:3000/api/game/update-game/adowb1b3bb \
     -H "Content-Type: application/json" -d '{"description": "A team battle game."}'
curl -X DELETE http://localhost:3000/api/game/delete-game/kd7b9ks2nda
```

## How it works

**Names with spaces (the extra credit).** An address can't contain a space, so a name like "League of Legends" is sent **encoded**: `League%20of%20Legends`. Browsers and `encodeURIComponent()` do this for you. Express **decodes** `req.params` before the route sees it, so a plain comparison works:

```js
const foundGame = games.find((game) => game.game === req.params.name);
```

**`return` before `res.json`.** Sending a response doesn't stop a function. Without `return`, the code after it keeps running, which was the cause of the two biggest bugs below:

```js
if (isBlank(game) || isBlank(description)) {
  return res.status(400).json({ message: "cannot leave text area blank" });
}
// only reached when both fields have text
```

**Why `app.listen` is commented out.** Step 11 asks for it, so the app can be loaded by tests without starting a server. [`server.js`](server.js) starts it instead, and that's what `npm start` runs.

## Run the tests

```bash
npm test   # expected: 16 passing
```

[`app.test.js`](app.test.js) uses **Node's built-in test runner**. It loads `app.js`, starts it on a free port, and goes through the routes in CRUD order. After each refused request, it checks that the data didn't change. **GitHub Actions** runs it on every push and pull request.

## Cleanup log

### 2026-12-03

My five commits from May 23 and 24, 2021 built every route, including the extra credit. Two checks answered correctly but didn't stop, though, so the request carried on.

**1. Blank games were added anyway**

*Why:* the create route answered "cannot leave text area blank" but had no `return`. It went on to add the game, then tried to send a second response, which Express refuses ("Cannot set headers after they are sent"). Creating a game with only a name, or with empty strings, did add it. Text that was only spaces also got through. The check now returns a 400 right away and treats spaces as blank.

```js
// before
if(newGame.game === '' || newGame.description === ''|| newGame.game === undefined || newGame.description === undefined){
  res.json({ message: "cannot leave text area blank"});
}
// ...and the route carried on to games.push(newGame)

// after
if (isBlank(game) || isBlank(description)) {
  return res.status(400).json({ message: "cannot leave text area blank" });
}
```

**2. Updating a game that isn't there**

*Why:* the same missing `return`. After "game not found, cannot update", the route tried to change a game that didn't exist (a `TypeError`) or sent a second response. It now stops with a 404. An update with nothing usable to change used to return the list unchanged, and now answers 400. Renaming a game to another game's name is refused, the same rule as creating one.

**3. A route from the previous homework**

*Why:* `/get-todos-by-done` was copied over from the todo app and used a `todos` array that doesn't exist here. Calling it crashed with "todos is not defined" and showed the stack trace, so I removed it.

**4. Status codes and errors**

*Why:* only `get-game-by-id` answered 404 when nothing was found. By-name, update and delete answered 200 (OK), and now answer 404 too. A body that wasn't valid JSON got Express's HTML error page, with the stack trace and the server's folder paths in it. It now gets a JSON 400, and unknown paths get a JSON 404.

**5. Tidied the router**

*Why:* to make it easier to read. I removed two debugging `console.log`s that printed every name lookup and "working". Loops with flags became `find()` and `findIndex()`, and a comment now explains how names with spaces work. I sent the same 22 requests before and after: the responses were identical, apart from the random ids.

**6. A way to start it, packages and tests**

*Why:* with `app.listen` commented out (step 11), `node app.js` started nothing, and there was no start script. `server.js` and `npm start` fix that. `npm audit` reported 11 advisories (1 critical). I updated Express, Morgan and uuid without changing how the code uses them, which brought it to 0. The 16 tests are new; on the original code, 9 of them fail.

**7. README**

*Why:* `readMe.md` held only the instructions. It's now `README.md`, with this section on top and the instructions unchanged below.

---

## Original assignment (from the instructor)

ONLY .gitignore node_modules\*\*\*

Create a simple express games app

1.  Make a new directory called express-games-hw
2.  Go inside express-games-hw folder
3.  In terminal, Make an app.js file using touch
4.  In terminal, npm init -y
5.  Open folder
6.  Add Express and Morgan through npm i and call them inside app.js file
7.  Create a server using Express, and use logger (Morgan) in App.js (don’t forger to use .json())
8.  Create a router folder.
9.  Create an index router and a game router files inside the router folder then connect them in App.js (index = /, game = /api/game).
10. In index router:
    a. Make router and export out (module.exports = router)
    b. Make a Get "/" route that returns a json message that says "Welcome to Games info App"
11. In game router:
    a. Make router and export out (module.exports = router)
    b. Add uuid v4 to create ids for each new game data
    c. Add this dummy data to your game router (do not change anything in this array and don't add anything!, make sure this array in your!):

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
        ]

    d. Make a GET "/get-all-games" route that responds with the array of the dummy data.
    e. Make a GET "/get-game-by-id" route that takes in a params then responds with game object info(game, id and description). If the ID is not found, then respond with "The game with the id does not exist, please check id"
    f. Make a POST "/create-new-game" route that POST a new game (using req.body) and it's description. Don't forget to give it an id using uuid!. If any of the fields are empty, should respond with "cannot leave text area blank". Else should respond back with the whole games array with the new game. This should also check if there's a game that already has the same name, if the game already exists should respond with "Game already exists, cannot add game"
    g. Make PUT "/update-game" route that takes in the id in the params. If there's no game with the id, respond with "game not found, cannot update". Then should check if game or description is in the req.body. If either or both are in the body, update them. Should not be able to update empty values. \*\*\* Using ID to find the game. Do not update ID. Can only change game and/or description.
    h. Make DELETE "/delete-game" route that takes in the id in the params. Once found, delete the game. If there's no game with the id, respond with "game not found, cannot delete")

12. Add module.exports = app to the bottom of the app.js file and comment out the app.listen \*\*\*

EXTRA CREDIT- Make a "/get-game-by-name" route that takes in a name params, then responds with game object info(game, id and description). If the name is not found, then respond with "The game does not exist, please check name" (This is a little tricky with params and names with more than one word\*

