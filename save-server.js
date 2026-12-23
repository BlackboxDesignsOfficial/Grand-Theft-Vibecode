/* Serves Glaia and writes save-with-10-coke.txt when the game posts a save.
   A weaker post cannot replace a richer file unless the game sends wipe. */
var http = require('http');
var fs = require('fs');
var path = require('path');

var root = __dirname;
var savePath = path.join(root, 'save-with-10-coke.txt');
var port = 8765;

function bodyScore(body) {
  if (!body) return 0;
  var n = body.xp || 0;
  var done = body.story && body.story.completed;
  if (Array.isArray(done)) n += done.length * 80;
  if (body.stats) {
    n += (body.stats.jobs || 0) * 40;
    n += (body.stats.quests || 0) * 40;
  }
  var crew = body.crew || {};
  Object.keys(crew).forEach(function (id) {
    var c = crew[id];
    if (!c || !c.hired) return;
    n += 120;
    if (c.kit) n += 20;
    if (c.inventory) n += Object.keys(c.inventory).length * 5;
  });
  function owns(map) {
    if (!map) return;
    Object.keys(map).forEach(function (k) {
      if (map[k] === true) n += 500;
    });
  }
  owns(body.businesses);
  owns(body.territories);
  return n;
}

/* Score each person once. The focused body is already on the root, so a parked
   copy of that same seat must not make an older file look richer and reject
   a finished job or a companion save. */
function guardScore(s) {
  if (!s) return 0;
  var n = ((s.day) || 1) * 100 + bodyScore(s);
  var focus = s.focus === 1 ? 1 : 0;
  function addOthers(list, skip) {
    if (!Array.isArray(list)) return;
    list.forEach(function (b, i) {
      if (!b || i === skip) return;
      n += bodyScore(b);
    });
  }
  if (Array.isArray(s.bodies) && s.bodies[0] && s.bodies[1]) addOthers(s.bodies, focus);
  else if (s.parked && Array.isArray(s.parked.bodies)) addOthers(s.parked.bodies, 0);
  return n;
}

function readSave() {
  try {
    return JSON.parse(fs.readFileSync(savePath, 'utf8'));
  } catch (e) {
    return null;
  }
}

function types(file) {
  var ext = path.extname(file).toLowerCase();
  if (ext === '.html') return 'text/html; charset=utf-8';
  if (ext === '.js') return 'text/javascript; charset=utf-8';
  if (ext === '.css') return 'text/css; charset=utf-8';
  if (ext === '.txt') return 'text/plain; charset=utf-8';
  return 'application/octet-stream';
}

function send(res, code, body, type) {
  res.writeHead(code, {
    'Content-Type': type || 'text/plain; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

var server = http.createServer(function (req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Glaia-Replace');
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }
  var urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  var isSave = req.method === 'POST' && (urlPath === '/save' || urlPath === '/save-with-10-coke.txt');
  if (isSave) {
    var chunks = [];
    var size = 0;
    req.on('data', function (c) {
      size += c.length;
      if (size > 2000000) req.destroy();
      else chunks.push(c);
    });
    req.on('end', function () {
      var text = Buffer.concat(chunks).toString('utf8').trim();
      var parsed = null;
      try { parsed = JSON.parse(text); } catch (e) { parsed = null; }
      if (!parsed || (parsed.version !== 1 && parsed.version !== 2)) {
        send(res, 400, 'bad save');
        return;
      }
      var wipe = parsed.wipe === true || req.headers['x-glaia-replace'] === '1';
      delete parsed.wipe;
      var prev = readSave();
      if (!wipe && prev && guardScore(prev) > guardScore(parsed) + 30) {
        send(res, 409, 'richer save kept');
        return;
      }
      var out = JSON.stringify(parsed);
      fs.writeFile(savePath, out + '\n', function (err) {
        if (err) send(res, 500, 'write failed');
        else send(res, 200, out);
      });
    });
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    send(res, 404, 'no');
    return;
  }
  if (urlPath === '/') urlPath = '/index.html';
  var file = path.normalize(path.join(root, urlPath));
  if (file.indexOf(root) !== 0) {
    send(res, 403, 'no');
    return;
  }
  fs.readFile(file, function (err, data) {
    if (err) send(res, 404, 'missing');
    else send(res, 200, data, types(file));
  });
});

server.listen(port, '127.0.0.1');
