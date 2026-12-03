// Tests for the games API, using Node's built-in test runner (node --test).
// app.js is loaded (it doesn't start a server itself) and started once on
// a free port. The games live in memory, so the tests run in order:
// read, create, update, delete. After each refused request they check
// that the data didn't change.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const app = require('./app');

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://localhost:${server.address().port}`;
});

after(() => {
  server.closeAllConnections();
  server.close();
});

// Returns { status, body }. Pass rawBody to send text that isn't JSON.
async function call(method, route, { json, rawBody } = {}) {
  const options = { method, headers: {}, signal: AbortSignal.timeout(2000) };
  if (json !== undefined || rawBody !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = rawBody ?? JSON.stringify(json);
  }
  const response = await fetch(baseUrl + route, options);
  assert.match(response.headers.get('content-type'), /application\/json/, `${method} ${route} answers JSON`);
  return { status: response.status, body: await response.json() };
}

const P = '/api/game';
const LOL = 'adowb1b3bb';
const PUBG = 'kd7b9ks2nda';
const allGames = async () => (await call('GET', `${P}/get-all-games`)).body.games;

describe('GET /', () => {
  it('welcomes you', async () => {
    assert.deepEqual(await call('GET', '/'), { status: 200, body: { message: 'Welcome to Games info App' } });
  });
});

describe('read', () => {
  it('get-all-games starts with the two games from the instructions', async () => {
    const games = await allGames();
    assert.deepEqual(games.map((game) => [game.id, game.game]), [
      [LOL, 'League of Legends'],
      [PUBG, "PlayerUnknown's Battlegrounds"],
    ]);
  });

  it('get-game-by-id returns the game, or 404 with the message from the instructions', async () => {
    const found = await call('GET', `${P}/get-game-by-id/${LOL}`);
    assert.equal(found.status, 200);
    assert.equal(found.body.payload.game, 'League of Legends');
    assert.deepEqual(await call('GET', `${P}/get-game-by-id/nope`), {
      status: 404,
      body: { message: 'The game with the id does not exist, please check id' },
    });
  });

  it('get-game-by-name finds a name with spaces and an apostrophe, or answers 404', async () => {
    const found = await call('GET', `${P}/get-game-by-name/${encodeURIComponent("PlayerUnknown's Battlegrounds")}`);
    assert.equal(found.status, 200);
    assert.equal(found.body.foundGame.id, PUBG);
    assert.deepEqual(await call('GET', `${P}/get-game-by-name/Tetris`), {
      status: 404,
      body: { message: 'The game does not exist, please check name' },
    });
  });
});

describe('create', () => {
  it('adds a game with a uuid and returns the whole array', async () => {
    const { status, body } = await call('POST', `${P}/create-new-game`, { json: { game: 'Tetris', description: 'Falling blocks.' } });
    assert.equal(status, 200);
    const added = body.games.at(-1);
    assert.equal(added.game, 'Tetris');
    assert.equal(added.description, 'Falling blocks.');
    assert.match(added.id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  it('refuses a name that is taken', async () => {
    assert.deepEqual(await call('POST', `${P}/create-new-game`, { json: { game: 'Tetris', description: 'Again.' } }), {
      status: 200,
      body: { message: 'Game already exists, cannot add game' },
    });
    assert.equal((await allGames()).length, 3);
  });

  it('refuses blank fields with 400, and does not add the game anyway', async () => {
    for (const json of [{ game: 'Chess' }, { description: 'No name' }, { game: '', description: '' }, { game: '  ', description: 'Spaces' }, { game: 5, description: 'x' }]) {
      assert.deepEqual(await call('POST', `${P}/create-new-game`, { json }), {
        status: 400,
        body: { message: 'cannot leave text area blank' },
      }, JSON.stringify(json));
    }
    assert.equal((await allGames()).length, 3);
  });
});

describe('update', () => {
  it('changes only the description when only the description is sent', async () => {
    const { status, body } = await call('PUT', `${P}/update-game/${LOL}`, { json: { description: 'A MOBA.' } });
    assert.equal(status, 200);
    assert.deepEqual(body.games.find((game) => game.id === LOL), { id: LOL, game: 'League of Legends', description: 'A MOBA.' });
  });

  it('ignores blank values and never changes the id', async () => {
    const { body } = await call('PUT', `${P}/update-game/${LOL}`, { json: { game: 'LoL', description: '', id: 'hacked' } });
    assert.deepEqual(body.games.find((game) => game.id === LOL), { id: LOL, game: 'LoL', description: 'A MOBA.' });
  });

  it('answers 400 when there is nothing to update', async () => {
    assert.equal((await call('PUT', `${P}/update-game/${LOL}`, { json: {} })).status, 400);
    assert.equal((await call('PUT', `${P}/update-game/${LOL}`, { json: { game: ' ', description: '' } })).status, 400);
  });

  it('refuses a name another game has, but keeping its own name is fine', async () => {
    assert.deepEqual(await call('PUT', `${P}/update-game/${LOL}`, { json: { game: 'Tetris' } }), {
      status: 200,
      body: { message: 'Game already exists, cannot update' },
    });
    assert.equal((await call('PUT', `${P}/update-game/${LOL}`, { json: { game: 'LoL' } })).status, 200);
  });

  it('answers 404 for an unknown id, with or without a body', async () => {
    for (const json of [{ game: 'X' }, {}]) {
      assert.deepEqual(await call('PUT', `${P}/update-game/nope`, { json }), {
        status: 404,
        body: { message: 'game not found, cannot update' },
      });
    }
  });
});

describe('delete', () => {
  it('removes the game with this id and returns the rest', async () => {
    const { status, body } = await call('DELETE', `${P}/delete-game/${PUBG}`);
    assert.equal(status, 200);
    assert.equal(body.games.some((game) => game.id === PUBG), false);
    assert.equal(body.games.length, 2);
  });

  it('answers 404 when the id is not there', async () => {
    assert.deepEqual(await call('DELETE', `${P}/delete-game/${PUBG}`), { status: 404, body: { message: 'game not found, cannot delete' } });
  });
});

describe('errors', () => {
  it('answers 400 in JSON, without a stack trace, when the body is not valid JSON', async () => {
    assert.deepEqual(await call('POST', `${P}/create-new-game`, { rawBody: '{"game": ' }), {
      status: 400,
      body: { message: "The request body isn't valid JSON" },
    });
  });

  it('answers 404 in JSON for an unknown path, including the old todo route', async () => {
    for (const route of [`${P}/nothing`, `${P}/get-todos-by-done/true`]) {
      const { status, body } = await call('GET', route);
      assert.equal(status, 404);
      assert.equal(body.message, `Nothing at GET ${route}`);
    }
  });
});
